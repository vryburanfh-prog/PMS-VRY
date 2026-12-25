# WP-MDB02 — Target Architecture Decision Record

**Programme:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB02 — Target Architecture & Data Ownership Design  
**Branch:** `pms-multidb/project-isolated-databases`  
**Original MDB02 design baseline HEAD:** `baa767df5e92444b2891d62fcab95edc8c7e280f`  
**Integrated review checkpoint HEAD:** `9aadab4eb543f6cdd2b1b9b92965a435fe246c09`  
**Accepted predecessor:** WP-MDB01, accepted by owner on 2026-12-24  
**Reference baseline:** modernization branch `pms-modernization/workspace-actions-and-compact-forms`, read-only, HEAD `74b7afc3a44b75dd87a93ce7dca4c816714323fa`  
**Decision status:** **CLOSED / ACCEPTED — owner accepted integrated design package on 2026-12-24**  
**Scope:** Architecture and data ownership design only.

## 1. Decision purpose and constraints

Define a coherent target architecture for one PMS-VRY application and one portfolio with a central control plane and an independently stored database for each project. This record converts accepted source facts, owner-approved modernization governance and the owner's explicit technical delegation into the selected target design. The owner has authorized the technical lead to determine and make necessary central/project-local schema changes based on application requirements; per-tab allocation approval is not required.

Binding constraints:
- All work remains on `pms-multidb/project-isolated-databases`. The modernization branch is read-only.
- Zero-cost tools and existing Google Workspace/Apps Script capabilities only.
- One portfolio, one Web App; no multi-portfolio or unrelated feature scope.
- No source implementation, live spreadsheet creation, schema mutation, migration, permission changes, deployment, merge or production cutover in MDB02.
- Preserve existing project records, IDs, references, history and published-deck behavior unless a separately approved mapping requires change.
- A passed design review is not authorization to implement, provision, migrate or operate on production data.
- Unknown, incomplete or unavailable project database states must fail closed for writes and must not be silently omitted from a supposedly complete portfolio result.

## 2. Recommended architecture at a glance

**Central control plane (one portfolio database):**
- Canonical project register and project-to-database registry.
- User identity, authentication credentials, sessions, role permissions and normalized project assignments.
- Database lifecycle and provisioning state.
- Central security/audit/operation history and correlation identifiers.
- Portfolio-level entities and dispatch/idempotency control where cross-project scope exists.
- Portfolio reporting metadata and explicitly derived summaries only where justified.

**Project data plane (one spreadsheet per project):**
- Project-owned operational records: WBS (Module/Activity/Task), schedule, dependencies, baselines, progress, project controls, weekly reports, workload assignments, procurement and financial records.
- Project-specific business data and any required project-local history not designated as central control-plane history.
- No copy of central credentials, global role policy or authoritative project registry.

**Application boundary:**
- Authenticate user and validate central session.
- Resolve the requested Project_ID against the central project register and registry.
- Check active assignment and effective permission before opening the project spreadsheet.
- Resolve the spreadsheet by trusted registry ID, verify registry state and project identity, then pass a typed project context to server operations.
- Project endpoints use only the supplied server-created context; clients cannot submit a spreadsheet ID as an authority.
- Portfolio endpoints enumerate only projects the user is authorized to access and explicitly report partial/unavailable source states.

This is a proposed logical architecture, not a claim that current source implements it.

## 3. Central versus project data ownership — recommendation

The complete table allocation is in `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`. The governing rule is: centralize identity, authorization, registry, cross-project control and portfolio-scoped records; store operational records with a single owning project in that project's database; aggregate project records for portfolio views rather than duplicating their source of truth.

### Central ownership baseline (selected; detailed contract in Sections 18–19)
- `Projects` as canonical portfolio project register.
- `Users`, `Auth_Credentials`, `Auth_Sessions`, `Role_Permissions`, `Project_Assignments`.
- `System_Settings` for genuinely portfolio-global settings.
- A dedicated central Project_Database_Registry tab with its ordered field contract in Section 19.1.
- A central database operation journal / lifecycle ledger.
- Central audit events for authentication, authorization, provisioning, registry changes, backup/restore/migration control and project mutation correlation.
- Portfolio-scope Escalations and their project links; portfolio-level snapshots and digest dispatch ledger.
- Client presentation publication/token index, subject to public-token lifecycle and payload ownership review.

### Project-local ownership baseline (selected; detailed contract in Sections 18–19)
- `Module`, `Activity`, `Task`, `Schedule_Dependencies`, `Project_Baselines`, `Progress_Updates`.
- `Milestones`, `Deliverables`, `Permits`, `Risks`, `Issues`, `Repository_Links`, `Approvals`.
- `Weekly_Reports`, `Team_Workload`, `Procurement_Logistics`, `Financial_Monitoring`.
- Project-scoped Escalations and project-scoped snapshot payloads, if those payloads are not merely central derived summaries.
- Project business artifacts and project-owned records whose source-of-truth is one project.

### Important allocation qualifications
- Portfolio and project variants of the same business concept must not be conflated. For Escalations, Snapshots and Digests, store portfolio-scope control/dispatch records centrally; project-local payloads may remain local only if a clear owner and stable reference are defined.
- Team_Workload is recommended project-local because each assignment has one `Assigned_Project_ID`; portfolio utilization is an authorized aggregation, not a second authoritative copy.
- `Audit_Logs` cannot simply be copied unchanged to each database. The recommended authoritative operation/audit ledger is central and must add unambiguous project/database and record identity. Any local outbox or event staging required for reliable delivery must be designed explicitly; do not dual-write two independent audit sources without reconciliation semantics.
- `Client_Presentations` requires a separate decision on whether published deck payload/content remains project-local while the public token index and publication state remain central. Do not break existing public token access.
- `Roles` and `Import_Export_History` have no confirmed application/external consumer in the accepted consumer-integrity review; exclude them from the active central schema but preserve legacy source tabs unchanged until a separate retention decision.
- `Role_Permissions` is the active canonical role/module policy table; the admin role-access API resolves its `roles` alias to `Role_Permissions`.
- Optional/lazy ancillary tabs must be explicitly covered; optional does not mean disposable.

## 4. Project Database Registry — initial logical contract (superseded by Section 19.1)

Use a dedicated central registry, separate from project business data and preferably separate from the Projects business metadata row to avoid coupling lifecycle state to project description fields.

**Logical key:** immutable `Project_ID` (one active registry identity per project).  
**Database identity:** immutable registry record ID plus Google Spreadsheet ID; Spreadsheet ID is sensitive infrastructure metadata and never trusted from a client request.

Proposed registry attributes:
- `Project_ID` (unique, required).
- `Project_Database_ID` (unique opaque registry key).
- `Spreadsheet_ID` (unique, required only after resource creation).
- `Lifecycle_State` (state machine below).
- `Schema_Version`, `Schema_Manifest_Hash`, `Last_Verified_At`, `Verification_Status`.
- `Provisioning_Operation_ID`, `Last_Operation_ID`, `Last_Operation_Status`.
- `Created_At`, `Created_By`, `Updated_At`, `Updated_By`.
- `Owner/Drive_Scope` and access-verification metadata sufficient to detect ownership or sharing drift, without storing credentials.
- `Archived_At` / `Suspended_Reason` where applicable.

Constraints:
- One project maps to at most one active database; uniqueness and recovery rules must cover duplicate or abandoned resources.
- Registry row is not activated until spreadsheet identity, required schema, project binding, access, and verification checks pass.
- Never resolve an arbitrary client-provided Spreadsheet_ID.
- A missing, duplicate, mismatched, unknown or unverified registry entry blocks writes and provisioning retries until reconciled.
- Registry updates use operation IDs, locking/serialization, idempotency keys and read-after-write verification.
- Exact physical columns, storage and migration of existing Projects rows remain design sub-decisions; no schema is approved here.

