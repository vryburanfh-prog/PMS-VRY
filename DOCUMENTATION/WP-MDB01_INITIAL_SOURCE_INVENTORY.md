# WP-MDB01 — Initial Source Inventory & Findings

**Audit state:** In Progress — preliminary evidence only; not an exit audit  
**Repository:** vryburanfh-prog/PMS-VRY  
**Branch:** pms-multidb/project-isolated-databases  
**Audit baseline HEAD:** 14350b37f243f0357b312aecd200ca2ce8934228  
**Source baseline:** owner-directed sync commit d6ca91ceec4d8d233280eeb6ecc57335628c3cf9  
**Tree:** 163 repository files; 20 source files under SOURCE_CODE; 35 test files under tests. Recursive tree was not truncated.  
**Mode:** Read-only source/test inspection. No source, test, schema or spreadsheet was changed.

## 1. Initial findings summary

1. **Single-container-bound database assumption is explicit.** SOURCE_CODE/Database.gs lines 32–45 define getMasterSpreadsheet_() using SpreadsheetApp.getActiveSpreadsheet(), with a comment that the application must run from the container-bound Google Sheet. Generic table readers/writers resolve sheets through this spreadsheet.
2. **Spreadsheet resolution is not centralized across every source path.** SOURCE_CODE/ClientPresentation.gs lines 14, 27 and 560 independently call SpreadsheetApp.getActiveSpreadsheet(). A future database context abstraction must account for these direct calls, not only generic CRUD.
3. **Spreadsheet ID opening currently appears in backup/restore transfer paths, not as a project-routing abstraction.** SOURCE_CODE/Code.gs line 8867 opens a backup copy for verification; line 9907 opens a supplied source workbook for restore preview; line 9943 opens a supplied source workbook for restore. Restore paths compare the source with getMasterSpreadsheet_(). No openById project registry resolver was identified in the 17 audited source modules.
4. **The core schema defines 25 DB_CONFIG tabs, while the canonical schema declares 30 application-owned tabs.** SOURCE_CODE/Database.gs lines 1–27 contains the 25-tab map. SOURCE_CODE/DatabaseSchema.gs lines 4–31 documents 25 plus five ancillary tabs: Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations and PMO_Digest_Dispatches. Their creation/read paths are distributed across modules.
5. **Project scoping currently relies on Project_ID filtering within shared tables.** SOURCE_CODE/Code.gs lines 533–548 loads project WBS/activity and other records then filters by Project_ID; portfolio functions around lines 742–793 load multiple projects' records together and aggregate/index by Project_ID. This is logical row scoping inside one spreadsheet, not independent spreadsheet routing.
6. **Authentication and authorization are stored/read through the same master spreadsheet.** SOURCE_CODE/Security.gs lines 211–282, 355–388 and 405–528 accesses Role_Permissions, Users, Project_Assignments, Auth_Credentials and Auth_Sessions via getMasterSpreadsheet_() / generic table helpers. This supports a central-control-plane candidate but requires complete authorization call-chain audit before allocation.
7. **Backup, reset, schema migration/repair and restore are spreadsheet-wide lifecycle operations.** Examples: SOURCE_CODE/Database.gs lines 1059–1280; SOURCE_CODE/DatabaseSchemaRepair.gs lines 137–309; SOURCE_CODE/Code.gs line 8300 (schema migration backup), line 8693 (Start Fresh backup), line 8903 (database backup copy), and line 9973 (restore backup). Current targets are the active/master spreadsheet.
8. **Background jobs and ancillary ledgers are coupled to the current spreadsheet.** SOURCE_CODE/DigestDispatchLedger.gs lines 6 and 18–20 resolves the master spreadsheet for the dispatch ledger; SOURCE_CODE/PmoDigestTriggers.gs lines 154 and 263–332 manages project triggers and scheduled execution; digest dispatch also uses MailApp/GmailApp. Escalations, snapshots and Client Presentations use direct sheet creation/read paths.
9. **A test/source version assertion discrepancy requires investigation.** SOURCE_CODE/DatabaseSchema.gs line 24 sets schema version 8, while tests/database_schema.test.js asserts version 7. The test also expects 30 schema tabs. This is a source/test consistency finding only; no test was executed and no failure is claimed.
10. **Existing tests provide static/mock coverage but do not establish live multi-spreadsheet isolation.** Representative tests cover schema shape/header validation, ancillary tab contracts, dispatch allowlist parity, CSV scope, Start Fresh recovery, assignment status precedence, snapshot scope/idempotency and digest ledger idempotency. Reviewed tests use Node VM/mock helpers and source assertions. No evidence yet establishes that each endpoint routes to the correct independent spreadsheet at runtime.

