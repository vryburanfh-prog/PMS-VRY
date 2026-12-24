# WP-MDB01 — Consolidated Findings and Open Architecture Decisions

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** Open findings register; no design decision is approved by this audit.

## 1. Findings register

| ID | Priority | Finding | Evidence / impact | Status |
|---|---|---|---|---|
| MDB-F01 | High | Persistence is bound to one active spreadsheet | `getMasterSpreadsheet_()`, generic CRUD helpers and Client Presentation readers resolve the active container-bound spreadsheet. Project_ID filters rows inside the shared workbook. No project DB resolver or registry found. Multi-DB cannot be implemented safely by adding isolated spreadsheet IDs without replacing this assumption. | Confirmed source fact |
| MDB-F02 | High | No project database registry or provisioning flow | Project creation writes Projects, creator Project_Assignments and Audit_Logs in the active workbook. It does not create a separate spreadsheet, initialize a project database or register a spreadsheet ID. | Confirmed source fact |
| MDB-F03 | Critical | Start Fresh is enabled despite final-acceptance-disabled UI statement | `PMS_DATABASE_START_FRESH_ENABLED_ = true`; endpoint is allowlisted. UI says the destructive control remains disabled pending final Apps Script/live database acceptance. | Confirmed source/UI contradiction |
| MDB-F04 | Critical | Start Fresh actual reset scope conflicts with UI/test claims | Current code plans all 30 schema tabs plus present Roles and Import_Export_History. It preserves Users and credentials, revokes active sessions while retaining session rows, keeps only Authentication/LOGIN audit rows, and rebuilds Role_Permissions. Other planned tabs are cleared, including System_Settings, all five optional tabs (including PMO_Digest_Dispatches), and workbook-only tab data rows. UI claims settings/workbook-only tabs are preserved and names only four optional tabs / 19 core tables. The `Roles` tab is actually read by `apiGetRoleAccessAdminData()`; its rows are therefore an application dependency even though it is outside the canonical schema. | Confirmed source/UI/test discrepancy |
| MDB-F05 | High | Schema repair gate is enabled despite hard-gate comment | `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true`; `apiRepairDatabaseSchemaV8` is allowlisted, while source comments describe a hard gate pending final live acceptance. | Confirmed source/comment contradiction |
| MDB-F06 | High | Restore confirmation is not independently enforced by the server API | UI runs preflight and a confirmation modal. Server signature `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` has no confirmation parameter. It is admin-only and has backup/journal/read-back controls, but direct dispatch does not establish that UI confirmation was shown. | Confirmed source fact; control review required |
| MDB-F07 | High | No multi-database ID namespace or allocator | `generateNextId_()` scans the selected table in the active workbook. If each project workbook allocates locally, duplicate IDs can occur across databases. | Confirmed source fact; design decision required |
| MDB-F08 | High | Audit_Logs lacks Project_ID | Canonical Audit_Logs has 10 headers and primary key Audit_ID but no Project_ID. `writeAuditLog_()` writes Module_Name and Record_ID. Project-local ID collisions would weaken central audit attribution unless lineage is redesigned. | Confirmed schema fact |
| MDB-F09 | High | Several records have portfolio/global scope | Escalations support project and portfolio scope with a many-project link tab; snapshots and digest dispatches support portfolio scope. These cannot be allocated as ordinary project-local rows without an explicit central/shared strategy. | Confirmed source behavior; ownership open |
| MDB-F10 | Medium | Team Workload uses Assigned_Project_ID | Team_Workload has no Project_ID header; readers filter by Assigned_Project_ID and some reports aggregate across accessible projects. The ownership choice affects cross-project resource utilization. | Confirmed schema/source fact |
| MDB-F11 | High | Scheduled digest config is script-wide | Script Properties stores one projectId, recipient list, frequency and trigger UID; one time-driven trigger invokes digest against the active workbook. A per-project scheduler/registry strategy is absent. | Confirmed source fact |
| MDB-F12 | Medium | Project creation is a sequential multi-record write | Project, creator assignment and audit are written in order under a script lock. Failure is re-read and audited but not rolled back atomically. No separate spreadsheet creation is present. | Confirmed source fact |
| MDB-F13 | Medium | Lifecycle history is not a database table | Latest 15 lifecycle events are stored in Script Properties; operation-specific restore/Start Fresh journals are also Script Properties. Integrity/completeness checks append lifecycle history even though business rows are not modified. Retention, portability and audit durability need design. | Confirmed source fact |
| MDB-F14 | Medium | Schema source and test/UI contract differ | Source schema is v8 / 30 tabs / 469 headers. Tests/UI assert v7 / 462 headers. Start Fresh test also describes 19 core plus four optional tabs and expects implementation tokens absent from the current function. | Confirmed static discrepancy; tests not run |
| MDB-F15 | Medium | Project Register permission contract needs alignment review | `apiGetProjectRegisterData()` uses `assertPageAccess_('Project_Register')`, assignment filtering and per-project WBS_Schedule.view checks, but does not explicitly check Projects.view. Page access is a separate role-page map; Role_Permissions can further restrict module permissions. Confirm intended policy before relying on this path. | Open authorization review |
| MDB-F16 | Medium | Multi-DB test coverage is absent | All 35 test files were reviewed; none establishes project DB registry/resolution, independent spreadsheet isolation, provisioning, cross-DB aggregation or cross-DB lifecycle recovery. | Confirmed coverage gap |
| MDB-F17 | Low / design gate | Blank template generation is paused; migration adapter is not production-backed | `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`; template API throws. DatabaseSchemaMigration explicitly has no production Apps Script adapter/API and reports liveMutationAuthorized=false. | Confirmed source fact |

