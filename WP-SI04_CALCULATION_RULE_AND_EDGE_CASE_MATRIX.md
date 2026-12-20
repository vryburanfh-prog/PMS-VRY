# WP-SI04 — Calculation Rule & Edge-Case Matrix

**Status:** Calculation, governance and consumer audit updated; source-level exit review in progress  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms

| ID | Rule area | Current source contract / required verification | Status |
|---|---|---|---|
| R01 | Execution method | Explicit QUANTITY, MANUAL_PERCENT and MILESTONE_BINARY methods are validated by ProgressMeasurement.gs; blank method follows legacy compatibility; LOE is rejected as disabled. | Source-observed; verify every writer and consumer. |
| R02 | Quantity | Target > 0; actual >= 0; unit required; actual cannot exceed target; effective progress is actual/target × 100. | Source-observed; test edge cases and all entry paths. |
| R03 | Manual percentage | Finite percentage from 0 to 100; reason/evidence controls must be traced through submission and approval. | Source-observed; approval/evidence parity pending. |
| R04 | Binary milestone | Task-only; 0% or 100%; 100% requires approved evidence. | Source-observed; verify all status and UI paths. |
| R05 | LOE | Not enabled until time-phased earning and calendar contract exist. | Explicitly disabled. |
| R06 | Leaf ownership | Activity owns progress only when it has no active Tasks; otherwise Tasks own progress. Direct Module→Task compatibility remains supported. | Source contract; verify all calculations and status roll-up. |
| R07 | Roll-up weights | LEGACY_COMPATIBILITY, TECHNICAL_WBS_WEIGHT and MANUAL_WBS_WEIGHT; manual sibling groups must total 100% within 0.01 tolerance; technical denominators require positive total weight where children exist. | Source-observed; full path parity pending. |
| R08 | Empty scope | A Project with no active Modules has unavailable Project progress; an active empty Module resolves to 0% local progress; non-empty technical peer groups with zero total weight fail closed. Empty scope must not imply completion. | **Verified: WBS Consumer 131/131 and consolidated 261/261 passed on exact test commit.** |
| R09 | Invalid hierarchy | Parent-chain validator classifies orphan/invalid records; invalid records must not silently enter valid earned weight or change Activity execution ownership. | **SI04-F06 corrected to use validated Task maps; WBS Consumer 133/133 passed.** |
| R10 | Planned vs actual | Planned_Progress and physical actual remain separate; Weekly Report values are submitted historical snapshots, distinct from current WBS progress; Progress Log submission, review and application are separate stages. | **SI04-F09 added explicit Current WBS vs Submitted Snapshot presentation; Weekly Report editability/audit boundary documented; CI passed.** |
| R11 | Status effects | Legacy Task Completed/0% promotion differs by legacy weighting mode; explicit methods have their own validation. | **SI04-F04 behavior documented and covered in WBS Leaf Regression; 104/104 passed.** |
| R12 | EVM | Current financial monitor provides budget, committed amount, actual spend, variance and burn; it is not a full EVM engine. No PV/EV/CPI/SPI/EAC/ETC/TCPI without a cost-loaded, time-phased WBS baseline. | **Capability boundary verified; UI distinguishes Earned Project Weight from monetary EV. Separate EVM work package recommended.** |
| R13 | Rounding | Effective quantity progress and roll-up summaries round to two decimals at defined stages; derived Activity precision must be applied before Module/Project aggregation to match persisted roll-up. | **SI04-F07 aligned intermediate rounding; WBS Consumer 133/133 passed.** |
| R14 | Direct Module Task | Read-side projection and persisted roll-up must use effective Task progress, including explicit measurement methods. | **Corrected and covered by WBS Consumer 133/133 and consolidated 263/263.** |
| R15 | Technical roll-up basis | When TECHNICAL_WBS_WEIGHT is selected, every sibling numerator and denominator must use WBS_Weight / Activity_Weight, not legacy quantity/duration fallbacks; zero weight is valid when the peer group has a positive denominator. | **Corrected and covered by WBS Consumer 133/133 and consolidated 263/263.** |
| R16 | Planned progress bounds | Planned_Progress must remain 0–100. Persisted recalculation clamps values; read-side summary previously used raw values, and three WBS save APIs did not range-check explicitly submitted values. | **Corrected and covered by WBS Consumer 133/133 and WBS Leaf 104/104.** |
| R17 | Status vs measured progress | Legacy Completed/0% Tasks promote to 100%; explicit methods use their validated measured result, not Status alone. Cancelled children are excluded from parent status derivation but remain in weighted progress unless scope/weights are formally revised. | **SI04-F04 documented and tested; cancellation-weight policy remains an explicit scope/baseline governance rule.** |
| R18 | Module local vs Project assigned weight | Module-local progress must be calculated from its own child weights even when the Module's Project allocation weight is zero. Its Project contribution remains zero. | **Corrected and covered by WBS Consumer 133/133 and consolidated 263/263.** |
| R19 | Unavailable progress propagation | If the shared summary is unavailable, consumers must return null/blank effective progress and an explicit quality reason; they must not substitute stale stored percentages or present unavailable as 0%. | **Corrected across WBS/Schedule, Gantt, Overview, Progress/Weekly, CSV, Register/Portfolio, Executive Dashboard, Presentation scope/deck and Module Report. UI warnings and regression coverage added.** |
| R20 | Structural reparent baseline control | Activity/Task parent changes require WBS_Schedule approval before mutation, allocation preflight, successful roll-up and a baseline revision. | **Implemented with manual allocation simulation, audit/compensation and uncertain baseline outcome handling.** |

