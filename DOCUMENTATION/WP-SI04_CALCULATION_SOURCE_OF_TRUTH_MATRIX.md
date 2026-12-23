# WP-SI04 — Calculation Source-of-Truth Matrix

**Status:** Source-callsite and unavailable-state consumer review complete; WP-SI04 exit gate remains open for baseline checkpoint policy decision  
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
| Persisted roll-up | recalculateProjectProgressEngine_ | Recalculate and write parent Activity/Module/Project progress and status | Separate mutation-side calculation implementation. SI04-F01 found and corrected direct Module-to-Task effective-progress divergence in both manual and technical weighting paths; broader parity remains under audit. |
| Historical evidence | Progress_Updates, Weekly_Reports, PMO_Snapshots, Project_Baselines | Preserve submitted/approved progress evidence and period/baseline snapshots | These records have distinct meanings and must not be treated as interchangeable current-state calculations. |
| Financial monitoring | Financial_Monitoring / procurement / Executive Dashboard financial aggregates | Budget, actual spend, commitments and forecast monitoring | Not EVM PV/EV/AC. EVM indices remain unavailable without the required time-phased WBS-linked data. |

## 2. Read-side API consumer map

The following Code.gs functions call both buildProjectWbsProgressProjection_ and calculateProjectProgressSummaryFromProjection_ (12 distinct function consumers observed at the inspected branch checkpoint):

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

The 12-function inventory is a source-search result, not a claim that all 12 surfaces have passed detailed parity acceptance. Each consumer still requires field-level tracing and test coverage review.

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

1. **Two calculation paths:** read-side projection/summary and persisted recalculateProjectProgressEngine_ are separate implementations. SI04-F01 corrected direct Module Task effective-progress parity in persisted roll-up. SI04-F02 corrected read-side technical weight allocation so the selected TECHNICAL_WBS_WEIGHT basis is used consistently for both sibling denominators and assigned-weight numerators. Broader parity remains under audit.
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


## 6. SI04-F01 — direct Module-to-Task effective-progress parity

- **Finding:** in recalculateProjectProgressEngine_, direct Module Tasks were rolled up using raw Actual_Progress in both the manual-weight branch and the non-manual branch. The shared read-side projection used getEffectiveTaskActualProgress_, so explicit quantity/milestone/manual measurement could produce a different persisted parent total.
- **Correction:** both persisted roll-up branches now call getEffectiveTaskActualProgress_(task, method) for direct Module Tasks. Legacy behavior remains delegated to the same helper; nested Activity→Task behavior is unchanged.
- **Regression added:** tests/wbs_leaf_regression.test.js adds a deterministic test for a direct Module Task using QUANTITY measurement, checking both MANUAL_WBS_WEIGHT and TECHNICAL_WBS_WEIGHT. Expected Module progress is 52% and Project progress is 35.2% for the fixture; the former raw-percentage path would have produced a lower result.
- **Source commit:** 42df7917097953dccd2114e5770acde1a5b946e0. **Test commit:** 3e62c66a8f6e781d24fb52861696434b4d27dd80.
- **Verification:** test source added, but no GitHub Actions run has yet been returned for the test commit. Mark CI status **PENDING — NOT CLAIMED PASS** until an exact-checkout run is available.
- **Scope:** no schema/header change, no live data mutation and no operational test.


## 7. SI04-F02 — technical roll-up weight allocation parity

