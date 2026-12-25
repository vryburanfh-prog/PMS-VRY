# WP-MDB02 — Selected Table Allocation Matrix

**Status:** Accepted design baseline — WP-MDB02 Closed / Accepted on 2026-12-24. The earlier draft/review wording is superseded by the accepted ADR and scope/exit audit.  
**Source:** Accepted WP-MDB01 V8 manifest (30 tabs / 469 headers), source-level CRUD/ownership matrix and owner-delegated architecture decision.  
**Target:** One central portfolio control plane plus one project database per project.

**Schema composition rule:** V8 is the source of tab/header definitions, not a full-schema copy target. The CENTRAL database and each PROJECT database receive separate, minimal role-specific subsets. No table or header is included merely because it exists in the source workbook; ownership and verified consumers determine inclusion.

| Existing table | Proposed owner | Rationale / qualification |
|---|---|---|
| Users | Central | Global identity; no Project_ID. |
| Auth_Credentials | Central | Global credentials keyed to User_ID; never replicate to project DBs. |
| Auth_Sessions | Central | Central session validation/revocation. |
| Role_Permissions | Central | Global role/module policy. Keep distinct from legacy Roles. |
| Project_Assignments | Central | Canonical User_ID ↔ Project_ID authorization relationship. |
| Projects | Central | Canonical portfolio register and project identity. Registry lifecycle should be a distinct logical concern. |
| System_Settings | Central | Only genuinely portfolio-wide settings; project-specific settings require explicit separate design. |
| Audit_Logs | Central (redesign required) | Current schema lacks Project_ID and cross-database record identity. Central event identity must include project/database/entity/record and operation correlation. No unchanged copy to each project. |
| Module | Project-local | Project WBS module records. |
| Activity | Project-local | Project WBS activity records; same Project_ID as parent module. |
| Task | Project-local | Project execution task records; local parent references. |
| Schedule_Dependencies | Project-local | Both dependency endpoints must resolve inside the same Project_ID/database. |
| Project_Baselines | Project-local | Baselines describe one project's schedule/scope. |
| Progress_Updates | Project-local | Project-specific progress history and evidence. |
| Milestones | Project-local | Project controls owned by one project. |
| Deliverables | Project-local | Project controls owned by one project. |
| Permits | Project-local | Project controls owned by one project. |
| Risks | Project-local | Project risk register. |
| Issues | Project-local | Project issue register. |
| Repository_Links | Project-local | Project repository references; validate project ownership. |
| Weekly_Reports | Project-local | Project report history/correction chain. |
| Team_Workload | Project-local (proposed) | Each assignment has Assigned_Project_ID; portfolio resource utilization should aggregate authorized project records, not create a second authoritative copy. |
| Approvals | Project-local | Project-specific approvals; central authorization still governs who may act. |
| Procurement_Logistics | Project-local | Project procurement and logistics records. |
| Financial_Monitoring | Project-local | Project financial records; central reports aggregate authorized project results. |
| Escalations | Split by scope; central portfolio control + project-local project records (open) | Existing table mixes Project_ID and PORTFOLIO scope. Need explicit type/owner and link rules; cannot simply move whole table. |
| Escalation_Project_Links | Central for portfolio-scope escalation links (proposed) | Many-to-many link from portfolio escalation to central Project_IDs. Project-only escalation need not have cross-project links. |
| PMO_Snapshots | Split by scope (open) | Portfolio snapshots centrally; project snapshot payloads may be project-local. Must preserve source coverage/watermarks and idempotency. |
| PMO_Digest_Dispatches | Central | Shared dispatch idempotency/status ledger and one portfolio scheduler; per-project config in central registry/config, not Script Properties. |
| Client_Presentations | Split: central token/publication index; payload ownership open | Public token route needs a central lookup/revocation boundary. Deck content may remain project-local; do not expose Spreadsheet_ID publicly. |

## Additional central infrastructure records selected for the target design

| Logical record | Purpose | Status |
|---|---|---|
| Project_Database_Registry | Project_ID to trusted Spreadsheet_ID mapping, schema/verification/lifecycle state | New logical contract; physical schema/storage requires approval. |
| Database_Operation_Journal | Idempotent provisioning/backup/restore/repair/migration operation state, actor, timestamps, evidence and UNKNOWN handling | New logical contract; may reuse/extend existing PMO operation-history mechanism only after confirming durable semantics. |
| Central_Audit_Event | Correlated project-aware security/control/business event identity | Could be redesigned Audit_Logs or a dedicated event ledger; physical choice open. |

