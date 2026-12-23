# WP-SI01 — Approved Decision & Recovery Plan

**Status:** Approved implementation baseline — 2026-12-19  
**Programme:** Milestone — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`

## 1. Purpose and boundaries

This document is the approved implementation baseline for WP-SI01 source-level findings SI-D01–SI-D13. The user approved the proposed decisions on 2026-12-19. The decisions below govern source corrections, adapters, authorization, regression evidence and recovery design.

Approved scope: implement source-level policy corrections, compatibility adapters, read-only reconciliation and regression tests on the approved development branch. The 28-tab / 421-header manifest remains unchanged during this work. This approval does not authorize physical header changes, schema migration/backfill, live spreadsheet inspection or mutation, import/reset, deployment, merge, production operations, or paid services. Any schema/data change still requires a separate change plan, backup/recovery design and explicit approval.

## 2. Proposed decisions and remediation boundaries

| Defect | Proposed target decision | Safe implementation boundary | Required evidence / regression |
|---|---|---|---|
| SI-D01 Procurement / Financial schema contract | Establish one canonical API model and explicit storage adapter. Preserve legacy physical fields and IDs; do not rename/delete columns. Financial identity must round-trip through one persisted key, with a compatibility read for historical IDs. | First map every legacy field to canonical semantics; distinguish fields that are not equivalent (e.g. procurement quantities vs a single Quantity). Do not auto-fill semantically ambiguous values. Only then propose additive headers/backfill, with dry-run report and rollback copy. | Create/update/read/delete round-trip tests for legacy-only, canonical-only and mixed records; duplicate-ID and project ownership tests; historical CSV/report tests; migration dry-run reconciliation counts. |
| SI-D02 Project progress second writer | Treat Project Overall_Planned_Progress and Overall_Actual_Progress as derived WBS outputs and read-only in ordinary Project Register create/edit. If an override is a genuine requirement, model it as a separately authorized, audited override input with explicit precedence and expiry/reconciliation rules. | Do not silently accept direct progress writes. Enforce numeric 0–100 validation server-side. No automatic normalization or rewriting of historic values. | API tests reject out-of-range values and ordinary direct overrides; recalculation updates project outputs; override-specific tests only if separately approved. |
| SI-D03 Alert Thresholds Financial / Procurement permissions | Enforce Financial_Monitoring.view and Procurement_Logistics.view before reading or returning each dataset. Omit unauthorized detail and counts rather than leaking values through digest/snapshot consumers. | Server-side gate in the shared source path; client visibility is not authorization. Keep project assignment scope as an additional restriction. | Negative tests for each denied module permission through Alerts, Escalations, Snapshot and Digest call paths. |
| SI-D04 Weekly Report aliases | Use schema fields Ongoing_Activities, Pending_Activities and Management_Attention_Required as canonical write/read fields. Support legacy aliases only in a documented dual-read adapter, with canonical field precedence when both are populated. | UI submit/edit/list/print/export must use canonical projection. Write canonical fields only. Preserve historical alias values; do not bulk rewrite without an approved migration. | Create/edit/read round-trip tests for canonical-only, legacy-only and both-populated records; print/report/export parity tests. |
| SI-D05 Task predecessor dual persistence | Make Schedule_Dependencies the authoritative relation; treat Task predecessor columns as a compatibility mirror while legacy readers remain. | Task save must use one validated relation payload; write journal/stage markers; reconciliation is read-only first. Never auto-resolve conflicting relations without review. | Tests for create/update/remove/reorder, duplicate edge, cycle, stale link, partial write and read-only mismatch report. |
| SI-D06 Project restore status | Restore the pre-archive Project_Status rather than unconditionally setting Active. | Record prior status at archive time in an approved durable field or a uniquely identifiable archive event. For older records without recoverable status, require explicit status choice; do not guess. | Archive/restore tests for Active, On Hold, Completed and custom statuses; legacy restore with no recoverable prior status must fail safely or request explicit choice. |
| SI-D07 Multi-tab import recovery | Treat import as a staged operation with complete preflight, explicit table coverage, journaled progress and controlled recovery. | Validate required tab coverage, ordered headers, duplicate headers/IDs, references and data shape before any destination clear. Preserve full backup. If a later write fails, mark import state uncertain and require verified restore/reconciliation; do not claim atomicity. | Failure injection at every table boundary and audit write; prove preflight leaves destination unchanged; prove recovery instructions identify exact backup and completed tables. |
| SI-D08 PMO snapshot committed total | Add committed cost to the canonical Executive/portfolio summary after SI-D01 financial mapping is resolved. | Use one finance aggregation source, permission-gated; distinguish unavailable from zero. Do not derive committed values from procurement unless a business rule explicitly authorizes it. | Project and portfolio aggregation tests; permission-denied output tests; snapshot parity with canonical finance rows. |
| SI-D09 Progress method enum alias | Canonicalize on Approved Activity Weights; continue to accept Approved Task Weights as a legacy read alias. | Normalize at API boundary for comparison/calculation; preserve existing stored values until separately approved migration. | Tests for both labels produce identical calculations and do not cause spurious method-change recalculation. |
| SI-D10 Quantity-Based UI progress parity | Expose server-derived effective Task progress and effective weight to Gantt/Overview; do not persist derived values into Task.Actual_Progress. | Reuse the authoritative roll-up calculation output or a shared pure helper; preserve raw persisted progress and explain quantity-derived display. | Quantity-based tests where raw progress differs from quantity ratio; zero-basis fallback parity tests across engine, Gantt and Overview. |
| SI-D11 strict Task parent chain | Enforce Project → Module → Activity → Task. Every Task requires an active Activity under its referenced Module; blank Sub_WBS_ID is an orphan, not a direct Module Task. Module and Activity may each be progress-bearing leaves when childless. | No automatic reparenting, deletion, archive, schema migration, or live-data mutation. Preserve invalid legacy rows and surface them as diagnostics with zero valid assigned/earned weight until explicitly reconciled. | Tests for blank, missing, archived, cross-Project and mismatched Activity parents; Task save/quick-update/restore/log/import enforcement; leaf progress and consistent roll-up/Gantt/Overview/export classification. |
| SI-D12 Project snapshot zero-value fallback | Use portfolio summary only when the requested snapshot scope is portfolio-wide. For a selected project, retain its own matched values even when budget and actual are both zero. | Remove the project-zero-to-portfolio fallback; distinguish missing project row from legitimate zero values. | Regression: selected project with zero budget/actual while another visible project has nonzero totals; project snapshot must remain zero; portfolio snapshot must aggregate. |
| SI-D13 Composite endpoint module permissions | Define a source-module permission matrix for each composite endpoint and enforce it server-side. Default proposal: require every source module's view permission; do not infer permission from Projects.view or privileged role alone. | Apply consistent gates to Executive Dashboard, Alerts, Schedule Risk, Cross-Module Work, Project Overview, Escalations and Snapshot/Digest paths. If aggregate-only exceptions are needed, explicitly define safe fields and prohibit raw names/details. | Negative authorization tests for each source module and composite endpoint; test both project-assigned and global viewers; verify no detail/count leakage through downstream digest/snapshot APIs. |

## 3. Cross-cutting mutation and recovery controls

1. **No multi-sheet atomicity claim.** Apps Script locks serialize cooperating script paths; they do not make multiple Sheets writes transactional.
2. **Preflight before mutation.** Validate IDs, project ownership, hierarchy references, headers, required fields and permission scopes before the first write.
3. **Stage markers.** Record operation ID, target IDs, before/after snapshots or hashes, completed stages and failure stage in an audit/recovery journal where approved.
4. **Uncertain state is explicit.** A partial failure must return/record an uncertain outcome and block blind retries where duplicate or conflicting writes are possible.
5. **Read-only reconciliation first.** Produce discrepancy reports before any repair. Never automatically pick a winner between conflicting persisted representations.
6. **Backup is not rollback.** A backup copy is a recovery source only after it is verified and an authorized restore procedure is executed.
7. **Preserve history.** Do not delete legacy columns, IDs, Progress Logs, audit events, baseline snapshots or prior status evidence as part of a compatibility fix.
8. **Permission checks are server-side.** UI hiding and role labels do not substitute for endpoint authorization.

## 4. Approved implementation sequence

1. Resolve SI-D01 canonical Procurement/Financial mapping and identity; this gates SI-D08.
2. Approve the module permission matrix and remediate SI-D03/SI-D13 together, including downstream endpoints.
3. Resolve SI-D02 progress ownership and SI-D09 enum alias; then align SI-D10/SI-D11 consumers with the agreed contract.
4. Correct SI-D04 Weekly Report mapping across write/read/edit/print/export.
5. Implement SI-D05 dependency reconciliation and SI-D06 archive/restore policy.
6. Design and test SI-D07 import preflight/recovery independently of live import.
7. Correct SI-D12 project/portfolio snapshot scope.
8. Run source-level regression suites; only then schedule the user-reserved runtime/browser/live Sheets acceptance stage.

This sequence is approved as the WP-SI01 implementation order. It does not change the six-work-package programme or authorize a new work package. The source-only and test work may proceed on the approved branch; live data, schema/header and release actions remain separately gated.

## 5. WP-SI01 exit evidence checklist

WP-SI01 may be considered for closure only when all are true:

- [ ] All source-owned tabs have a reader/writer/consumer inventory and known external/manual-use uncertainties.
- [ ] SI-D01–SI-D13 each have an owner, disposition, dependency, severity rationale and approval boundary.
- [ ] Canonical field/identity proposals exist for Procurement, Financial and Weekly Reports.
- [ ] Progress ownership, method enum, quantity-derived display and orphan treatment are defined as one calculation contract.
- [ ] Composite endpoint permission matrix is complete, including explicit handling of aggregate-only exceptions.
- [ ] Mutation/recovery procedures exist for dependencies, Progress Log apply, archive/reparent, user multi-tab operations, import and snapshot capture.
- [ ] Schema v2 CI evidence is linked and accurately scoped; no unsupported runtime/live claims.
- [ ] User approval is captured for any policy or schema change before implementation.
- [ ] Final WP-SI01 exit decision is documented. WP-SI02 remains Not Started until that decision.

## 6. Explicit exclusions

No live Google Sheets inspection or mutation, Google identity/role test, Apps Script runtime, browser acceptance, end-to-end operational test, deployment, import, Start Fresh, destructive test, merge or main-branch change is included. These remain reserved for the user's final acceptance stage.


## 7. Expanded composite endpoint authorization matrix — proposal

This is the approved permission policy matrix. "Current guard" describes source code; "required policy" is the target implementation contract.

| Endpoint / surface | Current guard | Data returned or consumed | Required policy decision |
|---|---|---|---|
| Executive Dashboard | Projects.view + assignment; Finance and Procurement individually gated | Projects, workload allocations incl. employee names/project lists, finance and procurement | Require Team_Workload.view before employee-level allocation detail; preserve existing Finance/Procurement gates. Decide whether safe aggregate counts may remain visible without detail. |
| Alert Thresholds | Privileged management role + Projects.view + assignment | Workload, Finance, Procurement alert details/counts | Enforce Team_Workload.view, Financial_Monitoring.view and Procurement_Logistics.view; do not leak counts derived from denied modules. |
| Schedule Risk | Privileged management role + Projects.view + assignment | WBS Tasks, Milestones, Deliverables, Permits | Define explicit cross-module read permission for each source or return only an approved restricted aggregate. |
| Cross-Module Work | Privileged management role + Projects.view + assignment | WBS Tasks, Milestones, Deliverables, Permits incl. owner/status/date/progress | Same source-module gates as Schedule Risk; no raw detail/count leakage when denied. |
| Project Overview | Projects.view + assignment | WBS, Deliverables, Risks, Issues, Milestones, Weekly Report narratives | Gate each detailed source section; Weekly Reports.view must control weekly narrative fields. |
| Portfolio | Portfolio.view + project scope; Finance/Procurement separately gated | Project rows plus aggregate KPIs from Milestones, Risks, Issues, Deliverables, Permits, Approvals, Workload | Decide whether Portfolio.view explicitly grants only aggregate KPI values for these modules. If yes, specify safe aggregate fields; keep employee-level or record-level details behind source permission. |
| Project Reference Names | Authentication + project assignment | Project/WBS/Activity names and Team_Workload employee IDs/names | Require Team_Workload.view for employee lookup; define minimum reference fields and whether WBS names are covered by the calling module's permission. |
| Client Presentation Scope Options | Privileged role + Projects.view + assignment | WBS labels/progress; Permit/Milestone/Deliverable/Risk counts; deck metadata | Gate each source section or approve a restricted aggregate-only selection UI. |
| Client Presentation Generation | Privileged role + Projects.edit + assignment | WBS/Task, Permit, Milestone, Deliverable, Risk and Issue data included in deck fact packet | Define a separate presentation-export permission contract; source module view alone may not be sufficient for external disclosure. Require source-module permission and explicit export/disclosure entitlement for each selected section. |
| Project Module Reports | Selected module.view + project scope | Selected module rows; Team Member Progress Log additionally submitter-filtered | Existing control is the reference pattern; retain and test. |
| WBS Schedule / Gantt / Progress / Team Workload | Primary purpose module view + project scope | Their primary module records, with supporting references | Confirm supporting reference fields are minimum necessary; no blanket additional gate unless they expose another module's protected details. |
| Published Client Deck by Token | Public bearer token; 32-hex format and PUBLISHED status | Published deck JSON | Intentional public exception. Preserve token secrecy, publish/archive status checks and explicit user-approved content selection. Include token revocation and external-disclosure tests. |

**Approved default rule:** primary-purpose module permission does not grant unrestricted access to another module's source data. Require the source-module view permission for cross-module detail and derived counts/alerts. No aggregate-only exception is implied by Portfolio.view; any exception requires a separately documented field allowlist and explicit approval. Client Presentation generation additionally requires source-module view permission and a distinct, explicit external-disclosure entitlement; privileged role or Projects.edit alone is insufficient. Until that entitlement is defined and implemented, deny source sections lacking the required authorization.

Add negative tests per source module and endpoint, including downstream Digest, Escalations and Snapshot paths. Test project-assigned and global viewers, and assert that denied source modules leak neither records nor derived counts/alerts.


## 8. Task permission key — resolved source contract

The canonical permission module is now `Task` throughout Security.gs, Code.gs and the WBS regression fixture. SI-D14 is closed as a source key mismatch. The remaining deployment dependency is inspection and controlled migration of any deployed Role_Permissions rows still keyed under the former name; no live workbook was touched. Regression must cover all six roles and the UI capability flags.


## Canonical Task permission key adopted — 2026-12-19

The permission catalogue, role ceilings, Management view policy, Task server authorization and Task UI capability checks now use **Task** as the single canonical module key. The prior SI-D14 key mismatch is resolved in source; SI-D14 is closed as a code-contract defect, while regression validation remains pending. The defect register returns to **13 open findings: 1 Critical, 6 High, 5 Medium, 1 Low**.

Important deployment boundary: no live Google Sheet was inspected or changed. Existing Role_Permissions rows in any deployed workbook may still use the former module key. Those rows would not match the new canonical key and could cause their per-action restrictions to be ignored in favor of role ceilings. Before deployment, inspect the actual rows and perform a controlled, backed-up data-key migration (or confirm no legacy rows exist). Do not assume this repository source change migrated any workbook.


## 9. Approval record — 2026-12-19

The user explicitly approved adoption of this plan as the implementation baseline. Approval covers the decisions, sequencing, source-level corrections, compatibility adapters and regression requirements in Sections 2–4 and 7. It does **not** waive the explicit boundaries above: no destructive physical schema/header changes, no historical data rewrite, no live Sheets access or mutation, no deployment, no merge, and no paid services. SI-D01 remains first in sequence and is governed by the field classification and identity rules in `WP-SI01_SI-D01_CANONICAL_MAPPING.md`.

## 10. Current execution checkpoint

- WP-SI01: In Progress.
- SI-D14: source contract closed; all-role regression evidence and deployed permission-row compatibility remain outstanding.
- SI-D01: first implementation target; canonical/legacy field classification is documented separately. Ambiguous semantics remain unmapped and must not be guessed.
- WP-SI02–WP-SI06: Not Started; do not begin until WP-SI01 exit is formally recorded.

## 11. SI-D01 source adapter implementation checkpoint — 2026-12-19

The first source-only implementation slice is complete and CI-verified, but SI-D01 remains open. The Code.gs adapter detects physical headers, normalizes approved legacy read aliases, supports Financial_Record_ID as a physical identity fallback, rejects duplicate/conflicting identities, and fails closed when a write contains nonblank canonical fields without a safe physical destination. It does not alter headers or historical data. Regression coverage is in tests/phase10_schema_adapter.test.js; Database Schema Regression #29/#30 and WBS Leaf Regression #113 passed. Remaining work: schema-aware UI handling, discrepancy reporting, broader canonical/mixed-schema CRUD tests, and all affected finance/procurement consumer parity. See WP-SI01_SI-D01_CANONICAL_MAPPING.md for field-level rules.

## 12. SI-D01 schema-aware UI and regression checkpoint — 2026-12-19

The Phase 10 API now reports whether the physical Procurement and Financial header layouts can persist the complete form contract. When incompatible, the UI warns the user and hides create/edit forms and Edit actions; view and permitted delete remain. This is a safety control, not a migration. Database Schema Regression #31–#33 and WBS Leaf Regression #114–#116 passed. SI-D01 remains open pending discrepancy reporting, mixed-schema reconciliation and broader downstream consumer parity.


## SI-D01 fail-closed UI and compatibility refinement — 2026-12-19 08:14 UTC

- Refined the server-side schema capability calculation so optional WBS association and Financial line-item description columns do not unnecessarily disable create/edit. The actual write adapter still rejects any nonblank field without an approved physical destination before writing.
- Changed the Procurement/Financial UI fallback to **fail closed** when the schema compatibility report is missing or unavailable. Previously, a missing report could default the UI to write-enabled; that unsafe fallback is removed.
- Added regression assertions for optional-field treatment and missing-report fail-closed behavior.
- CI passed: Database Schema Regression #34 and #35; WBS Leaf Regression #117 and #118. #35 ran against current branch HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a`; #118 validated the UI commit `8194d853cc0d828c2e8596041c4d2afb729833ad`.
- The earlier SI-D01 UI safeguard remains: legacy schema create/edit and row Edit are disabled when required canonical fields cannot be safely stored; view and permission-authorized delete remain available.
- Still open: read-only alias-conflict and duplicate-identity discrepancy reporting; expanded canonical-only, legacy-only and mixed-schema CRUD round-trip tests; cross-module finance/procurement consumer parity; confirmation of actual sample workbook headers for every optional field. No live spreadsheet or deployment test occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a` (2026-12-19T08:14:18Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 986 commits ahead / 0 behind. No open PR was present at verification. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No merge, deployment, live Sheets change, schema migration or paid service was used.


## SI-D01 read-only discrepancy diagnostics — 2026-12-19 08:15 UTC

Implemented:
- Added a pure, read-only project-scoped diagnostics builder for approved canonical/legacy alias conflicts, conflicting Financial identity values, and duplicate identity groups.
- The Procurement/Financial data API now returns separate `schemaDiagnostics` for each module. Diagnostics include counts and a bounded list of examples; they do not select a winning value or mutate records.
- Both module panels surface a reconciliation warning when discrepancies are detected. The warning explicitly states that no values were automatically changed.
- Added regression coverage for alias conflicts, conflicting IDs, duplicate IDs, project scoping, and non-mutation.
- CI passed: Database Schema Regression #36 and #37; WBS Leaf Regression #119 and #120. #37 validated HEAD `091f73d8616df163031f01cbb6383bc5167537b2`; #120 validated UI commit `4399e9d9b764853d4f45413dd2be0b4a3d187616`.

Remaining SI-D01 work: expanded canonical-only / legacy-only / mixed-schema CRUD round trips, broader duplicate identity coverage for all record types, consumer parity review across dashboards/reports/exports, and a documented read-only reconciliation output that can be reviewed before any future migration. This is not SI-D01 closure.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `091f73d8616df163031f01cbb6383bc5167537b2` (2026-12-19T08:15:46Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 998 commits ahead / 0 behind; no open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No live Sheets read/write, physical schema change, deployment, merge, or paid service.


## SI-D01 mixed-schema alias synchronization — 2026-12-19 08:16 UTC

A source review identified a mixed-schema edge case: when both a canonical column and its approved legacy alias exist, writing only the canonical column could leave the legacy mirror stale and cause a new read conflict. The adapter now synchronizes both physical columns for approved aliases when both are present. Existing conflicting values are still rejected before the update; no value is selected or overwritten automatically during conflict handling.

Regression tests cover:
- Mixed-schema Financial writes synchronizing canonical and legacy columns for the approved aliases.
- Pre-existing alias conflicts blocking the write.
- Existing legacy-only normalization and unmapped-field fail-closed behavior.

CI passed: Database Schema Regression #38 and #39; WBS Leaf Regression #121. #39 validated test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; #121 validated implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`.

