# WP-SI03 — Progress Measurement Compatibility & Source Trace Matrix

**Status:** Source-observed baseline plus approved schema-v3 implementation mapping  
**Date:** 2026-12-19  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Related standard:** `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`

## 1. Executive finding

The current system has a functioning weighted WBS roll-up and a Task quantity-derived progress projection, but its single Project-level `Progress_Method` combines **how progress is measured** with **how child records are weighted**. The target architecture must separate these concerns without silently changing existing results.

At the initial schema-v2 audit baseline, the system lacked an explicit per-execution measurement classification and mixed measurement with weighting. The approved schema-v3 source implementation now adds Activity/Task measurement methods, Activity-leaf quantity support, binary Task milestone earning, and a separate roll-up basis. LOE remains reserved/disabled until time-phased earning/calendar support exists. A WBS-linked time-phased PV/EV/AC model and EVM indices are still unavailable.

## 2. Current Progress_Method source contract

| Stored Project.Progress_Method | Current progress input | Current roll-up weight basis | Compatibility classification |
|---|---|---|---|
| Approved Activity Weights | Stored Task.Actual_Progress; Completed Task with 0% is promoted to 100% by the effective Task helper | Activity_Weight / WBS_Weight; non-positive/missing values fall back to 1 | Legacy default weighting mode |
| Quantity-Based Accomplishment | Task Actual_Quantity / Target_Quantity when both are positive; otherwise falls back to stored Actual_Progress. Completed Task with 0% is promoted to 100% after quantity calculation | Target_Quantity where positive; otherwise Activity_Weight / WBS_Weight, then fallback 1 | Mixed measurement + weight mode |
| Duration-Based Weighting | Stored Task.Actual_Progress; Completed Task with 0% is promoted to 100% | Baseline_Duration where positive; otherwise Activity_Weight / WBS_Weight, then fallback 1 | Duration is a weight basis, not elapsed-time progress or LOE |
| Manually Approved WBS Weights | Stored Task.Actual_Progress; early return means Completed status does not independently promote zero progress to 100% | Explicit sibling allocation weights; Module weights and each child group must total 100% within tolerance | Manual allocation mode, not a distinct manual measurement approval workflow |

Source locations: `Database.gs` functions `normalizeProgressMethod_`, `assertValidProgressMethod_`, `buildProjectWbsProgressProjection_`, `getEffectiveTaskActualProgress_`, `getEffectiveProgressWeightBasis_` and `recalculateProjectProgressEngine_`; `Code.gs` project create/update, Project Overview, Gantt and Progress Log APIs; `index.html` Project Register and Gantt method selectors.

## 3. Existing calculation details and compatibility risks

### 3.1 Measurement and weighting are coupled

- Project-level `Progress_Method` is selected once per Project, not independently per Task/Activity execution leaf.
- Quantity mode derives Task progress from quantity only when target and actual quantities are both positive. If either is zero/missing, stored `Actual_Progress` can become the effective progress instead. This permits mixed measurement inputs within a single Project mode.
- Quantity mode also uses `Target_Quantity` as a roll-up weight basis for Tasks, while Module/Activity records lack equivalent quantity fields and fall back to WBS weights or the minimum-one basis.
- Duration mode uses `Baseline_Duration` as a weighting basis; no elapsed/total duration formula was found in the current Task progress projection.
- Manual WBS mode requires sibling allocation totals of 100% and calculates parent progress from stored child percentages. It does not provide a distinct evidence-based manual percentage review workflow for each execution leaf.

### 3.2 Status and planned progress

- Planned progress is read from persisted `Planned_Progress` values; no time-phased baseline curve or status-date calculation was established in the inspected roll-up engine.
- In non-manual methods, a Task with Status Completed and effective progress 0 is treated as 100% by `getEffectiveTaskActualProgress_`.
- In manual WBS mode the helper returns stored Task `Actual_Progress` before the Completed-status fallback, so Completed/0% remains 0% in the shared projection. This method-dependent status behavior needs an explicit rule and regression test.
- Empty parents are not to be treated as automatically complete; current source includes explicit empty-parent behavior from the WBS leaf integrity work.

