# WP-SI03 — Scheduling & Gantt Standardization Audit

**Status:** In Progress — source implementation, schedule consumer reconciliation and exit audit
**Programme:** Structural Integrity & Project Controls
**Branch:** pms-modernization/workspace-actions-and-compact-forms
**Kickoff approval:** WP-SI02 formally closed on 2026-12-19; integrated progress standard and seven-field schema/API contract approved on 2026-12-20.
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
## 8. SI03-A source inventory — first findings (2026-12-19)

### 8.1 Duration and variance helpers

- calculateDurationDays_ is defined in Database.gs and is called by Module save, Activity save, Task save and Gantt quick update with workingDaysOnly = false. In this mode it calculates inclusive calendar days: (finish - start) / 24h + 1. Missing, invalid, or reversed ranges return 0.
- The same helper has an optional working-day mode that counts a supplied comma-separated workweek, defaulting to Monday–Friday. No holiday calendar or project-specific calendar input is present in the helper signature. No current schedule mutation call site found in the inspected Code.gs passes true for this mode.
- calculateScheduleVarianceDays_ computes calendar-day difference between baseline finish and comparison finish, without inclusive adjustment. Missing/invalid dates return 0. Task save and Gantt quick update choose Actual_Finish_Date when populated, otherwise Forecast_Finish_Date.
- Duration and variance therefore use different arithmetic conventions (inclusive duration, signed date-difference variance). Document and test this explicitly before any proposal to alter it.

### 8.2 Task date persistence and UI defaults

- Task save stores Forecast_Start_Date and Forecast_Finish_Date using payload Forecast value OR Baseline value. Therefore a blank forecast is currently replaced with the baseline value on save. This is source-observed behavior, not yet a business-approved rule.
- The WBS Task editor exposes Forecast_Finish_Date but does not expose Forecast_Start_Date in the inspected form/payload. The Task record/API supports both.
- Gantt Task quick edit pre-populates a blank Forecast_Finish_Date control with Baseline_Finish_Date, then submits the displayed value as Forecast_Finish_Date. This can convert a previously blank forecast into a stored baseline-equal forecast when the user saves an unrelated quick edit. Treat as a high-priority consumer/default mismatch for SI03 investigation; do not patch until its intended semantics are documented.
- The server quick-update handler supports Forecast_Start_Date and actual date fields when supplied, but the inspected quick-edit form sends baseline start/finish, forecast finish, progress and critical flag only. The UI therefore exposes a narrower mutation surface than the server endpoint.

### 8.3 Gantt row mapping

- Task Gantt rows use baseline dates for the baseline bar and Actual → Forecast → Baseline precedence for the displayed current/forecast bar.
- Module and Activity Gantt rows use Actual → Baseline precedence because their current schema does not define forecast date fields.
- Baseline selection maps the selected snapshot's Module, Activity and Task baseline dates into the baseline bar lookup; current/forecast bars continue to use current records.
- Task-bearing Activity rows and leaf Activity rows have distinct quick-edit behavior. Leaf Activity quick edit edits progress only; Task-bearing Activity is read-only and its progress comes from Tasks.
- Gantt dependency labels are grouped by successor and display predecessor, relationship type and signed lag/lead. This is a visual label, not evidence that the Gantt computes CPM dates from dependency constraints.

### 8.4 Schedule Risk date and status mapping

| Record type | Current deadline events | Actual/suppression behavior |
|---|---|---|
| Activity | Baseline_Finish_Date | Suppressed when Actual_Finish_Date is populated or status is in the completed-status set. |
| Task | Forecast_Finish_Date; Baseline_Finish_Date only as fallback when forecast is blank | Suppressed when Actual_Finish_Date is populated or status is in the completed-status set. |
| Milestone | Forecast_Date; Baseline_Date fallback | Suppressed when Actual_Date is populated or status is in the completed-status set. |
| Deliverable | Internal_Submission_Date and Client_Submission_Date | Uses General_Status, then Approval_Status; completed-status set suppresses events. |
| Permit | Expected_Approval_Date and Expiration_Date | Actual approval suppresses expected approval; Approved/Issued suppress expected approval, but expiration remains visible unless status is Cancelled/Closed. |

The completed-status set currently includes Completed, Complete, Done, Closed, Approved, Issued, Delivered, Resolved and Cancelled. This mapping is source-observed and must be compared with status enums and business meanings for each record type.

### 8.5 Initial gap register

| ID | Finding | Risk / next verification | Status |
|---|---|---|---|
| SI03-G01 | Task save defaults blank Forecast_Start_Date and Forecast_Finish_Date to baseline dates. | May erase the distinction between baseline and forecast; verify new/edit form intent and every writer. | Confirmed source behavior; semantics open |
| SI03-G02 | Gantt quick-edit pre-fills blank Forecast_Finish_Date with baseline finish and submits it on save. | Unrelated quick edit may persist a forecast value that was previously blank. Add regression around payload/default behavior after rule decision. | Confirmed source/UI behavior |
| SI03-G03 | Task WBS editor and Gantt quick-edit expose Forecast_Finish_Date but not Forecast_Start_Date, while API/schema support both. | Determine whether this is intentional product scope or incomplete UI control. | Confirmed surface mismatch |
| SI03-G04 | Duration is inclusive calendar days; schedule variance is signed calendar-day difference. | Preserve as current rule until user/business semantics and consumer parity are reconciled. | Confirmed helper behavior |
| SI03-G05 | Working-day mode defaults to Mon–Fri and has no holiday calendar; no current schedule mutation caller passes working-day mode. | Avoid claiming project calendar or holiday-aware duration. | Confirmed source behavior |
| SI03-G06 | Schedule Risk and Gantt have different date fallback paths by record type. | Compare intended event precedence across overview, exports, risk, Gantt and baseline. | Audit in progress |
| SI03-G07 | Gantt displays dependency relationship text but does not establish computed CPM scheduling. | Verify no UI label or report overstates calculated critical path; clarify Is_Critical semantics. | Audit in progress |
| SI03-G08 | Schedule Risk uses JavaScript Date parsing then local-date normalization. | Test ISO date-only, timestamp, invalid and timezone boundary inputs against script timezone; do not rely on browser timezone assumptions. | Audit in progress |

