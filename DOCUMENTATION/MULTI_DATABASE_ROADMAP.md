# PMS-VRY Multi-Database Modernization — Controlled Roadmap

**Programme:** One Portfolio / Independent Project Databases  
**Branch:** `pms-multidb/project-isolated-databases`  
**Baseline date:** 2026-12-22  
**Programme state:** WP-MDB01–WP-MDB06 Closed / Accepted (design); WP-MDB07 In Progress — controlled source/mock implementation; MDB07-06E3 is the current bounded increment  
**Authority:** `MULTI_DATABASE_ARCHITECTURE_CHARTER.md`  
**Tracking authority:** `MULTI_DATABASE_DEVELOPMENT_STATUS.md`

## 1. Programme outcome

Enable one PMS-VRY portfolio and one Web App to manage multiple projects, with each project operationally stored in its own Google Sheets database, while retaining a central portfolio database for the approved global records and project-to-database registry.

This roadmap controls scope and progression. It does not authorize implementation, live spreadsheet creation, migration, deployment, or merging.

## 2. Programme-wide boundaries

**Included:** source and test audit; data ownership and target design; database-context architecture; provisioning design; migration and rollback design; security and aggregation design; approved source implementation; test-copy runtime rehearsal; final acceptance.

**Excluded unless separately approved:** multiple portfolios; new business modules; unrelated UI/UX improvements; paid services; live production data operations during design; production migration; deployment; merge; changes to the active modernization branch.

**Fixed constraints:** one portfolio; one application; zero-cost tooling; preserve current IDs/history/contracts unless an evidence-backed approved change requires otherwise; no production cutover without explicit authorization.

## 3. Work-package control register

Each WP has a dedicated scope-control file. That file is binding for its scope, exclusions, deliverables, acceptance criteria and exit audit. No WP is considered complete merely because code or a document exists.

| WP | Title | Bounded scope | Required exit evidence | Forward gate |
|---|---|---|---|---|
| MDB01 | Current-State Database Dependency Audit | Inventory current spreadsheet access, persistence, ownership, scoping, API consumers, tests and operational paths. No code changes. | Source-to-database inventory, table ownership candidates, dependency map, uncertainty register, audit conclusion. | User accepts baseline before MDB02. |
| MDB02 | Target Architecture & Data Ownership Design | Define central/project data boundaries, registry, identity/access model, lifecycle, references, audit, schema versioning and failure semantics. | Architecture decision record, table allocation matrix, sequence/data-flow diagrams, risk and decision log. | Explicit user approval of target architecture. |
| MDB03 | Database Context / Access Layer Design | Define server-side project resolution, trusted context propagation, access boundary and transition strategy from implicit active spreadsheet. | API/function contract, complete call-site migration map, authorization/failure matrices, threat cases, regression specification and compatibility plan. | Closed / Accepted — owner accepted all ten exit gates. |
| MDB04 | Provisioning & Initialization Design | Define safe project DB creation, schema initialization, validation, activation, retries, duplicate prevention and recovery. | Provisioning state machine, idempotency design, failure matrix, role manifest/initializer contract, activation predicate, API/record write-order map and test cases. | Closed / Accepted — Design Complete; owner acceptance recorded 2026-12-25. No implementation/runtime authorization. |
| MDB05 | Existing Data Migration Design | Plan extraction, transformation, identity preservation, reconciliation, rollback and source retention for existing projects. | Per-table mapping, migration manifest, control totals, reconciliation rules, rollback/recovery rehearsal plan. | **Closed / Accepted — Design Complete (2026-12-25).** Execution still requires separate written authorization. |
| MDB06 | Portfolio Aggregation & Security Design | Define portfolio roll-ups, authorization, data isolation, partial availability, quota/performance and reporting lineage. | Access matrix, aggregation contract, failure/partial-result behavior, performance assumptions and tests. | **Closed / Accepted — design only (owner accepted 2026-12-26).** MDB07 remains separately gated. |
| MDB07 | Controlled Implementation & Regression | Implement only approved MDB02–MDB06 designs in small, traceable increments; source/mock tests only until runtime gate. | Change log, commit/test evidence, regression matrix, security/isolation evidence, updated docs. | **In Progress — controlled source/mock implementation.** MDB07-01–04 and MDB07-06 foundations plus MDB07-07C–07O read conversions are recorded; 139 focused isolated V8 behavior checks across 07C–07O. Latest audits classify System Readiness and Executive Dashboard as deferred, and Bootstrap / Project Employee Directory as already context-bound. Remaining: bounded writer/reader integration, approved idempotency/failure-recovery coverage, exact-head regression/security review and formal exit audit. Native Node/runtime/live validation remain unverified; no merge/deploy. |
| MDB08 | Runtime, Migration & Final Acceptance | Test-copy runtime integration, controlled migration rehearsal, user acceptance and cutover readiness assessment. | Runtime evidence, migration reconciliation, rollback proof, acceptance checklist, residual-risk decision. | Explicit user authorization required for any production migration or deployment. |

## 4. Mandatory post-work-package programme gate

After all eight WPs have individually passed their exit audits and required approval gates, the programme must complete **PG-01 — Integrated Live Validation & Operational Acceptance**. PG-01 is a mandatory programme-level gate, not a ninth WP. Its scope, entry criteria, validation domains, evidence requirements and exit rules are defined in `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md`.

WP-MDB08 performs controlled non-production runtime checks, migration rehearsal, rollback evidence and cutover-readiness assessment. PG-01 follows the eight WPs and validates the integrated solution under actual Apps Script, Google Sheets and browser conditions using a specifically approved environment and protocol. The programme is not operationally complete until PG-01 is accepted by the user. Live validation itself requires explicit authorization for its target and scope. Production migration, deployment, live data/schema/permission changes, source database retirement and merge each remain separate actions requiring explicit authorization.

## 5. Work-package sequence and dependency rules

1. MDB01–MDB06 are Closed / Accepted at their respective audit/design gates; MDB06 is design-only closure and does not authorize MDB07 implementation.
2. MDB05 is Closed / Accepted — Design Complete following explicit whole-package owner acceptance on 2026-12-25. This is not authorization to execute migration.
3. MDB06 Portfolio Aggregation & Security Design is Closed / Accepted — design only, following explicit owner acceptance on 2026-12-26. Numeric performance remains unmeasured for separately authorized MDB08 validation; Employee_ID uniqueness remains unproven; Event_Hash canonicalization remains an MDB07 prerequisite.
4. MDB03, MDB04 and MDB06 designs must be reconciled with each other before MDB07 implementation.
5. MDB07 must not begin a feature or schema change whose architecture decision is unresolved.
6. MDB08 test-copy validation is distinct from production migration and deployment. Those remain separate explicit decisions.

A dependency-driven re-sequencing proposal must be documented with reason, affected WPs and owner approval before changing the sequence.

## 6. Standard work-package lifecycle

**Not Started → In Progress → Evidence Review → Exit Audit → Closed / Accepted**, or **Blocked / On Hold / Rework Required**.

- *Not Started:* no execution evidence claimed.
- *In Progress:* bounded activities are underway; findings and evidence are recorded.
- *Evidence Review:* deliverables are assembled; no new scope is added.
- *Exit Audit:* every acceptance criterion is checked against evidence.
- *Closed / Accepted:* exit audit passes and the owner accepts the conclusion.
- *Blocked / On Hold:* dependency, access, decision or risk prevents safe progress.
- *Rework Required:* exit criteria fail or evidence is incomplete; return only the failed items to work.

## 7. Mandatory exit audit for every WP

Each exit audit must record:

1. WP identifier, title, scope baseline, branch, commit/head and audit date.
2. Every in-scope activity as **Pass / Fail / Partial / Not Tested / Not Applicable**, with evidence.
3. Deliverables and exact repository paths.
4. Tests run, exact commands/workflow IDs, results and tested commit.
5. Scope-drift check and confirmation of excluded work not performed.
6. Defects, unresolved questions, assumptions and residual risks.
7. Runtime/live-data status stated honestly; source/mock tests are not runtime acceptance.
8. Decision: **Close / Close with accepted residual risks / Rework / Block / Hold**.
9. Explicit rationale and the next permitted WP/action.
10. User approval reference where the gate requires approval.

No unsupported "complete" claims. "Not tested" is not "passed". A failed or partial mandatory criterion prevents unconditional closure.

## 8. Moving-forward conclusion standard

At each WP exit, the conclusion must answer:
- What is now established by evidence?
- What remains uncertain or risky?
- What is explicitly not being changed?
- Is the next WP safe to start?
- What approval is required before proceeding?
- What is the single next action?

## 9. Programme monitoring cadence

Update the dedicated status tracker after each meaningful work session, test checkpoint, decision, blocked condition or scope change. Maintain:
- overall programme and per-WP status;
- progress based on accepted deliverables/exit criteria, not subjective percentage;
- findings and decisions register;
- risk/assumption/dependency log;
- commit and test evidence;
- current blockers and next action;
- handoff and continuation prompt.

Do not inflate progress with repeated scans, duplicate tests or documentation-only commits. Distinguish work performed from evidence accepted.

## 10. Initial baseline

- Branch created: complete.
- Charter created: complete.
- Dedicated roadmap/status/handoff controls: being established.
- WP-MDB01: Evidence Review / Exit Audit Prepared; pending owner review and acceptance.
- Source synchronization: one-time owner-directed baseline sync completed before MDB01; no application source or test changes after that baseline.
- Live Sheets changes/migration: not authorized.
- Merge/deployment: not authorized.

**Next permitted action:** owner review and explicit acceptance of `WP-MDB01_EXIT_AUDIT.md`. Only after acceptance may WP-MDB02 begin. Do not begin MDB02 or implementation before that gate. PG-01 remains a mandatory final programme gate after all eight WPs.


## 9. Cross-branch reference governance

The owner approved a documentation review of `pms-modernization/workspace-actions-and-compact-forms` as a read-only reference. All multi-database work remains on `pms-multidb/project-isolated-databases`; no edits, commits, pushes, merges, cherry-picks or workflow triggers are permitted on the modernization branch. The reviewed principles and applicability decisions are recorded in `DOCUMENTATION/MULTI_DATABASE_CROSS_BRANCH_ARCHITECTURE_REFERENCE_REVIEW.md` and should inform MDB02–MDB06 design. This reference-review approval does not replace the separate WP-MDB01 exit acceptance gate.


## 10. Current checkpoint — 2026-12-24

WP-MDB01 exit audit was explicitly accepted by the owner, including documented residual findings. WP-MDB02 has started in design-only mode. Draft architecture artifacts are recorded in `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md`, `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`, `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md` and `WP-MDB02_DECISION_AND_RISK_REGISTER.md`. Final owner approval is still required. The modernization branch remains read-only; all work remains on the multi-database branch. No implementation or live operations are authorized.


## Current execution note — 2026-12-24

Historical checkpoint (superseded): WP-MDB01 is Closed / Accepted. At that earlier point MDB02 contained draft recommendations pending review. Subsequent owner delegation selected the central/project allocation and application-driven field contracts documented in ADR Sections 18–20. MDB02 remains In Progress for integrated consistency review and exit audit; downstream implementation gates remain.


The MDB02 data-flow package also now includes explicit project mutation audit/outbox sequencing, public presentation token resolution and a no-distributed-transaction boundary. These are proposed design controls for later access-layer/implementation packages, not current runtime behavior.


## Owner-stated provisioning requirement — 2026-12-24

The owner requires a new project saved from Project Register to receive its own Google Sheets database initialized only from the approved PROJECT-role subset derived from V8, while the central database retains its separate CENTRAL-role subset. MDB02 records this as a target architecture constraint. WP-MDB03 must define trusted project database resolution; WP-MDB04 must define idempotent Save Project provisioning, exact V8 initialization, verification and activation; WP-MDB05 governs existing-project data migration. The project must remain non-active until provisioning verification succeeds. No live spreadsheet creation or implementation is authorized by this requirement alone. Resolve the audited V8 source/test schema drift before finalizing the initializer contract.


## Delegated architecture decision — 2026-12-24

The owner delegated central-versus-project data allocation. The selected target is one persistent central control-plane workbook and one project workbook per newly saved project, served by one Web App/codebase. Save Project creates only the project workbook. It receives only the PROJECT-role manifest derived from V8 (17 project core tabs, 3 project ancillary tabs and 2 project infrastructure tabs), not the full source schema. The central workbook separately receives only its CENTRAL-role manifest (12 source-defined tab contracts / 146 header positions, plus selected compatibility/history and new central infrastructure records); it does not receive project-owned operational tabs. Escalations and PMO_Snapshots are split by record scope, with no duplicate business records.

