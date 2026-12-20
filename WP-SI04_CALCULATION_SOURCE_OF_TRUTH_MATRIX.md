# WP-SI04 — Calculation Source-of-Truth Matrix

**Status:** Initial source map — audit in progress  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms  
**Related kickoff:** WP-SI04_PROGRESS_MEASUREMENT_GOVERNANCE_AUDIT.md

## 1. Calculation layers

| Layer | Source | Responsibility | Audit interpretation |
|---|---|---|---|
| Persisted policy | Projects.Progress_Method; Projects.Rollup_Weight_Basis | Legacy measurement/weight compatibility and selected roll-up basis | Inputs, not calculated outputs. Blank new fields invoke legacy compatibility. |
| Execution measurement | Activity / Task Progress_Measurement_Method, Actual_Progress, quantity fields, unit and Progress_Updates evidence | Validate and derive the accomplishment percentage at an execution leaf | Pure domain rules are in ProgressMeasurement.gs; legacy Task behavior remains in Database.gs. |
| WBS relationship validation | validateTaskParentChain_ | Establish valid Project → Module → Activity → Task parent chains and classify orphan/invalid records | Must precede all calculation paths; no silent repair/reparenting. |
| Read-side WBS projection | buildProjectWbsProgressProjection_ | Build assigned project weights, effective Task/Activity progress, and orphan inventory without persisting a roll-up | Shared projection entry point for current read-side APIs. |
| Read-side summary | calculateProjectProgressSummaryFromProjection_ | Derive Module, Activity and Project planned/actual summaries from the projection | Shared summary entry point; denominator, empty-scope and rounding behavior require full rule audit. |
| Persisted roll-up | recalculateProjectProgressEngine_ | Recalculate and write parent Activity/Module/Project progress and status | Separate mutation-side calculation implementation. Its parity with read-side projection/summary is a primary SI04 audit target. |
| Historical evidence | Progress_Updates, Weekly_Reports, PMO_Snapshots, Project_Baselines | Preserve submitted/approved progress evidence and period/baseline snapshots | These records have distinct meanings and must not be treated as interchangeable current-state calculations. |
| Financial monitoring | Financial_Monitoring / procurement / Executive Dashboard financial aggregates | Budget, actual spend, commitments and forecast monitoring | Not EVM PV/EV/AC. EVM indices remain unavailable without the required time-phased WBS-linked data. |

## 2. Read-side API consumer map

The following Code.gs functions call both buildProjectWbsProgressProjection_ and calculateProjectProgressSummaryFromProjection_ (11 call sites observed at the inspected branch checkpoint):

| API / function | Consumer purpose | Source-level observation |
|---|---|---|
| apiGetProjectOverviewData | Project Overview and weekly narrative | Uses shared projection/summary; Module narrative derives effective progress and assigned/earned project weight. |
| apiGetPortfolioData | Portfolio project rows | Computes effective overall planned/actual progress per visible Project; catches calculation errors and marks progress unavailable. |
| apiGetProjectRegisterData | Project Register | Uses shared summary; detailed field/label behavior remains to be traced. |
| apiGetProjectWbsAndSchedule | WBS hierarchy / schedule data | Uses shared projection/summary; individual returned fields require parity inspection. |
| apiGetGanttAndBaselines | Gantt and baseline view | Uses shared projection/summary; actual/forecast/baseline schedule fields remain a separate schedule domain. |
| apiGetProgressAndWeeklyReports | Progress Log / Weekly Reports | Uses shared summary and projection for displayed progress; selector eligibility and status filtering require further audit. |
| apiSaveWeeklyReport | Weekly report persistence | Reads shared summary for current progress when creating/updating a historical report snapshot. |
| apiGetExecutiveDashboardData | Executive Dashboard | Uses shared summary for project progress; financial aggregate values remain separate from EVM. |
| apiExportScopedDatasetCsv | Scoped CSV export | Uses shared projection/summary; exported dataset labels and unavailable-value behavior require further review. |
| apiGetPresentationScopeOptions | Client Presentation scope selector | Uses shared projection/summary; selection and displayed progress require further review. |
| apiGenerateClientPresentation | Client Presentation generation | Builds effective Module/Activity/Task rows and Project summary from shared projection. |
| apiGetProjectModuleReportData | Project / Module report | Uses shared projection/summary; report-period and current-state distinctions require further review. |