## 2. Direct spreadsheet/service access inventory — first pass

The first-pass scan covered 17 of 17 server-side .gs source modules.

Direct spreadsheet API occurrences:
- ClientPresentation.gs lines 14, 27 and 560 — three direct active-spreadsheet resolutions.
- Database.gs line 37 — central getMasterSpreadsheet_() active-spreadsheet resolver.
- Code.gs line 8867 — SpreadsheetApp.openById for backup-copy verification.
- Code.gs lines 9907 and 9943 — SpreadsheetApp.openById for restore preview and restore.
- DatabaseSchema.gs line 253 — SpreadsheetApp.create for an internal PMO database template.
- Database.gs line 1280 and DigestDispatchLedger.gs lines 15 and 45 — flush calls, not database resolvers.

No SpreadsheetApp.openById project-database registry lookup was identified in this first-pass scan. This inventory is preliminary and must be reconciled against indirect wrappers and test/build tooling before MDB01 closure.

Other service families found include Drive backup/copy operations in Code.gs, Database.gs and DatabaseSchemaRepair.gs; ScriptApp trigger inspection/creation/deletion in Code.gs and PmoDigestTriggers.gs; UrlFetchApp in Security.gs and ClientPresentation.gs; and MailApp/GmailApp in DigestDispatchLedger.gs. Each must be mapped to data context and actor/execution identity.

## 3. Initial table ownership candidates — not approved allocation

| Candidate class | Initial evidence | Confidence |
|---|---|---|
| Central/control-plane candidates | Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, system settings and canonical Projects registry are read together by authentication/bootstrap/user administration. | Medium; exact ownership/portfolio metadata contract remains to be audited. |
| Project-owned candidates | Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics and Financial_Monitoring. Many consumers filter by Project_ID. | Medium; confirm shared-reference and cross-project consumers before allocation. |
| Shared/derived/history/uncertain | Audit_Logs, Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations, PMO_Digest_Dispatches, System_Settings and backup/import/restore artifacts. | Low to medium; ownership depends on visibility, audit lineage, retention, dispatch scope and lifecycle. |

This is an audit hypothesis only. No table movement or final central/project allocation is approved.

## 4. Test coverage sample reviewed

| Test | What source indicates it checks | Limitation |
|---|---|---|
| database_schema.test.js | Schema parse, 30-tab contract, selected headers. | Version assertion appears stale against source v8; mock/static, not live sheet. |
| ancillary_table_integrity.test.js | Exact ordered headers and selected escalation/snapshot ownership/rollback checks. | Mock sheet/source extraction. |
| api_dispatch_contract.test.js | UI API/dispatcher allowlist parity. | Does not prove DB-context routing. |
| scoped_csv_contract.test.js | Project-scoped CSV dataset selection and audit ordering. | Mock/source contract, not independent spreadsheet boundary. |
| start_fresh_scope_recovery.test.js | Reset table scope, backup/journal ordering and partial failure markers. | Static source assertions; no live destructive run. |
| project_assignment_canonical_precedence.test.js | Assignment status precedence and auth/user list call sites. | Does not prove cross-database isolation. |
| pmo_snapshot_scope.test.js | Snapshot visibility by assigned project. | In-memory helper test. |
| pmo_snapshot_idempotency.test.js | Idempotent snapshot request handling. | Mock/source-level; not real multi-DB. |
| pmo_digest_dispatch_ledger.test.js / pmo_digest_dispatch_integrity.test.js | Ledger idempotency, uncertain delivery, reconciliation and lock behavior. | Mock spreadsheet/mail services. |
| aggregate_source_availability.test.js | Required versus lazy ancillary source availability and errors. | Mocked spreadsheet access. |

This is a representative sample, not the completed 35-test coverage matrix. No test command or GitHub Actions workflow was run in this checkpoint.

## 5. Priority questions still open