The detailed allocation and lifecycle contract are recorded in the WP-MDB02 ADR Section 18, allocation matrix and data-flow Section 12. Existing project data migration remains WP-MDB05; trusted context resolution remains WP-MDB03; detailed idempotent provisioning and manifest initialization remain WP-MDB04. WP-MDB07 is the implementation gate.

WP-MDB02 remains Design Only pending integrated final ADR review. Stale test assertions and source/header contract differences must be reconciled before either role initializer is frozen. No code, schema, test, live spreadsheet, permission, deployment or production change is authorized by this design checkpoint.


## Schema composition checkpoint

V8 supplies the authoritative source definitions for tabs and ordered headers. It does not mean either database receives the entire source schema. The CENTRAL manifest contains only centrally owned tabs/headers; each PROJECT database receives only project-owned tabs/headers. The two role manifests, ordered headers, keys/references, requiredness and hashes must be enumerated and verified independently. No duplication of central-only or project-only records is permitted.


## Application-driven schema design checkpoint — 2026-12-24

The owner has delegated central/local schema decisions to the technical lead based on application needs. WP-MDB02 ADR Section 19 now defines the selected central registry, append-only operation journal, project-aware central audit extension, hash-only presentation publication index, project-local database metadata and project-local event outbox contracts. These are selected design decisions, not unresolved per-tab approvals.

The source-defined V8 subset baselines are 12 CENTRAL tabs / 146 headers and 20 PROJECT tabs / 349 headers. The target PROJECT database has 22 defined tabs. The target CENTRAL database adds four infrastructure tabs, extends Audit_Logs by seven fields and retains the two compatibility/history tabs pending disposition. Exact target manifests/hashes and initializer regression tests are frozen in WP-MDB04 after source/test reconciliation. WP-MDB02 remains In Progress — Design Only until integrated package review and exit audit pass.



## Additional design refinement — multi-project scheduler and event commit state

The selected central target includes PMO_Digest_Configurations as a separate table from PMO_Digest_Dispatches. This is required to replace the current one-project Script Properties schedule with one versioned schedule per Project_ID and one bounded global scheduler. The Project_Event_Outbox distinguishes business mutation commit state from central delivery state; only read-back-verified COMMITTED events are dispatched. Public presentation lookup uses the central hash-only publication index and a trusted project resolver; snapshot readers are non-mutating. These are selected design controls; implementation remains gated.



## Selected target role manifest totals

After source arithmetic and application-consumer reconciliation, the selected active CENTRAL contract is 16 tabs / 236 ordered headers and the active PROJECT contract is 22 tabs / 386 ordered headers. CENTRAL comprises its 12 V8 source-owned tabs, extensions to Audit_Logs/Projects/portfolio PMO_Snapshots, and four new infrastructure tabs. PROJECT comprises its 20 V8 source-owned tabs and two infrastructure tabs. Roles and Import_Export_History are excluded from the active CENTRAL manifest because no application/external consumer was identified; preserve their legacy source tabs in the original/verified backup and do not delete them under this decision. Exact role hashes/initializers remain WP-MDB04 work.


## WP-MDB02 acceptance record — 2026-12-24

The owner accepted the integrated target architecture, central/project data ownership allocation and target schema package on 2026-12-24. WP-MDB02 is Closed / Accepted. The accepted baseline is CENTRAL 16 tabs / 236 headers and PROJECT 22 tabs / 386 headers. This is design acceptance only and does not authorize implementation, live Sheets changes, provisioning, migration, deployment, merge or production cutover. No tests or runtime/live verification were performed for MDB02.

## WP-MDB03 — Database Context / Access Layer Design (started 2026-12-24)

**Status:** In Progress — Design Only.

**Objective:** Define a trusted, server-created database context so every API, storage helper, audit writer, reporting path and public endpoint accesses only the database authorized for the requested operation. Eliminate implicit active-spreadsheet resolution as an application data boundary.

**In scope:** inventory every spreadsheet resolver, read/write helper, direct SpreadsheetApp access, API endpoint, background job, trigger, presentation endpoint and caller that assumes one active workbook; define immutable CENTRAL/PROJECT context types and server-only construction; define central registry lookup and validation of Project_ID, Project_Database_ID, Spreadsheet_ID, registry state, schema compatibility and verification freshness; enforce authorization before project context resolution; reject client-supplied Spreadsheet_ID; define context propagation through API/service/repository/helper layers, audit and outbox; define explicit central-only, project-only and bounded cross-database operations; fail closed for missing, stale, duplicated, mismatched, suspended, unverified or incompatible registry bindings; cover public presentation token lookup and background jobs; produce call-site migration map, compatibility strategy, threat cases, security regression matrix and later implementation sequence.

**Out of scope:** source/test edits; access-layer implementation; provisioning; migration; live spreadsheet/Drive changes; deployment; merge; unsupported performance claims.

**Required deliverables:** context/resolver contract; sequence/data-flow diagrams; source call-site inventory; authorization matrix; failure-state matrix; API/helper migration map; threat model; unit/mock regression specification; runtime validation plan; updated status, handoff and continuation prompt; formal exit audit.

**Acceptance criteria:** every current storage path classified; no unresolved implicit active-workbook path in target design; only server-trusted registry resolution supplies Spreadsheet_ID; authorization precedes project context use; context binds project/database/schema identity; cross-database operations are explicit and bounded; failure modes fail closed and are reconcilable; public/background paths covered; implementation and runtime evidence remain accurately gated.

**Forward gate:** MDB03 design acceptance is required before access-layer implementation in MDB07. MDB04 and MDB06 remain separately controlled. MDB02 acceptance does not authorize source or live-data changes.


## WP-MDB03 — access-ordering and cross-project read checkpoint

The MDB03 audit now documents central identity/assignment dependencies, authorization-before-project-resolution, explicit-context storage adapter requirements, cache/lock semantics, cross-project portfolio and Project Register reads, overview data split, project creation/update/archive boundaries, lifecycle source/destination separation and audit provenance. Current single-workbook portfolio and Project Register preload patterns must not be copied into the target. MDB03 remains design-only; no tests, source changes or live operations.


## WP-MDB03 — mixed-scope services checkpoint

Source trace expanded to Escalations, PMO snapshots, client presentation publication/public token retrieval, digest scheduler/ledger and nested API composition. Central/project ownership and required explicit context propagation are documented. Zero-cost and external data-disclosure constraints remain in force. MDB03 is design-only; no tests or source/live changes.


## WP-MDB03 — sequence and failure/recovery design checkpoint

Added request sequence diagrams, failure/unknown-state recovery matrix, explicit context ownership invariants and deferred quota/performance decisions to the MDB03 audit. No numerical quota/performance claims without representative test-copy evidence. MDB03 remains design-only.


## WP-MDB03 — Project Controls and WBS boundary checkpoint

Source review added Project Controls and WBS mutation ordering, progress-engine central/local split, local baseline ownership, and composite record identity requirements. No source/test changes; design-only.


## WP-MDB03 — privileged lifecycle checkpoint

Source audit now covers backup/restore/reset/repair/migration/integrity lifecycle semantics, confirmation gaps, enabled safety-gate mismatches, structural-vs-content backup verification and bounded lifecycle history. These remain design findings; no lifecycle endpoint has been run. V8 remains the sole schema target.

## WP-MDB03 — identity, user administration, project lifecycle and scheduler checkpoint

Source trace expanded to authentication context construction, trusted Administrator identity, user administration multi-step writes, Project create/update/archive/restore sequencing and scheduled digest trigger/background execution. Identity/access tables remain CENTRAL-only. User-administration ScriptLock is serialization, not transactionality; partial failures require durable central journal/reconciliation in the target. Project creation must become idempotent provisioning, project metadata remains CENTRAL, execution and child hierarchy remain PROJECT, and archive/restore coordinates business status without conflating registry lifecycle. Scheduled digest execution requires a trusted background descriptor and bounded registry-validated project contexts; trigger identity must be verified during non-production runtime rehearsal. MDB03 remains design-only; no tests/source/live changes.

## WP-MDB03 — source inventory and API coverage checkpoint

Completed a 17-file Apps Script storage-call inventory and classified direct/indirect active-workbook access, lifecycle-only Drive/spreadsheet creation, table-only cache keys, script-wide locks/properties/triggers, and schema-creation side effects. Reconciled 81 public allowlisted API names, 114 api* declarations including locked helpers, and 78 direct main-UI calls. Reviewed relevant existing tests without executing them and documented 15 required multi-database regression categories. MDB03 remains design-only; endpoint-by-endpoint ownership/auth/recovery mapping remains open.

## WP-MDB03 — endpoint authorization ordering checkpoint

Detailed WBS/schedule, progress, weekly-report and Team_Workload trace found several update handlers that look up caller-supplied record IDs before authorizing the requested project operation. Target must authorize centrally and validate registry before resolving or querying a project DB. Portfolio and Project Register readers must filter authorized Projects before bounded project-DB reads. WBS/progress/report/workload records remain project-local; cross-project workload aggregation is bounded and keyed by stable Employee_ID. Preserve lifecycle/recovery semantics with central journal and local outbox. No source/test/live changes; MDB03 remains design-only.

## WP-MDB03 — procurement/financial and portfolio analytics checkpoint

Traced Procurement/Financial CRUD and recovery, executive dashboard, Alert Thresholds, Schedule Risk, Cross-Module Work and scoped exports. Source records remain PROJECT-owned; portfolio analytics must filter authorized and registry-eligible Projects centrally before bounded database fan-out. Export remains separately authorized and centrally audited. Read-only Procurement/Financial API currently acquires a mutation lock; review lock scope during implementation. No source/test/live changes; MDB03 remains design-only.

## WP-MDB03 — presentation and lifecycle compatibility checkpoint

Completed source tracing for Client Presentation, public published-deck retrieval, module report export and lifecycle compatibility. Target presentation storage is PROJECT payload plus CENTRAL hash-only token index; current public endpoint still uses raw 32-hex tokens and active workbook. Scope-options read may create its tab. Module reports require separate view/export authorization. Legacy lifecycle endpoints remain allowlisted; Start Fresh and V8 repair flags are true, and no lifecycle operation was invoked. Next consolidate the endpoint matrix and formal exit report. MDB03 remains design-only.

## WP-MDB03 — consolidated endpoint matrix checkpoint

Added a consolidated 81-endpoint storage/authorization/routing matrix covering target CENTRAL/PROJECT/CROSS ownership and permission boundaries, with password-login and public presentation routes separately identified. Formal exit review must still cross-check every endpoint against source call graphs and relevant tests; matrix inclusion is not proof of implementation or verification. MDB03 remains design-only.

## WP-MDB03 — authentication and scheduler deep trace checkpoint

Deep source trace confirms login can create/extend auth schema, assignment-store errors are hidden as empty assignments, and user-admin writes are multi-step rather than durable-journal transactions. Project creation remains sequential Project/assignment/audit without provisioning or request-key idempotency. Scheduled digest worker calls a wrapped public digest API without an explicit trusted internal service identity. All are target design requirements; no source changes or runtime tests. MDB03 remains design-only.

## WP-MDB03 — consolidated findings and exit gates

Created the consolidated 18-item severity register (4 Critical, 9 High, 5 Medium) with evidence, acceptance criteria, downstream dependencies and ten formal exit gates. Matrix name coverage is complete for all 81 allowlisted endpoints, but exact nested call-graph verification remains open. MDB03 remains design-only and cannot close before formal evidence review and owner acceptance.

## WP-MDB03 — endpoint trace expansion

Section 44 documents Project Controls, escalation, snapshot, presentation and digest ledger paths. Two additional pre-auth lookup defects are recorded (Project Controls save and digest reconciliation); digest listing mutates stale state during read. Nested public API calls and ensure-tab side effects remain target refactoring requirements. MDB03 remains design-only; no tests or runtime operations.

## WP-MDB03 — administration and lifecycle endpoint trace

Section 45 traces user administration reads, readiness, lifecycle operations, exports and module reports. User List's schema-ensure read side effect and Script Properties-only lifecycle history remain open; V7 migration is excluded by V8-only target. Export/report permission order is retained as a target invariant. Design-only; no runtime actions.

## WP-MDB03 — findings register count correction

The consolidated register now contains 25 findings (4 Critical, 13 High, 8 Medium), including F19–F25 from Project Controls, digest ledger, administration read side effects and cross-context services. MDB03 remains open pending complete endpoint reconciliation and owner acceptance.

## WP-MDB03 checkpoint — 2026-12-25 (workload/reference endpoint trace)