Remaining: full CRUD round-trip coverage, schema-wide consumers, and review of optional legacy columns. SI-D01 remains In Progress. No live Sheets test or data/schema mutation occurred.

Verified checkpoint: approved branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`; regression-test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; base main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; branch comparison remains 998 ahead / 0 behind before this documentation checkpoint. No open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 downstream consumer parity checkpoint — 2026-12-19 08:20 UTC

Implemented on the approved branch:
- Phase 12 safe row retrieval now detects Procurement and Financial tabs and applies the canonical read projection while retaining physical legacy fields. This covers scoped CSV exports without removing historical columns.
- Phase 14 safe row retrieval now applies the same canonical projection, so financial alert/burn calculations can consume approved legacy aliases and canonical-only records consistently.
- Project module reports now normalize Phase 10 rows before returning them, while preserving the original physical fields for historical report visibility.
- Portfolio financial aggregation now prefers canonical `Budget_Amount` / `Actual_Spend`, falls back to approved legacy `Approved_Budget` / `Actual_Expenditure`, and distinguishes an explicit zero from a missing canonical value.
- Added source regression coverage for Phase 12/14/report normalization and canonical-first portfolio totals.

CI passed:
- Database Schema Regression #40 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.
- Database Schema Regression #41 on test commit `0a165014d3869a4545fc98600a0c4413b05333bb`.
- WBS Leaf Regression #122 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.

Important mapping boundary: legacy `Logistics_Status` and canonical `Delivery_Status` remain separate because the approved mapping explicitly says they are not equivalent. Legacy manufacturing/logistics status fields, staged procurement quantities, and legacy financial-only fields are not collapsed into canonical fields. The adapter continues to preserve raw physical fields and does not infer equivalence.

Remaining SI-D01: add deeper runtime-style CRUD round-trip tests for canonical-only, legacy-only and mixed schemas; audit all remaining Phase 10 field consumers and UI displays; review the portfolio procurement status KPI so it does not imply a false equivalence; prepare a read-only discrepancy export/reconciliation artifact. No live Sheets test, physical schema/data change, deployment, merge or paid service occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`; test commit `0a165014d3869a4545fc98600a0c4413b05333bb`; both database regression runs and WBS run passed. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 continuation checkpoint — 2026-12-19 (latest; supersedes earlier SI-D01 next-action notes)