## Cross-cutting rules

- A project-owned record has exactly one authoritative project database.
- Central registry and identity data are not duplicated into project workbooks.
- A central record referencing a project record must carry Project_ID and entity type plus record identity (or a globally unique record ID).
- Project-local foreign keys must resolve within the same project context.
- Portfolio reports aggregate project-local records; they do not write a second source of truth.
- Optional/lazy status is not permission to omit a table from the design.
- Workbook-only Roles and Import_Export_History are not included in the active 30-tab V8 allocation. The accepted consumer-integrity review found no application/external consumer; preserve legacy source tabs unchanged.
- Existing IDs are preserved through migration unless a separately approved deterministic mapping is required.
- Any split allocation requires explicit transaction/reconciliation semantics; do not dual-write without idempotency and recovery.

## Unresolved allocation gates

1. Escalations: physical split versus central table with scope discriminator and central project links.
2. PMO_Snapshots: storage of project snapshots versus central derived portfolio index.
3. Client_Presentations: project payload and central token/publication index design.
4. Audit_Logs: central event ledger versus local outbox + central ingestion.
5. Team_Workload: project-local records vs central resource ledger; current recommendation is project-local.
6. Preserve legacy Roles and Import_Export_History outside the active manifest; later retention decision is separate.

## Selected scope-specific allocation rules

The following rules resolve the current mixed-scope rows without creating duplicate sources of truth:

| Table / record family | Proposed allocation rule |
|---|---|
| Escalations | `Project_ID` equal to a real project: owning project DB. `PORTFOLIO`: central portfolio DB. No record is copied to both. |
| Escalation_Project_Links | Central, and only for portfolio escalation links to canonical central Project_IDs. Project-local escalation relationships remain local if required. |
| PMO_Snapshots | Project-specific snapshot payloads local; portfolio-level derived snapshots central. Each snapshot records source coverage, watermarks and calculation/schema version. |
| PMO_Digest_Dispatches | Central ledger for globally unique dispatch/idempotency keys and outcomes. Per-project configuration is central and keyed by Project_ID. |
| Client_Presentations | Deck payload/content local to the owning project. Central publication index contains token hash, Project_ID, Deck_ID, publication/revocation/expiry state and minimal routing metadata only. |
| Audit_Logs / audit events | Central control-plane/security events. Project business mutation events are first recorded in a project-local event/outbox with operation ID and then ingested idempotently into a central searchable ledger. Existing Audit_Logs cannot be copied unchanged because it lacks Project_ID and cross-database record identity. |
| Roles | Excluded from active CENTRAL manifest based on accepted no-consumer review; preserve legacy source tab unchanged in original/verified backup. |
| Import_Export_History | Excluded from active CENTRAL manifest based on accepted no-consumer review; preserve legacy source tab unchanged in original/verified backup. |

**Identity rule:** all legacy record IDs remain unchanged. A project-local record's canonical cross-database identity is `Project_ID + Entity_Type + Record_ID`. New central/global entities use globally unique opaque IDs. A Record_ID alone is never a cross-project reference.

**Registry rule:** a dedicated central Project_Database_Registry is recommended, separate from Projects. Its ordered field contract is selected in ADR Section 19.1; implementation remains gated.

**Schema rule:** the registry records canonical schema version and manifest hash. Unsupported schema blocks writes; reads are permitted only through an explicitly approved compatibility reader. No automatic migration occurs during read or project resolution.

**Recovery rule:** central and project backups may be captured separately, but restore activation is coordinated through a recovery manifest and verified Project_ID-to-Spreadsheet_ID binding. A restored project DB remains non-active until reverified.


## Selected allocation under owner delegation — 2026-12-24

The owner delegated the central-versus-project tab allocation to the architecture work. The following is the selected target allocation, superseding earlier "open" wording where it conflicts. This is a logical ownership decision; physical schema creation and implementation remain gated.

### Central control-plane workbook

