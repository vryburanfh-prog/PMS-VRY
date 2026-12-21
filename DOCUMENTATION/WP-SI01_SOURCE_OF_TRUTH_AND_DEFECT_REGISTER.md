# WP-SI01 Source-of-Truth, Reader/Writer and Defect Register

**Review date:** 2026-12-19  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Working audit artifact — WP-SI01 In Progress  
**Evidence level:** Static source and sample-workbook comparison only; no live Sheets or Apps Script runtime inspection.

## 1. Source-of-truth matrix

| Data domain | Authoritative persisted source | Write / state transition | Derived or downstream consumers | Classification |
|---|---|---|---|---|
| Project identity, metadata, lifecycle | `Projects` | Project create/update; archive/restore API | Project Register, Portfolio, Overview, executive/digest | Persisted master data |
| WBS hierarchy | `Module` → `Activity` → `Task` | WBS APIs; Task save/reparent/archive | WBS screen, Gantt, Overview, reports, progress engine | Persisted structure |
| Schedule dates/status/progress inputs | WBS records | WBS forms, Gantt quick edit, leaf Activity edit, controlled Progress Log application | Gantt, WBS UI, progress engine | Persisted execution inputs |
| Dependency graph | `Schedule_Dependencies` | Task save synchronizes active predecessor relation; removed links set inactive | Gantt dependency rendering, dependency table, print/export | Authoritative relation table; Task row also duplicates predecessor fields |
| Progress evidence | `Progress_Updates` | Progress Log submit/update | Progress Log list, history, exports, review | Historical evidence, not current execution result |
| Review decision | `Progress_Updates.Approval_Status` / `Approved_By` | `apiReviewProgressLog()` with Progress.approve | Review UI and controlled apply gate | Decision state |
| Applied progress marker | `Audit_Logs` action `APPLY_PROGRESS_LOG` | Written after target update and roll-up | Duplicate/stale cumulative snapshot guard | Idempotency/order evidence |
| WBS/Project planned and actual progress | WBS parent progress fields and `Projects.Overall_Planned_Progress` / `Overall_Actual_Progress` | `recalculateProjectProgressEngine_()` after WBS changes and approved log application | Project Overview, Portfolio, Gantt, Executive Dashboard, Project Progress report | Derived output; Project Register currently also permits direct writes (SI-D02) |
| Schedule baseline | `Project_Baselines.Snapshot_JSON` | Revisioned snapshot under WBS_Schedule.approve | Gantt baseline date comparison | Immutable historical snapshot |
| Weekly narrative and reporting snapshot | `Weekly_Reports` | Weekly Report API | Weekly report list/edit/print, Project Overview narrative, reports/exports | Historical narrative/snapshot; not authoritative execution progress |
| Procurement | Legacy `Procurement_Logistics` headers versus Phase 10 API record | Phase 10 API currently writes newer property names | Portfolio legacy fields; Executive/Alert newer fields; CSV raw rows | Conflicting contracts (SI-D01) |
| Financial monitoring | Legacy `Financial_Monitoring` headers versus Phase 10 API record | Phase 10 API currently writes newer property names | Portfolio legacy fields; Executive/Alert newer fields; PMO Digest/Snapshot | Conflicting contracts (SI-D01) |
| PMO snapshot | `PMO_Snapshots` | Captured derived metrics from executive/alert/schedule/escalation APIs | Snapshot comparison/history | Point-in-time derived output; committed metric currently incomplete (SI-D08) |
| Roles and module permissions | `Role_Permissions` plus server role ceiling | Admin permission management / safe seed | `getEffectiveRolePermissions_()`, `assertPermission_()` | Authorization source; configured rows can reduce role ceiling |
| User-project assignment | `Project_Assignments` | Project create, user assignment sync, user delete | Bootstrap, project scope checks | Assignment state separate from Users.Is_Active |

## 2. Reader/writer and calculation flow

### Progress and schedule

```text
Task / Activity / Module persisted execution records
                  |
                  v
       recalculateProjectProgressEngine_()
                  |
       +----------+-----------+
       |                      |
       v                      v
  WBS parent roll-ups    Projects overall progress
       |                      |
       +----------+-----------+
                  |
       +----------+-------------------------------+
       |                  |             |          |
       v                  v             v          v
 Project Overview     Portfolio       Gantt    Executive Dashboard
```

Progress Log evidence follows a separate controlled path:

```text
Progress_Updates submit (evidence only)
        |
        v
Approval_Status review (Progress.approve)
        |
        +---- Rejected / Approved without apply --> history only
        |
        v
Approved + explicit apply request
        |
        v
Validate active target and exact parent chain
        |
        v
Update Task or leaf Activity
        |
        v
WBS / Project roll-up
        |
        v
Audit_Logs APPLY_PROGRESS_LOG marker
```

### Procurement and financial

The current source does not have one coherent path:

- Phase 10 save/read APIs and Executive Dashboard / Alert Thresholds use newer names.
- Portfolio KPI uses legacy workbook names.
- Scoped CSV and module report paths return raw physical row fields rather than a canonical mapped projection.
- PMO Digest and snapshots inherit the Executive/Alert calculations.
- The current schema manifest is the sample workbook plus code-owned ancillary headers, not proof of live spreadsheet headers.

## 3. Consolidated source-level defect register

