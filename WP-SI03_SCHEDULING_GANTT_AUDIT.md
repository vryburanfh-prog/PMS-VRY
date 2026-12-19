# WP-SI03 — Scheduling & Gantt Standardization Audit

**Status:** In Progress — source discovery and baseline mapping
**Programme:** Structural Integrity & Project Controls
**Branch:** pms-modernization/workspace-actions-and-compact-forms
**Kickoff approval:** WP-SI02 formally closed by programme-owner approval on 2026-12-19.
**Audit checkpoint:** branch source HEAD before this kickoff documentation: 1ac37f62f2287c7c640a8e8213b430ef1d189076.

## 1. Purpose and fixed scope

Reconcile schedule date semantics, baseline/forecast/actual values, duration calculations, dependency relationships and lag, working-day/calendar assumptions, schedule status, Gantt representation, and schedule-risk reporting.

Required outputs:
1. Scheduling field/rule matrix for Project, Module, Activity, Task, Schedule_Dependencies and Project_Baselines, plus schedule-bearing Milestones, Deliverables and Permits.
2. Canonical schedule date and duration semantics, including inclusive/exclusive day-count convention and timezone/date-only handling.
3. Dependency rule matrix for FS, SS, FF and SF, lag/lead interpretation, cycle policy, and multi-predecessor constraints.
4. Gantt-to-record mapping and consumer parity matrix.
5. Schedule risk/deadline event mapping and status suppression rules.
6. Edge-case register, source-level regression evidence, residual-risk and handoff record.

## 2. Guardrails

- Preserve the approved hierarchy Project → Module → Activity → Task; physical sheet/API names and IDs remain unchanged.
- Schedule_Dependencies is the canonical Task dependency table; legacy Task predecessor fields remain compatibility mirrors unless a separately approved decision changes that.
- Project_Baselines are historical snapshots, not a live schedule source or an automatic restore mechanism.
- Gantt is a view of authoritative schedule records, not an independent source of schedule truth.
- Do not invent a work calendar, holidays, working-day assumptions, critical-path algorithm or dependency scheduling engine where the source does not define one.
- No sheet/header/schema change, ID regeneration, historical rewrite, data cleanup, live Google Sheets/Drive operation, deployment, merge, paid service or destructive test without a separately approved decision.
- Source/mock tests only; browser, Apps Script runtime, live identity and production acceptance remain outside this work package.

## 3. Initial source map

| Area | Current source locations | Initial observation |
|---|---|---|
| WBS and schedule retrieval | apiGetProjectWbsAndSchedule in Code.gs | Returns Module, Activity and Task rows, canonical dependency projection, progress integrity and permission flags. |
| Gantt and baselines | apiGetGanttAndBaselines in Code.gs; Gantt UI in index.html | Reuses WBS progress projection and dependency projection; returns latest-first baseline records. UI mapping needs full field-by-field comparison. |
| Dependency authority | buildScheduleDependencyProjection_, normalizeTaskDependencyPayload_, cycle validation and Task save paths in Code.gs | Canonical dependency rows are projected by successor; legacy Task fields are mirrors. Current Task editor contract limits one active predecessor per successor. |
| Dependency reconciliation | WP-SI01_SI-D05_DEPENDENCY_RECONCILIATION.md; tests/dependency_archive_reconciliation.test.js | Read-only diagnostics and source/mock tests exist; verify exact edge cases and consumer consistency. |
| Baseline capture | apiCreateProjectBaselineLocked_ in Code.gs | Captures Module, Activity, Task and active dependency snapshots into Snapshot_JSON; uses revision sequence and approval permission. |
| Gantt quick update | apiQuickUpdateGanttActivityLocked_ in Code.gs | Updates Task baseline/forecast/actual dates, baseline duration, schedule variance and optional progress/status/critical flag, then recalculates Project progress. |
| Schedule risk | apiGetScheduleRiskData in Code.gs; tests/schedule_risk_schema_v2.test.js | Reads Activity baseline finish; Task forecast then baseline finish; Milestone forecast then baseline; Deliverable internal/client submissions; Permit expected approval and expiration. |
| Field contracts | WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md, WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md, WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md, WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md | Source-backed field inventory is available; schedule semantics must be reconciled across consumers rather than inferred from field names alone. |
| Prior schedule/roll-up audit | WBS_LEAF_EXECUTION_CONTRACT.md; WBS_LEAF_SOURCE_AUDIT.md | Contains earlier observations on duration weighting, schedule fields and Gantt/UI behavior; distinguish progress-weight semantics from schedule-duration semantics. |

