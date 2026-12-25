# WP-MDB01 — Table Ownership and Reference Matrix

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** Evidence checkpoint; ownership allocation is not approved.

## 1. Schema manifest facts

The v8 source manifest declares 30 application-owned tabs and 469 ordered headers. The 25 `DB_CONFIG.TABS` entries are the core application tables. Five ancillary tabs are optional/lazy-created in an existing workbook. The counts below are source-manifest facts, not an assertion about any live spreadsheet.

| Physical tab | Headers | Required in existing DB | Primary key | Project scope field | DB_CONFIG key |
|---|---:|---|---|---|---|
| Users | 10 | Yes | User_ID | Global | USERS |
| Escalations | 12 | Optional | Escalation_ID | Project_ID / PORTFOLIO | Ancillary |
| Escalation_Project_Links | 6 | Optional | Link_ID | Project_ID + Escalation_ID | Ancillary |
| Auth_Credentials | 10 | Yes | Credential_ID | Global; User_ID link | AUTH_CREDENTIALS |
| Auth_Sessions | 9 | Yes | Session_ID | Global; User_ID link | AUTH_SESSIONS |
| Client_Presentations | 13 | Optional | Deck_ID | Project_ID | Ancillary |
| Role_Permissions | 10 | Yes | Permission_ID | Global role/module policy | ROLE_PERMISSIONS |
| Project_Assignments | 12 | Yes | Assignment_ID | Project_ID + User_ID | PROJECT_ASSIGNMENTS |
| Audit_Logs | 10 | Yes | Audit_ID | **No Project_ID column** | AUDIT_LOGS |
| System_Settings | 6 | Yes | Setting_Key | Global | SYSTEM_SETTINGS |
| Projects | 28 | Yes | Project_ID | Project identity / portfolio record | PROJECTS |
| Module | 27 | Yes | Main_WBS_ID | Project_ID | MAIN_WBS |
| Activity | 35 | Yes | Sub_WBS_ID | Project_ID | SUB_WBS |
| Task | 32 | Yes | Activity_ID | Project_ID | ACTIVITIES |
| Schedule_Dependencies | 12 | Yes | Dependency_ID | Project_ID | DEPENDENCIES |
| Project_Baselines | 8 | Yes | Baseline_ID | Project_ID | BASELINES |
| Progress_Updates | 14 | Yes | Log_ID | Project_ID | PROGRESS_UPDATES |
| Milestones | 12 | Yes | Milestone_ID | Project_ID | MILESTONES |
| Deliverables | 14 | Yes | Deliverable_ID | Project_ID | DELIVERABLES |
| Permits | 17 | Yes | Permit_ID | Project_ID | PERMITS |
| Risks | 16 | Yes | Risk_ID | Project_ID | RISKS |
| Issues | 15 | Yes | Issue_ID | Project_ID | ISSUES |
| Repository_Links | 10 | Yes | Repository_ID | Project_ID | REPOSITORY |
| Weekly_Reports | 32 | Yes | Report_ID | Project_ID | WEEKLY_REPORTS |
| Team_Workload | 15 | Yes | Assignment_ID | **Assigned_Project_ID** (not Project_ID) | TEAM_WORKLOAD |
| Approvals | 15 | Yes | Approval_ID | Project_ID | APPROVALS |
| Procurement_Logistics | 20 | Yes | Procurement_ID | Project_ID | PROCUREMENT |
| Financial_Monitoring | 16 | Yes | Financial_ID | Project_ID | FINANCIAL |
| PMO_Snapshots | 14 | Optional | Snapshot_ID | Project_ID / PORTFOLIO scope | Ancillary |
| PMO_Digest_Dispatches | 19 | Optional | Request_Key | Project_ID / PORTFOLIO | Ancillary |
| **Total** | **469** | **25 required + 5 optional** |  |  |  |

Workbook-only tabs named by source code are `Roles` and `Import_Export_History`; neither is in the 30-tab application schema. `Roles` has no confirmed application reader/writer/creator path. `apiGetRoleAccessAdminData()` calls `resolvePhase12TabName_('roles')`, which resolves to `DB_CONFIG.TABS.ROLE_PERMISSIONS` / `Role_Permissions`, not the workbook-only `Roles` tab. `Import_Export_History` has no confirmed application reader/writer/creation path. Restore preflight excludes both and preserves them unchanged. Start Fresh, however, adds both to its reset plan and clears their data rows while leaving tab structures/headers. Their existence/content in a live workbook is not verified.