Four additional Code.gs endpoints were cross-checked. Findings F26 and F27 (both Medium) were added for display-name-based employee aggregation/deduplication. F03 was reinforced by the concrete all-workload-before-visibility-filter behavior in `apiGetTeamWorkloadData`. The Client project selector also requires a future central registry ACTIVE/current-verification gate. `apiGetProjectReferenceNames` has a positive authorization-before-read sequence to preserve. MDB03 remains In Progress — Design Only; no source/tests/live operations changed or executed.

## WP-MDB03 findings count update — 2026-12-25

Following Section 47, the current register is **27 findings (4 Critical, 13 High, 10 Medium)**. The earlier 25-finding count is superseded. MDB03 remains open and design-only; complete endpoint call-graph reconciliation and formal owner acceptance remain exit requirements.

## WP-MDB03 checkpoint — dispatcher name reconciliation

The 81-name dispatcher allowlist was re-parsed and reconciled: 81 unique names, all represented in the endpoint matrix and all declared in source across 17 Apps Script files. No missing names or duplicate allowlist entries. This closes only name-level inventory; nested call-graph and security/control-path evidence remains an exit requirement.

## WP-MDB03 checkpoint — WBS/lifecycle endpoint review

Section 49 adds a deeper trace of Project lifecycle, WBS/Gantt, baseline and progress handlers. F28 (High) records the pre-authorization Task lookup in Gantt quick update. Positive authorization-before-read ordering in other reviewed handlers is documented for preservation. Current findings: **28 (4 Critical, 14 High, 10 Medium)**. MDB03 remains design-only and open.

F28's related existing test checks measured-progress role enforcement but not authorization-before-lookup / registry gating; add focused regression coverage during controlled implementation.

## WP-MDB03 checkpoint — WBS structure save/archive/delete

Section 50 deepens F03 evidence: three WBS save paths read existing local records before requested Project_ID authorization; archive/delete authorize first and then verify ownership and blockers. Existing tests cover selected guard and blocker rules but not all endpoint ordering or registry gates. No new finding; MDB03 remains design-only.

## WP-MDB03 checkpoint — progress/report/workload and procurement/financial trace

Section 51 documents pre-authorization record lookups in Progress Log save, Weekly Report save and Team Workload assignment save (reinforces F03); permission-before-read paths in delete/review/void and procurement/financial operations; and the separation of Progress Log approval from later schedule application. Procurement/Financial read and reconciliation export currently take a mutation ScriptLock despite being read-only (F14). F29 (Medium) records that Client project options lack an ACTIVE/current registry verification and successful provisioning-journal gate. Current findings: **29 (4 Critical, 14 High, 11 Medium)**. Design-only; no tests or live operations.

## WP-MDB03 checkpoint — cross-module employee identity review

The full Code.gs scan found three `Employee_ID || Employee_Name` cross-project aggregation keys: Team Workload, Executive Dashboard and Alert Thresholds. F26 evidence was expanded to all three. The target remains globally stable Employee_ID only, with missing/unstable identity reported rather than merged. No new finding; no source/test changes or tests run.

## WP-MDB03 checkpoint — read-path and export authorization review

Section 53 documents positive permission-before-read controls in Project Reference Names, Employee Directory, Project Overview, Gantt/Baselines and module/CSV export endpoints. These do not yet supply the accepted registry ACTIVE/current verification gate or typed PROJECT context. Employee Directory confirms F27; portfolio CSV read-before-filter reinforces F03. No new finding; no source/test changes; tests run 0.

## WP-MDB03 checkpoint — exact test mapping

Section 54 maps seven exact existing test files and related suites to current findings. Existing tests cover selected permissions, validation, dispatch parity, blockers, and export audit-failure handling. They do not prove registry-before-first-local-read, no active-workbook fallback, same-ID cross-project isolation, or all authorization-order defects. Fourteen required test families are allocated to MDB07. Tests inspected only; run count remains zero.

## WP-MDB03 checkpoint — full source inventory

Section 55 rechecked all 17 Apps Script files and their API/storage surface. Findings and target architecture already account for the identified direct storage/platform services. This does not close semantic call-graph verification for all endpoints. No new finding; no source/test changes; tests run 0.


## WP-MDB03 checkpoint — authentication and Administrator registry-gate recheck

Security.gs static recheck confirms login schema creation before credential validation, session-before-audit ordering, assignment-store errors collapsed to empty, and Administrator helper fast returns before normal Project_ID/assignment checks. F04 remains Critical: Administrator may not bypass the target ACTIVE/current registry, exact binding, manifest and successful journal gate; every project-scoped service requires Project_ID. F02/F06/F11/F12/F15 evidence was clarified; no new finding. No source/test changes; tests run 0; no live operations.


## WP-MDB03 checkpoint — project and user lifecycle review

Section 57 rechecked Project create/update/archive, Client project selection and user create/reset/delete. Preserve permission-before-read, project field allowlist, WBS approval for weighting changes, active-child archive blocker, audit-backed restore status, exact delete confirmation and last-trusted-Administrator protection. Project creation still lacks idempotent provisioning/registry/journal (F07); user-admin mutation stages are in-memory with best-effort audit rather than durable journaling (F06/F13); selector registry gate remains F29. No new finding; no source/test/live operations.


## WP-MDB03 checkpoint — lifecycle, PMO and presentation service review

Section 58 rechecked schema validation/audit/repair, integrity verification, Project Controls, snapshots, digest scheduler/ledger and Client Presentation. Preserve V8-only scope, backup/read-back/PARTIAL_UNKNOWN safeguards, digest request-key and UNKNOWN/no-blind-resend behavior, snapshot same-key replay and sanitized public deck response. Existing findings F08/F09/F11/F16/F17/F19/F20/F21/F22/F23/F24 remain the governing gaps. No new finding; no source/test/live operations.


## WP-MDB03 checkpoint — Gantt and portfolio read-path review

Section 59 confirms F28: quick Gantt update looks up Task by Activity_ID and derives Project_ID before WBS_Schedule.edit. Require explicit Project_ID and central authorization/registry gate before local lookup. Preserve measurement, evidence and parent-chain checks. Project Register/Portfolio preloads local data before filtering, reinforcing F03; client selector gate F29 remains. No new finding; no source/test/live operations.


## WP-MDB03 checkpoint — regression mapping and V8 contract

Section 60 confirms existing tests do not prove F28 authorization-before-lookup or the target multi-DB registry/context/journal invariants. The presentation test still tests legacy 32-hex raw tokens. The dispatcher test asserts V7 while DatabaseSchema.gs and integrity verification require V8; treat this as stale test/UI contract to reconcile in MDB07, not an alternative schema. No new finding; no source/test/live operations.


## WP-MDB03 checkpoint — user administration and identity review

Section 61 confirms User update/status authorization-before-read and last-Administrator/self-deactivation controls should be preserved; auth ensure-on-read and non-durable stage tracking remain. F26/F27 identity aggregation issues are confirmed; module reports retain useful closed permission/export and submitter controls. Existing tests do not prove multi-DB routing, durable journal or Employee_ID-only aggregation. No new finding; no source/test/live operations.


## WP-MDB03 checkpoint — WBS-depth, readiness/authentication and restore aliases

Section 62 confirms the WBS-depth endpoint is a compatibility no-op (fixed depth 2) with useful assignment/role-before-read ordering. Readiness and session context remain active-workbook based; assignment-store outage is still conflated with empty assignments (F15). Login retains credential safeguards but creates/extends auth schema before validation and persists session before audit; target is pre-provisioned CENTRAL auth plus durable reconciliation. Import alias is a full restore, not selective import; preserve the existing safety gates and separate source from destination. No new finding; no source/test/live actions.


## WP-MDB03 checkpoint — WBS and module mutation ordering

Section 63 rechecked WBS archive/delete, Progress Log review/delete, Weekly Report delete/void and Team Workload delete. Preserve positive permission-before-lookup controls, hierarchy/history/dependency blockers, immutable reviewed evidence, report retention, Assigned_Project_ID ownership and partial-failure handling. F03 remains open for save-handler pre-authorization lookups; F06/F13 remain for non-durable cross-file mutation tracking. Continue remaining endpoint and exit-gate review. Design only; no source/test/live operations.


## WP-MDB03 checkpoint — baseline and progress-control paths

Section 64 rechecked baseline capture, weighted recalculation, childless Module progress and Gantt/WBS reads. Preserve approval/privileged permission-before-read, snapshot read-back, rollback, measurement/evidence, orphan checks and shared projections. Move to verified PROJECT/CROSS contexts and durable journal/outbox. F28 remains separate. Continue remaining endpoint call graphs and exit gates. Design only.


## WP-MDB03 checkpoint — portfolio aggregation and digest

Section 65 rechecked Executive Dashboard, Alert Thresholds, Schedule Risk, Cross-Module Work, Unified Digest and Phase 10 read serialization. Preserve permission-before-read, source/date validation, server-side digest rebuild, request-key idempotency, UNKNOWN/no-blind-resend and the tested Phase 10 snapshot lock. Target central-first filtering, bounded verified project DB fan-out, stable Employee_ID joins, completeness provenance and shared typed service context. Continue remaining endpoint and exit-gate review. Design only.


## WP-MDB03 checkpoint — Phase 10 and module reports

Section 66 rechecked Procurement/Financial CRUD and project-module report export. Preserve permission-before-lookup, schema adapters, same-project/WBS validation, compensation/formula restoration, closed report map, distinct export permission and submitter scope. Target typed PROJECT context and central audit/journal/outbox. No new finding; continue endpoint and exit-gate review. Design only.


## WP-MDB03 checkpoint — project lifecycle and portfolio

Section 67 rechecked project create/update/archive and Overview/Register/Portfolio reads. Preserve field allowlist, WBS approval, rollback/baseline, child archive blocker, audit-backed restore and Overview permission ordering. Project creation remains non-idempotent/non-provisioning (F07); Register/Portfolio prefilter reads remain F03; selector registry gate remains F29. Continue endpoint and exit-gate review. Design only.


## WP-MDB03 checkpoint — WBS save ordering

Section 68 expands F03 to Module, Activity and Task save handlers: existing local IDs are looked up before WBS/schedule authorization. Future implementation must authorize explicit Project_ID and verify registry before local lookup, then verify ownership. Preserve hierarchy, weighting, reparent, dependency, measurement and compensation controls. Leaf Activity progress already authorizes before read. Continue remaining exit evidence. Design only.


## WP-MDB03 checkpoint — Progress, workload and reference reads

Section 69 rechecked Progress/Weekly Reports, Team Workload, Employee Directory and Project reference names. Preserve positive permission-before-read, Team Member submitter scope, conditional Weekly Report visibility and Assigned_Project_ID ownership. F03/F26/F27 remain for pre-filter workload reads and name-based identity; F15 remains for assignment-store failure semantics. Continue remaining endpoint and exit-gate review. Design only.


## WP-MDB03 checkpoint — digest trigger lifecycle

Section 70 rechecked digest trigger status, replacement configuration and scheduled worker. Preserve current-user visibility scope, fail-closed config, replacement-before-cleanup, trigger UID and idempotent ledger semantics. Target central per-project config, trusted internal job identity and registry-verified bounded fan-out. No trigger/email action. Continue exit-gate reconciliation. Design only.


## WP-MDB03 checkpoint — presentation, escalation, snapshots and Project Controls

Section 71 rechecked Client Presentation, escalation, snapshot and Project Controls paths. Preserve public deck sanitizer, scope/authority rules, snapshot same-key replay, escalation links, field/WBS validation and uncertain outcomes. Resolve raw token/active workbook, ensure-on-read, nested public wrappers, F19 save ordering and durable journal/outbox. No new finding; continue formal exit review. Design only.


## WP-MDB03 checkpoint — preliminary exit-gate assessment

Read WP-MDB03_SCOPE_AND_EXIT_AUDIT.md Section 72 and the matching findings-register checklist. Do not treat 81-name coverage as full semantic closure. Gates 1, 3, 4, 6, 7 and 8 currently PASS; 2, 5 and 9 remain PARTIAL; 10 awaits explicit user acceptance. Next: finish per-endpoint semantic sign-off, prepare the seven-decision register from Section 12.4, synchronize all tracking docs and re-assess all gates. No MDB04 start or source/test/live operations.


## 69. Audit baseline reconciliation

Scope-audit Section 15's initial inventory tasks are superseded by Sections 16–71. The remaining work is the partial-gate closure in Section 72: semantic sign-off, decision register, test mapping and owner acceptance. No MDB04 start.


## 70. 81-endpoint evidence locator

Use scope-audit Section 73 to locate the source evidence for every allowlisted endpoint and special route. Gate 2 is PASS for source-level semantic audit evidence; F01–F29 remain open for downstream remediation.


