# WP-SI04 — Progress Measurement & Calculation Governance Audit

**Status:** IN PROGRESS — kickoff and source-level governance review  
**Kickoff / owner authorization:** 2026-12-20  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** pms-modernization/workspace-actions-and-compact-forms  
**Predecessor:** WP-SI03 — CLOSED at source-level completion; operational validation remains an accepted residual risk.

## 1. Purpose and boundary

WP-SI04 is the fourth fixed work package in the approved Structural Integrity programme: **Progress Measurement & Calculation Governance**. Its gate is one authoritative calculation specification and cross-consumer parity evidence.

WP-SI03 implemented the approved seven-field progress-measurement/schema-v3 increment and completed the initial source-level consumer corrections. WP-SI04 must not blindly repeat that implementation. It will independently verify that the implemented calculation contracts are complete, internally coherent, correctly applied across all consumers, and adequately governed for changes, exceptions and unavailable data.

This package is an assurance and reconciliation workstream first. No source behavior or schema change is implied by kickoff. Any defect must be demonstrated against the source, its consumers and deterministic tests before a narrowly scoped correction is proposed.

## 2. Binding calculation principles

- Keep execution measurement method separate from roll-up weight basis.
- Quantity-based physical progress is preferred for countable work; target must be positive, actual non-negative, units consistent, and actual quantity cannot silently exceed approved target.
- Binary milestone measurement is Task-only and earns 100% only with approved evidence.
- Evidence-based manual percentage is a controlled exception; parent progress remains derived.
- LOE remains reserved/disabled until time-phased earning and calendar rules exist.
- Activity is a progress-owning execution leaf only when it has no active Tasks; Task-bearing Activity progress is derived from Tasks.
- Preserve direct Module-to-Task compatibility.
- Planned progress, physical actual progress, schedule variance and EVM measures are distinct.
- Do not label aggregate financial monitoring as EVM. PV/EV/AC, SV/SPI, CV/CPI and EAC remain unavailable unless a suitable time-phased WBS-linked baseline and actual-cost model exists.
- Use the same authoritative server-side calculation and provenance across UI, WBS, Gantt, Overview, Portfolio, Progress Log, Client Presentation, weekly reports, PMO snapshots and exports.
- Preserve legacy Progress_Method behavior for records with blank new measurement fields; do not silently reinterpret historical rows.
- Keep baseline/method/weight revisions auditable; uncertain partial failures must not invite blind retries.

## 3. WP-SI04 audit workstreams

| ID | Workstream | Required evidence |
|---|---|---|
| SI04-01 | Calculation source-of-truth map | Every persisted input, derived value, helper, writer, reader and consumer mapped; identify duplicate or divergent calculation paths. |
| SI04-02 | Measurement-method contract | Legacy, quantity, manual percentage, binary milestone and disabled LOE behavior; entity-level eligibility, validation, evidence and blank/default behavior. |
| SI04-03 | Roll-up and weighting mathematics | Module/Activity/Task/Project denominators, zero/missing weights, manual 100% allocations, direct Module-to-Task compatibility, empty scope, archived/orphan/cross-project records and rounding. |
| SI04-04 | Planned vs actual/status-date semantics | Planned progress, physical actual, status date, report-period snapshots, actual/forecast/baseline distinctions and unavailable states. |
| SI04-05 | Cross-consumer parity | Project Overview, WBS, Gantt, Progress Log, Client Presentation, Portfolio, Executive Dashboard, Weekly Reports, PMO snapshots, print/export and APIs use compatible definitions and labels. |
| SI04-06 | Baseline/change governance | Policy/weight/method/target changes, approval boundaries, baseline revisions, audit events, rollback/partial-failure/uncertain-state handling. |
| SI04-07 | Financial/EVM capability boundary | Verify that no report or UI mislabels budget, actual spend, commitments or forecast as PV/EV/AC or EVM indices. |
| SI04-08 | Deterministic verification and exit | Add/fix source/mock tests only for demonstrated gaps; run relevant free CI suites; record exact commit SHAs, limitations and residual risks. |

## 4. Initial source-level observations (not yet a final finding)