**Scope and controls**
- Continued only WP-SI01 / SI-D01 on the approved branch `pms-modernization/workspace-actions-and-compact-forms`.
- Starting HEAD for this continuation: `b3a9bb718a28e3ea02598fc1035d022074a7a2d7`.
- No new branch, PR, merge, deployment, paid service, live Google Sheets read/write, physical schema change, or production operation.

**Implementation**
1. Corrected procurement status semantics across the server summary, PMO alerts, and Procurement panel. Missing `Delivery_Status` is now counted as unclassified rather than silently treated as Pending. `Logistics_Status` remains a separate operational field and produces a separate logistics-delay signal; it is never mapped to `Delivery_Status`.
2. The Procurement panel now displays Delivery Status and Logistics Status in separate columns. Its summary separately reports open deliveries, records without a delivery status, and logistics delays.
3. Added canonical-only, legacy-only, and mixed-schema round-trip regression coverage for Financial and Procurement adapters. Tests cover valid zero values, physical legacy field preservation, stage quantities, approved alias mirroring, unsupported-field fail-closed behavior, duplicate Procurement identities, and project-scoped diagnostics.
4. Added a permission-scoped, read-only Phase 10 reconciliation CSV API. The artifact contains project/tab/row references, issue types, identity-column names, field names, and recommended actions. It deliberately excludes cell values and financial amounts; it does not write a file or modify records.