## WP-MDB03 checkpoint — decision register ready

Section 75 consolidates DR-01–DR-07 technical defaults and DR-08 legacy presentation link continuity choice. Gate 2 is PASS for source-level semantic review; Gates 1,3,4,6,7,8 PASS; Gates 5,9 PARTIAL; Gate 10 pending. Owner review is next; no MDB04 start.


## WP-MDB03 authoritative current status

Scope-audit Section 76 supersedes earlier interim gate notes: Gates 1,2,3,4,6,7,8,9 PASS; Gate 5 PARTIAL pending DR-01–DR-08 owner acceptance; Gate 10 PENDING explicit WP-MDB03 exit acceptance. No MDB04 start, implementation or live operations.


## WP-MDB03 owner decisions accepted

DR-01–DR-07 and DR-08 Option A have been accepted. Gate 5 is PASS; Gate 10 still requires explicit package exit acceptance. Do not begin MDB04 or implement without separate approvals.


## WP-MDB03 post-acceptance gate reconciliation

All seven tracking documents were re-fetched after update and contain the owner acceptance record. Gates 1–9 PASS; Gate 10 awaits explicit formal WP-MDB03 exit acceptance. MDB04 remains gated.


## WP-MDB03 formal closure — 2026-12-25

WP-MDB03 is Closed / Accepted — Design Complete by explicit user acceptance. Scope-audit Section 79 is authoritative; Gates 1–10 PASS. DR-01–DR-07 and DR-08 Option A are accepted. Findings F01–F29 remain implementation/remediation requirements for later governed work; tests run 0; no source/test/live changes or runtime verification. WP-MDB04 is next planned and not started.


## Authoritative checkpoint — WP-MDB03 closed; WP-MDB04 started — 2026-12-25

WP-MDB03 is formally Closed / Accepted by explicit owner confirmation. Its ten exit gates passed; DR-01–DR-07 and DR-08 Option A are binding. F01–F29 remain open for controlled downstream remediation and do not invalidate acceptance of the design package.

WP-MDB04 — Provisioning & Initialization Design — is In Progress — Design Only. Its initial design artifacts are the scope audit, provisioning state machine, role manifest/initializer specification, failure/recovery/test matrix and decision/risk register. The package is bounded to new-project Save Project provisioning and initialization. Existing-project migration remains MDB05; portfolio aggregation/security remains MDB06; implementation remains MDB07; runtime/rehearsal remains MDB08; PG-01 remains mandatory.

No source/test files changed and no tests were run. No spreadsheet/Drive/permission/Script Property/trigger/email/deployment/live operation occurred. Exact role manifest hashes and semantic key/reference rules remain open design evidence; actual Drive ownership/ACL behavior is Not Tested. No live project workbook may be created in MDB04.


## 10. WP-MDB04 design checkpoint — 2026-12-25

WP-MDB04 is actively In Progress — Design Only on the isolated branch. Its current design evidence includes the role manifest/hash and key/reference cross-review, provisioning state machine and sequence diagram, CENTRAL/PROJECT write-order map, existing Project Register API entry-point map, reload-safe status recovery, detailed initializer/independent verifier contract and 17-step failure-injection matrix.

MDB04-01 through MDB04-09 pass at design/specification level. MDB04-10 remains pending explicit owner acceptance. No source/test implementation or execution, live Sheets/Drive operation, migration, merge, deployment, cutover or production use is authorized by this checkpoint. MDB05–MDB08 and PG-01 remain separately gated.


## 11. WP-MDB04 exit audit prepared — 2026-12-25

The formal audit is `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. Design criteria MDB04-01–09 pass at design/specification level; MDB04-10 awaits explicit owner acceptance. WP-MDB04 remains In Progress — Design Only until accepted. No implementation, migration, runtime operation, merge, deployment or cutover is authorized by audit preparation.


## 12. WP-MDB04 closure and forward gate — 2026-12-25

WP-MDB04 is **Closed / Accepted — Design Complete** following explicit owner acceptance. Its exit audit is `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. This closure accepts design deliverables only and does not authorize source/test implementation, test execution, live Sheets/Drive operations, migration, merge, deployment, cutover or production use.

**Next permitted step:** WP-MDB05 — Existing Data Migration Design, design-only. WP-MDB05 remains Not Started until opened as its own bounded package. Any test-copy migration/rehearsal or actual migration requires a separate execution authorization; production migration/cutover remains explicitly gated.


## WP-MDB05 opening checkpoint — 2026-12-25

WP-MDB05 is now **In Progress — Design Only**. Initial deliverables: source-to-target migration matrix; identity/reference/history preservation; reconciliation, rollback and rehearsal plan; decision/risk register. The package must remain finite and evidence-led. Actual row counts, per-project volumes, duplicate/orphan references, formula/value transformation behavior and backup integrity remain Not Tested because no live source snapshot or data movement is authorized. No source/test changes, tests, spreadsheet operations, migration rehearsal, production migration, merge or deployment are authorized.


## MDB05 static sample evidence checkpoint — 2026-12-25

An uploaded workbook copy (CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx) was inspected offline as a provisional sample. It matches the V8 source structure at the tab/header-count level: 30 application tabs / 469 headers, plus Roles and Import_Export_History. It contains 572 application rows across three Projects. Two duplicate Audit_ID groups were identified, neither exact; fourteen Approved Progress_Updates references cross project boundaries and mismatch WBS parents; one blank Activity_ID row is valid Activity-only history and one is invalid Module-only history; one Approval_ID is date-typed; and three published decks carry legacy 32-hex tokens. See the detailed sample exception ledger. The file is not confirmed as the authoritative live migration snapshot; no live Sheets access, source modification, data movement or rehearsal occurred. See the WP-MDB05 migration matrix and identity/risk records.


## MDB05 field-level mapping and exception checkpoint — 2026-12-25

The package now includes six design artifacts: source-to-target matrix, field-level mapping specification, static sample profile/exception ledger, identity/reference/history rules, reconciliation/rollback/rehearsal plan and decision/risk register. The static XLSX sample profile found two non-identical duplicate Audit_ID groups, fourteen Approved cross-project progress references with parent-chain mismatch, one valid Activity-only rejected progress log, one invalid Module-only rejected progress log, one date-typed Approval_ID and three published decks with legacy 32-hex tokens. The detailed report is WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md. The design is not exit-ready: affected data dispositions, PMO_Snapshots scope marker, projection baseline and authoritative source freshness remain unresolved. No live source read, data movement, test or rehearsal was performed.


## Accepted predecessor baseline cross-review — 2026-12-25

A source-level clarification was added to the accepted MDB01 ownership/reference matrix: apiGetRoleAccessAdminData() resolves logical 'roles' to Role_Permissions, not the separate workbook-only Roles tab. This confirms the accepted MDB02/MDB04 exclusion of legacy Roles from active manifests. The accepted MDB02 ADR/allocation matrix and MDB04 role manifest/exit audit headers were also reconciled to reflect their already-recorded owner acceptance and MDB05's current In Progress — Design Only status. No architecture decision was reopened; no source/test or live data change was made.


## 13. MDB05 progress projection algorithm checkpoint — 2026-12-25

The source-backed algorithm for CENTRAL project progress summary is now documented in `WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md` Section 10. It reuses the current read-only WBS projection and summary calculation contract, including parent validation, configured weight basis, childless Activity/Module behavior, effective Task measurement and precision. This resolves the algorithm-definition portion only; source watermark, provenance/completeness publication, live data, Project_Health metadata policy and runtime parity remain open. The earlier MDB05 opening/checkpoint paragraphs that list the PMO_Snapshots discriminator as unresolved are superseded by the later MDB01-based selector clarification in the migration matrix and field-level mapping. PMO_Snapshots remains unexercised because the sample has no rows.

WP-MDB05 remains In Progress — Design Only. No source/test edits, tests, live Sheets/Drive operations, data movement, rehearsal, merge, deployment or cutover occurred.


## 14. MDB05 Project_Health contract conflict — 2026-12-25

A cross-review against accepted MDB02 ADR Section 19.11 found a material target/source mismatch. The target contract defines Project_Health as a derived read-model from the owning PROJECT database; current V8 source stores an editable value on the shared Projects row and no derivation function was located. MDB05 now records this as open dependency MDB05-O10. Preserve legacy values in source-retention evidence only and do not publish them as verified target health until a separate derivation/source contract is evidenced and approved. This supersedes the earlier MDB05 checkpoint that described Project_Health as source-owned metadata for migration. No accepted MDB02/MDB04 decision is silently changed.


## 15. MDB05 summary status and health contract checkpoint — 2026-12-25

The field-level mapping now uses the exact accepted MDB02 Summary_Completeness_Status values: CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA. Progress_Data_Quality remains a separate source diagnostic and must map only through a versioned rule.

The earlier MDB05 recommendation to preserve Project_Health as ordinary target metadata is superseded. Accepted MDB02 ADR Section 19.11 requires Project_Health as a derived read-model; current V8 source stores/updates/filters it but no derivation function was located. This is open dependency MDB05-O10. Preserve the legacy value in source-retention evidence only and do not publish it as verified derived health pending an approved derivation/source contract.


## MDB05 owner directions and target contract supersession — 2026-12-25

The owner confirms CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx is a downloaded sample of the updated Google Sheets database and accepts it as the static design reference. The exact native live execution snapshot/cut-off remains unverified.

The owner attributes the duplicate Audit_ID groups and fourteen approved cross-project Progress_Updates rows to manual database deletion/edit activity and states backend programming should be working normally. This is owner-reported context, not independent proof. No backend defect/fix is assigned from these observations. Preserve the affected rows unchanged; do not deduplicate, normalize, re-key, reassign, re-parent or replay. At execution, verify against the exact snapshot and keep any target-invalid row source-retained/quarantined unless an evidence-backed alternative is separately approved.

The owner selected migration-only replacement handling for the date-typed Approval_ID. Use the existing APR-#### four-digit convention; APR-0001 is only the sample candidate and the full authoritative snapshot must determine the next unused ID. Keep the original cell unchanged in the source retention artifact and use deterministic Source_Row_Identity mapping.

The owner directed complete retirement of Client Presentation. Remove Client_Presentations, Client_Presentation_Publications, Client_Presentation_Export, deck APIs/routes/UI, public Presentation page, and feature-only dependencies in the later implementation package. Keep the Client role and existing read-only PPCS access unchanged. Three sample deck rows are SOURCE_ONLY_RETAINED only; do not migrate or hash tokens. After future decommission deployment, old public deck links cease resolving. See the Client Presentation retirement change record.

Target manifests for future implementation are superseded from V1 to V2: V9 active schema 29 tabs / 456 headers; CENTRAL V2 15 tabs / 222 headers; PROJECT V2 21 tabs / 373 headers. Exact V2 hashes are in the owner decision and retirement change records. MDB04 V1 remains historical acceptance evidence; no other MDB04 design decision is reopened.

The owner authorized a proposed industry-aligned Project_Health algorithm. PPC_HEALTH_V1 is a multi-dimensional RAG proposal (schedule, cost, scope/deliverables/quality, risks/issues, resources/prerequisites) using severity precedence, evidence completeness and baseline controls. 5%/10% schedule/cost bands are proposed PMO starting thresholds, not universal standards; owner approval is still required before implementation.

The owner selected a controlled source write-freeze and verified retention-copy approach for future extraction. No live source freeze, backup, read, data movement, runtime rehearsal, source/test code change, merge, deployment or cutover occurred. WP-MDB05 remains In Progress — Design Only.


## MDB05 owner decisions and current verified checkpoint — 2026-12-25

The owner has confirmed the Version12.23.2026 workbook is the downloaded reference sample, not yet the exact execution snapshot. Duplicate Audit_ID and cross-project Progress_Updates anomalies are owner-attributed to manual deletion/edit activity; no backend defect is assigned, and no backend code changes are proposed. Records remain preserved and are subject to target-safe disposition after the exact snapshot is verified.

The owner selected a target-only APR-#### replacement for the date-typed Approval_ID, subject to full-snapshot next-unused allocation. The Client Presentation feature is retired from future active source/target design; the Client role/PPCS access remains. Target V9/CENTRAL V2/PROJECT V2 counts and hashes are documented. PPC_HEALTH_V1 is owner-authorized as a proposal, but thresholds/baseline/applicability/freshness gates need acceptance before implementation. Controlled source write-freeze and verified retention-copy are the selected future extraction strategy; no live operation is authorized/performed.

