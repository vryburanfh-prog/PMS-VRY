# WP-SI03 — Progress Data/API Compatibility Contract Proposal (Superseded Working Draft)

**Status:** Superseded by `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md`; retained as working history only  
**Date:** 2026-12-19  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Governing policy:** `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`  
**Evidence:** `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`, SI03-G01–G33

## 1. Design objective

Separate execution-leaf progress measurement from parent roll-up weighting, preserve every existing `Projects.Progress_Method` value and historical result, and avoid presenting aggregate financial monitoring as Earned Value Management.

The current persisted hierarchy is Project → Module → Activity → Task. A Task-bearing Activity derives progress from Tasks; an Activity without active Tasks is itself an execution leaf. Do not add or imply a persisted Sub-Task entity in this increment.

## 2. Compatibility-first operating modes

### 2.1 Legacy mode (default for existing records)

- If the new explicit policy fields are blank, the server must route through the existing legacy adapter using the exact current `Progress_Method` value and existing calculations.
- Existing values remain valid: `Approved Activity Weights`, `Quantity-Based Accomplishment`, `Duration-Based Weighting`, and `Manually Approved WBS Weights`.
- Do not auto-populate new method fields on existing Projects, Activities or Tasks during schema setup, reads, import, restore or ordinary saves.
- Do not recalculate existing projects merely because a new field is introduced.
- A user-initiated migration or method change must be explicit, previewable, audited, and reversible where persistence permits.

### 2.2 Explicit target mode (opt-in per execution leaf)

Proposed additive field: `Progress_Measurement_Method` on Activity and Task records. Proposed values:

| Value | Meaning | Eligibility |
|---|---|---|
| `LEGACY` | Delegate to the existing Project.Progress_Method adapter | Default for old records and compatibility |
| `QUANTITY` | Actual quantity ÷ approved target quantity | Task now; Activity leaf only after Activity quantity fields are added |
| `MANUAL_PERCENT` | Evidence-backed assessed percentage | Task or leaf Activity, with approval and audit |
| `MILESTONE_BINARY` | A discrete step earns 0% or 100% on approved objective evidence | Task used as a genuine child step under an Activity |
| `LOE` | Time-phased Level of Effort | Reserved; disabled until a valid time-phased earning profile and calendar/status-date contract exist |

The field is authoritative only for execution leaves. A Task-bearing Activity is a parent roll-up node; its direct percentage remains read-only. For a Task-less Activity, its measurement field controls its own earned progress.

### 2.3 Quantity at Activity-leaf level

Current quantity fields exist only on Task. Because the approved WBS contract allows an Activity with no Tasks to be the execution leaf, quantity measurement cannot be fully supported for every execution leaf without an additive Activity schema/API extension.

Proposed additive Activity fields:
- `Target_Quantity`
- `Actual_Quantity`
- `Unit_Of_Measure`

Validation: target must be finite and greater than zero; actual must be finite and non-negative; UOM must be present and consistent. Actual above target must be blocked or held for an approved target/scope revision, not silently capped. Missing/invalid quantity data is unavailable/invalid, not a silent fallback to manual percentage.

Do not add quantity fields to Module; Module remains a parent roll-up node.

## 3. Separate roll-up weight basis

Proposed additive Project field: `Progress_Weight_Basis`. It must not replace or reinterpret `Progress_Method`.

Proposed values:
- `LEGACY_PROGRESS_METHOD` — route to the exact legacy calculation.
- `RELATIVE_WBS_WEIGHT` — use approved `WBS_Weight` / `Activity_Weight` values with explicit parent-level validation.
- `BUDGETED_VALUE` — reserved until comparable budgeted value is assigned to execution scope and captured in the approved baseline.
- `PLANNED_LABOR_HOURS` — reserved until comparable planned effort is assigned to execution scope and captured in the approved baseline.
- `TECHNICAL_WEIGHT` — use a documented, common, approved relative technical weight; never mix units in one denominator.

For the first compatible increment, only `LEGACY_PROGRESS_METHOD` and `RELATIVE_WBS_WEIGHT` are supportable without inventing budget/effort data. Existing `Target_Quantity` and `Baseline_Duration` must not be silently treated as budgeted value or labor hours. Keep duration weighting as a legacy mode only until an explicit, approved migration is chosen.