**Verification**
- Database Schema Regression #45 passed on source implementation commit `c0508a31f59593848f93aa178be488060c402fd2`.
- WBS Leaf Regression #126 passed on the same source implementation commit.
- Database Schema Regression #46 passed on test commit `2ffa5fc061a8b9dad57f586bce8faa789c25e132`; 32 tests passed, 0 failed.
- The reconciliation export tests confirm project scoping, CSV escaping, permission checks, and omission of sample sensitive identity values from the export rows.
- These are GitHub automated source/regression checks. They are not Apps Script runtime, browser, live Google Sheets, or operational acceptance tests.

**Current disposition**
- SI-D01 remains **In Progress**; do not start SI-D02.
- WP-SI01 remains **In Progress**; WP-SI02–WP-SI06 remain **Not Started**.
- Remaining SI-D01 work: inspect all remaining UI/server consumers against the actual sample workbook header set; validate API/adapter create-read-update-delete orchestration through isolated runtime-style mocks (not live Sheets); decide whether to add a user-facing download control for the redacted reconciliation CSV; complete final security review of diagnostics/export permissions and bounded output.
- The repository sample workbook is not evidence of the current live workbook schema. No claim is made that the actual live spreadsheet has these headers.
- Preserve all existing project IDs, physical headers, stage-specific quantities, financial-only fields, and distinct status meanings. Do not automatically reconcile, migrate, backfill, rename, or append headers.