| Existing table / record | Selected owner | Rule |
|---|---|---|
| Projects | Central | One canonical project register and immutable Project_ID. Provisioning state comes from registry/journal, not Project_Status. |
| Users | Central | Global identity only. |
| Auth_Credentials | Central | Never copied to project databases. |
| Auth_Sessions | Central | Central authentication/session revocation. |
| Role_Permissions | Central | Global policy. |
| Project_Assignments | Central | Canonical user/project access relationship. |
| System_Settings | Central | Portfolio-wide settings only. |
| Audit_Logs | Central | Extend to project-aware event identity; preserve legacy rows and fields. |
| Escalations | Central for Scope_Type=PORTFOLIO only | Portfolio-scope records only; project-scope records remain local. |
| Escalation_Project_Links | Central | Links portfolio Escalation_ID to canonical Project_ID values. |
| PMO_Snapshots | Central for portfolio-derived snapshots only | Record source coverage, watermarks, calculation/schema version. |
| PMO_Digest_Dispatches | Central | Global dispatch idempotency/status ledger and bounded central scheduler. |
| Roles | Excluded legacy source tab | No application/external consumer identified; preserve unchanged in original/verified backup, not initialized in active central DB. |
| Import_Export_History | Excluded legacy source tab | No application/external consumer identified; preserve unchanged in original/verified backup, not initialized in active central DB. |
| Project_Database_Registry | Central, new logical table | Trusted Project_ID to Project_Database_ID/Spreadsheet_ID binding and lifecycle/schema/access verification. |
| Database_Operation_Journal | Central, new logical table | Provisioning and database lifecycle operation intent, stages, outcomes and UNKNOWN reconciliation. |
| Client_Presentation_Publications | Central, new logical table | Token hash, Project_ID, Deck_ID, publication/revocation/expiry and minimal routing metadata. |

### Each project database

| Existing table / record | Selected owner | Rule |
|---|---|---|
| Module | Project-local | Project WBS module records. |
| Activity | Project-local | Project WBS activity records. |
| Task | Project-local | Project execution tasks. |
| Schedule_Dependencies | Project-local | Both endpoints must resolve in the same project DB. |
| Project_Baselines | Project-local | Project baseline history. |
| Progress_Updates | Project-local | Project progress evidence/history. |
| Milestones | Project-local | Project controls. |
| Deliverables | Project-local | Project controls. |
| Permits | Project-local | Project controls. |
| Risks | Project-local | Project risk register. |
| Issues | Project-local | Project issue register. |
| Repository_Links | Project-local | Project repository references. |
| Weekly_Reports | Project-local | Project reporting and correction history. |
| Team_Workload | Project-local | Assigned_Project_ID is the owner; portfolio utilization is aggregated. |
| Approvals | Project-local | Project approvals; central identity/permissions still apply. |
| Procurement_Logistics | Project-local | Project procurement records. |
| Financial_Monitoring | Project-local | Project financial records. |
| Escalations | Project-local for real Project_ID scope | Never duplicate a project escalation centrally. |
| PMO_Snapshots | Project-local for project snapshots | Portfolio snapshots are separate central derived records. |
| Client_Presentations | Project-local payload/content | Public token/publication index is central; do not expose Spreadsheet_ID. |
| Project_Database_Metadata | Project-local, new infrastructure | Immutable project/database identity, schema contract and verification metadata. |
| Project_Event_Outbox | Project-local, new infrastructure | Durable event evidence for idempotent central audit ingestion. |

### Exact source-defined role subsets

The source inventory identifies 30 V8-defined tab contracts / 469 ordered header positions. The selected split assigns the following source-defined tab contracts to each database role:

**CENTRAL role — 12 source-defined tabs / 146 ordered header positions**

| Central tab | Source header count | Record scope |
|---|---:|---|
| Projects | 28 | All portfolio projects and canonical Project_IDs |
| Users | 10 | Global identity |
| Auth_Credentials | 10 | Global credentials |
| Auth_Sessions | 9 | Global sessions |
| Role_Permissions | 10 | Global role policy |
| Project_Assignments | 12 | Canonical user/project assignments |
| System_Settings | 6 | Portfolio-wide settings only |
| Audit_Logs | 10 | Central audit index; project-aware contract requires redesign |
| Escalations | 12 | PORTFOLIO-scope records only |
| Escalation_Project_Links | 6 | Links portfolio escalations to central Project_IDs |
| PMO_Snapshots | 14 | PORTFOLIO-derived snapshots only |
| PMO_Digest_Dispatches | 19 | Central dispatch/idempotency ledger |

**PROJECT role — 20 source-defined tabs / 349 ordered header positions**