- Complete all 25 DB_CONFIG table header/schema ownership and all 30 canonical schema definitions, including exact lazy creation and compatibility paths.
- Trace all Code.gs endpoint call chains and all UI call sites to storage, including import/export, backup, restore, reset, snapshots, presentation, digest and reporting.
- Determine all Project_ID-less/global records, portfolio-level records and cross-project references.
- Verify whether audit logs and lifecycle operation history are global, project-local or require dual-level lineage.
- Trace project creation and its current non-atomic multi-table writes.
- Identify trigger execution identity and whether scheduled jobs can resolve a selected project context safely.
- Review complete test inventory and run eligibility; no tests run yet.
- Confirm platform quotas/limits from authoritative sources when needed for design; actual runtime characteristics remain unverified.

## 6. Audit checkpoint decision

**WP-MDB01 remains In Progress.** This is not an exit audit and does not authorize MDB02. No application source, tests, schemas or live spreadsheet data were modified. No Apps Script runtime, live Google Sheets or browser validation was performed.

**Next audit action:** complete tab-by-tab schema and endpoint-to-storage trace, including import/export/backup/restore/reset, project creation, reports, triggers and all 35 tests; then assemble the full dependency and authorization maps.


## 7. Second audit checkpoint — canonical schema and lifecycle controls — 2026-12-24

**Verified branch HEAD at checkpoint:** `fb128f51a4d74411855f5783ffc9ba46780f1571`. The branch ref was checked directly; no branch switch or source change occurred.

### 7.1 Canonical schema inventory

The source manifest `SOURCE_CODE/DatabaseSchema.gs` declares schema version **8**, with **30 tabs and 469 ordered headers**. `SOURCE_CODE/Database.gs` configures **25 core tabs**; the five additional application-owned ancillary tabs are optional/lazy-created in an existing workbook. The following are source-manifest counts, not a claim about the live workbook:

| Tab | Headers | Classification candidate |
|---|---:|---|
| `Users` | 10 | Core manifest |
| `Escalations` | 12 | Optional ancillary |
| `Escalation_Project_Links` | 6 | Optional ancillary |
| `Auth_Credentials` | 10 | Core manifest |
| `Auth_Sessions` | 9 | Core manifest |
| `Client_Presentations` | 13 | Optional ancillary |
| `Role_Permissions` | 10 | Core manifest |
| `Project_Assignments` | 12 | Core manifest |
| `Audit_Logs` | 10 | Core manifest |
| `System_Settings` | 6 | Core manifest |
| `Projects` | 28 | Core manifest |
| `Module` | 27 | Core manifest |
| `Activity` | 35 | Core manifest |
| `Task` | 32 | Core manifest |
| `Schedule_Dependencies` | 12 | Core manifest |
| `Project_Baselines` | 8 | Core manifest |
| `Progress_Updates` | 14 | Core manifest |
| `Milestones` | 12 | Core manifest |
| `Deliverables` | 14 | Core manifest |
| `Permits` | 17 | Core manifest |
| `Risks` | 16 | Core manifest |
| `Issues` | 15 | Core manifest |
| `Repository_Links` | 10 | Core manifest |
| `Weekly_Reports` | 32 | Core manifest |
| `Team_Workload` | 15 | Core manifest |
| `Approvals` | 15 | Core manifest |
| `Procurement_Logistics` | 20 | Core manifest |
| `Financial_Monitoring` | 16 | Core manifest |
| `PMO_Snapshots` | 14 | Optional ancillary |
| `PMO_Digest_Dispatches` | 19 | Optional ancillary |

Optional/lazy-created tabs: `Escalations`, `Escalation_Project_Links`, `PMO_Snapshots`, `Client_Presentations`, `PMO_Digest_Dispatches`. Source comments identify `Roles` and `Import_Export_History` as workbook-only tabs with no confirmed application reader/writer/creation path; they are excluded from the 30-tab application manifest. This remains source evidence only and does not prove whether either tab exists in the live workbook.

### 7.2 Schema creation, validation and migration paths