**Latest known source/test commit:** `2ffa5fc061a8b9dad57f586bce8faa789c25e132` (2026-12-19). Subsequent commits in this documentation update sequence only update tracking/handoff documents. Recheck the actual branch HEAD and CI before the next implementation step.


## SI-D01 continuation checkpoint — sample workbook alignment and read-only presentation (2026-12-19)

### Sample workbook header inspection (actual uploaded file)
Inspected `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` from its workbook bytes, not inferred from prior notes.
- Physical WBS tab names in the workbook are `Module`, `Activity`, and `Task`; source `DB_CONFIG.TABS` maps `MAIN_WBS` → `Module`, `SUB_WBS` → `Activity`, and `ACTIVITIES` → `Task`. The workbook has no separate `Main_WBS`, `Sub_WBS`, or `Activities_Schedule` tabs.
- The Phase 10 sample `Procurement_Logistics` tab has 17 physical headers: `Procurement_ID`, `Project_ID`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Item_Description`, `Item_Category`, `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, `Expected_Delivery_Date`, `Actual_Delivery_Date`, `Logistics_Status`, `Remarks`.
- The Phase 10 sample `Financial_Monitoring` tab has 12 physical headers: `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.
- Both Phase 10 sample tabs contain header rows but zero non-empty data rows. This validates the sample's header contract only; it is not evidence of the current live Google Sheet schema or its data.

### Source/UI changes
1. Phase 10 write compatibility now returns the exact available physical headers as read-only metadata; it does not add, rename, or mutate columns.
2. Procurement read view now derives columns from the physical headers. For the sample legacy schema it displays the staged required/ordered/delivered/outstanding quantities, manufacturing status, expected/actual delivery dates, and logistics status. It does not fabricate a single `Quantity`, `Unit_Cost`, `Total_Cost`, or `Delivery_Status` value.
3. Financial read view now displays physical legacy fields when present, including remaining budget, forecast cost, stored cost variance, payment milestone, and payment status. Calculated Budget − Actual variance is labeled separately from stored `Cost_Variance`.
4. Procurement summary now states that delivery status is not in the schema when the physical `Delivery_Status` header is absent. It does not count every row as a missing delivery status. `Logistics_Status` remains independent.
5. Added a user-facing **Download Redacted Reconciliation CSV** control. The export remains permission-scoped to both Procurement and Financial Monitoring view access, project-scoped, metadata-only, and read-only. It omits record IDs and cell values/financial amounts, exports at most 50 examples per issue type, and returns truncation metadata with a user notice.

### Test coverage and CI
- Added isolated mocked API create → update → delete round-trip tests for both canonical Procurement and Financial schemas.
- Added cross-project update rejection coverage.
- Added tests proving the sample legacy physical schemas reject both create and update attempts before any row write or audit event, because required canonical fields are not physically supported.
- Added sample-header contract and schema-driven UI tests, including distinct delivery/logistics status handling and redacted CSV download/truncation tests.
- Database Schema Regression #55 passed on test commit `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`: 39 tests passed, 0 failed.
- WBS Leaf Regression #134 passed on UI/source commit `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`.
- Source change commits in this checkpoint: compatibility header metadata `8ff4992bbff902babc0983f63d35f0fc697f57dd`; physical-header Procurement table `8ae30db3da33e49d57bbd6cf5f2b0ff9d19d4538`; physical-header Financial table `ff666bb4f4eb64e731d65bc940bfb499fe4a60a9`; status-schema semantics `c1ef0e934d673dab565c03854b07b121620a84af`; reconciliation export truncation metadata `37d3744589d55a5d61e0133d69d729d6e2d1cc05`; CSV download UI `d5e30f7c9b233780e8eefb4915262f235d0f92f6`; delivery-status blank-state refinement `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`; final tests `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`.

### Current disposition and controls
- SI-D01 remains **In Progress**. WP-SI01 remains **In Progress**. Do not start SI-D02.
- Approved branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- No merge, deployment, paid service, live Google Sheets read/write, browser acceptance test, schema migration, data migration, automatic reconciliation, or physical header changes were performed.
- Continue next with API permission/identity/transaction consistency review, adapter edge cases against the sample's physical fields, and audit remaining direct Phase 10 consumer reads. Do not infer semantics for stage quantities or map `Logistics_Status` to `Delivery_Status`.


## SI-D01 continuation checkpoint — Phase 10 CRUD/audit consistency and authorization (2026-12-19)

### Source-level integrity changes
- Added `withPhase10MutationLock_` so Procurement/Financial create, update, and delete serialize the identity read, primary row mutation, and audit write under one Apps Script script lock. Database write helpers detect an already-held lock and do not release the caller's lock.
- The project-scoped Procurement/Financial read API and redacted reconciliation export use the same lock so they do not observe an intermediate Phase 10 mutation while its audit write/compensation is in progress.
- Create: if audit insertion fails after the data row is inserted, the code attempts to delete the just-created row by its physical identity. If rollback cannot be confirmed, it raises an explicit manual-reconciliation error.
- Update: captures the prior values only for the physical columns being changed. If audit insertion fails, it attempts to restore those columns; unrelated columns/formulas remain untouched. Rollback uncertainty is surfaced explicitly.
- Delete: captures the original row values and formulas, deletes under the lock, and restores the row at its original position if audit insertion fails. The restoration helper rewrites the original formulas after values. Rollback uncertainty is surfaced explicitly.
- These are lock-serialized operations with compensating rollback, not a claim of an ACID transaction across Google Sheets. Manual/external edits outside the Apps Script lock are not serialized by this mechanism.
- Save endpoints now authorize create/edit permission before looking up a supplied record ID. Unauthorized callers cannot use the endpoint to distinguish an existing ID from a missing one. Project ownership is still checked after the authorized lookup and before mutation.
- Delete endpoints already authorize before identity lookup and now use the same serialized/compensating mutation path.

### Regression evidence
- Isolated canonical-schema mocked API tests exercise Procurement and Financial create → update → delete, verify lock ownership remains held through audit writes, and verify lock release afterward.
- Failure-injection tests verify create rollback, update rollback, delete restoration, and formula restoration when audit insertion fails.
- Cross-project update protection and permission-before-identity-lookup behavior are tested.
- Sample legacy physical schemas still reject create and update before any physical write or audit event.
- Database Schema Regression #66 passed on commit `5f6b576c5698a7981d46d814d406723c038b6794`: 43 tests passed, 0 failed.
- WBS Leaf Regression #138 passed on commit `fdb0a3563df79393e57d5de15b9648ddaad705cf`.
- The previous unsuccessful CI attempts were test harness/expectation issues during development; the current head's database and WBS runs are green.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. Do not start SI-D02.
- Continue with a final source audit of other Phase 10 read consumers and review compensation edge cases (especially a failure after the primary write but before audit insertion). No live Google Sheets validation, browser acceptance, deployment, merge, or physical schema/data change was performed.
- Current working branch remains `pms-modernization/workspace-actions-and-compact-forms`; do not create another branch.


## SI-D01 continuation checkpoint — downstream consumer lock coverage (2026-12-19)

### Remaining Phase 10 consumer audit completed
A repository-wide source scan of `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `Presentation.html`, and `index.html` found no remaining `Schedule_Activities` references. All WBS schedule references use the current `Task` tab configuration.
- Portfolio dashboard reads Procurement and Financial records together under one Phase 10 read lock and normalizes both before aggregation.
- Executive dashboard, Phase 12 CSV export, and Phase 14 alerts use the safe Phase 11/12/14 readers; those readers now take the Phase 10 lock when the requested tab is Procurement or Financial Monitoring.
- The project module report now locks its Procurement/Financial read and normalizes the physical rows before returning report data.
- The project-scoped Procurement/Financial UI read and redacted reconciliation export were already locked in the prior checkpoint.
- The Phase 10 safe sheet reader also uses the lock for all downstream callers.
- All inspected Phase 10 downstream consumers use canonical normalization with original physical fields preserved. `Logistics_Status` remains separate from `Delivery_Status`; legacy stage quantities and financial-only fields are not reinterpreted.

