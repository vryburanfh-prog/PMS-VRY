# WP-SI04 — Consumer Parity Audit

**Status:** Source-callsite and unavailable-state review completed; runtime acceptance excluded  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms

## 1. Authoritative calculation path

Current WBS progress is derived from the shared projection and summary:
- Database.gs: validateTaskParentChain_ and buildProjectWbsProgressProjection_ establish valid Project → Module → Activity → Task relationships, calculate effective execution progress/assigned weights, and classify orphan Tasks.
- ProgressMeasurement.gs: calculateProjectProgressSummaryFromProjection_ derives hierarchy planned/actual progress from that validated projection.
- Database.gs: recalculateProjectProgressEngine_ persists the parent Activity/Module/Project roll-up. It remains a separate mutation-side implementation, so parity is established through shared rules and regression coverage rather than by assuming the two code paths are identical.

Historical evidence is separate: Progress_Updates, Weekly_Reports, PMO_Snapshots and Project_Baselines are not current WBS calculations.

## 2. Twelve read-side consumers traced

| Consumer | Current calculation / snapshot contract | Audit status |
|---|---|---|
| apiGetProjectOverviewData | Shared current WBS summary; Weekly Report snapshot actual/planned/date are returned separately. | Current vs submitted snapshot presentation corrected (SI04-F09). |
| apiGetPortfolioData | Shared summary per visible Project; unavailable progress remains unavailable. | Source-linked; unavailable/error behavior covered by shared summary. |
| apiGetProjectRegisterData | Shared summary for Project planned/actual values. | Source-linked; field-label/format review remains in exit review. |
| apiGetProjectWbsAndSchedule | Shared projection/summary for WBS rows; schedule dates/dependencies remain separate schedule facts. | Source-linked. |
| apiGetGanttAndBaselines | Shared progress summary alongside baseline/forecast schedule fields. | Source-linked; schedule semantics remain governed by WP-SI03. |
| apiGetProgressAndWeeklyReports | Shared current summary plus historical Progress Log/Weekly Report records. | Current-state and evidence records remain distinct. |
| apiSaveWeeklyReport | Defaults omitted snapshot values from current WBS summary; stores submitted period values separately. | Snapshot contract traced; authorized edits replace the same Report_ID and are audited, not immutable/versioned. |
| apiGetExecutiveDashboardData | Shared WBS progress; financial aggregates remain separate from monetary EVM. | EVM boundary explicitly retained (SI04-F11). |
| apiExportScopedDatasetCsv | Shared projection/summary for scoped exports. | Source-linked; final column/label/unavailable formatting check remains. |
| apiGetPresentationScopeOptions | Shared projection/summary for scope selection. | Source-linked. |
| apiGenerateClientPresentation | Effective Module/Activity/Task rows and Project summary from shared projection. | Effective hierarchy output corrected in preceding source work; field-level presentation check remains. |
| apiGetProjectModuleReportData | Shared projection/summary for Module reporting. | Source-linked; period/current-state labels remain in final report review. |

The list records observed API callsites, not a claim that every displayed/exported field has passed full acceptance.

## 3. Parity findings and corrections

- SI04-F01: persisted direct Module Task roll-up now uses effective Task progress, matching read-side measurement.
- SI04-F02: technical assigned-weight numerators and denominators use the selected technical WBS basis consistently.
- SI04-F03: explicitly submitted planned/actual percentages are range-checked; read-side planned values match persisted clamping.
- SI04-F04: legacy Completed/0% promotion remains distinct from explicit measurement methods; binary milestone completion requires approved evidence.
- SI04-F05: zero-weight Modules retain accurate local progress while contributing zero to Project progress.
- SI04-F06: read-side grouping uses validated parent-chain Task maps; orphan Tasks cannot turn a valid Activity leaf into a Task-bearing parent.
- SI04-F07: derived Task-bearing Activity progress is rounded to two decimals before Module/Project aggregation.
- SI04-F08: no-active-Module Project scope is unavailable/null; active empty Modules resolve to 0%; non-empty zero technical denominators fail closed.
- SI04-F09: current WBS progress and submitted Weekly Report snapshots are shown separately.
- SI04-F10: WBS structural parent changes are approval-gated and baseline-revision controlled.
- SI04-F11: Earned Project Weight is explicitly not monetary Earned Value.