- ProgressMeasurement.gs provides pure helpers for measurement validation, effective execution progress, roll-up basis validation, weight validation, schema-v2-to-v3 row mapping and project summary calculations.
- The helper explicitly rejects LOE as not enabled; binary milestone measurement is restricted to Tasks; quantity measurement validates positive target, non-negative actual, unit and actual-not-over-target.
- Legacy records with blank Progress_Measurement_Method are routed through compatibility behavior, including the existing Task effective-progress helper.
- Project roll-up basis supports legacy compatibility, technical WBS weight and manual WBS weight.
- The approved schema-v3 increment adds fields to Projects, Activity, Task and Progress_Updates; the authoritative schema/restore compatibility contract remains in the WP-SI03 records.
- Existing reports and snapshots have different meanings. Weekly Reports and PMO snapshots must not be treated as current WBS state or EVM baselines.
- These are kickoff observations only. Full call-graph, edge-case and consumer verification is still required; no new CI run is claimed by this kickoff document.

## 5. Required outputs

1. WP-SI04_CALCULATION_SOURCE_OF_TRUTH_MATRIX.md
2. WP-SI04_CALCULATION_RULE_AND_EDGE_CASE_MATRIX.md
3. WP-SI04_CONSUMER_PARITY_AUDIT.md
4. WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md
5. WP-SI04_EXIT_GATE_AUDIT.md
6. Updated ROADMAP.md and DEVELOPMENT_STATUS.md.

These are evidence artifacts. No new schema, field, hierarchy level, EVM engine, dashboard, report or paid dependency is authorized by this package kickoff.

## 6. Acceptance / exit gate

WP-SI04 may close only when:
- One authoritative calculation specification maps persisted inputs to derived results at each hierarchy level.
- Every affected consumer is traced to the authoritative calculation or an explicitly documented historical snapshot contract.
- Legacy and schema-v3 records have deterministic, non-destructive compatibility behavior.
- Weight denominators, zero/missing values, empty parents, archived/orphan records, rounding and unavailable states are explicitly specified and tested.
- Baseline and progress-policy change paths preserve approval, audit, rollback and uncertain-state protections.
- No EVM claim exceeds available PV/EV/AC source capability.
- Relevant zero-cost source/mock CI suites pass at exact recorded commits.
- Operational acceptance limitations remain separately disclosed; static/mock tests are not described as runtime acceptance.

## 7. Operating controls

- Continue only on pms-modernization/workspace-actions-and-compact-forms; do not create a parallel branch.
- Zero-cost tools only.
- No merge to main, deployment, live Google Sheets/Drive mutation, account/role changes, live trigger/email execution, destructive tests or paid services.
- Do not modify historical records or silently normalize weights.
- Do not add schema fields or change business semantics without a complete impact analysis and separate explicit approval.
- WP-SI03's accepted operational residual risks remain open and are not inherited as completed acceptance evidence for WP-SI04.


## 8. Initial source-map outcome and first corrections

The initial source-of-truth matrix is recorded in WP-SI04_CALCULATION_SOURCE_OF_TRUTH_MATRIX.md. Twelve distinct Code.gs read-side API/function consumers were identified as using the shared projection and summary helpers. The persisted recalculation engine is a separate implementation and requires explicit parity checks.

Three source-level mismatches were demonstrated and corrected:
- **SI04-F01:** direct Module-to-Task persisted roll-up used raw Actual_Progress instead of effective Task progress in manual and technical weighting paths. Both now use getEffectiveTaskActualProgress_.
- **SI04-F02:** technical projection used the selected technical WBS weight for the denominator but legacy Progress_Method-derived weights for assigned-share numerators. Both sides now use the selected project roll-up weight basis.
- **SI04-F03:** WBS save APIs now range-check explicitly submitted planned/actual progress, and read-side planned progress is clamped consistently with persisted roll-up.

Regression tests were added to tests/wbs_leaf_regression.test.js and tests/wbs_consumer_parity.test.js. CI has not yet been executed/returned for these commits; neither test is claimed passed. Detailed rules and expected values are in WP-SI04_CALCULATION_RULE_AND_EDGE_CASE_MATRIX.md.

**Next:** complete remaining parity checks across legacy/technical/manual weighting, zero and missing data, hierarchy edge cases, status semantics, planned progress, historical snapshots and all consumer outputs. Any additional source change must be tied to a deterministic regression and documented finding.