At this checkpoint the branch was verified at `9869aea488d2635ec394ff3abe6311aeb0b5fe45`; subsequent tracking-only commits update the exact handoff and scope. WP-MDB05 remains In Progress — Design Only. No tests or source edits, live Sheets/Drive operations, migration, merge, deployment or cutover occurred.

## Owner policy approval checkpoint — PPC_HEALTH_V1 — 2026-12-25

The owner approved PPC_HEALTH_V1 as the starting PMO Project_Health policy, including 5%/10% default schedule-slippage and cost-overrun tolerances. The approval closes the MDB05 owner-policy decision (MDB05-O10) and establishes the complete derivation standard as the approved design contract. Project-specific formally approved tolerances take precedence; incomplete or stale mandatory evidence cannot produce On Track.

This approval does not authorize implementation or live operations. MDB05 remains In Progress — Design Only until its complete evidence-based exit audit and owner acceptance. Source implementation remains under its later approved gate; live snapshot verification, freeze/backup, migration, runtime validation, merge, deployment and cutover remain separately authorized actions.

## MDB05 design exit-audit checkpoint — 2026-12-25

The formal exit-gate audit is recorded in `DOCUMENTATION/WP-MDB05_EXIT_GATE_AUDIT.md`, against design baseline `cd576c9ee49bd3ef7c6ccd1a6b1a80f17a94abfe` on `pms-multidb/project-isolated-databases`. The audit finds the bounded MDB05 design deliverables and technical design criteria specified, including row-level dispositions, V9/CENTRAL V2/PROJECT V2 contracts, owner-approved PPC_HEALTH_V1, deterministic identity/retry rules, existing-project V2 bootstrap, rollback and rehearsal assertions.

**Decision: BLOCKED pending explicit owner acceptance of the entire MDB05 migration design package.** Individual owner decisions are not whole-package acceptance. Following package acceptance, the next design work package is MDB06 — Portfolio Aggregation & Security Design. MDB07 remains gated on accepted MDB02–MDB06 designs.

No live snapshot, freeze, retention backup, data movement, rehearsal, implementation, tests, merge, deployment or production cutover is authorized or claimed by this checkpoint.

## WP-MDB05 owner acceptance and MDB06 start — 2026-12-25

The owner explicitly accepted the entire WP-MDB05 Existing Data Migration Design package. Its exit audit is now **CLOSE / ACCEPTED — DESIGN COMPLETE**. The accepted design does not authorize live source reads, freeze, backup, target creation, migration, tests/rehearsal, merge, deployment or cutover; each remains separately gated.

WP-MDB06 — Portfolio Aggregation & Security Design is now **In Progress — Design Only** on the same branch. Its initial source review and baseline artifacts are:
- `WP-MDB06_SCOPE_AND_EXIT_AUDIT.md`
- `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md`
- `WP-MDB06_DECISION_AND_RISK_REGISTER.md`

The existing feature/KPI set is the parity baseline; no new portfolio module or KPI is introduced.


## MDB06 progress checkpoint — 2026-12-25

MDB06 remains **In Progress — Design Only**. The current checkpoint reconciled direct UI consumers in `SOURCE_CODE/index.html` with the existing portfolio/report/snapshot/digest API inventory and the accepted MDB03 endpoint authorization matrix. Exact UI call signatures and scope rules are recorded in `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md` Section 12.

The design now explicitly treats browser-supplied Project_ID as requested business scope only; central role/assignment/page/module/action policy and current registry/provisioning verification remain mandatory before project database access for every role. MDB03 V1 schema counts are historical and superseded by the accepted MDB05 V9/V2 target contracts.

Remaining MDB06 work: nested service/background call-graph reconciliation, same-request source/watermark and partial-result envelope, Employee_ID identity evidence gate, complete security/partial/failure regression specification, and separately authorized non-production performance measurement before any numeric fan-out limits. No source/test/schema/workflow changes, tests, live operations, performance measurements, merge, deployment, migration or cutover occurred.


Additional MDB06 checkpoint: static nested-call-graph review opened findings F06-07–F06-11 covering repeated public API composition, mutating dispatch-ledger reads, synthetic Administrator scheduled-job context, snapshot-history read recomputation, and zero-filling unavailable digest values. Controls are documented in the MDB06 matrix and decision/risk register. Finding count: 11 open / 0 closed. Design-only restrictions unchanged.


MDB06 service-contract checkpoint: the logical request lifecycle, reusable per-project read snapshot, stable watermark requirement, transient API coverage/response envelope, read-only GET boundary, distinct scheduled-job principal and failure semantics are documented in matrix Section 14 and decisions D18–D24. No schema/KPI/enum expansion. Next: regression traceability, exact watermark representation and full nested/background caller inventory. Design-only.


MDB06 regression checkpoint: test specification T01–T28 is now mapped to authorization, read isolation, coverage, null/zero, schema/read-side effects, snapshot/digest, scheduled job, privacy, identity and performance boundaries. Existing test files are mapped for reuse; no tests run. Findings F06-12/F06-13 add read-side schema mutation and mutation-lock contention. Total 13 open / 0 closed.


MDB06 watermark checkpoint: transient OUTBOX_WM_V1 and before/after source-read protocol are specified in matrix Section 16 / decision D25. Uses existing metadata/outbox only; no schema addition. Full scan cost unmeasured and any optimization is MDB08-only with separate authorization. MDB07 must pin canonicalization/hash test vectors. Watermark limitations are explicit.


MDB06 evidence gates: Employee_ID global uniqueness remains unproven without a separately authorized complete data audit; portfolio workload cannot merge by name. The exact Event_Hash writer/reader algorithm remains an MDB07 prerequisite; the MDB02 ADR specifies the field and canonicalized envelope but not its byte-level algorithm. OUTBOX_WM_V1's outer SHA-256 does not claim to verify the stored Event_Hash content.


MDB06 UI RPC reconciliation: confirmed one dashboard gateway (PMS_SERVER_RUN → apiDispatch) and closed allowlist; 80 distinct UI RPC methods were statically reconciled. D26 preserves the gateway while requiring server-defined request schemas, typed scope and server-created context. Endpoint-specific authorization and registry/manifest/lifecycle checks remain mandatory.


MDB06 scheduled-job and side-effect lifecycle checkpoint — 2026-12-25

Static source review completed the scheduled digest, snapshot, escalation and dispatch-ledger lifecycle inventory. The detailed classification is in matrix Section 18. Schedule replacement can partially complete; the scheduled worker currently uses legacy Script Properties and a synthetic Administrator-shaped audit context; snapshot history GET can recompute and initialize schema; escalation GET holds a mutation lock; and dispatch-ledger GET mutates stale PENDING rows. Added regression specification T29 and open finding F06-14. MDB06 remains Design Only, 14 open / 0 closed findings, T01–T29 specified but not run. No source/tests/live operations or paid services used.


MDB06 internal consistency audit checkpoint — 2026-12-25

Completed the internal consistency audit against accepted MDB02–MDB05 contracts; report: `WP-MDB06_EXIT_GATE_AUDIT.md`. Corrected scheduler regression T29 to the accepted single bounded global scheduler/CENTRAL configuration design (no per-project triggers). Design-level metric mapping, auth-before-open, partial coverage and T01–T29 specification pass; quantitative fan-out remains MDB08-only, Employee_ID uniqueness unproven, and Event_Hash writer/reader canonicalization remains an MDB07 prerequisite. Audit result HOLD pending explicit owner acceptance. MDB06 remains In Progress — Design Only; 14 open / 0 closed findings. No source/tests/live operations or paid services used.


## WP-MDB06 owner acceptance and formal closure — 2026-12-26

**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.


## WP-MDB07 start checkpoint — 2026-12-26

The owner instructed continuation after MDB06 acceptance. WP-MDB07 is now In Progress on the existing branch in controlled source/mock mode. The approved scope, exclusions and increment sequence are recorded in `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and `WP-MDB07_IMPLEMENTATION_MATRIX.md`.

MDB07-01 adds a pure V9 role-manifest implementation and Node regression specification. It reproduces the accepted CENTRAL V2 (15 tabs / 222 headers) and PROJECT V2 (21 tabs / 373 headers) targets and their approved SHA-256 values. Legacy V8 schema source is unchanged; Client Presentation tables are excluded. Tests are authored but NOT RUN. No Actions, live Sheets/Drive operations, runtime, migration, merge, deployment or cutover occurred. MDB07-01 remains pending executable verification.




## WP-MDB07 implementation checkpoint — 2026-12-26 (MDB07-01 / MDB07-02)

MDB07 is In Progress — Controlled Source/Mock Implementation. MDB07-01 adds V9 CENTRAL/PROJECT role manifests; all seven checked-in cases passed in an isolated compatibility harness, while native Node execution remains unverified. MDB07-02 adds `PMS_EVENT_SHA256_V1` canonical event-hash helpers, a formal field/serialization decision and eight regression cases; all eight passed in the compatibility harness. Native Node checkout was blocked by outbound GitHub DNS; no Actions were triggered.

The V8 single-workbook schema remains unchanged. No database schema, live Sheets/Drive, runtime, migration, merge, deployment or cutover operations occurred. The event-hash helper is not yet connected to mutation writers, central ingestion or the watermark reader; future paths must reuse the same functions. See `WP-MDB07_IMPLEMENTATION_MATRIX.md` and `WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md`.




## WP-MDB07 checkpoint — MDB07-03 typed contexts — 2026-12-26

Added trusted CENTRAL config lookup, exact role-manifest physical verification, and private branded/frozen/non-enumerable CENTRAL/PROJECT context constructors. Ten checked-in tests passed in isolated compatibility harness. The new central resolver uses only the configured Script Property and has no active-workbook fallback. The Project factory checks ACTIVE/VERIFIED/SUCCEEDED registry, metadata, manifest, spreadsheet ID, terminal provisioning journal and same-project authorization evidence.

The actual Project resolver and endpoint authorization-before-open path remain not started. The Project factory does not prove call ordering; it must only be used by the later private resolver after central authorization/registry validation and exact project open. Native Node/runtime remain untested; no live resources or Actions were used.




## WP-MDB07 checkpoint — MDB07-04 central authorization and project resolver — 2026-12-26

Added private CENTRAL auth/permission/assignment resolution and a PROJECT registry/journal resolver. It enforces permission/assignment before registry reads, unique Project/registry/database/file/provisioning Operation IDs, ACTIVE/VERIFIED/SUCCEEDED, V9/PROJECT V2, terminal provisioning evidence, and exact project workbook open only after the CENTRAL gate. Uses existing session token hash behavior, canonical User_ID assignment precedence and canonical Assignment_Status precedence. The Project context factory requires branded server-only authorization evidence.

Final test fixtures have been updated after hardening, but exact-head full-suite verification remains pending; earlier mock results are not carried forward as final proof. No endpoint migration, runtime, live operations, Actions, migration, merge or deployment occurred.




### MDB07-04 resolver hardening checkpoint — 2026-12-26

The private resolver now uses existing bearer hash semantics and canonical assignment precedence; enforces unique Project_ID / Project_Database_ID / Spreadsheet_ID / Provisioning_Operation_ID; requires one central Projects row; and verifies consistent provisioning journal operation/request identities with matching activation and terminal file bindings. PROJECT contexts require branded authorization evidence. Final current-HEAD regression verification is pending; no endpoint/CRUD conversion or runtime operation has yet occurred.




## WP-MDB07 checkpoint — MDB07-04 verified / MDB07-05 first read-only pilot — 2026-12-26

The five checked-in suites passed 46/46 in the isolated compatibility harness: manifest 7, Event_Hash 9, context 11, authorization/resolver 13 and employee-directory service 6. This is not native Node or Apps Script runtime evidence.

The existing `apiGetProjectEmployeeDirectory(projectId)` now uses the CENTRAL auth context, `Team_Workload.view` permission/assignment gate, server-selected PROJECT context and project-local `Team_Workload` read. The existing employee suggestion UI consumer and `{ success, employees }` response remain unchanged. Two-project local Assignment_ID/Employee_ID collision isolation passes.

The endpoint remains behind the existing legacy global RPC authentication pre-check. Global authentication-gateway transition is not included in this pilot. No other endpoint, generic CRUD path, live Google operation, migration, merge or deployment occurred.


## WP-MDB07 checkpoint — second read-only pilot and explicit progress-evidence context — 2026-12-26

Both existing read-only service pilots are in place: `apiGetProjectEmployeeDirectory` reads project-local Team_Workload after `Team_Workload.view` resolution; `apiGetGanttAndBaselines` reads CENTRAL Projects and the PROJECT-local Module, Activity, Task, Progress_Updates, Schedule_Dependencies and Project_Baselines after `Gantt_Chart.view` resolution.

The Gantt dependency audit found a hidden legacy Progress_Updates lookup for binary milestone evidence. The evidence-row source is now explicit through the task-progress/WBS projection helper chain; Gantt passes project-local evidence rows. Legacy callers omitting the optional argument retain their single-workbook fallback.

The seven dedicated multi-database suites pass 58/58 in the isolated compatibility harness. Native Node, Apps Script runtime, browser, live Google resource access, Actions and deployment remain untested/not performed. The global RPC/direct-call legacy authentication pre-check remains a transition dependency. See the MDB07 Gantt and progress-evidence decision records.




### MDB07-05C WBS/schedule read-only pilot — 2026-12-26

The existing `apiGetProjectWbsAndSchedule(projectId)` now resolves CENTRAL authentication and `WBS_Schedule.view`, reads CENTRAL `Projects`, and reads PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies` and `Progress_Updates` only through the selected PROJECT context. Task effective actual progress reuses the evidence-aware WBS projection output to avoid a second legacy fallback.