## 2. Ownership candidates — not a design decision

The following is an evidence-based classification of current usage. It is deliberately labelled as a candidate allocation; WP-MDB02 must approve the actual central-versus-project ownership.

### Central identity / authorization candidates
- `Users`, `Auth_Credentials`, `Auth_Sessions`: account identity, login credentials and sessions; no Project_ID columns.
- `Role_Permissions`: global role/module permissions; no Project_ID column. `seedDefaultPermissions_()` adds missing role/module rows and blank permission fields; `applyManagementViewAllPagesPolicy_()` is a one-time editor-run policy updater. No public API writer or in-app permission-edit endpoint was found; the manual runPMSecurityMigration_() routine invokes the seed helper.
- `Project_Assignments`: user-to-project authorization relationship; contains Project_ID and User_ID. Security context reads assignments across the current shared workbook.
- `System_Settings`: global settings; no Project_ID column. The only confirmed application read is the Bootstrap allowlist for `enable_financial_module`; no application writer was found. Start Fresh does not special-case it and therefore clears its data rows.
- `Audit_Logs`: global audit stream in current schema; no Project_ID column. The writer stores Module_Name and Record_ID but does not write a Project_ID field.

### Project operational-data candidates
- `Module`, `Activity`, `Task`, `Schedule_Dependencies`, `Project_Baselines`, `Progress_Updates`, `Milestones`, `Deliverables`, `Permits`, `Risks`, `Issues`, `Repository_Links`, `Weekly_Reports`, `Approvals`, `Procurement_Logistics`, and `Financial_Monitoring` carry Project_ID and are read/written as project-scoped records inside shared tabs.
- `Client_Presentations` is project-keyed, but also supports a public published-deck token route; the public disclosure/lifecycle boundary needs to be included in design.
- `Projects` is the portfolio's project identity/register source today. It has no database spreadsheet ID, provisioning state or database lifecycle fields in the current 28-header manifest.

### Cross-project / unresolved candidates
- `Team_Workload` uses `Assigned_Project_ID`, not `Project_ID`. Existing readers and reports must be checked against this distinct field. Its resource-capacity and cross-project use means its future ownership cannot be decided from the current row shape alone.
- `Escalations` supports both project and portfolio scope. Portfolio escalations use `Escalation_Project_Links` as a many-project relationship. This is a cross-database design concern, not simply a project-local table.
- `PMO_Snapshots` supports project and portfolio snapshot scopes.
- `PMO_Digest_Dispatches` stores project or portfolio dispatch identity and idempotency state.
- `Audit_Logs` has no Project_ID field even though it records changes to project-owned records. Record_ID values may become ambiguous if local IDs are reused across independent project databases.
- `Project_Assignments` is central to authentication authorization and references both global users and projects.

## 3. Key relationships found in the header contract

- Project hierarchy: `Projects.Project_ID` → `Module.Project_ID` → `Activity.Project_ID` and `Activity.Parent_Main_WBS_ID` → `Task.Project_ID`, `Task.Main_WBS_ID`, `Task.Sub_WBS_ID`.
- Dependencies: `Schedule_Dependencies.Project_ID` plus `Predecessor_ID` / `Successor_ID`; Task also retains predecessor/dependency fields for compatibility/consumer use.
- Progress: `Progress_Updates` references Project_ID and the Module / Activity / Task identity fields.
- Project controls: Milestones, Deliverables, Permits, Risks, Issues and Approvals can reference Module/Activity identifiers in addition to Project_ID.
- Team workload: `Assigned_Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`.
- Security: `Project_Assignments.User_ID` / `Project_ID`; `Auth_Credentials.User_ID`; `Auth_Sessions.User_ID`.
- Portfolio escalation: `Escalation_Project_Links.Escalation_ID` joins an escalation to multiple Project_ID values.
- Corrections: `Weekly_Reports.Corrects_Report_ID` links a report to a prior report.
- Digest idempotency: `PMO_Digest_Dispatches.Request_Key` is the primary key; Dispatch_ID and Project_ID are additional identity/context fields.

The source defines primary-key columns for all 30 tabs in `DatabaseIntegrityVerification.gs`. The ID helper `generateNextId_()` scans the selected table in the active spreadsheet and returns the next prefix/number; it does not establish global uniqueness across separate spreadsheets. Current shared-workbook uniqueness must not be assumed to persist automatically after a split.