## 9. SI04-F06 — orphan Task cannot override Activity leaf ownership

A source-level mismatch was found between the validated hierarchy projection and the read-side summary. The summary previously regrouped raw Task rows by `Sub_WBS_ID` alone. A wrong-parent/orphan Task that reused a valid Activity ID could therefore make an Activity appear Task-bearing even though the authoritative parent-chain validator had excluded that Task. This could suppress the Activity's own stored leaf progress and produce a read-side/persisted-roll-up mismatch.

The correction makes the summary consume the projection's validated `tasksBySubId` and `directTasksByMainId` maps. Both Project-level and Module-local calculations now use the same validated Task populations as the projection and persisted roll-up.

A deterministic regression was added for a Task assigned to Module M2 while referencing Activity A1 under Module M1. The Task remains orphaned and cannot displace Activity A1's 75% actual / 60% planned leaf progress. Actual-source pure-helper verification passed in an isolated V8 environment. Full repository Node tests and GitHub Actions remain pending: no workflow run or combined status was returned for the exact test commit. No live data, schema, hierarchy or weighting rule changed.


## 10. SI04-F07 — two-decimal intermediate rounding parity

A second read-side/persisted mismatch was identified. The persisted roll-up rounds Task-derived Activity planned/actual progress to two decimals before the Module aggregates it. The read-side summary used the unrounded Task-earned numerator directly for Project aggregation and retained unrounded Activity values for Module-local aggregation. Small but real 0.01 percentage-point differences could occur near rounding boundaries.

The read-side calculation now applies the same two-decimal Activity precision before Module and Project aggregation. Activity-leaf progress remains based on the Activity's own stored/effective value. A regression fixture using two MANUAL_PERCENT Tasks at 0.009% demonstrates the rounding boundary: Activity, Module and Project all resolve to 0.01% actual/planned. The actual source helpers were executed in isolated V8; the expected values were confirmed. Syntax compilation passed for the changed source and test file. Full Node/CI and operational acceptance remain outstanding.


## 11. SI04-F06/F07 exact-head CI verification

The first run on `26f10145c9e523f47745a1ba672451232b80d7b5` exposed two test-only defects: a planned-progress fixture omitted technical weights required by the summary's Module-local calculation, and the WBS regression harness did not load `assertProgressPercentInput_`. Both were corrected in test files; no further production source change was required for those failures.

Exact checkout `906fd9ae6c62b00aec3d1411af3bfaca5d0172fa` then passed:
- WBS Consumer Parity Regression — run `50566188953`: 130 passed / 0 failed / 0 skipped.
- WP-SI01 Consolidated Source Regression — run `50566189080`: 260 passed / 0 failed / 0 skipped.

This is Node source/mock CI only. Apps Script runtime, browser, live Sheets/Drive, identity/role, triggers/email and production acceptance remain not tested.


## 12. SI04-F08 — empty scope and zero denominator semantics

The source audit distinguishes unavailable Project scope from an active but empty Module:

- When a Project has no active Modules, `calculateProjectProgressSummaryFromProjection_` returns `available=false`, `NO_ACTIVE_MODULES`, and null overall planned/actual values. Portfolio, Project Register, Overview, Gantt, Progress Log and Executive Dashboard consumers use the shared summary and preserve the unavailable state. The persisted writer stores zero in the Project summary columns when no Modules exist; this is a storage fallback only, not a claim of earned completion.
- An active Module with no active Activity or direct Task children resolves to 0% planned/actual and an empty-parent status of Not Started unless an existing On Hold, Cancelled or Closed status is retained.
- A non-empty technical-weight peer group with zero total Project Module, Module child, or Activity Task weight fails closed. No automatic normalization or minimum-one fallback is applied to TECHNICAL_WBS_WEIGHT.
- Manual WBS weights retain their separate exact-100% sibling-allocation requirement; empty peer groups do not require a fabricated allocation. Legacy compatibility keeps its documented fallback behavior.

A deterministic test was added for all five cases. Exact-head CI is pending for `30926586c25228d737102d23a4bd4af3b5827a96`. No production behavior or schema was changed in F08.


