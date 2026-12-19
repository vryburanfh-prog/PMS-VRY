# WP-SI03 — Integrated Progress Measurement & Project Controls Standard

**Status:** Approved target standard; seven-field schema/API contract approved and source implementation in progress  
**Work package:** WP-SI03 — Scheduling & Gantt Standardization  
**Approval basis:** Programme owner approved the integrated physical-progress, weighted WBS roll-up, EVM-readiness and schedule-management standard on 2026-12-19, then approved the seven-field schema/API compatibility contract on 2026-12-20.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`



## 0.1 Implementation approval record — 2026-12-20

The programme owner explicitly approved `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` on 2026-12-20. The seven-field source/schema implementation is in progress. Schema v3 source defines 28 application-owned tabs / 428 ordered fields and an exact schema-v2 restore adapter. No live Google Sheets/Drive migration or restore has been executed. WP-SI03 remains open until the source/consumer exit audit and all regression gates are formally closed.

## 1. Purpose and governing principle

Establish one consistent project-controls model for scope accomplishment, schedule performance, cost performance, forecasting and management reporting.

**Physical progress represents objectively evidenced work accomplished. Elapsed time is not a substitute for physical accomplishment.**

The design follows recognized project-controls and Earned Value Management practices. It is an application design alignment, not a claim of certified EVMS compliance.

## 2. Separate two concepts currently combined by the application

The current implementation uses Project `Progress_Method` for several different concerns:

- Quantity-Based Accomplishment derives effective Task progress from `Actual_Quantity / Target_Quantity` when both are positive.
- Manually Approved WBS Weights controls manually assigned sibling allocation weights and leaves the stored Task actual percentage as the accomplishment value.
- Approved Activity Weights uses the existing WBS / Activity weight fields as the roll-up basis.
- Duration-Based Weighting uses `Baseline_Duration` as the roll-up weight basis. It does **not** currently calculate elapsed-time physical progress.

The target design must distinguish:

1. **Measurement method:** how the execution record earns its actual progress.
2. **Roll-up weight basis:** how the measured accomplishment contributes to its parent and portfolio.

Do not reinterpret the legacy `Progress_Method` values in place or silently change their current meaning. Define an explicit compatibility adapter and migration path before changing persistence or API behavior.

## 3. Approved execution-level measurement methods

Exactly one primary measurement method applies to each execution leaf. An Activity is an execution leaf only when it has no active Tasks; otherwise its active Tasks own accomplishment.

### 3.1 Quantity-based measurement — preferred default

Use for repetitive, countable, measurable work with a stable unit of measure.

`Physical Progress (%) = min(100, Actual Quantity / Approved Target Quantity × 100)`

Controls:
- Target quantity must be positive; actual quantity must be numeric and non-negative.
- Target and actual quantities must use the same unit of measure.
- Actual quantity above the approved target is blocked or held for approved scope/target revision; do not silently cap away an overrun.
- Store the raw quantities and derive the percentage consistently on the server.
- Zero target, missing unit, invalid quantity or inconsistent unit is unavailable/invalid, not 0% or 100%.
- Scope/target revisions must preserve the prior approved target and progress history.

Current schema support is strongest at Task level (`Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure`). The Activity and Module records do not currently have equivalent quantity fields. Do not add fields or imply quantity measurement at those levels without an explicit schema design and compatibility review.

### 3.2 Weighted milestone / step measurement

Use for work whose completion is best represented by objective, verifiable stages (for example engineering, approvals, installation, testing and acceptance).

`Execution Progress (%) = Σ(Approved Milestone Weight × Earned Milestone Credit)`

Controls:
- Weights are approved before execution and total exactly 100% for the measurement package.
- Each milestone has a defined completion/evidence rule.
- A milestone earns only the credit permitted by its approved earning rule; do not assume partial credit where the rule is binary.
- A completed milestone requires objective evidence and the applicable approval.
- Do not double-count milestone weights and child-task weights.
- Prefer representing measurable milestone work as explicit child Task records using the existing Activity → Task relationship, where that accurately represents the WBS. Do not invent a separate milestone schema or treat unrelated Project Milestones as execution children without a relationship design.
- If the existing WBS cannot represent the intended milestone package without semantic ambiguity, document the minimum schema/API extension before implementation.

### 3.3 Evidence-based manual percentage

Use only when quantity and milestone measurement are impractical.

Controls:
- The submitter records an assessed percentage, status date, reason and evidence/reference.
- The project-specific assessment criteria must explain what 0%, intermediate values and 100% mean.
- Authorized review/approval is required before a reported value becomes the approved actual progress where the workflow supports approval.
- Preserve submitted, approved and superseded values in the existing audit/progress history.
- Reject values outside 0–100 and prevent unauthorized users from directly editing derived parent values.
- Do not allow unsubstantiated arbitrary percentage changes to masquerade as objective physical progress.

### 3.4 Level of Effort (LOE) — controlled exception

Use only for genuine time-phased support/management work with no practicable discrete deliverable measurement.

- LOE is classified explicitly and is never the default for construction, installation, engineering deliverables or other discrete scope.
- Its time-phased earning follows the approved baseline spread and status date, not an unrestricted elapsed-days / total-days shortcut where the baseline is not uniform.
- Report LOE separately from discrete physical accomplishment and disclose its contribution to aggregate earned value.
- LOE is not evidence that discrete deliverables are physically complete; it must not conceal schedule slippage in discrete work.
- A duration-based weighting basis is not itself an LOE measurement classification.

## 4. Roll-up weight basis

The roll-up weight basis is separate from the measurement method.

Preferred basis, subject to suitability and consistent baseline coverage:

1. Budgeted cost / budgeted value assigned to the execution work.
2. Approved planned labor hours or effort.
3. Approved technical/resource-based relative weights.
4. Explicit manually approved relative WBS weights where no better common basis exists.

Controls:
- Use one comparable basis within each roll-up population; do not mix currency, hours, quantities and arbitrary points in the same denominator.
- Freeze weights to the approved performance measurement baseline. Changes require documented change control and a new/revised baseline or approved weight revision.
- Do not use remaining duration as a proxy for value. Baseline duration may be an explicitly selected legacy/technical weighting basis, but must be labelled and must not be presented as physical progress.
- If a parent has no valid measurable children or the denominator is zero, report progress as unavailable/0 according to a documented empty-scope state; never infer 100% completion.
- Weight allocation must be complete, non-negative and validated. Where the selected method requires sibling weights to total 100%, enforce that at the correct parent level.
- Do not average percentages arithmetically when children have unequal approved weights.

## 5. WBS ownership and hierarchy

Approved application hierarchy: **Project → Module → Activity → Task**. Sub-Task is a future/optional conceptual level only where the physical schema and user interface support it; do not imply it is already a separate persisted entity.

- A Task-bearing Activity derives progress from its active Tasks; its own direct progress is read-only.
- An Activity with no active Tasks is an execution leaf and may own directly measured progress.
- A parent rolls up only from its valid, active, in-scope execution children.
- Never count both an Activity's direct progress and its Tasks.
- Preserve the supported direct Module → Task compatibility path.
- Archived, orphaned, cross-project or invalidly parented records are excluded from valid roll-up and surfaced for reconciliation; never silently repair or reparent.
- Project progress is rolled up from Modules using the same approved baseline-weight principle.

## 6. Planned progress, physical progress and schedule performance

Keep separate measures and labels:

- **Planned Progress:** time-phased baseline work expected to be earned by the status/data date.
- **Physical Actual Progress:** measured accomplishment using the approved execution-level method.
- **Remaining Work:** scope not yet accomplished; it is not automatically equivalent to remaining duration.
- **Schedule Status / Forecast:** date and logic-based schedule assessment, independent of the physical progress percentage.
- **Schedule Variance (days):** actual/forecast finish compared with baseline finish, with sign convention explicitly documented.
- **EVM Schedule Variance (SV):** Earned Value minus Planned Value, expressed in value units; do not confuse with schedule variance in days.
- **SPI:** Earned Value divided by Planned Value, with zero/unavailable denominator handled explicitly.

A task can be late while reporting low physical accomplishment, or consume time without producing deliverables. Do not substitute elapsed time for actual progress on discrete work.

## 7. Earned Value Management

Where a project has an approved time-phased cost/value baseline and actual cost data, support:

- **PV (Planned Value):** budgeted value of work scheduled by the status date.
- **EV (Earned Value):** budgeted value of work actually accomplished, earned using the approved measurement rules.
- **AC (Actual Cost):** actual cost incurred for the same scope and period.
- **SV = EV − PV.**
- **SPI = EV / PV.**
- **CV = EV − AC.**
- **CPI = EV / AC.**
- **EAC (Estimate at Completion):** forecast cost at completion using a documented, selected forecasting formula and assumptions.

Rules:
- Do not label a percentage-progress dashboard as EVM unless PV, EV and AC are defined and supported.
- Do not infer AC from contract value, commitments or procurement orders; distinguish actual cost, commitments and forecast cost.
- Use consistent scope, currency, accounting period, status date and baseline revision.
- Treat zero denominators and unavailable cost data as N/A/unavailable, not zero performance.
- Report LOE and discrete work transparently; avoid allowing LOE to obscure discrete schedule performance.
- EVM enablement may be phased. Do not fabricate historical PV/EV/AC where the source data does not support them.

## 8. Schedule management controls

The schedule control layer must independently support:
- Approved and versioned baseline dates/durations.
- A defined status/data date and one authoritative business timezone for date-only calculations.
- Actual start/finish dates and remaining duration.
- Validated predecessor/successor logic and relationship type/lag semantics.
- A logically linked schedule and validated critical path before claiming CPM/critical-path calculation.
- Forecast start/finish dates distinct from baseline and contract dates.
- Schedule variance in days and EVM SV/SPI as separate measures.
- Consistent date parsing, inclusive/exclusive duration convention, working calendar and holiday treatment.
- Cross-consumer parity for WBS, Gantt, Project Overview, Portfolio, Schedule Risk, reports, exports and Client Presentation.

A stored `Is_Critical` flag or a Gantt dependency label alone is not proof of a computed critical path.

## 9. Monitoring, reporting and governance

Every progress update should be attributable to a status date, record, submitter and evidence source. Preserve:
- Baseline revision and approved weight/method.
- Planned and actual progress separately.
- Quantity target, quantity accomplished and unit where applicable.
- Milestone/step completion evidence where applicable.
- Manual assessment reason and approval.
- Actual dates, forecast dates and remaining duration.
- Variance, risks/issues and corrective action owner/due date.
- Audit history for corrections, scope changes and baseline changes.

Management reporting should show progress, schedule and cost as distinct but integrated dimensions, with data availability and quality warnings visible. Reports must use the same server-derived calculations and definitions as the WBS and Gantt.

## 10. Legacy compatibility and implementation safeguards

- Existing Project `Progress_Method` and all current values remain readable until a reviewed compatibility adapter is implemented.
- Do not rename/delete existing sheet headers or reinterpret existing values in place.
- Current Task quantity fields and WBS weight fields remain usable; their exact legacy behavior must be regression-tested before any refactor.
- Activity/Module do not currently have Task-equivalent quantity fields; do not assume they can use quantity calculation without design changes.
- The existing `Progress_Updates` table is an evidence/approval workflow; do not repurpose its columns or conflate reported progress with approved persisted actual progress.
- Any schema additions require a field contract, import/restore validation, header reconciliation, sample-workbook impact analysis, migration/backward-compatibility plan and regression coverage.
- Preserve authorization ceilings, Project scoping, audit trails, locks, partial-failure handling and API compatibility.
- No live Google Sheets/Drive operations, production deployment, merge, paid service, trigger/email execution or destructive test is authorized by this standard.

## 11. Implementation sequence and exit criteria

1. Complete the source-to-consumer map for current measurement, weighting, status, schedule and financial fields.
2. Produce a legacy-to-target compatibility matrix for all four existing `Progress_Method` values and persisted data.
3. Define the smallest schema/API design that supports measurement method, evidence/approval and roll-up basis without duplicating existing fields.
4. Implement server-side calculation helpers and validation first; preserve API compatibility.
5. Align WBS, Gantt, Project Overview, Portfolio, reports, exports and Client Presentation to shared server-derived values.
6. Add dependency-free deterministic regression tests for quantity, weighted milestone, manual percentage, LOE, weighting, roll-up, baseline revision, status date, EVM, invalid/unavailable data and legacy compatibility.
7. Run all relevant free GitHub Actions regression workflows and record exact tested commit SHAs and outcomes.
8. Update handoff and acceptance checklist. Browser, Apps Script runtime, live Sheets, identity/role and production acceptance remain Not Tested until the user's final stage.

**WP-SI03 must not close** until the approved target rules are reflected in source, all affected consumers agree, source/mock regressions pass, compatibility risks are documented, and residual operational acceptance is explicitly separated. WP-SI04 remains blocked until formal WP-SI03 closure.