### 8.6 Current work status

SI03-A has a first-pass inventory of the primary server APIs, duration/variance helpers, Gantt date mapping, quick-edit surfaces, baseline capture and Schedule Risk events. It is not yet a complete source-to-consumer matrix. Next continue SI03-A/SI03-B by tracing all date/duration writers and readers in the remaining reports, Project Overview, Client Presentation and exports; then document exact precedence and calendar assumptions. No application source changes have been made in WP-SI03.
### 8.7 Additional consumer findings — date axis, duration overrides and lag precision

- The Gantt timeline uses local-midnight Date objects for bar geometry, but formats tick labels with cursor.toISOString().slice(0, 10). In positive UTC offsets, converting local midnight to UTC can label the tick with the previous calendar date. This is a source-level timezone defect candidate; add deterministic timezone-aware tests before changing the formatter.
- Gantt bar span calculation also uses inclusive calendar-day arithmetic (difference in milliseconds divided by 24 hours, rounded, plus one). This matches calculateDurationDays_ in calendar-day mode for ordinary date-only values, but both depend on local Date construction and should be tested across DST boundaries.
- Module, Activity and Task save paths accept a nonblank explicit Baseline_Duration by applying Number(...) directly; the inspected path does not enforce finite/nonnegative values before persisting. Module and Activity similarly accept explicit Actual_Duration. The fallback date calculation returns 0 for invalid or reversed date ranges, which can conceal invalid input as zero duration. Confirm required validation semantics before implementation.
- Task dependency normalization accepts any finite numeric Lag_Or_Lead_Days, including decimal values and negative values. The canonical read projection requires a finite integer and flags decimal lag as INVALID_ACTIVE_RELATION. This is a confirmed writer/reader contract mismatch. The field contract calls the value whole days; the accepted negative range and calendar/working-day meaning still need business confirmation.
- Project Overview returns Project Contract_Start_Date, Contract_Completion_Date and Forecast_Completion_Date. Portfolio late-milestone counting compares Milestones.Forecast_Date as a string against a script-timezone-formatted today string. The hierarchical WBS print/export shows baseline dates/duration and Task Forecast_Finish_Date, but does not show Task Forecast_Start_Date or Actual dates. These are additional report consumer differences to reconcile.
- Schedule Risk uses JavaScript Date parsing and local date components; the Gantt axis uses local Date construction but UTC ISO formatting. These separate paths can disagree near timezone boundaries even when the same date-only text is supplied.

### 8.8 Updated gap register additions

| ID | Finding | Risk / next verification | Status |
|---|---|---|---|
| SI03-G09 | Task dependency normalization accepts finite decimal lag; canonical projection requires whole-number lag. | Persisted decimal value can subsequently appear as invalid dependency. Confirm precision and permitted range. | Confirmed source mismatch |
| SI03-G10 | Schedule variance returns 0 when either date is missing or invalid. | Distinguish unavailable/invalid from true zero variance in consumers; confirm API contract. | Confirmed helper behavior |
| SI03-G11 | Gantt tick labels format local-midnight dates through toISOString().slice(0,10). | Positive UTC offsets can show the prior calendar date. Add timezone regression before patch. | Confirmed source defect candidate |
| SI03-G12 | Explicit duration overrides are converted with Number(...) without a visible finite/nonnegative guard in the inspected save paths. | Invalid, negative or non-finite explicit duration may be persisted or propagated; trace all callers and define rejection behavior. | Confirmed validation gap candidate |
| SI03-G13 | Project Overview, Portfolio and WBS print/export expose different schedule-date subsets and fallback semantics. | Build field-by-field report consumer parity map, including Client Presentation. | Audit in progress |

### 8.9 Updated next actions

Continue SI03-A/SI03-B by tracing the full date/duration writer surface, date/timezone helpers and all report/presentation consumers. Add deterministic source tests for Gantt tick formatting, date-only parsing, duration edge cases and dependency lag precision only after the intended contract is documented. No application source change is authorized by these findings alone.
### 8.10 Client presentation and executive consumer trace

- Project Overview returns Project Contract_Start_Date, Contract_Completion_Date and Forecast_Completion_Date. It uses Asia/Manila when deriving the current local date for weekly-period logic; this is a fixed timezone choice in that API.
- Portfolio late-milestone logic compares Milestones.Forecast_Date against a date string formatted using Session.getScriptTimeZone(). Schedule Risk instead builds today/cutoff using local Date construction and a lookahead window. These time-source choices should be reconciled or explicitly documented.
- Client Presentation fact packet includes project contract start/finish and forecast finish; WBS summary uses Module Baseline_Finish_Date; WBS scope passes raw Module/Activity/Task rows; Permitting scope maps Submission_Date, Expected_Approval_Date, Actual_Approval_Date and Expiration_Date; milestone/deliverable scopes pass raw records. Presentation.html renders generated slide content rather than calculating schedule dates itself.
- No common date normalization/precedence helper is shared across Project Overview, Portfolio, Schedule Risk, Gantt and Client Presentation. The audit must distinguish raw field pass-through from derived schedule calculations.