## 5. Lifecycle state model — selected target

`UNREGISTERED → REQUESTED → CREATING → INITIALIZING → VERIFYING → ACTIVE`

Non-happy paths:
- `FAILED`: operation failed with known outcome; preserve journal and allow only controlled retry after reconciliation.
- `UNKNOWN`: outcome uncertain (for example, spreadsheet creation succeeded but response was lost); block blind retry and search/reconcile by operation identity before any further action.
- `SUSPENDED`: project access/operations intentionally blocked; retain database and registry history.
- `RESTORING`: exclusive recovery state; normal writes blocked.
- `MIGRATING`: exclusive migration state; normal writes blocked or explicitly controlled.
- `ARCHIVED`: read-only/retired logical state; no deletion implied.
- `DECOMMISSIONED`: only after separately approved retention and retirement decision; not in scope for current work.

Only `ACTIVE` permits ordinary project reads/writes, subject to user authorization and verification freshness policy. Read-only diagnostics may be allowed for non-active states under administrator-only controls. State transitions must be explicit, journaled and idempotent. No automatic destructive rollback or resource deletion.

## 6. Security and trusted project context

1. Authenticate against central identity/session records.
2. Resolve the user's canonical `Project_Assignments` record and effective permissions centrally.
3. Validate requested Project_ID against the central Projects register and registry.
4. Reject if project assignment is absent/inactive, permission is insufficient, registry is ambiguous, or state is not ACTIVE.
5. Resolve Spreadsheet_ID only server-side from the trusted registry.
6. Verify registry/project binding and expected spreadsheet identity before data access; cache only under a bounded, invalidatable policy and never as authorization authority.
7. Construct an immutable server-side context containing Project_ID, Project_Database_ID, Spreadsheet_ID, user/session identity, role/permission decision, operation/correlation ID and schema compatibility result.
8. All project data adapters receive that context. No project operation falls back to `getActiveSpreadsheet()` when context is missing.
9. Portfolio fan-out independently authorizes every project and never trusts a client-supplied project list.
10. Public presentation token routes are a separate narrowly scoped capability: token hash/lookup, publication state, revocation/expiry and project/deck binding must be checked without exposing private project DB IDs.

**Fail-closed rules:** no default project, no fallback to master workbook, no client-controlled spreadsheet ID, no bypass when registry is unavailable, and no broad admin exception without an explicit audited permission.

## 7. Identity, keys and cross-database references

Recommended default:
- Preserve existing IDs during migration.
- Use globally unique opaque IDs for new cross-database entities, or formally namespace local IDs with an immutable Project_ID/Project_Database_ID composite identity. Choose one canonical approach before implementation.
- Any record reference crossing database boundaries must be explicit: `Project_ID + Entity_Type + Record_ID` (or globally unique Record_ID), never Record_ID alone.
- Project-local parent/child references may use local IDs only when all records are guaranteed to share the same project database and the project context is enforced.
- Central Project_Assignments references central User_ID and Project_ID only.
- Portfolio Escalation_Project_Links references central Escalation_ID and Project_ID; validate every linked project exists and is accessible for the operation.
- Team workload and portfolio report joins must include Project_ID in every project-local record identity.
- Audit events must include Project_ID (nullable only for truly global events), Project_Database_ID, entity type, Record_ID, operation ID, actor, timestamp and outcome. Existing 10-column Audit_Logs cannot satisfy this unchanged.

Do not regenerate IDs or rewrite references during a migration simply to make IDs appear sequential. Collision handling and legacy IDs require a deterministic mapping and reconciliation record.

## 8. Audit, operation history and consistency

Adopt separate concepts:
- **Central control-plane operation journal:** provisioning, registry, schema verification, backup, restore, migration, suspend/archive and recovery operations; durable central history with operation ID, actor, timestamps, resource identity, state, result, evidence reference and uncertainty.
- **Business audit events:** project mutations and security events with full project/database/entity identity. Recommended central authoritative audit stream with project attribution; if project-local staging/outbox is necessary, define delivery, replay, deduplication and reconciliation before implementation.
- **Derived operational summaries:** lifecycle dashboards and portfolio snapshots are read models, not authoritative audit evidence.

No cross-spreadsheet transaction is assumed. Multi-step actions use explicit state transitions, journal before/after markers, idempotency keys, per-step evidence and read-after-write verification. A timeout is an UNKNOWN outcome until reconciled. Never claim atomic rollback across independent spreadsheets.

## 9. Portfolio reporting and partial availability

- Treat each project database as an independently available source.
- Portfolio endpoints first determine the authorized project set centrally, then read each ACTIVE source with bounded fan-out and execution limits.
- Each source result carries Project_ID, source database identity, schema version, read timestamp and completeness status.
- Distinguish COMPLETE, PARTIAL, UNAVAILABLE, INCOMPATIBLE_SCHEMA and ACCESS_DENIED. Do not turn missing data into zero or silently omit unavailable projects.
- User-facing totals must identify coverage (for example, 8 of 9 authorized projects); partial totals must be labelled and must not be presented as complete.
- Cache derived summaries only with source/version timestamps, bounded TTL and invalidation/reconciliation strategy. Cache is not source of truth.
- Heavy portfolio reports may use staged snapshots, but snapshots must record source coverage, watermark and calculation version. No unbounded synchronous scan of every workbook is assumed.

## 10. Script-wide triggers, properties and quotas

Apps Script triggers and Script Properties are script-wide, not naturally project-scoped. Proposed direction:
- Central scheduler/orchestrator reads the registry and processes eligible projects in bounded batches.
- Each job carries Project_ID, registry version, operation ID and schema compatibility state.
- Avoid one trigger per project unless a later quota/ownership analysis proves it necessary and manageable.
- Store per-project scheduling configuration centrally; Script Properties may hold only small global secrets/configuration or cursors, not authoritative per-project business state.
- Jobs must be idempotent, lock-aware, resumable and observable; quota exhaustion produces an explicit deferred/partial state.
- Trigger ownership, execution identity, authorization revalidation and disabled/suspended project behavior must be designed in MDB06/MDB04.

## 11. Backup, restore, migration and recovery boundaries

Carry forward approved modernization governance:
- Six PMO Tools database lifecycle functions remain: audit, repair, backup, restore, Start Fresh, integrity verification/operation history.
- Full-manifest audit and evidence-based repair; no blind destructive row repair.
- Backup verification must state structural vs full-content/workbook verification.
- Restore is non-atomic; use preflight, backup, lock, journal, read-back, uncertainty handling and reconciliation.
- Migration uses per-project manifests, verified backups, disposable staging, control totals, reconciliation, rollback evidence and explicit go/no-go approval.
- Central control-plane recovery and project-data recovery are separate but correlated operations. Restore must verify the Project_ID ↔ registry ↔ spreadsheet binding before any target mutation.
- Start Fresh remains a distinct destructive lifecycle operation, never an implicit provisioning shortcut; its exact target scope and safety gate must be reconciled before implementation.
- No backup, restore, repair, reset, migration or live operation is performed in MDB02.

## 12. Failure and recovery matrix