Weights must be snapshotted with the approved baseline and must not change because of current remaining duration or ordinary schedule edits. Any weight change requires a controlled baseline/weight revision.

## 4. Weighted milestone/step representation

No separate execution-milestone schema is currently established, and the Project Milestones register is not a child execution register.

Recommended representation without a new table:
- Use an Activity with genuine child Tasks where each Task accurately represents a discrete stage/step in that Activity's WBS scope.
- Mark each step Task as `MILESTONE_BINARY` only when its earning rule is objectively binary and evidence/approval is defined.
- Use existing Task `Activity_Weight` as the step's relative contribution only under an explicitly selected and validated relative-weight basis.
- Require sibling weights to reconcile to the Activity's approved total (100% where the selected allocation contract is percentage-based).
- Do not double-count the Activity's direct progress and child Task progress.
- If the work cannot be represented faithfully as child Tasks, defer a separate milestone-measurement schema proposal rather than overloading the Project Milestones table.

## 5. Progress update and evidence contract

Keep `Progress_Updates` submission evidence-only and preserve the existing separate approval/application path, idempotency, stale-log protection, lock and audit behavior.

Proposed additive fields, subject to the smallest-field review:
- `Evidence_Reference` — optional document/reference identifier or URL; `Notes` remains the narrative explanation.
- `Measurement_Method_Used` — immutable snapshot of the method used when the update was submitted.
- Existing `Log_Date` is the proposed accomplishment status/as-of date, subject to confirmation in the save/validation path; do not add a duplicate date field unless source testing proves it has a different business meaning.

Validation must be method-specific. Quantity updates require valid positive target, non-negative actual quantity and UOM. Manual updates require a finite 0–100 assessment, reason/evidence and approval. Binary milestone credit is only 0 or 100 after evidence/approval. Invalid/missing values must be rejected, not coerced to zero or silently clamped. Preserve `Log_Date` as the accomplishment status/as-of date and keep submission/audit timestamp separate.

No submitted log may mutate schedule progress before approval. An approved log may only update its matching execution leaf under the existing project ownership, authorization, transition, audit and mutation-lock controls.

## 6. Baseline and status-date contract

Keep existing `Project_Baselines` rows and old `Snapshot_JSON` readable. New snapshot payloads may add a versioned metadata object without changing old row interpretation:

- `snapshotSchemaVersion`
- `capturedAt`
- `projectPolicy`: legacy Progress_Method, explicit Progress_Weight_Basis, measurement policy version
- `executionPolicy`: per-leaf measurement method and applicable approved target/UOM/relative weights
- `mainWbs`, `subWbs`, `activities`, `dependencies` (existing data arrays)

A schedule baseline is not automatically an EVM financial baseline. Do not claim PV, EV or SPI from the current schedule snapshot alone. Every time-phased measure must be tied to an explicit status/data date, approved baseline revision, currency and scope.

Weekly_Reports remain historical submitted report-period snapshots. PMO_Snapshots remain operational financial/alert snapshots. Do not merge their semantics with Project_Baselines.

## 7. EVM readiness boundary

Current Financial_Monitoring supports aggregate approved budget, actual expenditure, commitments, remaining/forecast cost and variance. It does not provide a verified WBS-linked, time-phased PV/EV/AC ledger. Current project/portfolio snapshots cannot produce defensible SPI/CPI/SV/CV/EAC.

Therefore:
- Keep current budget-versus-actual and commitment metrics under their existing names and definitions.
- Do not map contract value, approved budget, commitments or forecast cost directly to PV, EV or AC.
- Treat full EVM as a phased capability requiring a separate, versioned time-phased performance baseline and actual-cost-by-period/scope source.
- Until those sources exist, display EVM measures as unavailable/not configured, not zero and not inferred.

## 8. Roll-up and API contract

