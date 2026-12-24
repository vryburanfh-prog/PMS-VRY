# WP-MDB01 — Reference Integrity and Identifier Matrix

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** Source-level reference inventory; live data and cross-database behavior unverified.

## 1. Identifier model

- `DatabaseIntegrityVerification.gs` defines a primary-key column for all 30 canonical schema tabs.
- `generateNextId_()` scans the chosen table in the active spreadsheet and allocates the next prefix/number. The current shared workbook therefore provides table-wide uniqueness within that workbook.
- `apiVerifyDatabaseIntegrity()` checks blank and duplicate primary-key values in the current workbook. It does not establish uniqueness across multiple spreadsheets or validate all foreign-key relationships.
- The Google Sheets schema has no native foreign-key constraints. Application code validates references on selected create/update/import paths.
- `Audit_Logs` uses Audit_ID plus Module_Name and Record_ID, but has no Project_ID. Project-local ID collisions would make the current audit reference insufficient to identify the originating database/project.
- No central ID allocator or project-qualified ID namespace was found.

## 2. Main reference map

| Source table / record | Reference fields | Current validation evidence | Multi-DB concern |
|---|---|---|---|
| Projects | Project_ID | Primary key checked by integrity scan; project creation checks current project table and records partial failure | Project_ID must remain globally authoritative in a central registry or be globally allocated |
| Module | Project_ID; Main_WBS_ID | WBS save/read paths filter by Project_ID; project ownership and privileged WBS checks | Main_WBS_ID can collide across project DBs unless IDs are globally unique or project-qualified |
| Activity | Project_ID; Parent_Main_WBS_ID; legacy Parent_WBS_ID | Parent-chain validation checks project/hierarchy consistency; WBS save paths validate parent Module | Parent links must be resolved only within the selected project DB |
| Task | Project_ID; Main_WBS_ID; Sub_WBS_ID; Predecessor_ID | Task parent-chain validation, WBS mutation guards and import preflight | Activity_ID is the Task primary key; duplicate local IDs across databases need namespacing |
| Schedule_Dependencies | Project_ID; Predecessor_ID; Successor_ID | Legacy dependency review detects missing, cross-project and self-referential edges; dependency tests cover archive/reconciliation | Both endpoints must resolve inside the same project database |
| Project_Baselines | Project_ID; Snapshot_JSON | Baseline creation captures project WBS/schedule context and revision; primary key integrity scan | Baseline snapshots need stable source database/version identity |
| Progress_Updates | Project_ID; Main_WBS_ID; Sub_WBS_ID; Activity_ID | Progress save/review paths validate WBS ownership and permissions; import preflight validates selected references | Progress logs must never resolve a local WBS ID in another project's DB |
| Weekly_Reports | Project_ID; Main_WBS_ID; Corrects_Report_ID | Save/void/delete/recovery paths validate project and report identity; import preflight and tests cover correction/provenance | Corrects_Report_ID is project-local unless globally namespaced |
| Team_Workload | Assigned_Project_ID; Main_WBS_ID; Sub_WBS_ID | Server validation checks assigned project exists and WBS records belong to selected project; import preflight checks Assigned_Project_ID | Distinct scope field; portfolio capacity reporting currently spans all accessible projects in one workbook |
| Milestones / Deliverables / Permits / Risks / Issues / Approvals | Project_ID; optional Main_WBS_ID / Sub_WBS_ID | Project Controls Registry config and server validation check project/WBS ownership; Project Overview applies per-source visibility checks | Shared/portfolio reporting needs database-aware source mapping |
| Repository_Links | Project_ID; optional Main_WBS_ID | Registry ownership validation and project filters | URLs/access classifications need project context and authorization after routing |
| Procurement_Logistics / Financial_Monitoring | Project_ID; Main_WBS_ID | Save adapters validate project/WBS context; report/export paths apply module permissions; import preflight maps legacy fields | Financial/procurement aggregates must not silently combine unselected project DBs |
| Project_Assignments | User_ID or User_Email; Project_ID | User administration validates known projects; canonical Assignment_Status precedence over Is_Active; legacy Users.Assigned_Project_IDs backfill | Central authorization mapping must be resolved before opening a project DB |
| Auth_Credentials | User_ID | Password login joins credential to Users; user admin mutation cleanup | Must remain centrally resolvable across project DBs |
| Auth_Sessions | User_ID | Session validation joins session to user context; logout/admin actions revoke sessions | Session state should not be duplicated independently per project |
| Escalation_Project_Links | Escalation_ID; Project_ID | Escalation upsert validates linked project IDs and maintains link rows | Explicit many-to-many cross-database relation |
| PMO_Snapshots | Project_ID or PORTFOLIO; Request_Key | Idempotency key replay checks existing scope and rejects same key reused for different scope | Portfolio snapshot identity and request-key uniqueness need central policy |
| PMO_Digest_Dispatches | Request_Key; Dispatch_ID; Project_ID or PORTFOLIO | Ledger locks, request attribute matching, stale-PENDING UNKNOWN transition and reconciliation | Dispatch ledger/keys must be centrally unique across project DBs or include database context |
| Client_Presentations | Deck_ID; Project_ID; Share_Token; Selected_WBS_JSON | Generation checks project scope and selected WBS sources; public reader validates token, PUBLISHED state and sanitizes response | Public token lookup must find the right project DB without exposing other project records |
| Audit_Logs | Audit_ID; Module_Name; Record_ID | Central writer redacts values; integrity scan checks Audit_ID | No Project_ID / database identifier; current Record_ID may be ambiguous after split |
| Role_Permissions | Permission_ID; Role_Name; Module_Name | Manual migration seeding and permission ceiling logic | Central role policy should not be independently mutable per project DB |
| System_Settings | Setting_Key | Bootstrap allowlists only one client-visible setting; no application writer found | Decide whether global settings live centrally and how project overrides are represented |

