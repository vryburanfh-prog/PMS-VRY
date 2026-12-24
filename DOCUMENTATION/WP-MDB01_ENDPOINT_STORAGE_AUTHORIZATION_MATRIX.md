# WP-MDB01 — Endpoint, Storage and Authorization Dependency Matrix

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** Partial endpoint/storage map; audit remains In Progress.

## 1. Current database resolution model

The current persistence path is a single container-bound spreadsheet:

1. `DB_CONFIG.TABS` maps 25 symbolic keys to physical tab names.
2. `getMasterSpreadsheet_()` calls `SpreadsheetApp.getActiveSpreadsheet()` and throws if no active container-bound spreadsheet is available.
3. `getTableRecords_()`, `insertRecord_()`, `insertRecords_()`, `updateRecordById_()`, `deleteRecordById_()` and `findRecordRowById_()` resolve their sheet through that active spreadsheet.
4. Most project endpoints read whole shared tabs and then filter rows by Project_ID / Assigned_Project_ID and authenticated assignment context.
5. `ClientPresentation.gs` has a separate `readSheetObjectsSafe_()` and ancillary-sheet helper that independently call `SpreadsheetApp.getActiveSpreadsheet()`.

The code scan found no project database ID registry or project database resolver. The `SpreadsheetApp.openById()` occurrences in the reviewed server code are for restore source spreadsheets and backup-copy verification, not for selecting a project database. `Roles` is read by `apiGetRoleAccessAdminData()` as a workbook-only role list; `Role_Permissions` is a separate canonical authorization table seeded by a standalone helper, while `System_Settings` is read by Bootstrap but has no confirmed application writer. `SpreadsheetApp.create()` is used by the schema-template builder; it is not a project provisioning flow. There is no evidence that a project currently receives a separate spreadsheet when created.

**Consequence:** Project_ID filtering is currently logical row scoping inside one workbook. It is not independent spreadsheet routing or a spreadsheet-level isolation boundary.

## 2. API surface and browser dispatch

- `Security.gs:PMS_API_ALLOWLIST_` contains **81 API names** (including the Google credential login route). Password login and logout are additional dispatcher exceptions.
- `Code.gs` contains 89 declarations whose names begin with `api`; this includes lock-wrapped internal variants and is not the public endpoint count.
- `index.html` uses a shared `PMS_SERVER_RUN` proxy which forwards the requested method name, arguments and session token through `apiDispatch`. The page contains five literal `google.script.run` occurrences, including the common dispatcher transport and authentication/session calls.
- `apiDispatch` checks the allowlist (with explicit login/logout exceptions), sets the call token, requires an authenticated context, resolves the named function and invokes it.
- `installApiAuthenticationGuards_()` wraps allowlisted functions for direct invocation as well.
- Authentication alone is not operation authorization. Each endpoint still needs the correct `assertPermission_()`, `assertProjectAssignment_()`, administrator or privileged-role checks. A source-level scan resolved all 81 allowlisted names to server functions. Eighty have a direct or delegated operation-level authorization guard in their endpoint/locked helper; `apiLoginWithGoogleCredential` is the expected login exception. This confirms guard presence, not the full semantic correctness of every permission/module/scope decision; that deeper review remains open.
- `assertPermission_()` requires Project_ID for most project modules, with explicit project-optional exceptions for Portfolio, Users_Admin, Audit_Logs and Projects view/create. Non-admin project access is checked against assigned project IDs. Administrator bypass does not bypass the dedicated Client Presentation export grant.
- `apiGetPublishedClientDeckByToken()` is a public tokenized endpoint outside the private dashboard API namespace. It validates a 32-hex token, requires PUBLISHED status and sanitizes the returned deck. It reads from the active spreadsheet's Client_Presentations tab.

## 3. Endpoint-to-storage map (source-level)

