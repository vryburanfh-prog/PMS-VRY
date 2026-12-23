# WP-SI03 — Schedule Rule & Consumer Matrix

**Status:** Source-observed schedule baseline; approved progress/schema implementation is in progress; remaining schedule semantics are tracked separately
**Branch:** pms-modernization/workspace-actions-and-compact-forms
**Parent work package:** WP-SI02 CLOSED
**Current schema:** v3 progress additions; schedule date fields remain based on the inspected schema-v2 baseline unless otherwise noted
**Current work package:** WP-SI03 — Scheduling & Gantt Standardization

## 1. Date-field ownership matrix

| Entity / source | Baseline | Forecast | Actual | Notes / consumers |
|---|---|---|---|---|
| Project | Contract_Start_Date / Contract_Completion_Date (contractual dates) | Forecast_Completion_Date | Not established as a distinct project actual completion field in the current audit | Project Overview returns all three fields; reconcile client presentation and project summary consumers. |
| Module | Baseline_Start_Date / Baseline_Finish_Date | None in schema-v2 contract | Actual_Start_Date / Actual_Finish_Date | Gantt current bar currently uses Actual → Baseline; WBS table shows baseline dates. |
| Activity | Baseline_Start_Date / Baseline_Finish_Date | None in schema-v2 contract | Actual_Start_Date / Actual_Finish_Date | Gantt current bar uses Actual → Baseline; leaf Activity quick edit currently updates progress only. |
| Task | Baseline_Start_Date / Baseline_Finish_Date | Forecast_Start_Date / Forecast_Finish_Date | Actual_Start_Date / Actual_Finish_Date | Gantt Task bar uses Actual → Forecast → Baseline. WBS Task editor and Gantt quick edit expose only Forecast_Finish_Date in inspected UI. |
| Milestone | Baseline_Date | Forecast_Date | Actual_Date | Schedule Risk uses Forecast → Baseline fallback and suppresses event when Actual_Date exists. |
| Deliverable | No baseline field identified in current contract | Internal_Submission_Date / Client_Submission_Date | Actual_Submission_Date | Schedule Risk uses both submission targets; confirm whether actual submission should suppress each event. |
| Permit | No baseline field identified in current contract | Expected_Approval_Date / Expiration_Date | Actual_Approval_Date | Schedule Risk suppresses expected approval after actual approval or Approved/Issued status; expiration remains separately monitored. |

## 2. Calculation and dependency rules — source observed

| Rule | Current implementation | Evidence / unresolved semantic point |
|---|---|---|
| Duration | Current schedule writers use inclusive calendar-day duration: finish date minus start date plus one. | This is retained as the current calendar-day contract. It is not a working-day duration. The inclusive span count is intentionally different from schedule variance, which is a signed finish-date offset. Missing/invalid/reversed date behavior remains tracked under G12/G15. |
| Working-day duration | Optional helper mode counts selected weekdays; default Mon–Fri. | No project holiday calendar or schedule calendar parameter exists, and no schedule mutation call site uses this mode. Current schedule duration must therefore be described as calendar days; holiday-aware/working-day scheduling is not claimed. |
| Schedule variance | calculateScheduleVarianceDays_ is signed calendar-day difference: comparison finish minus baseline finish. | Task save/Gantt quick update compare Actual_Finish_Date when populated, else Forecast_Finish_Date. Missing/invalid dates return 0, potentially indistinguishable from zero variance. |
| Forecast persistence | **Corrected:** Task save now persists Forecast_Start_Date and Forecast_Finish_Date independently; blank forecast values remain blank and are not copied from baseline. | Baseline is the approved reference; forecast is an independently maintained current estimate. Existing records are not bulk-rewritten because the intent of previously copied values cannot be reconstructed. |
| Forecast UI | **Corrected:** Task Add/Edit and Gantt quick edit expose both Forecast_Start_Date and Forecast_Finish_Date. Gantt quick edit no longer pre-fills blank forecast finish from baseline. | Existing API/schema fields are reused. Gantt timeline's Actual → Forecast → Baseline fallback remains display-only. |
| Dependency authority | Schedule_Dependencies is canonical; Task.Predecessor_ID / Dependency_Type / Lag_Or_Lead_Days are compatibility mirrors. | Read projection reports mismatch and does not auto-repair. |
| Dependency type | FS, SS, FF, SF accepted by Task dependency normalization and projection. | Confirm all types are surfaced correctly in UI and whether they drive any schedule computation. |
| Lag/lead | Explicit Task save accepts any finite numeric lag, including negative values; projection requires finite whole number. | Confirmed write/read validation mismatch: decimal lag can be persisted but then diagnosed as invalid. Calendar-day vs working-day meaning is not established. |
| Predecessor cardinality | Task editor supports one active dependency relation per successor; multiple active rows block edit and are diagnosed. | Business constraint vs UI limitation remains unresolved. |
| Cycles | Source projection and update validation detect directed cycles. | Verify all create/update/import/restore pathways and whether imported cycle detection has exact parity. |
| Critical flag | Task Is_Critical is stored/displayed as a boolean-like field; Gantt renders a CP badge. | No evidence yet that it is calculated from dependency network/CPM. Do not describe it as computed critical path until verified. |