| Failure | Required behavior |
|---|---|
| Registry missing/duplicate | Fail closed; no project DB resolution; administrator reconciliation |
| Spreadsheet creation response lost | Mark UNKNOWN; reconcile by operation ID/resource evidence; no blind create retry |
| Spreadsheet exists but schema incomplete | Keep non-ACTIVE; resume/reconcile initialization only after deterministic preflight |
| Spreadsheet ID points to wrong Project_ID | Security incident; block access and preserve evidence |
| User assignment revoked during session | Revalidate authorization before each sensitive project operation; deny subsequent operation |
| Project DB unavailable | Mark source unavailable; no false zero; portfolio response partial with coverage |
| Schema version unsupported | Read-only diagnostic or block per compatibility policy; block writes |
| Central registry unavailable | Block new project resolution and writes; no client fallback; define bounded behavior for already-resolved reads later |
| Central journal write uncertain | Reconcile operation before retry; preserve UNKNOWN state |
| Project write succeeds but central audit acknowledgement fails | Do not report full success; reconcile using operation ID/outbox or compensating evidence; exact mechanism remains design decision |
| Restore/migration interrupted | Hold exclusive state, reconcile journal and destination before resume; never blind retry |
| Trigger/quota failure | Persist deferred/partial state and resume in bounded idempotent batches |

## 13. Remaining design details and evidence gates

The owner has delegated the central-versus-project allocation and confirmed the Save Project outcome. The selected decisions in Section 18 supersede the earlier open questions about the physical registry location, presentation payload/index split, mixed-scope Escalations and Snapshots, digest dispatch ownership, audit outbox model, cross-database identity rule, schema compatibility principle and Drive access boundary.

The following evidence and implementation details remain for their assigned work packages and do not require the owner to allocate individual tabs:
1. Freeze role-specific canonical manifests, deterministic hashes, baseline rows and executable initializer contracts; reconcile stale tests while preserving valid historical restore compatibility.
2. Define the supported read/write compatibility matrix and schema-upgrade path; no auto-upgrade on read.
3. Measured Apps Script execution limits, fan-out batch size, trigger ownership and retry cadence.
4. Exact Drive folder/file ownership and permission behavior under the intended deployment identity.
5. Roles and Import_Export_History are excluded from the active CENTRAL manifest because the accepted consumer-integrity review found no application/external consumer. Preserve the legacy source tabs unchanged in the original workbook and verified backup until a separate retention decision; do not create them in new central databases or delete them from legacy data under MDB02.
7. Recovery-point, backup correlation and restore ordering details for central/project pairs.
8. Exact presentation token migration and revocation reconciliation for existing published decks.

These details must be completed in MDB03/MDB04/MDB05/MDB06/MDB08 as allocated. Security, identity, ownership or recovery ambiguity blocks implementation of the affected capability. The selected logical architecture remains the working baseline; no source or live change is authorized.

## 14. Deliverables and forward gates

Companion artifacts:
- `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`
- `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md`
- `WP-MDB02_DECISION_AND_RISK_REGISTER.md`
- `WP-MDB02_SCOPE_AND_EXIT_AUDIT.md`

**Current decision:** Central/project ownership and application-driven infrastructure field contracts are selected under the owner's delegation. WP-MDB02 remains In Progress — Integrated Design Review. Complete the consistency review and exit audit, then present the consolidated package for the applicable forward gate. MDB03/MDB04/MDB06 design finalization and all implementation remain gated.

## 15. Verification boundary

This work is based on accepted source-level inventory and approved modernization documentation. No test was run; no live workbook, deployed script, Apps Script runtime or browser was accessed. No source, test, schema or live data was changed. No provisioning, backup, restore, repair, Start Fresh, migration, deployment, merge or workflow was performed.

## 16. Architecture decision refinement — recommendations (superseded where Section 18 selects)

This section records the source-compatible recommendations developed before the owner's delegation. Section 18 subsequently selects the central/local allocation and the relevant technical defaults under that delegation. Where this section says a choice remains open or proposed, Section 18 takes precedence.

| Decision | Recommended default | Reason / constraint | Later validation or gate |
|---|---|---|---|
| Physical registry | A dedicated `Project_Database_Registry` tab in the central portfolio spreadsheet, separate from `Projects`. Enforce unique Project_ID and Spreadsheet_ID in the application under a lock; retain an opaque registry record ID. | Uses the existing Google Sheets control plane without adding a paid/external datastore; keeps lifecycle fields out of project-description records. Sheets does not provide database-grade unique constraints, so application-level collision checks and read-after-write verification are mandatory. | MDB03/MDB04 must define locking, duplicate detection, access control, backup and recovery. No registry tab is created in MDB02. |
| Client presentations | Keep deck payload/content project-local. Keep only token hash, project/deck reference, publication state, expiry/revocation and minimal routing metadata in the central publication index. | Separates public capability lookup from private project content and avoids making central storage a second deck-content source. Preserve the existing public token endpoint behavior and sanitization. | MDB03/MDB06 must prove token lookup, revocation, expiry and project binding; do not expose Spreadsheet_ID. |
| Escalations | Split by explicit scope: project-scoped escalation records live in the owning project DB; portfolio-scoped escalation records and `Escalation_Project_Links` live centrally. A record has exactly one authoritative owner. | Existing `Project_ID` versus `PORTFOLIO` values already express distinct scope. Avoid moving all records to one side or duplicating them. | MDB05 must map each legacy row deterministically and reconcile links before migration. |
| PMO snapshots | Project snapshots and their project-specific source payloads live with the project. Portfolio snapshots live centrally and contain derived values, source coverage, source watermarks and calculation/schema version. | Keeps detailed project snapshot history with its source while centralizing portfolio-level read models. | MDB05/MDB06 define retention, idempotency, freshness and reconciliation. |
| Digest dispatch | Centralize `PMO_Digest_Dispatches` as the portfolio dispatch/idempotency ledger. Keep per-project digest configuration centrally keyed by Project_ID. Use one bounded central scheduler, not one trigger per project by default. | The current trigger configuration is script-wide and stores one projectId; a central ledger avoids duplicate dispatch state across project files. | MDB04/MDB06 measure trigger ownership, quota, execution identity and batch limits in a test copy. |
| Audit consistency | Separate central control-plane/security events from project business mutation events. Record a central write-ahead operation intent; append a project-local immutable event/outbox record carrying the same operation ID; ingest centrally idempotently for portfolio search. Reconcile missing/duplicate acknowledgements; uncertain outcomes remain UNKNOWN and are never reported as fully complete. | A central write and a project spreadsheet write are not atomic. A single central post-write call can lose lineage; blind dual-write is unsafe. This design makes the gap visible and recoverable rather than claiming a distributed transaction. | MDB03/MDB07 must specify exact ordering, retry/dedupe keys, outbox completeness checks and partial-failure behavior before implementation. |
| Cross-database identity | Preserve all legacy IDs. For project-local records, define canonical cross-database identity as `Project_ID + Entity_Type + Record_ID`; local IDs may remain as-is. New central/global entities use globally unique opaque IDs. | Minimizes disruptive re-keying and resolves collisions between legacy per-workbook counters. Do not rely on Record_ID alone across projects. | MDB05 must produce deterministic mappings only where a real collision or reference defect exists; no sequential ID regeneration. |
| Schema compatibility | Registry stores schema version and canonical manifest hash. Writes require an exact supported manifest/version. Reads require an explicitly declared compatible reader; otherwise return INCOMPATIBLE_SCHEMA. Never auto-upgrade on read and never silently omit incompatible projects from portfolio totals. | Source audit found current schema/test/UI contract drift; permissive version guessing risks incorrect writes. | MDB04/MDB06 define supported-version matrix; MDB05 plans controlled per-project upgrades after backup and staging rehearsal. |
| Drive ownership and execution | Project spreadsheets are created and owned within a designated organization-controlled Drive location by the designated deployment/automation owner. End users work through the Web App; direct spreadsheet sharing is least-privilege and not inferred from app assignment. Resolve using the trusted server-side deployment identity. | The app's user assignment does not itself grant Drive access. The audited source does not establish a verified ownership/sharing model for multiple files. | MDB04 must test actual deployment identity, file ownership, folder permissions, editor/viewer access and recovery access in a non-production copy. Do not change live permissions in MDB02. |
| Portfolio fan-out | Use bounded, sequential or small fixed-size batches with a hard execution budget and resumable cursor; no unbounded all-project parallel scan. Every source contributes an explicit status and watermark. | Apps Script execution/quota limits and real project count/latency have not been measured. | MDB06/MDB08 measure safe batch size and latency; threshold is evidence-based, not invented in MDB02. |
| Legacy Roles | Exclude `Roles` from the active CENTRAL manifest; `Role_Permissions` is the active permission table. Preserve the old source tab unchanged in the original workbook/verified backup. | Accepted consumer-integrity review found no application or external consumer; source `apiGetRoleAccessAdminData` reads `Role_Permissions`, not `Roles`. | Preserve legacy data through migration; any later deletion requires separate retention approval. |
| Legacy Import_Export_History | Exclude it from the active CENTRAL manifest; preserve the old source tab unchanged in the original workbook/verified backup. | Accepted consumer-integrity review found no application or external consumer. | Preserve during migration; later retention/archive/deletion requires separate approval. |
| Backup/recovery relationship | Permit separately captured central and project backups, but require a correlated recovery manifest and coordinated restore activation. Restore project files into a quarantined/non-active state; verify Project_ID, registry binding, schema and control totals before registry reactivation. | Independent physical backups do not guarantee a consistent central-to-project mapping or common recovery point. | MDB05/MDB08 define recovery-point semantics, restore ordering, rollback and explicit go/no-go. |