| ID | Finding | Risk / next verification | Status |
|---|---|---|---|
| SI03-G14 | Project Overview uses Asia/Manila, Portfolio uses Session.getScriptTimeZone(), and Schedule Risk uses local Date construction for date-sensitive logic. | Reconcile date-only/business timezone authority and add cross-consumer boundary tests. | Confirmed source divergence; impact to verify |
### 8.11 Import/restore preflight schedule-field validation

- The shared 28-tab import/restore preflight validates schedule-bearing date fields as strict YYYY-MM-DD calendar dates (or valid Date objects) for Projects, Module, Activity, Task, Project_Baselines, Milestones, Deliverables and Permits.
- Numeric preflight checks require finite values for Module/Activity/Task duration fields and Task/Schedule_Dependencies lag values, but the inspected generic numeric rules do not reject negative durations or require integer dependency lag. Progress fields have separate 0–100 checks.
- WBS schedule date pairs are validated field-by-field, but the inspected preflight does not enforce Baseline_Start_Date ≤ Baseline_Finish_Date or Actual_Start_Date ≤ Actual_Finish_Date. Team_Workload assignment dates have an explicit order check; WBS schedule date pairs do not.
- Dependency import/restore preflight accepts finite decimal lag values, while buildScheduleDependencyProjection_ rejects non-integer lag. This confirms the decimal-lag parity gap across Task save, import/restore and dependency read projection.

| ID | Finding | Risk / next verification | Status |
|---|---|---|---|
| SI03-G15 | Import/restore preflight checks WBS schedule dates individually and numeric durations for finiteness, but does not enforce WBS date-pair order or nonnegative durations; dependency lag preflight accepts decimals while projection rejects them. | Define date-pair and duration validation semantics; align Task save, import/restore and read projection. | Confirmed source-level validation parity gap |
### 8.12 Project-level date persistence and overview projection

- Project creation defaults Forecast_Completion_Date to Contract_Completion_Date when the forecast is blank. Project update accepts Contract_Start_Date, Contract_Completion_Date, Actual_Start_Date, Forecast_Completion_Date and Actual_Completion_Date independently, but the create fallback can initially conflate contract and forecast dates.
- Project Overview returns Contract_Start_Date, Contract_Completion_Date and Forecast_Completion_Date, but the inspected response projection does not include Project Actual_Start_Date or Actual_Completion_Date even though both fields exist in the schema and Project update allowlist.
- Client Presentation project fact packet likewise includes contract start, contract finish and forecast finish, but not Project actual start/completion dates. Whether actual project dates should be included is a reporting/business decision, not an automatic source fix.

| ID | Finding | Risk / next verification | Status |
|---|---|---|---|
| SI03-G16 | Project creation defaults blank Forecast_Completion_Date to Contract_Completion_Date. | Confirm whether forecast should remain distinct/blank until explicitly estimated; trace Project form defaults and update behavior. | Confirmed source behavior; semantics open |
| SI03-G17 | Project Overview and Client Presentation project fact packet omit schema-defined Project Actual_Start_Date and Actual_Completion_Date. | Determine whether these dates are intentionally excluded or are reporting omissions. | Confirmed response projection gap |

## 8.13 Approved progress measurement and EVM source trace — 2026-12-19

The programme owner approved the integrated Project Controls Framework. Binding target policy: `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md`; current legacy mapping/source evidence: `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`.

New source-observed findings:

| ID | Finding | Status / next action |
|---|---|---|
| SI03-G18 | Project-level `Progress_Method` combines measurement and roll-up weighting concepts. | Confirmed architecture coupling. Separate target measurement method from roll-up weight basis; preserve legacy values through adapter. |
| SI03-G19 | Quantity mode derives Task progress from quantity only when target and actual are both positive; otherwise stored `Actual_Progress` is used. Quantity also supplies Task weight basis, while Module/Activity lack quantity fields and fall back to WBS weight/minimum-one. | Confirmed mixed-method and hierarchy asymmetry. Define strict no-silent-fallback rules and Activity-leaf handling. |
| SI03-G20 | Progress Log submission coerces missing/invalid quantity and percentage to zero and clamps percentages. Approved application writes percentage and only writes Task quantity when positive; Activity-leaf quantity remains evidence-only. | Confirmed input/application contract. Align validation and target-specific measurement rules without breaking approval/idempotency/audit controls. |
| SI03-G21 | Project baseline snapshot captures Module, Activity, Task and dependencies, but not a frozen Project-level measurement/weight policy or a separate time-phased financial performance baseline. | Confirmed snapshot scope. Determine minimum baseline metadata required for consistent performance measurement. |
| SI03-G22 | Financial_Monitoring exposes budget, actual expenditure, commitments, remaining/forecast cost and variance, but schema has no transaction/status-date field or WBS linkage for time-phased PV/EV/AC. | Confirmed schema limitation. Current financial monitoring is not a complete EVM data model. |
| SI03-G23 | Measurement/weight mode is selected globally through Project `Progress_Method`; no per-execution-leaf measurement method is present in Project/Module/Activity/Task schema. | Confirmed configuration granularity gap. Define minimal per-leaf method compatibility and migration approach. |
| SI03-G24 | Planned progress is stored in WBS `Planned_Progress`; no time-phased baseline curve/status-date planned-value calculation was established in the inspected roll-up engine. | Source audit finding. Define planned progress/status-date source before claiming PV or SPI. |
| SI03-G25 | No explicit LOE classification or time-phased LOE earning rule was found. | Confirmed missing classification. LOE must remain a controlled future capability; duration weighting is not LOE. |
| SI03-G26 | Weighted Task children can provide relative weights, but there is no explicit milestone earning-rule/evidence contract. Project Milestones are a separate register and must not be treated as execution children by assumption. | Confirmed design gap. Define when child Tasks can represent weighted steps and how credit/evidence is approved. |
| SI03-G27 | Project Overview and Gantt use the shared effective Task progress projection; Progress Log selection/application and other reports expose or persist different raw/derived values. | Confirmed consumer-boundary risk. Complete cross-consumer parity trace before refactoring. |