## SI04-F01 — direct Module-to-Task mismatch

Persisted recalculateProjectProgressEngine_ previously bypassed effective Task measurement for direct Module Tasks. The manual-weight branch used raw Actual_Progress; the non-manual branch copied raw Actual_Progress into a synthetic WBS child before averaging. This differed from buildProjectWbsProgressProjection_, which uses getEffectiveTaskActualProgress_.

Correction applied in Database.gs: both persisted roll-up paths now obtain direct Task actual progress through getEffectiveTaskActualProgress_(task, method). The correction preserves legacy compatibility through that helper and does not change nested Activity→Task handling.

Regression added to tests/wbs_leaf_regression.test.js for explicit QUANTITY measurement under both manual and technical roll-up bases. Test execution is not yet verified; do not report it as passed until a matching CI result is available.

## Next rule-audit sequence

1. Compare projection vs persisted roll-up for every weight basis and hierarchy shape (nested Task, Activity leaf, direct Module Task, empty parents, archived/orphan/cross-project records).
2. Verify manual weight exact-total behavior, zero-weight children and technical weight fallback/denominator semantics.
3. Verify Completed/Cancelled/On Hold behavior against progress values and roll-up status derivation.
4. Verify planned progress, status date and historical report snapshots remain distinct from current actual state.
5. Verify unavailable/invalid measurement data propagates consistently to every API/report/export.
6. Add deterministic tests only for confirmed gaps; run the applicable source regression workflows and record exact commit SHAs.


## SI04-F02 — technical roll-up weight allocation mismatch

Read-side projection previously calculated peer totals with the selected technical WBS basis but assigned each peer's numerator using the legacy Progress_Method weight helper. Quantity-Based Accomplishment could therefore substitute Target_Quantity, Duration-Based Weighting could substitute Baseline_Duration, and zero technical weights could fall back to one. This broke the selected roll-up basis and could over-assign project weight. The projection now uses the same projectWeight helper for both numerator and denominator. Regression coverage is added for quantity-vs-WBS mismatch and zero-weight peers; CI remains pending.


## SI04-F03 — planned progress range and read/write parity