### 16.1 Required invariants

1. One authoritative owner for every business record; no silent dual-master tables.
2. No client-provided Spreadsheet_ID is authoritative; only the trusted registry can resolve a project database.
3. No project operation falls back to the active/container spreadsheet.
4. Project assignment and permission checks precede database access and are revalidated for sensitive mutations.
5. Every cross-project reference includes Project_ID, entity type and record identity.
6. A project is not ACTIVE until spreadsheet identity, schema, project binding and access are verified.
7. A timeout or incomplete multi-step operation is UNKNOWN until reconciled; no blind retry or false success.
8. Portfolio totals expose source coverage and freshness; missing/incompatible sources are never silently treated as zero.
9. Existing data, IDs, audit lineage and published deck behavior are preserved unless a separately approved migration mapping proves otherwise.
10. No automatic schema repair, Start Fresh, migration, restore or destructive cleanup is part of ordinary provisioning.

### 16.2 Owner decision boundary

The recommendations above were consolidated before the owner's delegation. Section 18 records the selected central/project ownership matrix, registry/lifecycle principle, identity/reference rule, audit consistency model and Drive boundary under that delegation. The remaining detailed contracts and evidence gates are listed in Section 13. The integrated ADR still requires final review before WP-MDB02 closes; that review does not authorize source implementation, provisioning, migration, live spreadsheet changes, deployment, merge or production cutover.

## 17. Owner-stated provisioning requirement — Project Register Save Project

**Owner-stated target behavior (2026-12-24):** When a user saves a new project through **Web App → Project Register → Save Project**, PMS-VRY should create a separate Google Sheets database for that project, initialized only from the approved **PROJECT-role subset derived from V8**. The central database uses its own independent CENTRAL-role subset. The user should not manually create the spreadsheet, copy tabs or headers, or configure the database.

This is the intended product workflow and a primary architectural requirement for the provisioning work package. It does not mean the current application already does this: MDB01 found no project-database registry resolver or project spreadsheet provisioning path. It also does not authorize implementation or live spreadsheet creation.

### 17.1 Required logical save/provision lifecycle

1. Validate the project form and caller's authenticated permission to create a project.
2. Reserve a unique Project_ID and an idempotent provisioning Operation_ID. Prevent duplicate project/database creation from double-clicks, retries or client timeouts.
3. Create or persist the central project record in a non-active **PROVISIONING** state, with the creator's canonical project assignment and an auditable operation intent.
4. Create a dedicated spreadsheet in the designated organization-controlled Drive location using the trusted server execution identity. The client must never choose or submit the authoritative Spreadsheet_ID.
5. Initialize the spreadsheet from the approved PROJECT-role manifest only: project-owned tabs, their exact V8-defined ordered headers, role-specific schema metadata and required baseline/reference data. Do not copy central-owned tabs into the project workbook.
6. Run structural and integrity verification against the PROJECT-role manifest; verify the new file identity, access, project binding, exact project-owned tabs/headers and initial control totals. The central workbook is governed by its separate CENTRAL-role manifest.
7. Write the verified Project_ID-to-Spreadsheet_ID registry binding and activation evidence centrally. Only then transition the project and registry to **ACTIVE**.
8. Return a clear success result to the Web App only after activation is verified. The Project Register should show a pending/provisioning state while work is incomplete and a clear failure/recovery state if it cannot finish.
9. If any step times out or has an uncertain outcome, persist **UNKNOWN** and reconcile by Operation_ID, Project_ID, registry and Drive file evidence before retrying. Never create another spreadsheet blindly or delete a partially created file automatically.

### 17.2 Required invariants

- The central Projects record and registry lifecycle must not claim ACTIVE before the project spreadsheet is initialized and verified.
- Project_ID is the stable identity across the central register, registry, project database and audit events.
- One Project_ID resolves to at most one active Spreadsheet_ID; duplicate or conflicting bindings fail closed.
- V8 identifies the source schema family. Each database must be checked against its own approved role-specific manifest, ordered headers and independent manifest hash; neither role may use the full source schema as its initializer.
- Provisioning is server-side and authorized. Direct Drive sharing is not automatically granted to every Project_Assignments member.
- No fallback to the central active spreadsheet is permitted for project operational data.
- Failure must preserve evidence and support controlled reconciliation; no blind retry, silent rollback claim or unverified cleanup.
- The operation must be idempotent across duplicate requests, script retries and client disconnects.

### 17.3 Save Project UX contract

The Save Project action should behave as one user-facing workflow while exposing honest lifecycle status: **Validating → Creating project → Creating database → Initializing project schema → Verifying database → Active**, or **Failed / Needs reconciliation**. A pending response must not be presented as completed. If the browser disconnects, the user can reopen Project Register and see the authoritative operation status without submitting another project.

The design must distinguish a new-project save/provision operation from editing an existing project. Editing project metadata must not create a new database or silently replace the existing Spreadsheet_ID binding.

### 17.4 Decision boundary and WP allocation

This requirement is now a binding owner-stated product requirement for detailed design. MDB02 incorporates it as an architecture constraint. WP-MDB04 must define the exact schema source, provisioning transaction/journal, idempotency key, lock strategy, Drive ownership, failure reconciliation and activation protocol. WP-MDB03 must provide the trusted project-context resolver consumed by project operations. WP-MDB05 separately governs migration of existing projects and their existing data.

It does not authorize creation of a real spreadsheet, modification of V8 schema, source implementation, existing-project migration, production permission changes, deployment, merge or cutover.


## 18. Delegated architecture decision — central control plane and project-local database split (2026-12-24)

