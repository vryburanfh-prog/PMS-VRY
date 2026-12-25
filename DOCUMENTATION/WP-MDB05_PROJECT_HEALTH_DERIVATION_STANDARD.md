# WP-MDB05 — Project Health Derivation Standard (Proposed)

**Status:** Proposed for owner review — not yet accepted or implemented  
**Rule-set ID:** `PPC_HEALTH_V1`  
**Output field:** CENTRAL `Projects.Project_Health`  
**Allowed values:** `On Track`, `At Risk`, `Critical`  
**Evidence basis:** Current V8 source field inventory, accepted MDB02 derived-read-model contract, PMI project health-check guidance, PMI Earned Value Management metrics, and Government Functional Standard GovS 002: Project Delivery.

## 1. Purpose and governing principles

Project_Health must communicate delivery confidence, not simply percentage complete or business lifecycle status. It is a derived read-model calculated from validated, current evidence in the owning PROJECT database, using central-approved project metadata such as the approved budget and contractual baseline dates as reference inputs.

The model follows these principles:

1. **Multi-dimensional:** examine schedule, cost, scope/deliverables/quality, risks/issues, and resources/prerequisites. Project health-check guidance considers plan/integration, scope, time, cost, risk and quality rather than progress percentage alone.
2. **Baseline-relative:** compare actual/forecast performance with the approved baseline and the project's authorized tolerance, not with generic targets detached from the project.
3. **Non-compensatory:** a serious critical-path, cost, compliance or delivery failure cannot be hidden by strong performance in another dimension. Do not average dimensions into a single score.
4. **Evidence-led:** a missing register, missing baseline, stale data or failed source read is not evidence of good health.
5. **Explainable:** every RAG result must be traceable to the triggering dimension(s), supporting records, baseline, as-of time and rule-set version.
6. **Proportionate:** only assess a dimension where it applies to the approved project scope. An empty table alone does not prove that a risk, permit, procurement item, deliverable or issue is not applicable.
7. **Separate from lifecycle:** Project_Status (Planning, Active, On Hold, Completed, Delayed, Archived) remains the business lifecycle state. Project_Health is the delivery-confidence assessment.

No health model can guarantee a perfectly accurate forecast. The objective is a consistent, reproducible and transparent classification whose limitations are visible.

## 2. Industry-practice basis

- The UK Government's GovS 002 Project Delivery standard (version 2.1, published 17 September 2025) covers governance, project management, planning/control and solution delivery practices. It is a useful reference for integrated project controls; it does not prescribe a universal RAG percentage for every project.
- PMI project health-check guidance asks whether the project plan/change process, scope, schedule/milestones, cost/budget/forecasts, risks/responses and quality measures are in place.
- PMI's EVM guidance describes Planned Value, Earned Value and Actual Cost, and identifies Cost Variance, Schedule Variance, CPI and SPI as health indicators. The current PMS V8 schema does not contain a complete PV/EV/AC time-phased data set, so these indices must not be fabricated from progress percentages.

References:
- GOV.UK, Government Functional Standard GovS 002: Project Delivery (version 2.1): https://www.gov.uk/government/publications/project-delivery-functional-standard
- PMI, Introduction to a Healthcheck Process: https://www.pmi.org/learning/library/2019/04/07/15/34/introduction-healthcheck-process-7471
- PMI, Understanding Project Health Metrics: https://www.pmi.org/learning/library/understanding-project-health-metrics-7540
- HM Treasury, Guidance on developing business cases for projects and programmes (updated 30 June 2026): https://www.gov.uk/government/publications/guidance-on-developing-business-cases/guidance-on-developing-business-cases-for-projects-and-programmes

## 3. Evidence inputs available in the current PMS schema

