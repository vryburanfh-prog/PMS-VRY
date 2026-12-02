# Phase 2 Implementation Status

**Checkpoint:** 2026-12-02  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/phase2-mainline`  
**Pull request:** [#104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104) — draft, not merged  
**Disposition:** Phase 2 implementation in progress; no deployment performed. Current branch head: `57a3082f7d9c6ab7975674d9b6af1210a0d8f5f7`.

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
- Weighted progress requires complete, valid activity weights and 0–100 progress values; impossible calendar dates are rejected.
- Portfolio milestone warnings recognize Complete/Closed/Achieved statuses, validate actual calendar dates, and support Target_Date/Due_Date fallbacks. The Phase 2 portfolio controls view renders unavailable progress as an em dash rather than a fabricated 0%.
- **Remaining UI consistency issue identified during review:** the pre-existing project-overview WBS charts and weekly narrative cards in `index.html` still coerce some missing/invalid progress inputs to zero. The headline progress KPI handles blank/non-finite values, but the donut chart, WBS chart rows, earned-weight rollup, and narrative metrics are not yet consistently unavailable-aware. This legacy display path is not covered by the current Node/mock/static CI; do not treat the Phase 2 progress-display acceptance as complete until it is corrected and regression-tested.

## Automated validation

Latest successful GitHub Actions runs on the current Phase 2 branch head (`57a3082f7d9c6ab7975674d9b6af1210a0d8f5f7`):

| Workflow | Run | Result |
|---|---:|---:|
| Project Controls Tests | [46907834404](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46889106984) | 76 passed, 0 failed |
| Project Health Tests | [46907834272](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46889106973) | 85 passed, 0 failed |
| PMO Snapshot Insert Integrity Tests | [46907834352](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46889106951) | 135 passed, 0 failed |

**Total: 296 passed, 0 failed.** These are GitHub Actions Node/mock/static regression results. They do not prove Apps Script deployment or live Google Sheets behavior.

## Calculation and data limitations

- CPM currently supports Finish-to-Start dependencies with zero lag only.
- CPM duration values are baseline working-day units; the engine does not apply a project workweek, weekend, holiday, resource calendar, or date conversion. The configured Apps Script project timezone is used for reporting cutoffs.
- The native Apps Script CPM summary and the Node CPM engine are separately implemented; the Node modules are not imported directly by Apps Script.
- The EVM calculation engine is tested, but live PMS PV and EV are deliberately not inferred. Existing budget, commitment, and actual-spend fields do not establish an approved time-phased cost baseline. SPI/CPI/EVM forecasts must remain unavailable until suitable approved baseline and control-period data exists.
- No cost-baseline schema migration, new persistent alert registry, scheduled notifications, or automatic threshold configuration is included in this checkpoint.
- Project and module access checks are enforced server-side. The dashboard is read-only.

## Outstanding Phase 2 work

1. Complete PR #104 review and final CI status verification; keep changes off `main` until review/approval.
2. Extend CPM relationship/calendar support only with independently verified date and working-calendar rules.
3. Define approved time-phased cost baseline and control-period actual-cost source requirements before wiring EVM to live PMS records.
4. Approve organization-owned threshold, weight, direction and score-point configuration before enabling any numeric project-health score in the application. The generic scoring engine is implemented, but no production scoring policy is assumed.
5. Add persistent alert lifecycle, ownership/acknowledgment, aging, closure and audit design; do not enable email or scheduled notifications by default.
6. Extend baseline/current schedule comparison and forecast reporting without writing calculated values back to approved baseline or source records.
7. Prepare controlled staging validation using synthetic data, permission test accounts, and an isolated Apps Script + spreadsheet copy. Production remains out of scope.

## Safety boundary

No production Apps Script project, Google Sheet, Script Property, trigger, baseline, or deployment was modified. No schema migration or notification dispatch was performed. PR #104 remains draft and unmerged.

## Acceptance and governance documents

- [PHASE2_ACCEPTANCE_CHECKLIST.md](PHASE2_ACCEPTANCE_CHECKLIST.md) — repository, automated validation, staging, governance, and release gates.
- [PHASE2_ALERT_LIFECYCLE_DESIGN.md](PHASE2_ALERT_LIFECYCLE_DESIGN.md) — proposed persistent alert lifecycle; not implemented.
- [PHASE2_EVM_DATA_REQUIREMENTS.md](PHASE2_EVM_DATA_REQUIREMENTS.md) — required time-phased PV/EV/AC data contract; not yet available in the current PMS source schema.
