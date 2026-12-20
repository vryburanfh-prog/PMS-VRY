# WP-SI04 — Consumer Parity Audit

**Status:** Source-callsite trace completed; field-level exit review in progress  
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

## 5. Remaining consumer exit checks

1. Complete field-by-field review of CSV export labels, unavailable values and null handling.
2. Complete field-by-field review of generated Client Presentation and Module report current-state vs historical labels.
3. Confirm archived/invalid measurement data never falls back to a raw percentage in each consumer.
4. Reconcile any remaining stale stored summary fields with the shared effective summary; do not silently rewrite historical rows.

All evidence is source/mock only. Apps Script runtime, browser, live Sheets/Drive, identity/role and production acceptance remain untested.