| ID | Severity | Finding | Confirmed impact / scope | Required disposition |
|---|---|---|---|---|
| SI-D01 | **Critical** | Phase 10 Procurement/Financial API field mismatch with schema | Procurement only 5/12 API fields overlap; Financial only Project_ID and Remarks overlap; Financial_ID conflicts with Financial_Record_ID. Header serializer drops unmatched fields. | Canonical mapping and ID strategy; historical compatibility; consumer reconciliation; regression and separately approved migration/recovery plan. |
| SI-D02 | **High** | Project Register second writer for derived overall progress | UI/API can directly write Project overall planned/actual without WBS recalculation unless Progress_Method also changes; API lacks server-side 0–100 validation. | Decide calculated fields read-only or explicitly governed override; enforce server validation. |
| SI-D03 | **High** | Alert Thresholds omits module view permission checks | Privileged management users with configured restricted Financial/Procurement view flags can still receive alert details/counts; digest and snapshot consumers inherit this path. | Enforce effective module view permissions and define safe omission/aggregate behavior. |
| SI-D04 | **High** | Weekly Report narrative payload/read mismatch | UI sends Ongoing_Tasks/Pending_Tasks while API expects Ongoing_Activities/Pending_Activities; these narratives can be lost. Management support is stored under Management_Attention_Required, but raw list/edit/print UI reads the non-header Management_Support_Needed alias and can show it blank. Project Overview reads the canonical management-attention field. | Coordinated submit, API normalization, historical read, edit/display, overview, print/export mapping and explicit precedence for legacy aliases. |
| SI-D05 | **Medium** | Task predecessor duplicated across Task row and Schedule_Dependencies | Normal save synchronizes both, but Task write, dependency sync, roll-up and audits are separate writes; partial failure can diverge form and Gantt dependency views. | Define one authoritative relation and a safe read-only reconciliation report/procedure. |
| SI-D06 | **Medium** | Project restore resets status to Active | Archive writes Archived; restore clears Is_Archived and unconditionally writes Project_Status=Active; previous status not retained. | Decide restore policy (restore prior status or always Active) before code change. |
| SI-D07 | **Medium** | Import is sequential and lacks compensating rollback | Exact ordered headers checked only for tabs present on both sides; backup created; matched tabs cleared/written sequentially; later failure can leave partial import. | Design preflight, explicit table coverage, uncertain-state detection and controlled restore/recovery. |
| SI-D08 | **Medium** | PMO snapshot committed total has no upstream value | Snapshot calculator reads Committed_Amount from Executive project row, but Executive project row does not return it; portfolio summary also lacks portfolioCommitted. Snapshot committed amount resolves to zero through this path. | Add committed value to canonical upstream summary after SI-D01 field contract is resolved. |
| SI-D09 | **Low** | Progress method label alias | UI submits Approved Task Weights; backend default/fallback uses Approved Activity Weights. Current engine treats both via the same default branch but change detection can trigger unnecessary recalculation. | Define canonical enum and preserve historical alias compatibility. |
| SI-D10 | **High** | Quantity-Based Task progress display diverges from roll-up | Server derives Task progress from Actual_Quantity / Target_Quantity for parent roll-up but leaves stored Actual_Progress unchanged; Overview and Gantt display the raw value. Overview and Gantt weight helpers also omit the engine's minimum weight 1 fallback for zero-basis rows. | Provide shared server-derived Task progress/weight output or exact calculation parity across Overview/Gantt; add UI consumer regression assertions. |
| SI-D11 | **High** | Gantt orphan Task handling differs from server roll-up | Server excludes nonblank invalid/archived/mismatched Sub_WBS_ID Tasks as orphans; Gantt can render them as unlinked/direct Tasks or attach them by Sub_WBS_ID without Main_WBS_ID parent validation, and may assign them weight. | Reuse exact server parent-chain validation in Gantt/Overview; expose orphan IDs/counts as a structural warning; add regression coverage. |

These severities are source-level triage, not live operational incident ratings. No fix was applied in this audit.

## 4. Mutation and recovery map

| Operation | Write sequence | Existing control | Residual recovery limitation |
|---|---|---|---|
| Progress Log submit | Progress_Updates → Audit_Logs | Script lock; stage-aware partial failure audit | No cross-tab transaction |
| Progress Log review/apply | Approval row → review audit → execution target → WBS/Project roll-up → APPLY audit | Permission gate; parent validation; duplicate/stale guard; partial failure breadcrumbs | Approved decision remains if apply fails; final audit failure requires manual reconciliation before retry |
| Task save/dependency sync | Task row → primary audit → deactivate/update/insert dependency rows → roll-up → transition audit | Script lock; cycle/parent checks; stage-aware audit with dependency snapshot | No transaction; Task and dependency representations may diverge after partial failure |
| WBS archive/delete/reparent | WBS row(s) → audit → roll-up → transition audit | Script lock; child/history protections; compensating Task-parent update for Activity reparent | Compensation can itself fail; audit breadcrumb required |
| Baseline capture | Project_Baselines append → Audit_Logs | WBS_Schedule.approve; revision sequence; partial failure audit | No automatic deletion/rollback; inspect Baseline_ID/revision before retry |
| User CRUD / assignment sync | Users/Auth tabs/Project_Assignments/Audit_Logs | Script lock; ownership and role checks | Multi-tab partial-state risk; no atomic transaction |
| Import | Backup → sequential matched-tab clear/write → audit | Header-order preflight; script lock | No compensating multi-tab rollback; missing tabs skipped |
| Start Fresh | Sequential clear of 19 operational tabs | Explicit allowlist and role gate | Ancillary and workbook-only tabs intentionally excluded; verify intended preservation before any operational use |

## 5. Uncertainty and acceptance register

| ID | Unresolved evidence / decision | Why it matters | Status |
|---|---|---|---|
| SI-U01 | Actual live spreadsheet headers and formulas | Sample workbook does not prove the active bound database has the same schema or any later additions. | Not inspected; user final-stage check |
| SI-U02 | Existing legacy/new Procurement and Financial data coexistence | Determines whether fields can be mapped without loss and how mixed historical rows should read. | Unknown |
| SI-U03 | Financial identity canonical choice | Financial_Record_ID and Financial_ID differ; migration must preserve references and history. | Decision required |
| SI-U04 | Project overall progress override policy | Current UI/API permits direct override despite derived-output architecture. | Decision required |
| SI-U05 | Project restore status policy | Previous status is not captured by the current restore path. | Decision required |
| SI-U06 | Historical Weekly Report alias precedence | Old records may contain task-named aliases, canonical fields, or both. | Unknown |
| SI-U07 | Actual Role_Permissions rows and live role assignments | Static policy shows missing module checks; actual affected accounts/rows are not inspected. | Not inspected |
| SI-U08 | Safe dependency reconciliation rules | Two persisted representations can diverge after partial failure. | Design required |
| SI-U09 | Import recovery on partial write/audit failure | Backup exists, but automatic compensation is not implemented. | Design required |
| SI-U10 | Current schema version 2 regression execution | Run #23 (50433255326) tested 28 tabs / 421 headers with 8 passed / 0 failed; current manifest/test/workflow blob SHAs match the tested checkout. | CI verified; runtime/live acceptance remains separate |
| SI-U11 | Apps Script runtime, browser, live Sheets and end-to-end behavior | Static source inspection cannot establish runtime correctness. | Reserved for user final acceptance |
| SI-U12 | Types, requiredness, formulas, enum validation, sheet protection and field-level business meaning | Header parity is not a complete schema contract. | Incomplete |