Source inspection found that Module, Activity and Task save APIs persisted explicitly submitted Planned_Progress without a generic 0–100 range guard. The persisted roll-up engine clamps planned values during aggregation, while calculateProjectProgressSummaryFromProjection_ previously used raw values. Historical/out-of-range values could therefore yield a read-side planned summary different from the persisted roll-up.

Correction:
- Added assertProgressPercentInput_ and invoked it for explicitly submitted Planned_Progress and Actual_Progress in the Module, Activity and Task save APIs. Partial updates do not reject untouched legacy values because validation uses the submitted payload snapshot.
- Read-side project summary now clamps Activity and Task planned progress to 0–100, matching persisted roll-up behavior for legacy/historical values.
- Added regressions for input bounds and read-side summary parity.

CI has not yet run/returned for these changes. Do not claim the tests passed until exact-checkout workflow evidence is available. No schema or live data change.


## SI04-F04 — status and measurement semantics

Source review confirms the following behavior:

- **Legacy compatibility:** a Task with no explicit measurement method and Status `Completed` but raw Actual_Progress 0 is treated as 100% by the legacy helper. This preserves historical behavior.
- **Explicit measurement methods:** QUANTITY, MANUAL_PERCENT and MILESTONE_BINARY derive effective progress from their method-specific validated evidence/value. Status `Completed` does not independently override an explicit measurement result.
- **Binary milestone:** 100% requires an Approved Progress_Updates record for the same Project and Task, with evidence/notes and Reported_Progress_Pct=100. Pending/unapproved evidence does not earn 100%.
- **Parent status:** Completed/Closed children can yield parent Completed; Cancelled children are ignored when deriving the parent status; On Hold is retained where no active child is In Progress/completed; empty parents preserve On Hold/Cancelled/Closed and otherwise return Not Started.
- **Important scope-control boundary:** Cancelled children are still present in weighted progress calculations and their assigned weight is not automatically redistributed. This avoids silently changing the approved project scope/denominator. If cancelled scope should be removed, that must be handled as an approved scope/weight revision and baseline change—not as an implicit calculation side effect.

A regression now covers legacy Completed/0%, QUANTITY-derived progress, MANUAL_PERCENT, and MILESTONE_BINARY with and without approved evidence. No production code change was made for F04 because the inspected behavior is internally intentional and existing tests already codify parent status semantics. CI execution remains pending/not claimed.


## SI04-F05 — zero-weight Module local progress

**Finding:** `calculateProjectProgressSummaryFromProjection_` previously derived Module actual/planned progress by dividing earned assigned Project weight by the Module's assigned Project weight. A valid zero-weight Module therefore displayed 0% locally even when its Activity/Task execution was measurably complete. The persisted recalculation engine calculates the Module's local progress from its own child weights, independent of its Project allocation, so the read-side Module summary could disagree with the persisted Module row.

**Correction:** Module-local actual/planned progress is now calculated from the Module's own immediate child weights and nested Task weights using the configured roll-up basis. Project-level earned weight continues to use the assigned Project weights. Thus a zero-weight Module can correctly display its local execution progress while contributing zero to overall Project progress.

**Regression:** `tests/wbs_consumer_parity.test.js` now covers zero-weight Modules under both MANUAL_WBS_WEIGHT and TECHNICAL_WBS_WEIGHT. Focused pure-function verification on the active branch returned Module actual=75%, planned=60%, assignedWeight=0%, while overall Project actual/planned remained 0% in both cases.

**CI:** full repository regression/Actions execution remains pending and is not claimed passed. No live data, schema or runtime changes.


## SI04-F06 — validated Task parent-chain parity

**Finding:** the read-side summary selected nested Tasks by matching `Sub_WBS_ID` alone and selected direct Module Tasks by filtering raw rows. The shared projection and persisted roll-up already validate Project → Module → Activity relationships and classify invalid rows as orphans. An orphan Task whose `Sub_WBS_ID` matched a valid Activity but whose `Main_WBS_ID` pointed to another Module could therefore make a leaf Activity appear Task-bearing in read-side calculations. Because the orphan had no assigned weight, the summary could show 0% instead of the Activity's stored leaf progress. This disagreed with the validated persisted roll-up.