| Health dimension | Existing project/central inputs | Assessment focus |
|---|---|---|
| Schedule and milestones | CENTRAL Projects contractual dates; PROJECT Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Milestones | Baseline vs forecast finish, critical Tasks, overdue work, milestone movement, dependency/critical-path exposure |
| Cost and commercial | CENTRAL Projects.Approved_Budget/Currency; PROJECT Financial_Monitoring and Procurement_Logistics | Approved budget vs validated forecast cost, actual/committed exposure, cost variance, procurement cost/delivery exposure |
| Scope, deliverables and acceptance | PROJECT Project_Baselines, Deliverables, Approvals, Milestones | Baseline scope, approved changes, key deliverable status, client acceptance, overdue/rejected approvals |
| Risks and issues | PROJECT Risks and Issues; relevant Escalations | Open risk exposure, impact/probability/rating, mitigation ownership, issue priority/impact/due dates, unresolved escalation |
| Resources and prerequisites | PROJECT Team_Workload, Module/Activity/Task responsible persons, Permits, Procurement_Logistics, Approvals | Critical-resource availability, unassigned critical work, workload conflicts, permits/approvals and supplies needed for upcoming work |

The Project Health calculation must use the project's canonical Project_ID. Every project-owned input must be read through its verified database context and validated same-project reference chain. Central Project_ID, Project_Database_ID and source watermark remain the authority for the summary binding.

## 4. Dimension assessment rules

Each applicable dimension receives an internal result: GREEN, AMBER, RED or NOT_ASSESSED, with one or more evidence reasons.

### 4.1 Schedule and milestones

- **GREEN:** current approved baseline exists; forecast completion remains within the approved schedule tolerance; no critical Task or key milestone is forecast to miss its required date.
- **AMBER:** forecast slippage exceeds the warning threshold but remains within the approved tolerance/recovery allowance; corrective action has an accountable owner and credible date.
- **RED:** an approved contractual/key milestone or critical-path commitment is breached beyond tolerance; a critical Task is materially late with no credible recovery; or the forecast completion date violates the approved contractual completion limit.
- Inputs: Task.Baseline_Finish_Date, Forecast_Finish_Date, Schedule_Variance_Days, Is_Critical, Status; Module/Activity baseline and forecast dates; Milestones.Baseline_Date, Forecast_Date and Actual_Date; approved Project_Baselines snapshot where valid.

Do not infer critical-path status solely from a Task label. Use the accepted dependency/critical-path calculation and verified Task.Is_Critical semantics.

### 4.2 Cost and commercial

- **GREEN:** validated Estimate at Completion (EAC) remains within approved budget/tolerance and cost data is current and reconciled.
- **AMBER:** forecast cost exceeds the warning threshold but remains within the approved overrun tolerance or funded contingency, with a credible corrective action.
- **RED:** forecast EAC exceeds approved budget plus authorized tolerance/contingency, or the approved funding ceiling cannot support completion.
- Inputs: CENTRAL Projects.Approved_Budget and Currency; PROJECT Financial_Monitoring.Budget_Amount, Committed_Amount, Actual_Spend, Forecast_Cost, Remaining_Budget, Cost_Variance; relevant Procurement_Logistics costs.

Calculate EAC only from a documented, internally consistent source method. Do not add commitments twice if Forecast_Cost already includes them. Reject mixed-currency or incomplete calculations. If a valid EAC cannot be established, mark this dimension NOT_ASSESSED and prevent an unsupported On Track result.

CPI/CV/EVM indicators may be added only if valid, time-phased PV, EV and AC inputs are available and approved. Current V8 fields do not justify inventing PV or EV from overall progress.

### 4.3 Scope, deliverables and acceptance

- **GREEN:** approved scope/baseline remains controlled; key deliverables are forecast to meet submission and acceptance dates; approvals are progressing within required dates; applicable acceptance/quality criteria and their evidence are current.
- **AMBER:** a material change or deliverable is at risk, or approval is forecast late, but impact is assessed, change authority is known and recovery/acceptance action is credible.
- **RED:** unauthorized scope change threatens an agreed outcome; a critical/key deliverable is rejected or missed without a viable recovery; or a mandatory approval/acceptance condition prevents completion.
- Inputs: approved Project_Baselines, Deliverables (submission dates, Approval_Status, General_Status, Priority), Approvals (Required_Approval_Date, Approval_Status), Milestones.