## 6. Explicit non-claims

- No active/live spreadsheet header inspection or data mutation was performed.
- No Apps Script runtime, browser acceptance, identity/role check, deployment, import, Start Fresh, baseline creation, or destructive test was run.
- No current-version CI pass is claimed for schema version 2 / 28 tabs / 421 headers.
- No data migration, automatic header reconciliation, or blank-template readiness is approved.
- Source-level findings do not prove that a particular live user action has failed; runtime verification remains pending.

## 7. WP-SI01 exit gate

WP-SI01 is **not ready to close** until:
1. All current source-owned tables have reader/writer and consumer coverage, including ancillary tabs and external/manual use uncertainty.
2. The canonical field mapping proposal for Procurement/Financial and Weekly Reports is complete.
3. The single source-of-truth contract for Project overall progress and Progress_Method is resolved.
4. Alert/digest/snapshot permission behavior is defined.
5. WBS/dependency/Progress Log/baseline multi-write recovery procedures are documented.
6. Defect and uncertainty registers have explicit disposition, owner/approval boundary and implementation package recommendation.
7. Current schema version 2 tests have fresh CI evidence, or an explicit reason/approval to defer.
8. Final WP-SI01 exit decision is recorded; WP-SI02 must not start before that decision.


## CI evidence update — 2026-12-19

SI-U10 is resolved for source-level schema regression: Database Schema Regression run #23 (ID `50433255326`) at tested SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0` passed **8 tests / 0 failures**. The current manifest, test file and workflow file have identical Git blob SHAs to that tested checkout. This does not replace runtime/live Sheets acceptance and is not a fresh CI execution on documentation-only HEAD. Update SI-U10 from CI pending to CI verified.


## Additional calculation-consumer finding — 2026-12-19

Add the following to the defect register:

| ID | Severity | Finding | Confirmed impact / scope | Required disposition |
|---|---|---|---|---|
| SI-D10 | **High** | Quantity-Based Task progress display diverges from authoritative roll-up | Server derives Task progress from Actual_Quantity / Target_Quantity for parent roll-up but leaves stored Task Actual_Progress unchanged. Project Overview and Gantt display the raw stored value. Overview weighting helper also omits the server's minimum weight 1 fallback for zero-basis rows. | Provide one shared server-derived Task progress/weight output or exact calculation parity across Overview/Gantt; add UI consumer regression assertions. |

This is static source evidence; no runtime visual or live data test was performed.


## Additional hierarchy conformance finding — 2026-12-19

| ID | Severity | Finding | Confirmed impact / scope | Required disposition |
|---|---|---|---|---|
| SI-D11 | **High** | Gantt orphan Task handling differs from server roll-up | Server excludes nonblank invalid/archived/mismatched Sub_WBS_ID Tasks as orphans; Gantt can render them as unlinked/direct Tasks or attach them by Sub_WBS_ID without Main_WBS_ID parent validation, and may assign them weight. | Reuse exact server parent-chain validation in Gantt/Overview; expose orphan IDs/counts as a structural warning; add regression coverage. |

This finding concerns static treatment of malformed/legacy rows; no live orphan records were inspected.


## Additional PMO snapshot project-scope defect — 2026-12-19

| ID | Severity | Finding | Confirmed impact / scope | Required disposition |
|---|---|---|---|---|
| SI-D12 | **Medium** | Project snapshot can substitute portfolio totals when the selected project's budget and actual are both zero | `computePhase19CurrentMetrics_(pid)` first resolves the selected project's Executive Dashboard row, but then executes a fallback when `budget === 0 && actual === 0`. That fallback reads portfolio-wide `execData.summary` totals. A valid project with zero budget and zero actual can therefore receive portfolio-wide budget/actual/variance values in its project snapshot. The separate SI-D08 committed amount remains zero because the Executive row and summary do not expose committed totals. | Only use portfolio summary when the requested snapshot is explicitly portfolio-wide (`pid` is blank); for a project snapshot, preserve the matched project's own values, including legitimate zeros. Add regression coverage for zero-budget/zero-actual project alongside nonzero portfolio totals. |

**Updated source-level severity counts:** 1 Critical, 5 High, 5 Medium, 1 Low (12 findings total).

## Remaining consumer audit — 2026-12-19

- Executive Dashboard: reads project-scoped Projects data; gates Financial_Monitoring and Procurement_Logistics rows on the corresponding module view permissions. Its project rows expose Budget_Amount and Actual_Spend but not Committed_Amount; portfolio summary exposes portfolioBudget and portfolioActual but not portfolioCommitted. This confirms SI-D08.
- Alert Thresholds: requires a privileged management role and Projects.view/project scope, but directly reads Financial_Monitoring and Procurement_Logistics without checking those modules' view permissions. Confirms SI-D03; PMO snapshot computation calls this same endpoint and inherits the issue.
- PMO Snapshots: read endpoint requires privileged management role and Projects.view and filters project snapshots to visible project IDs (portfolio snapshots are available to the privileged scope). Capture requires Projects.edit plus privileged role. Snapshot calculation uses Executive Dashboard, Alert Thresholds, Schedule Risk and Escalations outputs. Confirmed SI-D08 and new SI-D12.
- Project module report: maps each report dataset to its module view permission, project-scopes rows, removes internal row indexes, and restricts Project Team Member Progress Log rows to the submitting user. It returns raw physical record field names rather than a canonical cross-version projection; this is relevant to SI-D01/SI-D04 compatibility.
- Scoped CSV: workload uses Team_Workload.export; procurement and financial exports use the Phase 10 module export permission resolver; portfolio export uses Projects.view plus export permission (except privileged admin context). Rows are project-scoped. CSV cell serialization prefixes formula-leading values with an apostrophe, protecting spreadsheet exports from formula injection.
- Weekly Report mismatch remains current: UI uses Ongoing_Tasks/Pending_Tasks and Management_Support_Needed for read/edit/display; API persists Ongoing_Activities/Pending_Activities and writes Management_Attention_Required from Management_Support_Needed. Header serialization drops non-schema aliases, so list/edit/display fields can be blank or narratives lost. The API's canonical stored management field is Management_Attention_Required.
- No new defect was identified in module report authorization or CSV formula-injection handling during this pass. No application source or schema was changed.