**Correction:** `calculateProjectProgressSummaryFromProjection_` now uses `projection.tasksBySubId` and `projection.directTasksByMainId`—the exact validated groupings returned by `buildProjectWbsProgressProjection_`—for both Project-level and Module-local calculations. Raw Task rows are no longer independently regrouped by partial parent IDs.

**Regression:** `tests/wbs_consumer_parity.test.js` adds a wrong-Module Task referencing a valid Activity. The Task is classified as orphan; the Activity remains a leaf at 75% actual / 60% planned; Module and Project actual remain 75%. Existing summary fixtures now provide the validated grouping maps explicitly.

**Verification:** executed the actual current-branch `ProgressMeasurement.gs` and `Database.gs` pure helper source in an isolated V8 environment. Result: orphan Task `T-ORPHAN`; validated Task count under Activity `A1` = 0; Activity = 75% actual / 60% planned; Module = 75%; Project = 75%; orphan count = 1. This is focused helper verification, not the full Node test suite, Apps Script runtime, browser or live Sheets acceptance.

**Source commit:** `de1532bc810fb416603b6a8bcccf8b8b04795d62`.  
**Regression commit:** `f383cd258d3fd4d6988e4fff70654721223c2107`.  
**CI:** no GitHub Actions runs or combined status were returned for the exact test commit; full CI remains pending and is not claimed passed.


## SI04-F07 — intermediate rounding parity

**Finding:** persisted roll-up rounds a Task-bearing Activity's derived planned/actual percentages to two decimals before the parent Module consumes them. The read-side summary previously used unrounded Task-weighted earned values directly for Project aggregation and used unrounded Activity values for Module-local aggregation. This could produce a one-hundredth percentage-point difference between persisted parent progress and read-side consumers near rounding boundaries.

**Correction:** the read-side summary now rounds Task-bearing Activity actual and planned percentages to two decimals before using them in both Project-level and Module-local aggregation. Activity-leaf values remain governed by their stored/effective leaf progress. Final Module and Project summaries retain two-decimal rounding.

**Regression:** `tests/wbs_consumer_parity.test.js` adds a technical-weight fixture with two MANUAL_PERCENT Tasks at 0.009% under an Activity with 50% Module weight, alongside a 50% leaf Activity at zero. The derived Activity rounds to 0.01%; Module and Project actual/planned summaries also resolve to 0.01%, matching the persisted aggregation stages.

**Verification:** the actual current-branch `ProgressMeasurement.gs` and `Database.gs` helper source executed in an isolated V8 environment. Result: Activity A1 0.01% actual/planned; Module M1 0.01%; Project 0.01% actual/planned. Syntax compilation passed for `ProgressMeasurement.gs` and the updated consumer test file. Full Node suite and CI remain pending/not claimed.


## SI04-F06/F07 verification update — exact-head regression pass

The first Actions attempt at test commit `26f10145c9e523f47745a1ba672451232b80d7b5` returned 128/130 Consumer Parity tests and 258/260 consolidated tests. Both failures were test-harness/fixture defects: the read-side planned-progress fixture omitted technical WBS weight inputs now required by Module-local calculation, and the WBS regression harness did not load `assertProgressPercentInput_` into its isolated source sandbox.

Those test defects were corrected without changing production calculation behavior:
- `tests/wbs_consumer_parity.test.js` now supplies the explicit technical weights required by its fixture.
- `tests/wbs_leaf_regression.test.js` now loads the existing `assertProgressPercentInput_` helper into the test sandbox.

**Exact verified checkout:** `906fd9ae6c62b00aec3d1411af3bfaca5d0172fa`.

- **WBS Consumer Parity Regression:** Actions run `50566188953` — **130/130 passed, 0 failed, 0 skipped**.
- **WP-SI01 Consolidated Source Regression:** Actions run `50566189080` — **260/260 passed, 0 failed, 0 skipped**.