Note: the count above is 12 distinct API/function consumers in the observed list; there are 11? This inventory must be reconciled against exact call sites and should not be used as a numeric acceptance metric until the final matrix is verified.

## 3. Core helper map

| Helper | File | Role / initial observation |
|---|---|---|
| getProgressMeasurementMethod_ | ProgressMeasurement.gs | Blank Progress_Measurement_Method maps to LEGACY_COMPATIBILITY. |
| validateProgressMeasurement_ | ProgressMeasurement.gs | Validates legacy, quantity, manual percentage, binary milestone and disabled LOE methods. |
| getEffectiveExecutionProgress_ | ProgressMeasurement.gs | Returns explicit validity/availability and effective execution progress; legacy Task handling delegates to existing Task helper. |
| getProjectRollupWeightBasis_ / assertValidRollupWeightBasis_ | ProgressMeasurement.gs | Resolve and validate legacy, technical and manual roll-up basis. |
| getProjectRollupWeight_ | ProgressMeasurement.gs | Resolves Module/Activity/Task technical or manual weight values, with legacy compatibility behavior. |
| buildProjectWbsProgressProjection_ | Database.gs | Validates parent chain, computes project-assigned weights and effective execution progress, and records orphan Tasks. |
| calculateProjectProgressSummaryFromProjection_ | ProgressMeasurement.gs | Derives hierarchy summaries from projection maps. |
| recalculateProjectProgressEngine_ | Database.gs | Persisted roll-up writer; appears to implement its own traversal/weighting/status calculations rather than simply persisting the read-side summary. |
| getEffectiveTaskActualProgress_ / getEffectiveActivityActualProgress_ | Database.gs | Legacy and explicit-method effective execution progress behavior. |

## 4. Initial governance risks / questions (not final defects)

1. **Two calculation paths:** read-side projection/summary and persisted recalculateProjectProgressEngine_ are separate implementations. Compare all weight basis, parent-chain, eligibility, status, planned-progress, rounding and zero-denominator rules to ensure writes and reads cannot disagree.
2. **Progress Log candidate rules:** apiGetProgressAndWeeklyReports uses effective progress but also filters by status (Not Started / In Progress). Verify Completed status and 100% effective progress behavior for each measurement method, including approved binary evidence and legacy quantity fallback.
3. **Invalid explicit measurement data:** explicit quantity/milestone/manual validation may throw or return unavailable. Verify every consumer handles the same invalid state and does not silently substitute raw percentages or display a false zero.
4. **Manual allocation:** verify exact 100% sibling requirements at each parent level and consistency between projection and persisted recalculation, including zero-weight children.
5. **Technical weights:** verify non-negative vs positive denominators, fallback behavior and comparable basis across Modules, Activities and Tasks.
6. **Empty and invalid hierarchy:** verify empty Module/Project, archived children, orphan Tasks, direct Module-to-Task compatibility and cross-project records across both paths.
7. **Snapshots and reports:** verify submitted historical values remain distinguishable from the current WBS-derived state and do not contaminate live calculations.

## 5. Evidence and limitations

- Source inspected on branch pms-modernization/workspace-actions-and-compact-forms: Database.gs, Code.gs, ProgressMeasurement.gs, Presentation.html and index.html.
- The read-side projection and summary call sites were enumerated in Code.gs; a separate persisted roll-up engine exists in Database.gs.
- No application source or schema changes were made for this matrix.
- No new tests or CI runs are claimed here. Runtime, browser, live Sheets/Drive, identity/role and production behavior remain outside this source-only audit.
- The consumer inventory is provisional and must be reconciled before exit; this document deliberately distinguishes observed call paths from final acceptance findings.