The owner delegated the technical decision about which existing tabs/data belong in the central database versus each project database. The fixed owner requirement is the user-visible outcome: Project Register → Save Project for a new project creates one dedicated project database. This section records the selected technical design under that delegation. It does not authorize implementation, live spreadsheet creation, migration or deployment.

### 18.1 Selected architecture

Use one PMS-VRY Web App and one central control-plane database for the portfolio, identity, authorization, registry, lifecycle and cross-project control. Create one separate Google Sheets database for each new project. Do not create a separate Web App, Apps Script project or copy of central identity tables for each project.

The central control-plane database is persistent and is not recreated when a project is saved. Save Project creates only the new project's dedicated project database and its central registry/lifecycle records.

The single Web App executes server-side against the central database and resolves project spreadsheets through a trusted central registry. The intended deployment execution identity is the deploying account. Project workbooks remain restricted to that server identity and designated custodians; Project_Assignments grants application access, not direct Drive access. Do not share every project spreadsheet with every project member. Validate actual Drive owner/folder/access behavior in the later non-production runtime gate before release.

### 18.2 Selected ownership

Central control plane — authoritative shared records:
- Projects (canonical portfolio register and immutable Project_ID).
- Users, Auth_Credentials, Auth_Sessions, Role_Permissions and Project_Assignments.
- System_Settings, limited to portfolio-wide settings.
- Audit_Logs, redesigned to carry Project_ID, Project_Database_ID, Entity_Type, Record_ID and Operation_ID while preserving legacy audit rows and fields.
- Project_Database_Registry and Database_Operation_Journal (new logical records).
- Portfolio-scope Escalations, Escalation_Project_Links, portfolio PMO_Snapshots, PMO_Digest_Configurations and PMO_Digest_Dispatches.
- Client_Presentation_Publications (new central token/publication/revocation index).
- Roles and Import_Export_History are excluded from the active CENTRAL manifest based on the accepted no-consumer review; legacy source tabs are preserved unchanged in the original/verified backup.

Project database — authoritative project-owned records:
- Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates.
- Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports.
- Team_Workload, Approvals, Procurement_Logistics and Financial_Monitoring.
- Project-scope Escalations, project PMO_Snapshots and Client_Presentations payload/content.
- Project_Database_Metadata and Project_Event_Outbox (new project-local infrastructure records required for binding verification and audit delivery).

Mixed-scope records have one owner per record: a real Project_ID Escalation belongs only in that project's database; a PORTFOLIO Escalation belongs only centrally. Project snapshots stay local; portfolio snapshots are central derived records. Digest dispatch/idempotency is central. Presentation payload stays local; the central publication index stores only token hash, Project_ID, Deck_ID, publication/revocation/expiry and minimal routing metadata. Do not persist or expose plaintext public tokens in the central index.

### 18.3 Separate central and project schema contracts derived from V8

V8 is the authoritative source of existing tab and ordered-header definitions. It is not a requirement to copy the entire V8 workbook schema into either database. The target has two independent, purpose-specific manifests:

- **CENTRAL manifest:** only the source-defined tabs and headers whose records are centrally owned under Section 18.2 and the selected allocation matrix. This includes the central project register, identity/authentication, role policy, assignments, portfolio-wide settings, central audit/control records, and selected portfolio-scope records. New registry, operation-journal, presentation-publication and per-project digest-configuration contracts are included in the central role. Central portfolio summary projections are explicitly marked derived and carry source freshness/completeness metadata.
- **PROJECT manifest:** only the source-defined tabs and ordered headers whose records are project-owned under Section 18.2 and the selected allocation matrix. Each project workbook receives the 17 project-owned core tabs and the three project-owned ancillary tabs (Escalations, PMO_Snapshots and Client_Presentations), plus Project_Database_Metadata and Project_Event_Outbox.

The selected source-defined CENTRAL subset is **12 tab contracts / 146 ordered header positions**: Projects, Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, System_Settings, Audit_Logs, portfolio-scope Escalations, Escalation_Project_Links, portfolio-scope PMO_Snapshots and PMO_Digest_Dispatches. The selected source-defined PROJECT subset is **20 tab contracts / 349 ordered header positions**: Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics, Financial_Monitoring, project-scope Escalations, project-scope PMO_Snapshots and Client_Presentations. The project role adds Project_Database_Metadata and Project_Event_Outbox for 22 defined tabs total.

Escalations and PMO_Snapshots each have a physical tab instance in both roles because the record scopes differ. The central instance contains portfolio records only; a project instance contains records for that Project_ID only. This is a split of table structures by ownership scope, not duplication of business records. Roles and Import_Export_History are excluded from the active CENTRAL role manifest because the accepted consumer-integrity review found no application or external consumers. Do not delete or rewrite them in the legacy source workbook during migration; preserve them in the source/verified backup until a separate retention decision. The active central role adds Project_Database_Registry, Database_Operation_Journal, Client_Presentation_Publications and PMO_Digest_Configurations with ordered fields in Section 19. The allocation matrix records each source tab's header count and role.

The eight central core tabs (Projects, Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, System_Settings and Audit_Logs) are never copied into project workbooks. Central-only portfolio tables are likewise excluded from project workbooks. Project-only operational tables are excluded from the central manifest. A record has one authoritative owner; portfolio views aggregate project records without creating a second master copy.

The project manifest contains 22 defined tabs under the selected logical design. The central source-defined subset contains 12 tab contracts, plus its selected compatibility/history and new logical infrastructure records. The central manifest is independently enumerated from the central-owned allocation; it is not the full source schema and must not be inferred by unchecked subtraction. Both manifests must specify exact tab names, ordered headers, requiredness, keys, references, baseline rows, role, contract version and deterministic hash. Each database is initialized and verified only against its own role manifest.

Do not copy Users, credentials, sessions, global role policy, assignments, portfolio settings, central registry or central operation journal into project workbooks. Do not add project settings or extra business tabs without a demonstrated requirement and approved scope. Likewise, do not place project operational tabs in the central workbook merely because they exist in the source schema.

Use explicit schema identity rather than a misleading single version label:
- Source schema family baseline: V8.
- Database role: CENTRAL or PROJECT.
- Independent database contract version and deterministic manifest hash for each role.
- Ordered tab/header contract, requiredness, key/reference rules and required baseline data are part of each role hash input.
- The central registry records the project database's schema family, project contract version and manifest hash.

The audited source definitions and some existing test assertions are not aligned. Treat the source-defined V8 definitions as the starting evidence, not as a release-ready initializer. WP-MDB04 must reconcile the source definitions, stale tests and the two role-specific manifests together under its approval gate, then freeze both contracts and their hashes. Do not use the old full-workbook template builder to initialize either role-specific database: it would introduce tables owned by the other database role.


### 18.4 Central lifecycle and Save Project contract

The central Project_Database_Registry is authoritative for Project_ID-to-database binding and lifecycle state. Do not overload Projects.Project_Status (business status) with provisioning state. Project Register derives provisioning state from the registry and operation journal.

For a new Save Project:
1. Authenticate the caller and verify create-project authority.
2. Accept a stable submission request key; bind it to a server-generated Operation_ID and request fingerprint. A duplicate submit with the same key and payload returns the same operation.
3. Under a central lock, reserve the Project_ID, create the central Projects record, and create the registry/journal records in REQUESTED/PROVISIONING state.
4. Create one spreadsheet using the server's designated Drive identity/location. The client never chooses a Spreadsheet_ID.
5. Initialize the exact project-role manifest against that same file; record the Spreadsheet_ID and stage evidence.
6. Verify file identity, Project_ID binding, exact ordered tabs/headers, metadata, required baseline/reference rows, access and manifest hash.
7. Read back the registry binding and operation journal. Effective activation requires both a verified ACTIVE registry entry and a successful provisioning journal outcome. Any inconsistent/uncertain state remains non-active and is reconciled.
8. Return success only after activation is verified. Otherwise return a truthful PENDING, FAILED or NEEDS_RECONCILIATION result with an operation reference.