### Transaction and authorization review
- The CRUD lock spans identity lookup, permission/project checks, physical mutation, and audit write.
- Reads that can observe Phase 10 records now share the lock, including the portfolio dashboard and project report.
- Save permission checks precede identity lookup; cross-project ownership checks remain before mutation.
- Create/update/delete audit-failure compensation remains best-effort with explicit error reporting if rollback cannot be confirmed. This is not an ACID transaction and does not serialize manual/external edits made outside the Apps Script lock.

### Latest verification
- Database Schema Regression #72 passed on source commit `3b34fc4675a92d667f67d7d15f347359108cdfa3`: 44 tests passed, 0 failed.
- WBS Leaf Regression #141 passed on the same source commit.
- Test coverage includes canonical/legacy/mixed adapter round trips, sample workbook write rejection, isolated CRUD round trips, lock ownership, audit-failure rollback and formula restoration, authorization-before-lookup, cross-project rejection, downstream consumer locking, and redacted reconciliation export.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. SI-D02–SI-D06 remain **Not Started**.
- Remaining SI-D01 work is acceptance/evidence review of the source-level safeguards and a final check of reconciliation export limits/permissions. No live spreadsheet, browser, or production acceptance was performed; no schema/data changes, merge, deployment, or paid service occurred.
- Continue on the existing single branch `pms-modernization/workspace-actions-and-compact-forms` only.

## Execution checkpoint — SI-D01 source closeout and SI-D03/SI-D13 start (2026-12-19 09:15 UTC)

### SI-D01
Source-level implementation is complete under the approved adapter boundary. Canonical/legacy/mixed mapping, identity handling, fail-closed legacy form behavior, consumer normalization, redacted reconciliation, formula-safe CSV, lock/compensation paths and primary-write exception recovery are implemented and regression-checked. Unmapped semantic fields remain intentionally unmapped. Live Sheets/runtime/browser acceptance and physical schema migration remain excluded.

### SI-D03 and SI-D13
Implementation has started on the same approved branch:
- SI-D03 now checks `Team_Workload.view`, `Financial_Monitoring.view` and `Procurement_Logistics.view` before Alert Thresholds reads.
- SI-D13 now uses a shared source-module permission guard across composite Project Overview, Portfolio, Executive Dashboard, Schedule Risk, Cross-Module Work, Project Reference Names and Escalations endpoints.
- Restricted financial/procurement dashboard values are represented as null/Restricted, not zero.
- Client presentation now has a dedicated `Client_Presentation_Export` permission. It is denied by default for every role, including Administrator, until explicit `Can_View` and `Can_Export` grants exist in `Role_Permissions`. Generation also checks source permissions for the selected presentation scope. No live permission rows were changed.
- Composite Permission Regression #3 passed 7/7; Database Schema Regression #82 passed 48/48; WBS Leaf Regression #148 passed 93/93.

### Remaining work before SI-D03/SI-D13 closure
- Add negative integration tests proving denied source permissions stop Alerts, Escalations, Digest and Snapshot paths before data reads.
- Verify restricted KPI/section rendering in the UI and add any missing unavailable-state labels.
- Confirm the external-disclosure grant workflow is documented; keep all presentation export grants unset until the user explicitly chooses authorized roles.