| Project tab | Source header count | Record scope |
|---|---:|---|
| Module | 27 | One project's WBS modules |
| Activity | 35 | One project's WBS activities |
| Task | 32 | One project's execution tasks |
| Schedule_Dependencies | 12 | Dependencies within the project |
| Project_Baselines | 8 | Project baseline records |
| Progress_Updates | 14 | Project progress evidence/history |
| Milestones | 12 | Project milestones |
| Deliverables | 14 | Project deliverables |
| Permits | 17 | Project permits |
| Risks | 16 | Project risks |
| Issues | 15 | Project issues |
| Repository_Links | 10 | Project repository references |
| Weekly_Reports | 32 | Project weekly reports |
| Team_Workload | 15 | Assignments owned by Assigned_Project_ID |
| Approvals | 15 | Project approvals |
| Procurement_Logistics | 20 | Project procurement/logistics |
| Financial_Monitoring | 16 | Project financial records |
| Escalations | 12 | Real Project_ID-scope records only |
| PMO_Snapshots | 14 | Project-specific snapshots only |
| Client_Presentations | 13 | Project deck payload/content |

The PROJECT role also has two new infrastructure tabs: Project_Database_Metadata and Project_Event_Outbox. Their exact ordered headers are new design contracts and must be finalized in the assigned design gate; they are not counted in the 349 source-defined header positions.

**Important mixed-scope rule:** Escalations and PMO_Snapshots have a separate physical tab instance in each role because their records have different ownership scopes. The central instance contains only PORTFOLIO records; each project instance contains only records for that Project_ID. This duplicates the table structure, not business records. No escalation or snapshot record is mastered in both databases.

**Excluded legacy tabs and new central records:** Roles and Import_Export_History are excluded from the active CENTRAL manifest based on the accepted no-consumer review. Preserve their legacy source tabs unchanged in the original workbook/verified backup; do not delete them under this design decision. Four new central infrastructure tabs have ordered contracts in ADR Section 19.

### Schema composition and provisioning rule

A new project database is not a copy of the full source workbook schema. It receives only its PROJECT-role manifest, derived from the V8 source definitions:
- 17 project-owned core tabs.
- 3 project-owned ancillary tabs (Escalations, PMO_Snapshots, Client_Presentations), created even when empty.
- 2 project-local infrastructure tabs (Project_Database_Metadata and Project_Event_Outbox).

Thus the target project database has 22 defined tabs under the selected design. The central control plane receives only its separate CENTRAL-role manifest: source-defined tabs and headers for centrally owned records, plus approved central infrastructure records. It does not receive project-owned operational tabs. Its exact ordered tab/header list and hash must be enumerated independently from source and ownership evidence; do not infer it as the full schema or as an unchecked subtraction. A separate central contract version/hash prevents conflating the two database roles.

The audited source defines 30 tabs / 469 headers, while stale test assertions require reconciliation. Before MDB04 freezes either role manifest, reconcile the source definitions and tests, then validate the exact CENTRAL and PROJECT tab/header subsets independently. The old full-workbook template builder must not be used to initialize project databases because it would copy central identity and portfolio tables into every project. Optional in the legacy source means optional business usage, not omitted structure during new project provisioning.

### Cross-cutting allocation invariants

- One authoritative owner for every record; no duplicate master records.
- Every project-local row is physically isolated in its project's spreadsheet.
- Cross-database references use Project_ID + Entity_Type + Record_ID; legacy IDs remain unchanged.
- The central registry and journal are never project-local.
- Project assignment does not imply Drive sharing; project workbooks remain restricted to the app's server identity and approved custodians.
- Roles and Import_Export_History are excluded from the active CENTRAL manifest; preserve legacy source tabs unchanged in the original/verified backup.
- New project DB provisioning creates the project-local subset only; it does not create or clone the central control plane.


## Application-driven infrastructure contract allocation

The detailed ordered headers for new infrastructure records are defined in WP-MDB02 ADR Section 19. Their ownership is:

| Contract | Owner | Purpose |
|---|---|---|
| Project_Database_Registry | Central | Authoritative Project_ID-to-project-workbook binding, lifecycle and schema verification |
| Database_Operation_Journal | Central | Append-only lifecycle/provisioning/recovery step evidence and reconciliation |
| Audit_Logs (17-column target) | Central | Preserve 10 V8 fields and append 7 fields for unambiguous project/database/event identity |
| Client_Presentation_Publications | Central | Hash-only token index and publication/expiry/revocation state |
| Project_Database_Metadata | Project-local | Immutable project binding and role-specific schema provenance |
| Project_Event_Outbox | Project-local | Project mutation event staging and idempotent central audit delivery |