| API family / endpoints | Main storage dependencies | Current scope behavior |
|---|---|---|
| Authentication and bootstrap: `apiLoginWithPassword`, `apiLoginWithGoogleCredential`, `apiGetSessionContext`, `apiGetBootstrapData`, `apiLogout` | Users, Auth_Credentials, Auth_Sessions, Project_Assignments, Role_Permissions, System_Settings, Projects, Audit_Logs | Global identity/auth; project assignments loaded from the same workbook |
| User administration: create/update/reset/delete/toggle/list APIs | Users, Auth_Credentials, Auth_Sessions, Project_Assignments, Audit_Logs | Global identity changes with assignment/session consequences |
| Project Register / Portfolio: `apiGetClientProjectOptions`, `apiGetProjectRegisterData`, `apiGetPortfolioData`, `apiCreateProject`, `apiUpdateProject`, `apiArchiveProject` | Projects, Project_Assignments, Module, Activity, Task, Milestones, Risks, Issues, Deliverables, Audit_Logs | Reads shared project tables; filters visible projects by authenticated assignment |
| WBS / Gantt / schedule: save, archive, delete, baseline, quick update and read APIs | Projects, Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates, Audit_Logs | Project_ID plus parent-ID checks; all tables still in active workbook |
| Progress / Weekly Reports: read, save, review, delete, void | Progress_Updates, Weekly_Reports, Projects, Module, Activity, Task, Audit_Logs | Project_ID and hierarchy references; review/application stages may update WBS and audit rows |
| Team Workload: read, directory, save/delete | Team_Workload, Projects, Module, Activity | Uses Assigned_Project_ID for workload ownership; WBS references are project checked |
| Project Controls Registry: read/save/delete | Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals; Module and Activity for selectors | Registry key selects a physical business tab; rows are filtered by Project_ID. This is not a database registry. |
| Procurement / Financial: read/save/delete and reconciliation export | Procurement_Logistics, Financial_Monitoring, Module, Audit_Logs | Project-scoped rows and schema adapters; source data still resides in active workbook |
| Dashboard / alerts / reports / cross-module work / digest builder | Projects, Module, Activity, Task, Milestones, Deliverables, Permits, Risks, Issues, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics, Financial_Monitoring, Progress_Updates | Composite source permissions are checked; project filtering follows source-specific Project_ID or Assigned_Project_ID fields |
| Escalations: `apiGetEscalationsData`, `apiUpsertEscalationItem` | Escalations, Escalation_Project_Links, Projects and source modules used to calculate candidates | Supports project and portfolio scope; portfolio parent rows are linked to multiple projects |
| PMO snapshots: `apiGetSnapshotsAndTemplatesData`, `apiCapturePmoSnapshot` | PMO_Snapshots plus Projects and multiple source tables used for metrics | Project or portfolio scope; request-key idempotency; optional tab created on use |
| Client presentations: scope options, generate, public token read | Client_Presentations, Projects, Module, Activity, Task, Permits, Milestones, Deliverables, Risks, Issues | Project-scoped generation; separate public PUBLISHED token reader |
| Digest dispatch and trigger: ledger read/reconcile, manual/scheduled dispatch, trigger configuration | PMO_Digest_Dispatches, Audit_Logs, Script Properties, Apps Script time-driven triggers, MailApp/GmailApp | Dispatch ledger is in active workbook; schedule configuration and trigger identity are script-wide; projectId is stored in one script property configuration |
| Schema / lifecycle / transfer: readiness, completeness audit, integrity verify, backup, template, repair, migration, restore/import, Start Fresh | All or most of the 30 schema tabs; Drive files; Script Properties journals/history; Apps Script locks | Operates on the active workbook. Restore opens a separate source spreadsheet by ID; no per-project routing. |

## 4. High-value call-chain findings

### 4.1 Portfolio aggregation
`apiGetPortfolioData()` loads Projects, Milestones, Risks, Issues, Deliverables, Module, Activity and Task from the shared workbook, then filters visible projects by the user's assignedProjectIds and aggregates the WBS projection. This is portfolio aggregation over one workbook, not a fan-out across multiple spreadsheets.

### 4.2 Project creation
`apiCreateProjectLocked_()` generates a Project_ID, prepares a creator Project_Assignments row, then writes:
1. Projects row;
2. creator Project_Assignments row;
3. Audit_Logs event.

The writes are sequential under the shared script lock. On error, the code re-reads Project and Assignment state and writes a partial-failure audit; it does not create a project spreadsheet or a database registry entry. This is staged persistence with uncertain/partial-state classification, not a cross-resource atomic transaction.

### 4.3 IDs and audit lineage
`generateNextId_()` scans the selected active-workbook table and returns the next numeric suffix. It has no central allocator or cross-spreadsheet namespace. `writeAuditLog_()` creates Audit_ID and writes Module_Name, Record_ID and serialized previous/updated values. The canonical Audit_Logs schema has no Project_ID column. Splitting data into independent workbooks therefore requires an explicit decision on local-ID uniqueness, composite references and project attribution in central audit history.