**Current work order:** Continue SI-D03 and SI-D13 together. Do not start SI-D02 until the approved sequence reaches it. WP-SI01 remains In Progress.

## Execution checkpoint — SI-D01/SI-D02/SI-D03/SI-D09/SI-D13 source completion (2026-12-19 09:30 UTC)

The source-level implementation for SI-D01, SI-D02, SI-D03, SI-D09 and SI-D13 is complete under the approved decisions. Supporting evidence:
- `WP-SI01_SI-D01_CANONICAL_MAPPING.md`
- `WP-SI01_SI-D02_PROGRESS_OWNERSHIP.md`
- `WP-SI01_SI-D09_PROGRESS_METHOD_ALIAS.md`
- `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`

Key outcomes: Project overall progress is derived/read-only in the Project Register; the Task/Activity progress method alias is canonicalized without rewriting existing rows; source-module permissions are enforced across the composite endpoint matrix and downstream Digest/Escalation/Snapshot paths; external client presentation requires a separate default-deny `Client_Presentation_Export` permission.

Latest passing CI: Composite Permission #12 (15/15), Project Progress Integrity #7 (11/11), Database Schema #91 (48/48), WBS Leaf #161 (93/93).

**Next approved sequence:** SI-D10 and SI-D11 together. SI-D04/SI-D12 and SI-D05–SI-D08 remain later in the approved order. Do not start them out of sequence. WP-SI01 remains In Progress; live Sheets/runtime/browser acceptance and schema migrations remain excluded.

## Execution checkpoint — SI-D10 / SI-D11 source-level closeout (2026-12-19 09:43 UTC)

SI-D10 and SI-D11 are now **Source-level implementation complete** under the approved decisions. Detailed implementation and regression evidence: `WP-SI01_SI-D10_SI-D11_PROGRESS_CONSUMER_PARITY.md`.

- One shared read-only progress projection supplies effective Task progress and assigned project weights to Project Overview and Gantt.
- The projection reuses the roll-up engine's effective progress/weight helpers, including quantity/duration basis and minimum-one fallback. No derived progress or weight is persisted.
- Project Overview and Gantt use the strict Task parent-chain validator. Every Task requires an active Activity under its Module; blank or invalid parent chains are visible only as diagnostics and excluded from valid weighting.
- Immutable baseline JSON remains raw source data; no projection fields or integrity diagnostics are stored in baseline snapshots.

Passing CI at source/test HEAD `046d98cc73e4ef2af821834fb6b838e360d4543f`: WBS Leaf #184 (95/95), WBS Consumer Parity #2 (102/102), Project Progress Integrity #27 (11/11), Database Schema #105 (48/48), Composite Permission #22 (15/15).

**Next approved sequence:** SI-D04 — Weekly Report canonical/legacy field mapping. After SI-D04, continue the approved order; do not jump to SI-D05–SI-D08 or SI-D12. WP-SI01 remains In Progress. Live Sheets/runtime/browser acceptance, physical schema migration, deployment and merge remain excluded.

## Execution checkpoint — SI-D10 / SI-D11 source completion (2026-12-19 10:05 UTC)

SI-D10 and SI-D11 are source-level complete. The WBS roll-up engine, Project Overview and Gantt now share effective Task progress, weight-basis and Task parent-chain validation. Quantity-derived progress is projected only; raw Task.Actual_Progress is preserved. Orphan Tasks are excluded from valid progress and exposed separately in Gantt/Overview diagnostics; no automatic repair or re-parenting occurs.

Evidence: `WP-SI01_SI-D10_EFFECTIVE_PROGRESS_PARITY.md` and `WP-SI01_SI-D11_ORPHAN_TASK_PARENT_CHAIN.md`.

Latest passing CI: WBS Consumer Parity #6 (103/103), Project Progress Integrity #28 (12/12), Database Schema #106 (49/49), Composite Permission #25 (16/16).

**Next approved sequence:** SI-D05, SI-D06, SI-D07 and SI-D08 together. SI-D04 and SI-D12 remain the final sequence. Do not skip ahead. WP-SI01 remains In Progress; live Sheets/runtime/browser acceptance and schema migrations remain excluded.

## Execution checkpoint — SI-D04 source-level closeout (2026-12-19 09:50 UTC)

SI-D04 is **Source-level implementation complete**. See `WP-SI01_SI-D04_WEEKLY_REPORT_CANONICAL_MAPPING.md`.

The Weekly Report server write path accepts legacy request aliases but writes canonical fields only. A shared canonical-first dual-read adapter is applied to the Weekly Reports API and Project Overview narrative source. UI submit, list/cards, edit, Project Overview, print and CSV export use canonical fields. Existing alias columns and historical values remain unchanged; no physical schema or historical data migration occurred. Pending Activities remains distinct from Next Steps.

Passing CI at source/test checkpoint `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`: Weekly Report Contract #5 (5/5), WBS Leaf #189 (95/95), WBS Consumer Parity #8 (102/102), Project Progress Integrity #33 (11/11), Database Schema #109 (48/48), Composite Permission #27 (15/15).

**Superseding prior handoff notes:** The next approved work is **SI-D05 and SI-D06 together**, matching Section 4, step 5 of this plan. Do not bundle SI-D07/SI-D08 into the same slice; do not defer SI-D04, which is now complete. SI-D07 and SI-D12 remain later in the documented order. SI-D08 remains open and must be handled without bypassing its SI-D01 dependency. WP-SI01 remains In Progress. Runtime/browser/live Sheets acceptance, physical schema migration, deployment and merge remain excluded.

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

## Execution checkpoint — SI-D05 / SI-D06 complete (2026-12-19)

SI-D05 and SI-D06 are now **Source-level implementation complete** under the approved plan. See:
- `WP-SI01_SI-D05_DEPENDENCY_RECONCILIATION.md`
- `WP-SI01_SI-D06_PROJECT_ARCHIVE_RESTORE_STATUS.md`

Validation at source/test checkpoint `9d10ef5b3cf7f1bc7801be3f9cc9fb0f3d7baf81`: Project Progress Integrity 12/12; WBS Leaf 95/95; WBS Consumer Parity 103/103; Database Schema 49/49; Weekly Report Contract 5/5; Composite Permission 16/16; Dependency and Archive Recovery 9/9. Total 289 passed, 0 failed.