## 3. Consumer map

| Consumer | Schedule fields / logic observed | Audit focus |
|---|---|---|
| WBS Schedule API/UI | Baseline dates, baseline duration, Task forecast finish, actual dates, dependency type and lag; WBS rows are hierarchical. | Verify field display/edit parity and date fallback semantics. |
| Task save API | Persists baseline, forecast and actual dates; computes baseline duration and schedule variance. | Blank forecast fallback; explicit duration override validation; date range validation; writer parity. |
| Gantt API/UI | Baseline snapshot overlay; Task Actual → Forecast → Baseline; Module/Activity Actual → Baseline; dependency text by successor. | Quick-edit payload, baseline snapshot mapping, timeline date parser and no-CPM claims. |
| Baseline capture | Snapshot_JSON captures Module, Activity, Task and active dependencies; revisioned, approval-gated. | Immutable snapshot semantics, archived row inclusion, snapshot schema/version, duplicate/revision behavior. |
| Schedule Risk | Activity baseline finish; Task forecast/baseline finish; Milestone forecast/baseline; Deliverable submission dates; Permit expected approval/expiry. | Status/actual suppression, lookahead bounds, date parsing/timezone and invalid-date behavior. |
| Project Overview | Project contract and forecast completion dates; progress-oriented WBS summaries. | Verify no schedule calculations are inferred from progress summary fields. |
| Portfolio | Milestone Forecast_Date used for late-milestone count. | Compare date parsing, status and timezone semantics with Schedule Risk. |
| Hierarchical WBS print/export | Baseline dates and duration for Module/Activity/Task; Task forecast finish and schedule variance. | Export completeness and consistency with Gantt/WBS view. |
| Client Presentation | Not yet fully traced for schedule-date fields. | Continue SI03-A consumer trace. |

## 4. Confirmed source-level mismatches / risks

| ID | Finding | Current disposition |
|---|---|---|
| SI03-G01 | Blank Task forecast dates are defaulted to baseline dates during Task save. | Investigate intended distinction; no code change. |
| SI03-G02 | Gantt quick edit pre-populates a blank Forecast_Finish_Date with baseline finish and submits it. | Potential unintended persistence on unrelated quick edit; no code change. |
| SI03-G03 | Forecast_Start_Date is supported by schema/API but absent from inspected Task editor and Gantt quick-edit controls. | UI/API parity gap to assess. |
| SI03-G04 | Inclusive calendar duration and signed calendar-day variance use different arithmetic conventions. | **Resolved by rule clarification:** duration is the inclusive count of calendar dates in the baseline span; variance is the signed number of calendar dates by which actual/current forecast finish differs from baseline finish. These measures answer different questions and are not expected to use the same arithmetic. Preserve both current calculations and label duration as calendar days. |
| SI03-G05 | Working-day helper has no holiday calendar; no schedule writer currently uses it. | **Resolved by scope clarification:** current schedule calculations are calendar-day based. Do not describe them as working-day or holiday-aware. A project-specific working calendar is a future separately approved capability, not inferred from the helper. |
| SI03-G06 | Schedule Risk and Gantt have distinct date fallback precedence. | **Resolved by consumer-purpose contract:** Gantt is a current timeline view and places bars using Actual → Forecast → Baseline fallback. Schedule Risk is a lookahead exception view: it emits forecast finish when present, otherwise a separately labeled baseline finish; populated actual finish suppresses the event. These are intentionally different, clearly labeled uses rather than a shared persisted forecast. Keep the distinction explicit and do not auto-write baseline dates into forecast fields. |
| SI03-G07 | Gantt dependency labels do not prove dependency-driven date calculation or CPM. | **Resolved by capability boundary:** Schedule_Dependencies supports relationship storage, integrity checks and display, but no dependency-driven date propagation or CPM calculation is established. Task Is_Critical is a manually maintained flag, not a computed critical-path result. Retain the flag for user designation, but do not label the Gantt as a calculated Critical Path or CPM schedule. |
| SI03-G08 | Schedule Risk date parser used JavaScript Date parsing followed by local-date normalization. | **Corrected at source level:** strict YYYY-MM-DD values are parsed as timezone-neutral calendar dates with UTC day arithmetic; Date/timestamp values are normalized through the configured Apps Script timezone. Invalid calendar dates return unavailable rather than rolling into another month. |
| SI03-G09 | Task dependency normalization accepted finite decimal lag values, but dependency projection rejected non-integer lag values. | **Resolved:** writer, projection and import/restore preflight consistently require finite safe whole calendar-day values. Negative values are leads; positive values are lags. No additional business cap is imposed because dependencies are currently stored/validated/displayed but do not calculate or propagate dates; a future CPM/date-calculation capability must define its own calendar-aware range constraints. No arbitrary cap is invented for an informational relationship field. |
| SI03-G10 | Schedule variance returned 0 when either date was missing or invalid. | **Corrected at source level:** missing or invalid baseline/comparison dates now return null (unavailable); valid equal dates return numeric zero. Strict date-only calendar validation and UTC-day arithmetic avoid timezone/DST drift. WBS UI displays an em dash for unavailable variance rather than false 0d. |