### 4.4 Import, restore and backup
- `apiPreviewDatabaseRestoreFromGoogleSheet()` opens the source spreadsheet by ID and performs a read-only preflight against the active destination.
- `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` requires database-transfer administrator authority, creates and verifies a full backup, journals the operation in Script Properties and sequentially replaces the 30 application tabs with read-back verification. It is not atomic; uncertain/partial states require reconciliation.
- `apiImportDatabaseFromGoogleSheet()` is an alias to the full restore endpoint, not a separate project-local row import.
- The UI performs preflight and a confirmation modal. The server restore signature accepts only sourceSpreadsheetId; it has no independent typed-confirmation parameter. The operation is still administrator-restricted and backup/journal/read-back protected.
- `apiCreateDatabaseBackupCopy()` copies the active workbook and verifies tab order, dimensions and headers. It does not create a per-project backup registry.
- Restore preflight excludes workbook-only `Roles` and `Import_Export_History` and preserves them unchanged. Start Fresh is different: it includes both present tabs in its reset plan and clears their data rows (while retaining the sheet structures). The `Roles` tab is read by the role-access admin API, so its row data is an application dependency despite being outside the canonical schema.
- `apiCreateDatabaseTemplateCopy()` is blocked by `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`. The schema template builder is not a project provisioner.

### 4.5 Start Fresh / schema repair controls — high-priority source findings
- `PMS_DATABASE_START_FRESH_ENABLED_ = true` in Code.gs and `apiStartFreshDatabase` is allowlisted. However, the Database Transfer UI says the destructive control remains disabled pending final Apps Script runtime/live-database acceptance. The source flag and UI safety statement conflict.
- Start Fresh builds its plan from all 30 schema tabs and also adds present workbook-only `Roles` and `Import_Export_History` tabs. It specially preserves Users and Auth_Credentials, revokes active Auth_Sessions while retaining session rows, retains only Authentication/LOGIN Audit_Logs rows, and rebuilds Role_Permissions. All other planned tabs go through `clearDatabaseDataRowsPreservingFormulas_()`.
- Therefore, if present, `System_Settings`, all five optional ancillary tabs including `PMO_Digest_Dispatches`, and the data rows in workbook-only `Roles` / `Import_Export_History` are cleared. Their tab structures/headers remain. This conflicts with the UI prompt/alert which says settings and workbook-only tabs are preserved, and the UI/test text which names only four optional tabs and 19 core reset tables.
- `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true` and `apiRepairDatabaseSchemaV8` is allowlisted, while the repair source comment says the production endpoint is hard-gated until final live-database acceptance. The false/true gate is not enforced as described.
- Both Start Fresh and schema repair require administrator authority and fixed confirmation strings, and both include backup/journal/read-back controls. Those safeguards do not reconcile the contradictory enabled flags and user-facing safety claims.
- No endpoint was invoked during this audit.

### 4.6 Schema / integrity / operation history
- `apiVerifyDatabaseIntegrity()` scans the 30 schema tabs for blank/duplicate primary keys and does not rewrite business records, but appends a lifecycle-history event in Script Properties. It is read-only for business data, not side-effect-free.
- `apiAuditDatabaseCompleteness()` reuses system readiness and also writes lifecycle history to Script Properties.
- `appendDatabaseLifecycleHistory_()` stores only the latest 15 events in Script Properties. Restore and Start Fresh also use separate Script Properties operation journals.
- `DatabaseSchemaReadOnlyAudit.gs` provides a manual editor-run read-only inventory of sheet names, dimensions and ordered headers. It still resolves the active bound spreadsheet.
- `DatabaseSchemaMigration.gs` exposes only a dependency-injected runner; its code explicitly says there is no production Apps Script adapter/API and returns `liveMutationAuthorized: false`.
- `apiCreateDatabaseTemplateCopy()` remains blocked by the false template-ready flag.

### 4.7 Background jobs
Digest schedule configuration is stored under `PHASE17_DIGEST_SCHEDULE_CONFIG` in Script Properties and contains one projectId, recipient list and trigger UID. A time-driven trigger validates its UID and calls the digest builder against the active spreadsheet, then writes the PMO_Digest_Dispatches ledger. The actual deployed trigger owner/identity and execution behavior have not been runtime verified. The current arrangement is script-wide, not a multi-database scheduler.

## 5. Current isolation/security boundary

- The dispatcher authenticates a user/session and endpoints apply operation-specific permission and project-assignment checks.
- Business rows are usually read from a whole table before Project_ID filtering. Team Workload uses Assigned_Project_ID. Some portfolio endpoints intentionally read multiple projects after checking source-module permissions.
- There is no independent spreadsheet-per-project resolver, registry lookup or cross-spreadsheet aggregation layer.
- The current model therefore depends on one shared workbook, a single script lock, shared Script Properties, and shared trigger configuration.
- The public Client Presentation token route is a separate disclosure boundary and must be included in any future per-project authorization/retirement design.

## 6. Authorization scan result