### Source evidence summary

- `Database.gs`: `normalizeProgressMethod_`, `assertValidProgressMethod_`, `buildProjectWbsProgressProjection_`, `getEffectiveTaskActualProgress_`, `getEffectiveProgressWeightBasis_`, `recalculateProjectProgressEngine_`.
- `Code.gs`: Project create/update and method-change roll-up; Project Overview; Gantt and baseline capture; Progress_Updates submission/review/application; Financial_Monitoring storage contract and executive dashboard aggregation; 28-tab import/restore numeric validation.
- `DatabaseSchema.gs`: Projects, Module, Activity, Task, Progress_Updates, Project_Baselines and Financial_Monitoring ordered headers.
- `index.html`: Project Register method selector, Gantt weighting selector, WBS Task quantity fields and Progress Log interface.

No application source or schema change was made by this source trace. No live financial, progress or spreadsheet records were inspected or modified.

### Next actions

1. Complete all remaining report/portfolio/PMO snapshot and export consumer parity for progress and cost.
2. Define the smallest measurement-method and baseline-policy data contract that preserves existing Project `Progress_Method` values.
3. Resolve whether Activity leaf quantity measurement requires a minimal Activity schema extension or Task creation, using the approved Activity-as-leaf contract.
4. Define weighted milestone representation and LOE separation without overloading Project Milestones.
5. Define phased EVM enablement only after time-phased budget/value and actual-cost source availability are proven.
6. Add deterministic regression cases before changing source behavior.


## 8.14 Additional progress consumer parity — 2026-12-19

| ID | Finding | Status / next action |
|---|---|---|
| SI03-G28 | Client Presentation generation reads Project, Module, Activity and Task rows directly through `readSheetObjectsSafe_`; the Task fact packet includes raw Task `Actual_Progress` rather than the shared effective Task progress projection used by Project Overview and Gantt. | Confirmed source consumer divergence. Align presentation fact packet with the authoritative shared server-side projection while preserving presentation scope filtering and permission controls. |
| SI03-G29 | Progress Log API returns Task rows filtered and populated from raw `Actual_Progress`; it does not use effective quantity-derived progress. A quantity-derived 100% Task with raw percentage below 100 can remain selectable, and the UI may display a different percentage from Overview/Gantt. | Confirmed source consumer divergence. Map effective progress and completion eligibility consistently without allowing a log to overwrite a different measurement method. |

Evidence: `apiGenerateClientPresentation` (Code.gs) loads raw Project/Module/Activity/Task records and constructs the WBS fact packet; `apiGetProgressAndWeeklyReports` filters Task candidates by stored `Actual_Progress` and returns that raw field; Project Overview and Gantt use `buildProjectWbsProgressProjection_` / `getEffectiveTaskActualProgress_`.

No source change was made. Next: add both consumers to the progress parity test matrix and keep all user-facing progress values consistent with the same server-derived projection.

## 14. Portfolio, PMO, baseline and weekly-report consumer trace (2026-12-19)

The remaining source trace confirms the following additional findings:

| ID | Finding | Status / implication |
|---|---|---|
| SI03-G28 | Portfolio KPI `avgPortfolioProgress` is the arithmetic mean of each visible Project's persisted `Overall_Actual_Progress`; every project has equal influence regardless of approved budget, effort or WBS weight. | Confirmed. It is an average-project KPI, not a value-weighted portfolio earned-progress measure or EVM result. Label and preserve accordingly until a comparable portfolio basis exists. |
| SI03-G29 | Executive Dashboard project rows use persisted `Projects.Overall_Actual_Progress` as `Latest_Progress`, deliberately not the latest Progress Log snapshot. Financial rows aggregate normalized `Budget_Amount` and `Actual_Spend`; variance is budget less actual and burn is actual divided by budget. | Confirmed. This is aggregate budget-versus-spend monitoring, not PV/EV/AC EVM: there is no time-phased status date or WBS-earned value in this calculation. |
| SI03-G30 | PMO snapshot metrics are computed from Executive Dashboard, Alert Threshold, Schedule Risk and Escalation results. Snapshot fields hold budget, committed, actual, budget variance and alert counts; capture timestamp is recorded, but no planned/earned value, progress, baseline revision or explicit status/data date is persisted. | Confirmed. PMO snapshot is an operational/financial-and-alert snapshot, not an EVM performance snapshot. |
| SI03-G31 | Project baseline `Snapshot_JSON` contains `capturedAt`, Module rows, Activity rows, Task rows and active dependency rows. It does not snapshot the Project's legacy `Progress_Method`, a distinct measurement-method/weight policy, or a time-phased financial performance baseline. | Confirmed. Baseline capture currently freezes schedule/WBS/dependency data but not the full approved progress-measurement and EVM basis. |
| SI03-G32 | Weekly Report save accepts supplied `Overall_Planned_Progress` and `Overall_Actual_Progress` values after finite 0–100 validation; when omitted it defaults to current Project-level values. The submitted values are persisted as report-period snapshots. | Confirmed. Historical weekly report progress can legitimately differ from current WBS-derived values; the report must be treated as a submitted historical snapshot, not silently substituted for current authoritative progress. Add explicit status-date/source semantics in target contract. |
| SI03-G33 | Project Overview returns raw stored Module and Activity `Actual_Progress`, effective projected Task progress, and stored Project overall progress. Gantt uses the shared effective Task projection while retaining stored parent progress. | Confirmed. Consumers combine persisted parent roll-ups and derived Task values; parity tests must cover stale/invalid stored parent values and roll-up refresh boundaries. |