These are zero-cost GitHub Actions Node source/mock regression suites. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role, trigger/email or production acceptance.


## SI04-F08 — empty-scope and zero-denominator contract

Source audit confirms three distinct states:
- **No active Modules in a Project:** the read-side summary returns `available=false`, reason `NO_ACTIVE_MODULES`, and null overall planned/actual progress. Portfolio, Project Register, Overview, Gantt, Progress Log and Executive Dashboard paths use the shared summary and surface unavailable/null rather than interpreting this as 0% completion. The persisted Project roll-up writer stores 0 as a neutral storage value when no Modules exist; the shared read-side API remains the authoritative availability signal.
- **Active Module with no active Activities or direct Tasks:** local planned/actual progress resolves to 0%; its empty status preserves On Hold, Cancelled or Closed, otherwise Not Started. It is not marked complete.
- **Non-empty TECHNICAL_WBS_WEIGHT peer group with zero total:** projection rejects zero total Project Module, Module child, or Activity Task weights. It does not normalize or silently assign minimum weights under the technical basis. Legacy compatibility fallback and manual 100% allocation validation remain separate contracts.

Regression coverage was added for no active Modules, an empty active Module, zero Project technical denominator, zero Module-child denominator and zero Activity-Task denominator. Exact-head Actions verification is pending for test commit `30926586c25228d737102d23a4bd4af3b5827a96`.


### SI04-F08 exact-head CI result

Exact test checkout `30926586c25228d737102d23a4bd4af3b5827a96` passed:
- WBS Consumer Parity Regression — run `50566342650`: **131/131 passed, 0 failed, 0 skipped**.
- WP-SI01 Consolidated Source Regression — run `50566342598`: **261/261 passed, 0 failed, 0 skipped**.

These are zero-cost Node source/mock tests only; operational acceptance remains not tested.


## SI04-F09 — current WBS vs submitted Weekly Report snapshot

**Finding:** the Project Overview's Weekly Narrative panel combined narrative text from the current reporting week's Weekly Report with `Actual_Progress` derived from the current WBS summary. The panel labelled this simply "Actual Progress" and did not expose the Weekly Report's own `Overall_Actual_Progress` / `Overall_Planned_Progress` snapshot values. This could lead readers to mistake current calculated progress for the values actually submitted in the report.

**Correction:** `apiGetProjectOverviewData` now returns separate `Reported_Snapshot_Actual_Progress`, `Reported_Snapshot_Planned_Progress`, and `Report_Snapshot_Submission_Date` fields alongside the existing current WBS-derived values. The panel labels the current value **Current WBS Actual** and displays a separate **Submitted Snapshot** with the reported actual/planned values and submission date. Existing `Actual_Progress` and `Planned_Progress` fields retain their current-WBS meaning for compatibility.

**Snapshot governance observed:** `apiSaveWeeklyReport` defaults omitted planned/actual values to the current WBS summary, accepts explicitly supplied 0–100 report values, and stores them with the reporting period/week and submission date. Authorized edits update the same Report_ID and write before/after Audit_Logs; Submission_Date is refreshed. Thus report snapshots are auditable but not strictly immutable/versioned in the Weekly_Reports table. Strict immutable report revisions would require a separate governance decision and schema/workflow design; no such change is authorized here.

**Progress Log distinction:** submitting a Daily Progress Log stores evidence only; schedule application is separately permission-checked during review/approval. Approved application uses cumulative ordering/idempotency controls and triggers WBS roll-up. A submitted log is not itself the current WBS state.

**Verification:** WBS Consumer Parity Regression on checkout `919398d5dea2bf41533e204d046ed2ffb99197fb` passed 132/132; WP-SI01 Consolidated Source Regression on the same checkout passed 262/262. Weekly Report Contract passed 7/7, Project Progress/Security passed 36/36, Database Import Preflight passed 17/17, Dependency/Archive Recovery passed 9/9, and WBS Leaf Regression passed 104/104. WP-SI02 Source Integrity passed 147/147 on checkout `7bde940c16237a71bd46afc31e6f4ab44c488a9e`. All are zero-cost Node source/mock tests, not operational acceptance.