## 5. Not yet established

- No project-specific calendar, holiday table, working-time profile or time-of-day scheduling contract has been established.
- No complete Critical Path Method engine or dependency-based automatic date propagation has been established.
- No business-approved definition of negative lag/lead, decimal lag precision or calendar/working-day lag has been established.
- No canonical policy for blank forecast dates or date fallback across all consumers has been approved.
- No live spreadsheet row state, Apps Script runtime behavior or browser display has been tested.

## 6. Next audit actions

1. Complete schedule-bearing API and UI trace, including client presentation generation, project/portfolio summaries and all report exports.
2. Inspect every writer and import/restore path for date normalization, date range checks, explicit duration overrides and lag validation.
3. Inspect Gantt timeline axis/bar calculation, date parser and baseline overlay behavior for date boundary consistency.
4. Compare dependency validation in Task save, import preflight, restore preflight and read-only reconciliation.
5. Build dependency-free source/mock regression cases for the confirmed mismatches only after intended business semantics are recorded.
6. Update WP-SI03_SCHEDULING_GANTT_AUDIT.md and this matrix with final rule decisions, unresolved assumptions and evidence.

No application source code has been changed under WP-SI03 at this checkpoint.
## 7. Additional verified findings

- Gantt timeline tick labels are created from local-midnight Date objects but formatted with toISOString().slice(0, 10). In positive UTC offsets this can show the previous calendar date. Record as SI03-G11 and add a deterministic timezone regression before correction.
- Gantt bar span uses inclusive calendar-day arithmetic, matching the current calendar-duration helper for ordinary date-only values. DST boundary parity is not established.
- Explicit Baseline_Duration values in Module, Activity and Task save paths are converted with Number(...) without a visible finite/nonnegative guard in the inspected code. Module and Activity Actual_Duration use the same pattern. Invalid/reversed fallback date ranges return 0. Record as SI03-G12 validation gap candidate pending full writer trace.
- Task dependency normalization accepts finite decimal and negative lag values; dependency projection rejects non-integer values. Decimal lag can therefore persist and later be diagnosed as invalid. The field contract says whole days, but negative lag range and calendar/working-day meaning remain unapproved.
- Project Overview returns Project Contract_Start_Date, Contract_Completion_Date and Forecast_Completion_Date. Portfolio late-milestone logic compares Forecast_Date text to a script-timezone date string. Hierarchical WBS print/export shows baseline dates/duration and Task Forecast_Finish_Date but omits Task Forecast_Start_Date and actual dates.

## 8. New gap register rows

| ID | Finding | Status |
|---|---|---|
| SI03-G11 | Gantt tick labels may display the previous calendar date in positive UTC offsets because local-midnight dates are formatted as UTC ISO dates. | Confirmed source defect candidate |
| SI03-G12 | Explicit duration overrides lacked finite/nonnegative validation in Module/Activity/Task save paths; reversed date pairs could silently calculate as zero. | **Corrected at source level:** Module, Activity and Task save plus Gantt Quick Edit validate populated date values and start/finish ordering; explicit Module/Activity Baseline_Duration and Actual_Duration and Task Baseline_Duration must be finite and non-negative. Inclusive calendar-day derivation is unchanged. |
| SI03-G13 | Project Overview, Portfolio and WBS print/export exposed different schedule-date subsets and fallback semantics. | **Resolved by consumer-purpose and parity correction:** Project Overview/Client Presentation now include Project actual start/completion; hierarchical WBS export now includes baseline, forecast and actual dates for Tasks and baseline/actual dates for Module/Activity. Portfolio remains milestone-focused and uses milestone Forecast_Date for late-milestone counting. |