## Composite endpoint module-permission conformance — 2026-12-19

| ID | Severity | Finding | Confirmed impact / scope | Required disposition |
|---|---|---|---|---|
| SI-D13 | **High** | Composite Project/PMO read endpoints do not consistently enforce source-module view permissions | `apiGetExecutiveDashboardData` checks Projects.view and gates Financial/Procurement, but reads Team_Workload and returns employee names, aggregate allocations and affected project IDs without checking Team_Workload.view. `apiGetAlertThresholdsData`, `apiGetScheduleRiskData`, and `apiGetCrossModuleWorkData` check privileged management role plus Projects.view/project scope, then read Workload, WBS Tasks, Milestones, Deliverables and Permits without corresponding module view checks. `apiGetProjectOverviewData` similarly reads WBS, Deliverables, Risks, Issues, Milestones and Weekly Reports after Projects.view only. The individual Project Module Report endpoint does enforce the relevant module view permission, so composite endpoints have a weaker server-side boundary. | Define which source-module permissions must gate each composite output. Apply the same server-side permission contract (or a documented, explicitly approved aggregate-only exception) to each source dataset; redact unauthorized fields/sections and add negative authorization regression tests for every composite endpoint. |

**Updated source-level severity counts:** 1 Critical, 6 High, 5 Medium, 1 Low (13 findings total).

## Composite permission trace details

- Executive Dashboard returns `overallocatedPeople` containing employee name, total allocation and project list from Team_Workload rows; only Projects.view is asserted for that endpoint. Financial/Procurement have explicit view gates.
- Alert Thresholds returns resource allocation alerts, financial details and procurement details after privileged-role + Projects.view checks; no source-module view gates are applied.
- Schedule Risk returns due/overdue WBS Task, Milestone, Deliverable and Permit details after privileged-role + Projects.view checks.
- Cross-Module Work returns task/milestone/deliverable/permit owner, progress, date and status details after privileged-role + Projects.view checks.
- Project Overview returns WBS and project-module records including deliverables, risks, issues, milestones and weekly report narratives after Projects.view only.
- This is a source-level authorization contract inconsistency. It does not establish that a particular live role is currently denied any of these module permissions; live Role_Permissions and account assignments remain uninspected.

## Superseding repository checkpoint — 2026-12-19 06:19 UTC

This checkpoint supersedes earlier same-day branch counts and defect totals. Verified branch HEAD is `bb8e331c57f718878936125cd396bb0cb31d4d07` (2026-12-19T06:19:36Z); main baseline remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison is **897 ahead / 0 behind**. Branch inventory remains only `main` and the approved `pms-modernization/workspace-actions-and-compact-forms` branch. Comparison from prior verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a` shows documentation-only changes; no application source or schema files changed in these continuation commits.

Consolidated source-level defect register: **SI-D01–SI-D13; 1 Critical, 6 High, 5 Medium, 1 Low**. WP-SI01 remains In Progress. WP-SI02–WP-SI06 remain Not Started. No new CI, Apps Script runtime, browser, live Sheets, identity/role, import/reset, deployment, merge or production mutation was performed.

## Decision and recovery proposal added — 2026-12-19

Created `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as a draft proposal covering SI-D01–SI-D13, canonical field/identity mapping, progress ownership, module permission enforcement, dependency/import/archive recovery, snapshot correctness, regression evidence and WP-SI01 exit criteria. It is explicitly **not approved for implementation** and authorizes no schema/data/source change. Use it as the next review artifact; resolve remaining decisions and approval boundaries before WP-SI01 closure.


## Expanded API authorization inventory — 2026-12-19

A static inventory of the 79 `api*` entry points in `Code.gs` was compared against Security.gs guard helpers and endpoint bodies. This was a source-text audit, not runtime penetration testing.

- Authenticated context/bootstrap endpoints resolve the current user context and return authentication failure when unavailable.
- User administration endpoints use Administrator guards; database backup/import/reset/template endpoints use the database-transfer Administrator guard; Project Register data uses page access; project/WBS mutations delegate to locked implementations with project/role checks; normal module endpoints use `assertPermission_`; PMO management endpoints combine privileged-role and Projects scope checks.
- `apiGetPublishedClientDeckByToken` is the intentional public bearer-link read path: it validates a 32-hex token and requires a PUBLISHED record. It is a designed exception, not an authenticated project endpoint.
- No additional endpoint was classified as having no authentication/authorization mechanism after accounting for custom guards and locked-wrapper delegation. This does not prove every guard is correct; live identity/role testing remains excluded.

SI-D13 coverage is expanded beyond the initial examples:
- `apiGetProjectReferenceNames` authenticates and checks project assignment, then returns Employee_ID/Employee_Name from Team_Workload without Team_Workload.view.
- `apiGetProjectOverviewData` checks Projects.view, then returns WBS plus Deliverables, Risks, Issues, Milestones and selected Weekly Report narrative fields without checking each source-module view permission.
- `apiGetPortfolioData` checks Portfolio.view and project scope, gates Financial/Procurement on their view flags, but also reads Milestones, Risks, Issues, Deliverables, Permits, Approvals and Team_Workload for KPI summaries without corresponding source-module checks. Whether Portfolio.view is intended to grant these aggregate-only fields is a policy decision; it currently returns aggregate KPI values rather than those full source rows.
- `apiGetPresentationScopeOptions` checks privileged management role + Projects.view, then returns WBS labels/progress and counts for Permits, Milestones, Deliverables and Risks without source-module view checks.
- `apiGenerateClientPresentation` checks privileged management role + Projects.edit, then reads WBS, Tasks, Permits, Milestones, Deliverables, Risks and Issues to build the client deck without module-specific view checks.
- Existing SI-D13 examples remain: Executive Dashboard workload-derived employee allocation detail, Alert Thresholds, Schedule Risk and Cross-Module Work.
- Purpose-specific endpoints such as WBS Schedule, Gantt, Progress, Team Workload and Project Module Reports do apply their own primary-module permission. Supporting reference labels included in a form/report need a deliberate minimum-data policy; do not automatically treat every lookup label as unrestricted data.