- One server-side projection must supply the effective progress, method, weight basis, assigned weight, earned weight and data-quality state used by WBS, Gantt, Project Overview, Portfolio and PMO consumers.
- Reads remain non-mutating. Recalculation is explicit or triggered by the existing guarded mutation workflow.
- Parent progress is derived from valid active children using one comparable, approved weight basis.
- Empty parents never become 100% complete by default.
- Orphan, archived, cross-project or invalid-parent records are excluded from valid earned progress and remain visible in reconciliation diagnostics.
- Planned progress, physical actual progress, schedule variance in days, EVM SV/SPI and financial variance remain distinct fields/labels.
- Weekly report values remain historical submitted values and must not overwrite current WBS-derived Project progress.

## 9. Schema, import/restore and security requirements

Before implementation, update the ordered schema definitions and all dependent contracts in one coordinated change:
- schema creation, validation, repair and field-order assertions;
- Task/Activity save, read, projection and Progress_Updates APIs;
- 28-tab import/restore preflight, numeric/date/enum validation and recovery documentation;
- baseline capture, parsing and historical snapshot compatibility;
- UI forms, reports, CSV/print exports, Client Presentation and PMO/Portfolio consumers;
- server permission checks, project ownership checks, audit, mutation locks, idempotency and partial-failure compensation;
- deterministic fixtures and dependency-free regression suites.

New optional fields must not be auto-inserted into a user's existing spreadsheet except through the application's explicit, validated schema migration path. Import/restore must preserve exact ordered headers and clearly distinguish old snapshots/records from new versioned records.

## 10. Decisions and gates

The target business policy is approved. The following are technical implementation gates, not unresolved requests for business approval:
1. Verify exact current field aliases and source writers/readers for each proposed field.
2. Confirm schema migration/repair behavior can add fields without breaking strict 28-tab import/restore and old workbook compatibility.
3. Determine whether a dedicated evidence reference is needed or whether existing Notes and linked document records are sufficient.
4. Define how a Project's single `Progress_Weight_Basis` applies consistently across Module→Activity→Task roll-up while preserving legacy manual sibling allocation.
5. Define baseline snapshot version parsing and old snapshot fallback.
6. Define a future time-phased financial baseline and actual-cost source before implementing EVM calculations.
7. Create dependency-free tests for legacy parity, quantity, manual percentage, binary milestone, weight validation, baseline revision, empty/orphan records, status date, reporting parity and import/restore compatibility.

**No application source or schema has been changed by this proposal.** The next work is to validate this contract against the exact save, schema migration, import/restore and test harness implementations, then produce the final field-by-field implementation plan.

## 11. Exact schema-v2 migration and restore strategy

The source review confirms that current schema validation and the 28-tab restore preflight require exact ordered headers. The current schema manifest is version 2. The existing `runPMSecurityMigration_()` helper appends missing columns and creates a Drive backup before mutation; it must not be executed in this source-only workstream.

The first implementation must therefore include:
1. A deliberate schema version increment and updated ordered header manifest.
2. All new fields appended to the end of each affected tab's header list, preserving every existing column position.
3. Matching additive-field entries in the migration routine, with explicit migration reporting and no data rewrite of old values.
4. A source-version adapter in restore preflight: recognize the exact approved schema-v2 header set, map each row by header name, append blank values only for fields introduced in the new version, then run all current validations against the mapped record.
5. Strict current destination schema validation; do not weaken exact-header checks or silently ignore unknown source columns.
6. A clear preview report listing source schema version, mapped tabs/columns, defaulted blank fields, and any excluded/blocked data.
7. Dependency-free fixtures for schema-v2-to-current mapping, current-to-current restore, malformed headers, unknown columns, row-width mismatch, formulas, and relationship validation.

The version adapter must not infer measurement methods, progress weights, target quantities, evidence, budgeted values or labor hours for historical rows. Blank new fields mean legacy compatibility mode. Historical records must retain their existing progress semantics.

### Progress update date semantics

Use existing `Progress_Updates.Log_Date` as the accomplishment status/as-of date, after confirming its input and validation path uses a calendar date. Do not add a duplicate `Status_Date` field unless source testing demonstrates that `Log_Date` is actually used for a different business meaning. Keep submission/audit timestamp distinct. Existing `Notes` may hold narrative evidence; an optional `Evidence_Reference` can hold a document ID or URL. Add `Measurement_Method_Used` as an immutable method snapshot for submitted/approved historical logs.

This is a proposed technical contract. No application schema or source has been changed.