## 13. SI04-F08 exact-head CI result

Exact test checkout `30926586c25228d737102d23a4bd4af3b5827a96` passed:
- WBS Consumer Parity Regression — run `50566342650`: 131 passed / 0 failed / 0 skipped.
- WP-SI01 Consolidated Source Regression — run `50566342598`: 261 passed / 0 failed / 0 skipped.

These are source/mock Node suites only, not Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## 14. SI04-F09 — distinguish current WBS progress from submitted report snapshots

The Project Overview Weekly Narrative panel previously displayed the current WBS-derived Module actual progress beside narrative text from the latest Weekly Report, using the generic label "Actual Progress". The submitted Weekly Report's own planned/actual snapshot fields were not surfaced in that panel.

The API now returns the report's snapshot actual, snapshot planned and submission date separately from current WBS-derived progress. The UI explicitly labels the calculated value "Current WBS Actual" and displays a distinct "Submitted Snapshot" with the report's stored actual/planned values and submission date. Existing current-WBS response fields are preserved for compatibility.

The Weekly Report save contract was also traced: when planned/actual snapshot values are omitted, the current WBS summary is used as the default; explicitly supplied values are accepted only within 0–100. Authorized updates replace the same report record, refresh Submission_Date and write before/after Audit_Logs. This provides an audit trail but is not an immutable revision ledger. A strict immutable revision model is a separate governance/schema decision and was not introduced.

Daily Progress Logs are a separate evidence workflow: submission does not update execution progress; review/approval is separately permission-checked, and only approved application updates the target and recalculates WBS progress under ordering/idempotency protections.

### Verification
- Checkout `919398d5dea2bf41533e204d046ed2ffb99197fb`: WBS Consumer Parity 132/132; WP-SI01 Consolidated 262/262; Weekly Report Contract 7/7; Project Progress/Security 36/36; Database Import Preflight 17/17; Dependency/Archive Recovery 9/9; WBS Leaf 104/104.
- Checkout `7bde940c16237a71bd46afc31e6f4ab44c488a9e`: WP-SI02 Source Integrity 147/147.
- These are Node source/mock CI suites only; Apps Script runtime, browser, live Sheets/Drive, identity/role, triggers/email and production acceptance remain not tested.


## 15. SI04-F10 — baseline and weighting-change governance audit

The existing controls are largely aligned with formal change control:

- Project Progress_Method / Rollup_Weight_Basis changes require WBS approval, run a recalculation, roll back the previous policy if recalculation fails, audit the approved change, and capture a baseline revision.
- Module, Activity and Task weight changes require WBS approval. Manual weighting stages individual changes and defers roll-up/baseline capture until an approved Project recalculation; other bases recalculate and capture after the weight change.
- Baseline snapshot schema v2 stores progress configuration (method, roll-up basis, status date and capture time), all project Module/Activity/Task rows including archived rows, and active schedule dependencies.
- If baseline capture fails after a successful save/recalculation, the API returns an explicit unsuccessful/uncertain `baselineCapture` state and attempts a failure audit. The operation is not falsely represented as a complete baseline revision.
- Reparent-only Activity/Task moves are audited and recalculated, but do not create a baseline revision unless the same operation changes a weight. The source does not distinguish administrative reclassification from an approved WBS structural baseline change. This remains a governance decision; no permission or schema change was made.
- An explicit weighted recalculation captures a baseline checkpoint even when the method is unchanged; retain pending a decision on whether every recalculation is intended to be a baseline revision.

**Recommendation:** define whether reparenting is administrative reclassification (audit-only) or a WBS baseline restructuring (approval plus baseline revision). If the latter is adopted, implement the rule consistently for Activity subtree moves and Task moves, with compensation and regression coverage.


## 16. SI04-F11 — EVM capability boundary

Financial Monitoring currently aggregates Budget_Amount, Committed_Amount, Actual_Spend, budget-minus-actual variance and burn percentage. It does not implement a cost-loaded time-phased performance measurement baseline or monetary PV, EV and period-based AC, nor SPI, CPI, EAC, ETC, VAC or TCPI. Actual_Spend alone is not sufficient to establish an EVM AC time series.