These findings are source-observed only. No live spreadsheet values or browser behavior were tested; no code change has been made.
## 9. Executive and presentation consumers

- Project Overview returns Project Contract_Start_Date, Contract_Completion_Date and Forecast_Completion_Date. Its date-sensitive weekly-period logic uses an explicit Asia/Manila timezone.
- Portfolio late-milestone logic compares Milestones.Forecast_Date to a date string formatted using Session.getScriptTimeZone(). Schedule Risk uses local Date construction for today/cutoff and its configured lookahead window.
- Client Presentation fact packet includes project contract start/finish and forecast finish; Module WBS summary includes Baseline_Finish_Date; WBS scope passes raw Module/Activity/Task rows; Permitting maps Submission_Date, Expected_Approval_Date, Actual_Approval_Date and Expiration_Date; milestone/deliverable scopes pass raw records. Presentation.html itself renders generated slide content and does not calculate schedule dates.
- No shared date normalization/precedence helper is used across Project Overview, Portfolio, Schedule Risk, Gantt and Client Presentation. Distinguish raw field pass-through from derived calculations.

| ID | Finding | Status |
|---|---|---|
| SI03-G14 | Project Overview, Portfolio and Schedule Risk previously used different timezone authorities for date-sensitive logic. | **Corrected at source level:** Project Overview and Schedule Risk now use the configured Apps Script timezone; Portfolio already used it. Gantt parses date-only fields as local calendar dates and does not use them as timestamp instants. The configured Apps Script timezone is the backend business-date authority. |
## 10. Import/restore validation parity

- The shared 28-tab preflight validates schedule date fields as strict YYYY-MM-DD calendar dates (or valid Date objects) for Projects, Module, Activity, Task, Project_Baselines, Milestones, Deliverables and Permits.
- Numeric preflight requires finite values for Module/Activity/Task duration fields and Task/Schedule_Dependencies lag values. The inspected generic rules do not reject negative duration values or require integer lag. Percentage fields have separate 0–100 checks.
- WBS schedule date pairs are checked field-by-field but the inspected preflight does not enforce baseline/actual start-before-or-equal-to-finish. Team_Workload assignment date pairs do have an explicit order check.
- Import/restore accepts finite decimal dependency lag, while dependency projection requires an integer. This confirms the same mismatch across Task save, import/restore and read projection.

| ID | Finding | Status |
|---|---|---|
| SI03-G15 | Import/restore validated WBS dates individually and durations for finiteness but not WBS date-pair order or nonnegative duration; decimal dependency lag was accepted by preflight but rejected by projection. | **Corrected at source level:** shared import/restore preflight now rejects invalid date-pair ordering, negative duration values and non-integer/unsafe dependency lag values across Module, Activity, Task and Schedule_Dependencies. |
## 11. Project-level date semantics

- Project creation defaults blank Forecast_Completion_Date to Contract_Completion_Date. Project update accepts Contract_Start_Date, Contract_Completion_Date, Actual_Start_Date, Forecast_Completion_Date and Actual_Completion_Date independently.
- Project Overview returns contract start, contract completion and forecast completion, but omits schema-defined Project Actual_Start_Date and Actual_Completion_Date in its current response projection.
- Client Presentation project fact packet includes contract start/finish and forecast finish, but not Project actual start/completion dates.

| ID | Finding | Status |
|---|---|---|
| SI03-G16 | Project creation defaulted blank Forecast_Completion_Date to Contract_Completion_Date. | **Corrected at source level:** blank Project forecast completion remains blank; contract completion is not silently asserted as the current forecast. Existing Projects are not bulk-rewritten. |
| SI03-G17 | Project Overview and Client Presentation omitted Project Actual_Start_Date and Actual_Completion_Date from their project-level projections. | **Corrected at source/UI level:** Project Overview API and summary, Client Presentation fact packet, and WBS summary now expose Project actual start/completion dates. |

## 12. Approved integrated progress-measurement standard

See `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` for the binding target policy approved 2026-12-19.

Key architectural distinction: **measurement method** (how a leaf earns progress) is separate from **roll-up weight basis** (how that earned progress contributes to its parent). Current `Progress_Method` conflates both. Existing semantics must be preserved through an explicit compatibility adapter; do not reinterpret stored values in place.

