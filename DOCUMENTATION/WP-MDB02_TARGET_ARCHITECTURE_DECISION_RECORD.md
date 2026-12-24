# WP-MDB02 — Target Architecture Decision Record (Draft for Owner Approval)

**Programme:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB02 — Target Architecture & Data Ownership Design  
**Branch:** `pms-multidb/project-isolated-databases`  
**Design baseline HEAD:** `baa767df5e92444b2891d62fcab95edc8c7e280f`  
**Accepted predecessor:** WP-MDB01, accepted by owner on 2026-12-24  
**Reference baseline:** modernization branch `pms-modernization/workspace-actions-and-compact-forms`, read-only, HEAD `74b7afc3a44b75dd87a93ce7dca4c816714323fa`  
**Decision status:** **PROPOSED — NOT APPROVED FOR IMPLEMENTATION**  
**Scope:** Architecture and data ownership design only.

## 1. Decision purpose and constraints

Define a coherent target architecture for one PMS-VRY application and one portfolio with a central control plane and an independently stored database for each project. This record converts accepted source facts and owner-approved modernization governance into a proposed target design.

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

### Central candidates (proposed)
- `Projects` as canonical portfolio project register.
- `Users`, `Auth_Credentials`, `Auth_Sessions`, `Role_Permissions`, `Project_Assignments`.
- `System_Settings` for genuinely portfolio-global settings.
- A new, dedicated Project Database Registry contract (new logical table or equivalent central store; final physical schema is not approved).
- A central database operation journal / lifecycle ledger.
- Central audit events for authentication, authorization, provisioning, registry changes, backup/restore/migration control and project mutation correlation.
- Portfolio-scope Escalations and their project links; portfolio-level snapshots and digest dispatch ledger.
- Client presentation publication/token index, subject to public-token lifecycle and payload ownership review.

### Project-local candidates (proposed)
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
- Workbook-only `Roles` is a legacy dependency and must be resolved before finalizing the central authorization source. Do not silently remove it or treat it as equivalent to `Role_Permissions`.
- `Import_Export_History` has no confirmed app reader/writer; do not allocate or migrate it until evidence confirms operational purpose.
- Optional/lazy ancillary tabs must be explicitly covered; optional does not mean disposable.

## 4. Project Database Registry — proposed logical contract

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

## 5. Lifecycle state model — proposed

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

## 13. Decisions still requiring owner resolution

This draft deliberately does not silently settle:
1. Physical registry implementation: dedicated central tab versus another central store; recommended dedicated registry table.
2. Exact allocation of Client_Presentations payload versus central publication index.
3. Exact central/project split for Escalations, PMO_Snapshots and PMO_Digest_Dispatches.
4. Audit delivery model: central direct write versus project-local outbox plus central ingestion.
5. New-ID strategy: globally unique IDs versus project-qualified composite identity.
6. Schema compatibility policy for mixed-version project databases.
7. Drive ownership/sharing and execution identity constraints.
8. Portfolio fan-out concurrency and quota thresholds, to be bounded by measured test-copy evidence later.
9. Treatment of legacy Roles and Import_Export_History.
10. Whether central and project backup/recovery can be independently restored or require coordinated recovery.

These are design decisions, not permission to implement. Unresolved security or ownership boundaries block architecture approval.

## 14. Deliverables and forward gates

Companion artifacts:
- `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`
- `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md`
- `WP-MDB02_DECISION_AND_RISK_REGISTER.md`
- `WP-MDB02_SCOPE_AND_EXIT_AUDIT.md`

**Current decision:** Draft architecture prepared for review. WP-MDB02 remains In Progress / Design Review. Owner approval of the final architecture decision record is required before MDB03/MDB04/MDB06 designs are finalized or any implementation begins. MDB07 remains gated.

## 15. Verification boundary

This work is based on accepted source-level inventory and approved modernization documentation. No test was run; no live workbook, deployed script, Apps Script runtime or browser was accessed. No source, test, schema or live data was changed. No provisioning, backup, restore, repair, Start Fresh, migration, deployment, merge or workflow was performed.

## 16. Architecture decision refinement — proposed defaults for owner review

This section consolidates the most conservative, source-compatible recommendations for the ten open decisions in Section 13. It narrows the design choices but does **not** record owner approval.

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
| Legacy Roles | Retain `Roles` centrally as a compatibility dependency until the existing reader is explicitly replaced and role parity is proven against `Role_Permissions`. Do not merge the two tables by assumption. | MDB01 confirmed an application reader for Roles but no writer; it is distinct from Role_Permissions. | MDB03/MDB07 trace actual role semantics and provide a compatibility/removal plan before retirement. |
| Legacy Import_Export_History | Preserve the legacy tab as a central, read-only historical artifact during transition; do not copy it to each project or treat it as an authoritative new operation journal. | MDB01 found no confirmed app reader/writer; evidence is insufficient to delete or reinterpret its rows. | MDB05 records retention and archival mapping after inspecting actual contents and retention requirements. |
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