The 12-tab / 146-header CENTRAL figure and 20-tab / 349-header PROJECT figure are **source-defined V8 subset baselines**, not final target physical counts. The target central contract extends Audit_Logs, Projects and central PMO_Snapshots, and adds four central infrastructure tabs. Roles and Import_Export_History are excluded from the active manifest and preserved only in the legacy source/verified backup. The active central physical inventory is 16 tabs / 236 headers. The target project contract adds two infrastructure tabs to the 20 source-defined tabs, producing 22 defined project tabs. Exact target hashes and initializer contracts are frozen only in WP-MDB04 after source/test reconciliation.



## Additional central digest configuration contract

Add **PMO_Digest_Configurations** as a new central infrastructure tab. It is separate from the V8-defined **PMO_Digest_Dispatches** ledger:
- Configurations: one current schedule/recipient configuration per Project_ID, with version and next-run state.
- Dispatches: individual request-keyed dispatch attempts, recipients fingerprint, send state and reconciliation outcome.
- Script Properties: global scheduler trigger identity/cursor only; no projectId or project recipient configuration.

This is required because the current trigger implementation stores a single projectId and one recipient list in Script Properties. The selected multi-database design must support independent project schedules without creating one Apps Script trigger per project. Ordered fields are defined in ADR Section 19.9. Accordingly, the central target adds four new infrastructure tabs, not three; PMO_Digest_Dispatches remains one of the 12 source-defined central tabs.

The project Event Outbox has distinct Mutation_Status and Delivery_Status state machines. It is prepared before a project business write, committed only after read-back verification, and delivered centrally only after COMMITTED. See ADR Section 19.6.



## Final selected target manifest totals and derived-summary extensions

The active CENTRAL role is **16 tabs / 236 ordered header positions**:
- 12 source-defined V8 central tabs / 146 positions.
- Audit_Logs appends 7 project-aware fields (10 → 17).
- Projects appends 5 source/provenance fields for derived progress/health (28 → 33).
- Central portfolio PMO_Snapshots appends 4 source coverage/watermark fields (14 → 18).
- Four new infrastructure tabs: Project_Database_Registry (18), Database_Operation_Journal (24), Client_Presentation_Publications (14), PMO_Digest_Configurations (18).
- Roles and Import_Export_History are excluded from the active central manifest. Preserve their legacy source tabs unchanged in the original workbook/verified backup; do not delete them under this design decision.

The active PROJECT role is **22 tabs / 386 ordered header positions**:
- 20 source-defined V8 project tabs / 349 positions.
- Project_Database_Metadata (10) and Project_Event_Outbox (27).

The 12/146 and 20/349 figures remain the source-defined V8 subset baselines. Neither active database is a full V8 clone. These target totals are the selected field-contract design; WP-MDB04 still owns the independent manifest hashes, initializer contracts and regression-test freeze.


## Acceptance status clarification — 2026-12-25

This matrix is the accepted logical ownership allocation baseline under WP-MDB02, not a pending draft. Its selected table ownership and mixed-scope rules are confirmed by the accepted WP-MDB02 ADR and scope/exit audit. The physical target manifests and hashes were subsequently finalized in WP-MDB04. This status clarification does not authorize implementation, live schema changes, migration or cutover.


## Owner-directed Client Presentation retirement addendum — 2026-12-25

The owner directs complete removal of the Client Presentation feature. This supersedes the Client_Presentations and Client_Presentation_Publications allocation rows in the active target design. Neither table is present in CENTRAL V2 or PROJECT V2. The legacy V8 Client_Presentations tab and its three sample records are source-retained only; no deck payload migration, token hash/index, raw token transfer or public-link compatibility mechanism is to be implemented. The historical source-retention copy must remain restricted and unchanged unless a separate deletion/retention decision is approved.

The Client_Presentation_Export system permission module and all presentation-specific public/API/UI consumers are also retired. This is not the Client user role: retain the Client role and current PPCS read-only access exactly as defined by Security.gs and the existing Client role tests.

Superseding role counts: CENTRAL V2 = 15 tabs / 222 headers; PROJECT V2 = 21 tabs / 373 headers. New contract versions are PMS_CENTRAL_V2 / PMS_PROJECT_V2, schema family V9, with hashes recorded in the MDB05 owner decision and Client Presentation retirement change records. No other table allocation or mixed-scope rule changes.