## SI04-F10 — baseline and weighting-change governance audit

Source review confirms:
- Project `Progress_Method` and `Rollup_Weight_Basis` changes require `WBS_Schedule` approval, execute a recalculation, restore the previous policy if recalculation fails, audit the change, and create a new baseline revision.
- Module, Activity and Task weight changes require `WBS_Schedule` approval. Under manual WBS weighting, recalculation and baseline capture are deliberately deferred until the approved Project weighting recalculation; under other bases, the save triggers roll-up and captures a revision.
- Baseline snapshots are version 2 and include progress method/basis, capture timestamp/status date, all project Module/Activity/Task rows (including archived rows), and active dependencies.
- Baseline capture failure after an approved change does not silently roll back a successful save/recalculation. The response carries `baselineCapture.success=false` and an uncertain/error state, with an audit event directing reconciliation.
- **Approved policy (user decision, 2026-12-20):** moving an Activity to another Module, or moving a Task to another Module/Activity parent, is a controlled WBS structural change. It requires `WBS_Schedule` approval before any persistent mutation, a successful Project roll-up, and a new baseline revision after the change. The existing relationship/audit/compensation safeguards remain in force.
- Implementation: `apiSaveSubWbsLocked_` and `apiSaveActivityLocked_` now detect parent changes independently of weight changes, require `WBS_Schedule` approval, and call `captureApprovedWbsWeightBaselineRevision_` after successful roll-up. Baseline remarks distinguish reparent-only changes from combined reparent/weight revisions.
- Manual-weight preflight now simulates Task parent reassignment before persistence and validates Module allocation, Module child Activity/direct-Task allocation, and each Activity's Task allocation. The Activity-reparent preflight also recognizes the configured roll-up basis, not only the legacy Progress_Method label. Invalid allocations are rejected before the Task parent is changed.
- Manual WBS weight-only changes retain the existing approved-recalculation deferral. If the same save also reparents an Activity or Task, the structural change takes precedence: the Project roll-up is executed and a baseline revision is captured after success. This ensures every approved structural reparent receives the required revision rather than silently inheriting the weight-only deferral.
- Baseline capture remains a separately reported outcome. If capture is uncertain or fails, the structural save is not silently rolled back; the existing audit/reconciliation path applies.
- Explicit weighted recalculation creates a baseline checkpoint even when the weighting method is unchanged; this is retained as current behavior pending revision policy review.


### SI04-F10 verification checkpoint — 2026-12-20

The approved reparent policy, manual-weight precedence and preflight protections are covered by exact-head source regression:
- Tested code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349.
- Tested regression commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity run 50568709029: 136/136 passed.
- WP-SI01 Consolidated Source Regression run 50568708973: 266/266 passed.
- WP-SI03 Progress Measurement Contract run 50568691254: 11/11 passed.
- WP-SI02 Source Integrity run 50568691334: 151/151 passed.
- Additional green suites on the code commit: Database Schema 49/49; Database Import Preflight 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

All are zero-cost Node source/mock tests. They do not establish Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## SI04-F11 — EVM capability boundary

The current Financial Monitoring feature calculates Budget_Amount, Committed_Amount, Actual_Spend, budget-minus-actual variance and burn percentage. It does not maintain a time-phased, cost-loaded performance measurement baseline or calculate monetary Planned Value (PV), Earned Value (EV), Actual Cost (AC) as an EVM time series, Schedule/Cost Performance Index (SPI/CPI), Estimate at Completion (EAC), Estimate to Complete (ETC), Variance at Completion (VAC), or To-Complete Performance Index (TCPI).