- `DatabaseSchema.gs:getPMSDatabaseSchema_()` returns a defensive copy of the 30-tab ordered-header manifest; `validatePMSDatabaseSchema_()` is read-only and distinguishes missing optional tabs from missing required tabs.
- `DatabaseSchema.gs:buildPMSDatabaseSchemaMigrationPreflight_()` defines a narrow header-only preflight for five tabs: Projects, Activity, Task, Progress_Updates and Weekly_Reports. It is deterministic and does not perform I/O.
- `DatabaseSchema.gs:createPMSDatabaseTemplateFromSchema_()` creates a new blank spreadsheet from the 30-tab manifest. The template API is separately documented as gated while field/API contracts remain inconsistent; no template was created.
- `DatabaseSchemaRepair.gs:buildPMSDatabaseSchemaRepairPlan_()` can plan missing required tabs, initialization of empty non-security tabs and safe canonical header insertions. Its execution path uses backup verification, a Script Properties journal, per-operation read-back and postcondition validation. It is not part of this read-only audit and was not invoked.
- `DatabaseSchemaMigration.gs:executePMSDatabaseSchemaMigrationWithAdapter_()` is dependency-injected and documents that no production Apps Script adapter/API is provided; its live-mutation authorization remains false.

### 7.3 Confirmed source/test/version-control inconsistencies — open findings

1. **Schema version assertion mismatch confirmed at source level:** `DatabaseSchema.gs` sets `PMS_DATABASE_SCHEMA_VERSION_ = 8`, while `tests/database_schema.test.js` asserts `schema.version === 7`. The same test expects 30 tabs and 462 headers, while the 30 arrays in the current source manifest sum to 469 headers. This establishes two source/test contract mismatches (version and total header count), not a failing test result; no test was run.
2. **Header-count assertion mismatch confirmed:** the test asserts a total of 462 headers, but counting all 30 ordered header arrays in the v8 source manifest yields 469. The seven-header difference must be reconciled against the intended schema contract; do not alter source or tests during MDB01. No test was run and no live workbook was inspected.
3. **Legacy versioned migration endpoint remains present:** `Code.gs:apiMigrateDatabaseSchemaV7()` is still defined and included in `Security.gs:PMS_API_ALLOWLIST_`, although the canonical manifest is v8. It requires the literal confirmation `MIGRATE SCHEMA V7` and targets legacy ancillary structures. Its current callers, compatibility need and interaction with v8 repair must be traced before any design or removal decision.
4. **Schema-repair gate requires security review:** `DatabaseSchemaRepair.gs` comments state the production endpoint is hard-gated until final live-database acceptance, but the source currently sets `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true`; `apiRepairDatabaseSchemaV8` is also present in the API allowlist. The endpoint additionally requires transfer-admin authorization and exact confirmation text, and performs backup/journal/read-back safeguards. The comment/flag/dispatcher combination is internally inconsistent with the stated hard gate. This is a source-level control finding only; no endpoint was called and no data was changed. Determine intended gate status and verify actual deployed code during the separately authorized final validation.

### 7.4 Endpoint inventory checkpoint

A source scan identified **89 `api*` functions in Code.gs**, **37 functions in Security.gs**, and **229 function declarations in Code.gs**. The dispatcher allowlist is maintained separately in Security.gs and includes the v8 schema repair and legacy v7 migration endpoints. The main UI has a small number of direct `google.script.run` call sites, so a complete route map must follow the shared dispatcher/wrapper rather than assume one call site per API. The full API-to-UI-to-persistence matrix remains incomplete.

### 7.5 Audit boundary

No source, test, schema or live spreadsheet was changed. No test suite was run. No Apps Script runtime, live Google Sheets or browser validation was performed. No schema repair, migration, template creation, backup/restore or reset endpoint was invoked. MDB01 remains **In Progress**; MDB02 is not authorized.

**Next audit action:** complete the endpoint/dispatcher/UI call graph and table-by-table read/write ownership, then continue project creation, import/export, lifecycle, reporting, trigger/background, authorization and all-test coverage mapping.


## 8. Third audit checkpoint — endpoint, ownership, lifecycle and test coverage — 2026-12-24