### Consumer implications

- Do not change the existing Portfolio average into a budget-weighted portfolio result without an explicit comparable budgeted-value baseline and treatment for projects lacking it. Retain the current value as an equal-weighted average and label it accurately.
- Keep Weekly Reports as dated submitted snapshots, but distinguish their submitted values from the live WBS-derived current progress and record the report status/data date in a consistent contract.
- Do not label current Financial_Monitoring, Executive Dashboard or PMO snapshot metrics as EVM. Actual spend, commitments, forecast cost and approved budget are not sufficient to derive PV, EV, AC, SPI, CPI, SV, CV or EAC.
- Extend baseline metadata only after defining the versioned measurement/weight policy and time-phased financial baseline contract. The existing schedule baseline must remain backward-readable.
- Preserve the existing authorization and source permission gates in each composite consumer; shared calculations must not widen data access.

**Audit boundary:** source inspection only. No live Project, Financial_Monitoring, Weekly_Reports or PMO_Snapshots rows were read or modified. No application source/schema change or runtime result is claimed.

## 15. Schema migration and restore compatibility gate (2026-12-19)

| ID | Finding | Status / implementation constraint |
|---|---|---|
| SI03-G34 | `PMS_DATABASE_SCHEMA_HEADERS_` and `validatePMSDatabaseSchema_()` define and enforce exact ordered headers. The 28-tab restore preflight also requires both source and destination headers to match the current manifest exactly, with identical count and order. The existing `runPMSecurityMigration_()` helper appends missing columns to the end of selected sheets and creates a Drive backup before mutation. | Confirmed. A new schema version cannot be introduced by changing the manifest alone. All added fields must be appended to ordered headers and migration arrays; old-schema restore requires a version-aware compatibility transform and preview, not relaxed header validation. Do not run the live migration helper as part of this source-only work. |

### Migration/restore implications

- Current schema version is 2. An additive field change requires an explicit versioned schema transition and exact ordered-header updates.
- The existing migration routine is a mutating operation with a Drive backup side effect; it is not a source-only test and must not be executed under current exclusions.
- The current restore preflight builds row objects and write plans only after exact header checks. Supporting older source workbooks requires a deterministic legacy-header recognizer and explicit mapping that appends blank values for new fields while preserving every existing source value and order.
- Unknown/extra source columns must remain blocked or explicitly classified; do not silently discard user data.
- Destination schema validation must remain strict. Compatibility belongs in the explicit source-version mapping layer, not in weakened current-schema checks.
- Import/restore validation must apply new enum, numeric, quantity/UOM and evidence rules after the version mapping, while retaining all existing 28-tab relationship checks.
- Test schema-v2→current restore mapping using in-memory fixtures only. Do not access or mutate live Sheets/Drive.

No migration or restore was executed.


## 8.15 SI03-G11 source correction and regression evidence — 2026-12-19

**Status:** Corrected at source level; deterministic regression passed.

- `index.html` now uses `formatGanttDateLabel_(cursor)`, which formats the Date object's local year/month/day components instead of serializing local midnight to UTC with `toISOString()`.
- Added a deterministic regression simulating local 2026-01-01 midnight whose UTC ISO serialization is 2025-12-31.
- Source commit: `65a12d89e16eb07293fd872fcb420f2283d4b567`.
- Regression test commit: `0e8d4e61439572353d2df237f1b5224af45e4090`.
- WBS Leaf Regression run `50508489948`: **96 passed / 0 failed**.
- WBS Consumer Parity Regression run `50508490004`: success.
- WP-SI01 Consolidated Source Regression run `50508489978`: success.

This is deterministic source/mock verification only. Browser rendering and actual Apps Script runtime timezone behavior remain Not Tested for the user's final acceptance stage.

## 16. Progress schema proposal consistency review — 2026-12-19

The field-level recommendation is consolidated in `WP-SI03_PROGRESS_SCHEMA_API_PROPOSAL.md` (seven additive fields across Projects, Activity, Task and Progress_Updates). The earlier working draft `WP-SI03_PROGRESS_DATA_API_COMPATIBILITY_PROPOSAL.md` is superseded and retained only as design history.

| ID | Finding | Disposition |
|---|---|---|
| SI03-G35 | The initial seven-field proposal described LOE as eligible from baseline start/finish dates, which could be interpreted as simple elapsed-duration earning. The approved standard requires time-phased baseline earning and explicitly warns against a uniform elapsed-days/total-days shortcut where the baseline spread is not uniform. | Design inconsistency resolved: retain `LEVEL_OF_EFFORT` as a reserved value but disable it in the first implementation increment until a time-phased earning profile, status-date contract, calendar rules and regression coverage exist. |

The seven-field proposal remains a recommendation requiring explicit approval before schema or application behavior changes. The approved overall Project Controls standard does not itself authorize automatic migration of existing Project/Activity/Task rows. No schema or progress behavior change has been made.

## 17. Proposed field writer, UI and migration trace (2026-12-19)