The 81 allowlisted API names were all resolved to source declarations across Code.gs and the supporting server modules. Eighty methods contain a direct or delegated guard using the permission, assignment, administrator, database-transfer-admin or privileged WBS role helpers. The remaining allowlisted method is `apiLoginWithGoogleCredential`, which is an authentication entry point and correctly does not require an existing authenticated session. The dispatcher itself requires an authenticated session for non-login/non-logout operations, and the installed wrappers guard allowlisted direct calls. The public tokenized deck endpoint is outside this private dashboard dispatch path and uses its own token/PUBLISHED/sanitization checks.

This is a static source scan. It does not prove deployed code, runtime identity, every permission matrix value or correct cross-database context. Full semantic review remains in scope.

## 7. Remaining audit work

This matrix is not the complete WP-MDB01 exit audit. Still required:
- Trace every allowlisted endpoint's exact authorization guard and every UI caller.
- Finish the table-by-table read/write and create/delete/restore ownership map.
- Trace all Project_ID-less records and cross-project reference/ID collisions.
- Confirm complete import/export, report, snapshot, trigger and lifecycle paths, including failure/recovery states.
- Reconcile all 35 test suites and their source-level contract mismatches.
- Produce the consolidated risks, open decisions and exit audit for owner review.

No source/test/schema/live spreadsheet changes were made. No tests, Apps Script runtime or browser checks were run.


## 7. Central configuration and workbook-only paths

- `apiGetBootstrapData()` reads System_Settings but only exposes the explicitly allowlisted `enable_financial_module` setting. No application writer for System_Settings was found in the scanned source.
- `seedDefaultPermissions_()` is a standalone Security.gs helper that adds missing Role_Permissions rows and fills blank permission columns without overwriting explicit values. `applyManagementViewAllPagesPolicy_()` is a one-time policy updater. no public API writer was found; the manual runPMSecurityMigration_() routine calls the seed helper in the scanned source.
- `apiGetRoleAccessAdminData()` reads the workbook-only `Roles` tab and user rows, returning those lists only when the caller is an Administrator. It reads Roles, not Role_Permissions.
- `Import_Export_History` has no confirmed application reader/writer path. Restore excludes Roles and Import_Export_History and preserves them unchanged; Start Fresh includes them in its reset plan and clears their data rows if present.


## 8. Read-path side effects and lazy initialization

Several endpoints that present as read/list operations are not completely side-effect-free:

- `apiGetPresentationScopeOptions()` calls `ensureClientPresentationsSheet_()`; if the optional Client_Presentations tab is absent, the read path creates it and writes its headers.
- `readPhase18RowsSafe_()` / `readPhase18LinksSafe_()` return an empty result if a tab is absent, but call their ensure helpers when a tab exists. An existing empty Escalations or Escalation_Project_Links tab receives its header row during a read. A legacy header mismatch throws a migration-required error.
- `readPhase19RowsSafe_()` behaves similarly for an existing PMO_Snapshots tab: if the sheet exists but is empty, the read path initializes its headers; if absent, it returns an empty list.
- `apiGetPmoDigestDispatchLedger()` does not create the ledger if absent, but when the ledger exists it calls `markStalePmoDigestPendingLocked_()`, which can transition stale PENDING records to UNKNOWN while returning the list.
- Integrity/completeness audit endpoints also append Script Properties lifecycle events even when they do not modify business records.

These behaviors may be intentional self-healing/reconciliation controls, but they must be represented in the multi-database context and operational side-effect contract. A GET/list label alone must not be treated as proof of read-only behavior.


## 9. UI-to-API callsite parity

The browser callsite scan now covers both HTML clients:

- `index.html` uses the `PMS_SERVER_RUN` proxy, which forwards property method calls through `apiDispatch` with the current session token. The scan found **77 distinct allowlisted API property methods** called by the main UI, plus the Google credential login route passed as a dispatcher string. No main-UI API property call was found missing from the allowlist.
- `Presentation.html` uses two `google.script.run` occurrences and calls `apiGetPublishedClientDeckByToken()` directly. This is the intended public tokenized Client Presentation route outside the private dashboard allowlist.
- Three allowlisted names are not direct main-UI property calls: `apiGetSystemReadinessStatus` (used internally by the completeness audit path), `apiImportDatabaseFromGoogleSheet` (compatibility alias; the UI uses preview + restore), and `apiSaveProjectWbsDepth` (no UI caller found in the scanned HTML). The first has an internal consumer; the latter two have no direct UI caller found.
- `apiLoginWithGoogleCredential` is called by index.html through the `apiDispatch('apiLoginWithGoogleCredential', ...)` string path, so it is not a missing UI call.

This is source-level callsite parity only. It does not prove every endpoint is reachable/used in the deployed web app, and unused allowlisted endpoints remain callable through the dispatcher if authenticated and authorized.