This expands the SI-D13 review surface and the permission matrix required before implementation. It does not establish which live roles lack these permissions.


## SI-D14 — resolved (2026-12-19)

The permission catalogue, role ceilings, Management view policy and Task server/UI capability checks now consistently use `Task`. SI-D14 is closed as a source-contract defect. Regression validation and deployed Role_Permissions data migration remain pending.

**Open defect counts:** 1 Critical, 6 High, 5 Medium, 1 Low (13 findings).


## Canonical Task permission key — 2026-12-19

All former module-key references in this document have been replaced with the canonical **Task** key. The source-level SI-D14 mismatch is resolved. No live Role_Permissions data was migrated; inspect deployed workbooks and perform a controlled backed-up migration before deployment if former-key rows exist.


## Implementation policy approval — 2026-12-19

The user approved `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as the implementation baseline. SI-D01 is the first approved source-only implementation target; see `WP-SI01_SI-D01_CANONICAL_MAPPING.md`. The approved default for composite endpoints is source-module permission enforcement, with no implicit aggregate-only exception. No live-role impact is claimed. SI-D14 remains source-resolved but regression and deployed permission-row compatibility are pending. WP-SI01 remains In Progress.
## SI-D01 source adapter checkpoint — 2026-12-19 06:39 UTC

Implemented on the approved development branch:
- Added schema-aware Phase 10 header contract detection without creating or changing headers.
- Added canonical read normalization for the approved Financial legacy aliases (Financial_Record_ID, Budget_Category, Approved_Budget, Committed_Cost, Actual_Expenditure) and the limited Procurement aliases (Purchase_Order_Number, Supplier_Or_Vendor). Physical legacy fields remain available in the returned object.
- Financial create/read/update/delete now resolve the actual physical identity header; legacy Financial_Record_ID is supported when Financial_ID is absent. Duplicate identity rows and conflicting dual identity values fail closed.
- Canonical writes map only approved aliases. Unsupported nonblank fields fail before the row write; updates omit untouched legacy-only columns so the generic updater does not rewrite them (including formulas/date cells). A supplied ID that does not exist no longer silently becomes a new create.
- Added tests/phase10_schema_adapter.test.js; extended Database Schema Regression workflow to execute it.
- GitHub Actions: Database Schema Regression #29 and #30 passed; WBS Leaf Regression #113 passed. #30 ran on HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80.

This is **partial SI-D01 remediation**, not closure. The current legacy workbook contract cannot safely store Phase 10 Procurement Quantity, Unit_Cost, Total_Cost, Delivery_Status, or Financial Main_WBS_ID, Line_Item_Description, Financial_Status; writes containing these unsupported values intentionally fail closed. UI handling for the detected legacy schema, read-only discrepancy reporting, full CRUD round-trip coverage for canonical-only and mixed schemas, and downstream consumer parity remain to be completed. No live Sheets test or physical schema/data change occurred.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80 (2026-12-19T06:39:19Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 960 ahead / 0 behind; complete branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D01 schema-aware UI checkpoint — 2026-12-19 06:42 UTC

- Added a server-side write-compatibility report for Procurement and Financial forms based on the actual physical headers. No headers are created or modified.
- The module UI now displays a legacy-schema warning and hides create/edit forms and per-row Edit actions when the full form cannot be safely persisted. View and permitted Delete actions remain available. This prevents the UI from inviting writes that the adapter must reject.
- Added regression assertions for canonical/legacy capability evaluation, warning display and hidden Edit actions. Database Schema Regression #31, #32 and #33 passed; WBS Leaf Regression #114, #115 and #116 passed. The latest validation commit is e6f695b245a4b0844619bb2070859196e10fa209.
- This remains partial SI-D01 remediation. The legacy physical schema is intentionally read-only for full Phase 10 create/edit until a separately approved additive schema plan or a complete, semantically safe mapping exists. Read-only discrepancy reporting, mixed-schema conflict review, and broader consumer parity remain open.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD e6f695b245a4b0844619bb2070859196e10fa209 (2026-12-19T06:42:03Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 976 ahead / 0 behind. Full branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D01 / SI-D03 / SI-D13 implementation checkpoint — 2026-12-19 09:15 UTC

### SI-D01 disposition
SI-D01 is **Source-level implementation complete** under the approved canonical adapter and preserve-rather-than-guess policy. See `WP-SI01_SI-D01_CANONICAL_MAPPING.md` for mapping classifications and closeout evidence. Live spreadsheet/runtime acceptance and any additive migration remain separately gated.

### SI-D03 — Alert Thresholds source permissions
- Added server-side checks for `Team_Workload.view`, `Financial_Monitoring.view` and `Procurement_Logistics.view` before alert-source reads.
- Escalations and downstream digest/snapshot calculations call the guarded alert/schedule endpoints and therefore inherit the source checks; additional negative integration coverage remains in progress.

### SI-D13 — composite endpoint source permissions
- Added a shared `assertCompositeSourcePermissions_` guard and applied it to Project Overview, Portfolio source KPI inputs, Executive Dashboard workload/progress/weekly counts, Schedule Risk, Cross-Module Work, Project Reference Names and Escalations.
- Portfolio and Executive Dashboard return `null`/Restricted for Financial and Procurement metrics when the caller lacks those source permissions, rather than presenting unauthorized data as zero.
- Added `Client_Presentation_Export` as a distinct external-disclosure permission. It has a privileged-role ceiling but no default grant; even Administrators require explicit `Role_Permissions` view/export flags. Scope options and generation also require the source-module view permissions appropriate to the selected scope. No live permission rows were changed or seeded.
- The published bearer-token read remains the documented public exception and continues to validate the token and PUBLISHED status.
- Composite Permission Regression #3 passed: 7 tests, 0 failures. Database Schema Regression #82 passed: 48/48. WBS Leaf Regression #148 passed: 93/93.

**Disposition:** SI-D03 and SI-D13 remain In Progress pending negative integration tests through Digest/Escalation/Snapshot call paths and UI confirmation of restricted states. WP-SI01 remains In Progress. SI-D02 and the other unstarted defects remain Not Started.

## Updated defect disposition — SI-D01 / SI-D02 / SI-D03 / SI-D09 / SI-D13 (2026-12-19 09:30 UTC)

The following findings are now **Source-level implementation complete** under the approved decision plan:
- **SI-D01:** canonical Procurement/Financial mapping, identity/adapter boundary, read-only legacy schema handling, redacted reconciliation, formula-safe export and write/audit recovery. See `WP-SI01_SI-D01_CANONICAL_MAPPING.md`.
- **SI-D02:** Project Register overall progress fields are read-only; direct create/update overrides are range-validated and rejected. The WBS roll-up engine is the Project-level writer. See `WP-SI01_SI-D02_PROGRESS_OWNERSHIP.md`.
- **SI-D03:** Alert Thresholds requires workload, financial and procurement source-module view permissions; Escalations checks all those permissions before reading stored escalation rows.
- **SI-D09:** `Approved Activity Weights` is canonical; `Approved Task Weights` is a read/comparison/calculation alias. Existing raw labels are preserved until migration. See `WP-SI01_SI-D09_PROGRESS_METHOD_ALIAS.md`.
- **SI-D13:** composite Project Overview, Portfolio, Executive Dashboard, Schedule Risk, Cross-Module Work, Project Reference Names, Escalations, Digest/Snapshot and Client Presentation paths enforce source-module permission boundaries. Client Presentation has a separate default-deny export entitlement.

### Latest source/test evidence
- Composite Permission Regression #12: 15 passed, 0 failed.
- Project Progress Integrity Regression #7: 11 passed, 0 failed.
- Database Schema Regression #91: 48 passed, 0 failed.
- WBS Leaf Regression #161: 93 passed, 0 failed.

**Open SI-D findings:** 8 remain — 0 Critical, 3 High, 4 Medium, 1 Low: SI-D04, SI-D05, SI-D06, SI-D07, SI-D08, SI-D10, SI-D11 and SI-D12. WP-SI01 remains In Progress. Next approved sequence: SI-D10 and SI-D11 together. Live/runtime acceptance remains pending and excluded.

## SI-D10 / SI-D11 source-level disposition — 2026-12-19 09:43 UTC

**Status supersedes earlier entries that still list SI-D10 and SI-D11 as open.** Both findings are now **Source-level implementation complete**. Evidence: `WP-SI01_SI-D10_SI-D11_PROGRESS_CONSUMER_PARITY.md`.

- **SI-D10:** Project Overview and Gantt now consume server-derived effective Task progress and server-assigned project weights. The projection uses the same progress-method, quantity, duration and minimum-one fallback helpers as the authoritative WBS engine. Derived values are response-only; persisted Task.Actual_Progress and WBS weights are not rewritten.
- **SI-D11:** Project Overview and Gantt use the canonical `validateTaskParentChain_` result. Valid direct Module→Task links remain supported; invalid, archived, cross-project or mismatched Activity references are separately surfaced as orphans and excluded from valid weighting. No automatic repair/reparenting occurs.
- Baseline snapshot JSON retains the original raw Main WBS, Sub WBS, Task and dependency arrays; projection fields/diagnostics are not persisted in immutable baselines.

### CI evidence at source/test checkpoint `046d98cc73e4ef2af821834fb6b838e360d4543f`
- WBS Leaf Regression #184: 95 passed, 0 failed.
- WBS Consumer Parity Regression #2: 102 passed, 0 failed.
- Project Progress Integrity Regression #27: 11 passed, 0 failed.
- Database Schema Regression #105: 48 passed, 0 failed.
- Composite Permission Regression #22: 15 passed, 0 failed.

### Current remaining SI-D findings
6 remain: **0 Critical, 1 High, 5 Medium, 0 Low** — SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12. WP-SI01 remains In Progress. Next approved work is SI-D04. Runtime/browser/live Sheets acceptance remains pending and excluded.

## Updated defect disposition — SI-D10 / SI-D11 complete (2026-12-19 10:05 UTC)

SI-D10 and SI-D11 are now **Source-level implementation complete** under the approved sequence.

- **SI-D10:** the roll-up engine, Project Overview and Gantt now share effective Task progress and weight-basis helpers. Quantity-derived values are projections only; raw Task.Actual_Progress is not rewritten. Non-manual zero-basis rows use the engine's minimum basis of 1; manual percentage weights retain their existing semantics. See `WP-SI01_SI-D10_EFFECTIVE_PROGRESS_PARITY.md`.
- **SI-D11:** the engine, Overview and Gantt share one Task parent-chain validator. Blank Sub_WBS_ID remains valid for direct Module→Task. Nonblank invalid/archived/cross-project/mismatched parent links are orphans, excluded from valid progress and surfaced in diagnostic state with no automatic repair. See `WP-SI01_SI-D11_ORPHAN_TASK_PARENT_CHAIN.md`.

### Latest source/test evidence
- WBS Consumer Parity Regression #6: 103 passed, 0 failed (includes WBS Leaf Regression).
- Project Progress Integrity Regression #28: 12 passed, 0 failed.
- Database Schema Regression #106: 49 passed, 0 failed.
- Composite Permission Regression #25: 16 passed, 0 failed.

**Open SI-D findings:** 6 remain — 0 Critical, 3 High, 3 Medium, 0 Low: SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12. WP-SI01 remains In Progress. Next approved sequence: SI-D05, SI-D06, SI-D07 and SI-D08 together. Live/runtime acceptance remains pending and excluded.

## SI-D04 source-level disposition — 2026-12-19 09:50 UTC

**Status supersedes earlier entries that still list SI-D04 as open.** SI-D04 is **Source-level implementation complete**. Detailed evidence: `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md`.

- Added a canonical-first dual-read adapter for Weekly Report narrative fields and documented aliases.
- `apiSaveWeeklyReport` accepts legacy request aliases but persists canonical fields only.
- `apiGetProgressAndWeeklyReports` and `apiGetProjectOverviewData` normalize historical rows before returning or selecting narratives.
- Weekly Report submit, cards, edit, Project Overview, print and CSV export now use canonical properties.
- `Pending_Activities` is not used as a fallback for `Next_Steps`; these narratives remain separate.
- Existing alias columns and historical values remain untouched. No schema migration/backfill occurred.

### CI evidence at source/test checkpoint `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`
- Weekly Report Contract Regression #5: 5 passed, 0 failed.
- WBS Leaf Regression #189: 95 passed, 0 failed.
- WBS Consumer Parity Regression #8: 102 passed, 0 failed.
- Project Progress Integrity Regression #33: 11 passed, 0 failed.
- Database Schema Regression #109: 48 passed, 0 failed.
- Composite Permission Regression #27: 15 passed, 0 failed.

### Current remaining SI-D findings
5 remain: **0 Critical, 0 High, 5 Medium, 0 Low** — SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12. WP-SI01 remains In Progress.

**Next sequence:** SI-D05 and SI-D06 together, as the next explicit step in Section 4 of the approved recovery plan. SI-D07, SI-D08 and SI-D12 remain later work; do not start them in this slice. Live/runtime/browser acceptance remains pending and excluded.

## Sequence correction — SI-D04 is next (2026-12-19 10:12 UTC)

This correction supersedes any immediately preceding checkpoint text that says to start SI-D05–SI-D08 next. The approved sequence in Section 4 of `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` is controlling:

1. SI-D01
2. SI-D03/SI-D13
3. SI-D02/SI-D09, then SI-D10/SI-D11
4. **SI-D04 — next**
5. SI-D05/SI-D06
6. SI-D07
7. SI-D12
8. consolidated source-level regression

The remaining findings are SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12: **6 total — 0 Critical, 1 High, 5 Medium, 0 Low**. SI-D04 is High; SI-D05–SI-D08 and SI-D12 are Medium. Do not start SI-D05–SI-D08 until SI-D04 is completed. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## Superseding sequence correction — SI-D04 is complete; SI-D05/SI-D06 are next (2026-12-19 10:18 UTC)

The immediately preceding correction that named SI-D04 as next is stale and is superseded by the later verified programme checkpoint. **SI-D04 is already Source-level implementation complete**, documented in `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md` and the later DEVELOPMENT_STATUS / ROADMAP / SESSION_HANDOFF checkpoints. Do not repeat SI-D04.

The remaining findings are **SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12**: 5 total — **0 Critical, 0 High, 5 Medium, 0 Low**. The next approved slice is **SI-D05 and SI-D06 together** (Section 4, step 5). SI-D07, SI-D08 and SI-D12 remain later work. WP-SI01 remains In Progress; live/runtime acceptance remains excluded.

## SI-D05 / SI-D06 closeout — 2026-12-19

**Source/test checkpoint:** `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`

### Completed at source level

- **SI-D05 — Dependency authority/reconciliation:** `Schedule_Dependencies` is authoritative; Task predecessor fields are compatibility mirrors. Added read-only reconciliation diagnostics, canonical WBS/Gantt projections, one validated `Dependency_Relation` save payload, predecessor/cycle validation, start/completion audit journal stages, stale-relation signature checks and partial-failure evidence. The manual legacy dependency migration now reports review findings and does not backfill edges.
- **SI-D06 — Project archive/restore status:** restore recovers the pre-archive Project_Status from audit history. Legacy archived Projects without recoverable history require an explicit non-Archived status. Partial-failure audit records preserve prior status and write outcome; UI prompts only when necessary.

Dedicated evidence:
- `WP-SI01_SI-D05_DEPENDENCY_RECONCILIATION.md`
- `WP-SI01_SI-D06_PROJECT_ARCHIVE_RESTORE_STATUS.md`

### Regression evidence

- Project Progress Integrity #58: 12/12.
- WBS Leaf #215: 95/95.
- WBS Consumer Parity #35: 103/103.
- Database Schema #131: 49/49.
- Weekly Report Contract #29: 5/5.
- Composite Permission #48: 16/16.
- Dependency and Archive Recovery #15: 9/9.

**Total: 289 passed, 0 failed.** All Apps Script `.gs` source files passed syntax parsing. Code.gs duplicate top-level function declarations were consolidated; 178 unique top-level functions remain.

### Remaining WP-SI01 findings

**3 remain — 0 Critical, 0 High, 3 Medium:** SI-D07, SI-D08 and SI-D12. SI-D08's SI-D01 dependency is resolved, but SI-D08 itself remains Not Started.

**Next approved action:** SI-D07 — import preflight, coverage and controlled recovery. SI-D08 and SI-D12 remain later work; do not start them in this slice. WP-SI01 remains In Progress.

### Boundaries

No live Google Sheets read/write, Apps Script runtime/browser acceptance, historical data migration, physical header change, role grant, import execution, deployment, merge, paid service or destructive test occurred. `main` remains unchanged.

## SI-D07 source-level disposition — 2026-12-19 10:43 UTC

**SI-D07 is Source-level implementation complete.** See `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