**Reviewed source baseline:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`. Documentation-only commits followed this baseline; application source remained unchanged.

### 8.1 New evidence matrices

The detailed evidence is now split into three durable audit artifacts:
- `DOCUMENTATION/WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md` — all 30 schema tabs, 469 ordered headers, primary-key columns, project scope fields, relationship fields and ownership candidates.
- `DOCUMENTATION/WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md` — active-spreadsheet resolver, UI dispatcher, endpoint families, storage dependencies, authorization boundaries, lifecycle, import/restore, Start Fresh, repair and trigger flows.
- `DOCUMENTATION/WP-MDB01_TEST_COVERAGE_MATRIX.md` — all 35 test files, observed coverage and multi-database gaps.

### 8.2 Current-state architecture confirmed

The persistence helpers resolve the container-bound active spreadsheet. `getTableRecords_()` and write helpers operate against that same workbook. Client Presentation has a separate direct active-spreadsheet reader. The 81-name private API allowlist and shared `apiDispatch` transport expose authenticated operations, but operation-level permissions remain endpoint-specific. Portfolio endpoints read shared tables and filter by Project_ID/assigned project scope. No project database registry, project spreadsheet resolver or cross-spreadsheet portfolio aggregator was found in the reviewed source.

Project creation writes a Projects row, creator Project_Assignments row and Audit_Logs event sequentially under a script lock. It does not create a separate spreadsheet. Partial failure is classified/audited but the flow is not a cross-resource atomic transaction. `generateNextId_()` scans the current workbook table only. Audit_Logs has no Project_ID column, creating a future audit-lineage concern if project-local IDs can repeat across separate databases.

### 8.3 High-priority lifecycle control findings

1. **Start Fresh enablement contradicts its UI safety statement.** Code.gs sets `PMS_DATABASE_START_FRESH_ENABLED_ = true` and the endpoint is allowlisted, while the UI says the destructive control remains disabled pending final live acceptance.
2. **Start Fresh scope differs from the UI and test contract.** Current source plans all 30 schema tabs plus present workbook-only Roles and Import_Export_History tabs. It specially preserves Users and credentials, retains session rows while revoking active sessions, retains only Authentication/LOGIN audit rows, and rebuilds Role_Permissions. The generic clear path clears other planned tabs, including System_Settings, all five optional ancillary tabs when present (including PMO_Digest_Dispatches), and data rows in workbook-only Roles / Import_Export_History. Tab structures/headers remain. UI copy instead claims settings and workbook-only tabs are preserved and names only four optional tabs / 19 core reset tables. The Start Fresh test also asserts an older 19-plus-four scope and implementation tokens absent from the current function body.
3. **Schema repair enablement contradicts its hard-gate comment.** `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true` and `apiRepairDatabaseSchemaV8` is allowlisted, while the source comment says the production endpoint is hard-gated pending final live acceptance.
4. **Restore confirmation is client-side only.** The UI performs preflight and a confirmation modal, but `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` has no independent server confirmation parameter. It remains administrator-only and includes backup/journal/read-back safeguards; direct API dispatch does not prove that the UI confirmation was shown.
5. **Integrity/completeness checks have an operation-history side effect.** The primary-key scan does not rewrite business records, but appends lifecycle history in Script Properties. Completeness audit also appends lifecycle history. Lifecycle history is capped at the latest 15 events.

No destructive endpoint was invoked. These findings are not authorization to repair, reset, restore or migrate anything.

### 8.4 Test coverage status and contract discrepancies

All 35 test files have now been source-reviewed and recorded in `WP-MDB01_TEST_COVERAGE_MATRIX.md`. Tests were not executed. Existing suites cover extensive isolated business logic, UI/API contracts, permission checks, data integrity and uncertain mutation recovery, but none establishes independent multi-spreadsheet routing, project DB provisioning, cross-database isolation, aggregation or lifecycle.

Confirmed source/test/UI contract differences include schema v8 vs test v7; source 469 headers vs test/UI 462; Start Fresh's current 30-tab/five-optional plan vs the old 19-core/four-optional test/UI contract; and stale Start Fresh source tokens asserted by the test. These are source/test discrepancies, not reported test failures.

### 8.5 Audit boundary and next action

No application source, test, schema or live spreadsheet was changed. No test, Apps Script runtime or browser validation was performed. No backup, restore, reset, repair, migration or template operation was invoked. WP-MDB01 remains **In Progress**; MDB02 remains blocked pending complete endpoint-level authorization and CRUD tracing, consolidated risk/decision review, exit audit and owner acceptance.


## 9. Endpoint authorization coverage checkpoint — 2026-12-24

The 81-name API allowlist was reconciled against server function declarations across Code.gs and supporting modules. All 81 names resolve. Static inspection found direct or delegated operation-level authorization guards in 80 methods; the remaining method, `apiLoginWithGoogleCredential`, is the expected login entry point. The shared dispatcher authenticates non-login/non-logout calls, and allowlisted methods receive authentication wrappers for direct invocation. The public published-deck token endpoint is outside the private dispatcher and uses a token/PUBLISHED/sanitization check.

This establishes source-level guard presence, not full semantic correctness of each permission, project scope, or deployed runtime behavior. Continue review of the exact permission module/action, target Project_ID, record ownership and storage context for each endpoint.


## 10. Workbook-only and central-configuration dependency correction — 2026-12-24

A deeper reference scan refined the workbook-only table inventory:
- `Roles` is outside the 30-tab canonical schema but is read by `apiGetRoleAccessAdminData()` through `resolvePhase12TabName_('roles')`. No writer/creator was found in the scanned source. `Role_Permissions` is a separate canonical authorization table.
- `Import_Export_History` is outside the schema and has no confirmed reader/writer/creation path in the scanned source.
- Restore preflight excludes both workbook-only tabs and preserves them unchanged.
- Start Fresh instead adds both present tabs to its reset plan and clears their data rows while retaining tab structure/header rows. This confirms the UI's broad claim that workbook-only tabs are preserved is misleading if interpreted as preserving their contents.
- `Role_Permissions` is seeded by standalone `seedDefaultPermissions_()` and updated by a one-time policy updater; no public API writer or automatic seed caller was found.
- `System_Settings` is read by Bootstrap only for the explicitly approved `enable_financial_module` setting; no application writer was found. Start Fresh does not specially preserve it and clears its data rows.


## 11. Central configuration and CRUD checkpoint — 2026-12-24

The table-level CRUD summary is added to `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`. It distinguishes canonical Role_Permissions from workbook-only Roles; confirms System_Settings is read by Bootstrap but has no application writer; records Users.Assigned_Project_IDs as a legacy mirror/backfill source while Project_Assignments is the normalized authorization source; and maps major project, WBS, progress, controls, workload, procurement/finance and ancillary lifecycle readers/writers. Workbook-only Roles is read by the admin role-access endpoint, while Import_Export_History has no confirmed application reader/writer.


## 12. Read-path side-effect checkpoint — 2026-12-24

The endpoint trace found that some list/read operations can write:
- Client Presentation scope options creates the optional Client_Presentations tab and headers if absent.
- Escalations and PMO Snapshots readers initialize headers on an existing empty optional tab; if the tab is absent, they return an empty result.
- PMO digest ledger listing can transition stale PENDING rows to UNKNOWN while reading.
- Integrity/completeness audit APIs append lifecycle events to Script Properties.

These are source-level behaviors, not live observations. Record read/list endpoints as potentially mutating where they perform lazy initialization or reconciliation.


## 13. HTML-to-API callsite checkpoint — 2026-12-24

Both HTML clients were traced. `index.html` uses the `PMS_SERVER_RUN` proxy through `apiDispatch`; 77 distinct allowlisted API property methods are called, plus Google credential login via a dispatcher string. No main-UI API property call was found outside the allowlist. `Presentation.html` calls `apiGetPublishedClientDeckByToken()` directly through `google.script.run`, the intended public token route. Three allowlisted APIs have no direct main-UI property caller: `apiGetSystemReadinessStatus` (internal completeness-audit consumer), `apiImportDatabaseFromGoogleSheet` (compatibility alias; UI uses preview + restore) and `apiSaveProjectWbsDepth` (no HTML caller found).


## 14. Schema-comment reconciliation — 2026-12-24

The `DatabaseSchema.gs` header comment is stale/ambiguous in two places: it says Roles has no confirmed application reader, but `apiGetRoleAccessAdminData()` reads Roles; it says PMO_Digest_Dispatches is included in Start Fresh preservation, while current Start Fresh clears its data rows and preserves the tab/header structure. The intended retention meaning needs an owner decision. `seedDefaultPermissions_()` is called by the manual `runPMSecurityMigration_()` routine; it is not an in-app public API writer.