### 3.3 Progress Updates / approval

- `Progress_Updates` stores `Quantity_Accomplished`, `Reported_Progress_Pct`, `Log_Date`, target identifiers, submitter, approval status, approver and notes.
- Submission currently coerces missing/invalid quantity and percentage inputs to 0; percentage is clamped to 0–100 rather than rejecting out-of-range values.
- Submission is evidence-only. Only the separately permission-checked review endpoint applies an approved log.
- Applying a Task log writes `Reported_Progress_Pct` to Task `Actual_Progress` and writes `Quantity_Accomplished` to `Actual_Quantity` only when quantity is positive. Activity-leaf quantity remains log evidence because Activity has no quantity fields.
- Under Quantity-Based Accomplishment, the next derived Task projection may use quantity when both quantities are positive, otherwise the stored reported percentage fallback. This can blend two measurement methods and must be resolved by the target measurement-method contract.
- The existing approval/idempotency/order/audit controls must be retained. No live log was inspected or changed.

### 3.4 WBS ownership and existing physical fields

| Record | Current relevant fields | Current capability / limitation |
|---|---|---|
| Project | Progress_Method, Overall_Planned_Progress, Overall_Actual_Progress, Approved_Budget, Contract_Value | One global legacy method; parent progress is derived; no time-phased PV fields |
| Module | WBS_Weight, Baseline_Duration, Planned_Progress, Actual_Progress | No quantity/UOM or explicit measurement method |
| Activity | WBS_Weight, Baseline_Duration, Planned_Progress, Actual_Progress | Leaf Activity can own progress when no active Tasks; no quantity/UOM or explicit measurement method |
| Task | Activity_Weight, Target_Quantity, Actual_Quantity, Unit_Of_Measure, Baseline_Duration, Planned_Progress, Actual_Progress | Quantity fields exist; no explicit measurement method, milestone earning rule or LOE flag |
| Progress_Updates | Quantity_Accomplished, Reported_Progress_Pct, Log_Date, Approval_Status, Approved_By, Notes | Supports evidence and approval but has no dedicated evidence URL/file reference or measurement-method snapshot |
| Project_Baselines | Revision_Number, Approved_By, Approved_Date, Snapshot_JSON | Schedule/WBS baseline snapshot exists; confirm whether it freezes all progress weights and budgeted value needed by the target model |
| Financial_Monitoring | Approved_Budget, Actual_Expenditure, Committed_Cost, Remaining_Budget, Forecast_Cost, Cost_Variance | Cost monitoring exists; not by itself time-phased PV/EV/AC EVM |

Schema evidence: `DatabaseSchema.gs` ordered schema definitions for Projects, Module, Activity, Task, Progress_Updates, Project_Baselines and Financial_Monitoring.

## 4. Target capability gap matrix

| Capability | Existing support | Gap / required treatment |
|---|---|---|
| Quantity measurement | Task-level quantity fields and effective progress projection | Define strict input validation, no silent percent fallback, target revision control, and Activity-leaf strategy |
| Weighted milestone | Child Tasks can carry weights and progress | Define explicit milestone earning rules and evidence; keep Project Milestones separate unless a proper WBS relationship is designed |
| Manual assessed percentage | Stored Actual_Progress plus Progress_Updates approval | Add criteria/evidence/approval contract and preserve history; distinguish manual measurement from manual sibling weighting |
| LOE | Baseline duration can be a roll-up weight | No LOE measurement classification or time-phased LOE rule; implement only as controlled exception |
| Roll-up weighting | WBS_Weight, Activity_Weight, target quantity, baseline duration and minimum-one fallback | Separate weight basis from measurement method; freeze approved weights and prohibit mixed units in a denominator |
| Planned progress | Persisted Planned_Progress fields | No established time-phased baseline progress curve/status-date calculation in current WBS roll-up |
| EVM | Approved budget and financial actual/commitment/forecast fields | No verified time-phased PV/EV/AC calculation, SPI/CPI/SV/CV/EAC engine or consistent status-date contract |
| LOE/discrete reporting | No explicit classification | Separate LOE from discrete work so it cannot hide discrete schedule slippage |
| Audit/change control | Audit_Logs, Progress_Updates, Project_Baselines | Extend only through a compatible field/API design; baseline and weight revisions must be traceable |