The Project Overview's weighted WBS progress is a physical/weighted scope measure, not monetary EV. Its label is now **Earned Project Weight**, with the clarification "Weighted WBS accomplishment (not monetary EV)." PMS-VRY must not claim full EVM compliance based on this progress measure or the current budget/spend dashboard.

**Recommendation:** define a separate EVM work package only after agreeing cost-account/WBS mapping, time-phased budget distribution, status-date rules, actual-cost data quality, approved baseline revision treatment, and EV earning rules. No EVM calculations or financial schema changes were introduced in WP-SI04.


## SI04-F12 — unavailable-state propagation across consumers

A final consumer trace found that several read-side APIs still substituted stored Actual_Progress/Planned_Progress when the shared WBS summary was unavailable. That could make an invalid or zero-denominator Project appear to have valid 0% or stale progress. The presentation scope picker also referenced undeclared Project/Task collections and returned raw progress.

**Corrections:**
- WBS/Schedule and Gantt records now return null effective and raw progress fields when the Project summary is unavailable; Gantt returns an explicit unavailable reason.
- Project Overview and Progress/Weekly Reports no longer fall back to stored progress; they return null values and an explicit reason.
- Project Overview Module planned progress now reads its Module summary rather than an out-of-scope Activity summary variable.
- Client Presentation scope options now load Project, Module, Activity and Task sources, calculate shared progress summary, and return null progress with a data-quality reason when unavailable.
- Generated Client Presentation facts no longer substitute raw stored progress when the summary is unavailable.
- CSV/Project Register/Portfolio/Executive Dashboard/Module Report retain blank/null unavailable contracts. Module Report now displays an unavailable warning rather than coercing null to 0%.
- Project Overview, Gantt, Progress/Weekly and Module Report UI now display an explicit unavailable warning. Presentation scope options label unavailable progress as such.

**Verification:**
- Code commit 94dfa64206dcec2cc98389a5591734133d43916c.
- WBS Consumer Parity 138/138 (run 50569537430, test commit ee2beaa3b8631eed7e4ac02fdc96a95ee679d098).
- WP-SI01 Consolidated 268/268 (run 50569537449, test commit ee2beaa3b8631eed7e4ac02fdc96a95ee679d098).
- WP-SI02 Source Integrity 154/154 (run 50569560051, test commit 6c1ab1722d754ede63e485a36aeb8198d07436e5).
- WP-SI03 Progress Measurement Contract 11/11 (run 50569527568).
- Project Progress / Client Presentation Security 36/36 (run 50569527614).
- Additional affected suites on the same code commit all passed: Database Schema, Database Import, WBS Leaf, Weekly Report, Composite Permission and Dependency/Archive.

All are zero-cost Node source/mock tests. Runtime/browser/live Sheets/Drive/identity/role/production acceptance remains excluded.


## SI04-F13 — Change-aware baseline revision governance (owner approved 2026-12-20)

An approved weighted recalculation creates a new baseline revision only when no prior baseline exists or current baseline-defining state differs from the latest approved snapshot. A no-change recalculation performs the roll-up and audit but does not create a duplicate revision.

Baseline-defining comparison includes Project progress method and roll-up weight basis; project baseline/planned schedule dates and durations; Module, Activity and Task identity, parent relationships, weights, measurement configuration and target-defining fields; and active dependency relationships, type and lag.

Operational actual/progress/status/timestamp/audit fields are excluded. Actual progress movement alone does not create a baseline revision. Manual weight-only changes remain deferred at save time but are detected by the next approved weighted recalculation.

A missing baseline creates the initial revision. A malformed latest snapshot fails closed with an uncertainty result and no automatic revision. Explicit manual baseline capture retains its separate always-capture behavior. New snapshots include project-level schedule baseline/planned fields; legacy snapshots without these fields will be refreshed once when next recalculated.

Regression coverage includes actual-only no-change, changed Activity weight, changed parent, changed project schedule, changed dependency lag, unchanged recalculation, changed recalculation and initial-baseline creation. Exact-head CI pending.


## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.