Six focused WBS-service tests pass. The eight dedicated MDB07 suites pass 64/64 in the isolated compatibility harness. The broader progress-measurement test still reports 10/12 due stale V7 migration expectations. Native Node/runtime, browser and live operations remain untested. The global legacy API pre-auth wrapper remains a transition dependency.




### MDB07 endpoint candidate screen — 2026-12-26

No fourth endpoint was selected. `apiGetProjectOverviewData` is too broad for a single bounded conversion; `apiGetTeamWorkloadData` remains blocked by unproven global Employee_ID uniqueness/no-name-merge; `apiGetProjectRegisterData` requires portfolio-wide completeness-aware fan-out; and `apiGetScheduleRiskData` requires a separate Safe Phase 15 adapter audit. See `WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`.

Next bounded step: static audit/design of the legacy global RPC authentication gateway transition. Keep that work separate from further endpoint conversion. No gateway source change is authorized by this screening note.




### MDB07 global RPC gateway transition audit — 2026-12-26

Static audit completed; implementation not started. The legacy `apiDispatch` and direct-call wrappers still authenticate through `getCurrentUserContext_()`, whose session/user/role/assignment storage path uses `getMasterSpreadsheet_()` / `SpreadsheetApp.getActiveSpreadsheet()`, not the accepted Script-Property-selected CENTRAL context. The three new read-only service pilots add CENTRAL validation inside their endpoint bodies, but this does not migrate the global gateway.

Legacy differences include non-unique session-token lookup, assignment-source failure swallowing, email-over-User_ID assignment matching and login-time `ensureHybridAuthTables_()` schema mutation. See `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`. Next bounded task: design/test one request-scoped CENTRAL principal and dispatcher transition; no source implementation or endpoint conversion in that audit.




### MDB07-06 global RPC gateway transition — design plan complete, implementation not started

Static audit identified the active-workbook legacy authentication path in `apiDispatch` / direct-call wrappers, non-unique legacy session selection, swallowed assignment-source errors, email-over-User_ID assignment behavior, and schema-repair side effects in login. The target architecture is documented in `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`.

Proposed sub-increments: 06A central request context per dispatcher request; 06B CENTRAL login/logout lifecycle with no schema repair during login; 06C closed-allowlist method authorization inventory; 06D reuse of the dispatcher request context in the three converted read pilots. No gateway source change has been made. Do not change generic storage routing or endpoint conversions as part of the gateway audit.


## WP-MDB07 checkpoint — Project Register pilot; Team Workload identity blocker — 2026-12-26

Project Register is now the fourth read-only service pilot. It checks the CENTRAL-derived `Project_Register` page policy, filters non-admin users to assigned Project_IDs, rejects duplicate central Project_ID records and resolves each visible project independently with `WBS_Schedule.view`. It reads only the project-local Module, Activity, Task and Progress_Updates tables. The original response shape and archive filter remain unchanged; denied or unavailable progress is explicit null/status rather than zero.

The new page helper `assertPmsPageAccess_()` checks branded/frozen CENTRAL user context and role page access. The dedicated page-access tests pass 4/4; Project Register tests pass 6/6.

Team Workload was audited but not converted. Its cross-project utilization rollup joins records by Employee_ID or Employee_Name. Global Employee_ID uniqueness is unproven and Employee_Name is unsafe as identity. Keep the endpoint unchanged pending a separate accepted global person-identity/rollup contract. See `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`.

The selected ten-suite compatibility total is 75/75. Six older current-user/apiDispatch tests are excluded from this total because the isolated harness does not implement their full dispatcher/cache runtime. The separate progress contract suite remains 10/12 due two stale V7 schema/migration assertions. Native Node, Apps Script runtime, browser, live Google resource operations, GitHub Actions and deployment remain untested/not performed.

Next gate: obtain a runtime-faithful validation path for the six current-user/apiDispatch tests, then assess global auth gateway transition separately. Do not batch-convert endpoints or bypass Employee_ID identity uncertainty.




## WP-MDB07 verification correction — full authorization and dispatcher suite — 2026-12-26

The previously excluded six current-user/`apiDispatch` tests now pass. The isolated compatibility harness was corrected to emulate Apps Script's shared global namespace across .gs files and resolve the Security.gs reference to the trusted authenticated-user assertion helper. The full authorization suite passes 20/20.

The complete selected ten-suite set passes 81/81: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch 20, employee directory 6, progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6 and page access 4. This remains mock/compatibility evidence, not native Node or Apps Script runtime verification. The Team Workload endpoint remains blocked until its cross-project employee identity contract is settled.




## WP-MDB07 hardening checkpoint — reuse the authenticated request context — 2026-12-26

All four converted read services now reuse the branded/frozen CENTRAL request context established by `apiDispatch` or the direct-call guard through `getOrCreatePmsCentralRequestContext_()`. The helper bootstraps a context only when none exists, verifies that it is observable, and fails closed otherwise. This avoids duplicate CENTRAL database opens and authentication reads inside one request.

The helper passes 6/6; the full authorization/current-user/API dispatch suite passes 21/21, including the same-context/one-CENTRAL-open integration assertion. The four service suites remain 24/24. The full eleven-suite selected compatibility set passes **88/88**. This is mocked compatibility evidence only; native Node and Apps Script runtime remain untested. Team Workload remains blocked pending global person-identity policy.




### MDB07-06C allowlist inventory complete — next bootstrap read ownership follow-up

The current 81-method dispatcher allowlist is mapped across 12 source modules with eight new static regression cases passing. The inventory records the permission gate for every method, the four PROJECT-context services, authenticated bootstrap/session routes, lifecycle exceptions and the intentional public tokenized deck route. One public non-allowlisted import-preview alias remains documented as a compatibility exception; it delegates to the Administrator-gated allowlisted target and is not used by the current UI.

The 15-suite selected MDB07 set is 118/118 in the shared-global compatibility harness. MDB07-06A, 06B, 06D and 06C now have source/mock or audit evidence. Native/runtime/live/browser/Actions remain untested.

Next bounded source task: route only the CENTRAL-owned display reads within `apiGetBootstrapData` (System_Settings, Users, Project_Assignments) through the explicit CENTRAL request context while preserving existing response/privacy/Users_Admin.view behavior. Do not redirect generic table readers globally. Resolve the import-preview alias in a separate decision.




### MDB07-07A CENTRAL bootstrap reads — implemented/source-mock verified

The existing `apiGetBootstrapData()` uses the shared request-scoped CENTRAL context for System_Settings, Users, Project_Assignments and Auth_Credentials. It retains its response shape, client-visible setting whitelist, Users_Admin.view user-data gate, user-field sanitization and assignment/password-login display behavior. No generic table/cache reader remains in this endpoint.

Five focused tests pass, with User Admin path, authorization and allowlist regression suites also passing. The selected MDB07 compatibility set is 123/123 across 16 suites. Native/runtime/browser/live/Actions gates remain untested. The import-preview alias remains a separate compatibility question; generic database readers remain unchanged.

Next bounded increment: static audit one narrow PROJECT-only read service and its full helper/table/UI dependency set before deciding whether to convert it.




### MDB07-07B Project Reference Names read-only pilot — implemented/source-mock verified

`apiGetProjectReferenceNames(projectId)` now authorizes `Team_Workload.view` then resolves `WBS_Schedule.view` through CENTRAL before reading any PROJECT data. CENTRAL Projects and PROJECT Module/Activity/Task/Team_Workload are read through their correct contexts. Existing details-modal caller and response contract are preserved. Two-project collision tests confirm local ID separation.

Six focused service cases pass; the allowlist inventory remains 8/8 with this endpoint reclassified as PROJECT-resolver. The selected MDB07 test baseline is 129/129 across 17 suites in the shared-global compatibility harness. Native/runtime/browser/live/Actions remain untested.


### MDB07-07C Client Project Options CENTRAL read — 2026-12-26

The Client workspace project-selector endpoint `apiGetClientProjectOptions()` was moved from the legacy active-workbook generic reader to the trusted request-scoped CENTRAL context. It reads only CENTRAL `Projects`, preserves the Client-only role and Projects.view gates, assignment filtering/recheck, archived-row exclusion, response shape and existing UI caller. No PROJECT database is opened.

Seven focused Node test cases were added; eight deterministic behavior checks against the committed endpoint source passed in an isolated V8 compatibility harness at `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`. The checked-in Node test file was not run under Node, and no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit one bounded read-only service and all its helper/UI/authorization/storage dependencies before choosing a further conversion. Keep the Team Workload person-identity blocker and public import-preview alias compatibility question unchanged.


### MDB07-07D Progress and Weekly Reports PROJECT read service — 2026-12-26

The bounded single-Project `apiGetProgressAndWeeklyReports(projectId)` endpoint now uses the trusted request-scoped CENTRAL context and registry-selected PROJECT context. It reads CENTRAL `Projects`; PROJECT `Progress_Updates`, optional `Weekly_Reports`, `Module`, `Activity` and `Task`. The existing Progress.view and WBS_Schedule.view gates, optional Weekly_Reports.view behavior, UI caller, response structure, Project Team Member log filter and calculation semantics remain unchanged.

The source audit found a hidden legacy context leak: progress projection/task calculation could read Progress_Updates through the active-workbook generic reader when explicit evidence rows were omitted. The endpoint now passes its PROJECT-local evidence snapshot explicitly to both calculation paths. Blank/whitespace Project_ID is rejected before context creation; duplicate CENTRAL Project_ID rows fail closed.