- **Finding:** in buildProjectWbsProgressProjection_, technical sibling denominators used getProjectRollupWeight_ (the selected technical WBS weight basis), while the assigned-weight numerators used getWbsProgressWeight_ (legacy Progress_Method behavior). With a Quantity-Based or Duration-Based legacy method, this could substitute target quantities or durations for the explicitly selected technical WBS weights. With a zero technical weight and another positive sibling, the legacy helper could substitute a minimum weight of 1 even though the technical basis permits a zero-weight child. This could cause assigned child weights to exceed the parent's assigned weight and make read-side progress disagree with persisted recalculation.
- **Correction:** projection peer and nested Task numerators now use projectWeight(), matching the same configured roll-up basis used to calculate denominators. Legacy mode remains compatible because projectWeight() preserves the legacy basis mapping.
- **Regression added:** tests/wbs_consumer_parity.test.js adds a deterministic technical-basis case with Quantity-Based Accomplishment selected, non-matching quantity-vs-WBS weights, and a zero-weight Activity beside a positive direct Task. Expected assigned weights are M1=70, M2=30, Activity A1=17.5, direct Task T1=52.5, Activity A2=0 and direct Task T2=30.
- **Source commit:** 2d06e54b2d25a63d24535abf18f357b34936b6a2. **Test commit:** c3c61695f5f91aaefcc546162b688b87c40d6c16.
- **Verification:** no matching CI run has been returned; status remains **PENDING — NOT CLAIMED PASS**.
- **Scope:** no schema/header change, no live data mutation and no operational test.


## 8. SI04-F03 — planned progress range and parity

Module, Activity and Task save APIs now validate explicitly submitted Planned_Progress and Actual_Progress within the 0–100 range through assertProgressPercentInput_. The helper validates only fields present in the submitted payload, so an unrelated partial edit does not fail merely because an untouched legacy value is out of range. The read-side project summary now clamps planned Activity/Task values to 0–100, matching persisted recalculation. Regressions were added in tests/wbs_leaf_regression.test.js and tests/wbs_consumer_parity.test.js. CI remains pending; no pass is claimed.


## 9. SI04-F04 — status and measurement governance

The source review and added regression distinguish legacy Status compatibility from explicit measurement methods. Legacy Task `Completed` with raw 0% promotes to 100%; explicit QUANTITY/MANUAL_PERCENT/MILESTONE_BINARY uses the validated method result and does not let Status override the measurement. Binary 100% requires a matching Approved Progress_Updates record with evidence/notes and 100% reported progress. Parent status derivation excludes Cancelled children; however, weighted progress still retains their assigned weight and progress. That is a deliberate scope-control boundary pending an approved scope/weight revision and baseline change, not an implicit automatic redistribution. See rule R17. No production source change made for F04.


## 10. SI04-F05 — zero-weight Module local progress parity

The read-side summary previously divided Module earned Project weight by the Module's assigned Project weight. A zero-weight Module therefore showed 0% local progress even when its own Activity/Task scope had measurable progress, unlike persisted recalculation. `calculateProjectProgressSummaryFromProjection_` now derives each Module's local actual/planned progress from its own immediate child and nested Task weights using the configured roll-up basis. The Project aggregate still uses assigned Project weights, so a zero-weight Module contributes zero to Project progress while retaining accurate local progress. Added tests for MANUAL_WBS_WEIGHT and TECHNICAL_WBS_WEIGHT. Focused pure-function verification passed for the 75% actual / 60% planned fixture; full CI remains pending.


## 7. Follow-on evidence documents

- WP-SI04_CONSUMER_PARITY_AUDIT.md records the twelve consumer callsites, current-vs-historical snapshot contracts, completed corrections and remaining field-level checks.
- WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md records approved structural reparent governance, manual-weight precedence, baseline capture and uncertain outcomes.
- WP-SI04_EXIT_GATE_AUDIT.md tracks acceptance criteria and remaining source-level closure items. WP-SI04 is not yet formally closed.


## 11. SI04-F13 — baseline revision signature review

The baseline revision signature is limited to the Project progress configuration and baseline/planned schedule fields, full Module/Activity/Task row structures, and active schedule dependencies. The table mapping is verified in Database.gs: MAIN_WBS → Module, SUB_WBS → Activity, ACTIVITIES → Task. Baseline snapshots do not include separate financial, risk, issue, resource or procurement tables; this comparison is explicitly a progress/schedule baseline, not a complete cost/risk/resource baseline.

The signature excludes operational actual/progress/status/timestamp/audit and free-text note fields, while retaining structured hierarchy, weights, target quantities, measurement methods and schedule/planning fields. This ensures actual progress movement alone does not create a revision, while deferred manual weight or measurement configuration changes are detected at the next approved recalculation. See WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md for SI04-F13 and exact-head regression evidence.
