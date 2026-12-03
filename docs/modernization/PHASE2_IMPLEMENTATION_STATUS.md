# Phase 2 Implementation Status

**Checkpoint:** 2026-12-03  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `main`  
**Pull request:** [#104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104) — merged into `main`  
**Disposition:** Phase 2 repository implementation merged; no production deployment performed. Latest CI-validated source commit: `7a34974083005b3bf36da4e6733a576cde71e743`; all three repository CI workflows passed on that same commit.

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
- Legacy project-overview progress displays were hardened: WBS weighted rows, earned-weight totals, overall completion donut, weekly narrative metrics, Gantt progress banner, Phase 8 progress KPIs, main portfolio chart/table, project register, weekly-report cards, and print views preserve missing/invalid/out-of-range progress as unavailable. Real zero remains valid. Invalid weight bases also withhold dependent earned-weight calculations.
- The separate `Presentation.html` template now uses the same unavailable-progress behavior for dashboard/Gantt/weekly-report displays and leaves missing progress inputs blank when editing or preparing a report. The main interactive Gantt in `index.html` now also preserves unavailable main-WBS, sub-WBS, and activity progress, withholds the earned-weight total when any main progress input is unavailable, renders em dashes, and keeps blank quick-edit progress blank while rejecting invalid nonblank values. It also withholds assigned/earned weights and project weighted totals when the selected quantity, duration, or manual-weight basis is missing or invalid instead of treating that basis as zero. Daily Progress Log save/review paths likewise preserve blank reported progress and quantity values, reject invalid nonblank values, and do not reset linked activities to 0% when an approved log has unavailable progress. Weekly Report saves now default only from valid project progress, preserve explicitly blank values, retain existing values when omitted during updates, and reject invalid nonblank percentages. The legacy cross-module schedule-risk endpoint also returns null for missing/invalid progress, classifies items without a valid target date as data unavailable, and exposes a coverage count; its table renders unavailable progress as an em dash. Both the legacy schedule-risk and cross-module work endpoints now enforce WBS Schedule, Milestones, and Permits view permissions before reading those rows and report restricted modules in their response. The schedule-risk digest also reports accessible records with missing or invalid target dates as a separate data-coverage count rather than omitting them from the result. The legacy portfolio API also withholds procurement and permit/approval metrics when the relevant module view permission is absent, and withholds resource-utilization averages when workload access is denied or active workload inputs are incomplete. It now also gates pending-deliverable metrics and legacy schedule-risk/cross-module deliverable rows on `Deliverables.view`, returning the KPI as unavailable when access is restricted. The Project Overview API now gates WBS, milestone, risk, issue, deliverable, and weekly-report reads by their corresponding view permissions, returns unavailable states for restricted sections, and the overview UI labels those sections as restricted. The executive dashboard and threshold-alert endpoint now gate workload, procurement, progress, and weekly-report data by module permissions; invalid or missing workload allocations suppress over-allocation conclusions instead of counting as zero. The Team Workload API and UI also preserve incomplete allocation values and withhold utilization/over-allocation totals when coverage is incomplete. Financial Monitoring and Procurement writes now preserve blank amounts/quantities, reject invalid nonblank values, and avoid deriving a procurement total unless both quantity and unit cost are available. Project create/update paths now preserve blank contract value, approved budget, and overall progress fields, and validate all supplied nonblank values. A follow-up scan across `Code.gs`, `index.html`, and `Presentation.html` leaves numeric zero defaults only for structural sequence ordering, zero-lag dependencies, and internal revision numbering; baseline revision labels now render unavailable when missing. Main WBS, Sub WBS, and Activity writes likewise preserve blank weights, quantities, durations, and progress rather than converting them to zero. Project-scope options and generated client-presentation facts now preserve unavailable project/WBS progress instead of coercing it to zero.
- Apps Script project-overview and progress-report endpoints now preserve missing/invalid progress, WBS weight bases, and quantities as null instead of converting them to zero. The weekly earned-weight calculation is withheld when its required progress or weight inputs are unavailable.
- Added `tests/project-overview-progress-display.test.js`; the regression covers browser calculations, server-side nullable helpers, portfolio and PMO snapshot aggregation, and is included in Project Controls, Project Health, and PMO Snapshot Integrity workflows.
- Legacy portfolio financial totals now use nullable sums and remain unavailable when financial permission is absent or source rows are incomplete. `apiGetExecutiveDashboardData` separately validates budget, committed, and actual totals; project-specific PMO snapshots no longer fall back to portfolio figures when a selected project's finance is incomplete.
- PMO snapshot templates and the unified PMO digest label incomplete or restricted financial totals as unavailable. The legacy threshold-alert endpoint now gates financial reads on `Financial_Monitoring.view` permission. It also preserves incomplete budget/actual values as unavailable, excludes invalid rows from numeric burn/variance calculations, and reports financial data coverage separately rather than silently treating blanks as zero. The separate `Presentation.html` executive financial roll-up also preserves unavailable amounts, null burn/variance values, and blank financial edit fields; legitimate negative variances remain visible.


## Automated validation

Latest successful GitHub Actions runs on code-tested commit `7a34974083005b3bf36da4e6733a576cde71e743`:

| Workflow | Run | Result |
|---|---:|---:|
| Project Controls Tests | [46996511748](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996511748) | 117 passed, 0 failed |
| Project Health Tests | [46996511926](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996511926) | 126 passed, 0 failed |
| PMO Snapshot Insert Integrity Tests | [46996512038](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996512038) | 172 passed, 0 failed |

**All three workflows passed on that earlier commit: 100 + 109 + 155 test executions, 0 failures.** Workflow suites overlap; this is not a unique-test count. These are GitHub Actions Node/mock/static regression results. They do not prove Apps Script deployment or live Google Sheets behavior. A fresh run for the current branch head is still pending.

## Calculation and data limitations

- CPM currently supports Finish-to-Start dependencies with zero lag only.
- CPM duration values are baseline working-day units; the engine does not apply a project workweek, weekend, holiday, resource calendar, or date conversion. The configured Apps Script project timezone is used for reporting cutoffs.
- The native Apps Script CPM summary and the Node CPM engine are separately implemented; the Node modules are not imported directly by Apps Script.
- The EVM calculation engine is tested, but live PMS PV and EV are deliberately not inferred. Existing budget, commitment, and actual-spend fields do not establish an approved time-phased cost baseline. SPI/CPI/EVM forecasts must remain unavailable until suitable approved baseline and control-period data exists.
- No cost-baseline schema migration, new persistent alert registry, scheduled notifications, or automatic threshold configuration is included in this checkpoint.
- Project and module access checks are enforced server-side. The dashboard is read-only.

## Outstanding Phase 2 work

1. Complete PR #104 review and final CI status verification; keep changes off `main` until review/approval.
2. Continue auditing residual legacy financial/report paths for fallback-to-zero behavior. A further pass has hardened the legacy threshold-alert finance calculation and cross-module schedule-risk/client-presentation progress payloads; their new regression assertions still require a fresh CI execution. The separate presentation progress/finance views, portfolio financial summaries, executive roll-up, PMO snapshot text, unified digest, and threshold-alert permission gate have been hardened. The threshold-alert finance calculations were additionally changed to reject incomplete values and expose coverage status; schedule-risk and cross-module work endpoints now apply module permission gates, and portfolio KPI permission/coverage behavior and Project Overview module authorization are hardened. Portfolio pending-deliverable metrics and legacy schedule-risk/cross-module deliverable rows also require `Deliverables.view`; restricted counts remain unavailable. Regression assertions now cover these Gantt, project-overview, executive/threshold-alert, Team Workload, and additional legacy numeric availability changes. Fresh latest-head CI passed on `7a34974083005b3bf36da4e6733a576cde71e743`.
3. CPM calendar and forecasting limitations are now documented in `PHASE2_CPM_CALENDAR_AND_FORECAST_LIMITATIONS.md`. Extending relationship/calendar support remains gated on independently verified date and working-calendar rules.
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
- [PHASE2_CPM_CALENDAR_AND_FORECAST_LIMITATIONS.md](PHASE2_CPM_CALENDAR_AND_FORECAST_LIMITATIONS.md) — current FS/zero-lag working-day scope, unsupported calendar/forecast behavior, and future approval gates.


### Additional legacy presentation coverage — 2026-12-03
- The published `Presentation.html` project-overview WBS charts previously converted missing/invalid main WBS, sub WBS, and activity progress to numeric zero while calculating earned-weight values. This could make incomplete records appear as zero progress and understate earned progress.
- The presentation now validates weights and progress independently, leaves unavailable chart points as null gaps, and withholds earned-weight values when any required input is unavailable. Published progress-log rows and print views in both the dashboard and published presentation preserve unavailable progress as an em dash; cross-module work rows preserve null progress; editing incomplete log or Gantt records leaves the field blank rather than pre-filling zero.
- Added regression assertions in `tests/project-overview-progress-display.test.js` for the published presentation path.
- Static source review confirms the targeted presentation chart and log paths no longer use the identified fallback-to-zero expressions. A fresh CI run on the updated branch head is still required.


### Published presentation workload coverage — 2026-12-03
- The legacy published `Presentation.html` Team Workload view previously treated null active allocation as zero in its average utilization and per-person table. It could consequently show false zero utilization or 100% available capacity when source allocations were incomplete.
- The view now retains the API allocation coverage status, withholds average utilization and over-allocation totals unless coverage is complete, and marks incomplete individual allocations as unavailable.
- Added regression assertions in `tests/project-overview-progress-display.test.js`. Repository-level CI has not yet reported a run for the latest branch head.


### Additional legacy numeric availability pass — 2026-12-03
- Corrected the WBS and Activity tables in both the dashboard and published presentation so missing weights and baseline durations display as unavailable rather than 0; missing schedule variance displays as an em dash, while valid zero and negative variance values remain intact.
- Corrected Team Workload assignment tables and edit forms so missing allocation percentages display and remain blank rather than becoming 0%.
- Corrected published Daily Progress Log quantity tables and edit forms so missing quantities remain unavailable/blank rather than becoming zero.
- Corrected Procurement quantity display and edit defaults so missing quantity and unit cost remain unavailable/blank rather than being inserted as 0 or a fabricated quantity of 1.
- Corrected project financial edit forms in the published presentation to preserve missing contract value and approved budget as blank.
- Corrected PMO snapshot variance cards in both dashboard and published presentation so missing/non-finite budget variance displays as unavailable, not 0.00.
- Added regression assertions to `tests/project-overview-progress-display.test.js` for these display and edit-form paths.
- All changes remain on `pms-modernization/phase2-mainline`; latest-head CI must pass before these fixes can be treated as validated.


### Portfolio workload coverage follow-up — 2026-12-03
- The portfolio over-allocation KPI in both dashboard and published presentation now displays unavailable when workload coverage is incomplete, rather than reporting zero over-allocated staff.
- The dashboard resource roll-up now rejects blank, invalid, non-finite, or negative aggregate allocation values and displays Allocation Unavailable rather than calculating false spare capacity.
- Added regression coverage for nullable portfolio over-allocation totals and invalid resource-rollup values.
- Fresh CI passed on source head `7a34974083005b3bf36da4e6733a576cde71e743`: Project Controls 117/117, Project Health 126/126, PMO Snapshot Integrity 172/172.


### Module reference permission audit — 2026-12-03
- The legacy `apiGetProjectReferenceNames` endpoint previously checked project assignment but then read project names, WBS/activity names, and Team Workload employee names without independently enforcing each source module's view permission.
- Updated the endpoint to return each reference map only when the caller has the corresponding `Projects.view`, `WBS_Schedule.view`, or `Team_Workload.view` permission. Restricted source sheets are not read; denied modules return empty reference maps.
- Added regression coverage for no module access, schedule-only access, and workload-only access in `tests/apps-script-controls-endpoint.test.js`.
- Validation on commit `4c94707e3837b268a25dbd236b7d654022725ef1`:
  - Project Controls: 118 passed, 0 failed — [run #47004759321](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759321).
  - Project Health: 127 passed, 0 failed — [run #47004759295](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759295).
  - PMO Snapshot Integrity: 172 passed, 0 failed — [run #47004759340](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759340).
- All three workflows passed on the same commit. The checks are Node/mock/static repository tests; they do not replace real Apps Script identity, browser, or isolated Google Sheets staging acceptance.


### Cross-module reference permission follow-up — 2026-12-03
- Continued the legacy read-endpoint audit and corrected additional secondary-data disclosure paths:
  - `apiGetProgressAndWeeklyReports` now gates WBS/activity reference rows by `WBS_Schedule.view`, weekly rows by `Weekly_Reports.view`, and project details by `Projects.view`.
  - `apiGetProjectControlRegistry` now reads WBS reference rows only when `WBS_Schedule.view` is granted.
  - `apiGetGanttAndBaselines` now withholds schedule/baseline rows without `WBS_Schedule.view` and project metadata without `Projects.view`; a safe empty project metadata shape preserves the existing UI contract.
  - `apiGetProjectModuleReportData` now omits project name metadata without `Projects.view` while preserving a safe response shape for report rendering.
- Added regression tests in `tests/apps-script-controls-endpoint.test.js` to verify denied module reads are not performed and allowed modules still return their data.
- Latest source/test head validated: `e7bb975d487c9a3ef06dc1f1cb33ab2082ef0ff4`.
- Project Controls: 122 passed, 0 failed — [run #47005263492](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263492).
- Project Health: 131 passed, 0 failed — [run #47005263449](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263449).
- PMO Snapshot Integrity: 172 passed, 0 failed — [run #47005263530](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263530).
- All three workflows passed on the same source/test head. These are repository-level Node/mock/static checks, not Apps Script runtime or live staging acceptance.

## Final repository implementation disposition — 2026-12-03

This section supersedes earlier checkpoint statements in this file that described PR #104 as draft, unmerged, or awaiting a fresh CI run.

- **PR #104:** merged into `main` by squash merge.
- **Merge commit:** `38af4be465685013cfa6165bb4cd7255b01542ac`.
- **Merged implementation:** [PR #104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104).
- **Latest pre-merge CI on exact source/test head `bd4f6de4dbb426b746edaffd4df73dbe462388cf`:**
  - Project Controls: 124 passed, 0 failed — [run #47084911434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911434).
  - Project Health: 133 passed, 0 failed — [run #47084911424](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911424).
  - PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47084911421](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911421).
- **Post-merge CI on `main` merge commit `38af4be465685013cfa6165bb4cd7255b01542ac`:**
  - Project Controls: 124 passed, 0 failed.
  - Project Health: 133 passed, 0 failed.
  - The PMO Snapshot Insert Integrity workflow was not configured for push events on `main`; its successful pre-merge PR run above remains the validation record.
- **Source handover:** Phase 2 source handover artifact is generated by the repository's free GitHub Actions workflow; see the Phase 2 acceptance checklist for the artifact details.
- **User testing:** manual review/testing was waived at the user's direction. No Apps Script runtime, real-identity permission, isolated Google Sheets, or deployed browser acceptance is claimed.
- **Production boundary:** no production Apps Script deployment, live spreadsheet modification, schema migration, trigger, or notification dispatch was performed.

Phase 2 repository implementation is complete and merged. Deployment acceptance is separate and remains unperformed. Organization-dependent capabilities (calendar conversion, live EVM, numeric health-score policy, persistent alert lifecycle and notifications) remain gated by approved business rules and source data.
