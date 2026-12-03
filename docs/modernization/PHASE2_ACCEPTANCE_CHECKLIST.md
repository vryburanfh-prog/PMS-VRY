# Phase 2 Acceptance Checklist — Project Controls & Management Intelligence

**Checkpoint:** 2026-12-03 (merged repository implementation; deployment acceptance remains separate)  
**Implementation PR:** [#104](https://github.com/vryburanfh-prog/PMS-VRY/pull/104)  
**Status:** Repository implementation complete and merged into `main`; not production-deployed.

## A. Repository implementation

- [x] CPM calculation engine validates activity IDs, durations, dependencies, cycles, and critical path/float.
- [x] EVM calculation engine validates inputs and marks zero-denominator ratios unavailable.
- [x] Current CPM calendar and forecasting limitations are documented separately, including unsupported date conversion, dependency/lag scope, and governance gates for future forecast enablement.
- [x] PMS adapter maps current schedule, dependency, baseline, progress, risk, issue, milestone, and financial record fields.
- [x] Baseline snapshot comparison identifies changed, missing, and snapshot-only activities.
- [x] Apps Script project-controls endpoint enforces project and module permissions and returns read-only, project-scoped data.
- [x] Portfolio controls endpoint derives projects from the existing authorized portfolio API.
- [x] Portfolio watchlist and project drill-down display aggregate controls indicators.
- [x] Early-warning alerts are stable, deterministic, aggregate-only, and distinguish actionable conditions from information/coverage gaps.
- [x] Configurable weighted health scoring model requires explicit organization thresholds, directions, weights, and point mappings; incomplete inputs withhold the score.
- [x] New endpoints are registered in the authenticated API allowlist.
- [x] WBS Schedule permission gates portfolio progress data and progress rollups require complete visible-project coverage.
- [x] Denied schedule modules remain unavailable across derived baseline, progress, and schedule metrics.
- [x] Financial warnings in the new Project Controls adapter do not coerce missing or invalid amounts to zero; weighted progress and calendar dates are strictly validated.
- [x] Project-overview WBS charts, earned-weight rollup, donut chart, weekly narrative metrics, Gantt progress banner, Phase 8 KPIs, and portfolio progress chart preserve missing/invalid progress as unavailable.
- [x] Separate `Presentation.html` progress widgets, portfolio/register tables, weekly-report cards, and print views preserve unavailable progress and leave missing edit inputs blank.
- [x] Legacy cross-module schedule-risk progress and client-presentation payloads preserve missing/invalid progress as unavailable; items without a usable target date are classified as data unavailable rather than on track.
- [x] Apps Script project-overview and progress-report APIs preserve missing/invalid project and WBS progress, weights, and quantities as null; dependent earned-weight calculations are unavailable when source inputs are incomplete.
- [x] Regression coverage for browser and server-side nullable progress behavior runs in all three CI workflows.
- [x] Procurement & Financial Monitoring read-only API preserves incomplete financial amounts and totals as unavailable; UI formatting distinguishes unavailable from genuine zero.
- [x] Legacy portfolio and executive financial rollups use nullable sums for budget, committed, actual, and variance values; missing/invalid source amounts remain unavailable.
- [x] PMO snapshot metrics preserve missing project finance and do not substitute portfolio totals for an incomplete selected project; snapshot text and unified digest label unavailable amounts.
- [x] Legacy threshold-alert financial reads are gated by `Financial_Monitoring.view` permission.
- [x] Legacy schedule-risk and cross-module work endpoints now gate WBS schedule, milestone, and permit rows by their module view permissions and disclose excluded modules instead of treating restricted data as empty. The schedule-risk digest also counts accessible records with missing/invalid target dates instead of silently omitting them from coverage.
- [x] Legacy portfolio KPIs now withhold procurement and permit/approval metrics when their module permissions are absent, and withhold resource-utilization averages when workload access is denied or workload coverage is incomplete.
- [x] Portfolio pending-deliverable metrics and legacy schedule-risk/cross-module deliverable rows are gated by the `Deliverables` view permission; restricted deliverable counts are returned as unavailable.
- [x] Project Overview now enforces WBS Schedule, Milestones, Risks, Issues, Deliverables, Progress, and Weekly Reports view permissions before reading and returning their data; restricted sections render as unavailable rather than zero or empty-success metrics.
- [x] The main interactive Gantt preserves missing/invalid progress and missing weight/quantity/duration basis values; assigned and earned weights become unavailable when their required basis is incomplete. Blank quick-edit progress stays blank and invalid nonblank progress is rejected.
- [x] Daily Progress Log save/review paths preserve blank progress and quantity values; invalid nonblank values are rejected, and approving a log with unavailable progress does not reset its linked activity to 0%.
- [x] Weekly Report save paths now default only from valid project progress, preserve explicitly blank values, retain existing values when omitted on update, and reject invalid nonblank percentages.
- [x] Executive dashboard and threshold alerts gate workload/procurement/progress data by module permission; incomplete workload allocations no longer generate false zero-utilization or under-allocation results.
- [x] Team Workload rollups preserve missing/invalid allocation percentages as unavailable and withhold utilization/over-allocation conclusions when active allocation coverage is incomplete.
- [x] Financial Monitoring and Procurement save paths preserve blank monetary/quantity inputs, validate nonblank non-negative amounts, and compute procurement totals only when both quantity and unit cost are available.
- [x] Project create/update paths preserve blank contract value, approved budget, and overall progress fields; nonblank amounts and percentages are validated before saving.
- [x] Residual zero-default scan across `Code.gs`, `index.html`, and `Presentation.html` leaves only structural sequence/zero-lag defaults and internal revision numbering; reporting inputs no longer silently coerce missing progress, weight, quantity, allocation, or financial values to zero.
- [x] Main WBS, Sub WBS, and Activity save paths preserve missing weights, quantities, durations, and progress instead of silently storing zero; invalid nonblank progress is rejected.
- [x] Legacy threshold-alert financial calculations now reject missing, invalid, negative, or non-finite budget/actual values instead of converting them to zero; unavailable financial-row coverage is reported separately and does not become a budget alert.
- [x] Presentation financial roll-up preserves null amounts/burn/variance, keeps financial edit fields blank when source values are missing, and displays valid negative variances.
- [x] Additional residual numeric display/edit audit: legacy WBS weights and durations, activity schedule variance, workload allocation, procurement quantity/unit cost, daily-log quantity, project contract/budget edit fields, and PMO snapshot variance now preserve unavailable values; regression assertions added. Continue scanning any remaining report surfaces during final review.
- [x] Portfolio over-allocation KPI now remains unavailable when workload coverage is incomplete; dashboard resource rollups reject blank, invalid, non-finite, or negative allocation totals instead of interpreting them as spare capacity.
- [x] Published presentation Team Workload rollups now withhold average utilization and over-allocation counts when allocation coverage is incomplete; individual incomplete resource rows display `Allocation Unavailable` rather than 0% free capacity.
- [x] Published `Presentation.html` project-overview weighted-progress charts now preserve missing/invalid WBS and activity progress as chart gaps; earned-weight values are unavailable when either weight or progress is incomplete, cross-module work rows show missing progress as unavailable, and published progress-log tables and print views in both dashboard and published presentation paths display an em dash instead of zero; incomplete edit fields remain blank.
- [x] Existing Phase 1 regression suite remains green.
- [x] Legacy project reference-name API now checks `Projects.view`, `WBS_Schedule.view`, and `Team_Workload.view` independently and avoids reading restricted module sheets; regression tests cover denied, schedule-only, and workload-only access.
- [x] Progress/weekly reports, project-control registries, Gantt/baseline reads, and module report exports now gate secondary project/schedule references by their source module view permissions.

## B. Automated validation

- [x] Project Controls Tests: 100 passed, 0 failed — [run #46996511748](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996511748) — 117 passed, 0 failed.
- [x] Project Health Tests: 109 passed, 0 failed — [run #46996511926](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996511926) — 126 passed, 0 failed.
- [x] PMO Snapshot Insert Integrity: 155 passed, 0 failed — [run #46996512038](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46996512038) — 172 passed, 0 failed.
- [x] Re-run all three CI workflows against the latest Phase 2 code head after the residual legacy-reporting changes; all three passed on `7a34974083005b3bf36da4e6733a576cde71e743`.
- [ ] Apps Script deployment/runtime acceptance (not performed by user direction).
- [ ] Permission tests with real staging identities and project assignments (not performed).
- [ ] Google Sheets schema/record validation in an isolated staging copy (not performed).
- [ ] Browser/UI acceptance against the deployed staging web app (not performed).

**Latest verified automated runs on code-tested commit `7a34974083005b3bf36da4e6733a576cde71e743`:** 115 Project Controls, 124 Project Health, and 170 PMO Snapshot test executions; all passed. Suites overlap, so this is not a unique-test count. These are repository-level Node/mock/static checks, not live Apps Script or Google Sheets acceptance.

## C. Governance and data dependencies

- [ ] Approve CPM relationship types, lag/lead semantics, project workweek, holiday calendar, and date conversion rules before extending beyond FS/zero-lag working-day calculations.
- [ ] Approve the time-phased PV/EV/AC data contract and cost baseline provenance before enabling live SPI/CPI/EVM forecasts.
- [ ] Approve health dimensions, threshold bands, weights, score points, and ownership before publishing a numerical project-health score.
- [ ] Approve alert lifecycle, assignment, acknowledgement, resolution, recurrence, audit, and retention policy before creating a persistent alert register.
- [ ] Approve recipients and escalation rules before enabling notifications.

## D. Release boundary

- [x] No production Apps Script deployment performed.
- [x] No live Google Sheet data modified.
- [x] No database schema migration performed.
- [x] No triggers or notification dispatch enabled.
- [x] PR #104 merged into `main` at `38af4be465685013cfa6165bb4cd7255b01542ac` after successful source-level CI.
- [x] Versioned Phase 2 source handover package generated from `main`; artifact integrity verified.
- [ ] Controlled staging acceptance before any future production promotion (not performed).

## Acceptance decision

Phase 2 **repository implementation is complete**: PR #104 is merged and the source handover package has been produced. **Deployment acceptance is not complete** because staging/runtime checks were not performed. The data-governance items in section C must be resolved before the corresponding advanced capabilities are enabled. The data-governance items in section C must be resolved before the corresponding advanced capabilities are enabled.


### Latest permission-boundary validation — 2026-12-03
- [x] Project Controls Tests: 118 passed, 0 failed — [run #47004759321](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759321).
- [x] Project Health Tests: 127 passed, 0 failed — [run #47004759295](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759295).
- [x] PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47004759340](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47004759340).
- [x] All three workflows passed on the same commit: `4c94707e3837b268a25dbd236b7d654022725ef1`.
- [ ] Apps Script runtime, real-identity permission, isolated Sheets, and deployed browser acceptance remain outstanding.


### Cross-module permission follow-up validation — 2026-12-03
- [x] Project Controls Tests: 122 passed, 0 failed — [run #47005263492](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263492).
- [x] Project Health Tests: 131 passed, 0 failed — [run #47005263449](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263449).
- [x] PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47005263530](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47005263530).
- [x] All three workflows passed on source/test head `e7bb975d487c9a3ef06dc1f1cb33ab2082ef0ff4`.
- [ ] Apps Script runtime, real-identity permission, isolated Sheets, and deployed browser acceptance remain outstanding.

### CPM whole-working-day validation follow-up — 2026-12-03

- [x] Final CPM consistency review found that the Apps Script CPM adapter accepted fractional `Baseline_Duration` values although the calculation module and documented contract require whole-number working-day durations.
- [x] Updated `buildAppsScriptCpmSummary_` to reject fractional baseline durations as unavailable/invalid rather than calculating a fractional working-day network.
- [x] Added a regression case using a 1.5-day duration to `tests/apps-script-controls-endpoint.test.js`.
- [x] All three GitHub Actions workflows passed against the exact source/test head `9e158dca3d0cd1c34cd2c329af5da27fee2cd79f`:
  - Project Controls Tests: 122 passed, 0 failed — [run #47083333103](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083333103).
  - Project Health Tests: 131 passed, 0 failed — [run #47083333134](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083333134).
  - PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47083333248](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083333248).
- [ ] Apps Script runtime, real-identity permission tests, isolated Google Sheets staging, and deployed browser acceptance remain outstanding; repository CI does not replace those checks.

### Baseline snapshot integrity follow-up — 2026-12-03

- [x] The Node/PMS adapter now rejects malformed baseline snapshot objects, missing `activities` arrays, empty or JSON-null snapshots, missing activity identifiers, and duplicate activity identifiers instead of silently treating corrupted snapshots as valid comparisons.
- [x] Regression coverage added in `tests/pms-project-controls.test.js` for malformed shape, empty/null snapshots, unidentified activities, and duplicate activity IDs.
- [x] All three GitHub Actions workflows passed against exact source/test head `dc33f6f078231015b4e95b5077d6cfa18bde8446`:
  - Project Controls Tests: 122 passed, 0 failed — [run #47083868529](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083868529).
  - Project Health Tests: 131 passed, 0 failed — [run #47083868287](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083868287).
  - PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47083868761](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47083868761).
- [ ] Apps Script runtime, real-identity permission tests, isolated Google Sheets staging, and deployed browser acceptance remain unperformed. The above CI results are repository-level tests only.

### Authorization fail-closed follow-up — 2026-12-03

- [x] The project-controls API adapter now treats only explicit boolean `true` values as module access grants. Truthy strings or numeric values such as `"false"`, `"true"`, `1`, and `"yes"` do not grant access.
- [x] The portfolio dashboard now requires `context.isAdmin === true` for the administrator schedule-visibility bypass.
- [x] The Apps Script project-controls and portfolio-controls endpoints likewise require an explicit boolean administrator flag for their module-access bypass.
- [x] Regression tests added for truthy non-boolean module flags and administrator flags.
- [x] The three workflows passed on the adapter/dashboard regression-test commit `4be635036adfe9815b9598d4ba3d6148c4a2e29e`: Project Controls 124/124, Project Health 133/133, PMO Snapshot Integrity 172/172. The subsequent Apps Script source-only admin-flag hardening is being revalidated by CI.

### Autonomous source-level acceptance checkpoint — 2026-12-03

The user directed that Phase 2 continue without requiring their manual code review or testing, provided no chargeable services or paid resources are introduced. Work therefore proceeds using repository source review and the existing standard GitHub Actions workflows only.

- [x] The Apps Script project-controls and portfolio-controls module-access gates now grant administrator bypass only for an explicit boolean `true`.
- [x] The Node/PMS adapter and portfolio dashboard also fail closed for non-boolean module/admin flags.
- [x] Regression coverage added for truthy non-boolean access and administrator flags.
- [x] All three workflows passed on the exact latest branch head `bd4f6de4dbb426b746edaffd4df73dbe462388cf`:
  - Project Controls: 124 passed, 0 failed — [run #47084911434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911434).
  - Project Health: 133 passed, 0 failed — [run #47084911424](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911424).
  - PMO Snapshot Insert Integrity: 172 passed, 0 failed — [run #47084911421](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47084911421).
- [x] Workflow definitions use standard `ubuntu-latest` runners, Node.js, checkout/setup-node, and local `node --test` suites. No paid cloud service, paid marketplace service, external test platform, or deployment step is configured in these three workflows.
- [ ] Apps Script runtime, real-identity permission, isolated Google Sheets, and deployed browser acceptance are not performed. The user has waived manual testing; these limitations remain documented and must not be represented as passed.
- [ ] Production deployment is intentionally excluded from this zero-charge source-completion path. No production script or spreadsheet has been changed.



## Final repository implementation acceptance — 2026-12-03

This section supersedes earlier checkpoint statements in this file that describe PR #104 as draft/unmerged or the source handover package as pending.

- [x] PR #104 merged into `main` by squash merge: `38af4be465685013cfa6165bb4cd7255b01542ac`.
- [x] Latest pre-merge source/test commit passed all three workflows: Project Controls 124/124, Project Health 133/133, PMO Snapshot Integrity 172/172 (0 failures in each).
- [x] Post-merge Project Controls and Project Health workflows passed on the exact `main` merge commit: 124/124 and 133/133.
- [x] Phase 2 source handover workflow added and completed successfully on `main`; artifact name: `PMS-VRY-Phase2-Source-Handover`; the latest archive was downloaded and its integrity verified; GitHub Actions retains artifacts for 30 days.
- [x] The source handover ZIP was downloaded and its archive integrity verified.
- [x] No paid test platform, paid cloud resource, production deployment, live spreadsheet modification, schema migration, trigger, or notification dispatch was used.
- [ ] Apps Script runtime, real-identity permission tests, isolated Google Sheets staging, and deployed browser acceptance remain unperformed by user direction. These are not represented as passed.
- [ ] Production deployment acceptance remains outside the Phase 2 source-completion scope. It requires separate release/deployment authorization and cannot be certified from repository tests alone.

**Disposition:** Phase 2 repository implementation is complete and merged. Deployment acceptance and organization-governed future extensions remain separate.

### Post-merge verification and handover package — 2026-12-03

- [x] PR #104 is closed and merged; merge commit: `38af4be465685013cfa6165bb4cd7255b01542ac`.
- [x] Project Controls Tests passed on the exact merge commit: 124 passed, 0 failed — [run #47085195977](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47085195977).
- [x] Project Health Tests passed on the exact merge commit: 133 passed, 0 failed — [run #47085195979](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47085195979).
- [x] PMO Snapshot Insert Integrity passed before merge on the exact tested PR head; its workflow is configured for pull requests but not pushes to `main`.
- [x] Phase 2 handover workflow successfully assembled the archive from `main`; the downloaded inner ZIP passed `unzip -t` integrity verification.
- [x] Phase 2 implementation status and roadmap now record the merged repository disposition.
- [ ] Live Apps Script, real-identity, isolated Sheets, and deployed browser acceptance remain unperformed; production deployment is not included.