| Target measurement | Intended use | Current source/schema position |
|---|---|---|
| Quantity-based | Preferred default for measurable repetitive work | Task has Target_Quantity / Actual_Quantity / Unit_Of_Measure; Activity and Module do not. |
| Weighted milestone/step | Staged work with pre-approved, evidence-backed earning rules | Can potentially use explicit child Tasks as milestones where WBS semantics fit; no separate generic milestone-measurement contract exists. |
| Manual assessed percentage | Non-quantifiable work with criteria, status date, reason, evidence and approval | Stored Actual_Progress and Progress_Updates support parts of this; approval and audit parity must be mapped. |
| LOE | Genuine time-phased support/management work only; separately identified | Current Duration-Based Weighting is a roll-up basis, not an LOE measurement method. No explicit LOE classification established. |

### 12.1 Current legacy Project Progress_Method mapping

| Existing value | Observed current meaning | Target treatment |
|---|---|---|
| Approved Activity Weights | Uses existing WBS_Weight / Activity_Weight as roll-up basis; stored actual percentages supply accomplishment | Preserve as legacy roll-up basis; do not call it a measurement method. |
| Quantity-Based Accomplishment | Derives effective Task actual progress from actual/target quantity when both are positive; quantity is also used as weight basis | Separate leaf measurement from parent roll-up basis; preserve current results until adapter and parity tests are ready. |
| Duration-Based Weighting | Uses Baseline_Duration as roll-up weight basis | Preserve as legacy weight basis; not elapsed-time progress and not LOE classification. |
| Manually Approved WBS Weights | Uses manually assigned sibling allocation percentages; Task stored Actual_Progress remains accomplishment input | Preserve as manual roll-up allocation; add separate evidence-controlled manual measurement where required. |

### 12.2 Hierarchy constraints

- Task-bearing Activity remains Task-derived; Activity with no active Tasks is the execution leaf.
- Current direct Module→Task compatibility remains supported.
- Parent progress must not double-count Activity direct progress and its Tasks.
- Quantity fields are currently Task-only. Any Activity-leaf quantity capability requires an explicit schema/API decision.
- Weighted milestone work should use child Tasks only where those records genuinely represent the staged execution scope. Do not overload the Project Milestones register.
- LOE must be separated from discrete physical accomplishment in reporting; a time-based weighting basis is not sufficient to identify LOE.

### 12.3 Next audit/implementation gate

Complete source and consumer mapping for Project create/update, Task/Activity save, quantity projection, manual weight validation, Progress_Updates submission/review/application, parent roll-up, WBS/Gantt/Overview/Portfolio/report/export/Client Presentation, import/restore preflight and financial/EVM fields. Then document minimum schema/API requirements and regression tests. No source behavior change is authorized merely by a source observation; the target standard is approved, but implementation must preserve compatibility and follow the documented gate.


## 13. Progress measurement, weighting and EVM consumer findings

The approved target standard and detailed current/target compatibility table are in `WP-SI03_INTEGRATED_PROGRESS_MEASUREMENT_STANDARD.md` and `WP-SI03_PROGRESS_COMPATIBILITY_SOURCE_MATRIX.md`.

The source audit confirms:
- `Progress_Method` is project-global and combines how Task progress is measured with how children are weighted.
- Quantity mode can fall back to stored Task percentage when target/actual quantity is missing or zero, and quantity also acts as a Task weighting basis. Module/Activity have no quantity/UOM fields.
- Progress_Updates accepts both quantity and percentage, currently coerces invalid/missing values to zero, clamps percentages, and applies a cumulative snapshot only after approval. Task quantity is updated only for positive quantity; Activity-leaf quantity is retained as evidence only.
- Project_Baselines captures WBS rows and dependencies but not a distinct time-phased financial baseline or explicit versioned measurement/weight policy.
- Financial_Monitoring has aggregate budget/actual/commitment/forecast fields but no schema-level date/status period or WBS linkage for PV/EV/AC; no complete EVM calculation is established.
- Planned_Progress is stored on WBS records; a time-phased status-date planned progress curve was not found in the current roll-up engine.
- No explicit LOE classification or weighted-milestone earning/evidence contract is established.

See SI03-G18 through SI03-G27 in the audit register. These are source-observed gaps; no application source/schema behavior has changed.


## 14. Gantt local-date tick correction

SI03-G11 is corrected at source level: Gantt tick labels now use local calendar components through `formatGanttDateLabel_`, avoiding the previous local-midnight-to-UTC date shift. Deterministic test simulates a positive UTC offset boundary. WBS Leaf Regression run 50508489948 passed **96/96**; WBS Consumer Parity run 50508490004 and WP-SI01 Consolidated run 50508489978 succeeded. Browser/runtime acceptance remains Not Tested.

