# WP-SI01 — Decision & Recovery Plan (Proposal)

**Status:** Draft for review — not approved for implementation  
**Programme:** Milestone — Structural Integrity & Project Controls  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Approved branch:** `pms-modernization/workspace-actions-and-compact-forms`

## 1. Purpose and boundaries

This document converts the WP-SI01 source-level findings SI-D01–SI-D13 into bounded policy decisions, safe remediation proposals, dependencies and regression evidence requirements.

It is an audit/design artifact only. It does not authorize application changes, schema/header changes, data migration, live spreadsheet inspection or mutation, deployment, import/reset, merge, or production operations. The current 28-tab / 421-header schema manifest remains unchanged. Any schema/data change requires a separate change plan, explicit approval, backup/recovery design and controlled validation.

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
| SI-D11 Gantt orphan handling | Reuse the server's exact Task parent-chain validation. Orphan/mismatched Tasks must not be presented as valid direct Tasks; surface an integrity warning with IDs/counts. | No automatic reparenting or repair. Keep malformed rows visible only in a clearly marked diagnostic state, not in valid progress totals. | Tests for missing, archived, mismatched Activity parent and valid direct Module→Task compatibility; verify identical roll-up/Gantt classification. |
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

## 4. Implementation sequence proposal (after separate approval)

1. Resolve SI-D01 canonical Procurement/Financial mapping and identity; this gates SI-D08.
2. Approve the module permission matrix and remediate SI-D03/SI-D13 together, including downstream endpoints.
3. Resolve SI-D02 progress ownership and SI-D09 enum alias; then align SI-D10/SI-D11 consumers with the agreed contract.
4. Correct SI-D04 Weekly Report mapping across write/read/edit/print/export.
5. Implement SI-D05 dependency reconciliation and SI-D06 archive/restore policy.
6. Design and test SI-D07 import preflight/recovery independently of live import.
7. Correct SI-D12 project/portfolio snapshot scope.
8. Run source-level regression suites; only then schedule the user-reserved runtime/browser/live Sheets acceptance stage.

This sequence is a proposal, not an approved work order. It does not change the six-work-package programme or authorize a new work package.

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

The following is a review matrix, not an approved permission policy. "Current guard" describes source code; "review needed" identifies the proposed source-module gates or explicitly bounded exception.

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

**Default proposed rule:** primary purpose module permission does not automatically grant unrestricted access to every cross-module source. For each endpoint, choose one of: (a) source-module view permission required; (b) explicitly approved aggregate-only output with a fixed allowlist of fields; or (c) a separately authorized export/disclosure permission. Do not use privileged role or Projects.view/edit alone as an implicit substitute.

Add negative tests per source module and endpoint, including downstream Digest, Escalations and Snapshot paths. Test project-assigned and global viewers, and assert that denied source modules leak neither records nor derived counts/alerts.


## 8. Task permission key reconciliation — SI-D14 proposal

| Current contract | Proposed canonical contract | Required tests |
|---|---|---|
| API save authorization and UI capability flags request `Task`, which is absent from `SYSTEM_MODULES`. The role policy defines `Schedule_Activities`. | Treat `Task` as a legacy alias of `Schedule_Activities` at a single server-side normalization boundary, or replace all consumers with `Schedule_Activities`. Prefer one canonical key and avoid adding a second permission module. | For Administrator, Project Director, Project Manager, Assistant Project Manager, Management and Project Team Member: verify effective capability flags; verify role ceilings (Management read-only; Team Member create/edit subject to ownership; privileged roles according to ceiling); verify server-side create/edit accepts only permitted actions; verify denied role/action combinations remain denied. Add a static assertion that every module string passed to assertPermission_ or read from ctx.permissions resolves to SYSTEM_MODULES or a documented alias. |

**Approval gate:** confirm that the existing `Schedule_Activities` permission is the intended authorization for Task records. This is a policy mapping decision; no code or Role_Permissions rows are changed by this audit.

### SI-D14 static permission-key cross-check — 2026-12-19

A literal cross-check of Code.gs `assertPermission_('...')` arguments and literal `ctx.permissions['...']` reads against Security.gs `SYSTEM_MODULES` found exactly one unresolved key in both sets: `Task`. All other literal keys map to the 22 configured system modules or the documented Procurement/Financial aliases. This strengthens the SI-D14 source finding; it does not replace role/runtime tests. The proposed canonical mapping remains `Task` → `Schedule_Activities`, subject to approval.