A project record may exist centrally while provisioning is underway, but it is not selectable for normal project work until the registry/journal activation gate passes. A duplicate request, timeout or lost response must reconcile by request key, Operation_ID, Project_ID and Drive evidence before retry. Never blindly create another workbook or automatically delete a partial workbook. Editing an existing project updates metadata only and never provisions or replaces its database binding.

### 18.5 Application and access boundary

There is one authoritative Web App/codebase. The central database ID is explicit server configuration; it is not inferred from whichever spreadsheet happens to be active. All project Spreadsheet_ID values come only from the central registry after authentication, assignment and permission checks. No client-supplied Spreadsheet_ID is accepted as authority. Missing context never falls back to getActiveSpreadsheet() or the central workbook for project data.

The current source audit found getMasterSpreadsheet_() resolves SpreadsheetApp.getActiveSpreadsheet() and apiCreateProject writes a project row, creator assignment and audit event but does not create a project spreadsheet. The Save Project provisioning path described here is therefore a target design, not existing functionality. MDB03 owns the resolver design; MDB04 owns provisioning and initialization design; MDB05 owns existing-project migration.

### 18.6 Decision status and boundaries

The central-versus-project allocation and project creation outcome are selected under the owner's explicit technical delegation. The owner has delegated the technical lead to define and modify the physical central/project schema where required by application behavior. The field contracts in Section 19 are the selected design baseline for WP-MDB02. Source implementation, test reconciliation, migration mapping and runtime limits remain assigned to later gated work packages. WP-MDB02 remains Design Only until the complete ADR and residual risks are presented for final architecture review. No source, tests, schema, live spreadsheet, Drive permission, deployment, migration, merge or production state was changed by this decision.


## 19. Application-driven central and project infrastructure contracts

The owner has expressly delegated technical authority to determine and make necessary central and project-local database structure changes based on PMS-VRY application requirements. This section therefore records selected logical field contracts, not an unresolved request for per-tab approval. These are design contracts for later controlled implementation; they do not authorize live spreadsheet mutation, production migration, deployment or merge.

### 19.1 Central Project_Database_Registry

**Purpose:** one authoritative row per project database binding and current lifecycle/compatibility state. The immutable Project_ID is the business key; Project_Database_ID is the opaque database identity; Spreadsheet_ID is server-only infrastructure metadata.

Ordered headers:

`Project_ID, Project_Database_ID, Spreadsheet_ID, Lifecycle_State, Schema_Family, Schema_Contract_Version, Schema_Manifest_Hash, Verification_Status, Last_Verified_At, Provisioning_Operation_ID, Last_Operation_ID, Last_Operation_Status, Created_At, Created_By, Updated_At, Updated_By, Suspended_Reason, Archived_At`

Rules: unique Project_ID, Project_Database_ID and Spreadsheet_ID; no client-supplied Spreadsheet_ID; one active binding per project; missing/duplicate/mismatched binding fails closed. Lifecycle is registry-owned, not stored in Projects.Project_Status. ACTIVE requires a current successful verification and matching provisioning operation SUCCEEDED. The central database ID and controlled Drive folder belong in server configuration, not repeated in each registry row.

### 19.2 Central Database_Operation_Journal

**Purpose:** durable append-only step history for provisioning, schema initialization/verification, backup, restore, migration, suspension, archive and reconciliation. It is not a mutable status-only row and is not a substitute for business Audit_Logs.

Ordered headers:

`Journal_Entry_ID, Operation_ID, Step_Sequence, Request_Key, Request_Fingerprint, Operation_Type, Project_ID, Project_Database_ID, Spreadsheet_ID, Step_Name, Step_Status, Attempt_Number, Actor_User_ID, Actor_Email, Started_At, Completed_At, Correlation_ID, Result_Code, Error_Code, Error_Message_Redacted, Evidence_Reference, Reconciliation_Status, Reconciled_By, Reconciled_At`

Rules: append a new row for each state/step transition; never overwrite prior evidence. Operation_ID is the correlation identity across central journal, registry and local outbox. Request_Key is unique within the operation type/scope and binds to a canonical Request_Fingerprint. Journal_Entry_ID is globally unique within the central journal; Operation_ID + Step_Sequence is unique within one operation. Do not store passwords, bearer tokens, raw presentation tokens or unredacted sensitive payloads. UNKNOWN remains unresolved until a separate reconciliation entry records evidence and disposition.

### 19.3 Central Audit_Logs extension

Retain all ten V8 legacy columns in their existing order and append the following project-aware identity fields:

`Project_ID, Project_Database_ID, Entity_Type, Operation_ID, Event_ID, Outcome, Correlation_ID`

The resulting central Audit_Logs contract has 17 columns. Legacy rows remain valid with the appended fields blank; do not rewrite historical values or infer missing project identity from Record_ID alone. New project events must carry Project_ID, Project_Database_ID, Entity_Type, Record_ID, Operation_ID and Event_ID. Event ingestion is idempotent on Project_ID + Event_ID. Global events may leave project identity blank only when genuinely portfolio/global.

### 19.4 Central Client_Presentation_Publications

**Purpose:** public publication/token lookup and lifecycle index; presentation payload remains project-local in Client_Presentations.

Ordered headers:

`Publication_ID, Project_ID, Project_Database_ID, Deck_ID, Token_Hash, Token_Hash_Version, Publication_Status, Published_At, Published_By, Expires_At, Revoked_At, Revoked_By, Created_At, Updated_At`

Rules: generate a high-entropy 64-hex-character token from two independent UUID values; store only its SHA-256 hash (Token_Hash_Version=SHA256_V1) centrally; never store the raw token centrally, in logs, or in project-local Share_Token for new publications. Return the raw token only once to the authorized publisher for link distribution. Lookup must bind publication to Project_ID, Project_Database_ID and Deck_ID, enforce PUBLISHED state and expiry/revocation, then read only the matching local deck. A missing, duplicated or mismatched index entry fails closed. Existing local Share_Token values are legacy migration inputs; new publications leave the legacy Share_Token cell blank and use the central hash index. Do not invalidate legacy links until a separately controlled token migration/reconciliation has been accepted.

### 19.5 Project_Database_Metadata

**Purpose:** immutable local identity and schema provenance for the project workbook. One canonical metadata row is created during initialization; it is not the lifecycle authority and cannot override the central registry.

Ordered headers:

`Project_ID, Project_Database_ID, Schema_Family, Schema_Contract_Version, Schema_Manifest_Hash, Initializer_Version, Initialized_At, Initialized_By, Created_At, Created_By`

Rules: exactly one metadata record; Project_ID and Project_Database_ID must match the central registry; schema family is V8-derived with a role-specific contract version/hash. Metadata mismatch blocks project access and activation. Updates to schema provenance require a controlled schema migration operation and evidence.

### 19.6 Project_Event_Outbox

**Purpose:** durable project-local write-ahead event staging for idempotent central audit ingestion. Immutable event content is separate from mutable mutation/delivery lifecycle fields.

Ordered headers:

`Event_ID, Operation_ID, Event_Sequence, Project_ID, Project_Database_ID, Entity_Type, Record_ID, Event_Type, Event_Version, Actor_User_ID, Actor_Email, Occurred_At, Previous_Value_JSON, Updated_Value_JSON, Reason, Event_Hash, Mutation_Status, Prepared_At, Committed_At, Aborted_At, Delivery_Status, Delivery_Attempts, Last_Attempt_At, Delivered_At, Central_Audit_ID, Last_Error_Code, Last_Error_At`

Rules: create a stable Operation_ID/Event_ID and central write-ahead journal intent before the project mutation. Append the immutable, redacted, canonicalized event envelope locally with Mutation_Status=PREPARED before applying the business write. After verified business write/read-back, transition the outbox lifecycle to COMMITTED and make it eligible for delivery. A known rejected/failed mutation becomes ABORTED; an uncertain write/read-back becomes UNKNOWN or RECONCILIATION_REQUIRED and is not dispatched as committed. Only COMMITTED events may enter delivery. Delivery states are NOT_READY, PENDING, DELIVERED, UNKNOWN and RECONCILIATION_REQUIRED. The dispatcher uses Project_ID + Event_ID as the central idempotency key and records Central_Audit_ID only after central read-back. A crash between business write and COMMITTED transition is resolved by comparing the target record to the immutable intended mutation and operation identity; never infer commit solely from the API response. Do not claim a distributed transaction: Sheets does not provide atomic commit across the business row, outbox state and central journal.

### 19.7 Role manifest consequences and compatibility

The source-defined V8 baseline remains 30 tabs / 469 ordered header positions. The selected CENTRAL source subset remains 12 tabs / 146 positions and the selected PROJECT source subset remains 20 tabs / 349 positions. The target central contract extends Audit_Logs from 10 to 17 fields, Projects from 28 to 33 fields (five provenance fields for derived progress/health summaries), and central PMO_Snapshots from 14 to 18 fields (four coverage/freshness fields). It adds four central infrastructure tables: Project_Database_Registry, Database_Operation_Journal, Client_Presentation_Publications and PMO_Digest_Configurations. PMO_Digest_Dispatches remains the central dispatch/idempotency ledger. Roles and Import_Export_History are excluded from the active CENTRAL manifest because the accepted consumer-integrity review found no app/external consumer; preserve their legacy source tabs unchanged until separate retention approval. The active CENTRAL role therefore has 16 tabs and 236 ordered header positions. The target PROJECT contract retains 20 source-defined project tabs and adds Project_Database_Metadata and Project_Event_Outbox, for 22 tabs and 386 ordered header positions. The project-local Client_Presentations Share_Token column is retained for legacy compatibility but blank for newly created publications.

Before initializer freeze, WP-MDB04 must translate these selected contracts into independently versioned CENTRAL and PROJECT manifests, exact requiredness/keys/index rules, baseline rows and deterministic hashes; reconcile stale tests against the current V8 source; and verify that no central-only data is initialized into a project workbook. This does not permit copying the full V8 schema into either role.

### 19.8 Decision boundary

The field contracts are selected technical design under the owner's delegation. WP-MDB02 remains In Progress until the complete package consistency review and exit audit are complete. Implementation, live database changes, destructive lifecycle operations, migration/cutover, deployment, merge and final live acceptance remain separately gated.

## 20. Source-to-test schema contract reconciliation

The accepted MDB01 evidence and current branch source were rechecked against the two directly affected test files. The current source contract is V8 with 30 tab arrays and 469 ordered header positions. The following assertions in the existing tests are stale relative to that source:

- `tests/database_schema.test.js`: asserts `schema.version === 7`, expects the aggregate header count to be 462, and expects the generated template result to report 462 headers. The source reports schema version 8 and 469 headers.
- `tests/database_import_preflight.test.js`: the full-restore preflight test expects 462 headers; multiple fixtures expect the destination schema version to be 7. The test also exercises historical source-version mapping and restore behavior, which must be reviewed individually rather than deleted wholesale.
- The existing tests do not yet express CENTRAL and PROJECT role manifests, forbidden-table assertions, central-only infrastructure, project-local metadata/outbox, or the extended project-aware Audit_Logs contract.

**Selected reconciliation rule:** the current V8 source and the selected role-specific target contracts are the source of truth. Update only stale target-version/header-count expectations when the role manifests are frozen. Preserve legitimate historical import/restore compatibility coverage where evidence shows it is still required; do not treat historical compatibility fixtures as the target schema. Add role-specific manifest tests for exact ordered headers, requiredness, uniqueness, keys/references, manifest hashes, forbidden cross-role tables, and the project metadata/outbox contracts. The old full-workbook template/restore assumptions must not be reused as project provisioning tests.

No test was run during this review. This is a static source/test comparison, not a claim of test pass/fail. WP-MDB04 owns the final manifest/test baseline; no test or source file was changed in WP-MDB02.


### 19.9 Central PMO_Digest_Configurations

**Purpose:** authoritative per-project digest schedule and recipient configuration. This is distinct from PMO_Digest_Dispatches, which records dispatch attempts/outcomes and idempotency. The current Script Properties configuration contains only one projectId and therefore cannot represent independent schedules for multiple project databases.

Ordered headers:

`Schedule_ID, Project_ID, Enabled, Frequency, Hour_Of_Day, Time_Zone, Recipients_JSON, Recipients_Fingerprint, Next_Run_At, Last_Run_At, Last_Dispatch_ID, Config_Version, Config_Status, Config_Error_Code, Created_At, Created_By, Updated_At, Updated_By`

Rules: one current schedule per Project_ID, with the reserved PORTFOLIO scope allowed for one portfolio-wide schedule; project-level administrators may configure only projects for which they hold the required central permission/assignment, while portfolio schedule configuration requires explicit portfolio-level authority. Validate frequency, local hour/time zone, recipient count and every address before saving. Store recipients in a restricted central control-plane table, not Script Properties or project-local copies; never expose recipient lists to users lacking configuration permission. Recipients_Fingerprint is a deterministic digest of the canonical normalized recipient set, not a replacement for access control. Config_Version increments on each accepted change. Next_Run_At is derived/reconciled from the schedule and timezone; it is not advanced until the corresponding dispatch outcome is durably recorded. A single bounded script-wide scheduler reads eligible central rows in batches and uses PMO_Digest_Dispatches request keys to prevent duplicate sends. Script Properties may hold only the global scheduler trigger UID, global lock/cursor or non-sensitive deployment configuration, never a single project's schedule or recipient list. No trigger-per-project default.

### 19.10 Existing source consumer and transition constraints

The current source still assumes a single active workbook: `getMasterSpreadsheet_()` resolves `SpreadsheetApp.getActiveSpreadsheet()`; generic CRUD and audit helpers use that resolver. `apiGetPublishedClientDeckByToken()` also reads Client_Presentations from the active spreadsheet and compares the raw Share_Token. New publication lookup must instead hash the supplied token, resolve a unique central Client_Presentation_Publications row, validate publication status/expiry/revocation and exact Project_ID + Project_Database_ID + Deck_ID binding, then resolve and read the project-local deck through a trusted server context. The raw token must never be logged or persisted in the central index.

Current presentation generation appends a local deck with a raw Share_Token and then writes an audit row; on failure it attempts a row deletion rollback. This is legacy behavior only. New flow must create the local payload and central hash index through a journaled publication operation; an uncertain outcome is reconciled by Publication_ID/Deck_ID and hash, not by generating another token. Existing raw-token links remain valid through a controlled legacy transition; do not bulk expose/migrate raw tokens into central storage. A legacy token can be hashed centrally only under a controlled migration that reads the existing token in trusted server context and verifies the matching deck before activation.