## 4. Ownership and isolation implications to carry into MDB02

1. The existing `Project_ID` filter is a row-level partition inside one shared spreadsheet, not a spreadsheet-level security boundary.
2. Any central audit design must decide how to add/retain project lineage when current Audit_Logs schema has no Project_ID. No schema change is approved by this audit.
3. Team Workload must be treated separately because it uses Assigned_Project_ID and may represent cross-project resource capacity.
4. Portfolio Escalations, snapshots and digest dispatches have cross-project scope and need an explicit central ownership/aggregation policy.
5. Per-project local ID generation will require an approved uniqueness/reference strategy for global joins, audit events, cross-project links and consolidated reporting.
6. Project creation currently creates a Project row and creator assignment in the same workbook; it does not create or register a separate spreadsheet.
7. The current source contains no project-database registry/resolver. Do not infer that `ProjectControlsRegistry.gs` is such a registry; it manages business control records (Milestones, Deliverables, Permits, Risks, Issues, Repository and Approvals).

## 5. Evidence and limits

Primary source evidence:
- `SOURCE_CODE/DatabaseSchema.gs`: v8 30-tab ordered header manifest, required/optional classification.
- `SOURCE_CODE/Database.gs`: 25 DB_CONFIG names, active spreadsheet resolver and table read/write helpers.
- `SOURCE_CODE/DatabaseIntegrityVerification.gs`: primary-key map for all 30 tabs.
- `SOURCE_CODE/Security.gs`: Users, credentials, sessions, role permissions and project assignment usage.
- `SOURCE_CODE/Code.gs`: Project_ID filtering, project creation, portfolio and module report readers.
- `SOURCE_CODE/ProjectControlsRegistry.gs`, `PmoEscalations.gs`, `PmoSnapshots.gs`, `ClientPresentation.gs`, `DigestDispatchLedger.gs`: ancillary and cross-module consumers.

This matrix describes source contracts only. No live Google Sheet was inspected. The actual live tabs, headers, data, row counts, workbook-only tab contents and current deployed code remain unverified. Ownership allocation remains unapproved until WP-MDB02.


## 6. Table lifecycle / CRUD ownership checkpoint

| Table | Read paths | Create / update / delete paths | Notes |
|---|---|---|---|
| Users | Login, Bootstrap (when Users_Admin.view), admin user list, assignment sync | Create/update/toggle/delete user admin APIs | Global identity; Bootstrap redacts sensitive fields. |
| Auth_Credentials | Password login, admin reset, user admin operations | Credential creation/reset; admin delete-user cleanup | Global credentials; not project-local. |
| Auth_Sessions | Session validation, admin user operations | Login creates; logout/admin delete revokes; Start Fresh retains rows and revokes active sessions | Global session history. |
| Role_Permissions | Effective role permission calculation | Standalone `seedDefaultPermissions_()`, one-time `applyManagementViewAllPagesPolicy_()`, Start Fresh rebuild | no public API writer; the manual runPMSecurityMigration_() routine calls the seed helper. Separate from workbook-only Roles. |
| System_Settings | Bootstrap reads only approved `enable_financial_module` setting | No application writer found; full restore can replace it; Start Fresh clears data rows | Global configuration; current UI preservation statement conflicts with reset implementation. |
| Project_Assignments | Auth context, Bootstrap, user admin, project register, project creation | Project creation; user-admin assignment synchronization and removal; Database.gs legacy backfill | Canonical normalized user/project authorization. Users.Assigned_Project_IDs is a legacy mirror/backfill source. |
| Audit_Logs | Selected admin/audit reporting and operation diagnostics | Central `writeAuditLog_()` helper across mutations; Start Fresh retains only Authentication/LOGIN rows | No Project_ID column; global lineage issue for project-local IDs. |
| Projects | Bootstrap/portfolio/project register and all project-specific endpoints | Create/update/archive; restore/import; Start Fresh clears data rows | Current project register and portfolio identity in the shared workbook; no database spreadsheet ID. |
| Module / Activity / Task | WBS, Gantt, progress, project overview, reports, alerts and workload selectors | WBS save/delete/archive/restore, Task dependency synchronization, progress roll-ups | Current hierarchy rows are filtered by Project_ID; IDs allocated within shared workbook. |
| Schedule_Dependencies | Gantt, Task save/reconciliation, delete blockers and import preflight | Task save/dependency synchronization; import/restore | Project-scoped dependency relationships. |
| Project_Baselines | Gantt/baseline reporting | Project baseline creation; import/restore | Project-scoped. |
| Progress_Updates | Progress views, weekly reports, dashboards and progress projections | Save/review/delete and related lifecycle operations; import/restore | Project-scoped progress history. |
| Weekly_Reports | Progress/weekly, project overview, dashboards and reports | Save/delete/void/correct; import/restore | Project-scoped; correction links and retained lifecycle. |
| Team_Workload | Project employee directory, workload view, dashboard and portfolio utilization | Save/update/delete workload assignment | Uses Assigned_Project_ID and supports cross-project aggregation for accessible projects. |
| Milestones / Deliverables / Permits / Risks / Issues / Repository_Links / Approvals | Project overview, cross-module work, alerts, schedule risk, snapshots and module reports | Project Controls Registry save/delete/upsert operations as configured | Dynamic registry table map; all project-scoped via Project_ID. Approvals have a separate explicit permission check in Project Overview. |
| Procurement_Logistics | Procurement/financial view, dashboard, alerts, module reports and exports | Save/delete procurement; import/restore | Project-scoped; legacy schema adapter exists. |
| Financial_Monitoring | Procurement/financial view, dashboard, alerts, module reports and exports | Save/delete financial; import/restore | Project-scoped; legacy schema adapter exists. |
| Escalations / Escalation_Project_Links | Escalation view, snapshot metrics and portfolio/project governance | Upsert escalation and linked-project rows; lazy creation | Project and portfolio scope; cross-project join. |
| PMO_Snapshots | Snapshot list and comparison | Capture with request-key idempotency; lazy creation | Project or portfolio scope. |
| PMO_Digest_Dispatches | Ledger query and reconciliation | Dispatch reservation/status transitions; lazy creation | Shared dispatch ledger; idempotency and uncertainty states. |
| Client_Presentations | Presentation scope options and public token lookup | Generate/publish/archive lifecycle; lazy creation | Project-scoped deck rows plus public token route. |