Do not treat a blank or empty Deliverables/Approvals table as proof that there is no scope or acceptance exposure. Establish applicability and coverage first.

### 4.4 Risks and issues

- **GREEN:** material risks are identified, owned and within agreed appetite; no unresolved critical issue threatens a key outcome.
- **AMBER:** a high exposure exists but has an owner, funded/credible mitigation, due date and viable contingency; or an issue is forecast to miss its due date without yet threatening a key outcome.
- **RED:** a critical risk has materialized or is beyond appetite with no viable response; a critical/high-impact issue blocks a critical deliverable or milestone; or a required escalation has no timely decision.
- Inputs: Risks.Probability, Impact_Level, Risk_Rating, Mitigation_Plan, Contingency_Plan, Risk_Owner, Target_Resolution_Date, Current_Status; Issues.Impact, Priority, Responsible_Person, Corrective_Action, Due_Date, Resolution_Date, Issue_Status; relevant Escalations.

Risk ratings must use the approved source rating semantics; do not invent a new risk matrix as part of this migration package.

### 4.5 Resources and prerequisites

- **GREEN:** critical work has accountable owners and required resources, permits, approvals and procurement items are available by need dates.
- **AMBER:** a forecast resource or prerequisite gap exists but a credible alternative/resolution is owned and scheduled before it blocks critical work.
- **RED:** an unavailable critical resource, mandatory permit/approval, or critical procurement item blocks or will block critical-path work and has no viable recovery.
- Inputs: Team_Workload.Assignment_Status, Assignment_Start_Date, Assignment_End_Date, Workload_Allocation_Pct; responsible-person fields on WBS; Permits.Expected_Approval_Date, Actual_Approval_Date, Expiration_Date, Permit_Status and Pending_Requirements; Procurement_Logistics.Expected_Delivery_Date, Actual_Delivery_Date and Delivery_Status; required Approvals.

An empty table is not automatically GREEN. If a prerequisite category is genuinely not applicable, that applicability must be evidenced by the approved scope/project plan; otherwise the dimension remains NOT_ASSESSED.

## 5. Proposed initial tolerance bands

Use project-specific approved tolerances whenever they are recorded and authorized. Where no project-specific tolerance exists, the following are proposed PMO starting defaults for owner review only:

| Measure | GREEN / On Track | AMBER / At Risk | RED / Critical |
|---|---|---|---|
| Forecast schedule slippage | Up to 5% of approved baseline duration | More than 5% up to 10% | More than 10%, or a hard contractual/critical milestone override |
| Forecast cost overrun | Up to 5% above approved budget | More than 5% up to 10% | More than 10%, or approved budget/funding ceiling cannot support completion |

These percentages are not mandated by GovS 002, PMI or HM Treasury as universal thresholds. They are proposed initial PMO policy values that the owner/PMO must explicitly approve or replace. A stricter approved contract, baseline, funding limit, safety/compliance requirement or project-specific tolerance overrides them. A hard-stop condition can make a dimension RED regardless of the percentage.

Before implementation, the owner/PMO must accept these default bands or replace them with the organization's approved tolerances. Do not silently tune thresholds per project.

## 6. Overall RAG algorithm — severity precedence

The overall status is determined by the most severe applicable dimension, not by averaging or allowing a high score elsewhere to compensate for a critical failure.

1. **Critical:** if any applicable dimension is RED, or a defined hard-stop condition is triggered, overall Project_Health = `Critical`.
2. **At Risk:** if no dimension is RED and at least one applicable dimension is AMBER, overall Project_Health = `At Risk`.
3. **On Track:** only if every mandatory/applicable dimension is GREEN, the approved baseline and required data are current/valid, all required dimensions have been assessed, and no hard-stop condition exists; overall Project_Health = `On Track`.
4. **Insufficient evidence:** if a mandatory dimension, approved baseline, required source or current watermark is missing/invalid, do not default to On Track. Do not publish a new Project_Health value. Use the accepted CENTRAL `Summary_Completeness_Status` values to disclose state: `UNAVAILABLE`, `PARTIAL`, `STALE` or `INCOMPATIBLE_SCHEMA`. If a prior verified value exists, retain it only with its original as-of/watermark and mark it STALE/PARTIAL as applicable.