- Preflight validates all 25 configured core tables, exact ordered schema-v2 headers, duplicate/blank headers and IDs, formulas, source-tab coverage, WBS/User/project/dependency/progress references and dependency cycles.
- Preview is read-only; import repeats preflight under ScriptLock before full backup and sequential table replacement.
- Partial failure is explicit and uncertain after mutation, with operation/backup identifiers, completed/attempted tables, persistence stage and DO NOT RETRY instruction. UI exposes when partial-failure journaling was not written.
- Failure injection covers every configured table boundary and the import audit stages.
- Fixed the over-escaped spreadsheet-ID matcher in both preview and import APIs.

Regression: Database Import Preflight and Recovery #5 — 9 passed, 0 failed. Existing source correction suites passed: Database Schema 49/49; Composite Permission 16/16; WBS Leaf 95/95; WBS Consumer Parity 103/103; Project Progress Integrity 12/12; Weekly Report Contract 5/5; Dependency and Archive Recovery 9/9.

**Current remaining findings:** SI-D08 and SI-D12 — 2 Medium, 0 Critical/High. SI-D08's SI-D01 dependency is resolved, but the committed-cost aggregation source remains unimplemented. WP-SI01 remains In Progress.

**Next approved sequence:** SI-D12, Section 4, step 7 of the approved recovery plan. SI-D08 must still receive an explicit disposition before WP-SI01 exit; it is not silently closed by SI-D01. Then run the consolidated source-level regression.