**Remaining findings:** SI-D07, SI-D08 and SI-D12 — 3 Medium, 0 Critical/High. SI-D08's SI-D01 dependency is now resolved, but SI-D08 remains Not Started.

**Next approved sequence:** SI-D07 only. Continue to defer SI-D08 and SI-D12 until the approved sequence reaches them. WP-SI01 remains In Progress. Live/runtime/browser acceptance, physical schema migration, deployment, merge and paid services remain excluded.

## 13. SI-D07 source-level closeout — 2026-12-19 10:43 UTC

SI-D07 is **Source-level implementation complete**. Evidence: `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

The importer now performs read-only 25-table preflight, strict ordered-header and formula checks, duplicate identifier and cross-table reference validation, unknown source-tab classification, full backup before mutation, ScriptLock serialization, sequential table journaling and explicit uncertain-state reporting. It excludes and preserves the three optional ancillary tables and two workbook-only tabs. The import remains non-atomic; no automatic rollback is claimed.

A spreadsheet-ID parsing defect in both preview and import APIs was corrected. The uncertain-state UI now discloses whether the partial-failure audit event was written.

CI: Database Import Preflight and Recovery #5 — 9/9. The seven existing source regression workflows also passed at the Code.gs correction checkpoint: Database Schema 49/49; Composite Permission 16/16; WBS Leaf 95/95; WBS Consumer Parity 103/103; Project Progress Integrity 12/12; Weekly Report Contract 5/5; Dependency and Archive Recovery 9/9.

**Current remaining findings:** SI-D08 and SI-D12 (both Medium). SI-D08's dependency on SI-D01 is resolved, but committed-cost aggregation is still not implemented. **Next approved sequence:** SI-D12, Section 4, step 7. SI-D08 remains open and requires an explicit disposition before WP-SI01 exit; do not silently mark it complete. Follow with the consolidated source-level regression.

No live import/restore, Apps Script runtime/browser/identity acceptance, schema migration, historical rewrite, role grant, deployment, merge, paid service or destructive test occurred.

## 14. SI-D12 source-level closeout — 2026-12-19

SI-D12 is **Source-level implementation complete**. Dedicated evidence: `WP-SI01_SI-D12_SNAPSHOT_SCOPE.md`.

The PMO snapshot calculator no longer substitutes portfolio totals when a selected project's budget and actual are both zero. Project scope must resolve the exact authorized Executive Dashboard row; missing project rows fail explicitly and block snapshot capture before sheet creation. Portfolio summary values are used only for an explicitly blank Project_ID. No schema or historical snapshot migration occurred.

Regression evidence: Project Progress Integrity 16/16; Composite Permission 16/16; Database Schema 49/49; WBS Leaf 95/95; WBS Consumer Parity 103/103; Dependency and Archive Recovery 9/9; Weekly Report Contract 5/5; Database Import Preflight and Recovery 9/9. Total 302/302.

**Remaining:** SI-D08 only (Medium). Its SI-D01 dependency is resolved; committed-cost aggregation remains unimplemented. Next: SI-D08, followed by consolidated source-level regression. WP-SI01 remains In Progress; live acceptance is still reserved for the user.

## 15. SI-D08 source-level closeout — 2026-12-19

SI-D08 is **Source-level implementation complete**. Evidence: `WP-SI01_SI-D08_COMMITTED_COST_AGGREGATION.md`.

The shared `summarizePhase10CommittedAmounts_` helper now reads only Financial_Monitoring records and supports canonical `Committed_Amount` plus the SI-D01-approved legacy physical alias `Committed_Cost`. Missing fields, alias conflicts, nonnumeric values and denied Financial_Monitoring.view return unavailable/null; valid zero remains zero. Executive project/portfolio summaries, the Phase 10 Financial API, PMO Digest and snapshot consumers use the same committed-value contract. Procurement values are not used as a substitute.

PMO snapshots preserve null/unavailable rather than coercing it to zero; the UI labels unavailable values and shows archived Total_Committed. No schema/header or historical snapshot migration occurred.

**WP-SI01 Consolidated Source Regression #1:** 215 passed, 0 failed (run 50479434574; tested commit `0ae095d76ed2ee71c57766631781115e2c542b72`).

## 16. WP-SI01 exit-gate audit — 2026-12-19

All SI-D01–SI-D13 source-level findings are complete; SI-D14 is closed as the Task permission-key mismatch. No open source-level SI-D finding remains.

The formal WP-SI01 exit checklist is tracked in `WP-SI01_EXIT_GATE_AUDIT.md`. Two evidence items remain partial:
1. The 28-tab inventory identifies principal APIs but does not yet claim a complete dynamic reader/writer/consumer call graph.
2. Progress Log apply and user multi-tab operator recovery need a concise crosswalk of audit markers, uncertain states and safe retry/no-retry rules.

The final WP-SI01 exit decision is therefore **Pending**. WP-SI01 remains In Progress and WP-SI02 remains Not Started. Complete those exit-gate items or obtain explicit approval for their documented residual uncertainties, then record the final decision. No live Sheets/runtime/browser/identity acceptance is included.

## 17. Final WP-SI01 source-level exit decision — 2026-12-19

**WP-SI01 source-level exit: Approved and Complete.** The Section 5 exit checklist is satisfied at static source level. Evidence is consolidated in:
- `WP-SI01_EXIT_GATE_AUDIT.md`
- `WP-SI01_SOURCE_TAB_CONSUMER_CROSSWALK.md`
- `WP-SI01_MUTATION_RECOVERY_CROSSWALK.md`
- SI-D01–SI-D13 dedicated evidence and the current defect register.

All SI-D01–SI-D13 source findings are complete; SI-D14 is closed. The consolidated regression run #50480503649 passed **223/223** across all ten test files. User Admin multi-tab mutations now share a ScriptLock; deletion, deactivation and demotion of the last active trusted Administrator are blocked under that lock.

**Acceptance boundary:** this is a source-level exit only. Live Google Sheets, Apps Script runtime, browser, identity/role, operational import/restore and production acceptance remain pending and user-owned. No physical schema/header or historical data change, deployment, merge, paid service or destructive test occurred.

WP-SI02 may now begin under the fixed six-package programme sequence. WP-SI02 scope remains audit/classification only: complete field/header and relationship audit; no schema change unless a separate evidence-based proposal is explicitly approved.

