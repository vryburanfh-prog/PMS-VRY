# WP-SI03 — Approved Minimal Progress Measurement Schema & API Contract

**Status:** APPROVED by programme owner on 2026-12-20; schema/API/UI source implementation complete; regression passed; WP-SI03 package exit remains open; no live spreadsheet migration or restore executed  
**Proposal date:** 2026-12-19  
**Approval and source implementation checkpoint:** 2026-12-20  
**Parent standard:** `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`  
**Source baseline:** `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`

## 1. Recommendation

Introduce a small additive execution-measurement contract while preserving the existing Project `Progress_Method` as a legacy compatibility setting.

The proposal deliberately separates:
- **Measurement method:** how an execution leaf earns progress.
- **Roll-up weight basis:** how its earned progress contributes to the parent.
- **Evidence/approval:** why the reported progress is accepted.
- **Schedule/LOE:** how time-based support work is represented without treating duration as physical accomplishment.

No existing field is renamed or deleted. Existing rows with blank new fields remain in legacy compatibility mode until an explicitly controlled migration or user edit.

## 2. Proposed schema additions

### 2.1 Projects — one new field

| Field | Type / allowed values | Purpose | Default / compatibility |
|---|---|---|---|
| `Rollup_Weight_Basis` | Enum: `LEGACY_COMPATIBILITY`, `TECHNICAL_WBS_WEIGHT`, `MANUAL_WBS_WEIGHT` | Separates child weighting from execution progress measurement | Existing projects: blank means legacy adapter uses current `Progress_Method`; new projects: `TECHNICAL_WBS_WEIGHT` unless explicitly selected |

Future reserved options such as `BUDGETED_VALUE` and `PLANNED_LABOR_HOURS` must not be selectable until the corresponding approved allocation fields and baseline controls exist. Do not silently map current WBS weights to budget or labor values.

### 2.2 Activity — four new fields

Activity is the execution leaf when it has no active Tasks. It therefore needs the same measurement capability as Task for the approved hybrid model.

| Field | Type | Purpose |
|---|---|---|
| `Progress_Measurement_Method` | Enum: `QUANTITY`, `MANUAL_PERCENT`, `LEVEL_OF_EFFORT` | Defines how a leaf Activity earns progress |
| `Target_Quantity` | Non-negative numeric; positive when method is QUANTITY | Approved quantity target |
| `Actual_Quantity` | Non-negative numeric | Cumulative accepted quantity |
| `Unit_Of_Measure` | Text/controlled unit | Target/actual quantity comparability |

When the Activity has active Tasks, its own measurement fields are ignored/read-only for calculation; Task records remain the source of progress. Weighted milestones are represented by child Task records, not by a new Activity field or by overloading Project Milestones.

### 2.3 Task — one new field

| Field | Type / allowed values | Purpose |
|---|---|---|
| `Progress_Measurement_Method` | Enum: `QUANTITY`, `MANUAL_PERCENT`, `MILESTONE_BINARY`, `LEVEL_OF_EFFORT` | Defines the Task's execution measurement rule |

Existing Task quantity fields remain authoritative when method is QUANTITY. `MILESTONE_BINARY` accepts only 0% or 100%; its `Activity_Weight` is the milestone's approved relative weight within its parent Activity. A milestone requires completion evidence/approval before earning 100%.

### 2.4 Progress_Updates — one optional evidence field

| Field | Type | Purpose |
|---|---|---|
| `Evidence_Reference` | Text/URL/file reference | Structured pointer to supporting evidence for manual or milestone progress |

Existing `Notes` remains available for narrative context. `Log_Date` remains the status date for the cumulative snapshot. Existing approval, idempotency, stale-log and audit semantics remain mandatory.

**Total proposed additions: 7 fields across 4 existing tabs.** No new tab is proposed for this first measurement increment.

## 3. Measurement rules

### QUANTITY

- Valid only when target is positive and unit is nonblank.
- Actual quantity must be finite and non-negative and use the same unit.
- Effective progress = actual / target × 100, rounded consistently.
- Actual above target is rejected pending approved target/scope revision; do not silently cap or hide the overrun.
- No fallback to manually entered percentage when quantity is zero, missing or invalid. Report invalid/unavailable input instead.
- For Task quantity, preserve raw stored `Actual_Progress` as historical compatibility data; new effective progress is server-derived.

### MANUAL_PERCENT

- Uses an approved 0–100 percentage with status date, reason and evidence reference.
- Progress Log review/approval is the controlled submission route for team-reported values.
- Privileged direct correction remains auditable and requires a reason.
- No unsubstantiated client-side percentage is accepted as a source of truth.

### MILESTONE_BINARY