## 4. Exact-head source regression evidence

- Code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349.
- Regression commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity run 50568709029: 136/136 passed.
- WP-SI01 Consolidated Source Regression run 50568708973: 266/266 passed.
- WP-SI03 Progress Measurement Contract run 50568691254: 11/11 passed.
- WP-SI02 Source Integrity run 50568691334: 151/151 passed.
- Additional code-commit suites: Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

## 5. SI04-F12 — unavailable-state propagation

The final consumer review found and corrected several raw-progress fallbacks:
- WBS/Schedule and Gantt APIs now null effective/raw progress when the shared Project summary is unavailable. Gantt includes an explicit reason.
- Project Overview and Progress/Weekly Reports no longer substitute stored Actual_Progress/Planned_Progress when the summary is unavailable. Project Overview's Module planned field now uses its Module summary (not an out-of-scope Activity summary variable).
- Presentation scope options now load Project/Module/Activity/Task sources correctly, use the shared projection/summary, and label unavailable progress instead of returning stored percentages.
- Generated Client Presentation facts no longer substitute raw WBS progress when the summary is unavailable.
- CSV, Project Register, Portfolio, Executive Dashboard and Module Report retain blank/null unavailable values. Module Report now renders an explicit warning rather than coercing null to 0%.
- Project Overview, Gantt, Progress/Weekly and Module Report UI render an unavailable warning; the presentation scope picker labels unavailable values.

### Exact regression evidence
- Code commit: 94dfa64206dcec2cc98389a5591734133d43916c.
- WBS Consumer Parity: 138/138, run 50569537430, test commit ee2beaa3b8631eed7e4ac02fdc96a95ee679d098.
- WP-SI01 Consolidated: 268/268, run 50569537449, same test commit.
- WP-SI02 Source Integrity: 154/154, run 50569560051, test commit 6c1ab1722d754ede63e485a36aeb8198d07436e5.
- WP-SI03 Progress Measurement: 11/11, run 50569527568.
- Project Progress / Client Presentation Security: 36/36, run 50569527614.
- Other affected suites on the same code commit passed: Database Schema, Database Import, WBS Leaf, Weekly Report, Composite Permission and Dependency/Archive.

All evidence is zero-cost Node source/mock testing. Apps Script runtime, browser, live Sheets/Drive, identity/role and production acceptance remain untested.


## 6. SI04-F13 — baseline-defining state comparison

The approved change-aware baseline revision rule is implemented in Code.gs. The current comparison includes Project progress method/roll-up weight basis and project baseline/planned schedule dates; full Module, Activity and Task rows (including identity, parent links, weights, target quantities, measurement methods and structured schedule/planning fields); and active schedule dependencies. The source schema maps MAIN_WBS to Module, SUB_WBS to Activity and ACTIVITIES to Task, so all three execution WBS levels are covered.

Operational actual quantities/progress, planned progress, status, timestamps, audit metadata and free-text remarks/comments/notes are excluded from the revision signature. Actual-only movement does not create a baseline revision. Deferred manual weight-only edits are detected at the next approved weighted recalculation. Initial baseline creation is supported; malformed latest snapshot JSON fails closed. Explicit manual baseline capture remains a separate always-capture action.

The baseline snapshot itself contains only progress configuration, project schedule, Module/Activity/Task rows and active dependencies; it does not include the separate Financial_Monitoring, Risks, Issues, Team_Workload or Procurement_Logistics records. Those datasets are therefore outside this WP-SI04 progress/schedule baseline comparison, not silently omitted from a broader snapshot.

Regression coverage now includes actual-only change exclusion, weight/parent/schedule/measurement/target/method/dependency/roll-up-basis changes, row-order normalization, unchanged recalculation, changed recalculation, initial baseline creation and malformed snapshot fail-closed behavior. Expanded exact-head CI is pending.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.