## 3. Import/restore reference validation

The full database restore preflight:
- Reads source spreadsheet tabs by source spreadsheet ID.
- Compares source headers against the canonical 30-tab schema and supported legacy mappings.
- Checks required/optional tab presence, ordered headers, primary keys and selected cross-table references.
- Validates Project_Assignments against Users, Team_Workload against Projects and WBS parents, and other known relationships.
- Rejects unresolved references and schema blockers before destination mutation.
- Full restore then backs up the active destination, journals the operation, replaces schema tabs sequentially and verifies read-back.

This is a single-workbook replacement workflow. It is not a multi-project selective migration or cross-database relationship reconciler.

## 4. Known validation strengths and limits

Strengths found in source/tests:
- Project/WBS parent ownership checks in WBS and Project Controls paths.
- Dependency edges checked for same-project predecessor/successor ownership and self-reference.
- Team Workload validates Assigned_Project_ID and selected Module/Activity ownership.
- Project_Assignments has canonical status precedence and normalized user/project links.
- Weekly Reports retain correction identity and lifecycle metadata.
- Import preflight checks selected user/project/WBS references before replacement.
- Snapshot and digest ledgers use request-key idempotency and explicit uncertain-state handling.

Limits:
- No central cross-spreadsheet uniqueness service.
- No database identifier in current project records or audit rows.
- No runtime proof that every write path applies the same reference validation.
- No test proves duplicate local IDs in separate project databases cannot collide.
- No cross-database foreign-key reconciliation, migration rollback or audit lineage.
- Current integrity scan is per active workbook and primary-key focused; it is not a global referential-integrity audit.

## 5. Required MDB02 decisions

1. Globally unique vs project-qualified IDs, including how old IDs migrate.
2. Composite keys for any central table that references project-local records.
3. Project/database identity carried by audit logs, snapshots, digest requests, public deck tokens and cross-project links.
4. Central vs project-local placement of Project_Assignments, Team_Workload, Escalations, snapshots and digest ledger.
5. Registry lookup and authorization ordering before opening a project spreadsheet.
6. Idempotent cross-database migration, reconciliation and rollback semantics.

No schema or source changes are approved by this inventory. No live spreadsheet rows or references were inspected.