The recommendations above are now sufficiently specific for a single architecture review. They remain proposals. Owner approval must explicitly accept or amend the central/project ownership matrix, registry contract, identity/reference rule, audit consistency model, Drive ownership boundary, schema compatibility rule, portfolio aggregation behavior and recovery boundary. Approval of this ADR will authorize the next design work package only as stated in the roadmap; it will not authorize source implementation, provisioning, migration, live spreadsheet changes, deployment, merge or production cutover.

## 17. Owner-stated provisioning requirement — Project Register Save Project

**Owner-stated target behavior (2026-12-24):** When a user saves a new project through **Web App → Project Register → Save Project**, PMS-VRY should create a separate Google Sheets database for that project, initialized from the canonical **V8 schema**. The user should not manually create the spreadsheet, copy tabs or headers, or configure the database.

This is the intended product workflow and a primary architectural requirement for the provisioning work package. It does not mean the current application already does this: MDB01 found no project-database registry resolver or project spreadsheet provisioning path. It also does not authorize implementation or live spreadsheet creation.

### 17.1 Required logical save/provision lifecycle

1. Validate the project form and caller's authenticated permission to create a project.
2. Reserve a unique Project_ID and an idempotent provisioning Operation_ID. Prevent duplicate project/database creation from double-clicks, retries or client timeouts.
3. Create or persist the central project record in a non-active **PROVISIONING** state, with the creator's canonical project assignment and an auditable operation intent.
4. Create a dedicated spreadsheet in the designated organization-controlled Drive location using the trusted server execution identity. The client must never choose or submit the authoritative Spreadsheet_ID.
5. Initialize the spreadsheet from the canonical V8 schema manifest: required tabs, exact ordered headers, schema/version metadata, and required baseline/reference data. Do not infer the target schema from an arbitrary existing workbook or a stale template.
6. Run structural and integrity verification against the canonical V8 manifest; verify the new file identity, access, project binding, required tabs/headers and initial control totals.
7. Write the verified Project_ID-to-Spreadsheet_ID registry binding and activation evidence centrally. Only then transition the project and registry to **ACTIVE**.
8. Return a clear success result to the Web App only after activation is verified. The Project Register should show a pending/provisioning state while work is incomplete and a clear failure/recovery state if it cannot finish.
9. If any step times out or has an uncertain outcome, persist **UNKNOWN** and reconcile by Operation_ID, Project_ID, registry and Drive file evidence before retrying. Never create another spreadsheet blindly or delete a partially created file automatically.

### 17.2 Required invariants

- The central Projects record and registry lifecycle must not claim ACTIVE before the project spreadsheet is initialized and verified.
- Project_ID is the stable identity across the central register, registry, project database and audit events.
- One Project_ID resolves to at most one active Spreadsheet_ID; duplicate or conflicting bindings fail closed.
- V8 means the exact canonical schema manifest/version approved for this programme, not merely a label or matching tab count. The canonical manifest hash and ordered headers must be checked.
- Provisioning is server-side and authorized. Direct Drive sharing is not automatically granted to every Project_Assignments member.
- No fallback to the central active spreadsheet is permitted for project operational data.
- Failure must preserve evidence and support controlled reconciliation; no blind retry, silent rollback claim or unverified cleanup.
- The operation must be idempotent across duplicate requests, script retries and client disconnects.

### 17.3 Save Project UX contract

The Save Project action should behave as one user-facing workflow while exposing honest lifecycle status: **Validating → Creating project → Creating database → Initializing V8 schema → Verifying database → Active**, or **Failed / Needs reconciliation**. A pending response must not be presented as completed. If the browser disconnects, the user can reopen Project Register and see the authoritative operation status without submitting another project.

The design must distinguish a new-project save/provision operation from editing an existing project. Editing project metadata must not create a new database or silently replace the existing Spreadsheet_ID binding.

### 17.4 Decision boundary and WP allocation

This requirement is now a binding owner-stated product requirement for detailed design. MDB02 incorporates it as an architecture constraint. WP-MDB04 must define the exact schema source, provisioning transaction/journal, idempotency key, lock strategy, Drive ownership, failure reconciliation and activation protocol. WP-MDB03 must provide the trusted project-context resolver consumed by project operations. WP-MDB05 separately governs migration of existing projects and their existing data.

It does not authorize creation of a real spreadsheet, modification of V8 schema, source implementation, existing-project migration, production permission changes, deployment, merge or cutover.