The current digest trigger uses one Script Properties JSON object containing enabled/frequency/hour/recipients/projectId/triggerUid. This is not multi-project safe. The target uses PMO_Digest_Configurations for one row per Project_ID plus an optional PORTFOLIO row, PMO_Digest_Dispatches for dispatch idempotency/history, and one bounded script-wide scheduler. The global trigger UID may remain in Script Properties; project schedule and recipients may not.

Current PMO snapshot helpers lazily create PMO_Snapshots from read paths and use the active workbook. In the target, central portfolio snapshots and project-local snapshots are initialized explicitly by their role manifests. A missing required role tab is a schema-integrity failure; read APIs must not create tabs or headers. Snapshot writes are scoped to the corresponding central or project context, and portfolio snapshots must record source coverage/watermarks. This removes reader side effects and prevents an active-workbook fallback.

The target split also requires every generic database helper and API consumer to receive a typed server-created database context. No project operation may use the central workbook implicitly; no public endpoint may use active spreadsheet context as a substitute for registry resolution. These are MDB03/MDB07 implementation concerns and remain unimplemented.


### 19.11 Central project summary projection and portfolio snapshot provenance

The central Projects row remains the canonical portfolio register for project identity, classification, contractual/admin metadata and business Project_Status. The following existing V8 fields are **derived read-model fields**, not an independent second source of project execution truth: Overall_Planned_Progress, Overall_Actual_Progress and Project_Health. They are refreshed from the owning project database through a bounded, permission-checked projection. They must never be edited as if they were authoritative project execution values in the central workbook.

Append these ordered provenance fields to the 28 V8 Projects headers:

`Summary_Source_Database_ID, Summary_As_Of, Summary_Source_Watermark, Summary_Completeness_Status, Summary_Calculation_Version`

The central Projects contract is therefore 33 columns. A projection must bind to the registry's Project_Database_ID, record the source watermark and calculation version, and distinguish CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA. If a project database cannot be read, retain the last verified summary with a stale/unavailable status; never overwrite values with zero or silently count the source as complete. Central project metadata fields remain central-authoritative; project execution details remain local-authoritative.

The central PMO_Snapshots table is the portfolio-scope derived snapshot store. Retain the 14 V8 headers and append:

`Source_Coverage_JSON, Source_Watermarks_JSON, Completeness_Status, Calculation_Version`

The central portfolio snapshot contract is therefore 18 columns. Coverage must enumerate the authorized project set and each source result status; watermarks identify the source state/time used; incomplete sources make the snapshot PARTIAL/INCOMPLETE and must not be presented as a complete portfolio snapshot. Project-local PMO_Snapshots retains the exact 14 V8 fields because it records one project's snapshot and does not need cross-project coverage metadata.

### 19.12 Cross-database record identity and resource aggregation

Preserve all existing Project_ID and table-local Record_ID values during migration. Do not require global ID regeneration or a cross-project sequence allocator. The canonical identity of any project-owned record outside its owning database is the composite:

`Project_ID + Entity_Type + Record_ID`

Project-local parent/child references may continue to use their existing local IDs only when the resolver enforces that both ends belong to the same Project_ID and the same trusted project database. Central-owned entities use central globally unique IDs. Every central audit/outbox/publication/report reference to a project record must carry the full composite identity and Project_Database_ID where applicable. Record_ID alone is never a cross-database key.

For portfolio Team_Workload aggregation, do not merge people by display name. Employee_ID may be used as a cross-project person key only after a controlled source audit proves it is stable and globally unique. If that proof is absent, treat identities as project-scoped/unresolved and disclose the limitation rather than under/over-counting utilization. This identity-quality gate belongs to MDB06 before portfolio utilization is represented as complete.


### 19.13 External digest dispatch uncertainty

The email service is outside the spreadsheet transaction boundary. A ledger reservation and an Apps Script send call cannot guarantee exactly-once delivery if the execution times out after the provider may have accepted the message. The dispatch state must distinguish RESERVED/READY, SENDING, SENT, FAILED and UNKNOWN (exact implementation enum is frozen with the dispatch adapter). A possibly accepted but unacknowledged send becomes UNKNOWN and is not automatically retried. Reconcile provider/message evidence where available; if the outcome cannot be proven, retain UNKNOWN and require controlled disposition. Default behavior under uncertainty is at-most-once, accepting a possible missed digest rather than sending duplicates. The scheduler must never claim a duplicate-free exactly-once guarantee.

### 19.14 Project creation and portfolio projection ownership

The central Projects row is created as the canonical portfolio register entry and remains the source of truth for project identity, project classification, administrative metadata, contract/budget metadata and business Project_Status. Project execution detail remains project-local. The three existing Projects fields Overall_Planned_Progress, Overall_Actual_Progress and Project_Health are derived projections only; they are not independently edited in central storage. Their five appended provenance fields make the owning project database, source watermark, calculation version, freshness and completeness explicit. This separation prevents the central register from becoming a second authoritative copy of project execution data.


## 21. Acceptance status supersession — 2026-12-25

The original decision-status line above is updated to reflect the later formal WP-MDB02 closure recorded in DOCUMENTATION/WP-MDB02_SCOPE_AND_EXIT_AUDIT.md and the programme roadmap. The owner accepted the integrated architecture/data-ownership design package on 2026-12-24. This acceptance confirms the selected CENTRAL 16-tab/236-header and PROJECT 22-tab/386-header contracts and the owner-delegated central/project allocation decisions. It does not authorize source implementation, live spreadsheet changes, provisioning, migration execution, permission changes, deployment, merge or production cutover. Later design packages (MDB03–MDB06) refine their own bounded contracts without reopening MDB02 absent new evidence or approved change.


## Owner-directed Client Presentation retirement supersession — 2026-12-25

The owner has explicitly directed complete retirement of the Client Presentation / client deck feature because the existing Client role already provides PPCS access. This addendum supersedes the Client_Presentations / Client_Presentation_Publications allocation, hash-index token-transition and public deck-link portions of Sections 18–19, including Section 19.4 and the Client Presentation-specific portions of Sections 19.7 and 19.10. It does not reopen or alter unrelated MDB02 decisions.

**Retired from the future active target:** PROJECT Client_Presentations (13 V8 headers), CENTRAL Client_Presentation_Publications (14 headers), Client_Presentation_Export permission module, public presentation/token endpoints, deck generator/public page and presentation-only UI/configuration. Retire only feature-specific dependencies. Keep the Client system role, its existing read-only PPCS access and all unrelated permissions unchanged.

The owner-directed new target baseline is V9 / CENTRAL V2 / PROJECT V2:
- Source schema: 29 active source tabs / 456 header positions (V8 minus Client_Presentations).
- CENTRAL: 15 tabs / 222 headers; contract `PMS_CENTRAL_V2`; SHA-256 `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`.
- PROJECT: 21 tabs / 373 headers; contract `PMS_PROJECT_V2`; SHA-256 `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.

The three legacy published deck records in the sample are not migrated, are not hashed and are not indexed. The legacy Client_Presentations source tab remains in the restricted source-retention archive only; preserve it and its token values unchanged, never expose the token values in logs/reports. Once the future source decommission is implemented/deployed, the old public links will stop resolving. This is not a direction to erase archive/backups.

The new V2 manifest hashes were independently recomputed using ordered V9 role payloads and verified by first reproducing the previously accepted V1 hashes. MDB07 must reproduce and pin V2 values in implementation tests. MDB04 V1 acceptance remains historical design evidence and is superseded only for future target manifest use. No source/test/live schema/deployment changes were made by this addendum.