## 5. Required decisions already approved by programme owner

The following target rules are approved and are not pending user confirmation:

1. Quantity-based physical progress is the preferred default for measurable work.
2. Weighted milestone/step measurement is used for staged work with pre-approved weights and evidence rules.
3. Manual percentage is a controlled exception with criteria, status date, reason, evidence and approval.
4. LOE is restricted to genuine time-phased support/management work and reported separately from discrete physical accomplishment.
5. Measurement method and roll-up weight basis are separate concepts.
6. Roll-up prefers comparable approved budgeted value, then planned labor hours/effort, then approved technical/resource weights, then justified relative WBS weights.
7. Weights are frozen to an approved baseline and changed only through controlled revision.
8. Parent progress is weighted from valid child records; Activity with active Tasks is Task-derived; Activity without active Tasks is the execution leaf.
9. Planned progress, physical actual progress, schedule performance and EVM measures remain distinct.
10. EVM labels are used only when PV, EV and AC are actually supported by consistent scope, currency, period, status date and baseline revision.

## 6. Implementation design questions to resolve from source evidence

These are technical design tasks, not requests for additional business approval:

- Can existing `Activity_Weight` and `WBS_Weight` represent baseline budgeted-value shares without losing their current manual allocation meaning?
- Which existing financial records can support actual cost by Project/WBS and by status date, and which are aggregate-only?
- Can Project_Baselines snapshot all approved progress weight inputs, not only schedule fields?
- What is the least disruptive way to assign a measurement method per execution leaf while retaining the legacy Project `Progress_Method` field?
- For an Activity leaf, should quantity be supported through minimal Activity fields or should quantity-measured work require a Task record? Evaluate both against the approved Activity-as-leaf execution contract.
- Can weighted milestones be represented as genuine child Tasks without misrepresenting the WBS or overloading the separate Project Milestones register?
- How will LOE planned value be time-phased and reported separately?
- Which report/export/Client Presentation consumers use stored Project/Module/Activity percentages versus the shared effective Task projection?

## 7. Next source audit actions

1. Trace Project Register method selector, create/update validation and method-change roll-up behavior.
2. Trace all Task/Activity/Module create/update and Progress Log pathways for quantity/percentage input validation and persistence.
3. Trace baseline capture/approval and whether it freezes progress weights and budgeted values.
4. Trace Financial_Monitoring data model, writers, readers and date/WBS linkage; determine whether true EVM is currently possible.
5. Trace every progress consumer: WBS schedule, Gantt, Project Overview, Portfolio, PMO summaries/snapshots, Weekly Reports, print/export and Client Presentation.
6. Locate and inspect all relevant dependency-free test workflows/harnesses; define deterministic parity cases before source edits.
7. Produce a minimal schema/API proposal and legacy compatibility table with explicit no-data-loss/no-reinterpretation rules.

No application source or database schema changes are made by this audit document. No live Sheets, Apps Script runtime, browser, identity/role, deployment, merge or paid service test is claimed.


## 8. Additional consumer parity findings

- **Client Presentation:** `apiGenerateClientPresentation` reads raw Project, Module, Activity and Task rows and passes raw Task `Actual_Progress` into the fact packet. It does not call the shared effective progress projection used by Project Overview and Gantt. In Quantity-Based mode this can make presentation Task-level values differ from Overview/Gantt.
- **Progress Log selector/data API:** `apiGetProgressAndWeeklyReports` filters candidate Tasks using stored `Actual_Progress < 100` and returns raw `Actual_Progress`. A Task whose quantity-derived effective progress is 100% but stored percentage is lower may remain selectable and appear incomplete in this view. It also needs to display the approved measurement method and prevent mixed-method updates.
- **Project Overview and Gantt:** both use the shared `buildProjectWbsProgressProjection_` / `getEffectiveTaskActualProgress_` path for effective Task progress and assigned project weights. This is the preferred shared source for consistent projections, subject to the approved target contract.
- **Project Overview weekly narrative:** Module actual progress is persisted from the roll-up engine; assigned and earned project weights are calculated from the shared projection. Preserve this relationship when refactoring.
- **Client presentation and progress log views are therefore explicit parity targets**, not independent calculation engines.