No live Sheets import/restore, runtime/browser/identity acceptance, schema migration, deployment, merge, paid service or destructive test occurred.

## SI-D12 source-level disposition — 2026-12-19

**SI-D12 is Source-level implementation complete.** See `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`.

Project snapshot metrics now remain scoped to the exact selected project even when budget and actual are both zero. Portfolio totals are used only for a blank Project_ID (explicit portfolio scope). A missing project row now throws and blocks snapshot capture before the snapshot sheet is created or appended.

Regression: Project Progress Integrity 16/16; Composite Permission 16/16; Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. Total 302/302.

**Remaining SI-D finding:** SI-D08 — Medium. The SI-D01 dependency is resolved, but the canonical Executive/portfolio finance summary still lacks the permission-gated committed-cost aggregation required by PMO snapshots. Committed must remain distinct from actual and procurement commitments must not be inferred without an approved rule. WP-SI01 remains In Progress.

**Next action:** SI-D08, then consolidated source-level regression. No live Sheets/runtime/browser acceptance or schema migration occurred.

## Superseding defect dispositions and exit status — 2026-12-19

The original register rows above preserve the initial discovery state. They are superseded by the following current disposition:

| Finding | Severity at discovery | Current source-level disposition |
|---|---|---|
| SI-D01 | Critical | Complete — canonical Procurement/Financial adapters, identity fallback, fail-closed writes, read normalization, reconciliation and recovery evidence. |
| SI-D02 | High | Complete — Project overall progress is WBS-derived/read-only; direct API overrides are rejected. |
| SI-D03 | High | Complete — Alert Thresholds and downstream Escalation/Digest/Snapshot paths enforce source-module view permissions. |
| SI-D04 | High | Complete — canonical Weekly Report writes, legacy read aliases, UI/edit/print/export parity. |
| SI-D05 | Medium | Complete — Schedule_Dependencies is authoritative; read-only reconciliation, validated Task sync and partial-failure journal. |
| SI-D06 | Medium | Complete — restore preserves recoverable pre-archive Project_Status and fails closed when status is unknown. |
| SI-D07 | Medium | Complete — 25-table preflight, backup-before-mutation, failure injection and controlled uncertain-state recovery. |
| SI-D08 | Medium | Complete — Financial-only committed aggregation, canonical/legacy field support, permission gating and unavailable-versus-zero semantics. |
| SI-D09 | Low | Complete — Activity weighting label canonical; Task label retained as legacy alias without historical rewrite. |
| SI-D10 | High | Complete — shared effective Task progress and weight parity across roll-up, Overview and Gantt. |
| SI-D11 | High | Complete — shared Task parent-chain validation; orphans remain unchanged and excluded from valid progress. |
| SI-D12 | Medium | Complete — project snapshot scope preserved for valid zero values; missing project rows fail before capture. |
| SI-D13 | High | Complete — composite source-module permission matrix and default-deny external presentation export entitlement. |
| SI-D14 | — | Closed — canonical Task permission key replaces the former mismatched key; deployed Role_Permissions rows remain a live acceptance dependency. |