| Proposed field | Current writer/UI state | Required implementation path |
|---|---|---|
| Project `Rollup_Weight_Basis` | `apiCreateProject()` writes legacy `Progress_Method` only. `apiUpdateProjectLocked_()` allowlists `Progress_Method` but not the proposed roll-up basis. | Add validated create/update handling, role/permission guard, audited change, recalculation rollback and default only for new Projects. |
| Activity `Progress_Measurement_Method` | `apiSaveSubWbsLocked_()` writes progress/date/weight fields but no explicit measurement method. Activity form has no method selector. | Persist only for leaf Activities; reject or ignore conflicting direct method/progress changes when active Tasks exist. Add server validation and UI selector. |
| Activity `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure` | Activity schema and save record do not currently contain these fields. | Add quantity fields to leaf Activity only, with method-specific validation and approved quantity updates through the Progress Log application path. |
| Task `Progress_Measurement_Method` | Task save writes existing quantity/UOM and progress fields but no explicit measurement method. Task form exposes target quantity and UOM, not method. | Add method to Task save/read/UI; validate QUANTITY, MANUAL_PERCENT and MILESTONE_BINARY; keep LOE disabled. |
| Progress_Updates `Evidence_Reference` | Progress Log save record currently writes Notes, quantities, percentage, target IDs, Log_Date and approval fields; no structured evidence reference. Form has no evidence-reference input. | Add optional evidence reference to submission/edit/read/export and preserve it through review/application and audit. |

### Cross-cutting source observations

- `apiSaveSubWbsLocked_()` merges existing fields into the submitted payload on update but reconstructs the persisted Activity record from an explicit field list. New fields must be explicitly included in that record or they will not be written on create/update.
- `apiSaveActivityLocked_()` similarly reconstructs the Task record. Existing Task quantity fields are persisted, but the proposed method field is not.
- `apiSaveProgressLogLocked_()` currently coerces missing/invalid quantity and percentage to zero and clamps percentage to 0–100. The target method-specific validator must reject invalid input before persistence and must preserve the existing evidence-only submission / separately approved application boundary.
- Activity-leaf quantity is currently retained only as Progress Log evidence; the approved target requires applying accepted quantity to Activity quantity fields once they exist.
- The Project Register update allowlist, Project creation defaults, Task/Activity forms, Progress Log form, baseline snapshot, schema migration arrays and import/restore mapper all require coordinated updates.
- The existing `runPMSecurityMigration_()` is the current additive header migration path and creates a Drive backup before mutation. Do not execute it here.
- The existing `Progress_Method` selector in the Gantt is a legacy roll-up control. It must not be relabeled as the new execution measurement method; the UI needs separate controls and explanatory labels.

| ID | Finding | Status |
|---|---|---|
| SI03-G36 | The proposed seven fields are not yet wired through their current Project, Activity, Task and Progress_Updates writer/UI paths; some fields have no current schema column. | Confirmed source/API/UI gap map. Coordinated implementation is required; no partial field-only change is safe. |

No source/schema change or live migration was performed.

## 18. Progress-measurement implementation findings — 2026-12-20

| ID | Finding | Disposition |
|---|---|---|
| SI03-G37 | Explicit technical WBS weighting previously inherited the legacy helper's fallback weight of 1 for blank/zero values, which could conceal missing technical allocations. | Corrected: technical weights now use raw approved `WBS_Weight` / `Activity_Weight`, reject blank/invalid/negative values, permit zero only when the sibling group has a positive denominator, and normalize among siblings. Manual percentage weights are constrained to 0–100 and must total 100% at every parent allocation level. |
| SI03-G38 | Changes to Project weighting policy or WBS weight fields require controlled approval and a new baseline revision. | Implemented at source level: Project policy changes require WBS approval and auto-capture a baseline; WBS weight edits require approval and capture a baseline after successful recalculation. Manual weight changes are staged until explicit weighted recalculation, which captures the revision. Uncertain baseline capture is surfaced as DO NOT RETRY. |
| SI03-G39 | Progress Log target selection used only incomplete Tasks to decide whether an Activity was a leaf; a Task-bearing Activity with all Tasks complete could be misclassified as a leaf. | Corrected: API returns all active Tasks separately from eligible open Tasks; leaf detection uses all active Tasks. Progress Log target progress uses the effective measurement method, and quantity/manual/binary input controls are method-specific. |
| SI03-G40 | Project Overview, WBS, Gantt and Client Presentation could expose stored Activity progress rather than the effective quantity/manual/milestone-derived value. | Corrected at source level: shared progress projection supplies effective Activity/Task progress and roll-up weights to these consumers; measured progress is not directly editable in WBS/Gantt quick-edit paths. |

No live migration, baseline capture, spreadsheet restore or Apps Script runtime operation was executed. These findings remain subject to the final single-checkpoint regression and source/consumer exit review.

## 8.15 Final progress-consumer reconciliation — 2026-12-20

| ID | Finding | Disposition |
|---|---|---|
| SI03-G41 | Project Overview weekly narrative showed raw stored Module Actual_Progress and calculated Earned_Weight from that raw value even though the API already had the effective Module summary. | Corrected: the API now uses `progressSummary.modules` for narrative Actual_Progress, Planned_Progress and Earned_Weight. |
| SI03-G42 | Hierarchical WBS print/export used raw `Actual_Progress` for Module, Activity and Task rows even though `apiGetProjectWbsAndSchedule` supplied `Effective_Actual_Progress`. | Corrected: print/export now prefers `Effective_Actual_Progress` and retains raw value only as a compatibility fallback. |
| SI03-G43 | Custom Client Presentation WBS scope passed raw Module rows, unlike OVERALL/WBS scope which used effective progress projections. | Corrected: a shared effective Module projection now feeds both WBS and CUSTOM scope; tests assert effective Module/Activity/Task data paths. |