## 15. Progress measurement implementation is source-complete; schedule rule gate remains open — 2026-12-20

The approved seven-field progress-measurement increment has been implemented and source-tested. The latest source now supplies effective WBS progress/weights consistently to Project Overview narratives, Project Register, Portfolio, Executive Dashboard, WBS, Gantt, Progress Log target reads, Project Progress report, Client Presentation scopes and hierarchical WBS print/export. The remaining consumer corrections are SI03-G41–G43 in the scheduling audit.

This does not close the schedule rule review. Do not silently alter the business meaning of:
- blank Task forecast start/finish values and forecast-to-baseline fallback;
- whether Forecast_Start_Date must be exposed in UI and reports;
- baseline/actual/forecast date precedence by record type;
- calendar-day versus working-day duration and project holiday calendars;
- invalid/missing schedule variance representation;
- explicit duration override validation and date-pair ordering;
- dependency lag whole-day precision, permitted lead/lag range and calendar interpretation;
- business timezone authority across Project Overview, Portfolio, Schedule Risk and Gantt;
- Project Actual_Start_Date and Actual_Completion_Date reporting.

SI03-G11 Gantt tick date-label formatting was corrected earlier and tested. G01–G10 and G12–G17 remain subject to the decisions and verification recorded in the audit and this matrix. WP-SI03 remains In Progress; WP-SI04 remains blocked.


## 16. Schedule forecast semantics — G01–G03 source correction (2026-12-20)

**Decision applied:** baseline dates remain the approved reference schedule; forecast dates represent the current estimate and are independently optional. A blank forecast is not replaced by a baseline date during save or by the Gantt quick-edit UI. This avoids silently converting the approved baseline into an asserted current forecast.

- Task create/update now writes Forecast_Start_Date and Forecast_Finish_Date from their own submitted values; blank values remain blank.
- Task Add/Edit now exposes Forecast Start and submits it through the existing API field.
- Gantt quick edit now shows the stored Forecast Start and Forecast Finish independently; blank Forecast Finish is no longer prefilled from Baseline Finish.
- Gantt quick edit submits both forecast date fields through the existing API. No schema/header/API signature change was required.
- Existing Gantt timeline display fallback (Actual → Forecast → Baseline) remains a presentation fallback only; it does not write a fallback value into the Task record.
- Regression coverage added to `tests/wbs_consumer_parity.test.js` for server persistence, Task editor payload, and Gantt quick-edit load/save parity.
- Source commits: `c8bbde48868b67e7ae2844277704b2a5aadfc59d`; UI commit `0e5fa85f1c1b3e96907e206ea5f0f89d5b8d4a7b`; regression commit `faa8c4c078de6cd77c5f6c41a9096d9352ee1890`.
- No live Sheet rows were read or changed; existing records are not bulk-rewritten. Historical forecast values that were previously defaulted remain as stored because their original intent cannot be reconstructed safely.
- G01–G03 are **Corrected — source-level, pending CI verification**. G04–G10 and G12–G17 remain open; WP-SI03 remains In Progress.


## 17. Duration and calendar contract clarification — G04–G05 (2026-12-20)

- **G04 disposition:** retain inclusive calendar-day duration (finish minus start plus one) and signed calendar-day schedule variance (comparison finish minus baseline finish). The arithmetic differs intentionally: one counts dates occupied by a schedule span; the other measures displacement between finish dates. No calculation change is required. User-facing labels and documentation must say calendar days.
- **G05 disposition:** the current schedule writers call the calendar-day duration path. The optional weekday helper is not a project calendar and has no holiday exceptions or project-specific workweek. Do not claim working-day or holiday-aware scheduling. A real calendar model requires a separately approved project calendar contract and data source.
- These are rule/documentation dispositions only. No source behavior, schema, stored date, or duration value was changed.
- G04–G05 are **Resolved by clarification of existing behavior**. G06–G10 and G12–G17 remain open; WP-SI03 remains In Progress.


## 18. Gantt versus Schedule Risk date precedence — G06 (2026-12-20)

Source trace confirms the consumers serve different purposes:

- **Gantt:** displays the current schedule bar. For Task start and finish, the renderer uses Actual → Forecast → Baseline fallback. For Module and Activity, which have no forecast fields in the current schema, it uses Actual → Baseline. This is a visual placement rule, not a write or forecast derivation.
- **Schedule Risk:** creates lookahead events for Task Forecast Finish when present; otherwise it emits a separately typed Baseline Finish event. A populated Actual_Finish_Date suppresses the Task event. Milestones follow the analogous Forecast_Date → Baseline_Date pattern and suppress on Actual_Date.
- **Rule:** do not force both consumers into one fallback function. Preserve the purpose-specific distinction, retain explicit event labels (Forecast Finish versus Baseline Finish), and never persist a baseline fallback as a forecast.
- This is a source-observed consumer contract clarification only. No application source, schema, date values or risk thresholds were changed.
- G06 is **Resolved by clarification of consumer purpose**. G07–G10 and G12–G17 remain open; WP-SI03 remains In Progress.


## 19. Dependency and critical-path capability boundary — G07 (2026-12-20)

- Schedule_Dependencies is the authoritative relationship store. Current source validates predecessor references, supported relationship types, cycles and relation integrity, and exposes dependency labels/diagnostics.
- No CPM forward/backward pass, total-float calculation, critical-path recomputation, dependency-based date propagation or automatic successor rescheduling is established in the current source.
- Task `Is_Critical` is an editable boolean-like designation rendered by Gantt as a CP badge. It is not derived from a dependency network.
- **Rule:** describe current capability as dependency-linked Gantt monitoring with manually designated critical Tasks. Do not claim CPM, calculated critical path, float, or automatic dependency scheduling.
- No source behavior or schema changed. G07 is **Resolved by capability-boundary clarification**; G08–G10 and G12–G17 remain open; WP-SI03 remains In Progress.


## 20. Date-only parsing and business timezone — G08/G14 (2026-12-20)

- Schedule Risk date-only strings in strict `YYYY-MM-DD` format now parse to UTC-midnight calendar-day values, validated by round-trip year/month/day checks. This avoids local timezone shifts and rejects impossible dates such as 2026-02-29.
- Sheet Date objects and timestamp-like values are normalized to `yyyy-MM-dd` using `Session.getScriptTimeZone()` before calendar-day arithmetic.
- Schedule Risk's today/cutoff window now derives today's calendar date from the configured Apps Script timezone and uses UTC-day arithmetic for the lookahead window.
- Project Overview's reporting-week current date now uses the configured Apps Script timezone rather than a hard-coded Asia/Manila timezone. Portfolio already used the configured script timezone.
- Gantt date-only fields are parsed as local calendar dates for visual axis placement; Gantt tick labels use local date components (G11 correction). No browser-local timestamp is persisted.
- Regression: WBS Consumer Parity run **50562408749** passed **111/111**; WP-SI01 Consolidated run **50562408829** passed **241/241**; tested checkout `01425690b7487e9f37d352ab9cde824d6b45b8f1`.
- Verification is Node source/mock only; Apps Script runtime timezone and browser rendering remain Not Tested.
- G08/G14 are **Corrected at source level and CI-verified**. G09–G10 and G12–G13, G15–G17 remain open; WP-SI03 remains In Progress.


## 21. Dependency lag precision contract — G09/G15 (2026-12-20)

- Dependency lag/lead is now a signed whole calendar-day value. Zero means no lag/lead; positive values represent lag; negative values represent lead. This matches the current read projection's whole-day interpretation and removes the prior write/read mismatch.
- Task dependency normalization requires `Number.isSafeInteger`; dependency projection applies the same check. Import/restore preflight rejects decimal and unsafe-integer values in both Task compatibility fields and Schedule_Dependencies.
- No arbitrary business maximum/minimum was introduced. The valid business range remains unapproved and is an explicit open policy item; technical safe-integer validation prevents numeric precision overflow but is not a practical schedule-range policy.
- Historical rows are not rewritten. Existing invalid active dependency rows remain visible through the dependency integrity diagnostic and require controlled user reconciliation; no automatic repair was introduced.
- Regression: WBS Consumer Parity run **50562582461** passed **112/112**; WP-SI01 Consolidated run **50562582492** passed **242/242**; exact tested checkout `377f5fe497ef085ebf3bd265f35776f18f1fa936`.
- G09 precision and G15 import/restore lag parity are corrected at source level. G09 range policy, G10 and G12–G13, G15 date/duration validation and G16–G17 remain open; WP-SI03 remains In Progress.


## 22. Schedule variance availability semantics — G10 (2026-12-20)