## 4. Initial verified observations

1. The physical schema has distinct baseline, forecast and actual date fields for Task. Activity has baseline and actual dates but no schema-defined Forecast_Finish_Date in its field contract. Do not silently treat Activity baseline as forecast.
2. Gantt quick update currently derives Task Baseline_Duration from baseline start/finish using calculateDurationDays_(..., false); it calculates Schedule_Variance_Days using actual finish when populated, otherwise forecast finish, against baseline finish.
3. Baseline capture stores current Module, Activity, Task and active dependency rows in JSON. The snapshot includes archived WBS rows because capture does not filter them. No baseline restore endpoint was found in the prior source audit.
4. Schedule risk uses a bounded lookahead (1–90 days; default 7) and date-only comparison. It excludes completed records for most source types, but retains Permit expiration events even when the Permit is approved/issued.
5. parsePhase15Date_ uses JavaScript Date parsing and normalizes to local date components. Timezone and ambiguous non-ISO date behavior require explicit review; do not assume date-only strings are timezone-neutral.
6. Dependency rows support FS, SS, FF and SF values with whole-number lag/lead days. The source projection validates relationship integrity and cycles; it does not itself establish that a full CPM/critical-path schedule engine exists.
7. tests/schedule_risk_schema_v2.test.js already covers current-schema event mappings, baseline fallback, completed-event suppression and invalid populated dates/unavailable sources. Expand only when the audit identifies concrete uncovered cases.

## 5. Questions to resolve before implementation

- What exact day-count convention does calculateDurationDays_ implement (inclusive vs exclusive), and is it consistent in Task save, Gantt quick update, Activity/Module summaries and reports?
- Are dates date-only business dates or timestamps? Which timezone is authoritative for parsing, display, lookahead and variance?
- What is the intended meaning of Forecast dates when blank: no forecast, baseline fallback, or UI-only display fallback? Keep each consumer's fallback explicit.
- Does lag/lead mean calendar days or working days? Is negative lag supported, and are FS/SS/FF/SF relationships all meaningfully represented by current UI and downstream consumers?
- Is multiple-predecessor support intentionally prohibited by the current editor, or merely a UI limitation? Preserve current behavior until the business rule is documented.
- Which source controls Task/Activity status and actual finish precedence? How are Cancelled, Closed, Completed, Approved, Issued, Delivered and Resolved treated by each schedule consumer?
- Does Is_Critical represent a manually controlled flag or a calculated critical-path result? No automatic recalculation should be assumed.
- How should Activity-level dates roll up when an Activity has child Tasks? Are Module and Project dates calculated, stored, or presentation-only?
- Do Gantt, Schedule Risk, Project Overview, baseline snapshot, client presentation and report builders show the same authoritative date/status values?
- How should invalid dates, reversed date ranges, zero duration, missing dates and date-boundary DST/timezone cases behave?

## 6. Work sequence

| Step | Work item | Status |
|---|---|---|
| SI03-A | Inventory all schedule-bearing fields and mutation/read APIs | In Progress |
| SI03-B | Trace duration, variance, date parsing and timezone semantics | Not Started |
| SI03-C | Reconcile dependency types, lag/lead, cycles and predecessor cardinality | Not Started |
| SI03-D | Map Gantt rows, controls and edit paths to authoritative records | Not Started |
| SI03-E | Reconcile Schedule Risk, Project Overview, reports and baseline consumers | Not Started |
| SI03-F | Build edge-case source/mock regression coverage and resolve evidence-backed gaps | Not Started |
| SI03-G | Final rule matrix, residual risk, exit audit and handoff | Not Started |

No application source changes are authorized merely by this kickoff. First produce the source-to-consumer rule matrix and gap register; any behavioral change must be justified by evidence and remain within WP-SI03 scope.

## 7. Entry and exit status

**Entry:** WP-SI02 formally closed by the programme owner on 2026-12-19 at the documented source/mock acceptance level. Its 28-tab / 421-field inventory, relationship matrix, D17/D18 implementation and external-consumer confirmation are retained as predecessor evidence.

**Exit:** Do not close WP-SI03 until all required mappings and semantics above are documented, concrete source/mock regressions pass, unresolved business assumptions are explicitly classified, and a formal exit decision is recorded. WP-SI04 remains blocked until then.