These corrections preserve stored raw values and change only read/report projections. No live data was modified.

**Current consumer evidence:** WBS Leaf 98/98, WBS Consumer Parity 108/108, Project Progress/Client Presentation Security 36/36, WP-SI01 Consolidated 238/238, WP-SI02 Source Integrity 129/129, WP-SI03 Progress Measurement 11/11, Database Schema 49/49, Database Import/Restore 17/17, Composite Permission 16/16, Dependency/Archive 9/9 and Weekly Report 7/7 all passed on the source/test checkpoints recorded in ROADMAP.md. WP-SI03 is still In Progress because the schedule-rule items G01–G10 and G12–G17 need final business-rule reconciliation and formal exit review.


## 8.16 Schedule forecast corrections — SI03-G01–G03 (2026-12-20)

**Decision:** retain a strict distinction between the approved baseline and the current forecast. A blank forecast is an unknown/not-yet-maintained estimate; it is not equivalent to the baseline and must not be silently populated from it.

- **G01 — corrected:** Task create/update now persists Forecast_Start_Date and Forecast_Finish_Date independently. Empty forecast inputs remain empty. Existing rows are not bulk-rewritten because previously copied baseline values may have been intentional and their original intent cannot be reconstructed.
- **G02 — corrected:** Gantt quick edit no longer pre-populates a blank Forecast_Finish_Date from Baseline_Finish_Date. The displayed field is sourced from the stored forecast only.
- **G03 — corrected:** Task Add/Edit and Gantt quick edit now expose Forecast_Start_Date as well as Forecast_Finish_Date. Both fields use the existing schema and API contract; no new header or migration was required.
- The Gantt timeline's Actual → Forecast → Baseline date fallback remains a read-only visual placement fallback. It does not persist a forecast value.
- Regression added to `tests/wbs_consumer_parity.test.js`. WBS Consumer Parity workflow run **50562151240** passed **109/109**; WP-SI01 Consolidated Source Regression run **50562151251** passed **239/239** on the same tested checkout `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`.
- Source commit: `c8bbde48868b67e7ae2844277704b2a5aadfc59d`; UI commit: `0e5fa85f1c1b3e96907e206ea5f0f89d5b8d4a7b`; regression commit: `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`.
- Verification is dependency-free Node source/mock regression only. No Apps Script runtime, browser, live Sheet, identity/role, deployment or production acceptance was performed.
- **Disposition:** G01–G03 corrected at source level and CI-verified. G04–G10 and G12–G17 remain open; WP-SI03 remains In Progress and WP-SI04 remains blocked.


## 8.17 Calendar and consumer-purpose schedule rules — G04–G06 (2026-12-20)

- **G04 — resolved by clarification:** current schedule duration is inclusive calendar-day count (finish minus start plus one); schedule variance is signed calendar-day displacement (comparison finish minus baseline finish). They answer different questions and need not use identical arithmetic. Existing behavior is retained; user-facing duration labels must identify calendar days.
- **G05 — resolved by scope clarification:** no project-specific work calendar, holiday table, or working-time profile exists, and the schedule writers use calendar-day duration. The optional weekday helper does not make the product holiday-aware. Do not claim working-day scheduling until a separately approved project-calendar model exists.
- **G06 — resolved by consumer-purpose clarification:** Gantt uses Actual → Forecast → Baseline for Task timeline placement (Actual → Baseline for Module/Activity); Schedule Risk emits Forecast Finish when present or a separately labeled Baseline Finish event when no forecast exists, suppressing completed/actual-finished items. These are purpose-specific read rules and must not write baseline fallback into forecast fields.
- These are source/documentation dispositions; no schedule calculation, schema, stored row, risk threshold or date value was changed.
- G01–G06 are now corrected/resolved at source or rule-contract level. G07–G10 and G12–G17 remain open. WP-SI03 remains In Progress.


## 8.18 Dependency and critical-path capability boundary — G07 (2026-12-20)

Source review confirms that Schedule_Dependencies is used for authoritative relationship storage, predecessor validation, cycle detection, integrity diagnostics and Gantt display. No CPM forward/backward pass, total-float calculation, calculated critical path, dependency-driven date propagation or automatic successor rescheduling is implemented. Task `Is_Critical` is manually editable and rendered as a CP badge; it is not computed from the dependency network.

**Disposition:** retain the existing dependency and manual critical-designation behavior. Product/report language must describe dependency-linked schedule monitoring with manually designated critical Tasks, not CPM or calculated critical path. No source/schema behavior changed. G07 is resolved by explicit capability boundary; G08–G10 and G12–G17 remain open.


## 8.19 Timezone-stable date-only handling — G08/G14 (2026-12-20)