The WBS calculation "earned project weight" is a weighted scope-completion measure, not monetary Earned Value. The Project Overview label was changed to "Earned Project Weight" and clarified as weighted WBS accomplishment, not monetary EV. The application must not claim full EVM compliance.

A separate EVM work package is recommended after agreement on WBS/cost-account mapping, time-phased budget distribution, status-date rules, actual-cost source quality, baseline revision handling and EV earning rules. No EVM calculation or financial schema change was made in SI04.

Verification: WBS Consumer Parity 133/133 and WP-SI01 Consolidated 263/263 passed on `7bcd3081b943f0b15ce5b446b8704342d0a4cf8d`.


## 17. SI04-F10 approved reparent governance and verification update

The programme owner approved mandatory WBS_Schedule approval before structural Activity/Task parent changes and a new baseline revision after successful Project roll-up.

**Implemented:**
- Activity-to-Module reparenting requires WBS_Schedule approval before mutation; child Task Module references retain existing synchronization/compensation controls.
- Task-to-Module/Activity reparenting requires WBS_Schedule approval before mutation.
- Task reparent preflight simulates the target parent and validates manual Module, Activity and Task allocations before persistence.
- Activity reparent preflight recognizes the configured roll-up basis, including explicit manual weighting.
- Structural reparent takes precedence over manual weight-only recalculation deferral: it forces Project roll-up and baseline capture after successful roll-up. Manual weight-only changes still defer until approved recalculation.
- Baseline capture failure remains a separately reported uncertain outcome requiring reconciliation.

**Exact-head CI:**
- Code commit 60d9c65f36e016099f60cf4a3860d41fecd52349; regression commit b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity 136/136 (run 50568709029).
- WP-SI01 Consolidated 266/266 (run 50568708973).
- WP-SI03 Progress Measurement 11/11 (run 50568691254).
- WP-SI02 Source Integrity 151/151 (run 50568691334).
- Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

The new companion artifacts are WP-SI04_CONSUMER_PARITY_AUDIT.md, WP-SI04_BASELINE_AND_CHANGE_GOVERNANCE_AUDIT.md, and WP-SI04_EXIT_GATE_AUDIT.md. The exit audit is **NOT READY FOR FORMAL CLOSURE**: field-level CSV/Client Presentation/Module report checks remain, and the no-change explicit-recalculation baseline checkpoint policy remains unresolved.

All test evidence is source/mock only. Apps Script runtime, browser, live Sheets/Drive, identity/role and production acceptance remain untested.


## 18. SI04-F12 — unavailable-state propagation across all consumers

A final read-side trace found raw stored progress fallbacks in WBS/Schedule, Gantt, Project Overview, Progress/Weekly Reports and Client Presentation. It also found the Client Presentation scope-options endpoint referencing undeclared Project/Task collections. These were corrected.

- All affected APIs now return null/blank effective progress when the shared Project summary is unavailable; no stale stored Actual_Progress/Planned_Progress is substituted as current progress.
- Gantt, Project Overview, Progress/Weekly Reports and Module Report provide explicit unavailable warnings/reasons.
- Client Presentation scope options now use the shared projection/summary and label unavailable progress. Generated deck facts preserve null and data-quality reason.
- Project Overview's Module planned value now uses Module summary; the previous out-of-scope Activity summary reference was corrected.
- CSV, Project Register, Portfolio, Executive Dashboard and Module Report retain their unavailable contracts; Module Report no longer coerces null to 0%.

**Verification:** code commit 94dfa64206dcec2cc98389a5591734133d43916c; WBS Consumer 138/138 (run 50569537430); WP-SI01 Consolidated 268/268 (run 50569537449); WP-SI02 Source Integrity 154/154 (run 50569560051); WP-SI03 Progress Measurement 11/11 (run 50569527568); Project Progress/Client Presentation Security 36/36 (run 50569527614). Other affected suites on the same code commit passed, including Database Schema, Database Import, WBS Leaf, Weekly Report, Composite Permission and Dependency/Archive.

The source-level consumer audit is complete. WP-SI04 remains open for one owner decision: whether an explicit weighted recalculation with no baseline-defining change should create a new baseline revision. The exit-gate recommendation is to create a revision only when baseline-defining state differs from the latest approved baseline, while still detecting deferred manual weight changes.