- Task only; valid values are 0% or 100%.
- The Task is a discrete milestone/step within an Activity's execution package.
- Parent Activity progress is weighted by the approved Task `Activity_Weight` values; the applicable child weights total exactly 100%.
- 100% requires approved evidence; partial progress is not permitted for this method.
- Project Milestones remain a separate control register and are not automatically treated as WBS execution children.

### LEVEL_OF_EFFORT

- Task or leaf Activity only; only genuine time-phased support/management work qualifies.
- The method value is reserved but **disabled in the first implementation increment**.
- Baseline start/finish dates and elapsed-days/total-days arithmetic alone are not sufficient to earn LOE progress. Enable only after an approved time-phased earning profile, status-date contract, calendar rules and regression coverage exist.
- LOE must be displayed separately from discrete work and must not mask discrete schedule slippage.
- Until that later capability is implemented, attempts to select or save `LEVEL_OF_EFFORT` must fail closed with a clear unavailable-method message.
- LOE is not selected automatically by `Duration-Based Weighting`.

## 4. Roll-up weight basis

- `LEGACY_COMPATIBILITY`: preserve the exact current behavior of the stored Project `Progress_Method`, including legacy fallback rules. Do not rewrite historical settings.
- `TECHNICAL_WBS_WEIGHT`: use existing `WBS_Weight` / `Activity_Weight` as approved comparable technical weights; validate non-negative values and use deterministic sibling normalization.
- `MANUAL_WBS_WEIGHT`: use the existing explicit percentage allocation rule; sibling allocations must total exactly 100% at the applicable parent level.

Cost- and labor-based roll-up bases are reserved for a later EVM/data-allocation increment because no per-execution budgeted value or planned labor-hour fields currently exist. Do not present arbitrary WBS weights as budgeted cost.

## 5. Baseline and API compatibility

- Extend `Project_Baselines.Snapshot_JSON` with a versioned `progressConfiguration` object containing the Project `Progress_Method`, `Rollup_Weight_Basis`, status date and calculation-contract version. Existing full WBS row snapshots already carry the new per-leaf fields when present.
- Baseline capture remains approval-gated and immutable. A later method/weight change requires explicit approval and a new baseline/revision; it must not rewrite the prior snapshot.
- Add one shared server-side execution progress resolver used by roll-up, Project Overview, Gantt, Progress Log eligibility/data, reports/exports and Client Presentation.
- Existing API names and payloads remain compatible. New fields are additive and optional for legacy rows.
- Project Overview, Gantt, Client Presentation and Progress Log data must show the same effective Task/Activity progress. No client-side duplicate calculation.
- Import/restore preflight, CSV schema, setup/repair, schema manifest and regression fixtures must recognize the new fields. Missing required headers must fail closed rather than be interpreted as empty values.
- Do not auto-migrate legacy `Progress_Method` into new per-leaf methods: current quantity mode can contain mixed fallback behavior and must be reconciled per record. Legacy rows remain on `LEGACY_COMPATIBILITY` until explicitly reviewed.

## 6. EVM scope boundary

This proposal does not claim to deliver full EVM. Current Financial_Monitoring rows have budget/actual/commitment/forecast aggregates but no status-date cost transactions or WBS-linked actual-cost history. The current Project baseline snapshot also lacks time-phased PV.

Full EVM requires a separate approved design for:
- Approved budgeted value allocated to execution scope.
- Time-phased Planned Value by status date and baseline revision.
- Earned Value derived from approved progress measurement and budgeted value.
- Actual Cost transactions by date and Project/WBS scope.
- Consistent currency, accounting period, scope and audit controls.

Until those data exist, the application may report physical progress and financial burn/variance separately, but must not label them PV/EV/AC, SPI/CPI or complete EVM.

## 7. Migration and operational safeguards

- Additive ordered-header changes only; never rename, delete or reorder existing fields.
- Reconcile the supplied sample workbook and the 28-tab/421-field manifest against the new ordered headers before release.
- Keep all new fields optional for legacy rows; do not backfill or rewrite historical progress during schema setup.
- A user selecting a new measurement method must provide required method-specific fields and pass server validation before save.
- Baseline snapshots preserve old and new configuration versions.
- Audit all method/weight changes, quantity corrections, milestone approvals, manual progress approvals and evidence references.
- Maintain the existing Activity leaf/Task-bearing execution contract, direct Module→Task compatibility, authorization ceilings, mutation locks, idempotency, partial-failure handling and audit history.
- No live Google Sheets/Drive operation, deployment, merge, paid service or destructive migration is authorized by this proposal.



### 7.1 Exact schema-version and restore mapping

The current application manifest is schema v2 with 28 application-owned tabs and 421 ordered fields. The seven proposed additions produce a 428-field schema v3. Implementation must:

1. Increment the schema version deliberately from 2 to 3 and append the seven fields to the end of their respective ordered header arrays; do not rename, delete or reorder any existing field.
2. Extend the additive migration contract for Projects, Activity, Task and Progress_Updates with the same appended fields. The migration helper currently creates a Drive backup before mutating a workbook; source work must update the helper but must not execute it against the live spreadsheet.
3. Preserve strict schema-v3 destination validation. Do not weaken exact ordered-header checks.
4. Add a deterministic schema-v2 source adapter to the 28-tab restore preview/plan. It must recognize only the exact approved v2 header set across all required tabs, map every row by header name, and append blank values for the seven v3-only fields. Those blank values mean legacy compatibility mode; do not infer a method, weight basis, evidence reference, quantity or target.
5. Accept schema-v3 source only when all 28 source tabs match the exact v3 ordered manifest. Mixed-version, malformed, duplicate, blank, reordered, unknown or unclassified source columns remain blocked.
6. Run the complete existing row, primary-key, formula, date, enum, quantity/UOM, project/WBS/dependency/workload/assignment and relationship checks against the mapped v3 records before any restore write plan is authorized.
7. Preview must report detected source version, destination version, mapped tabs, seven appended blank fields, source/destination row counts, preserved excluded tabs and every validation warning/error. Do not silently discard data.

No live migration, import, restore or Drive backup operation is included in the source-level implementation or test suite. Use in-memory fixtures for v2→v3 mapping and v3→v3 restore preflight.

## 8. Required regression coverage

1. Legacy Project method adapter reproduces current outputs exactly for all four existing methods.
2. Quantity Task and Activity leaf: valid ratio, zero target, missing unit, invalid/negative values, over-target value, rounding and unit consistency.
3. No quantity-to-manual fallback when quantity method is selected.
4. Manual percentage: 0, intermediate, 100, out-of-range, evidence missing, approval/rejection, correction audit.
5. Binary milestone: 0/100 accepted, partial values rejected, evidence/approval required, child weights total 100.
6. LOE: before start, at start, mid-period, finish, after finish, missing dates, invalid status date and timezone boundaries.
7. Parent roll-up: Task-bearing Activity, leaf Activity, direct Module→Task, mixed child methods, zero denominator, cancelled/archived/orphan records.
8. Baseline snapshot: versioned config, immutable previous revision, method/weight change creates a new revision.
9. Consumer parity: WBS, Gantt, Project Overview, Progress Log selector, Client Presentation, Weekly Report, Portfolio, PMO snapshot and exports.
10. Import/restore/header parity, audit failures, permission checks and legacy compatibility.

## 9. Approval and implementation status

The programme owner explicitly approved the seven additive fields and the compatibility/migration rules on 2026-12-20. The coordinated source implementation is complete on pms-modernization/workspace-actions-and-compact-forms:

- schema-v3 manifest and additive migration source;
- strict schema-v3 destination validation and exact schema-v2 source mapping in restore preflight;
- Project policy and WBS weight approval/baseline controls;
- Activity/Task measurement validation and Progress_Updates evidence handling;
- WBS, Gantt, Progress Log, Project Overview, Portfolio, Executive, export and Client Presentation effective-progress consumers.

The implementation has passed the source-level regression suite recorded in ROADMAP.md and SESSION_HANDOFF.md. This does not imply live spreadsheet migration, restore, Apps Script runtime, browser, identity/role or production acceptance. WP-SI03 remains In Progress until the separate schedule-rule findings and final programme exit gate are resolved. Full EVM data capture remains a later, separately scoped increment after WBS-linked time-phased PV/EV/AC sources are designed and proven.

## 10.1 Source-to-writer implementation map

The source trace confirms the required touchpoints:
- Project: `apiCreateProject()`, `apiUpdateProjectLocked_()`, Project Register form, schema manifest and migration routine.
- Activity: `apiSaveSubWbsLocked_()`, leaf execution-mode guard, WBS Activity form, Progress Log apply-to-Activity path and read projection.
- Task: `apiSaveActivityLocked_()`, Task form, Gantt quick-edit path, shared effective-progress resolver and Progress Log application.
- Progress_Updates: `apiSaveProgressLogLocked_()`, `apiReviewProgressLogLocked_()`, application helper, Progress Log form, read API, CSV/print export and audit.
- Baseline/transfer: `apiCreateProjectBaselineLocked_()`, versioned `Snapshot_JSON`, `DatabaseSchema.gs`, `runPMSecurityMigration_()`, schema validator and 28-tab restore preflight/plan.
- Consumers: WBS, Gantt, Project Overview, Portfolio, Executive Dashboard, PMO snapshots, Weekly Reports, exports and Client Presentation.

The approved seven fields are now implemented end-to-end in one coordinated source increment. Existing Progress Log submission remains evidence-only; only the separately permission-checked review/application path updates approved actual progress. The Project Register API's explicit allowed-field list and approval/rollback/baseline path now includes roll-up basis changes.