Nine checked-in Node regression cases were added. Ten deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`. The checked-in Node test file was not run under Node; checkout failed on GitHub DNS resolution and no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit one bounded read-only service and its complete helper/UI/authorization/storage dependencies before another conversion. Do not batch-convert or reroute generic readers globally.


### MDB07-07E User Administration CENTRAL read service — 2026-12-26

The User Administration list endpoint `apiGetUsersList()` now reads `Auth_Credentials`, `Project_Assignments` and `Users` through the same request-scoped CENTRAL context. The existing Users_Admin.view gate remains first; assignment grouping/deduplication, active credential status, safe-field projection, actor value, response structure and UI callers remain unchanged. No PROJECT database is opened.

Seven checked-in Node regression cases were added. Seven deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `9fa7a119de42e6500c33d96a21193b6a91d73e75`. The checked-in Node test file was not run under Node; checkout failed on GitHub DNS resolution and no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit one bounded read-only service and all its helper/UI/authorization/storage dependencies before another conversion. Do not batch-convert or reroute generic readers globally.


### MDB07-07F Role Access Administration CENTRAL read service — 2026-12-26

`apiGetRoleAccessAdminData(projectId)` now reads CENTRAL `Role_Permissions` and `Users` through the request-scoped CENTRAL context. Existing Projects.view authorization, Administrator/global-viewer behavior, non-Administrator empty privileged arrays, sensitive-field redaction, current-user metadata, response structure and UI caller are preserved.

Six checked-in Node regression cases were added. Six deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `bb698f483a6defddeab5887cefca3ce63dfa5c44`. The checked-in Node test file was not run under Node; checkout failed on GitHub DNS resolution and no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

The Alert Thresholds endpoint was audited and deferred: it aggregates multiple visible projects, uses legacy active-workbook reads for project-local Team_Workload and merges people by Employee_ID or Employee_Name. The global identity contract remains unresolved; it requires a separately designed portfolio service with coverage/provenance controls. See `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md`.

Next: audit one bounded CENTRAL-only or single-Project read service before another conversion. Do not batch-convert or reroute generic readers globally.


### MDB07-07G Project Overview composite read — 2026-12-26

`apiGetProjectOverviewData(projectId)` now uses the request-scoped CENTRAL context for the `Projects` identity row and the registry-selected PROJECT context for execution/reporting records: Module, Activity, Task, Progress_Updates, Deliverables, Risks, Issues, Milestones and Weekly_Reports. Approvals remains a conditional PROJECT read for Administrator or explicit Approvals.view.

The existing Projects.view and composite source-view permission checks remain before PROJECT resolution. Blank Project_ID is rejected before context creation. The PROJECT-local Progress_Updates snapshot is passed explicitly to the progress projection to prevent hidden legacy active-workbook evidence reads. Existing UI caller, response shape and progress/reporting calculations are preserved.

Twelve checked-in Node regression cases were added. Twelve deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `31e0dea30dc541022160859db68f11b2b7990797` (source commit `8fb6c66c62e4e476fcd7fb1a94262bc5590729e6`). The endpoint also preserves legacy `yyyy-MM-dd` serialization for Date-valued source fields. The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit one additional bounded read-only service before another conversion. Do not batch-convert or reroute generic readers globally.


### MDB07-07H Project Module Report read/export — 2026-12-26

`apiGetProjectModuleReportData(projectId, moduleKey)` now reads CENTRAL `Projects` and its selected module source through the typed CENTRAL/PROJECT contexts. Existing view/export permissions, Project Progress WBS_Schedule.view gate, module map, response shape and UI export/print caller remain unchanged.

Project Progress passes the full PROJECT Progress_Updates snapshot explicitly to the WBS projection while preserving the Project Team Member output filter. Procurement/Financial normalization uses a PROJECT V2 manifest-derived contract rather than the hidden active-workbook `getPhase10StorageContract_()` helper; existing alias normalization and mutation lock remain. Date-valued fields preserve legacy `yyyy-MM-dd` serialization.

Twelve checked-in Node regression cases were added. Twelve deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `4208742d9a7ae5510ebcede2ea2414e9c9874d5d` (source commit `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5`). The checked-in Node test file was not run under Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit one additional bounded read-only service before another conversion. Do not batch-convert or reroute generic readers globally.


### MDB07-07I Portfolio multi-Project context aggregation — 2026-12-26

`apiGetPortfolioData(filters)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables. Existing Portfolio.view/composite source permissions, assignment visibility, filters, archive policy, KPIs, progress semantics and response contract are preserved.

Each Project's own Progress_Updates snapshot is passed explicitly to its WBS projection. Resolution or required source-read failure aborts the aggregate rather than silently undercounting visible projects. Calculation-level progress unavailability retains its per-project marker and suppresses the portfolio average. includeArchived is normalized once for both privilege and filtering; Date serialization remains legacy-compatible.

Fourteen checked-in Node regression cases were added. Fourteen deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b` (source commit `cd4d2eecafa954d6354412d0b67b83d9873d717f`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: statically audit the Executive Dashboard and Team Workload cross-Project aggregations; keep person identity and source coverage explicit and do not merge employees by name.


### MDB07-07J Typed context reader Date compatibility — 2026-12-26

The typed `getPmsContextTableRecords_()` adapter now converts Date-valued cells to the legacy `yyyy-MM-dd` representation using the Apps Script project time zone. Non-Date values, blank-row omission, row indexes, manifest ownership and exact header checks remain unchanged.

Eight checked-in Node regression cases were added. Eight deterministic behavior checks passed against committed reader source in an isolated V8 compatibility harness at `89580fee41b4a98983ee3edecc6727eabc313771` (source commit `cc227ca390180067e64ae645d273aceb95169347`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

The cross-Project Team Workload and Executive Dashboard endpoints remain deferred pending global person identity and portfolio source-coverage contracts; see `WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md`.

Next: audit one remaining read-only service such as Schedule Risk or Cross-Module Work, one bounded endpoint at a time.


### MDB07-07K Schedule Risk multi-Project read — 2026-12-26

`apiGetScheduleRiskData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Activity, Task, Milestones, Deliverables and Permits. Existing privileged management, Projects.view and composite source-view gates remain; activeProjectId is still only the focus marker.

Duplicate CENTRAL IDs fail closed. Required project resolution/source-read failures propagate rather than silently omitting risk items. Existing lookahead, deadline event/fallback/actual-date/status/permit rules, ordering, counts, digest and response contract remain unchanged.