The existing allowed values remain `On Track`, `At Risk` and `Critical`; this proposal does not add a new Project_Health enum or a numerical health-score field.

## 7. Baseline, freshness and completeness gates

- Use the latest approved and internally consistent Project_Baselines snapshot. The supplied sample has two Project_Baselines rows with blank Snapshot_JSON values; those blank snapshots cannot be treated as verified baseline snapshots.
- If a documented approved baseline source exists outside Snapshot_JSON (for example, approved WBS baseline dates and central approved budget), it must be explicitly identified and reconciled before use. Do not silently assume all existing date fields are approved baselines.
- All data reads must be bound to the verified Project_Database_ID and same Project_ID. Record source as-of time, watermark and calculation version on the central Projects row.
- Only current, validated data can produce CURRENT completeness. If required tables cannot be read, the schema hash differs, data is inconsistent, or the source changes during extraction, do not publish current health.
- A missing, stale or empty register is not equivalent to a clean result. Use PARTIAL/UNAVAILABLE rather than a false green.
- Health is recomputed after verified read-back. Do not run the source's persisted recalculateProjectProgressEngine_ as a migration shortcut; it writes roll-ups to the source project workbook.

## 8. Output, auditability and implementation boundary

- Store the derived value in the central `Projects.Project_Health` read-model only after independently verified PROJECT reads.
- Populate/refresh the five existing summary provenance fields together: Summary_Source_Database_ID, Summary_As_Of, Summary_Source_Watermark, Summary_Completeness_Status and Summary_Calculation_Version.
- Include the rule-set ID `PPC_HEALTH_V1` in Summary_Calculation_Version (combined with the progress calculation version as required by the accepted contract).
- Expose the triggering dimension statuses and concise evidence reasons in the project/portfolio read response; do not log secrets or replicate project business records centrally.
- Keep legacy V8 Project_Health values in the immutable source-retention archive only. Do not convert them into calculated results.
- Do not add a new database table or new project-health columns in this work package. Reuse the existing fields and records; any genuinely required schema addition must be separately justified and approved.
- This document is a proposal, not implementation approval. Before MDB07 implementation, obtain owner acceptance of the RAG rule, tolerance bands, mandatory dimension coverage and baseline source precedence. MDB08 must test boundary values, missing/stale sources, critical overrides, and false-green prevention.

## 9. Source and standards references

- Current source fields: `SOURCE_CODE/DatabaseSchema.gs` V8 Projects, WBS, Financial_Monitoring, Risks, Issues, Deliverables, Permits, Approvals, Team_Workload and Procurement_Logistics contracts.
- UK Government Functional Standard GovS 002: Project Delivery, version 2.1 published 17 September 2025: https://www.gov.uk/government/publications/project-delivery-functional-standard
- PMI, Introduction to a Healthcheck Process: https://www.pmi.org/learning/library/2019/04/07/15/34/introduction-healthcheck-process-7471
- PMI, Understanding Project Health Metrics: https://www.pmi.org/learning/library/understanding-project-health-metrics-7540
- HM Treasury, Guidance on developing business cases for projects and programmes, updated 30 June 2026: https://www.gov.uk/government/publications/guidance-on-developing-business-cases/guidance-on-developing-business-cases-for-projects-and-programmes


## 10. Owner decision required before implementation

The owner has authorized this algorithm proposal but has not yet approved its exact policy parameters. Before MDB07 implementation, request explicit acceptance or amendment of:
- the five dimensions and their source/applicability rules;
- the non-compensatory worst-dimension precedence (any RED → Critical; else any AMBER → At Risk; On Track only when all mandatory dimensions are current and GREEN);
- the proposed 5%/10% schedule and cost default bands;
- treatment of projects without approved baseline snapshots and the precedence of signed contract milestones versus WBS forecasts;
- the minimum freshness window and the required table coverage needed for a CURRENT health result.