- Replaced Schedule Risk's generic date-only `new Date(string)` plus local normalization with strict calendar-date parsing. Valid `YYYY-MM-DD` strings are round-trip validated and represented as UTC-midnight calendar-day values; impossible dates are rejected.
- Sheet Date objects and timestamp-like values are normalized using `Session.getScriptTimeZone()`.
- Schedule Risk's current date and lookahead cutoff now use the configured Apps Script timezone and UTC-day arithmetic.
- Project Overview reporting-week current date now uses the configured Apps Script timezone, aligning it with Portfolio and Schedule Risk. The existing script manifest timezone is Asia/Hong_Kong; the code now follows the configured setting rather than hard-coding a second timezone.
- Gantt's date-only axis parser continues to construct local calendar dates for browser rendering, with tick labels using local components (G11 fix). It does not persist browser-local timestamp values.
- Regression tests cover strict leap-day validity, invalid date rejection, positive UTC+8 midnight normalization, and configured-timezone use. WBS Consumer Parity run `50562408749`: **111/111 passed**; WP-SI01 Consolidated run `50562408829`: **241/241 passed**; exact checkout `01425690b7487e9f37d352ab9cde824d6b45b8f1`.
- No schema, stored date, live spreadsheet, deployment or runtime/browser behavior was changed or tested.
- **Disposition:** G08/G14 corrected at source level and CI-verified. G09–G10 and G12–G13, G15–G17 remain open. WP-SI03 remains In Progress.


## 8.20 Dependency lag and schedule variance rules — G09/G10 (2026-12-20)

- **G09 precision:** dependency lag/lead is now a signed whole calendar-day integer. Positive values are lag; negative values are lead; zero is none. Task writer, dependency projection and import/restore preflight use `Number.isSafeInteger`, removing the prior decimal write/read mismatch. No arbitrary business min/max was introduced; the practical business range remains open. Historical invalid active relations are diagnosed, not auto-repaired.
- **G10 availability:** `calculateScheduleVarianceDays_` now returns `null` when either baseline finish or actual/current forecast finish is missing or invalid. Valid equal dates return 0; signed differences remain positive/negative calendar-day offsets. Date-only values use strict calendar validation and UTC-day arithmetic; Date objects normalize using the configured Apps Script timezone. WBS UI displays an em dash for unavailable variance.
- Regression at checkout `9970f06d23fdbc5cff195d1eb662b78e1e80eac9`: WBS Consumer Parity **114/114** (50562763927); WP-SI01 Consolidated **244/244** (50562763930).
- No schema/header change, live row rewrite, runtime/browser/identity test or deployment. Historical stored zero variance values are not rewritten because their original missing-date state cannot be inferred.
- G09 precision and G10 availability semantics are corrected at source level and CI-verified. G09 business range, G12–G13, G15 date/duration validation and G16–G17 remain open.


## 8.21 WBS date-pair and duration validation — G12/G15 (2026-12-20)

- Added shared server validation for populated schedule date values, real calendar-date validity and Finish-on-or-after-Start ordering. Module and Activity save validate Baseline/Actual pairs; Task save validates Baseline/Forecast/Actual pairs; Gantt Quick Edit uses the same checks.
- Explicit Module/Activity Baseline_Duration and Actual_Duration, and Task Baseline_Duration, must be finite and non-negative. Decimal duration values remain allowed; zero remains valid. Inclusive calendar-day derived duration is unchanged.
- Shared import/restore preflight now checks Module/Activity/Task date-pair ordering and rejects negative duration values. It also rejects non-integer/unsafe dependency lag in Task and Schedule_Dependencies.
- Regression CI at tested checkout `c3548fca5a3fb8a0e795b1ec55461c715c75b55b`: WBS Leaf **98/98** (50563026881), WBS Consumer Parity **116/116** (50563026873), WP-SI01 Consolidated **246/246** (50563026879).
- No live workbook preflight/restore was executed. No live rows, historical values, schema headers or IDs were changed.
- **Disposition:** G12 and G15 validation parity corrected at source level and CI-verified. G09 business lag range, G13, G16–G17 remain open; WP-SI03 remains In Progress.


## 8.22 Project forecast and actual-date reporting — G13/G16/G17 (2026-12-20)

- **G13:** hierarchical WBS print/export now includes baseline, forecast and actual start/finish for Tasks, and baseline/actual start/finish for Module/Activity. Project Overview and Client Presentation expose Project actual dates. Portfolio remains milestone-focused; its late-milestone KPI uses the milestone forecast field rather than pretending to be a full WBS schedule view.
- **G16:** Project creation no longer defaults blank Forecast_Completion_Date to Contract_Completion_Date. A contract date is not silently asserted as the current forecast. Existing Projects are not bulk-rewritten.
- **G17:** Project Overview API/visible summary, Client Presentation fact packet and Project WBS summary now include Project Actual_Start_Date and Actual_Completion_Date.
- Regression CI at checkout `51a15f72ba480400e06bed2eec00aadf76a26a0e`: WBS Consumer Parity **118/118** (50563268879); WP-SI01 Consolidated **248/248** (50563268887).
- No schema/header change, live row rewrite, Apps Script runtime/browser/identity acceptance, deployment or merge.
- G13/G16/G17 are corrected at source/UI level and CI-verified. G09 practical business lag range remains the only unresolved item in the numbered G01–G17 schedule-rule register; WP-SI03 still requires a final policy reconciliation and formal exit gate.


## 8.23 Final G09 lag/lead range disposition (2026-12-20)

The remaining G09 business-range question is closed by capability boundary: dependency lag/lead remains a signed finite safe whole calendar-day integer, with negative values representing lead and positive values representing lag. No additional business maximum/minimum is imposed because current dependency relations are stored, validated and displayed but do not calculate or propagate dates or run CPM. An arbitrary cap would not be grounded in a project calendar or calculation horizon. Any future CPM/automatic scheduling feature must separately define calendar units, permitted lead/lag range and date-boundary behavior before enablement.

No source change was required; the safe-integer writer/projection/import validation is already CI-verified. G01–G17 are now corrected/resolved at source or explicit rule/capability-contract level. WP-SI03 still requires the final policy/baseline failure reconciliation and formal exit gate.