**Open source-level SI-D findings: 0.** Discovery severity labels remain historical triage and do not imply that a live incident was observed.

## Superseding uncertainty register

| Uncertainty | Current status |
|---|---|
| Actual live spreadsheet headers/formulas and historical data coexistence | Not inspected; reserved for user acceptance. |
| Live Role_Permissions rows and real user/role assignments | Not inspected; source policy is implemented; deployed key migration/verification remains a user acceptance dependency. |
| Financial identity and canonical/legacy field mapping | Source contract resolved; actual live historical identity coexistence remains unknown. |
| Project overall progress override policy | Resolved at source level: read-only WBS-derived outputs. |
| Project restore status policy | Resolved at source level; legacy rows without audit history require explicit status. |
| Weekly Report alias precedence | Resolved at source level; no historical row rewrite. |
| Dependency reconciliation rules | Resolved at source level; ambiguous relations remain for manual review. |
| Import recovery | Resolved at source level; sequential import remains non-atomic and operator-directed restore is not runtime-verified. |
| Schema v2 current regression | Consolidated CI verified: 215 passed, 0 failed. |
| Apps Script runtime/browser/identity/live Sheets acceptance | Reserved for user final acceptance. |
| Full field types/requiredness/protection/manual-use semantics | Partially documented; no live inference. |

## WP-SI01 exit gate status

See `WP-SI01_EXIT_GATE_AUDIT.md`.

- SI-D01–SI-D13 source-level dispositions: complete.
- Canonical mappings, progress calculation contract and composite permission matrix: complete at source level.
- Schema v2 consolidated regression: 215/215.
- Source-owned tab inventory: all 28 tabs have principal API paths, but a complete dynamic reader/writer/consumer call graph is not yet established.
- Progress Log apply and user multi-tab operator recovery still need a concise crosswalk.
- Final WP-SI01 exit decision: pending.

**WP-SI01 remains In Progress. WP-SI02 remains Not Started.** Complete exit-gate items 1 and 6 or explicitly document/obtain approval for any residual uncertainty before the final exit decision. Live Sheets/runtime/browser/identity acceptance remains excluded.

## Final WP-SI01 disposition — 2026-12-19

The final exit audit is recorded in `WP-SI01_EXIT_GATE_AUDIT.md`. The source-owned tab crosswalk and mutation/recovery crosswalk close the two previously partial evidence items.

**WP-SI01 is Complete at source level.** SI-D01–SI-D13 are source-level complete; SI-D14 is closed. Open source-level SI-D findings: 0. Consolidated Source Regression #2 passed 223/223 (run 50480503649; tested commit `ee23be38ca7f38dc4f7202e514891170be8fdb58`).

**WP-SI02 may now begin** under the approved six-package sequence. Its scope remains field/header/relationship audit and field classification only. No schema/header migration or live Sheet change is authorized without a separate evidence-based proposal and explicit approval.

Live Google Sheets, Apps Script runtime, browser, identity/role, operational restore and production acceptance remain Pending User Acceptance; they were not inferred from CI.