These source observations are SI03-G28 and SI03-G29. No application source was changed.

## 8. Portfolio, PMO and historical-report compatibility findings

The source trace adds these consumer constraints to the approved compatibility contract:

| ID | Current behavior | Target compatibility rule |
|---|---|---|
| SI03-G28 | Portfolio average progress is the simple arithmetic mean of visible Projects' persisted overall actual percentages. | Preserve as an equal-weighted average-project KPI; do not relabel it as portfolio EV or value-weighted progress. A future weighted portfolio metric requires a comparable approved baseline basis and explicit N/A treatment. |
| SI03-G29 | Executive Dashboard uses persisted Project overall actual progress; financial totals use normalized budget and actual-spend amounts and calculate budget-minus-actual variance / spend burn. | Retain as operational status and aggregate financial monitoring. Do not label as EVM or derive SPI/CPI without status-dated PV/EV/AC. |
| SI03-G30 | PMO snapshot stores budget, commitments, actual spend, budget variance and alert counts with capture timestamp. | Keep as an operational snapshot. Add progress/EVM only after its baseline revision, status date, PV/EV/AC and calculation provenance are defined. |
| SI03-G31 | Schedule baseline snapshot stores capture timestamp, Module, Activity, Task and active dependencies; it omits Project.Progress_Method and a financial performance baseline. | Add a versioned progress policy/weight snapshot through a backward-compatible extension; do not reinterpret old Snapshot_JSON. |
| SI03-G32 | Weekly Reports accept supplied planned/actual percentages, validate 0–100, default blank values to current Project values and persist the result. | Preserve report-period historical snapshots. Distinguish submitted snapshot values from current WBS-derived actual progress and carry explicit status-date/source metadata in a future contract. |
| SI03-G33 | Project Overview combines stored Module/Activity/Project percentages with projected Task progress; Gantt shares Task projection but uses stored parent values. | Standardize server-derived projection and parent roll-up refresh behavior across consumers; test stale stored values without mutating data on reads. |

### 8.1 Financial/EVM boundary

The current schema and source support aggregate budget, actual expenditure/spend, commitments, remaining/forecast cost and variance. They do not establish time-phased Planned Value, Earned Value, actual cost by WBS/status date, a complete baseline revision link, or the EVM calculation contract. The existing financial data must not be repurposed or relabelled as PV/EV/AC.

### 8.2 Baseline and historical snapshot boundary

- Existing Project_Baselines remain valid schedule/WBS/dependency snapshots.
- Weekly Reports remain submitted historical report snapshots.
- PMO_Snapshots remain operational summary snapshots.
- These three snapshot types have different purposes and must not be collapsed into one record type.
- Future measurement-policy and financial baseline metadata must be versioned and additive, with old records readable unchanged.

No application source or schema change is made by this compatibility update.

## 9. Schema-version and restore compatibility constraint

SI03-G34 confirms that the current schema manifest and restore preflight require exact ordered headers on both source and destination. The existing migration helper appends missing columns and creates a Drive backup before changing a workbook.

Required target behavior:
- Keep current destination schema validation strict.
- Append new fields to the end of each affected ordered header list and matching migration contract.
- Introduce an explicit schema version transition.
- Recognize approved older source versions and map them deterministically to the current schema during restore preview, adding blank values only for newly introduced fields.
- Preserve every old field and value; block unknown/unclassified source columns rather than silently dropping them.
- Run the complete existing relationship and data validation against the mapped current-schema rows.
- Do not execute the live migration helper or any restore in this workstream.

The current schema-v2 source must remain readable and restorable after a future additive migration.

## 10. Seven-field target proposal and LOE gate

The recommended additive contract is in `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md`: one Project `Rollup_Weight_Basis`, four Activity fields (measurement method plus quantity/UOM), one Task measurement method, and one Progress_Updates evidence reference. Existing `Progress_Method` remains the exact legacy adapter when new policy fields are blank.