The table above is a source-level CRUD ownership summary, not a complete runtime transaction map. Full restore replaces all 30 schema tabs after preflight and backup. Start Fresh plans all 30 schema tabs and workbook-only tabs; it preserves only its explicitly special-cased security rows and clears the other planned data rows. Schema repair can create/initialize required tabs and insert approved headers after its preflight/backup/journal flow.

### Assignment compatibility detail

`Users.Assigned_Project_IDs` is a legacy denormalized field. `Project_Assignments` is the normalized canonical source used by authentication. Database initialization backfills legacy project IDs only when a user has no active normalized assignment. Project_Assignments also retains compatibility mirrors `Project_Role/Assigned_Role`, `Assigned_At/Assignment_Date`, and `Assignment_Status/Is_Active`; the canonical status precedence is covered by `project_assignment_canonical_precedence.test.js`.


## 7. Source-comment reconciliation

The header comment in `DatabaseSchema.gs` says Roles and Import_Export_History have no confirmed application reader/writer path. Recheck of `resolvePhase12TabName_('roles')` confirms it returns `DB_CONFIG.TABS.ROLE_PERMISSIONS` / `Role_Permissions`; therefore the workbook-only `Roles` portion of that comment is not stale, and the legacy `Roles` tab has no confirmed consumer. The same comment says PMO_Digest_Dispatches is included in Start Fresh preservation. Current Start Fresh preserves its tab/header structure but sends its data rows through the generic clear helper. Treat “preservation” as structurally ambiguous until the intended data-retention policy is explicitly defined.


## 15. MDB05 cross-review clarification — workbook-only Roles tab

A later source-level recheck for WP-MDB05 confirms the exact Phase 12 resolver behavior: resolvePhase12TabName_('roles') returns DB_CONFIG.TABS.ROLE_PERMISSIONS || DB_CONFIG.TABS.PERMISSIONS || 'Role_Permissions'. apiGetRoleAccessAdminData() reads the resolved Role_Permissions tab, not the separate workbook-only Roles tab. Accordingly, the accepted MDB02/MDB04 exclusion of workbook-only Roles from active CENTRAL/PROJECT manifests is consistent with this resolver. This clarification supersedes the earlier wording in Sections 1 and 9 that could be read as saying the legacy Roles tab itself is consumed. Source inspected: SOURCE_CODE/Code.gs, resolvePhase12TabName_() and apiGetRoleAccessAdminData(); no source code was changed.