A health result must be generated only as part of the same verified source read and watermark as the central summary. It is not a standalone cached calculation with a separate, untraceable as-of date. If completeness is not CURRENT, do not label the health current. Keep previous verified output only with the original timestamp/watermark and the appropriate STALE/PARTIAL state. No target health is synthesized from the legacy V8 field value.


## 11. Explicit schema coverage limitations

PPC_HEALTH_V1 must expose the limits of the available PMS data rather than impute missing evidence:
- The supplied sample's two Project_Baselines rows have blank Snapshot_JSON. Their presence is not proof of an approved baseline snapshot.
- Current WBS date fields may be populated but do not, by themselves, prove sponsor/authority approval of the baseline.
- The current schema does not provide a dedicated quality inspection/non-conformance/rework register.
- Team_Workload captures assignments and allocation percentages but not a complete resource calendar, availability, skills or absence model.
- The current schema does not provide an explicit time-phased Planned Value / Earned Value / Actual Cost dataset suitable for full EVM; do not calculate CPI/SPI from overall percent progress or a single cumulative cost total.
- Empty Risks, Issues, Permits, Procurement or Deliverables tables do not prove absence of exposure unless applicability and coverage are independently evidenced.

Where a mandatory project health dimension cannot be reliably assessed, the health output must not be On Track. Set summary completeness to PARTIAL/UNAVAILABLE (or STALE for a previously verified projection) and return the missing evidence reasons.

## 12. Owner policy approval — PPC_HEALTH_V1 accepted — 2026-12-25

**Status: OWNER-APPROVED POLICY / DESIGN CONTRACT.** On 2026-12-25, the owner explicitly approved PPC_HEALTH_V1 with the proposed 5%/10% initial schedule and cost tolerance bands as the starting PMO policy. This section supersedes the pending-approval wording in Sections 5 and 10.

The approval covers the complete policy documented here:
- five assessment dimensions: schedule/milestones; cost/commercial; scope/deliverables/quality; risks/issues; resources/prerequisites;
- non-compensatory severity precedence: any RED or hard stop = Critical; otherwise any AMBER = At Risk; On Track only when all mandatory/applicable dimensions are GREEN and all evidence gates pass;
- 5%/10% schedule-slippage and cost-overrun thresholds as approved starting PMO defaults;
- precedence for stricter approved project, contract, funding, milestone, safety or compliance tolerances;
- approved-baseline, applicability, same-project/source identity, current-watermark and completeness/freshness controls;
- fail-closed behavior for missing, stale, inconsistent, unavailable or incompatible mandatory evidence; and
- explicit disclosure of data coverage limitations rather than invented quality, resource-capacity or EVM measures.

The approved default bands are not universal industry mandates. Use the approved project-specific tolerance when it is stricter or otherwise formally governs the work. Do not silently adjust the default percentages or create project-specific overrides without an approved source.

**Freshness interpretation:** CURRENT means all mandatory inputs were read and validated from the same verified project database and consistent source watermark/as-of context used for the central summary. A missing/stale/changed source, schema mismatch or inconsistent read prevents a CURRENT / On Track result. This approval does not invent an arbitrary fixed number of hours as a universal freshness window; any operational age threshold must be documented consistently with the approved monitoring cadence and source evidence before implementation.

**Design/implementation boundary:** the owner-policy gate is closed. PPC_HEALTH_V1 is now the approved design contract for a later authorized implementation and regression package. No source or schema implementation, tests, live database access, migration, deployment, merge or cutover is authorized by this policy approval alone. MDB08/runtime verification must test each threshold boundary, hard-stop overrides, missing/stale inputs, baseline failure, incomplete coverage and false-green prevention.

Legacy V8 Project_Health values remain retained in source evidence and must not be copied as calculated target values. The target read-model must carry its existing provenance/completeness fields and expose the assessed dimensions and evidence reasons.