Thirteen checked-in Node regression cases were added. Thirteen deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `38dffc1c0caca8730c9175a4316ce5310d245bac` (source commit `2d6e6d52239567afffde0bdaa3fbc7434077fc10`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: audit Cross-Module Work separately before selecting another conversion.


### MDB07-07L Cross-Module Work multi-Project read — 2026-12-26

`apiGetCrossModuleWorkData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Activity, Milestones, Deliverables and Permits. Existing privileged management, Projects.view and composite source-view gates remain. Assigned/global visibility, activeProjectId input behavior, module mappings, date/owner/progress selection, done-status/risk-state calculations, lookahead and response behavior remain unchanged.

Duplicate CENTRAL IDs fail closed. Required resolution/source-read failures propagate rather than silently returning empty arrays. Legacy Phase 11/15 active-workbook source helpers are removed from the endpoint.

Thirteen checked-in Node regression cases were added. Thirteen deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `55779c41589e75c4acd51388a86e261364be6ff6` (source commit `575db35f25ba528726ccee1f92a9afcfb317e7fa`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: audit another bounded read-only service and its complete UI/helper/permission/storage dependencies before selecting a conversion.


### MDB07-07M Procurement and Financial Project read — 2026-12-26

`apiGetProcurementFinancialData(projectId)` now uses a registry-selected PROJECT context for Procurement_Logistics, Financial_Monitoring and Module. Existing Procurement_Logistics.view and Financial_Monitoring.view checks remain before resolution; whitespace-only Project_ID is rejected. The Phase 10 mutation lock remains around reads, normalization, summaries and diagnostics.

Phase 10 storage contracts derive from the immutable PROJECT V2 role manifest. The shared `getPhase10WriteCompatibility_()` helper accepts an optional supplied contract without changing existing callers; schema diagnostics retain physical row indexes. Existing alias normalization, committed/budget/actual/variance/burn calculations, procurement summaries, Module filtering, response keys and permission capabilities remain.

Twelve checked-in Node regression cases were added. Twelve deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `b5de8bf6a767265823ade8740713523b05bdfd63` (source commit `8c03a3d8af60dd0de1581418a28bd6d0503aba70`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: audit the Phase 10 reconciliation CSV export independently before conversion.


### MDB07-07N Phase 10 reconciliation CSV PROJECT export — 2026-12-26

`apiExportPhase10ReconciliationReport(projectId)` now uses the registry-selected PROJECT context after both Procurement_Logistics.view and Financial_Monitoring.view checks. It reads Procurement_Logistics and Financial_Monitoring through typed PROJECT reads. The Phase 10 mutation lock remains.

Contracts derive from the PROJECT V2 role manifest; physical row indexes remain available to schema diagnostics. Existing reconciliation issue classifications, recommended actions, metadata-only CSV privacy, escaping, row count, truncation/example cap and response fields remain unchanged. Blank/whitespace Project_ID fails before permissions; required read failures propagate.

Ten checked-in Node regression cases were added. Ten deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `f27be6cfe3604d2169b2906ea602bcb448a5c526` (source commit `49dd71efb781c6efd019fb1639161b6f7360814b`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: audit another bounded read-only endpoint before conversion.


### MDB07-07O Scoped CSV export context binding — 2026-12-26

All four `apiExportScopedDatasetCsv(datasetKey, projectId)` paths now use typed contexts: selected PROJECT Team_Workload, Procurement_Logistics and Financial_Monitoring, plus CENTRAL Projects and per-visible-Project Module/Activity/Task/Progress_Updates for Portfolio.

Existing permission gates, filenames, row filters, CSV headers, audit labels and response contract remain. Portfolio progress evidence is project-local; duplicate CENTRAL IDs fail closed; required source failures abort preparation. CSV serialization still precedes success audit; audit persistence failure remains uncertain/not verified.

Fourteen checked-in Node regression cases were added. Fourteen deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe` (source commit `1719fb2e7c758dee820a5ed39229a8c1bcd40e98`). The checked-in Node test file was not run by Node; no Actions run was returned. No live Google, runtime, browser, migration, merge or deployment operation occurred.

Next: audit the system readiness/status endpoint separately from business-data reads.


### System Readiness role-aware audit — 2026-12-26

`apiGetSystemReadinessStatus(activeProjectId)` remains deferred. It audits one active workbook with the legacy V8 single-database schema and does not inspect the selected PROJECT database. A CENTRAL-only substitution would not establish whole-system readiness. The flat tab inventory/single spreadsheet metadata need a separate role-aware CENTRAL/PROJECT response and UI decision. Apps Script trigger/digest checks remain separate operational diagnostics.

See `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md`. No source/UI/schema/live-resource changes were made.

Next: audit another bounded business-data endpoint; do not claim multi-database readiness from the existing endpoint.


## MDB07 read-service audit update — 2026-12-26

The Executive Dashboard portfolio read is audited and deliberately deferred. It remains a multi-Project legacy active-workbook consumer with unresolved cross-Project employee identity, source completeness/provenance, central audit scope, per-Project Phase 10 contract and explicit progress-evidence requirements. Project Register is already context-bound and is not a duplicate conversion target. See `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`. No source/test/live changes were made by this audit. MDB07 remains In Progress.


## MDB07 bootstrap audit update — 2026-12-26

`apiGetBootstrapData()` has been audited and confirmed as an already CENTRAL-context-bound service. No source conversion is needed. Its typed CENTRAL authentication/assignment reads and redacted UI response are documented in `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`. This does not add source-conversion or test credit to MDB07; the work package remains In Progress.


## WP-MDB07 monitoring reconciliation — 2026-12-26

The MDB07 work package remains In Progress. The current implementation matrix and status tracker supersede the historical early checkpoint that listed only MDB07-01 as implemented. The latest source/test checkpoint is `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`; the branch HEAD at the time of the first status-table reconciliation was `0c8f29ff929e8c7e9b4c3e4d2d456cbacc48a1c3`; later tracking/index/handoff corrections are also documentation-only. Resolve the current branch ref before the next session. The remaining work is not limited to further read endpoints: the approved MDB07 scope also requires bounded writer/reader integration, idempotency/failure-recovery evidence, regression/security verification and a formal exit audit. MDB08 and PG-01 remain gated.

 
## Current execution checkpoint — MDB07-06E1 (2026-12-26)

Project Register provisioning has entered its first bounded source increment. The pure request contract and checked-in test specification are committed as `SOURCE_CODE/ProjectProvisioningRequest.gs` and `tests/project_provisioning_request.test.js`. Six isolated source-level checks and static syntax/service-boundary checks passed; the native Node suite remains NOT RUN. No API/UI integration or resource writes occurred.

**Next permitted action:** execute and review the native E1 test suite and exact diff. Do not begin MDB07-06E2 reservation/journal or Drive creation until E1 evidence is reviewed. WP-MDB07 remains In Progress; MDB08 and PG-01 remain gated.


## E1 review update — 2026-12-26 (supersedes earlier provisional evidence)

- Corrected the pinned versioned canonical SHA-256 vector to `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. The earlier vector was incorrect and is superseded.
- Tightened numeric normalization to reject booleans and objects; blank strings use the approved default. Added regression assertions for those invalid types.
- The Project Register UI still includes a caller-supplied `Project_ID` field in its submit payload. The E1 contract rejects it by design. E5 must remove it from the create request; do not weaken E1.
- Source and test syntax compilation plus static service-boundary review passed. Eight focused Node test cases are authored. **Native `node --test` execution remains NOT RUN** because the execution environment could not resolve github.com for a branch checkout. No native test success is claimed.
- E1 remains In Progress. Do not begin MDB07-06E2 until native execution is available and the corrected vector/tests are reviewed.


## MDB07-06E1 — Native Node regression execution result (2026-12-26)

**Result: PASS — 8 tests passed, 0 failed, 0 skipped.**

- Executed the checked-in command: `node --test tests/project_provisioning_request.test.js`.
- Runtime: Node.js `v22.16.0`.
- Source under test was verified byte-for-byte against the current GitHub branch blob SHA `2c6452ecf9151b6167e0f093fdcc8ba49932f4b0`.
- Test file was verified byte-for-byte against the current GitHub branch blob SHA `1cf5fcea7ac8cf6dada90c402f75d0a49524f3b2`.
- Covered normalization/defaults; property-order-independent canonical JSON/fingerprint; Request_Key exclusion; Unicode NFC; server-generated identifier rejection; unknown/derived field rejection; invalid required/type/numeric/date/enum/WBS-depth inputs; and versioned SHA-256.
- The first execution exposed a cross-realm plain-object guard incompatibility between Node's `vm` test context and the source's realm-local `Object.prototype` comparison. Corrected the source guard to recognize ordinary objects across realms while rejecting non-record object types. The corrected source was committed as `644b16f44dff119515160b528810d5bd5c9a6f70`; the exact committed source and exact checked-in test file were then rerun successfully.
- This is native Node regression evidence, not Apps Script runtime, browser, Google Sheets, Drive, or live integration acceptance.

**E1 disposition:** Native regression gate satisfied. E1 may be marked source/test complete subject to normal code review. Proceed to MDB07-06E2 only as a separate bounded increment: design/implement typed CENTRAL reservation and operation-journal primitives, backed by mocks and failure-path tests. Do not create live resources, alter production schema/data, migrate, deploy, merge or cut over.


## E1 architecture-alignment correction — 2026-12-26

A cross-review against the accepted MDB04 provisioning design found that `Project_Health` is a derived CENTRAL summary field, not an initial Project Register business input. The E1 request contract has therefore been corrected to reject caller-supplied `Project_Health`, alongside the already-rejected derived progress values. The Projects reservation must leave `Project_Health`, `Overall_Planned_Progress` and `Overall_Actual_Progress` blank before the first verified project-source projection; `Summary_Completeness_Status` is `UNAVAILABLE`. The reserved Project_Database_ID may populate `Summary_Source_Database_ID`; summary watermark/as-of/calculation version remain blank.

- E1 now contains **21 ordered business fields**, not 22.
- Corrected V1 fixture SHA-256: `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. Earlier vectors are superseded.
- Source commit: `b32ffc91306bf2701004d6ada266b657829c4a82`; exact source blob: `fffbffb897fd213a2c10f5582dc995011a0eb612`.
- Test commit: `5aff1aa52cfb78a305f7bf80faa50bfa8d619f9b`; exact test blob: `27fe97d75dbf59331bcffc5c96e6884c524f6824`.
- Native Node `v22.16.0`: 8 passed, 0 failed, 0 skipped, rerun against exact source and test Git blobs above.
- This supersedes the earlier E1 evidence's 22-field description and previous fingerprint vector. E1 remains source/test complete.

**E2 guardrail:** The initial CENTRAL Projects row must not seed false zero progress or a default health rating. It must honor the MDB04 summary-provenance rules above.


## MDB07-06E2 — Typed CENTRAL reservation and journal primitives (2026-12-26)

**Source implemented; focused native Node regression: PASS — 12/12.** Combined E1 + E2 run: 20 passed, 0 failed, 0 skipped on Node.js `v22.16.0`.

- Source: `SOURCE_CODE/ProjectProvisioningCentral.gs`, current Git blob `40af6ec1d92de275ed4c1cd9d03cb1e708df540c`.
- Tests: `tests/project_provisioning_central.test.js`.
- Writes are restricted to four manifest-owned CENTRAL tables: Projects, Project_Assignments, Project_Database_Registry and Database_Operation_Journal.
- All four exact table headers are preflighted before the first write. A short ScriptLock protects the CENTRAL reservation sequence only; each append is flushed and read back across every written field.
- The append-only sequence is REQUEST_VALIDATED → CENTRAL_RESERVATION_STARTED → PROJECT_RECORD_CREATED → CREATOR_ASSIGNMENT_CREATED → REGISTRY_RESERVED.
- Request_Key plus the E1 business fingerprint prevents duplicate reservations; a changed payload under the same key is rejected. Existing requests return their original Operation_ID and derive current lifecycle/operation status from CENTRAL registry evidence.
- Project_ID and Assignment_ID follow the existing PRJ/ASG sequence conventions. Operation_ID and Project_Database_ID are server-generated. IDs are checked against existing CENTRAL operation/registry evidence.
- The registry remains REQUESTED / PENDING / IN_PROGRESS. No Spreadsheet_ID is set and no project becomes ACTIVE/selectable.
- The initial Projects row leaves Overall_Planned_Progress, Overall_Actual_Progress and Project_Health blank; Summary_Completeness_Status is UNAVAILABLE; summary provenance is limited to the reserved Project_Database_ID.
- Failure-injection coverage confirms that write/read-back failures stop subsequent stages, preserve preceding journal evidence and release the lock. No Drive API, PROJECT open, active-spreadsheet fallback, permission grant or live resource operation is present.

**Boundary:** E2 is not yet closed pending final source/test review and reconciliation of any review findings. The function is not wired to `apiCreateProject`; no live CENTRAL workbook was opened or changed. MDB07-06E3 initializer/verifier, E4 orchestration/recovery and E5 public API/UI integration remain separate gates.


## MDB07-06E2 review hardening — 2026-12-26

Follow-up review strengthened existing-operation handling before the E2 gate is closed:

- Existing Request_Key journal rows must agree on Operation_ID, Request_Fingerprint, Operation_Type, Project_ID and Project_Database_ID.
- Step_Sequence must be positive, unique and contiguous from 1; gaps/duplicates fail closed.
- Idempotent lookup reads the current registry lifecycle and last-operation status rather than assuming REQUESTED.
- Request_Key must be a string in the approved bounded character/length format.
- All fields in each newly appended CENTRAL record and journal entry are compared during read-back, not only identity columns.
- Project ID allocation considers both Projects and Project_Database_Registry.
- Operation_ID and Project_Database_ID collisions are checked against existing CENTRAL evidence.
- A retry after a partial reservation returns the existing operation and last completed step; it does not automatically repeat any write.

Updated source commit: `bb408dec1de2be08aa5bc5d3942b8db9d0f6fc95`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Updated test commit: `96615a613182871cb6b66738616f9b37f2d8421d`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Native Node v22.16.0: E2 **14/14 PASS**; combined E1 + E2 **22/22 PASS**, 0 failures, 0 skipped.

E2 remains In Progress pending final review and formal increment closure. No live CENTRAL data, Drive, PROJECT workbook, deployment, merge or cutover was used.


## MDB07-06E2 target-manifest correction — 2026-12-26

Final contract review found that the initial registry builder had been passed the CENTRAL manifest. The registry must reserve the target PROJECT database contract, not describe the CENTRAL workbook. Corrected the builder to use the accepted PROJECT role manifest:

- `Schema_Family = V9`
- `Schema_Contract_Version = PMS_PROJECT_V2`
- `Schema_Manifest_Hash = 984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`

CENTRAL manifest remains the source for preflighting the four CENTRAL write tables. The registry now records the PROJECT target manifest. The Node harness includes a separate PROJECT V2 manifest fixture and asserts the registry's contract version/hash.

Latest source commit: `73ad9b11566aa4da9fdf0c059ce6dc6d6c9c4743`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Latest test commit: `6b48ad80827392f3e89d51ddf7c9f87e99c91d21`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Re-executed on Node.js v22.16.0: E2 14/14 PASS; combined E1 + E2 22/22 PASS, 0 failed, 0 skipped.

This correction supersedes the earlier E2 note's source/test blob hashes. E2 remains In Progress pending final review. No live CENTRAL workbook or Drive/PROJECT resource was accessed.


## MDB07-06E2 closure — 2026-12-26

**MDB07-06E2 is complete as a source/mock implementation increment.** Final source review and native Node regression evidence are accepted for the bounded CENTRAL reservation/journal primitives.

- E2 source: `SOURCE_CODE/ProjectProvisioningCentral.gs`; current source blob `29e3747e01a371d5cafbc567516478f5e984f9d4`.
- E2 tests: `tests/project_provisioning_central.test.js`; current test blob `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
- E2 native Node: 14 passed, 0 failed, 0 skipped. Combined E1/E2: 22 passed, 0 failed, 0 skipped on Node v22.16.0.
- Registry reservation binds to PROJECT V2 (`PMS_PROJECT_V2`, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51)), while CENTRAL V2 remains the source for central table preflight.
- Source is not integrated into `apiCreateProject`. No live CENTRAL workbook, Drive resource or PROJECT workbook was opened or modified.

**Next active increment: MDB07-06E3 — PROJECT initializer and read-only verifier.** First audit the exact PROJECT V2 manifest, metadata row contract, trusted server-created descriptor boundary, safe blank-template handling, ordered header creation/read-back, and verifier no-repair rule. Keep Drive creation and orchestration in E4, not E3. No live resource creation or deployment.


## MDB07-06E3 audit opened — 2026-12-26

Created `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`. It freezes the E3 implementation boundary against PROJECT V2 (V9 / PMS_PROJECT_V2 / 21 tabs / 373 headers / accepted hash), the 10-field metadata provenance row, MDB03 DR-02/DR-06 factory-authentic descriptor rules, blank-workbook preconditions, exact ordered initializer/read-back, independent read-only verifier, journal steps 9–11 and minimum Node failure-injection coverage.

The older V1/V8/22-tab initializer wording is historical for active target implementation; E3 must follow the accepted V2 role manifest. E3 is design/source audit only at this checkpoint. No E3 source, Drive, Spreadsheet, deployment or live resource change has occurred.


## 2026-12-27 — current implementation checkpoint

MDB07-06E1 and MDB07-06E2 are recorded source/mock increments with native Node evidence (8/8 and 14/14 respectively; combined 22/22 on Node v22.16.0). MDB07-07C–07O remain bounded read-service work with 139 focused isolated V8 behavior checks, not a cumulative native Node run. The active increment is MDB07-06E3, governed by `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`. E3 implementation and tests have not yet started. The next gate is exact PROJECT V2 initializer/verifier source plus native Node failure-injection evidence. E4 Drive orchestration, E5 API/UI/reload integration, MDB08 runtime rehearsal and PG-01 remain separate gates. No live operations, migration, merge, deployment or cutover.


## 2026-12-27 — MDB07-06E3 implementation checkpoint

E3 source/mock implementation is now present in `SOURCE_CODE/ProjectProvisioningProject.gs` with focused tests in `tests/project_provisioning_project.test.js`. Local Node v22.16.0 result is 13/13 PASS using mocked Apps Script/Drive/CENTRAL services and a synthetic 21-tab/373-header PROJECT manifest fixture. The implementation covers the private descriptor factory, blank-`Sheet1` guard, ordered PROJECT initializer, metadata read-back, journal steps 9–11, and read-only verifier. It is not yet integrated into `apiCreateProject` and does not create/move Drive files.

**Not yet accepted/closed:** exact-head repository checkout and integrated rerun with the real `MultiDatabaseManifest.gs` and E1/E2 dependencies; additional failure-injection tests; source/API allowlist and push-workflow review. E4 owns Drive operations and must supply the specified JSON marker; E5 owns public API/UI/reload integration. MDB08 and PG-01 remain separately gated. No live operations, migration, merge, deployment or cutover.


**Latest E3 test evidence — 2026-12-27:** local Node v22.16.0 suite expanded to 13/13 PASS, including header-write, flush and metadata read-back failure injection. This is isolated mock evidence using a synthetic PROJECT manifest fixture, not full repository integration or Apps Script runtime validation.


**Exact-blob test limitation:** The 13/13 Node result was produced from the local working-copy source/test files. A subsequent Git blob-hash comparison showed those local files are not byte-identical to the latest committed GitHub blobs (`SOURCE_CODE/ProjectProvisioningProject.gs` blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The committed GitHub source and test contents were fetched and syntax-parsed successfully, but the exact committed bytes have **not** been run under Node. Do not treat 13/13 as exact-commit test evidence. Exact-blob checkout/reconciliation and rerun are mandatory before E3 closure; the environment still cannot resolve github.com.


## 2027-01-01 checkpoint — MDB07-06E3 integrity review

MDB07-06E3 remains In Progress. The committed initializer/verifier exists, but exact-blob native Node and integrated real-manifest regression evidence remain outstanding. The current audit identified two bounded corrections before E3 closure: (1) compare every field on journal append read-back; (2) revalidate the full operation/request/project/database/actor identity tuple across all journal steps and confirm registry last-operation binding on each descriptor assertion. Details: `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`, Section 12.

Next increment is E3 integrity hardening and exact-head test reconciliation only. Do not start E4 Drive orchestration or E5 API/UI integration until E3's source review, native Node tests, integrated real-manifest tests and exit audit pass. No live resource operations, migration, deployment, merge or cutover.


## 2027-01-01 WP-MDB07-06E3 checkpoint

E3 journal-integrity source corrections and targeted tests are committed. Remaining gates are exact-blob native Node execution and integrated real-manifest/context/authorization/E1/E2 regression. E3 remains In Progress; E4 and E5 remain gated. No live Sheets/Drive, migration, deployment, merge or cutover.
