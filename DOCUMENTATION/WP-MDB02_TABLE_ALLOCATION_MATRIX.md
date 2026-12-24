# WP-MDB02 — Proposed Table Allocation Matrix

**Status:** Draft recommendation for owner review; no allocation is approved until the WP-MDB02 architecture decision record is accepted.  
**Source:** Accepted WP-MDB01 v8 manifest (30 tabs / 469 headers) and source-level CRUD/ownership matrix.  
**Target:** One central portfolio control plane plus one project database per project.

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

## Additional logical central records proposed (not existing v8 tables)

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
- Workbook-only Roles and Import_Export_History are not silently included in the 30-tab allocation. Roles is a known legacy reader; both require disposition.
- Existing IDs are preserved through migration unless a separately approved deterministic mapping is required.
- Any split allocation requires explicit transaction/reconciliation semantics; do not dual-write without idempotency and recovery.

## Unresolved allocation gates

1. Escalations: physical split versus central table with scope discriminator and central project links.
2. PMO_Snapshots: storage of project snapshots versus central derived portfolio index.
3. Client_Presentations: project payload and central token/publication index design.
4. Audit_Logs: central event ledger versus local outbox + central ingestion.
5. Team_Workload: project-local records vs central resource ledger; current recommendation is project-local.
6. Legacy Roles and Import_Export_History disposition.

## Decision refinement — scope-specific allocation rules (proposed)

The following rules resolve the current mixed-scope rows without creating duplicate sources of truth:

| Table / record family | Proposed allocation rule |
|---|---|
| Escalations | `Project_ID` equal to a real project: owning project DB. `PORTFOLIO`: central portfolio DB. No record is copied to both. |
| Escalation_Project_Links | Central, and only for portfolio escalation links to canonical central Project_IDs. Project-local escalation relationships remain local if required. |
| PMO_Snapshots | Project-specific snapshot payloads local; portfolio-level derived snapshots central. Each snapshot records source coverage, watermarks and calculation/schema version. |
| PMO_Digest_Dispatches | Central ledger for globally unique dispatch/idempotency keys and outcomes. Per-project configuration is central and keyed by Project_ID. |
| Client_Presentations | Deck payload/content local to the owning project. Central publication index contains token hash, Project_ID, Deck_ID, publication/revocation/expiry state and minimal routing metadata only. |
| Audit_Logs / audit events | Central control-plane/security events. Project business mutation events are first recorded in a project-local event/outbox with operation ID and then ingested idempotently into a central searchable ledger. Existing Audit_Logs cannot be copied unchanged because it lacks Project_ID and cross-database record identity. |
| Roles | Central compatibility table retained until its existing reader is replaced and semantic parity with Role_Permissions is proven. |
| Import_Export_History | Central legacy archive/compatibility data, read-only during transition; no project fan-out and no assumption that it is the new operation journal. |

**Identity rule:** all legacy record IDs remain unchanged. A project-local record's canonical cross-database identity is `Project_ID + Entity_Type + Record_ID`. New central/global entities use globally unique opaque IDs. A Record_ID alone is never a cross-project reference.

**Registry rule:** a dedicated central Project_Database_Registry is recommended, separate from Projects. Physical creation and columns are not authorized by this design document.

**Schema rule:** the registry records canonical schema version and manifest hash. Unsupported schema blocks writes; reads are permitted only through an explicitly approved compatibility reader. No automatic migration occurs during read or project resolution.

**Recovery rule:** central and project backups may be captured separately, but restore activation is coordinated through a recovery manifest and verified Project_ID-to-Spreadsheet_ID binding. A restored project DB remains non-active until reverified.