- `calculateScheduleVarianceDays_` now returns `null` when either baseline finish or comparison finish is missing, malformed, or not a real calendar date.
- A valid matching pair returns numeric zero; later/earlier actual-or-forecast finish returns positive/negative signed calendar-day displacement.
- Date-only strings are validated as calendar dates and compared using UTC day numbers, avoiding timezone and daylight-saving hour-length effects. Date objects are normalized through the configured Apps Script timezone.
- WBS schedule variance cells now display an em dash when the value is unavailable; a true zero remains `0d`. CSV/export values remain nullable rather than fabricating zero.
- Regression CI at exact checkout `9970f06d23fdbc5cff195d1eb662b78e1e80eac9`: WBS Consumer Parity **114/114** (run 50562763927); WP-SI01 Consolidated **244/244** (run 50562763930).
- No schema/header change or live record rewrite. Historical stored zero values cannot be retroactively distinguished from previously missing/invalid date pairs and are not rewritten.
- G10 is corrected at source level and CI-verified. G09 precision is corrected but its business range remains open. G12–G13, G15 date/duration validation and G16–G17 remain open; WP-SI03 remains In Progress.


## 23. WBS date-pair and duration validation parity — G12/G15 (2026-12-20)

- Module and Activity save paths validate Baseline and Actual date pairs. Task save validates Baseline, Forecast and Actual date pairs. Gantt Quick Edit applies the same date-value and pair-order validation before writing.
- Any populated schedule date must be a real `YYYY-MM-DD` calendar date (or a valid Sheet Date object normalized in the configured script timezone). When both endpoints exist, Finish must be on or after Start.
- Explicit Module/Activity Baseline_Duration and Actual_Duration, and Task Baseline_Duration, must be finite and non-negative. Decimal calendar-day duration values remain allowed; no arbitrary upper bound was introduced. Zero-duration records remain valid.
- Derived inclusive calendar-day duration semantics remain unchanged. Missing endpoints continue to produce the existing derived duration fallback; invalid/reversed endpoints are now rejected rather than silently becoming zero.
- Import/restore preflight now applies date-pair ordering and negative-duration checks for Module, Activity and Task, alongside whole-day dependency lag validation.
- Regression CI at checkout `c3548fca5a3fb8a0e795b1ec55461c715c75b55b`: WBS Leaf **98/98** (50563026881), WBS Consumer Parity **116/116** (50563026873), WP-SI01 Consolidated **246/246** (50563026879).
- These are source/mock tests only. No live import/restore, spreadsheet mutation, Apps Script runtime or browser acceptance was performed.
- G12 and G15 date/duration/lag validation parity are corrected at source level and CI-verified. G09 business lag range, G13, G16–G17 remain open; WP-SI03 remains In Progress.


## 24. Project forecast and actual-date reporting — G13/G16/G17 (2026-12-20)

- **G13:** hierarchical WBS print/export now includes baseline, forecast and actual start/finish dates for Tasks and baseline/actual dates for Module/Activity. Project Overview and Client Presentation expose Project actual dates. Portfolio late-milestone KPI remains milestone-focused and uses Milestones.Forecast_Date; this is a purpose-specific portfolio metric, not a complete WBS schedule report.
- **G16:** Project creation no longer copies Contract_Completion_Date into a blank Forecast_Completion_Date. Contractual completion and current forecast remain distinct; blank forecast means no current estimate has been recorded. Existing records are not bulk-rewritten.
- **G17:** Project Overview API and visible summary, Client Presentation fact packet, and Project WBS summary now include Actual_Start_Date and Actual_Completion_Date.
- Regression CI at checkout `51a15f72ba480400e06bed2eec00aadf76a26a0e`: WBS Consumer Parity **118/118** (50563268879); WP-SI01 Consolidated **248/248** (50563268887).
- No schema/header/API signature change, live row rewrite, runtime/browser/identity acceptance or deployment.
- G13, G16 and G17 are corrected at source/UI level and CI-verified. G09 business lag range remains open; WP-SI03 still requires the final schedule-policy reconciliation and exit audit.


## 25. Dependency lag/lead range disposition — G09 (2026-12-20)

- **Final rule:** lag/lead is a signed, finite safe whole number of calendar days. Negative values represent lead; positive values represent lag; zero represents no offset.
- **No additional business maximum/minimum is imposed in the current release.** Schedule_Dependencies is currently used for relationship storage, validation, integrity diagnostics and display; it does not calculate dates, propagate successor dates, or run CPM. A business cap would be arbitrary without an active schedule-calculation horizon or project calendar.
- Technical range is limited to JavaScript safe integers. A future CPM or automatic scheduling capability must separately define calendar/working-day units, maximum lead/lag and date-boundary behavior before it is enabled.
- This closes the remaining G09 policy question without inventing a business limit. No source change was required beyond the already tested safe-integer validation.
- G01–G17 are now corrected/resolved at source or explicit rule/capability-contract level. WP-SI03 still requires baseline/policy failure reconciliation and formal exit-gate evidence.