### Safety interpretation

MDB-F03 through MDB-F06 are operational safety findings. Do not run Start Fresh, schema repair, restore/import or migration as part of this audit. The audit does not authorize a fix or live operation. The enabled flags and endpoint allowlist mean the current source-level state must not be described as safely disabled merely because the UI copy says so. Actual deployed code is not known.

## 2. Open MDB02 design decisions

These decisions are deliberately unresolved until MDB01 is accepted and WP-MDB02 begins:

1. **Project database registry:** authoritative location, primary key, project-to-spreadsheet mapping, status, schema version, ownership, provisioning journal and lifecycle states.
2. **Data ownership:** which of the 30 tabs are central, project-local, shared/portfolio or derived.
3. **Project register:** whether Projects remains a central portfolio registry and which fields remain central vs project-local.
4. **Identity/security:** central Users, Auth_Credentials, Auth_Sessions, Role_Permissions and Project_Assignments; how access is checked before opening a project spreadsheet.
5. **ID strategy:** globally unique IDs, project-qualified IDs or composite keys; migration and reference implications.
6. **Audit lineage:** central vs project-local Audit_Logs, Project_ID attribution, global record identity, retention and immutable lineage.
7. **Team Workload:** central cross-project resource ledger vs per-project records plus portfolio aggregation.
8. **Portfolio entities:** central/shared ownership for Escalations, Escalation_Project_Links, PMO_Snapshots and PMO_Digest_Dispatches.
9. **Client presentations:** location of deck records, public token lifecycle, cross-database project authorization and retirement.
10. **Database provisioning:** create/copy, schema initialization, validation, registry activation, idempotency and recovery after partial failure.
11. **Portfolio aggregation:** fan-out strategy, source availability, partial results, quotas, caching and performance.
12. **Background jobs:** one portfolio scheduler vs project-specific triggers; selected database context and trigger-owner identity.
13. **Backup/restore/import/export:** central vs per-project backup scope, full restore vs project-only restore, audit lineage and reversible migration.
14. **Start Fresh semantics:** precise preserved/cleared tables and rows; ensure UI, API, tests and operational policy agree; keep disabled until approved final acceptance.
15. **Schema repair/migration:** authorization gate, compatibility baseline, evidence-based preflight and production execution policy.
16. **Authorization consistency:** align page access, module permission, record ownership and project DB resolution, including Project Register read semantics.
17. **Operational acceptance:** test-copy runtime, live Sheets integration, browser acceptance, recovery rehearsal and explicit production go/no-go.
18. **Read-side effects:** decide which lazy tab/header initialization and stale-ledger reconciliation may occur on read/list operations, and how these are audited/idempotent across databases.

## 3. Evidence links

- `WP-MDB01_INITIAL_SOURCE_INVENTORY.md`
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`
- `WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`
- `WP-MDB01_TEST_COVERAGE_MATRIX.md`
- `WP-MDB01_SCOPE_AND_EXIT_AUDIT.md`

## 4. Audit status and exit conditions

WP-MDB01 remains **In Progress**. The evidence inventory is materially advanced but the formal exit audit is not complete. The next work is to finish endpoint-by-endpoint semantic permission and CRUD path review, verify all project/global/cross-project references and consumers, reconcile the remaining lifecycle/report/trigger flows, then produce a consolidated exit audit.

MDB02 must not begin until the user reviews and accepts the MDB01 baseline. No application source, test, schema or live spreadsheet changes were made; no tests or runtime checks were run.


## 5. Additional CRUD/ownership refinements

- `Role_Permissions` is a canonical global authorization table. Its source-defined seeding/policy updater functions are standalone editor helpers; no public API writer or automatic seed caller was found.
- `System_Settings` is read by Bootstrap for one allowlisted UI setting; no application writer was found. Start Fresh clears its data rows.
- Workbook-only `Roles` is read by `apiGetRoleAccessAdminData()`; `Import_Export_History` has no confirmed application reader/writer. Restore preserves both unchanged, while Start Fresh clears their data rows.
- `Users.Assigned_Project_IDs` is legacy; Project_Assignments is the normalized canonical access source, with legacy backfill during database initialization.


| MDB-F18 | Medium | Read/list paths have lazy initialization or state-transition side effects | Presentation scope options can create Client_Presentations; Escalations/Snapshots readers can initialize headers on existing empty tabs; digest ledger list can change stale PENDING to UNKNOWN; integrity/completeness audits append Script Properties history. | Confirmed source behavior; endpoint semantics must be explicit |


| MDB-F19 | Low / review | Allowlisted API compatibility surface exceeds direct UI use | Three allowlisted names have no direct main-UI property call: system-readiness (internal consumer), full-import alias (UI uses preview + restore), and project WBS depth setter (no HTML caller found). Unused endpoints remain part of the authenticated dispatcher surface and should have documented compatibility purpose or be retired in a later approved scope. | Confirmed source callsite inventory; purpose review open |


| MDB-F20 | Low / documentation integrity | DatabaseSchema.gs workbook-only / Start Fresh comments are stale or ambiguous | Source comment says Roles has no app reader, but apiGetRoleAccessAdminData reads it. Source comment says PMO_Digest_Dispatches is included in Start Fresh preservation, while current reset code clears its data rows and preserves only structure. | Confirmed source-comment mismatch / ambiguity |