LOE is a reserved method only. It must remain disabled until a time-phased baseline earning profile, status-date contract, calendar rules and deterministic tests exist; baseline start/finish dates alone must not be treated as a linear elapsed-time progress formula. The earlier `WP-SI03_PROGRESS_DATA_API_COMPATIBILITY_PROPOSAL.md` is superseded working history.

The seven-field schema/API proposal was approved by the programme owner on 2026-12-20 and is implemented at source level. Remaining gates are final regression and source-to-consumer exit review.

## 11. Proposed field writer/UI coverage

SI03-G36 maps each of the seven proposed fields to the current write and UI paths. The Project create/update API, Activity/Task save records, Progress_Updates save/read/export, WBS/Progress Log forms, baseline capture, schema migration and restore adapter all require coordinated changes. The Task writer already persists quantity/UOM but not a measurement method; the Activity writer does not currently persist quantity or method; Progress_Updates has no structured Evidence_Reference input. Invalid/missing Progress Log values are currently coerced/clamped and must become method-specific fail-closed validation in the target implementation.

No partial schema addition is safe without all corresponding readers, writers, UI, migration, restore and regression updates. No application source/schema change is made by this audit increment.

## 12. Approved implementation coverage — 2026-12-20

- Schema v3 is implemented in the manifest and additive migration source: 28 application-owned tabs / 428 ordered fields.
- Restore preflight recognizes exact schema-v2 and schema-v3 source manifests, maps v2 rows by field name with blank values for new fields, and blocks mixed versions. Current destination validation remains strict.
- Project, Activity, Task and Progress_Updates writers/readers/forms are wired to the seven approved fields. Existing blank measurement fields retain legacy behavior.
- Project policy changes require approval and capture a new baseline revision. WBS weight changes require approval; manual sibling weights are staged until explicit recalculation, which captures the revision. Baseline capture uncertainty is returned explicitly.
- Technical weights are raw non-negative comparable WBS weights, normalized per sibling group with a positive denominator. Manual weights must total 100% at each parent allocation level.
- Progress Log target selection uses all active Tasks for leaf detection; only eligible open Tasks are offered for new progress entries. Quantity, manual and binary inputs have method-specific UI/server validation.
- Effective progress/weight projection is wired to Project Overview, WBS, Gantt, Progress Log target reads and Client Presentation. Weekly Reports remain historical submitted snapshots; PMO financial snapshots are not redefined as EVM.
- LOE is disabled pending a time-phased earning profile/calendar. Full EVM remains unavailable until WBS-linked time-phased PV/EV/AC sources exist.

See `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` and SI03-G37–G40 in the scheduling audit for the complete implementation and residual gates.

## 13. Final progress consumer parity corrections — 2026-12-20

Three final source-to-consumer leaks were found and corrected after the first effective-progress implementation pass:

- Project Overview weekly narratives now use progressSummary.modules[id] for Module actual/planned progress and earned weight rather than stored raw Module percentages.
- Hierarchical WBS print/export now prefers Effective_Actual_Progress for Module, Activity and Task rows from the WBS API.
- Client Presentation CUSTOM WBS scope now uses the same effective Module/Activity/Task projections as WBS scope; it no longer passes raw Module rows.

Weekly Reports remain historical submitted snapshots, and Progress_Updates remains historical evidence. PMO financial snapshots remain operational/financial summaries and are not relabelled as EVM.

Current source tests passed: WP-SI01 238/238; WP-SI02 129/129; WP-SI03 measurement 11/11; Project Progress/Presentation 36/36; WBS Leaf 98/98; WBS Consumer Parity 108/108; Database Import/Restore 17/17; Database Schema 49/49; Composite Permission 16/16; Dependency/Archive 9/9; Weekly Report 7/7. See exact run IDs and tested commits in ROADMAP.md.

The progress-measurement schema/API implementation is source-complete. WP-SI03 stays In Progress because schedule date/forecast/duration/calendar/dependency-lag findings remain for independent semantic reconciliation and formal exit review. No live data or spreadsheet operation occurred.
