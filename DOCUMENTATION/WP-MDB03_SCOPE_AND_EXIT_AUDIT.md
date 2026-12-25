# WP-MDB03 — Database Context / Access Layer Design

**Status:** Closed / Accepted — Design Complete  
**Start date:** 2026-12-24  
**Repository / branch:** vryburanfh-prog/PMS-VRY / pms-multidb/project-isolated-databases  
**Predecessors:** WP-MDB01 Closed / Accepted; WP-MDB02 Closed / Accepted on 2026-12-24  
**Design baseline:** Accepted WP-MDB02 architecture; central target 16 tabs / 236 headers, project target 22 tabs / 386 headers.

## 1. Objective

Define the trusted server-side database context and access boundary that will allow one PMS-VRY Web App to operate against the permanent central control-plane database and the correct isolated project database without relying on the active spreadsheet, browser-supplied database identifiers or ambient workbook state.

This WP is design and evidence only. It does not implement the resolver or change source, tests, Sheets, Drive permissions or deployment.

## 2. Scope

1. Inventory every current spreadsheet/database access path, resolver, generic helper, direct sheet access, API endpoint, public endpoint, trigger, scheduled job and caller/callee.
2. Define immutable, server-created CENTRAL and PROJECT context contracts.
3. Define trusted central registry resolution and validation of Project_ID, Project_Database_ID, Spreadsheet_ID, lifecycle state, schema contract/manifest and verification freshness.
4. Define authorization-before-project-resolution and explicit central/global versus project-level permission checks.
5. Define context propagation through API, service, repository, generic CRUD, audit, outbox, reporting, presentation and background-job layers.
6. Define explicit, bounded cross-database operations; prohibit implicit fallback and client-controlled target selection.
7. Define fail-closed handling for missing, duplicate, stale, mismatched, suspended, failed, unverified or incompatible registry bindings.
8. Cover public presentation token lookup, digest scheduling, portfolio aggregation, backup/restore/migration entrypoints and operation journal correlation.
9. Produce a complete call-site migration map, compatibility strategy, security threat cases, regression specification and staged implementation plan.

## 3. Out of scope

- Source-code or test edits and implementation.
- Provisioning/initialization implementation (WP-MDB04).
- Existing data migration execution (WP-MDB05).
- Portfolio aggregation implementation (WP-MDB06 design and later implementation gate).
- Live spreadsheet creation or mutation, live Drive ACL changes, backup/restore/repair/Start Fresh, migration/cutover, deployment or merge.
- Paid services or tooling.
- Performance or quota compliance claims without measured evidence.

## 4. Mandatory invariants

- One permanent central control-plane database; one independent database per activated project; one Web App/codebase.
- Spreadsheet_ID is never accepted from the client as an authority-bearing target selector.
- The central database identifier is explicit trusted server configuration, not discovered through getActiveSpreadsheet().
- Project database binding comes only from the central Project_Database_Registry after authorization and validation.
- A project context binds Project_ID, Project_Database_ID, Spreadsheet_ID, schema family/contract/manifest and verification state.
- Registry lifecycle is authoritative for database lifecycle; Project_Status remains business status.
- Project_Assignments is application authorization, not Drive sharing.
- Registry ACTIVE is insufficient by itself: verification must be current and match a successful operation journal outcome.
- Any unresolved or inconsistent binding fails closed; never fall back to central, active or another project workbook.
- Context is created server-side, immutable for the operation and passed explicitly to all storage helpers.
- Central-only operations cannot accidentally run against a project database; project operations cannot accidentally run against central.
- Cross-database operations are explicit, bounded, permission-checked and correlated by Operation_ID.
- Preserve legacy record IDs and audit lineage; cross-database project record identity is Project_ID + Entity_Type + Record_ID.
- Public presentation lookup validates a hash-only central publication record before trusted project-local payload access; raw tokens are never logged.
- Background jobs resolve each target project independently from central configuration/registry and use bounded batches; no singleton active-workbook assumption.

## 5. Required deliverables

- Current source access-path inventory with exact paths, symbols, callers and data destinations.
- Typed context and resolver contract (inputs, outputs, invariants, trust provenance).
- Central/project operation authorization matrix.
- Context propagation and API/helper migration map.
- Sequence diagrams for normal project API, central API, public presentation, digest/background job and bounded portfolio read.
- Failure-state and reconciliation matrix.
- Threat model and security regression matrix.
- Compatibility/deprecation and staged migration plan.
- Mock/unit test specification and separate Apps Script/Sheets runtime verification plan.
- Updated programme status, roadmap, handoff and continuation prompt.
- Formal exit audit with exact branch/HEAD, evidence, tests and limitations.

## 6. Acceptance criteria

- All current spreadsheet access paths and relevant callers are inventoried or explicitly marked unresolved with an owner/action.
- Every API/background/public path has an intended context type and authorization boundary.
- No client-supplied Spreadsheet_ID or active-spreadsheet fallback exists in the target design.
- Resolver validation binds the requested Project_ID to one verified registry entry and current schema identity.
- Authorization occurs before project database access; missing or unauthorized assignments disclose no project data.
- Typed context is propagated explicitly; no hidden global mutable database selector is required.
- Central-only, project-only and cross-database operations are distinguished.
- Failure states fail closed and uncertain operations are reconciled rather than blindly retried.
- Public presentation and scheduled jobs are included.
- Compatibility impact and later source/test implementation steps are traceable.
- No source/test/live changes or runtime claims are misrepresented.

## 7. Evidence and verification plan

MDB03 is a static design review. Source inspection and existing-test review may be performed; no tests are required to be run unless a safe, zero-cost, non-mutating check is necessary and separately recorded. Design contracts must specify future unit/mock regression tests and non-production Apps Script/Sheets runtime checks. Runtime, browser, Drive ACL, quota/performance and live-data evidence remain unverified until their authorized gates.

## 8. Risks and dependencies

- Existing helpers may implicitly resolve active workbook and be widely called; migration must avoid partial conversion that creates mixed-context writes.
- Script Properties and triggers are script-wide; project-specific work must carry an explicit trusted target context.
- Public token lookup and legacy presentation links have separate compatibility concerns.
- Restore/backup/migration paths have different source/destination semantics and must not be forced through a generic project CRUD context.
- A central registry lookup is itself a critical control-plane dependency; central DB configuration and integrity must fail closed.
- SpreadsheetApp objects and sheet handles must not leak to client payloads or be reused across unrelated requests.
- MDB04 provisioning, MDB06 aggregation and MDB07 implementation depend on the accepted contracts from this WP.

## 9. Work log

### 2026-12-24 — WP opened

- Owner accepted WP-MDB02 target architecture and ownership package.
- Formal acceptance and closure recorded in WP-MDB02 exit audit, development status, roadmap, handoff and continuation prompt.
- MDB03 opened as design-only work.
- No source/test/live spreadsheet/Drive/deployment changes performed.
- No tests run.

## 10. Exit decision

Pending. Do not close this WP until all acceptance criteria are audited and the owner accepts the exit conclusion. No access-layer implementation is authorized by merely opening this design WP.


## 11. Initial source access-path inventory — 2026-12-24

This is an initial evidence checkpoint, not a completed exhaustive call-site audit. Source files were fetched from the dedicated branch. No source or test files were modified.

| Source path | Confirmed symbol/path | Current behavior and MDB03 implication |
|---|---|---|
| SOURCE_CODE/Database.gs | getMasterSpreadsheet_() lines 36–46 | Calls SpreadsheetApp.getActiveSpreadsheet(); documented as resolving the container-bound workbook. This is the primary implicit database selector and must be replaced by explicit trusted context. |
| SOURCE_CODE/Database.gs | getTableRecords_(), insertRecord_(), insertRecords_(), updateRecordById_(), deleteRecordsByIds_(), deleteRecordById_(), findRecordRowById_(), batchUpdateRecordsById_(), generateNextId_() | Generic read/write/ID helpers obtain the active workbook through getMasterSpreadsheet_(). Every call site must receive an explicit typed context; no silent default is acceptable. |
| SOURCE_CODE/Database.gs | getCachedTableRecords_(), invalidateTableCache_() | Script cache keys currently use only table name (e.g. table:Role_Permissions / table:System_Settings). Once multiple workbooks exist, cache keys and invalidation must include database identity and schema/contract version to prevent cross-database cache collisions. |
| SOURCE_CODE/Security.gs | getCurrentUserContextUncached_(), buildAuthenticatedUserContext_() | Authentication reads Users, Auth_Sessions, Role_Permissions and Project_Assignments through generic helpers. These are central identity/policy data and must resolve from the trusted central context before any project context is considered. |
| SOURCE_CODE/Security.gs | assertProjectAssignment_(), assertPageAccess_(), assertPermission_() | Existing server-side role and assignment checks provide a policy foundation, but they return user context rather than a database context. Project assignment authorization must precede registry resolution and project workbook access. |
| SOURCE_CODE/Security.gs | apiDispatch(), installApiAuthenticationGuards_() | Dispatcher allowlists API names, sets AUTH_CALL_TOKEN_, authenticates, invokes the endpoint and clears token/context globals in finally. The access layer must preserve this auth boundary while ensuring all storage calls use explicit contexts. |
| SOURCE_CODE/Security.gs | writeAuditLog_() | Audit writes currently route through generic ID/read/write helpers and therefore the active workbook. New architecture requires central audit intent plus project-local outbox semantics as accepted in MDB02; audit scope must be explicit. |
| SOURCE_CODE/Code.gs | doGet() | Public getDeck action calls apiGetPublishedClientDeckByToken() before private dashboard authentication; this is an intentional public token path and must resolve the central publication hash index then the exact project database, never active workbook. |
| SOURCE_CODE/Code.gs | apiCreateProject(), apiUpdateProject(), project APIs/reporting | Existing project APIs are project-filtered within the active workbook. Project_ID filtering is not equivalent to database isolation. apiCreateProject currently creates central-like rows/assignment/audit in the current workbook and does not provision a project database. |
| SOURCE_CODE/ClientPresentation.gs | ensureClientPresentationsSheet_(), readSheetObjectsSafe_(), apiGenerateClientPresentation(), apiGetPublishedClientDeckByToken() | Direct active-spreadsheet access bypasses getMasterSpreadsheet_(). Presentation payload storage and public token resolution need explicit project/central contexts respectively. |
| SOURCE_CODE/PmoDigestTriggers.gs | readPhase17Config_(), apiSaveDigestTriggerConfigLocked_(), runScheduledPmoDigestTrigger_() | Script Properties currently hold one projectId and recipient schedule; trigger dispatch builds a digest using that single project ID. MDB02 target central configuration plus bounded global scheduler must supply a fresh trusted context for each target project. |
| SOURCE_CODE/PmoSnapshots.gs | ensurePhase19Sheet_(), readPhase19RowsSafe_(), apiGetSnapshotsAndTemplatesData(), apiCapturePmoSnapshot() | Uses active resolver; ensurePhase19Sheet_ can create/initialize a missing tab from a read-adjacent path. Target role initializer owns schema; readers must not create tabs and snapshot writes must specify central/project scope. |
| SOURCE_CODE/ProjectControlsRegistry.gs | apiGetProjectControlRegistry(), apiSaveProjectControlRecordLocked_(), apiDeleteProjectControlRecordLocked_() | Uses getMasterSpreadsheet_() for project control records. Must resolve the owning project context, not merely filter a shared workbook by Project_ID. |
| SOURCE_CODE/DatabaseSchema.gs | validatePMSDatabaseSchema_(spreadsheet) | Accepts an explicit spreadsheet but defaults to getMasterSpreadsheet_(). Role-specific validation must require an explicit target context/manifest and must not silently validate the active workbook. |
| SOURCE_CODE/DatabaseSchemaReadOnlyAudit.gs | runPMSDatabaseSchemaReadOnlyAudit() | Owner-run audit reads the active workbook. It will need explicit target selection/authorization when supporting central and project DB audits; no browser-controlled Spreadsheet_ID. |
| SOURCE_CODE/DatabaseIntegrityVerification.gs | apiVerifyDatabaseIntegrity() | Admin verification uses getMasterSpreadsheet_() and the full V8 manifest. MDB03 must route integrity checks to an explicit database context; role-specific manifest behavior belongs to MDB04. |
| SOURCE_CODE/DatabaseSchemaRepair.gs | buildPMSDatabaseSchemaRepairPlan_(spreadsheet), apiRepairDatabaseSchemaV8() | Optional explicit spreadsheet parameter exists for plan builder, but API uses active resolver. Repair target selection must be a separate privileged, explicitly confirmed lifecycle operation; not part of ordinary project context fallback. |
| SOURCE_CODE/Code.gs | apiMigrateDatabaseSchemaV7(), backup/restore helpers and Drive operations | Existing backup/migration paths use active workbook and Drive file IDs. They require explicit source/destination semantics and operation authorization; do not blindly route destructive lifecycle functions through generic project CRUD. |
| SOURCE_CODE/Code.gs | appendDatabaseLifecycleHistory_(), Script Properties journals | Some lifecycle history and migration journal state is script-wide. MDB02 defines central Database_Operation_Journal as durable target; Script Properties should retain only non-sensitive deployment/global scheduler metadata, not project-specific authoritative state. |

### 11.1 Confirmed design consequences

1. The application currently has one implicit workbook resolver and many dependent generic helpers. Replacing only getMasterSpreadsheet_() with a central/project conditional would be unsafe; explicit context must flow from the API/service boundary into each helper.
2. Project_ID row filters do not provide physical database isolation. A correct project context must bind the Project_ID to exactly one registry-approved Project_Database_ID and Spreadsheet_ID.
3. Authentication, sessions, role policy, assignments and global settings must use CENTRAL context. Project execution data, local presentation payload and project snapshots use PROJECT context.
4. A global ScriptCache key containing only a tab name is unsafe for a multi-workbook design; database identity and schema contract version must namespace cache entries and invalidations.
5. ScriptLock is used by generic CRUD and many mutation paths. It serializes work at script scope, not per project; it may become a contention/performance constraint. MDB03 will document correctness boundaries; MDB06 will own measured aggregation/quota/performance evidence and optimization design.
6. The public presentation endpoint is intentionally unauthenticated at the dashboard session layer. It must remain a narrowly scoped capability-token flow with central hash lookup and exact local binding, not be routed through ordinary user authentication or active workbook context.
7. Schema audit, repair, backup, restore and migration functions are administrative lifecycle operations with explicit target/source/destination semantics. They must not inherit an implicit project context or allow client-controlled spreadsheet IDs.

## 12. Preliminary trusted context contract — design proposal for review

### 12.1 Context types

- **CentralDatabaseContext:** server-created, immutable, per-execution context identifying the configured central database, its central role manifest/contract version, and the opened Spreadsheet handle.
- **ProjectDatabaseContext:** server-created, immutable, per-operation context containing Project_ID, Project_Database_ID, Spreadsheet_ID, schema family/contract version/manifest hash, verification timestamp/state and the opened Spreadsheet handle. It must be produced only by the trusted project resolver after authentication, assignment/permission checks and central registry/journal validation.
- **No client-visible context:** Spreadsheet handles, registry internals, Drive IDs, tokens and context-branding metadata never serialize into browser responses.

### 12.2 Resolution sequence

1. Resolve CENTRAL only from an explicit server-side configuration value; missing/invalid configuration is a hard failure. Do not use getActiveSpreadsheet() as fallback.
2. Authenticate against central Users/Auth_Credentials/Auth_Sessions and load central Role_Permissions/Project_Assignments.
3. Validate the requested Project_ID and required module/action permission plus Project_Assignments. A privileged administrator bypass may follow existing policy only where explicitly intended; it does not bypass registry integrity checks.
4. Read exactly one Project_Database_Registry entry from CENTRAL. Reject missing or duplicate entries, mismatched IDs, non-ACTIVE lifecycle, stale/failed verification, incompatible manifest/schema contract, or a registry binding without a matching successful Database_Operation_Journal provisioning outcome.
5. Open the exact server-resolved Spreadsheet_ID using SpreadsheetApp.openById() only after the preceding checks. Never accept Spreadsheet_ID from the client.
6. Validate Project_Database_Metadata against registry identity and schema provenance; mismatch fails closed.
7. Construct and freeze a ProjectDatabaseContext; pass it explicitly to all project data repositories/helpers for the duration of the operation.
8. For every subsequent operation, do not reuse a client-provided or stale context; revalidate the trust boundary according to the resolver cache/verification policy frozen by MDB03 and tested later.

### 12.3 Required helper contract direction

The current implicit signatures (for example getTableRecords_(tabName), insertRecord_(tabName, record), updateRecordById_(tabName, ...)) must transition to explicit context-first signatures such as getTableRecords_(dbContext, tabName), insertRecord_(dbContext, tabName, record), updateRecordById_(dbContext, tabName, ...). The exact naming and repository layering remain subject to full caller inventory. No no-context overload, fallback to active spreadsheet, or implicit global "current database" variable is permitted in the accepted end state.

### 12.4 Open design decisions

- Central database ID configuration mechanism, bootstrap validation and rotation/recovery procedure.
- Whether context factory uses opaque private branding plus Object.freeze, and how to validate a context passed between internal modules without serializing spreadsheet objects.
- Registry/journal freshness and cache invalidation policy; no stale ACTIVE decision may survive suspension or failed verification.
- How to scope and namespace script cache entries, including Role_Permissions/System_Settings central-only cache data.
- Locking strategy: preserve correctness with current script-wide locks while preventing unbounded portfolio-wide serialization; do not claim per-project locking unless a supported, proven mechanism is selected.
- Explicit routing contracts for backup/restore/schema audit/repair/migration operations and their source/destination contexts.
- Whether read-only schema/integrity audits accept only an internally resolved context or a privileged server-created audit target descriptor.

No implementation or test execution has occurred. The proposal remains subject to full source/test call-site review and the MDB03 exit audit.

## 13. Test coverage relevance and gaps — 2026-12-24

The accepted MDB01 test inventory contains 35 test files; none were executed during this MDB03 review. The following existing suites are directly relevant to future access-layer regression and must be reviewed in full before MDB03 exit:

| Existing test | Relevant coverage to retain/extend for MDB03 |
|---|---|
| tests/api_dispatch_contract.test.js | Allowlist parity, dispatcher authentication, operation-level authorization, direct API guards and template gate; add context propagation and reject missing/untrusted context. |
| tests/project_assignment_canonical_precedence.test.js | Canonical project assignment status and legacy mirror precedence; prove assignment denial happens before registry lookup/openById. |
| tests/client_presentation_public_sanitization.test.js | Public token and sanitization; extend to central hash-index lookup, project binding, expiry/revocation and no active-workbook use. |
| tests/client_presentation_generation_integrity.test.js | Project-scoped presentation payload, IDs, audit and compensation; extend explicit project context and central publication context. |
| tests/pmo_digest_dispatch_integrity.test.js | Trigger replacement, dispatch and stale trigger behavior; extend bounded multi-project schedule iteration and per-project trusted resolution. |
| tests/pmo_digest_dispatch_ledger.test.js | Dispatch idempotency, UNKNOWN and reconciliation; preserve central ledger context and ensure no blind resend. |
| tests/pmo_snapshot_scope.test.js and tests/pmo_snapshot_idempotency.test.js | Project/portfolio scope and request-key idempotency; extend central-vs-project snapshot routing and no read-side schema creation. |
| tests/project_controls_server_validation.test.js | Project/WBS ownership and uncertain mutations; extend local database binding and same local ID in two projects. |
| tests/database_schema.test.js and tests/database_import_preflight.test.js | Explicit target manifest validation, role-specific schema contracts and separate source/destination contexts; stale source/test contract differences remain assigned to MDB04. |
| tests/scoped_csv_contract.test.js and tests/progress_reporting_security.test.js | Project scope and reporting output; extend trusted source context for exports and multi-DB report paths. |
| tests/aggregate_source_availability.test.js and tests/composite_permissions.test.js | Missing source and composite permission behavior; extend per-project source unavailable/unauthorized outcomes without false-zero or cross-project leakage. |

The existing suite does not establish registry-based resolution, two-database isolation, authorization-before-open, project-specific cache partitioning, no active-spreadsheet fallback, typed context propagation, cross-database aggregation or real Apps Script/Sheets behavior. The future regression matrix must explicitly cover two project DBs with deliberately colliding local Record_ID values, unauthorized and suspended projects, duplicate/mismatched registry rows, stale verification, schema mismatch, missing central configuration, and failed/UNKNOWN provisioning journal states.

## 14. Context contract — refined design proposal

### 14.1 Internal context shape

**CentralDatabaseContext** (server-only):
- kind = CENTRAL
- databaseId / configured Spreadsheet_ID
- spreadsheet (Apps Script Spreadsheet handle; never serialized)
- schemaFamily, contractVersion, manifestHash
- resolvedAt, configurationVersion

**ProjectDatabaseContext** (server-only):
- kind = PROJECT
- projectId, projectDatabaseId, spreadsheetId
- spreadsheet (Apps Script Spreadsheet handle; never serialized)
- schemaFamily, contractVersion, manifestHash
- registryState, verificationStatus, verifiedAt
- operationId / correlation context where the operation is journaled

Both objects are created only by private server-side factories and frozen for the operation. The context should carry only the data required by internal repositories; never place it in an API response. Do not store a mutable global “current database” or reuse Spreadsheet handles across unrelated operations. A runtime brand/guard can reject plain client objects, but the exact mechanism must be compatible with Apps Script V8 and unit mocks and must not rely on secrecy of JavaScript object properties as the sole security control.

### 14.2 Resolver contracts

- resolveCentralDatabaseContext_() — read explicit central Spreadsheet_ID from trusted script/deployment configuration; validate nonblank format and accessible spreadsheet; validate CENTRAL manifest identity; return immutable CentralDatabaseContext. Missing config or inaccessible/mismatched central workbook is a hard failure. Never call getActiveSpreadsheet().
- getCurrentUserContext_(centralContext) / equivalent — read credentials, sessions, Users, Role_Permissions and Project_Assignments only through CENTRAL context. Auth/session resolution cannot depend on a project DB.
- resolveProjectDatabaseContext_(centralContext, projectId, authenticatedUserContext, operationDescriptor) — require authenticated caller and the relevant permission/assignment before registry lookup. Fetch one exact registry record; reject duplicate/missing binding; require ACTIVE, current successful verification and matching successful provisioning journal outcome; verify Project_Database_Metadata identity/manifest; open only its server-stored Spreadsheet_ID; return immutable ProjectDatabaseContext. The exact resolver may openById only after authorization and registry validation.
- resolvePublishedDeckContext_(centralContext, rawToken) — public capability path: validate token syntax/entropy format, hash token, find exactly one active central publication index record, enforce PUBLISHED/expiry/revocation and binding fields, then resolve the exact project DB under the publication's stored project identity. No raw token is logged or persisted; no user session is required for the public read.
- resolveScheduledProjectContext_(centralContext, scheduleRecord) — internal scheduler path: validate central schedule/registry state and bounded eligibility; resolve each project independently. A schedule record is not itself authority to open an arbitrary spreadsheet.
- resolveLifecycleTargetContext_(centralContext, operationDescriptor) — privileged, explicit source/destination contract for backup, restore, schema audit/repair and migration. Must not be a generic user-facing project resolver; require operation-specific permission, confirmation and journal state.

### 14.3 Repository/helper contract

Every storage helper must take context as an explicit first argument. Examples: getTableRecords_(dbContext, tabName), insertRecord_(dbContext, tabName, record), updateRecordById_(dbContext, tabName, idColumn, id, patch), generateNextId_(dbContext, tabName, idColumn, prefix, padLength), writeAuditLog_(centralContext, projectContext, event) (exact signature to be frozen after caller inventory). Table ownership is checked against the role manifest before any sheet is opened. A PROJECT context cannot access central-only tables; a CENTRAL context cannot access project-only tables. Cross-scope use requires an explicitly named service that accepts both contexts and a bounded purpose, not a generic helper that silently switches.

### 14.4 Cache and lock controls

- ScriptCache keys must include database identity, role/contract version and table name; cache invalidation must target the same full key. Central role-policy/settings cache may be centrally scoped; project-local data must not share cache entries across projects.
- ScriptLock currently serializes all generic CRUD mutations across the entire Apps Script project. It is safe as a coarse correctness boundary but may become a portfolio-wide throughput bottleneck. Retain until a proven replacement is designed; do not claim per-project locks without a supported mechanism and concurrency evidence. Central registry/ID reservation/journal transitions require globally coordinated critical sections.
- Cache and locks are performance/correctness mechanisms, never authorization boundaries. Revalidate user permission and registry state at the appropriate operation boundary.

## 15. Current completion and remaining audit tasks — reconciled 2026-12-25

The initial checkpoint list below is superseded by the detailed source and endpoint evidence in Sections 16–71.

Completed:
- All 17 Apps Script .gs files and both HTML files were inventoried for routing, storage, identity and UI invocation concerns.
- All 81 unique dispatcher allowlist names were reconciled to source declarations and the endpoint matrix. Password login/logout exceptions, the separate public presentation route and import-preview compatibility alias are distinguished.
- Source-level endpoint and service traces cover authentication/user administration, project lifecycle, WBS/scheduling/progress, workload, weekly reports, procurement/financial, portfolio analytics, exports, Project Controls, escalations, snapshots, digest/trigger lifecycle, presentations and database lifecycle.
- Direct SpreadsheetApp/openById/create usage, DriveApp, CacheService, LockService, PropertiesService and ScriptApp surfaces are classified.
- Existing 35 .test.js files are inventoried; relevant suites have been selectively inspected and mapped to findings and future regression requirements.
- Accepted MDB02 CENTRAL/PROJECT/CROSS ownership, typed context proposal, sequence/failure models and the F01–F29 findings register are incorporated.

Still required before MDB03 exit:
- Complete the final per-endpoint semantic sign-off, including any remaining nested-helper/failure-path uncertainty; name-level allowlist reconciliation is not sufficient.
- Resolve and record the seven technical design choices in Section 12.4 with recommended defaults and owner acceptance where needed.
- Close the explicit uncertain/untraced endpoint disposition and remaining test-to-risk mapping.
- Reconcile all tracking documents to the final gate disposition and decision register.
- Obtain explicit user acceptance of WP-MDB03 before MDB04 design begins.

Preliminary ten-gate status is in Section 72: Gates 1, 2, 3, 4, 6, 7 and 8 PASS; Gates 5 and 9 PARTIAL; Gate 10 PENDING. No tests were executed, no source/test files were changed, and no Apps Script runtime, browser, Google Sheets, Drive, trigger, email or production operation was performed.

## 16. Expanded source and frontend routing findings — 2026-12-24

Additional current-branch source inspection covered ProgressMeasurement.gs, PmoEscalations.gs, index.html and Presentation.html.

- ProgressMeasurement.gs contains no direct SpreadsheetApp or getMasterSpreadsheet_ calls in the inspected 313-line module; it is a calculation/contract layer whose callers and data-loading boundaries still need tracing.
- PmoEscalations.gs has four getMasterSpreadsheet_ calls. It reads/writes Escalations and Escalation_Project_Links, both of which have mixed central/project ownership in the accepted MDB02 model. This module therefore needs explicit scope routing: PORTFOLIO Escalations and their link records in CENTRAL; project Escalations in the owning PROJECT context. A single generic helper call cannot infer scope from table name alone.
- index.html uses a PMS_SERVER_RUN proxy that calls apiDispatch(prop, args, token). It passes the API name, business arguments and authentication token; it does not send a Spreadsheet_ID or databaseId in the inspected UI source. The UI does send Project_ID/projectId to select business scope, which must be treated only as a requested project identity and validated server-side against authorization and the central registry.
- The UI consumes a spreadsheetId returned by the system-readiness/status API for display/diagnostics; this is output metadata, not an authoritative routing input. The API response must not expose a value that the client can later use to select a database.
- Presentation.html uses google.script.run for the public presentation retrieval flow. This remains a public capability-token path, separate from authenticated dashboard RPC; server-side resolution must bind the token to the central publication index and exact project DB.
- Code.gs contains three SpreadsheetApp.openById occurrences in the inspected source: one reopens a backup for verification; two open an administrator-selected restore source. These are lifecycle source/backup operations, not a project database resolver. Restore sourceSpreadsheetId is an explicit admin-selected source identifier and must remain a separately authorized lifecycle input; it must never be accepted as the target project Spreadsheet_ID or as normal project routing.
- PmoEscalations.gs and PmoSnapshots.gs have ensure/read helpers that may create or initialize missing ancillary tabs. In the multi-DB target, role-specific initializer owns tab creation; read helpers must be read-only and missing required role tables must fail as schema-integrity errors.
- apiGetPublishedClientDeckByToken() currently accepts a 32-hex legacy token and searches raw Share_Token in the active workbook. The accepted MDB02 target issues new 64-hex tokens, stores only SHA-256 hashes centrally, and preserves legacy link compatibility through controlled migration. MDB03 must explicitly distinguish legacy token resolution from the new token format; no silent fallback to raw-token lookup in an arbitrary workbook.

## 17. API and routing surface classification — initial

Security.gs defines an 81-name PMS_API_ALLOWLIST_. The frontend dispatcher is the common authenticated RPC entrypoint, while the public tokenized deck endpoint is intentionally outside the private allowlist. The following classification is preliminary and must be checked endpoint-by-endpoint against implementation and all callers before MDB03 exit.

| Operation class | Representative API surface | Intended context |
|---|---|---|
| Authentication / identity | apiLoginWithGoogleCredential, apiGetSessionContext, apiGetBootstrapData, apiGetUsersList, apiGetRoleAccessAdminData, apiCreateUser, apiUpdateUser, apiToggleUserStatus, apiAdminResetPassword, apiAdminDeleteUser | CENTRAL only |
| Portfolio register / project metadata | apiGetPortfolioData, apiGetProjectRegisterData, apiGetClientProjectOptions, apiCreateProject, apiUpdateProject, apiArchiveProject | CENTRAL for canonical Projects/Assignments/Registry; project context only when an operation explicitly reads or updates project-local execution data |
| Project execution / WBS / schedule / progress | apiGetProjectOverviewData, apiGetProjectWbsAndSchedule, apiGetGanttAndBaselines, apiSaveMainWbs, apiSaveSubWbs, apiSaveActivity, apiQuickUpdateGanttActivity, apiSaveProgressLog, apiReviewProgressLog, apiUpdateLeafActivityProgress, apiUpdateChildlessModuleProgress, apiRecalculateWeightedProgress, apiCreateProjectBaseline, apiSaveProjectWbsDepth, apiArchiveProject (project lifecycle side-effects) | PROJECT after authorization and registry resolution |
| Project controls / resources / commercial | apiGetProjectControlRegistry, apiSaveProjectControlRecord, apiDeleteProjectControlRecord, apiGetProjectEmployeeDirectory, apiGetTeamWorkloadData, apiSaveTeamWorkloadAssignment, apiDeleteTeamWorkloadAssignment, apiGetProcurementFinancialData, apiSaveProcurementItem, apiDeleteProcurementItem, apiSaveFinancialItem, apiDeleteFinancialItem, apiSaveWeeklyReport, apiDeleteWeeklyReport, apiVoidWeeklyReport | PROJECT after authorization and registry resolution |
| Cross-project / derived reporting | apiGetExecutiveDashboardData, apiGetAlertThresholdsData, apiGetScheduleRiskData, apiGetCrossModuleWorkData, apiGetProjectModuleReportData, apiExportPhase10ReconciliationReport, apiGetEscalationsData, apiUpsertEscalationItem, apiGetSnapshotsAndTemplatesData, apiCapturePmoSnapshot | Explicit CENTRAL + one or more PROJECT contexts; bounded fan-out, permission checks, source coverage and partial/unavailable status |
| Digest / scheduler | apiBuildUnifiedPmoDigest, apiDispatchPmoDigestEmail, apiGetDigestTriggerStatus, apiSaveDigestTriggerConfig, apiGetPmoDigestDispatchLedger, apiReconcilePmoDigestDispatch, runScheduledPmoDigestTrigger | CENTRAL configuration/dispatch ledger plus independently resolved PROJECT contexts; public/trigger execution must not rely on active workbook |
| Public publication | apiGetPublishedClientDeckByToken (called by doGet getDeck action; not in private API allowlist) | CENTRAL hash index + exact PROJECT deck payload context; narrowly scoped public token capability |
| Export / database lifecycle | apiExportScopedDatasetCsv, apiCreateDatabaseBackupCopy, apiCreateDatabaseTemplateCopy, apiPreviewDatabaseRestoreFromGoogleSheet, apiRestoreDatabaseFromGoogleSheet, apiImportDatabaseFromGoogleSheet, apiMigrateDatabaseSchemaV7, apiRepairDatabaseSchemaV8, apiStartFreshDatabase, apiVerifyDatabaseIntegrity, apiAuditDatabaseCompleteness, apiGetSystemReadinessStatus, apiGetDatabaseLifecycleHistory | Explicit privileged lifecycle context with distinct source/destination/target descriptors; no implicit project or active-workbook fallback |

Important distinctions to preserve in the final classification:
- apiCreateProject is a central reservation/register operation today; the approved target adds idempotent project DB provisioning in MDB04. Do not treat it as already implemented.
- apiArchiveProject may update central business status and must coordinate project-local archival semantics through an explicit cross-database operation; the exact lifecycle boundary remains to be traced.
- Escalations and PMO_Snapshots are mixed-scope tables; route by record scope, not just tab name.
- apiPreviewDatabaseRestoreFromGoogleSheet and apiRestoreDatabaseFromGoogleSheet accept a source spreadsheet ID from an Administrator as a lifecycle source input. That is not permission to select an arbitrary target database or bypass source/target validation.
- apiGetSystemReadinessStatus and apiAuditDatabaseCompleteness may need an explicit target descriptor for administrator diagnostics; the client must not select the target by sending an unchecked Spreadsheet_ID.
- The exact allowlist-to-context classification and all nested helper calls remain open until the complete 81-endpoint trace is finished.


## 18. Complete allowlist symbol reconciliation — 2026-12-24

The exact private dispatcher allowlist in Security.gs contains 81 names. A repository-wide function-definition scan across all 17 server-side .gs files confirmed that all 81 allowlisted API symbols have a matching server-side function definition. The earlier Code.gs-only check reported 16 missing functions because those endpoints are implemented in ClientPresentation.gs, DigestDispatchLedger.gs, PmoEscalations.gs, PmoSnapshots.gs and ProjectControlsRegistry.gs; they are not actually missing. This is symbol parity only, not proof of correct context routing or authorization.

The complete allowlist is recorded below, grouped by intended context. Classification is an initial routing target; nested helper and endpoint authorization traces remain open.

| Intended class | Allowlisted API names |
|---|---|
| CENTRAL — identity, authentication and access administration | apiAdminDeleteUser; apiAdminResetPassword; apiCreateUser; apiGetBootstrapData; apiGetRoleAccessAdminData; apiGetSessionContext; apiGetUsersList; apiLoginWithGoogleCredential; apiToggleUserStatus; apiUpdateUser |
| CENTRAL — portfolio register and project lifecycle metadata | apiArchiveProject; apiCreateProject; apiGetClientProjectOptions; apiGetPortfolioData; apiGetProjectRegisterData; apiUpdateProject |
| PROJECT — execution, WBS, scheduling, baseline and progress | apiCreateProjectBaseline; apiDeleteProgressLog; apiDeleteWbsRecord; apiGetGanttAndBaselines; apiGetProjectOverviewData; apiGetProjectWbsAndSchedule; apiQuickUpdateGanttActivity; apiRecalculateWeightedProgress; apiReviewProgressLog; apiSaveActivity; apiSaveMainWbs; apiSaveProgressLog; apiSaveProjectWbsDepth; apiSaveSubWbs; apiSetWbsRecordArchived; apiUpdateChildlessModuleProgress; apiUpdateLeafActivityProgress |
| PROJECT — controls registry, people, workload and commercial records | apiDeleteFinancialItem; apiDeleteProcurementItem; apiDeleteProjectControlRecord; apiDeleteTeamWorkloadAssignment; apiDeleteWeeklyReport; apiGetProjectControlRegistry; apiGetProjectEmployeeDirectory; apiGetProjectReferenceNames; apiGetProcurementFinancialData; apiGetProgressAndWeeklyReports; apiGetTeamWorkloadData; apiSaveFinancialItem; apiSaveProcurementItem; apiSaveProjectControlRecord; apiSaveTeamWorkloadAssignment; apiSaveWeeklyReport; apiVoidWeeklyReport |
| CROSS — portfolio aggregation, risk, alerts and derived reporting | apiExportPhase10ReconciliationReport; apiGetAlertThresholdsData; apiGetCrossModuleWorkData; apiGetExecutiveDashboardData; apiGetProjectModuleReportData; apiGetScheduleRiskData |
| CROSS / mixed-scope — Escalations and snapshots | apiCapturePmoSnapshot; apiGetEscalationsData; apiGetSnapshotsAndTemplatesData; apiUpsertEscalationItem |
| CENTRAL + PROJECT — digest, scheduling and dispatch | apiBuildUnifiedPmoDigest; apiDispatchPmoDigestEmail; apiGetDigestTriggerStatus; apiGetPmoDigestDispatchLedger; apiReconcilePmoDigestDispatch; apiSaveDigestTriggerConfig |
| LIFECYCLE — explicit privileged target/source/backup operations | apiAuditDatabaseCompleteness; apiCreateDatabaseBackupCopy; apiCreateDatabaseTemplateCopy; apiExportScopedDatasetCsv; apiGetDatabaseLifecycleHistory; apiGetSystemReadinessStatus; apiImportDatabaseFromGoogleSheet; apiMigrateDatabaseSchemaV7; apiPreviewDatabaseRestoreFromGoogleSheet; apiRepairDatabaseSchemaV8; apiRestoreDatabaseFromGoogleSheet; apiStartFreshDatabase; apiVerifyDatabaseIntegrity |
| PROJECT + CENTRAL — presentation creation / publication index | apiGenerateClientPresentation; apiGetPresentationScopeOptions |

**Public capability endpoint outside the private 81-name allowlist:** apiGetPublishedClientDeckByToken. It is invoked through the public getDeck route in doGet and must resolve the central publication index plus exact project deck payload.

### 18.1 Classification caveats

1. apiGetProjectOverviewData, apiGetProjectModuleReportData, apiGetExecutiveDashboardData, apiGetPortfolioData, apiGetProjectRegisterData, alerts, risk, digest, snapshots and cross-module work are not all equivalent. Their reads must be split by authoritative owner; a Project_ID filter on a central table does not convert it to project-local data.
2. apiArchiveProject and apiUpdateProject are central project-register writes; any project-local archival or event side effect must be an explicit cross-database operation with journal/outbox semantics.
3. Escalations and PMO_Snapshots are same-named tables with disjoint CENTRAL/PROJECT populations. The context must be chosen by record scope and endpoint purpose.
4. Presentation generation reads project execution data and writes local deck payload, while publication/revocation writes central token-hash index. This is a cross-context operation, not a single-table project API.
5. apiExportScopedDatasetCsv is a privileged export operation; it must resolve and authorize an explicit database target and must not accept a client Spreadsheet_ID as an unrestricted selector.
6. apiImportDatabaseFromGoogleSheet is a compatibility alias for restore, not a row-level import. Restore source ID remains an explicit lifecycle source argument and must be validated separately from the target.
7. apiGetSystemReadinessStatus, apiAuditDatabaseCompleteness, apiVerifyDatabaseIntegrity and schema repair need explicit privileged audit/target descriptors. They must not fall back to the active spreadsheet.
8. The V7-named migration function is a legacy source operation in the existing code. This is not a schema-family option in the approved multi-DB design; the V8 source schema remains authoritative. Its future lifecycle behavior is governed separately.
9. apiLoginWithGoogleCredential is the unauthenticated identity bootstrap entrypoint; all other private allowlisted operations remain behind dispatcher/session and endpoint-specific guards.
10. The public deck token endpoint is deliberately outside the private allowlist and must have a dedicated narrowly scoped capability resolver.

## 19. Expanded source inventory: storage, cache, lock, properties and direct spreadsheet access

A scan of the 17 server-side .gs files found these additional architectural facts:

- Database.gs is the primary implicit persistence boundary: getMasterSpreadsheet_() calls SpreadsheetApp.getActiveSpreadsheet(). Generic reads, writes, deletes, batch operations, ID allocation and several direct table reads inherit this resolver.
- Database.gs cache keys are table:<tabName> and invalidation uses the same table-only key. Multi-database cache partitioning is mandatory.
- Database.gs generic CRUD and Security.gs ID/audit paths use LockService.getScriptLock(). The lock is script-wide, not project-specific.
- Security.gs central identity and policy tables are accessed using generic active-workbook helpers. Role_Permissions is a central table in the approved target; it must never be resolved from a project workbook.
- ClientPresentation.gs directly uses SpreadsheetApp.getActiveSpreadsheet() for both local Client_Presentations and public deck token lookup; it also reads/writes Script Properties for presentation-generation configuration and an API key. New publication flow must use central token-hash index plus local payload, while secret/config storage remains separate from project-specific authoritative state.
- DigestDispatchLedger.gs directly resolves its dispatch ledger through getMasterSpreadsheet_() and creates the tab if absent. Under the target, the dispatch ledger is CENTRAL; a read/list operation must not create it.
- PmoDigestTriggers.gs stores trigger configuration in Script Properties, including a single projectId. MDB02 requires central per-project/portfolio configuration and a bounded central scheduler; Script Properties may hold only deployment/global scheduler metadata, not authoritative per-project schedule state.
- PmoEscalations.gs and PmoSnapshots.gs contain ensure...Sheet_ helpers that may create/initialize tabs as part of access. This is a read-side-effect risk and conflicts with the target separation of schema initialization from ordinary reads.
- DatabaseSchema.gs defaults validation to getMasterSpreadsheet_() if no explicit Spreadsheet is passed; it also creates a blank SpreadsheetApp spreadsheet template. Creation of a blank template is not a project provisioning flow and must not be treated as one.
- DatabaseIntegrityVerification.gs and DatabaseSchemaReadOnlyAudit.gs use the active resolver. DatabaseSchemaRepair.gs uses ScriptLock, Drive backup copy, Script Properties journal and active workbook; these are privileged lifecycle paths and need explicit target context.
- DatabaseSchemaMigration.gs and DatabaseBackupIntegrity.gs are largely adapter/contract helpers; their callers determine source/target identity and must pass explicit lifecycle descriptors.
- Code.gs contains backup verification openById and administrator-selected restore source openById calls. Those are source/backup lifecycle operations, not a trusted project DB resolver. Restore target currently uses active workbook and must become an explicit destination context.
- ProjectControlsRegistry.gs uses generic table helpers and active resolver for project control data; its requested Project_ID must be validated and mapped to the one registry-approved project DB before local data access.
- ProgressMeasurement.gs has no direct SpreadsheetApp or generic storage helper calls in its module; it is a calculation contract layer. Its Code.gs callers determine which project context supplies the records.
- PmoSnapshots.gs contains project/portfolio snapshot read/write paths and must be split by ownership. Project snapshot records belong local; portfolio snapshots are central derived records with coverage/watermarks.
- PmoEscalations.gs has central/project mixed-scope record and link operations. Escalation_Project_Links is central for portfolio escalation linking; project escalation records remain in their project database.

## 20. Endpoint-level parity and frontend boundary evidence

- The private API allowlist has 81 entries; all 81 have server-side function definitions across the .gs modules. No allowlist symbol gap was found in the current source scan.
- The common browser RPC proxy in index.html invokes apiDispatch with API name, business arguments and session token. In the inspected frontend, it does not send Spreadsheet_ID/databaseId as a routing argument. Project_ID is submitted as a requested business scope and must be validated server-side.
- The UI consumes spreadsheetId from the system-readiness/status response for diagnostic display. It must not become a browser-controlled selector in the target architecture.
- Presentation.html is a separate public HTML flow and calls the public token endpoint. It is not an ordinary private dashboard API.
- The allowlist parity result is a static symbol check. It does not establish that every endpoint has the right operation-level permission, correct central/project ownership, or safe nested helper path.
- Existing UI and server endpoint names retain legacy WBS labels in some places; MDB03 is not authorized to rename product concepts or source identifiers. Schema ownership mapping remains based on the approved MDB02 logical Module/Activity/Task design and V8 source manifest.

## 21. Outstanding MDB03 evidence tasks after this checkpoint

1. Inspect all 81 allowlisted endpoint bodies and their nested helpers for authorization-before-storage ordering, mixed central/project data access and side effects.
2. Complete caller-level mapping of every generic CRUD helper and direct sheet accessor in Code.gs and all .gs modules; identify cross-scope operations and multi-step writes.
3. Review exact dispatcher authentication behavior and endpoint-specific permission/assignment checks, including public presentation token flow and trigger execution identity.
4. Inspect all frontend RPC argument construction for project identity, record IDs, export/restore source identifiers and readiness metadata.
5. Inspect tests for realistic two-database harness feasibility and add a proposed regression case catalogue (design only).
6. Complete sequence diagrams for authenticated project reads/writes, public presentation reads, project provisioning handoff, portfolio aggregation, scheduled digest and privileged lifecycle operations.
7. Finalize failure/denial/unknown-state matrix, context invalidation/cache rules, ScriptLock contention constraints, and audit/logging scope.
8. Complete a formal WP-MDB03 exit audit, update all tracking documents, and request owner acceptance. Do not begin implementation before acceptance of the MDB03 design and separate implementation gate.

No tests were run in this checkpoint. No source/test files were modified. No Apps Script runtime, live Google Sheets, Drive ACL, provisioning, migration, deployment, merge or production operation was performed.

## 22. Targeted test-harness inspection — 2026-12-24

Eight directly relevant tests were inspected at source level. No tests were executed.

| Test | Existing harness and assertions | Multi-database gap |
|---|---|---|
| api_dispatch_contract.test.js | Static allowlist/UI parity; VM dispatcher stub; checks selected endpoint guards and restore admin guards. | Dispatcher harness returns a synthetic authenticated context and does not resolve CENTRAL or PROJECT database contexts. No assert that unauthorized calls fail before registry lookup/openById. Contains old schema-version/header assertions that are inconsistent with the accepted V8 source baseline; reconcile in MDB04, do not treat those assertions as target guidance. |
| project_assignment_canonical_precedence.test.js | Extracts assignment status helper into VM and checks canonical Assignment_Status precedence and migration writer. | No registry binding, database resolver or proof that assignment denial happens before project spreadsheet open. |
| client_presentation_public_sanitization.test.js | VM mocks getActiveSpreadsheet and a single Client_Presentations sheet; tests token lookup, publication status and payload sanitization. | It assumes token search in active workbook and raw Share_Token. Must be redesigned for CENTRAL hash lookup, then exact PROJECT payload read, plus expiry/revocation and legacy-token migration. |
| pmo_digest_dispatch_integrity.test.js | VM mocks one getMasterSpreadsheet_ workbook and script lock; tests digest permission checks, send status, idempotency/reconciliation and UI request binding. | One workbook only; no per-project configuration, bounded multi-project iteration, registry revalidation or database-scoped ledger. |
| pmo_snapshot_scope.test.js | Tests Project_ID/PORTFOLIO visibility and portfolio permission before metrics calculation. | It tests row visibility inside a shared dataset, not physically separate project DBs or CENTRAL derived snapshots with source coverage/watermarks. |
| project_controls_server_validation.test.js | Tests field allowlist, caller Project_ID rejection, WBS ownership and mutation compensation; harness injects getMasterSpreadsheet_. | Good domain-validation foundation, but no explicit context parameter, registry resolver or colliding IDs in two databases. |
| database_schema.test.js | Mocks a single workbook and checks one complete schema contract, optional tabs and malformed headers. | It tests a full single-workbook manifest. Role-specific CENTRAL/PROJECT manifests, manifest hash binding, initializer behavior and no cross-role tabs are not yet covered. It also asserts an old numeric schema version/header total; reconcile against the accepted V8 source inventory in MDB04. |
| aggregate_source_availability.test.js | Tests missing/read-failed sources are surfaced rather than treated as empty/zero; stubs getMasterSpreadsheet_. | No fan-out over multiple project DBs, source coverage/watermarks, unauthorized/suspended source handling or partial aggregate completeness. |

### 22.1 Common harness limitation

The current tests predominantly extract individual functions into Node VM contexts and inject mocked globals. This is useful for deterministic unit/contract tests but does not itself emulate Apps Script identity, Drive ACLs, SpreadsheetApp.openById authorization, cross-spreadsheet consistency, Apps Script quotas, or real concurrency. A new in-memory multi-database harness can still prove routing logic and isolation invariants, but later Apps Script runtime/test-copy validation remains mandatory.

### 22.2 Required regression catalogue for later implementation

- Two distinct project workbooks contain identical local Record_ID values; Project_ID plus Entity_Type plus Record_ID must resolve only inside the requested authorized project.
- User assigned to Project A cannot resolve/open Project B; denial occurs before any project SpreadsheetApp.openById call.
- Missing, duplicate, inactive, suspended, stale-verified, schema-mismatched or journal-inconsistent registry records all fail closed.
- Central configuration missing/invalid/inaccessible fails closed; no getActiveSpreadsheet fallback is attempted.
- A project context cannot read/write CENTRAL-only tables; central context cannot write PROJECT-only tables through generic helpers.
- ScriptCache entries for same tab name in two workbooks never collide; invalidation is database-specific.
- Portfolio aggregation handles source unavailable, unauthorized, suspended, stale or partial without false zero; provenance and coverage status are explicit.
- Public presentation token resolves exactly one central hash record and one project deck; revoked/expired/unknown/ambiguous token fails closed; raw token is not logged.
- Digest scheduler uses central config/ledger, resolves projects independently and does not blindly resend UNKNOWN outcomes.
- Backup/restore/schema repair/migration source and destination descriptors cannot be confused; all lifecycle actions require dedicated authorization and operation journal.
- Read-only list/report/audit endpoints do not create missing tabs or mutate operation state unless explicitly documented as a lifecycle transition.
- Context is not serializable to the browser; API responses contain no Spreadsheet handles, raw registry binding secrets or untrusted spreadsheet selector.
- Repeated concurrent project operations preserve unique IDs and journal correctness; lock contention and execution time are measured under realistic test-copy load.

## 23. Evidence quality and remaining limits

This checkpoint has now established: current source file inventory; all 81 private allowlist names have server function definitions; preliminary context classification for every allowlisted endpoint; the public capability endpoint outside the allowlist; core active-workbook, cache, lock, Script Properties, direct spreadsheet and read-side schema-creation paths; initial frontend routing boundary; and test-harness limitations for eight key suites.

It has not yet established: full endpoint-by-endpoint nested helper traces; complete source call graph; all API-specific authorization order; exact trigger execution authorization and scheduler recovery; exhaustive direct sheet access in the large Code.gs and index.html; runtime behavior; Apps Script/Drive authorization; quota performance; or a completed threat/failure matrix and sequence set. WP-MDB03 remains In Progress — Design Only. The source inventory and endpoint classifications are evidence checkpoints, not an exit audit.

## 24. Dispatcher, authentication wrapper and scheduled execution findings — 2026-12-24

### 24.1 Authenticated RPC

- apiDispatch checks the requested function name against the 81-name allowlist (plus explicit login/logout exceptions), assigns AUTH_CALL_TOKEN_, clears AUTH_CONTEXT_CACHE_, resolves getCurrentUserContext_(), invokes the function and clears token/context globals in finally.
- installApiAuthenticationGuards_ wraps every allowlisted API except apiLoginWithGoogleCredential. The wrapper independently calls getCurrentUserContext_() before the original endpoint. Calls routed through apiDispatch therefore perform a dispatcher authentication check and a wrapped endpoint authentication check; the existing context cache may avoid duplicate reads, but the trust boundary is currently represented by global token/context variables.
- Operation-level permission and assignment checks remain inside individual API bodies. This is important defense in depth, but context propagation must not rely on a mutable global current-project context. MDB03 must design a server-created request context with explicit central context and a project context only after authorization.
- The current public apiGetPublishedClientDeckByToken endpoint is deliberately not wrapped by the private allowlist guard. It must remain a separate capability-token resolver with strict token and publication state validation.
- Direct google.script.run access to a private API is guarded by the installed wrapper; the dashboard dispatcher is not the only enforcement layer.

### 24.2 Authentication data and assignment ordering

- Security.gs buildAuthenticatedUserContext_ reads Users, Auth_Credentials/Auth_Sessions, Role_Permissions and Project_Assignments through generic storage helpers. Because those helpers currently use getMasterSpreadsheet_(), the entire identity bootstrap is tied to the active bound workbook.
- assertProjectAssignment_ and assertPermission_ check the authenticated context's assignment list and module action. For project-scoped actions, the future resolver must use these checks before registry lookup and before opening a project workbook.
- The current Administrator shortcut in assertProjectAssignment_ bypasses assignment-list membership; it must not bypass the requirement for an ACTIVE, verified and journal-consistent registry binding.
- API wrappers and operation-specific checks are a starting point for the authorization model, not evidence of a central/project physical data boundary.

### 24.3 Scheduled digest execution

- PmoDigestTriggers.gs reads a single PHASE17_DIGEST_SCHEDULE_CONFIG object from Script Properties. The configuration includes enabled, frequency, hourOfDay, recipients, projectId and triggerUid.
- apiSaveDigestTriggerConfigLocked_ writes that single configuration and creates/replaces a time-driven trigger. runScheduledPmoDigestTrigger() later reads the same Script Properties config and dispatches for the stored projectId.
- This design is single-project and script-wide. The target requires central per-project/portfolio configuration, one bounded scheduler, independent registry resolution per eligible project, and central dispatch ledger state.
- Trigger execution does not carry a normal browser session token. The scheduled resolver therefore needs a dedicated internal execution identity/purpose, trusted central configuration, bounded project list, registry state validation and auditable operation context. It must not impersonate a browser user or accept a Spreadsheet_ID from Script Properties as an unvalidated selector.
- Trigger inventory APIs rely on ScriptApp.getProjectTriggers() and user visibility. A missing trigger from one actor's inventory is not proof of global absence; retain the existing cautious reporting semantics.
- ScriptLock remains the current coarse serialization mechanism for digest ledger and many mutations. MDB06 must own performance measurement and any alternative; no per-project lock assumption is made here.

### 24.4 API response boundary

- serializeApiResponseForClient_ recursively serializes values and Dates, but it is a generic serializer, not a database-context secret filter. The future context objects must never be returned by endpoints; no Spreadsheet object, registry secret, raw database routing metadata or token hash material should enter ordinary response payloads.
- The response serializer's circular-reference rejection and Date normalization should be preserved in the implementation design.


## 25. Per-endpoint guard and storage-call scan — 2026-12-24

A static extraction scan was run against each of the 81 allowlisted endpoint function bodies across all server-side .gs modules. It confirms every allowlisted name resolves to a function and records inline guard/storage-helper references. This is a navigation aid for manual trace, not a substitute for reading the full function and all nested callees.

Key interpretation:
- Many public API functions are thin wrappers that delegate to a corresponding Locked_ function. The locked implementation contains the operation-specific checks and storage calls; scanning only the public wrapper can show no inline guard/storage calls even though the delegated implementation performs them.
- Private API authentication is also applied by installApiAuthenticationGuards_ wrappers at module initialization. Therefore absence of an inline assertPermission_ in the public function body is not by itself evidence of an unauthenticated endpoint. Each wrapper-to-locked-function chain and any internal call path must still be traced.
- apiLoginWithGoogleCredential is intentionally the unauthenticated login entrypoint. apiGetPublishedClientDeckByToken is the separate public capability endpoint outside the allowlist.
- The current request context is represented through AUTH_CALL_TOKEN_ and AUTH_CONTEXT_CACHE_ globals, which apiDispatch resets before and after invocation. This is a single Apps Script execution context, not an explicit database context. The future access layer must not add a mutable global current-project selector; pass CentralDatabaseContext and, only after authorization, ProjectDatabaseContext explicitly.
- A private endpoint may be called directly by another server-side function, so the design must distinguish browser RPC wrappers from trusted internal service calls. Internal scheduled execution needs a dedicated execution descriptor, not a forged browser token.

Specific routing traces to complete manually:
1. For each API wrapper ending in a call to a Locked_ implementation, inspect permission and assignment checks before the first table helper call.
2. For cross-context APIs, inspect whether central project/identity records and project-local execution records are loaded in separate stages and whether both contexts are explicitly supplied.
3. For each multi-step mutation, inspect all audit, compensation and recovery writes; the target must preserve Operation_ID and unresolved state across central journal and project outbox.
4. For direct sheet readers (including safePhase*Records_, readSheetObjectsSafe_ and custom Phase 10 physical row adapters), verify the table owner and context before obtaining the Sheet object.
5. For lifecycle functions, trace source and destination separately; a source Spreadsheet_ID supplied for restore is never an authorized target binding.

The scan does not close these tasks. No endpoint was executed and no tests were run.

## 26. Central identity, authorization and generic storage trace — 2026-12-24

### 26.1 Authentication data dependencies

Current getCurrentUserContextUncached_() and buildAuthenticatedUserContext_() read Users, Auth_Sessions, Auth_Credentials, Role_Permissions and Project_Assignments through generic table helpers. getMasterSpreadsheet_() resolves SpreadsheetApp.getActiveSpreadsheet(). In the target architecture, all five identity/security tables are CENTRAL and must be read from the configured central workbook only.

getCurrentUserContext_() caches the resolved user context in the execution global AUTH_CONTEXT_CACHE_, keyed by auth token or active Google identity. apiDispatch() resets this cache before and after dispatch. The future database context must remain separate from this authentication cache; it must not be stored as a global mutable current-project selector or returned to the client.

assertProjectAssignment_() checks the authenticated context's central assignment list, with an Administrator shortcut. The shortcut can bypass assignment membership but must never bypass registry lifecycle checks, schema verification, database binding or explicit operation scope. The project resolver must reject non-ACTIVE, stale-verified, mismatched, or journal-inconsistent registry entries even for Administrators unless a separate privileged lifecycle operation explicitly allows inspection.

### 26.2 Authorization-before-project-resolution sequence

Target sequence for ordinary project operations:
1. Resolve trusted central configuration and open CENTRAL only.
2. Authenticate the caller against central Users/Auth tables and resolve Role_Permissions.
3. Check module/action permission and central Project_Assignments (or approved Administrator policy).
4. Validate the requested Project_ID as a business identifier, not as a storage locator.
5. Read the matching Project_Database_Registry row from CENTRAL.
6. Verify registry ACTIVE state, current successful verification, exact Project_ID/database binding, expected manifest/version and successful matching operation-journal state.
7. Only then open the registered project Spreadsheet_ID server-side and create an immutable request-scoped ProjectDatabaseContext.
8. Verify required local metadata binding before performing table operations.
9. Audit the operation centrally and write local outbox events for project mutations as specified in MDB02.
10. Discard the request context after the call; never serialize it to the browser.

No ordinary endpoint may accept a client-supplied Spreadsheet_ID or infer the target from active spreadsheet/container state. Explicit restore/backup lifecycle source and destination identifiers are separate typed inputs with distinct privileged authorization and journal controls.

### 26.3 Generic database adapter implications

Current Database.gs exposes tab-name-only helpers: getTableRecords_(), insertRecord_(), insertRecords_(), updateRecordById_(), deleteRecordById_(), deleteRecordsByIds_(), batchUpdateRecordsById_(), findRecordRowById_() and generateNextId_(). They all ultimately resolve the same active workbook. Their signatures do not express data owner, database identity, project binding or operation ID.

Target access-layer contract:
- All generic storage operations receive an explicit immutable context and a logical table key; callers cannot choose arbitrary spreadsheet IDs.
- Table ownership is checked against a closed manifest (CENTRAL vs PROJECT). A PROJECT context cannot access CENTRAL-only tables and vice versa.
- Project-local record lookup is scoped to the already-authorized project context. The project identity is implicit in the context but must still validate each row's Project_ID where the table contract requires it.
- Cross-database identity uses Project_ID + Entity_Type + Record_ID; do not assume local Record_ID uniqueness across workbooks.
- ID generation is context-scoped. Central IDs are centrally allocated; local entity IDs may be unique within a project DB, with cross-project references always using the composite identity.
- Physical row indexes remain server-only adapter details and never leave API projections.
- No fallback to getActiveSpreadsheet is permitted, including helper defaults.

### 26.4 Cache and lock contracts

- Existing ScriptCache keys table:<tabName> collide when two project workbooks contain the same cacheable table name. The target key must include an unambiguous database identity and schema/cache version, e.g. db:<Database_ID>:schema:<Manifest_Hash>:table:<Table_Key>. Invalidation must use the exact same key. Sensitive identity/session/assignment tables remain uncached unless a separately reviewed short-lived design proves safe.
- Existing LockService.getScriptLock() serializes writes across the entire Apps Script project. It can become a portfolio-wide bottleneck when many independent project databases are used. MDB03 defines the required lock scopes but does not prescribe per-project locking until concurrency, ID allocation, central journal/outbox and quota behavior are designed together.
- Locks are not transactions. A script lock cannot make a sequence of writes to CENTRAL and PROJECT atomic. Cross-database writes require the MDB02 operation journal/outbox state machine and reconciliation.
- Existing ID allocation scans table rows and increments the maximum. It is safe only when the surrounding operation holds the relevant lock and the identifier namespace is scoped correctly. Do not use this scanning allocator as a global cross-database allocator.

## 27. Cross-project reads and lifecycle operation trace — 2026-12-24

### 27.1 Current portfolio read pattern

apiGetPortfolioData() currently reads Projects, Milestones, Risks, Issues, Deliverables, Module, Activity and Task datasets from the same active workbook, then filters visible projects by the authenticated assignment list and calculates per-project progress. In the target, the first five central/portfolio records are not interchangeable with project-local execution data. The API must:
- obtain visible project metadata from CENTRAL;
- apply central assignment/role filtering before any project workbook is opened;
- resolve each eligible project's ACTIVE registry binding independently;
- read only that project's project-local records;
- calculate per-project progress and project health using that local source;
- report unavailable/partial project sources distinctly, with coverage and watermarks;
- calculate portfolio aggregates only when completeness policy allows it; never treat an unavailable project as zero or silently omit it.

The current implementation preloads project-local tables for all projects before filtering visible IDs. This is valid only in the present single-workbook model and must not be copied into the target design.

### 27.2 Current Project Register read pattern

apiGetProjectRegisterData() currently preloads Module, Activity and Task records for the whole workbook before iterating central Projects. It then filters project visibility and checks WBS permission per project. In a multi-DB target, this order is unsafe as an architecture pattern: it would imply reading all project-local sources before determining which project databases the caller may access. Target order is central page permission → central visible Projects/assignments → per-project WBS permission → registry validation → project DB open → local progress calculation.

### 27.3 Current project overview read pattern

apiGetProjectOverviewData(projectId) performs assertPermission_('Projects','view',projectId) and composite-source permission checks before reading Project, Module, Activity, Task, Deliverables, Risks, Issues, Milestones, Weekly_Reports and optionally Approvals. This provides a useful authorization-first pattern for the target, but all reads currently still resolve the same active workbook. Target must split the central Project row from local execution/control records, with the central summary projection treated as derived and freshness-qualified. Approvals is project-local under MDB02 and must be read only when the caller has the additional Approvals.view permission.

### 27.4 Project creation and update boundaries

Current apiCreateProjectLocked_() checks Projects.create and then writes the central Projects row, creator Project_Assignments row and Audit_Logs sequentially under a shared script lock. It does not provision a project spreadsheet. The target Save Project workflow must be implemented under MDB04 with an idempotency key, central operation journal, registry reservation, exact project-role manifest initialization, verification, registry activation and recovery. The present sequential three-row create path is not an acceptable substitute for provisioning.

Current apiUpdateProjectLocked_() checks Projects.edit assignment, updates the Projects row and may recalculate project WBS progress, capture a baseline and write audit records. In the target, metadata-only updates remain CENTRAL. Any progress policy change requiring local recalculation/baseline must be a coordinated central-plus-project operation with explicit local context, journal/outbox, and unknown-state reconciliation. apiArchiveProjectLocked_() currently checks child WBS rows in the same workbook and updates only central project archive/status plus central audit; in the target, it must inspect local child records in the bound project DB before central lifecycle change. Archive/restore cannot silently cascade or proceed on an unavailable project DB.

### 27.5 Privileged lifecycle operations

Current backup, restore, schema repair, integrity verification and Start Fresh functions use the active workbook for the target, while restore accepts a separate source Spreadsheet_ID. The target design must use a typed lifecycle descriptor containing operation ID, authorized actor/execution purpose, explicit source binding (if applicable), explicit destination binding, expected project/database identity, manifest/version, backup evidence, preflight result, lock/journal state and final verification outcome. Source and destination cannot be interchanged. Restore source ID is not a general-purpose routing parameter. Start Fresh and schema repair remain separately governed, destructive/repair-gated actions; MDB03 does not authorize their invocation.

### 27.6 Current audit log limitation

writeAuditLog_() writes Audit_ID, Timestamp, User_Email, User_Name, Action, Module_Name, Record_ID, Previous_Value, Updated_Value and Reason_For_Change to the active workbook's Audit_Logs. It has no Project_ID, Database_ID, Operation_ID or entity type field in the current source schema. The accepted MDB02 central Audit_Logs extension and write-ahead journal must preserve legacy rows while recording project/database/event identity for new operations. Audit_ID allocation must be central and serialized; local record references must use composite identity.


## 28. Mixed-scope escalation, snapshot, publication and digest trace — 2026-12-24

### 28.1 Escalations

Current PmoEscalations.gs stores Escalations and Escalation_Project_Links through one active workbook. apiGetEscalationsDataLocked_ first checks role/project permissions and composite source permissions, then reads the central Projects-like source for visible IDs, reads all escalation links and all escalation rows, and filters returned rows by visibility. The target must not open all project DBs or read project escalation rows before per-project authorization. Portfolio Escalations and Escalation_Project_Links belong CENTRAL; PROJECT Escalations belong only in the owning project DB. Retrieval must combine central portfolio rows with only authorized project rows, and must preserve partial source status.

Current apiUpsertEscalationItemLocked_ distinguishes Scope_Type PROJECT vs PORTFOLIO and validates authority/assignment before writing, which is a useful domain rule. However, it currently writes the parent escalation and link rows through direct Sheet operations in one workbook, then writes audit. Its rollback attempts to restore parent and link rows, but this is not a cross-spreadsheet transaction. The target must route PORTFOLIO parent + links to CENTRAL and PROJECT parent to the exact PROJECT DB, use central operation journal and local outbox for cross-context events, and reconcile UNKNOWN states instead of assuming rollback across files. Existing random/time-derived Escalation_IDs need a context-appropriate collision-safe allocator; the accepted composite identity applies to local records.

readPhase18RowsSafe_ and readPhase18LinksSafe_ call ensure helpers as part of reading. This can create or migrate tabs during a read. In the target, initialization belongs only to provisioning/schema lifecycle; missing required tables in an ACTIVE database must produce an integrity error, not silently create tabs.

### 28.2 PMO snapshots

Current PmoSnapshots.gs stores all snapshots in one active workbook and computes snapshot metrics by calling executive dashboard, alerts, schedule risk and escalation APIs. The existing scope guard distinguishes PORTFOLIO snapshots (global viewer) from project snapshots. The target stores project-specific snapshot records locally and portfolio-derived snapshots centrally. A project snapshot must resolve one exact project source; a portfolio snapshot must fan out only to eligible ACTIVE registry bindings and record Source_Coverage_JSON, Source_Watermarks_JSON, Completeness_Status and Calculation_Version.

Current readPhase19RowsSafe_ also calls ensurePhase19Sheet_ during read, so read/list is not pure. Separate schema initialization from read. Current computePhase19CurrentMetrics_ invokes multiple APIs in the same execution and assumes their return shape; the target must pass explicit request contexts, prevent nested APIs from re-resolving a different project, and propagate source-unavailable/partial states rather than substituting zeros or portfolio metrics for a missing project.

### 28.3 Client presentation generation and public retrieval

Current ClientPresentation.gs uses getActiveSpreadsheet() for Client_Presentations and reads/writes Script Properties for generation configuration. apiGenerateClientPresentation performs role, permission and source permission checks, resolves the requested Project, loads WBS and control data, builds an AI fact packet, invokes generateAiSlideDeckWithGemini_(), appends the full deck payload with a raw 32-hex Share_Token, writes audit and returns the raw token/share URL. The external generation call is an independent provider/API dependency; no paid provider, billing or usage is authorized under the zero-cost programme constraint. Any future generation call must be gated on confirmed free-tier availability and user-approved data disclosure; no credentials or payload should be sent to an unapproved provider.

Target presentation generation reads only the authorized project DB for payload facts, writes Client_Presentations payload locally, and writes a publication record to CENTRAL containing token hash (not raw token), project/deck binding, publication/revocation/expiry and minimal routing metadata. New token generation follows the accepted MDB02 64-hex design; raw token is returned once, not persisted in Share_Token or logs. The public apiGetPublishedClientDeckByToken endpoint currently accepts only 32-hex tokens and searches raw Share_Token in the active workbook. Target public resolution must validate the token format, hash it, locate exactly one active publication in CENTRAL, verify publication/revocation/expiry and registry binding, then open only the bound PROJECT DB and fetch the exact Deck_ID. It must not scan project DBs or fall back to arbitrary active workbook. Legacy 32-hex tokens need a controlled migration/reconciliation path, not silent dual-format search.

### 28.4 Digest configuration, scheduler and dispatch ledger

Current PmoDigestTriggers.gs keeps one PHASE17_DIGEST_SCHEDULE_CONFIG object in Script Properties, including one projectId, and installs a time-driven trigger. Target configuration is central per Project_ID plus optional PORTFOLIO config, with one bounded central scheduler; Script Properties may retain only deployment/global trigger metadata. Scheduled execution requires a dedicated internal execution descriptor and must revalidate each project's registry binding independently.

Current DigestDispatchLedger.gs stores PMO_Digest_Dispatches through getMasterSpreadsheet_(), uses a script-wide lock, and ensurePmoDigestLedgerSheetLocked_ creates the ledger if absent. Stale PENDING transitions to UNKNOWN. Dispatch reserves a request key, marks send started, calls MailApp/GmailApp, then marks SENT; uncertain provider outcomes become UNKNOWN and are not blindly resent. These are valuable safeguards and must be retained in the central ledger. The target should use the accepted status vocabulary RESERVED/READY, SENDING, SENT, FAILED, UNKNOWN, with at-most-once default; provider success cannot prove exactly-once delivery. Ledger list/read operations must not initialize missing tables or mutate stale state without explicit reconciliation policy. Dispatch ledger and digest configuration are CENTRAL; project data for digest content is read through authorized project contexts.

### 28.5 Cross-context nested API calls

Escalation and snapshot code currently calls other public API functions internally (alerts, schedule risk, executive dashboard, escalation retrieval). In the target, internal composition must pass the same immutable request execution context and an explicit set of authorized project contexts. It must not re-enter public API wrappers in a way that independently reads browser globals, re-authenticates under a different token state, or resolves a different workbook. Define internal service functions that accept typed context and return source-completeness metadata. Public API wrappers remain responsible for authentication and request validation.


## 29. Request sequence contracts and failure/unknown-state matrix — 2026-12-24

### 29.1 Authenticated project read sequence

```mermaid
sequenceDiagram
    participant UI as Browser
    participant API as API Dispatcher
    participant AUTH as CENTRAL Identity
    participant REG as CENTRAL Registry
    participant DB as PROJECT Database
    UI->>API: API name + Project_ID + session token
    API->>AUTH: Validate session, user, role permissions
    AUTH-->>API: Authenticated context
    API->>AUTH: Check action permission and Project_Assignments
    AUTH-->>API: Authorized project scope
    API->>REG: Resolve Project_ID binding
    REG-->>API: ACTIVE registry + successful verification + journal
    API->>DB: Open server-resolved Spreadsheet_ID
    DB-->>API: Verify Project_Database_Metadata and manifest
    API->>DB: Read requested project tables
    DB-->>API: Project data
    API-->>UI: Sanitized result (no DB handle or selector)
```

### 29.2 Project mutation sequence

```mermaid
sequenceDiagram
    participant UI as Browser
    participant API as API Dispatcher
    participant C as CENTRAL
    participant P as PROJECT
    UI->>API: Mutation + Project_ID + session
    API->>C: Authenticate and authorize assignment/action
    API->>C: Reserve Operation_ID and append write-ahead intent
    API->>C: Validate registry binding
    API->>P: Open exact project DB and verify metadata
    API->>P: Append PREPARED outbox event
    API->>P: Apply idempotent project mutation
    API->>P: Mark outbox COMMITTED
    API->>C: Idempotently ingest event and complete journal
    API-->>UI: Success only after required state verified
    Note over C,P: Any uncertain cross-file result remains UNKNOWN / RECONCILIATION_REQUIRED
```

### 29.3 Portfolio aggregation sequence

```mermaid
sequenceDiagram
    participant UI as Browser
    participant API as Portfolio API
    participant C as CENTRAL
    participant P as Project DBs
    UI->>API: Portfolio request
    API->>C: Authenticate, permissions, visible Projects and assignments
    C-->>API: Authorized Project_ID set
    loop Each eligible Project_ID (bounded)
        API->>C: Validate ACTIVE registry and verification
        C-->>API: Exact binding
        API->>P: Read that project's approved source tables
        P-->>API: Data or explicit source failure
    end
    API->>API: Calculate coverage, watermarks and completeness
    API-->>UI: Portfolio result with partial/unavailable indicators
```

### 29.4 Failure and recovery matrix

| Failure condition | Required behavior | Prohibited behavior |
|---|---|---|
| Central DB ID missing, invalid or inaccessible | Fail closed before identity or project access; surface central configuration failure. | Active spreadsheet fallback or guess another workbook. |
| Authentication/session invalid or user inactive | Deny before registry lookup or project open. | Open project DB to discover identity or assignment. |
| Permission or assignment denied | Deny before registry lookup/project open; log central denial according to policy. | Treat client Project_ID as proof of assignment. |
| Project absent from central Projects | Return not found; do not resolve a project file. | Search Drive or other project DBs by name. |
| Registry row missing/duplicate/inactive/stale/unverified | Return non-active/unavailable lifecycle state; allow only a separately authorized lifecycle diagnostic. | Open file or promote registry automatically. |
| Registry binding mismatches Project_ID, Database_ID, manifest or journal | Quarantine routing; require reconciliation. | Choose first matching row or retry against another file. |
| Project file inaccessible/deleted/trashed | Mark source unavailable/needs reconciliation; preserve central records and operation evidence. | Create replacement DB silently or mark project Active. |
| Local metadata Project_ID/Database_ID mismatch | Fail closed and mark integrity/reconciliation issue. | Trust registry alone without local binding verification. |
| Required table/header/manifest mismatch | Fail closed for normal writes; report schema-integrity error. | Create missing tabs during ordinary reads or partially continue. |
| Same local Record_ID exists in another project DB | Resolve only inside exact authorized project context using composite identity. | Search across projects or treat local IDs as globally unique. |
| Cache hit belongs to different DB or manifest | Reject key design; use database + manifest namespacing and exact invalidation. | Reuse table-only ScriptCache entry. |
| Cross-file write succeeds locally but central acknowledgement fails | Keep outbox/journal UNKNOWN or RECONCILIATION_REQUIRED; inspect before retry. | Claim atomic rollback or blindly replay. |
| Central intent written but project mutation never starts | Reconcile operation to ABORTED/FAILED only with evidence; preserve audit history. | Delete journal evidence or leave project selectable as Active if provisioning. |
| Project mutation succeeds but local outbox commit fails | Treat as uncertain; read back exact operation/record and reconcile. | Repeat mutation based only on timeout. |
| Portfolio source unavailable or verification stale | Return partial/incomplete status and source coverage; exclude from complete aggregate only under declared policy. | Convert missing source to zero or silently omit it. |
| Public token invalid/expired/revoked/ambiguous | Return generic not-found/invalid response; no DB scan. | Reveal whether a Project_ID or deck exists. |
| Email send result uncertain | Keep UNKNOWN; reconcile provider evidence; at-most-once default. | Automatically resend. |
| Backup/restore source and destination ambiguous | Stop before mutation; require explicit typed lifecycle descriptors and preflight. | Treat sourceSpreadsheetId as project target. |
| Audit write fails after business write | Record partial/unknown outcome and require reconciliation; do not claim full success. | Hide audit failure or blindly repeat business mutation. |

### 29.5 Context and ownership invariants

1. Exactly one configured CENTRAL context exists for the deployment.
2. A PROJECT context is created only by the trusted resolver after authorization and registry verification.
3. A PROJECT context is immutable and bound to one Project_ID, Database_ID, Spreadsheet_ID, manifest hash and verification generation.
4. No public API argument can instantiate or override the context.
5. A central context cannot write project-local tables; a project context cannot write central-only tables.
6. Cross-context operations name each required context explicitly and carry one Operation_ID.
7. Request contexts are execution-local and are never serialized, cached across requests or persisted as client state.
8. A failed registry or local metadata check prevents ordinary project reads and writes.
9. An Administrator bypasses project assignment membership only where current policy permits; never bypasses database integrity/lifecycle checks.
10. Portfolio aggregation is bounded and completeness-aware; it is not an unbounded fan-out.

### 29.6 Open decisions deliberately deferred

- Exact lock topology (script lock, document lock, per-project coordination or hybrid) requires quota/concurrency evidence and must not be selected from intuition alone.
- Exact cache TTLs and invalidation triggers require endpoint freshness classification and test evidence.
- Portfolio fan-out concurrency/batch size requires Apps Script execution and Sheets read/write quota measurements under representative test-copy loads.
- Trigger cadence and maximum projects per run require bounded scheduler design and measured execution-time budgets.
- Retry policy for provider APIs and spreadsheet service transient errors must be classified by idempotency and outcome certainty.
- No numeric throughput, quota headroom, latency or concurrency claim is made in MDB03. These are MDB06 design and MDB08 runtime evidence gates.


## 30. Project controls and WBS mutation boundary trace — 2026-12-24

### 30.1 Project Controls Registry

apiGetProjectControlRegistry(projectId, registryKey) resolves a closed registry configuration, requires Project_ID, calls assertPermission_(module,'view',projectId), then reads the configured control table plus Module and Activity lookup rows. This is an authorization-before-read pattern at the API level. In the target, all three reads must use the same exact authorized ProjectDatabaseContext; the registry key must map to a closed PROJECT manifest entry and never to a caller-supplied tab name.

Project Controls mutation helpers carry projectId, registryKey, recordId, completed stages and actor context. Their partial-failure response attempts a central Audit_Logs write after a mutation failure. In the target, the business record mutation is local, while the audit event is central and linked by Operation_ID; if the central audit/journal acknowledgement fails, outcome is UNKNOWN/RECONCILIATION_REQUIRED rather than a successful local rollback assumption.

WBS reference validation currently resolves Module/Activity rows with global findRecordRowById_ and then validates Project_ID and parent relationships. In the target, these lookups must be performed within the already resolved project database; composite cross-project identity prevents a same-ID record in another workbook from being considered.

### 30.2 WBS save ordering

apiSaveMainWbsLocked_ currently attempts to read an existing Module by Main_WBS_ID before calling assertPrivilegedWbsRole_(payload.Project_ID,...). In the current single-workbook arrangement this is a read-before-authorization ordering weakness (although the API does not return the record before the guard). The target must validate the requested Project_ID and caller permission/assignment centrally before registry lookup or project DB open, then load the existing row only inside the authorized project context and confirm its Project_ID/parent ownership. Do not preserve this pre-guard lookup order.

Other WBS mutations use a mixture of assertPrivilegedWbsRole_, assertScheduleActivityPermission_, assertRecordProjectOwnership_ and module-specific guards. MDB03 must ensure every mutation follows one consistent boundary: central authentication/permission/assignment → trusted project resolver → local record lookup/ownership → local mutation → local outbox + central journal/audit. A payload Project_ID is a requested scope, not evidence that the referenced row belongs to that project.

### 30.3 Progress engine central/local split

recalculateProjectProgressEngine_(projectId) currently reads the Projects row, Module, Activity and Task records through the same active-workbook helper, recalculates parent progress, writes parent Module/Activity progress and then updates Projects.Overall_Planned_Progress and Projects.Overall_Actual_Progress.

Under the accepted MDB02 allocation, Module/Activity/Task and Progress_Updates are PROJECT-local, while Projects is CENTRAL and the two overall progress fields are derived central projections with provenance fields. The target therefore cannot simply run the current engine with a project workbook as its active context: its Projects read/write would hit the wrong database or fail due to missing Projects tab. Split the calculation into (a) read central project configuration and progress policy, (b) calculate and persist local hierarchy rollups within PROJECT context, and (c) publish the derived central project summary with source Database_ID, As_Of, watermark, completeness and calculation version. Coordinate stages through Operation_ID and outbox/journal; a local rollup success with central summary failure is a partial/unknown state that must be reconciled. Read-only progress projections must also use the central project configuration plus the exact local WBS dataset.

### 30.4 WBS archive/delete and baseline dependencies

WBS archive/delete paths check parent/child/dependency/progress-log blockers and then write local record, audit, and progress rollup. In the target, all blocker checks and hierarchy rollups belong in the same authorized PROJECT DB, while audit is central. Project_Baselines are also project-local, so baseline capture stays local; only the central project summary projection is updated from verified local progress. A project archive operation is a cross-context lifecycle action and must not infer children from a central Projects row alone.

### 30.5 Cross-project identifier and audit consequences

Existing WBS IDs such as MOD-xxx, ACT-xxx and Task/activity identifiers are generated by scanning the active table. After separation, two project databases can legitimately contain the same local ID. Any portfolio event, central audit reference, escalation link, snapshot provenance or external relation that names a local WBS record must carry Project_ID + Entity_Type + Record_ID. Never attempt global lookup by local Record_ID alone.


## 31. Privileged lifecycle and schema-operation trace — 2026-12-24

### 31.1 Backup semantics

apiCreateDatabaseBackupCopy() is Administrator-only, takes a script-wide lock, copies the active workbook through Drive, then reopens the copy and compares tab count, tab order/names, row/column dimensions and row-1 headers. It does not compare every cell value or formula. Its result is accurately a structural verification, not a complete content-integrity verification. A failed verification preserves the copy ID and warns not to retry blindly. Target lifecycle must distinguish structural verification from complete content/workbook verification as accepted in the cross-branch architecture reference. Backup source must be an explicit CENTRAL or PROJECT context, and backup manifest must identify database/project binding and verification depth.

### 31.2 Restore source and destination

apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId) and apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId) open the caller-supplied source ID, while destination is implicitly getMasterSpreadsheet_(). The server checks Administrator authority and rejects source=destination. Restore runs a read-only preflight, creates and structurally verifies a full destination backup, persists an independent Script Properties journal, writes Audit_Logs start/table/completion events, replaces rows table-by-table, reads back headers and all restored cell values, and records uncertain partial outcomes with explicit DO NOT RETRY guidance.

The restore endpoint has no independent server-side confirmation token/second approval argument; the UI confirmation is not a substitute for server enforcement. This remains a lifecycle control gap from MDB01. The sourceSpreadsheetId is a restore source, not a project DB route. Target restore must use explicit typed source and destination bindings, ensure both are authorized for the operation, prevent CENTRAL/PROJECT role mismatch, use an operation journal and destination backup, and require server-enforced confirmation/approval according to the later lifecycle package. An uncertain outcome remains UNKNOWN and is reconciled from journal + backup + destination read-back; no blind retry.

### 31.3 Start Fresh

apiStartFreshDatabase() is Administrator-only and checks exact confirmation text, obtains a ScriptLock, uses the full 30-tab V8 manifest, rejects unclassified tabs, validates headers, preserves Users/Auth_Credentials, revokes sessions, retains only authentication LOGIN audit rows, rebuilds Role_Permissions, makes a Drive backup and then clears data rows. However PMS_DATABASE_START_FRESH_ENABLED_ is currently true despite UI and comment text stating it is disabled pending final live-database acceptance. The endpoint is allowlisted. This is a confirmed source/configuration mismatch and high-risk release gate, not an instruction to invoke it. It is designed for the old single workbook and must not be mapped to ordinary per-project database creation. MDB03 does not authorize execution or source change. Future target lifecycle must explicitly scope reset to one named database, require verified backup and explicit approval, and never reset CENTRAL through a project-level operation.

### 31.4 Schema repair

apiRepairDatabaseSchemaV8() is Administrator-only, requires exact confirmation text, obtains ScriptLock, plans repair against the full V8 manifest, blocks ambiguous/duplicate/blank/unexpected/out-of-order headers and security-critical missing/empty tabs, creates a backup and verifies it structurally before mutation, journals progress and rechecks headers. But PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ is currently true despite comments stating hard gate pending final live acceptance. The endpoint is allowlisted. It defaults to active workbook, and the repair planner creates missing non-security required tabs and initializes empty non-security tabs. It is a schema lifecycle operation, not normal database routing or ordinary read behavior. No invocation is authorized by this audit. Target repair must receive explicit typed target context and use a role-specific CENTRAL/PROJECT manifest; it must not apply the legacy full 30-tab manifest indiscriminately to either database role.

### 31.5 Schema migration naming and preflight

apiMigrateDatabaseSchemaV7() is an Administrator-only legacy-named operation requiring exact text MIGRATE SCHEMA V7. It uses the active workbook, checks only three ancillary tabs, creates a Drive copy and a Script Properties journal, mutates headers/tabs and writes audit events. Its target-version label is V7 and is incompatible with the accepted V8-only target. Do not treat this endpoint or its confirmation text as a supported multi-database migration target. It must be disabled/retired or explicitly excluded by the later lifecycle/security review; no V7 target is introduced.

DatabaseSchema.gs provides a read-only migration preflight for a narrowly defined set of header additions. READY_FOR_STAGING_ONLY is explicitly not live authorization. The full repair planner is manifest-wide, but actual production repair remains gated by the enabled-flag mismatch above. The read-only schema audit reads only the active workbook and reports full V8 tab/header structure; it is evidence collection, not a resolver and not migration approval.

### 31.6 Integrity verification and operation history

apiVerifyDatabaseIntegrity() is Administrator-only and scans primary-key columns across the 30-tab V8 manifest for blank/duplicate keys. It is read-only with respect to spreadsheet cells, but appends a lifecycle-history event in Script Properties. It does not validate full header order, cross-table foreign keys, Project_ID ownership, cross-database composite identities, registry consistency, central/project role separation or journal/outbox reconciliation. Its success is therefore a limited identifier check, not complete database integrity certification.

appendDatabaseLifecycleHistory_ stores at most the latest 15 compact events in one Script Properties value, with a bounded field allowlist and best-effort actor email. It is script-wide, not database-scoped, has no project/database binding or durable append-only guarantee, and may lose older entries as the list rolls over. This history is useful supplementary telemetry but cannot replace the accepted central Database_Operation_Journal and durable project outbox/audit evidence. Lifecycle history read is admin-only and does not mutate.

### 31.7 Lifecycle target contract

Every future lifecycle endpoint must name its target database role and binding explicitly, resolve that binding server-side from trusted central configuration/registry, check operation-specific authority before opening it, and persist operation intent before mutation. Restore additionally has a separately authorized source descriptor. Backup records verification depth. Repair/migration use the exact role-specific manifest and read-only preflight. Start Fresh is not a routine project DB provisioning operation. All uncertain states block retry until evidence-based reconciliation. MDB03 does not execute or enable any lifecycle action.


## 32. User administration and identity lifecycle call graph

### 32.1 Central identity boundary

The current authentication and administration model is single-workbook and implicitly central in the target architecture:

- getCurrentUserContextUncached_() resolves a bearer token through findValidAuthSession_(), then loads the associated Users row and verifies Is_Active. Google OAuth sessions additionally require the session identity email to match the current Users email; Administrator status also requires the email to be present in the Script Properties trusted-admin allowlist.
- Without a bearer token, the resolver falls back to Session.getActiveUser().getEmail() and matches an active Users row. It does not substitute the effective/deploying user as the user identity.
- buildAuthenticatedUserContext_() reads Role_Permissions and Project_Assignments. The assignment-read exception is caught and logged, and the user context is still returned with an empty assignment list. This fails closed for ordinary project-scoped access, but it can conceal a central assignment-store outage as an apparently valid user with no projects. Target behavior should distinguish ASSIGNMENTS_UNAVAILABLE from a genuinely empty assignment set and deny project operations.
- isGlobalViewer is currently derived from trusted Administrator status. The Administrator shortcut in assertProjectAssignment_() is an assignment bypass only; in the multi-database design it must never bypass registry ACTIVE/current-verification/journal checks.
- Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, Projects, and Audit_Logs are all read/written through active-workbook helpers or direct active-workbook access. They must resolve from CENTRAL only after the central control-plane bootstrap is available.

### 32.2 User administration operations

The following private API methods are wrapped by the dashboard dispatcher and also receive direct-call authentication wrappers. Their locked implementations perform operation-specific permission checks before their first target-table reads/writes:

| Operation | Authorization | Ordered effects / target |
|---|---|---|
| Create user | Users_Admin:create | Ensure auth tabs; check username/email uniqueness; validate assigned Project_ID values against central Projects; insert Users; optionally update trusted-admin Script Property or create credential; synchronize Project_Assignments; write audit. |
| Update user | Administrator | Load Users target; ensure auth tabs; validate new assignments/email/role; update profile; possibly disable password credential; revoke sessions on role/email change; update trusted-admin Script Property; synchronize legacy and normalized assignments; write audit. |
| Reset password | Administrator | Load user/credential; replace salt/hash and reset lockout counters; revoke sessions; write audit. |
| Delete user | Administrator | Exact User_ID confirmation; protect last active trusted Administrator; intent audit; delete sessions, credentials, assignments and Users row; update trusted-admin Script Property; completion audit. Historical Audit_Logs rows are retained. |
| Activate/deactivate | Users_Admin:edit | Load target; protect self/last trusted Administrator; update Users.Is_Active; revoke sessions on deactivation; update trusted-admin Script Property for Administrator; write audit. |

The public wrappers acquire a ScriptLock through withUserAdminMutationLock_; this serializes user-administration calls within the script but does not make their multiple Sheets writes atomic. runUserAdminMutationStep_() records completed stages in request memory. If a write-stage failure occurs, userAdminMutationFailureResult_() attempts a best-effort Audit_Logs event with outcome UNCERTAIN; it does not create a durable operation-journal row, guarantee read-back of every affected table, or automatically reconcile the partial state. A failed audit write can leave the result uncertain without durable evidence.

### 32.3 Identity lifecycle risks and target requirements

1. ensureHybridAuthTables_() can create or extend Auth_Credentials and Auth_Sessions during login or user administration. Schema mutation must not occur as a side effect of authentication or ordinary requests. Central initialization/migration must own these structures.
2. User create/update validates assigned Project_ID against the Projects register only. It does not check a project database registry, provisioning state, schema verification, or journal outcome. In the target, assignments may reference only an eligible central Project record and must not make a PENDING/FAILED/NEEDS_RECONCILIATION project selectable.
3. syncUserProjectAssignments_() updates existing rows and inserts missing rows in multiple writes. The script lock protects ID generation/interleaving only; a mid-operation failure can leave mixed active/inactive assignments. Target must use central journal intent, idempotent desired-state reconciliation, uniqueness constraints and verified read-back.
4. Trusted Administrator emails are maintained separately in Script Properties. Users profile and trusted allowlist updates are separate effects and can diverge after partial failure. The target must define one authoritative policy source and a controlled, auditable synchronization/rotation path; no client can edit the trusted allowlist.
5. Deleting a user physically deletes the user profile, credentials, sessions and assignments. Historical audit events are retained, but the operation is not a transaction. Target must preserve immutable actor identity in audit/journal records even when the Users row is later deleted, and reconcile all dependent central access records before reporting success.
6. Session revocation loops through matching rows and updates them one at a time. Target must revoke central sessions centrally and verify that no active session remains before finalizing security-sensitive role/email/deactivation/delete changes.
7. Password hashing uses a custom HMAC-SHA256 iterative construction (AUTH_PBKDF2_ITERATIONS_ = 120000) with random per-credential salt; only the bearer-token hash is stored in Auth_Sessions. This is source evidence, not a cryptographic certification. Any future password-format change requires a separately reviewed compatibility and migration plan; never copy credentials into project databases.
8. Login endpoints are intentionally unauthenticated entrypoints. Password login ensures auth tabs, reads credentials/users, updates failed-attempt/lockout state, creates a session and writes login audit. Google login validates tokeninfo response audience, issuer, verified email and expiry, then creates a session and audit. Target central identity tables remain the only source; Google token validation is not a project database resolver.
9. The API authentication wrapper checks authenticated context before invoking allowlisted private APIs. The dispatcher also checks context and clears request globals in finally. Direct nested calls can re-enter wrapped APIs; internal target services should call private service functions with an explicit trusted request context rather than public API wrappers.

### 32.4 Required target sequence

CENTRAL bootstrap → validate bearer/Google identity → load active central user and trusted role policy → load central assignments (distinguish unavailable from empty) → authorize requested operation → for project-scoped work validate Project_ID and central registry/journal/verification → resolve project DB server-side → execute → central audit/journal + local outbox as applicable → read-back/reconcile → return success only for verified terminal state.

Authentication and user-administration operations remain CENTRAL-only and must never open a project workbook.

## 33. Project create, update and archive lifecycle trace

### 33.1 Create Project

apiCreateProject() acquires the shared WBS execution ScriptLock and delegates to apiCreateProjectLocked_(). The locked method authorizes Projects:create, validates progress-policy inputs and required Project_Name, allocates/checks Project_ID, constructs the Projects row, allocates a creator Assignment_ID, then performs sequential writes: Projects row, creator Project_Assignments row, primary CREATE_PROJECT audit. On failure it attempts read-back of the Project and assignment and writes a best-effort partial-failure audit; the original error is rethrown.

There is no request idempotency key, central Operation_ID, registry reservation, database creation, project-local V8 initialization, schema verification, Drive ACL verification or activation gate. Repeating a request after an uncertain write can encounter an existing Project_ID; a newly generated ID could create a second logical project if the caller retries as a new request. The current success response means the three single-workbook writes returned, not that a dedicated project database was provisioned.

Target: use the accepted MDB02 Save Project sequence: stable request key + normalized payload fingerprint; central reservation of Project_ID/Operation_ID/Project/registry/journal; exactly one database creation; exact PROJECT manifest initialization; read-back verification; ACTIVE only after matching registry, verification and SUCCEEDED journal; duplicate/timeout reconciliation without blind retry or speculative cleanup.

### 33.2 Update Project

apiUpdateProjectLocked_() authorizes Projects:edit for the requested Project_ID before reading the Projects row. It allowlists business fields and excludes direct progress overrides. If progress method or rollup basis changes, it separately requires WBS_Schedule:approve before the first write. It writes the Projects row, may recalculate WBS progress, may roll back the progress policy if rollup fails, captures a baseline for a policy change, and writes one or more audit events. Partial-failure helpers attempt to report persisted state.

In the target, ordinary project metadata remains CENTRAL. Project execution/WBS recalculation and baseline capture become PROJECT operations. A policy change spanning both contexts requires a central Operation_ID, explicit two-context orchestration, project-local event outbox, derived central summary publication and reconciliation. The current single-workbook rollback sequence must not be assumed atomic across separate spreadsheets. Update requests need stable operation identity to prevent duplicate baselines or repeated rollups after uncertain responses.

### 33.3 Archive / restore Project

apiArchiveProjectLocked_() checks Project_ID, then authorizes Projects:edit, loads the Projects row, and on archive refuses to proceed while active Module/Main_WBS, Activity/Sub_WBS or Task/Activities child records remain. It does not cascade or modify children. Restore derives the pre-archive Project_Status from audit history, rejects conflicting caller status, and requires an explicit status for legacy records where no recoverable status exists. It writes the Projects archive/status fields and then writes an audit event; write/audit failures produce best-effort partial-failure audit.

The current child scan reads all three shared tables then filters by Project_ID, which is not acceptable in a split architecture. Target archive must first authorize the project and validate its ACTIVE/current registry binding, open only that project's database, inspect its complete local child hierarchy and blockers, then coordinate central business status and local lifecycle state with one journal/outbox Operation_ID. Project_Status remains business status; registry state independently controls database availability. Restore must not reactivate a database merely because business Project_Status is restored.

## 34. Scheduled digest trigger and background identity trace

apiSaveDigestTriggerConfig() uses the shared WBS mutation lock. Its locked implementation requires authenticated Projects:view context and isPhase17Admin_(); the latter treats ctx.isGlobalViewer as administrator, and current context construction sets that flag only for trusted Administrators. A target project ID is checked for project permission, but the actual schedule is one script-wide PHASE17_DIGEST_SCHEDULE_CONFIG Script Properties object containing one projectId, recipient string, frequency, hour and trigger UID.

When enabled, the code creates a replacement trigger first, requires a unique UID, persists the replacement config, then attempts to delete old handler triggers. A config-save failure attempts to delete the new trigger; cleanup failures are returned as warnings. If audit fails after config persistence, the method reports CONFIG_SAVED_AUDIT_FAILED and explicitly requires inspection before retry. Trigger inventory is actor-scoped (ScriptApp.getProjectTriggers()), not proof of all triggers installed by every user.

runScheduledPmoDigestTrigger(e) requires an event trigger UID and verifies that a matching handler/UID is visible to the executing identity. The worker re-reads and validates Script Properties, ignores disabled/stale trigger events, builds the digest, then dispatches through the central ledger with a deterministic key SCHEDULED:<triggerUid>:<occurrence>. The worker synthesizes an audit context labelled scheduled-trigger; it has no browser bearer session or ordinary user assignment context. It calls the allowlisted digest builder internally, which is also subject to the installed API authentication wrapper. Whether Apps Script trigger identity satisfies that wrapper must be verified in a non-production runtime rehearsal; source inspection alone cannot prove successful scheduled execution.

Target requirements: central per-project and optional portfolio configurations; one bounded central scheduler; immutable trusted scheduled-job descriptor and service identity; revalidate each selected project registry before opening; explicit bounded fan-out; no browser session assumption; internal service calls receive typed context without re-entering public API wrappers; central dispatch ledger retains UNKNOWN/no-blind-resend semantics; trigger replacement/config/audit cleanup is journaled and reconcilable; actor-scoped trigger inventory is labelled accurately.

## 35. MDB03 endpoint and mutation ordering conclusions

- User administration and authentication are CENTRAL-only. Project assignment writes are central authorization records; they are not Drive sharing grants.
- Project creation is a cross-lifecycle orchestration in the target, not a simple central row insert. It must provision and verify one project database before activation.
- Project metadata update is CENTRAL; WBS/progress/baseline execution is PROJECT; coordinated changes require explicit journal/outbox handling.
- Project archive/restore is CROSS: central business status plus project-local child-state validation. Registry lifecycle remains separate.
- Scheduled digest execution is a trusted background CROSS operation with no browser session. It must use a dedicated internal descriptor and bounded registry-validated project contexts.
- No source or test files were changed; no tests were run; no spreadsheet, Drive, trigger, login, user, project or lifecycle operation was executed. Sections 32–35 are source-level design evidence only. WP-MDB03 remains In Progress — Design Only.

## 36. Complete source storage-call inventory and role classification

The active branch contains 17 Apps Script .gs files. A source-wide scan confirms these current storage boundaries:

| Source file | Current storage behavior | Target role / treatment |
|---|---|---|
| Database.gs | getMasterSpreadsheet_() resolves the active spreadsheet; generic CRUD, ID generation and cache are table-name based. | Explicit immutable CENTRAL/PROJECT context and closed manifest; no active-workbook fallback. |
| Code.gs | Most APIs use generic helpers; specialized workflows also directly resolve the active workbook and mutate rows. | Classify each API CENTRAL, PROJECT or CROSS; remove active-workbook resolution from business paths. |
| Security.gs | Users, credentials, sessions, role permissions, assignments and audit use active-workbook helpers; auth ensure helper can create tabs. | CENTRAL-only. Authentication must not create/repair schema. |
| ProjectControlsRegistry.gs | Generic writes plus direct active-workbook row lookup. | PROJECT-only after authorization and registry verification. |
| PmoEscalations.gs | Direct active workbook; helpers can create Escalations and Escalation_Project_Links; reads/writes mix portfolio and project rows. | Portfolio parent/link CENTRAL; project records PROJECT; normal reads cannot create tabs. |
| PmoSnapshots.gs | Direct active workbook; ensure helper can create snapshot tabs; APIs combine scopes. | Project snapshots PROJECT; derived portfolio snapshots CENTRAL with provenance and watermarks. |
| DigestDispatchLedger.gs | Active workbook ledger; ensure helper creates tab; listing can change stale PENDING to UNKNOWN. | CENTRAL-only. Listing must be observational; state transition belongs to explicit reconciliation. |
| ClientPresentation.gs | Active workbook deck storage; helper can create Client_Presentations; generation config/API key in Script Properties; public retrieval reads active workbook. | Deck payload PROJECT; publication/token hash index CENTRAL. Reads cannot create tabs. |
| PmoDigestTriggers.gs | Script Properties holds one schedule config; ScriptApp trigger inventory/create/delete is script-wide and actor-scoped. | CENTRAL per-project/portfolio config and bounded scheduler with trusted internal job descriptor. |
| DatabaseSchema.gs | Default validation targets active workbook; template creator creates a blank spreadsheet and V8-like tabs. | Explicit role-specific manifest; template creation is not project provisioning. |
| DatabaseSchemaReadOnlyAudit.gs | Read-only audit targets active workbook. | Explicit typed target and role/binding in report. |
| DatabaseSchemaRepair.gs | V8 repair planner/executor targets active workbook; backup and journal use Drive/Script Properties. | Role-specific target, exact manifest and durable central journal; remain gated. |
| DatabaseSchemaMigration.gs | Migration adapter accepts caller spreadsheet context; legacy V7 endpoint remains in Code.gs. | V8-only role-specific migration; retire/exclude V7 endpoint. |
| DatabaseBackupIntegrity.gs | Backup integrity adapter; no direct SpreadsheetApp calls in this file. | Typed target and explicit verification depth. |
| DatabaseIntegrityVerification.gs | Active workbook; checks blank/duplicate primary keys. | Typed role-specific integrity checks covering manifest, relations, project binding, registry and outbox. |
| DatabaseManagementAudit.gs | Audit support; no direct spreadsheet access found. | Lifecycle evidence remains central and durable. |
| ProgressMeasurement.gs | No direct SpreadsheetApp or generic storage calls detected; calculation contract only. | Pure calculation service with validated data/context. |

### 36.1 Direct access classification

Existing openById calls in Code.gs are backup verification and administrator-selected restore-source handling, not project database resolution. SpreadsheetApp.create in DatabaseSchema.gs creates a blank template, not a project database provisioner. These lifecycle utilities must not be repurposed as the trusted project resolver.

Calls through getMasterSpreadsheet_() in ClientPresentation, ProjectControlsRegistry, PmoEscalations, PmoSnapshots, DigestDispatchLedger, schema audit/repair and generic Database helpers are ordinary or lifecycle paths that assume one active workbook. Project_ID or a client-supplied spreadsheet identifier is not a substitute for a trusted server-side context.

### 36.2 Cross-cutting infrastructure

- CacheService keys are table-name-only. CENTRAL and PROJECT tables with the same name would collide. Target key/invalidation must include Database_ID and manifest/schema/cache version.
- ScriptLock serializes calls within the script but is not a distributed transaction. Cross-spreadsheet coordination requires central operation journal and local outbox; lock topology must be measured.
- Script Properties and installable triggers are script-wide, not project routing or durable business records.
- ensure*Sheet()/ensure*Tables() helpers can create tabs during authentication or ordinary presentation/escalation/snapshot/digest reads. Schema creation belongs only to explicit provisioning/repair; ordinary reads/auth must fail clearly on missing schema.
- Physical row indexes remain server-only implementation details.

## 37. API surface, test evidence and remaining coverage gaps

### 37.1 API surface reconciliation

The current source has 114 declarations matching the api* naming convention; this includes private locked implementation helpers and is not the public endpoint count. The dispatcher allowlist contains 81 public private-API names. The dashboard invokes 78 API names directly; three allowlisted utility/compatibility APIs have no direct main-UI invocation: apiGetSystemReadinessStatus, apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth.

The dispatcher rejects unknown names, sets request token/context globals, requires authentication for non-login calls, invokes the allowlisted method and clears globals in finally. Installed authentication wrappers independently check context (with the intentional Google-login exception). Internal service-to-service calls can re-enter public wrappers; target internal services must accept typed trusted contexts instead.

### 37.2 Existing targeted test coverage

The current catalogue contains 35 test files. Relevant suites cover user-admin mutation locks/last-Administrator protection/session revocation/uncertain outcomes; canonical assignment precedence; dispatcher parity and authorization presence; aggregate source availability; client-presentation storage and public sanitization; digest dispatch, trigger replacement, idempotency and UNKNOWN/no-resend; snapshot scope; and Start Fresh recovery ordering.

These are targeted source/Node harness tests. This audit did not execute them. Their existence does not establish Apps Script runtime, Drive ACL, multi-spreadsheet behavior, trigger identity, Sheets concurrency or production migration correctness.

### 37.3 Required multi-database regression coverage

Before implementation exit, tests must cover:
1. Central-only authentication/security tables and no identity leakage into project DBs.
2. Explicit CENTRAL/PROJECT resolver contexts; reject absent, mutable, caller-supplied or cross-request context.
3. No active-spreadsheet fallback in ordinary business paths.
4. Same tab names across two project DBs cannot collide in cache/invalidation.
5. Registry ACTIVE/current verification/journal gate applies to Administrators too.
6. Assignment-store unavailable differs from empty; project access fails closed.
7. Project-local ID collisions are safe through composite Project_ID + Entity_Type + Record_ID.
8. Portfolio aggregation authorizes centrally before opening only eligible project DBs; unavailable sources never become zero.
9. Cross-context operation intent, local outbox, replay, UNKNOWN and reconciliation.
10. No schema creation in ordinary read/auth paths.
11. Escalation/snapshot ownership split and portfolio provenance.
12. Hash-only central presentation token index, expiry/revocation and no token leakage.
13. Digest trigger trusted identity, bounded registry revalidation and trigger inventory semantics.
14. Backup structural vs full-content verification and typed restore source/destination.
15. Role-specific V8 manifests, repair/migration gates and V7 endpoint exclusion.

### 37.4 Remaining audit work

Complete per-endpoint storage/authorization call graphs for WBS/schedule, progress/weekly reports, workload, procurement/financial, executive dashboard/alerts, exports, client publication and lifecycle compatibility. Reconcile every allowlisted endpoint with its table set, first authorization check, nested calls, write/audit/recovery sequence and relevant regression test. Then consolidate high/critical risks for the formal MDB03 exit review. MDB03 remains design-only.

## 38. WBS, progress, weekly-report and workload endpoint ordering trace

### 38.1 Authorization-before-lookup exceptions

The detailed endpoint trace identifies a repeated pattern in update handlers: the server looks up a record by caller-supplied record ID, and in some cases checks its Project_ID ownership, before authorizing the requested Project_ID and operation.

Affected paths include:
- apiSaveMainWbsLocked_: lookup Main_WBS_ID and ownership check precede assertPrivilegedWbsRole_().
- apiSaveSubWbsLocked_: lookup Sub_WBS_ID and ownership check precede assertPrivilegedWbsRole_().
- apiSaveActivityLocked_: lookup Activity_ID and ownership check precede assertScheduleActivityPermission_().
- apiSaveProgressLogLocked_: lookup Log_ID and inspect ownership/review state precede assertPermission_('Progress', ...).
- apiSaveWeeklyReportLocked_: lookup Report_ID and ownership precede Weekly_Reports permission.
- apiSaveTeamWorkloadAssignmentLocked_: lookup Assignment_ID and ownership precede Team_Workload permission.

This does not itself prove unauthorized data is returned to the browser; the handlers subsequently deny mismatched project ownership or missing permission. However, pre-authorization reads can expose existence/timing/error distinctions and violate the target invariant that a project context is not opened or queried until the requested Project_ID and operation have been authorized. In a multi-database implementation this ordering would also permit an untrusted ID to influence which local database is queried if the resolver were added in the wrong place.

**Target sequence:** validate request shape → authorize the requested Project_ID and operation using CENTRAL identity/assignment/policy → validate central registry ACTIVE/current verification/journal → resolve the authorized project DB → lookup record by local ID → assert record Project_ID/Entity_Type ownership → validate state and references → mutate → central audit/journal + local outbox → read-back/reconcile.

Do not rely on record ownership checks as a substitute for authorization-before-lookup. The issue should be covered by tests asserting that no project database resolver or record lookup runs when permission/assignment/registry validation fails.

### 38.2 WBS hierarchy and schedule

- Main WBS, Sub WBS and Task saves are project-scoped mutations with schedule/progress validation, WBS hierarchy parent checks, optional weight/reparent approval, execution-state checks and progress recalculation. Their source still uses generic single-workbook CRUD and shared ScriptLock; target storage is PROJECT with local ID allocation and local hierarchy rollups.
- WBS archive checks privileged role before record lookup and verifies ownership. It blocks archive where active descendants or execution evidence would be orphaned; target remains PROJECT-local.
- WBS delete checks privileged role before record lookup, then loads progress logs, dependencies and hierarchy tables to compute blockers. It deletes the local record, writes audit and recalculates progress through sequential operations. Target needs a project-local transaction-like journal/outbox protocol and must preserve blocker semantics.
- Project WBS/schedule readers check permission before reads, but still load/filter shared active-workbook tables. Target reads only the authorized project workbook.
- apiGetProjectRegisterData checks page access, but preloads all Module/Activity/Task rows before filtering visible Projects and performing per-project WBS permission checks. Target must authorize/filter Projects centrally first, then resolve only eligible project DBs.
- apiGetPortfolioData checks Portfolio and composite source permissions, but preloads all shared WBS/risks/issues/deliverables/milestones before filtering visible Projects. Target must filter authorized central Projects first, then boundedly open only eligible project DBs. Partial/unavailable project data must remain explicitly unavailable, never zero.

### 38.3 Progress and weekly-report evidence

- Progress-log update currently fetches Log_ID and inspects project ownership and review state before checking Progress edit/create permission. Review endpoint checks Progress approve permission before record lookup.
- Progress log review is an immutable submitted-to-approved/rejected lifecycle; applied evidence cannot be rejected. Schedule application and audit are multiple writes and need operation identity/reconciliation across local evidence and derived task progress.
- Weekly-report update currently looks up Report_ID and ownership before Weekly_Reports permission. It also resolves correction references, validates same-project ownership and voided predecessor state, reads the project WBS hierarchy to calculate system-derived snapshot percentages, and then persists report/audit lifecycle data.
- Weekly reports have retained historical states: Draft can be deleted; Submitted/Approved records are voided with reason; Approved and Voided records are not editable. Target preserves local history and moves audit evidence to CENTRAL with Project_ID + entity identity + Operation_ID.
- Weekly-report delete/void paths use direct active-workbook row deletion or update, then audit and best-effort persistence read-back. These are not atomic across a future central audit/project-local report split.

### 38.4 Team workload

- apiGetProjectReferenceNames checks authentication, project assignment and composite source permissions before reading, but reads all shared project WBS/workload/Projects rows and filters by Project_ID.
- apiGetTeamWorkloadData checks Team_Workload view permission for the requested project, then loads all Projects and all Team_Workload rows to build cross-project utilization for visible projects. Target must first determine centrally which project IDs are authorized and eligible, then open only those databases; Employee_ID is the only acceptable cross-project aggregation key if its global stability is proven.
- Workload update currently looks up Assignment_ID and checks ownership before Team_Workload edit/create permission. Delete checks permission first. Create/update/delete use multi-step row/audit handling and in-memory mutation-stage tracking; uncertain outcomes need durable operation journal and evidence-based reconciliation.
- Local Team_Workload records belong to the project DB. Cross-project utilization is a bounded portfolio aggregation, not a reason to store all workload assignments centrally or expose other project DBs.

### 38.5 Required correction boundary

These findings are design/audit findings only. Do not patch source in MDB03. During the controlled implementation package, correct pre-authorization lookup ordering, implement explicit contexts and bounded portfolio fan-out, preserve current WBS/progress/report/workload lifecycle rules, and add tests that prove forbidden reads do not occur before authorization and registry validation.

## 39. Procurement, financial, dashboard, alerts, risk and export endpoint trace

### 39.1 Procurement and financial records

Procurement and Financial_Monitoring are project-owned business records. apiGetProcurementFinancialData checks both module view permissions for the requested Project_ID before reading the two tables and filters rows to that project. It currently acquires the Phase 10 mutation ScriptLock even for this read path, unnecessarily coupling reads to the mutation lock and increasing contention risk.

apiSaveProcurementItem and apiSaveFinancialItem authorize create/edit before resolving an existing record, validate schema compatibility and project/module scope, then write through Phase 10 physical-schema adapters with compensation/recovery helpers and audit. Delete endpoints authorize before lookup, capture raw row values/formulas, delete, invalidate cache, attempt restoration on write failure, then audit. These protections are useful single-workbook recovery behavior but do not provide cross-file atomicity or central journal/outbox guarantees.

Target ownership is PROJECT. Each operation must resolve the authorized project DB after registry checks, use its role-specific manifest and local ID allocation, and publish central audit/journal evidence with Project_ID + entity identity + Operation_ID. Existing alias/schema compatibility behavior must be retained only where supported by the accepted V8 role manifest; no project may silently create or depend on a different schema family.

### 39.2 Portfolio executive dashboard

apiGetExecutiveDashboardData authorizes Projects view and composite source permissions, loads the central/current Projects list, filters visible Projects, then loads all shared Module/Activity/Task rows. It subsequently loads all Team_Workload rows and filters by visible project IDs; financial and procurement reads are conditional on permissions and similarly filter after retrieval.

Target must keep Projects and permissions CENTRAL, determine the visible and registry-eligible project set before opening project DBs, and fetch only the permitted local datasets. Fan-out must be bounded and completeness-aware. A failed/unavailable project source cannot be silently treated as an empty project or zero metric. Team_Workload and Financial/Procurement data remain local; aggregate summaries must carry source coverage, watermark and calculation version.

### 39.3 Alert Thresholds, Schedule Risk and Cross-Module Work

apiGetAlertThresholdsData and apiGetScheduleRiskData first enforce a privileged management role, then Projects view and composite source permissions, and build a visible project ID set from the Projects register. They nevertheless read workload, financial, procurement, WBS, milestone, deliverable and permit tables from the shared workbook and filter the records after loading.

apiGetCrossModuleWorkData follows a similar privileged management and project visibility pattern, then loads shared WBS/schedule-related tables and derives cross-module work. Target behavior must preserve the privileged management restriction, resolve eligible project databases only after central filtering, and distinguish unavailable source coverage from genuine zero-risk/zero-work states. Portfolio-derived outputs belong in CENTRAL only when explicitly treated as derived projections with provenance; source records remain PROJECT.

### 39.4 Exports and reconciliation reports

apiExportScopedDatasetCsv validates an exact dataset allowlist and performs operation-specific export permission checks before loading data. Workload, procurement and financial exports are project-scoped; portfolio export is a separate portfolio permission path. The target must continue to authorize export separately from view, resolve only the requested authorized project DB, and prevent arbitrary table names or database IDs from being selected by the caller. Audit evidence for export belongs CENTRAL and must identify the project/database scope without copying sensitive local data into the central audit record.

apiExportPhase10ReconciliationReport requires both procurement and financial view permissions and reads their schema diagnostics for one Project_ID. It is a diagnostic/export operation, not a repair. Keep it read-only in the target; any repair must be a separately authorized lifecycle operation with preflight, backup, journal and approval.

### 39.5 Additional target invariants

- Phase 10 physical-schema adapters and recovery helpers must receive an explicit PROJECT context; they cannot continue to call active-workbook helpers.
- Read APIs should not acquire mutation locks unless a documented consistency requirement justifies it. Measure and specify lock scope.
- Dashboard/alert/risk/cross-module aggregates must never enumerate or open all project DBs before central visibility/registry filtering.
- Export is a distinct permission and a data-egress event. Central audit should record actor, project, dataset, operation, outcome and request identity, not a duplicate copy of the exported payload.
- No source changes or test execution were performed during this audit.

## 40. Client presentation, report export and lifecycle compatibility endpoint trace

### 40.1 Client Presentation scope and generation

apiGetPresentationScopeOptions checks privileged management role, Projects view, Client_Presentation_Export view and all required source-module view permissions before it calls ensureClientPresentationsSheet_(). It then reads Project, WBS, permits, milestones, risks and deliverables from the active workbook. The permission ordering is appropriate, but the ensure helper can create the presentation tab during an ordinary options/read request; this must be removed. All source reads must use the authorized PROJECT context.

apiGenerateClientPresentation checks privileged management role, Projects edit, Client_Presentation_Export export and required source-module permissions before building the deck. It validates scope, custom modules, selected WBS count and prompt/title bounds. The generation/persistence flow still assumes one active workbook for local payload storage and uses Script Properties for external generation configuration/API key. Target storage remains PROJECT-local payload plus CENTRAL hash-only publication index. Provider invocation, project-data disclosure, quota and zero-cost constraints must be separately approved; no paid provider or billing activation is authorized.

### 40.2 Public published-deck route

apiGetPublishedClientDeckByToken is a public unauthenticated retrieval endpoint. It accepts only a 32-hex token, reads Share_Token directly from the active workbook, requires Status=PUBLISHED and sanitizes the stored deck before returning it. The sanitizer is a useful data-minimization boundary, but the current raw token storage/search and active-workbook lookup are incompatible with the accepted target.

Target public retrieval must validate a high-entropy 64-hex token, hash it server-side, query only the CENTRAL publication index for Token_Hash, verify publication state/expiry/revocation and Project_ID/Deck_ID routing, then resolve the associated project payload through the trusted registry. Plaintext token is returned once at publication and never persisted in central or local tables, logs, or audit. The public route must return only sanitized payload and must not reveal database IDs or internal routing metadata.

### 40.3 Project module report export

apiGetProjectModuleReportData validates a fixed module-key map, requires both module view and export permissions, and then reads the project and module dataset. Procurement/financial use the Phase 10 adapter; other datasets use generic table helpers. This is a report/export operation, not an ordinary view. Target must preserve the closed module allowlist and separate export permission, read only the authorized PROJECT database, and write a CENTRAL export audit with Project_ID, dataset, actor, operation identity and outcome.

### 40.4 Lifecycle and compatibility API boundary

The allowlist still exposes legacy lifecycle endpoints including V7 schema migration, Start Fresh, backup, template creation, restore preview/restore and import compatibility aliases. Their current target is the active single workbook, not a project DB resolver. The import preview/import aliases route to the full restore preflight/restore path; they are not selective row-level import. Restore sourceSpreadsheetId remains caller supplied and is a separate source descriptor, not a registry binding.

V8 repair and Start Fresh enabled flags were rechecked in source: both are currently true. The V7-named migration endpoint is also allowlisted. These are high-risk lifecycle surfaces and must remain uninvoked during MDB03. Later lifecycle design/implementation must apply role-specific manifests, explicit typed target binding, preflight, backup, durable operation journal, independent confirmation where required, and uncertain-state reconciliation. No source flag or allowlist change is made here.

### 40.5 Final endpoint mapping boundary

The source audit now covers identity/user administration, project lifecycle, scheduler, storage helpers, WBS/schedule, progress, weekly reports, workload, procurement/financial, portfolio analytics, exports, client presentation and database lifecycle compatibility. Remaining formal exit tasks are to consolidate per-endpoint table ownership and authorization ordering into one matrix, cross-check every allowlisted endpoint, confirm risk severity/required implementation gates, and prepare the WP-MDB03 exit report. This is still a design audit, not implementation authorization.

## 41. Consolidated endpoint matrix and formal exit preparation

The 81-name dispatcher allowlist has been consolidated into [WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md](WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md). The matrix groups every public allowlisted API by domain and records target CENTRAL/PROJECT/CROSS ownership, permission boundary, routing invariant, known ordering defects and test/exit expectations. It separately identifies the special apiLoginWithPassword dispatcher route and the public apiGetPublishedClientDeckByToken route outside the allowlist.

This matrix is a navigation and completeness control, not a replacement for source-level call-graph evidence in Sections 16–40. Formal exit review must verify each allowlisted name against its current source implementation, first authorization check, storage/table dependencies, nested calls, write/audit/recovery path and relevant regression test. Any endpoint whose ownership or source path is ambiguous remains an open finding; do not infer completeness from the matrix grouping alone.

WP-MDB03 remains In Progress — Design Only. No source/test changes, tests run, live Sheets/Drive/browser/trigger operations, provisioning, migration, deployment, merge or cutover.

## 42. Authentication, user administration and scheduled-worker execution — deeper source verification

### 42.1 Central identity and authentication data access

The detailed Security.gs trace confirms that Users, Auth_Credentials, Auth_Sessions, Role_Permissions and Project_Assignments are currently read through generic helpers bound to getMasterSpreadsheet_(), which resolves SpreadsheetApp.getActiveSpreadsheet(). findValidAuthSession_() also directly opens Auth_Sessions from that active workbook. These tables must be CENTRAL-only in the target; no project workbook may be consulted for identity or session authority.

Password and Google login both call ensureHybridAuthTables_() before credential processing. That helper can create Auth_Credentials/Auth_Sessions tabs, initialize empty headers, and append missing header names. Consequently, a login attempt can mutate schema. Authentication must not perform implicit provisioning/repair: target behavior is to read the exact CENTRAL auth manifest and fail closed with a diagnosable schema/configuration error if required structure is missing.

Password login creates/updates credential state, inserts a hashed bearer session and then writes a login audit. Google login verifies token info, creates a hashed bearer session and writes audit. If session insertion succeeds but audit writing fails, the endpoint may return an error after a valid session has been persisted; reconciliation/compensation behavior is not explicit. The target central authentication operation should use a durable operation identity and defined session/audit ordering, without logging bearer secrets.

### 42.2 Assignment lookup failure semantics

buildAuthenticatedUserContext_() reads canonical Project_Assignments in a try/catch. If the read fails, it logs a warning and continues with assignedProjectIds = []. For non-Administrators, this is fail-closed for project access, but it is indistinguishable in the returned context from a legitimate user with no assignments. The application can therefore show misleading empty-access behavior rather than a central authorization-store unavailable error. Target must distinguish ASSIGNMENTS_EMPTY from ASSIGNMENTS_UNAVAILABLE and deny project operations with an explicit central dependency failure. Administrator/global visibility remains separate from assignment membership and must still require registry validation for every project DB.

assertProjectAssignment_() grants Administrators an assignment shortcut. This is an assignment-policy shortcut only; the accepted MDB02 invariant requires Administrators to pass registry ACTIVE/current verification, exact binding and provisioning journal checks before any project database is resolved.

### 42.3 Dispatcher and direct-call guards

apiDispatch() allows only the 81-name allowlist plus apiLoginWithPassword, apiLoginWithGoogleCredential and apiLogout. It sets AUTH_CALL_TOKEN_ and clears AUTH_CALL_TOKEN_/AUTH_CONTEXT_CACHE_ in finally. The installed wrappers protect allowlisted functions against direct calls; apiLoginWithGoogleCredential is intentionally skipped by the wrapper because it is a public login entrypoint. Password login and logout are special dispatcher routes rather than entries in the allowlist array. The separate published-deck route remains outside this private API guard.

The wrapper calls getCurrentUserContext_() with no explicit trusted service identity. Internal server-to-server calls to wrapped public APIs therefore do not automatically inherit a validated request context. Target internal service methods must receive immutable typed contexts and must not re-enter browser-facing wrappers. Public API authorization must be evaluated before any project context resolution.

### 42.4 User administration mutation behavior

Create, update, reset, delete and status-change operations use a shared user-administration mutation lock and mutation-stage tracking. They validate Administrator/Users_Admin authority, protect the last active trusted Administrator, revoke sessions on reset/deactivation, preserve historical audit and avoid deleting project records. The lock serializes Apps Script calls but does not make the multi-tab writes transactional.

The operations update Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Script Properties (trusted Administrator list) through separate writes. Partial failures are returned with stage/persistence evidence and best-effort audit; this is useful recovery information but is not a durable central operation journal. Target user administration remains CENTRAL-only and should use a durable operation record, idempotent stage transitions and explicit reconciliation for uncertain multi-record outcomes. Do not move app user/assignment data into project workbooks.

### 42.5 Project creation/update/archive sequence confirmed

apiCreateProjectLocked_() authorizes Projects.create before allocating Project_ID, checks uniqueness, constructs Project and creator Project_Assignments records, then sequentially inserts Projects, inserts the assignment and writes Audit_Logs. On failure it attempts read-back of Project and assignment and writes best-effort partial-failure audit. It does not create a dedicated project spreadsheet, registry row or provisioning journal and has no client request-key idempotency. This confirms the MDB02 Save Project provisioning target and duplicate/uncertain request reconciliation requirements.

apiUpdateProjectLocked_() authorizes Projects.edit before Project lookup, then can update central project metadata and perform progress-method/rollup-related work. Target must coordinate central metadata changes with project-local data recalculation through an explicit Operation_ID/journal/outbox and preserve current rollback/read-back semantics.

apiArchiveProjectLocked_() authorizes Projects.edit before reading Project, then reads Module/Activity/Task active children from the current shared workbook and blocks archive if children remain. Target must retain this business rule but perform the child check against the already-authorized and registry-verified project DB before changing central archive/business status.

### 42.6 Scheduled digest worker

The scheduled trigger validates a non-empty event triggerUid and checks it against the current user's ScriptApp.getProjectTriggers() inventory. It reads one script-wide JSON configuration from Script Properties; config contains a single projectId and triggerUid. Saving config installs a replacement trigger, writes Script Properties, deletes old visible triggers and then writes audit. If audit fails after configuration persistence, the API reports CONFIG_SAVED_AUDIT_FAILED even though trigger/configuration state has changed. Trigger inventory is actor-scoped; absence from one user's inventory is not proof that no trigger exists.

The worker checks stored configuration, enabled state and trigger UID, builds a scheduled occurrence key, validates recipients, then calls apiBuildUnifiedPmoDigest(cfg.projectId, {}) before dispatching through the central-style ledger helper with a synthetic scheduled actor context. The digest builder is a wrapped public API and the worker does not establish a browser bearer token or a separately typed trusted internal identity before calling it. This creates an identity/context boundary that cannot be considered proven safe from static review. Target scheduler must use a dedicated trusted internal job descriptor, central config, bounded eligible project list, registry revalidation per project, internal service calls with immutable contexts, and explicit journal/UNKNOWN reconciliation. Do not run or install triggers during this audit.

### 42.7 Required regression additions

- Login fails without mutating schema when any required central auth table/header is absent.
- Auth session creation and audit failure produce a reconcilable, non-ambiguous result; bearer token never appears in logs/audit.
- Assignment lookup failure is distinguishable from an empty assignment set and denies project operations.
- Administrator assignment shortcut does not bypass registry state/verification/journal checks.
- Direct API wrappers reject absent/expired browser context; internal workers use only typed trusted service identity.
- Scheduler trigger UID/config/occurrence are validated centrally; actor-scoped trigger inventory is not treated as global absence.
- User administration partial writes are journaled and safely reconciled across Users, credentials, sessions, assignments and trusted-admin config.
- Project create duplicate request key/payload replay provisions at most one database; differing payload under same key is rejected.
- Project archive checks the authorized project's local child records before central status mutation.

No source or test files were changed; no tests or runtime operations were executed.

## 43. Consolidated severity and exit-gate register

Created [WP-MDB03_FINDINGS_AND_EXIT_GATE_REGISTER.md](WP-MDB03_FINDINGS_AND_EXIT_GATE_REGISTER.md). It consolidates 18 findings with Critical/High/Medium severity, source evidence, required acceptance evidence, downstream WP dependencies and ten formal MDB03 exit gates. Severity denotes architectural risk, not proof of an incident. Critical findings F01–F04 block multi-database implementation until typed context, auth, authorization ordering and registry gates are accepted. High findings F05–F13 require resolution through MDB03 design and dependent packages. Medium findings F14–F18 require controls or explicit acceptance.

The register is not a closure declaration. The 81-name matrix is complete by literal name coverage, but individual nested source call-graph verification remains incomplete. WP-MDB03 remains In Progress — Design Only.

## 44. Project Controls, escalations, snapshots, presentation and digest ledger endpoint cross-check

### 44.1 Project Controls registry endpoints

- `apiGetProjectControlRegistry` resolves the registry configuration, validates Project_ID and checks module view permission before reading the configured registry table plus Module and Activity lookup tables. This is the correct current authorization order, but all reads still use active-workbook generic helpers and therefore require a typed PROJECT context after registry verification.
- `apiSaveProjectControlRecord` reads the payload's record ID to classify the mutation before acquiring the mutation lock. Its locked implementation validates the payload, calls `findRecordRowById_` and checks record ownership before calling `assertPermission_`. This is a confirmed pre-authorization local lookup. It can reveal existence/ownership distinctions and must be reordered: authorize the requested project and resolve its verified DB before record lookup; then verify ownership within that same context.
- `apiDeleteProjectControlRecord` checks module delete permission before record lookup, then verifies Project_ID ownership. Its order is acceptable at the API level, but physical row deletion and cache invalidation use the active workbook; audit follows the delete and has no cross-file journal/outbox.
- Save uses a mutation-step wrapper for row write and audit, but the durable recovery boundary is not a central operation journal. Delete returns an Operation_ID only after the delete/audit sequence and has no write-ahead intent.

### 44.2 Escalations

- `apiGetEscalationsData` checks privileged management role, Projects.view and composite source permissions before reading Projects, Escalation_Project_Links and Escalations. It then filters project-scoped rows and portfolio link visibility. This is authorization-before-read in the current single workbook, but it loads central parent/link data from one active workbook and does not resolve only authorized project DBs. It also calls `apiGetAlertThresholdsData` and `apiGetScheduleRiskData` through public API functions; target internal service calls must share immutable typed contexts and avoid public wrapper re-entry.
- `apiUpsertEscalationItem` determines PROJECT versus PORTFOLIO scope, authorizes privileged role and project edit / portfolio authority before reading the existing escalation row. Parent and link rows are written as separate operations, then audit is written. It attempts parent/link compensation on failure and distinguishes WRITE_ROLLED_BACK from UNKNOWN_DO_NOT_RETRY. This recovery logic is valuable but remains single-workbook and must become journaled cross-context orchestration. Project escalation payload belongs in the local project DB; portfolio parent and link records belong centrally under MDB02.
- The getter takes the WBS mutation lock even though it is read-oriented; lock contention and nested API calls require a read-path design review.

### 44.3 PMO snapshots

- `apiGetSnapshotsAndTemplatesData` checks privileged management role and Projects.view before computing current metrics and reading saved snapshots. Its calculation calls Executive Dashboard, Alert Thresholds, Schedule Risk and Escalations APIs, then reads Projects and PMO_Snapshots through active-workbook helpers. Target snapshot composition must use local project snapshot storage for project scope and central derived portfolio snapshots with explicit source coverage/watermarks/completeness.
- `apiCapturePmoSnapshot` checks role, Projects.edit and portfolio snapshot scope before idempotency-key lookup or schema creation. It hashes the request key, detects scope conflicts and returns an existing snapshot for a retry. However, the replay branch calls the public snapshot getter again. The target should use a shared internal service context. Snapshot tab creation/header validation remains an implicit ensure operation in the mutation path; provisioning must own schema creation.
- Current snapshot calculation composes several public APIs that independently resolve the active workbook and permissions. Cross-database orchestration requires one immutable request context, explicit per-source availability, no portfolio-zero substitution, and provenance fields. Existing snapshot idempotency is useful but does not replace central journal/outbox and cross-DB request identity.

### 44.4 Client presentations

- `apiGetPresentationScopeOptions` checks privileged role, Projects.view, Client_Presentation_Export.view and source module permissions before calling `ensureClientPresentationsSheet_`; it then reads Projects, Module, Activity, Task, Permits, Milestones, Risks and Client_Presentations. Thus authorization precedes data reads, but an ordinary options/read endpoint can create the presentation tab. Target must keep presentation payload local and move only publication/token routing metadata centrally.
- `apiGenerateClientPresentation` checks privileged role, Projects.edit, export permission and required source module permissions before reading project data. It then reads all source datasets from the active workbook, uses Script Properties for provider configuration/API key, generates payload and stores it in the active-workbook Client_Presentations tab. Provider data disclosure and no-paid-provider constraints remain separate controls; do not enable or invoke external generation as part of MDB03.
- Published deck listing currently returns raw Share_Token and URL to authorized management users. Public `apiGetPublishedClientDeckByToken` is outside the dispatcher allowlist, accepts a 32-hex raw token, searches the active workbook and returns sanitized deck JSON. Target contract remains 64-hex high-entropy token, central SHA-256 hash-only index, local payload, explicit expiry/revocation and no plaintext token persisted/logged centrally or locally.

### 44.5 Digest dispatch ledger

- `apiGetPmoDigestDispatchLedger` checks Administrator and Projects.view before reading the central-intended ledger. It then calls `markStalePmoDigestPendingLocked_`, changing stale PENDING rows to UNKNOWN during a read. Ordinary ledger listing is therefore not observational and must not perform reconciliation state transitions.
- `apiReconcilePmoDigestDispatch` validates basic input, acquires the ledger lock, creates/ensures the ledger sheet and looks up the request key before calling `assertAdministrator_` and project edit permission. This is a confirmed pre-authorization ledger lookup and possible schema-creation path. Authorization must precede any ledger read; then verify dispatch/project scope and perform a journaled, evidence-based state transition. The current audit follows the ledger mutation and can fail after reconciliation has persisted.
- The dispatch helper correctly reserves a request key, rejects mismatched replay attributes, transitions to UNKNOWN on uncertain mail outcome, blocks blind resend, marks SENT only after provider success, and records SENT_AUDIT_FAILED if audit fails. Preserve these semantics while moving the ledger to CENTRAL and adding explicit operation/journal identity.
- The ledger helper uses ScriptLock and Script Properties/trigger execution remains script-wide; these are coordination mechanisms, not cross-file transaction guarantees.

### 44.6 Newly confirmed authorization-order findings

- Project Controls save: record lookup and ownership check occur before module permission.
- Digest reconciliation: ledger ensure/read/record lookup occur before Administrator permission.
- Both must be added to the pre-authorization lookup regression suite. The Project Controls getter and delete path, escalation upsert, snapshot capture, and presentation read/generate paths check permissions before their principal data reads; their remaining issues are context routing, implicit ensure side effects, nested wrapper calls and cross-context recovery.

No source or test files were changed; no tests, live Sheets, Drive, trigger, email or external presentation-provider operations were executed.

## 45. Administration, lifecycle, exports and module-report endpoint cross-check

### 45.1 Bootstrap and user administration reads

- `apiGetBootstrapData` obtains the authenticated user context before reading System_Settings and conditionally reads Users, Project_Assignments and Auth_Credentials only when Users_Admin.view is granted. It returns only explicitly approved UI settings and does not serialize the complete settings table. These are all CENTRAL-owned in MDB02. Target bootstrap must resolve one central auth/control context and must not read project-local data before the user has selected and passed registry validation for a project.
- `apiGetUsersList` checks Users_Admin.view before reading credentials, assignments and users, but calls `ensureHybridAuthTables_` during this read endpoint. This can create or extend auth tables. The endpoint must be read-only; schema provisioning/repair is separate. This is another instance of the central-auth ensure side effect already identified in Sections 36 and 42.
- `apiGetRoleAccessAdminData` checks Projects.view before reading its role/user data sources and strips password/secret/token/hash-named fields from returned user records. The role resolver is the Phase 12 Role_Permissions mapping, not the excluded legacy workbook-only Roles tab. Keep Role_Permissions central and preserve Roles untouched.
- User administration create/update/reset/delete/status endpoints remain central-only and their multi-record write/journal requirements are recorded in Section 42.

### 45.2 Readiness and lifecycle endpoints

- `apiGetSystemReadinessStatus` checks privileged management role and Projects.view before reading the active workbook name/ID and validating the canonical schema manifest. It is a CENTRAL control-plane readiness report in the target. It must report central DB identity and registry/manifest health, not a client-selected project workbook. Current result's spreadsheet ID is display/readiness metadata only, never a routing selector.
- `apiGetDatabaseLifecycleHistory` checks database-transfer Administrator authority and reads a bounded Script Properties history array. This is script-wide, best-effort operational history, not a durable central Database_Operation_Journal. Preserve it only as supplemental diagnostics.
- V7 migration, Start Fresh, backup, template generation, restore preview/restore and V8 repair endpoints perform Administrator checks before their principal lifecycle operation. Their current target is the single active workbook; they are not multi-database lifecycle APIs. Start Fresh and V8 repair source flags remain enabled and these operations must not be invoked during MDB03. The V7 migration endpoint is incompatible with the accepted V8-only target and must be retired/excluded in the implementation design.
- Restore preview/restore takes a caller-supplied source spreadsheet ID as an explicit restore-source parameter. It is not a project database resolver or a project context selector. Destination remains the active workbook in current source. Keep source/destination typed and separate in future lifecycle contracts.
- Backup makes a Drive copy and verifies the copy; current verification is structural and must not be described as full content/formula certification. Template generation is currently gated by a schema/field-contract readiness flag. No Drive or lifecycle operation was executed during this review.

### 45.3 Export and report endpoints

- `apiExportScopedDatasetCsv` validates a closed dataset key allowlist and checks dataset-specific export permission (or Projects.view for portfolio scope) before reading the selected data. It writes an export audit after constructing the output. Target retains closed datasets, project filtering after central authorization, and central export audit. All project datasets must be read only from the resolved project DB; portfolio export must use a bounded authorized-project fan-out.
- `apiExportPhase10ReconciliationReport` checks Procurement_Logistics.view and Financial_Monitoring.view before reading metadata-only discrepancy diagnostics. It is a read-only reconciliation artifact and must not become a repair path. It currently takes a mutation lock; avoid unnecessary lock contention in target.
- `apiGetProjectModuleReportData` uses a closed module-to-table map, checks module view and export permissions before Project lookup and data reads, and adds WBS view permission for Project Progress. Team Workload filters on Assigned_Project_ID. This is correct authorization-before-read in current source; target reads the local project workbook and writes central export audit. Preserve the special Project Team Member progress ownership filter and Weekly Reports normalization.
- `apiPreviewDatabaseImportFromGoogleSheet` is a compatibility alias to restore preflight; `apiImportDatabaseFromGoogleSheet` is a compatibility alias to full restore. Neither is a selective row import. Both remain governed by the Admin-only restore source/destination contract.

### 45.4 Remaining API-level cautions

- The readiness API and lifecycle endpoints still rely on active-workbook resolution; no caller-provided project Spreadsheet_ID may be accepted in the target.
- The user-list read endpoint can create auth schema through ensureHybridAuthTables_.
- The lifecycle history stored in Script Properties is not a substitute for central durable journal rows.
- The 81-name matrix remains name-complete, but this section is a domain cross-check rather than a claim that all 81 nested helper call graphs have now been individually proven.

No source/test files changed. No tests, live Sheets, Drive copies, lifecycle endpoints, external services, deployments or migrations were run.

## 47. Team workload and project reference endpoint cross-check — 2026-12-25

This section records a source-level cross-check of four Code.gs endpoints that had not previously been individually reconciled in the endpoint narrative. Source inspected at the current branch baseline; this is static evidence only.

| Endpoint | Current authorization and storage behavior | MDB03 target / conclusion |
|---|---|---|
| `apiGetClientProjectOptions` | Requires authenticated Client role and Projects.view; returns early when no assigned project IDs; reads central-like Projects rows from the active workbook, filters to the caller's assigned IDs and non-archived projects, then rechecks each assignment. | Projects selector metadata is CENTRAL-owned. Filter by centrally authorized project IDs before returning. Each selectable project must also have an ACTIVE, currently verified registry binding before it is offered as operationally selectable. The current endpoint does not validate registry lifecycle. |
| `apiGetProjectReferenceNames` | Validates Project_ID, authenticated user, assignment and composite WBS_Schedule / Team_Workload source permissions before reading Module, Activity, Task, Team_Workload and Projects rows. | Authorization-before-read ordering is directionally correct. All project execution/reference rows must come from the one verified PROJECT context; project name/metadata must come from CENTRAL. The endpoint must not use active-workbook row filters as a substitute for isolation. |
| `apiGetProjectEmployeeDirectory` | Calls Team_Workload.view permission before reading workload rows filtered by Assigned_Project_ID; excludes Cancelled, Released and Inactive assignments; deduplicates employees by lower-cased display name and retains the first encountered Employee_ID/position. | PROJECT read after permission is directionally correct. Name-based deduplication can collapse distinct people sharing a name and make the selected Employee_ID dependent on row order. Use Employee_ID as the stable key when present; missing/duplicate identity must be reported as a data-quality condition rather than silently merged by display name. |
| `apiGetTeamWorkloadData` | Checks Team_Workload.view for the requested project, then reads all Projects and all Team_Workload rows before deriving visible project IDs and filtering cross-project utilization. The aggregation key is `Employee_ID || Employee_Name`, lower-cased, so display name is used as a fallback identity. | Confirms F03's concrete pre-filter portfolio-load pattern. The target must first authorize/filter project IDs centrally, then open only eligible project databases with bounded fan-out. Cross-project grouping is permitted only by globally stable Employee_ID. Records without a proven global Employee_ID must remain unaggregated / data-quality flagged, never grouped by display name. |

### 47.1 Finding disposition

- **F03 reinforced:** `apiGetTeamWorkloadData` reads all project workload rows before the visible-project set is applied. This is not a new duplicate finding; it is an additional concrete endpoint trace supporting the existing Critical authorization-before-resolution / bounded-fan-out concern.
- **F26 added (Medium):** cross-project workload aggregation falls back to Employee_Name when Employee_ID is absent, which can merge distinct employees and produce incorrect utilization/project summaries. The accepted MDB02 identity rule prohibits display-name aggregation.
- **F27 added (Medium):** project employee directory deduplicates by display name and keeps the first Employee_ID, potentially collapsing distinct employees with identical names and making output row-order dependent.
- `apiGetProjectReferenceNames` was confirmed to check assignment and composite source permissions before its reads; retain that ordering while moving the storage calls to explicit verified contexts.
- `apiGetClientProjectOptions` currently filters by assignment but does not gate operational selection on registry ACTIVE/current verification. The registry gate remains mandatory before a project becomes usable.

### 47.2 Evidence boundary

Reviewed source declarations: `SOURCE_CODE/Code.gs` — `apiGetProjectReferenceNames` (lines 5299–5322), `apiGetProjectEmployeeDirectory` (5323–5341), and `apiGetTeamWorkloadData` (5342–5474), plus `apiGetClientProjectOptions` (700–733). No source/test files were changed. Existing tests were not run; no specific test file was confirmed as covering the name-fallback and duplicate-name cases. Apps Script runtime, live Sheets, Drive ACL, and cross-database behavior remain unverified.

## 48. Dispatcher allowlist-to-source declaration reconciliation — 2026-12-25

A fresh static cross-check was completed against the current active branch:

- Parsed the exact `PMS_API_ALLOWLIST_` declaration in `SOURCE_CODE/Security.gs`: **81 unique names**, zero duplicates.
- Compared those 81 names against the endpoint matrix: **81/81 represented**, zero missing allowlist names and zero unexpected matrix endpoint names.
- Inspected all 17 current `SOURCE_CODE/*.gs` files and collected 116 `api*` function declarations (this includes locked/internal helpers and compatibility functions). Every one of the 81 allowlisted names has a source declaration: **zero missing declarations**.
- Confirmed special dispatcher routes: `apiLoginWithPassword` and `apiLogout` are permitted outside the 81-name array; `apiLoginWithGoogleCredential` is already in the allowlist and is also explicitly handled by the dispatcher. The public `apiGetPublishedClientDeckByToken` function exists in `ClientPresentation.gs` but is a separate unauthenticated presentation route, outside the private dispatcher allowlist.
- The compatibility alias `apiPreviewDatabaseImportFromGoogleSheet` is a source declaration but is not an allowlisted public dispatcher name; the allowlisted import alias is `apiImportDatabaseFromGoogleSheet`.

### 48.1 Scope limitation

This proves name-level declaration and matrix coverage only. It does **not** prove that every endpoint's complete nested call graph, first authorization check, table ownership, write/audit/recovery ordering, trigger invocation, or test coverage has been fully reconciled. The remaining MDB03 exit work must continue at that deeper level. No tests were executed and no source/test files were modified.

## 49. WBS / project lifecycle endpoint authorization and mutation-path review — 2026-12-25

A deeper source trace was completed for project lifecycle, project overview, WBS/schedule reads, baseline capture, progress-policy recalculation and Gantt quick update. This review distinguishes endpoints that authorize before lookup from those that discover project scope by reading a project-local record first.

### 49.1 Positive ordering to preserve

- `apiGetProjectOverviewData` calls `assertPermission_('Projects','view',projectId)` and composite source permissions before reading the Projects row and WBS/deliverable/risk/issue/milestone/report sources. Its future implementation must split central Project metadata from local project sources after the registry gate.
- `apiGetProjectWbsAndSchedule` checks `WBS_Schedule.view` before reading Project/WBS/Task/dependency/baseline data.
- `apiUpdateProjectLocked_` checks `Projects.edit` before reading the Project row. When progress policy changes, it additionally checks `WBS_Schedule.approve` before mutation. Current multi-step update/rollup/baseline/audit and compensating rollback are single-workbook flows; target requires central journal + local outbox and reconciliation.
- `apiArchiveProjectLocked_` checks `Projects.edit` before reading Project metadata and checking child WBS rows. Target must then validate the registry and inspect the one verified project DB before archive/restore.
- `apiCreateProjectLocked_` checks global `Projects.create` before central Project/assignment writes and checks WBS permission for non-default weighting policy. Current implementation creates Project, assignment and audit sequentially, without the accepted MDB02 request-key/idempotent dedicated database provisioning sequence; F07 remains open.
- `apiCreateProjectBaselineLocked_` and `apiRecalculateWeightedProgressLocked_` check `WBS_Schedule.approve` before Project/WBS reads. Baseline capture reads Project, Module, Activity, Task and dependencies, writes/read-backs the baseline snapshot, then writes audit. Recalculation may update policy, roll up, audit and capture a baseline. These require project-local context plus central policy/audit coordination in the target architecture.
- `apiUpdateLeafActivityProgress` and `apiUpdateChildlessModuleProgress` check privileged WBS authority for the explicit Project_ID before local record lookup. Preserve this sequence.

### 49.2 Confirmed pre-authorization local lookup — F28

`apiQuickUpdateGanttActivity(activityId, updates)` accepts only an Activity_ID and delegates to `apiQuickUpdateGanttActivityLocked_`. The locked implementation first calls `findRecordRowById_(ACTIVITIES, Activity_ID, activityId)`, then derives Project_ID from that row, and only afterward calls `assertPermission_('WBS_Schedule','edit',pid)`. Thus a project-local Task lookup occurs before the caller's project assignment/permission is checked. Subsequent parent Module/Activity lookups occur after the permission check.

This is a concrete pre-authorization record-existence/read-order defect and is recorded as **F28 (High)**. The target API contract should carry the requested Project_ID as business scope, authorize it centrally, validate the ACTIVE/current registry binding, resolve the trusted PROJECT context, and only then look up Activity_ID and verify that the record belongs to that Project_ID. Do not trust a client-supplied Spreadsheet_ID or database handle. If backward compatibility requires the old signature temporarily, it must not preserve the current unauthorised local lookup behavior.

### 49.3 Gantt / WBS read and mutation distinctions

- `apiGetGanttAndBaselines` was inspected as a read endpoint; it checks `WBS_Schedule.view` before reading Project, Module, Activity, Task, dependencies and baselines. Target storage remains PROJECT for schedule/baseline and CENTRAL for project metadata/policy.
- `apiSaveProjectWbsDepth` is a compatibility endpoint that checks privileged WBS edit authority before reading Project; it returns the fixed two-tier depth and performs no write in the current implementation.
- `apiQuickUpdateGanttActivity` updates Task schedule/progress fields, recalculates project progress and writes audit under a shared mutation lock. Its catch path attempts a partial-failure audit, but there is no durable cross-file Operation_ID journal/outbox. Target must authorize/resolve first and use the accepted cross-database journal/outbox pattern.
- `apiUpdateLeafActivityProgress` and `apiUpdateChildlessModuleProgress` also update a local row, write audit, then recalculate project rollups. If rollup fails after the record save, the endpoint reports failure and emits best-effort audit; this is not an atomic cross-database transaction. Preserve the explicit uncertain-state semantics and replace the persistence boundary with the approved journal/outbox design during controlled implementation.

### 49.4 Evidence and limitations

Source inspected: `SOURCE_CODE/Code.gs` — `apiGetProjectOverviewData` (529–682), `apiGetProjectWbsAndSchedule` (3068–3180), `apiArchiveProjectLocked_` (3247–3325), `apiCreateProjectLocked_` (1035–1142), `apiUpdateProjectLocked_` (1174–1337), `apiCreateProjectBaselineLocked_` (3624–3720), `apiRecalculateWeightedProgressLocked_` (3772–3867), `apiQuickUpdateGanttActivityLocked_` (3944–4069), `apiUpdateLeafActivityProgress` (1954–2061), and `apiUpdateChildlessModuleProgress` (3869–3935). No source/test files changed. Tests were not run; exact regression-test coverage for F28 was not established. This remains static source evidence only.

### 49.5 Existing regression-test mapping for F28

The existing branch test `tests/wp_si07_frontend_api_alignment.test.js`, test **“F04: Gantt measured-progress authorization uses initialized permission context”** (lines 59–76), invokes `apiQuickUpdateGanttActivityLocked_` with a stubbed Task lookup and asserts that the caller's role reaches the manual-correction privilege check. It covers the measured-progress authorization rule, but it does **not** assert that project authorization occurs before the first `findRecordRowById_` call, nor does it require an explicit Project_ID / registry validation before the local Task lookup. Therefore it is related coverage, not a regression test for F28's ordering defect. Add a focused order assertion and cross-database resolver/registry cases in the controlled implementation/test work package. Test source was inspected only; it was not executed.

## 50. WBS structure save, archive and permanent-delete authorization trace — 2026-12-25

The three WBS save handlers and two structure lifecycle handlers were rechecked against their exact locked implementations.

### 50.1 Confirmed pre-authorization lookup paths (reinforces F03)

- `apiSaveMainWbsLocked_`: when Main_WBS_ID is supplied, it reads the Module by ID and checks record ownership before calling `assertPrivilegedWbsRole_(Project_ID, create/edit)`.
- `apiSaveSubWbsLocked_`: when Sub_WBS_ID is supplied, it reads the Activity by ID and checks ownership before calling `assertPrivilegedWbsRole_(Project_ID, create/edit)`.
- `apiSaveActivityLocked_`: when Activity_ID is supplied, it reads the Task by ID and checks ownership before calling `assertScheduleActivityPermission_(Project_ID, create/edit, existing)`.
- After those initial checks, the save handlers perform additional project policy, parent hierarchy, dependency, reparent, progress and weight reads, followed by writes/rollups/audit. Those later calls are currently active-workbook based and must move to the already-authorized PROJECT context; approval checks for weight changes/reparenting remain additional controls.

These three endpoints are already cited in earlier MDB03 findings as pre-authorization lookup exceptions and reinforce F03. This Section 50 source trace does not create duplicate findings.

### 50.2 Positive structure lifecycle ordering

- `apiSetWbsRecordArchivedLocked_` calls `assertPrivilegedWbsRole_(projectId,'edit')` before record lookup, then verifies Project_ID ownership before hierarchy/child checks and mutation.
- `apiDeleteWbsRecordLocked_` calls `assertPrivilegedWbsRole_(projectId,'delete')` before record lookup, then verifies ownership and checks Progress_Updates, Dependencies, Activity and Task blockers before permanent deletion.
- Preserve these authorization-first and blocker-first sequences when moving reads and writes to a project-specific context. The target must still pass the registry ACTIVE/current verification gate before opening the project DB; current code has no multi-database resolver.

### 50.3 Existing test mapping

`tests/wbs_leaf_regression.test.js` contains relevant tests for the WBS role/assignment/permission guard, Task authorization, permanent-delete blockers, WBS weight approvals, and schedule-date validation. The test source also checks some save-handler structural contracts. However, the guard unit test is isolated from the save handlers and the deletion-blocker test stubs authorization; these tests do not prove that each save endpoint authorizes before its first record lookup or that archive/delete resolve a verified project DB before local reads. A dedicated ordering test matrix should be added during controlled implementation. Test source inspected only; no tests run.
## 51. Progress, weekly report, workload mutation and procurement/financial endpoint trace — 2026-12-25

This batch traced progress-log lifecycle, weekly-report lifecycle, workload mutation/read endpoints, and procurement/financial reads and writes in the current Code.gs source. Static review only; no source or tests were altered.

### 51.1 Pre-authorization record lookup paths — reinforces F03

- `apiSaveProgressLogLocked_` reads an existing Progress_Updates row by Log_ID and checks ownership/review state before `assertPermission_('Progress', create/edit, Project_ID)`. It then performs Module/Activity/Task and correction-log lookups. The first record lookup must move after central authorization and verified PROJECT context resolution.
- `apiSaveWeeklyReportLocked_` reads an existing Weekly_Reports row and checks ownership before `assertPermission_('Weekly_Reports', create/edit, Project_ID)`; it also reads a correction target before mutation. Authorize requested Project_ID and registry binding before any report lookup.
- `apiSaveTeamWorkloadAssignmentLocked_` reads Assignment_ID and checks ownership before `assertPermission_('Team_Workload', create/edit, Project_ID)`. This reinforces F03.
- These are not duplicate findings. They extend F03: a caller-supplied local ID must not reveal record existence/ownership before authorization for the requested Project_ID and the registry gate.

### 51.2 Positive authorization ordering and lifecycle controls to preserve

- `apiDeleteProgressLogLocked_` checks Progress.edit and, for non-team members, Progress.delete before reading the log. It enforces Submitted-only deletion, rejects applied logs, checks team-member ownership, and preserves unknown persistence on delete/audit failure without speculative retry.
- `apiReviewProgressLogLocked_` checks Progress.approve before reading the log. Approval/rejection is immutable after review. Schedule application is a later step; if application fails, approved evidence remains and an application-failure audit is attempted. Target design must represent approval and application as separately reconciled stages.
- `apiDeleteWeeklyReportLocked_` and `apiVoidWeeklyReportLocked_` check Weekly_Reports.delete before lookup, enforce Draft-only permanent deletion and reason-based voiding for retained reports, and preserve partial-failure evidence.
- `apiGetProgressAndWeeklyReports` checks Progress.view and WBS_Schedule source permissions before reading Progress_Updates, Weekly_Reports, Project and WBS hierarchy. Weekly rows are read only when Weekly_Reports.view is present. Target must source central Project metadata/policy from CENTRAL and progress/report/hierarchy rows from verified PROJECT context.

### 51.3 Workload and identity implications

- `apiGetTeamWorkloadData` reads all Projects and Team_Workload rows before filtering visible projects; this reinforces bounded fan-out in F03.
- `apiGetTeamWorkloadData` groups by Employee_ID with Employee_Name fallback (F26). `apiGetProjectEmployeeDirectory` deduplicates by display name (F27).
- `apiSaveTeamWorkloadAssignmentLocked_` has the pre-authorization lookup described in 51.1. `apiDeleteTeamWorkloadAssignmentLocked_` authorizes Team_Workload.delete before lookup.
- Workload rows remain PROJECT-owned. Cross-project rollups must use only globally stable Employee_ID; missing/duplicate identities must be visible data-quality exceptions, not merged by display name.

### 51.4 Procurement and financial controls

- `apiGetProcurementFinancialData` checks Procurement_Logistics.view and Financial_Monitoring.view before reading both project datasets and WBS references. However, it wraps this read path in the Phase 10 mutation ScriptLock; this is unnecessary read-side lock contention and reinforces F14. The target read path should avoid mutation locks unless a measured consistency requirement justifies them.
- `apiSaveProcurementItem`, `apiDeleteProcurementItem`, `apiSaveFinancialItem` and `apiDeleteFinancialItem` check relevant permission before looking up the existing record. Save paths use physical-schema adapters and compensation if write/audit fails; delete paths preserve row values/formulas for restoration if audit fails. These are positive single-workbook controls, but do not replace central journal/local outbox for cross-file writes.
- `apiExportPhase10ReconciliationReport` checks both view permissions before diagnostic reads and emits row/field diagnostics without cell values. It is read-only but takes the Phase 10 mutation lock; target export remains a distinct permission/data-egress event and must not mutate or repair source rows.

### 51.5 Regression-test evidence boundary

Previously inspected WBS tests and Gantt authorization test cover selected role guards, blockers and measured-progress rules, but do not establish authorization-before-first-local-lookup for Progress Log, Weekly Report and workload save paths, nor the future registry gate. No test file was confirmed in this batch as covering these exact ordering cases. Add explicit call-order and context/registry assertions during controlled implementation. Test source was not executed.

Source reviewed: `SOURCE_CODE/Code.gs` — Progress Log save/delete/review, Progress/Weekly Report read/save/delete/void, Team Workload save/delete/read, Procurement/Financial read/save/delete and reconciliation export endpoints. No source/test changes; no tests or live operations performed.

## 52. Cross-module employee identity aggregation review — 2026-12-25

A targeted source scan searched the full current `SOURCE_CODE/Code.gs` for cross-project employee aggregation keys.

- `apiGetTeamWorkloadData` at line 5381, `apiGetExecutiveDashboardData` at line 6622 and `apiGetAlertThresholdsData` at line 7143 each use `(Employee_ID || Employee_Name).toLowerCase()` as the aggregation key.
- This expands F26 beyond the Team Workload page: portfolio dashboard and alert-threshold calculations can also merge different people who share a display name or change identity when Employee_ID is missing.
- `apiGetProjectEmployeeDirectory` remains a separate project-scoped issue (F27): it deduplicates by lower-cased display name and retains the first Employee_ID.
- Target policy remains the accepted MDB02 rule: cross-project aggregation only by a globally stable Employee_ID. Records with missing/unstable IDs must be excluded from cross-project identity rollups and surfaced as data-quality exceptions; do not invent a new global identity from names.
- This scan found exactly three `empId || empName` occurrences in Code.gs. It does not prove other source files or external consumers have no similar logic; those remain subject to final full-source and consumer review.

No additional finding is added; F26 evidence is expanded. No source/test changes, tests run 0, and no live operations.
## 53. Project reference, employee directory, overview, Gantt and export read-path trace — 2026-12-25

This batch traced selected read endpoints and their first authorization/record access sequence in the current Code.gs source. It distinguishes existing positive permission ordering from the missing multi-database registry/context boundary.

### 53.1 Project reference names and employee directory

- `apiGetProjectReferenceNames(Project_ID)` validates nonblank Project_ID, authenticates, calls `assertProjectAssignment_`, then checks composite WBS_Schedule and Team_Workload source permissions before reading Module/Activity/Task, Team_Workload and Projects rows. Its authorization-before-read order is positive and must be preserved. It still reads all datasets through the active-workbook generic helper; target must pass the ACTIVE/current registry gate and use one verified PROJECT context. The Project name is CENTRAL-owned; WBS and workload reference rows are PROJECT-owned.
- `apiGetProjectEmployeeDirectory(Project_ID)` calls `assertPermission_('Team_Workload','view',Project_ID)` before reading workload rows, which is positive. It then groups by lower-cased Employee_Name and retains the first Employee_ID, confirming F27's row-order-dependent identity collapse. Target identity key must be Employee_ID; rows without a stable ID should be separately reported, not name-deduplicated.
- These paths do not create new findings: F01 covers missing trusted database context/registry resolution; F27 covers display-name deduplication.

### 53.2 Project overview

- `apiGetProjectOverviewData(Project_ID)` checks Projects.view and composite source permissions (WBS_Schedule, Deliverables, Risks, Issues, Milestones, Weekly_Reports) before the first Project lookup. Approval rows are read only for Administrator or a user with Approvals.view. This is positive permission-first behavior.
- After authorization, it reads Project metadata plus Module/Activity/Task, Deliverables, Risks, Issues, Milestones, Weekly_Reports and conditionally Approvals. Target split: Projects and policy from CENTRAL; all execution/control datasets from the verified PROJECT database; audit and operation evidence centrally. Preserve conditional Approvals access and data redaction.
- It calculates progress and current ISO reporting week in application code. The static review does not assess correctness of every calculation or live timezone behavior.

### 53.3 Gantt and WBS read endpoints

- `apiGetGanttAndBaselines(Project_ID)` checks Gantt_Chart.view before Project lookup, then reads Project, Module/Activity/Task, Schedule_Dependencies and Project_Baselines. This is positive permission ordering, but all reads still use active-workbook storage. Target requires central Project metadata and one registry-verified PROJECT context for the local hierarchy, dependencies and baselines.
- `apiGetProjectWbsAndSchedule` similarly uses project/module permissions before reading WBS/schedule sources; its full path remains subject to the same trusted resolver, strict local manifest and read-only dependency-integrity rules.
- Existing orphan-task and dependency-integrity diagnostics are read-only and must remain observational; no automatic repair is authorized by these read APIs.

### 53.4 Export paths

- `apiGetProjectModuleReportData(Project_ID,moduleKey)` validates a closed module map, checks module view and export permissions before reading Project and module data. Project Progress additionally requires WBS_Schedule.view. Team Member progress rows are restricted to the submitting user. Procurement/Financial module reads take the Phase 10 mutation lock. Target must preserve closed map, export authorization, row scoping and central export audit while sourcing project records only from verified PROJECT context.
- `apiExportScopedDatasetCsv(datasetKey,Project_ID)` validates a closed dataset key and checks dataset export permission before project-scoped reads. Portfolio mode checks Projects.view and WBS_Schedule.view (or Administrator), then reads all shared Module/Activity/Task rows before filtering eligible projects. This reinforces F03's filter-before-fan-out defect. Export audit occurs after CSV serialization; audit failure returns an uncertain result and withholds verified success. Preserve this no-false-success behavior and make audit provenance central.
- Export operations are data egress; central audit must capture actor, scope, dataset, outcome and Operation_ID without duplicating sensitive export payloads.

### 53.5 Regression-test mapping and limits

Existing WBS/Gantt tests are related to authorization and hierarchy integrity, and export tests may cover allowlists/permissions, but this batch did not confirm exact tests asserting (a) each endpoint's first local read follows assignment + module authorization + registry verification, (b) no active-workbook fallback, or (c) central export audit with cross-database provenance. Treat those as explicit required tests in MDB07. No test files were executed.

Source reviewed: `SOURCE_CODE/Code.gs` — `apiGetSessionContext`, `apiGetBootstrapData`, `apiGetProjectReferenceNames`, `apiGetProjectEmployeeDirectory`, `apiGetProjectOverviewData`, `apiGetProjectWbsAndSchedule`, `apiGetGanttAndBaselines`, `apiGetProjectModuleReportData`, `apiExportScopedDatasetCsv`. No source/test changes; no tests or live operations.
## 54. Existing regression-test mapping — endpoint ordering and multi-database gaps

This section maps selected current source findings to exact existing test files after reading their contents. It distinguishes directly covered behavior from related-but-insufficient tests and future requirements. Tests were not executed.

| Finding / behavior | Existing test evidence | What it proves | What remains unproven / required |
|---|---|---|---|
| F03: composite permission before progress/WBS read | `tests/progress_wbs_permission.test.js` | Progress.view without WBS_Schedule.view is denied before WBS reads in `apiGetProgressAndWeeklyReports`. | Does not cover registry verification, trusted PROJECT resolver, or save-handler first lookup ordering for WBS/Progress/Weekly Report/Workload. |
| F03: workload input validation | `tests/team_workload_server_validation.test.js` | Allocation/date/status validation and API field/WBS validation are present. | Does not assert that `apiSaveTeamWorkloadAssignmentLocked_` authorizes requested Project_ID before Assignment_ID lookup; does not cover DB isolation or registry. |
| F03: portfolio CSV filtering and export | `tests/scoped_csv_contract.test.js` | Dataset allowlist, permission checks, read failure handling and audit-failure uncertainty are covered. | Existing test mocks source readers; it does not assert central Project filtering before any project-local table read or registry-gated per-project fan-out. |
| Project assignment canonical precedence | `tests/project_assignment_canonical_precedence.test.js` | Assignment_Status canonical precedence and compatibility mirror behavior are covered. | Does not prove assignment-store outage is distinguished from empty result in all API paths, or that registry status gates project DB access. |
| API dispatcher | `tests/api_dispatch_contract.test.js` | UI/API parity, allowlist-to-source declarations and dispatcher rejection of unknown names. | Does not prove every endpoint's nested internal call graph, authorization order, or database-context isolation. |
| WBS structure and Gantt authorization | `tests/wbs_leaf_regression.test.js` | Broad WBS hierarchy, validation, archive/delete blockers and selected permission behaviors. | Does not prove every save handler's first local lookup occurs after requested-project authorization and registry verification. |
| Project Controls validation | `tests/project_controls_server_validation.test.js` | Field allowlist, WBS parent/project scope and server-side validation. | Does not establish the Project Controls save endpoint's permission-before-first-record-lookup ordering or multi-DB context binding. |

### 54.1 Other relevant suites already inventoried

- `tests/user_admin_mutation_integrity.test.js`: user administration mutation safeguards; not a durable central operation-journal or multi-tab crash-recovery proof.
- `tests/client_presentation_public_sanitization.test.js` and `tests/client_presentation_generation_integrity.test.js`: current presentation token sanitization, generation and compensation; not the target 64-hex token/hash-only central publication architecture.
- `tests/pmo_digest_dispatch_ledger.test.js` and `tests/pmo_digest_dispatch_integrity.test.js`: current dispatch idempotency, UNKNOWN handling, trigger replacement and stale trigger behavior; not target per-project central configs, typed service identity or registry-routed fan-out.
- `tests/pmo_snapshot_idempotency.test.js` and `tests/pmo_snapshot_scope.test.js`: current snapshot request-key and scope behavior; not target local/central snapshot split with cross-database provenance.
- `tests/database_schema.test.js`, `tests/database_import_preflight.test.js`, and `tests/start_fresh_scope_recovery.test.js`: current V8/legacy schema and lifecycle contract tests; they contain previously recorded source/test/UI discrepancies and do not prove role-specific central/project manifests or safe multi-DB provisioning/migration.
- `tests/weekly_report_contract.test.js` and `tests/weekly_report_mutation_recovery.test.js`: weekly report field/lifecycle/recovery behavior; not first-lookup-before-auth ordering or cross-file journal/outbox.
- `tests/phase10_schema_adapter.test.js`: procurement/financial adapters and compensation; not central/project context or read-lock behavior.

### 54.2 Required new test families in controlled implementation

MDB07 must add explicit tests for:
1. Each API's requested Project_ID authorization and registry verification before first local record/table read.
2. No active-spreadsheet fallback for any project-owned operation.
3. Same local Record_ID in two project DBs cannot cross-read, update, delete or leak existence.
4. Registry missing/duplicate/PENDING/FAILED/stale verification or mismatched manifest denies access, including Administrator.
5. Central project visibility/assignment filter occurs before bounded local DB fan-out.
6. Assignment store unavailable differs from a valid empty assignment set.
7. Cache keys/invalidation include Database_ID and manifest/schema version.
8. Reads/auth/bootstrap/list endpoints do not create/repair tabs or mutate dispatch state.
9. Employee cross-project aggregation requires globally stable Employee_ID; no display-name fallback/dedup.
10. Central audit, local outbox, Operation_ID idempotency and UNKNOWN/reconciliation behavior under partial failures.
11. Presentation hash-only token lookup and revocation/expiry.
12. Scheduler trusted service identity, bounded fan-out and digest UNKNOWN no-blind-resend.
13. Full-content backup verification, typed restore source/destination and role-specific V8 manifests.
14. Export allowlists, project scoping and central audit provenance.

This is a test-design mapping only. No test code was changed or run.
## 55. Full 17-file Apps Script source inventory recheck — 2026-12-25

All 17 current `SOURCE_CODE/*.gs` files were fetched from the active multi-database branch and scanned for API declarations and references to SpreadsheetApp, DriveApp, CacheService, LockService, PropertiesService and ScriptApp. This is a source inventory scan, not a complete semantic review of every call site.

### 55.1 API declaration distribution

- `Code.gs`: 89 `api*` declarations including locked/internal helpers and compatibility alias.
- `Security.gs`: 4 declarations — password login, Google credential login, logout and dispatcher.
- `DatabaseIntegrityVerification.gs`: 1 public integrity verification API.
- `DatabaseManagementAudit.gs`: 1 completeness audit API.
- `DatabaseSchemaRepair.gs`: 1 V8 repair API.
- `ClientPresentation.gs`: 3 presentation routes (scope options, generation, public published-deck retrieval).
- `DigestDispatchLedger.gs`: 2 ledger APIs.
- `PmoDigestTriggers.gs`: 3 declarations including locked config helper.
- `PmoEscalations.gs`: 4 declarations including locked helpers.
- `PmoSnapshots.gs`: 3 declarations including locked capture helper.
- `ProjectControlsRegistry.gs`: 5 declarations including locked save/delete helpers.
- `Database.gs`, `DatabaseSchema.gs`, `DatabaseBackupIntegrity.gs`, `DatabaseSchemaMigration.gs`, `DatabaseSchemaReadOnlyAudit.gs` and `ProgressMeasurement.gs`: no `api*` declarations.

The Code.gs declaration count is higher than the private allowlist because locked implementation helpers and compatibility functions are not public dispatcher entries. API definitions spread across all 17 files; the 81-name dispatcher allowlist remains reconciled separately in Section 48.

### 55.2 Storage and platform surface scan

- Direct `SpreadsheetApp` references were found in Code.gs, Database.gs, DatabaseSchema.gs, ClientPresentation.gs and DigestDispatchLedger.gs. The other files generally call shared helpers/adapters or contain pure logic.
- `DriveApp` references were found in Code.gs, Database.gs and DatabaseSchemaRepair.gs.
- `CacheService` references are in Database.gs; the previously identified table-only cache namespace is still the key multi-database collision risk.
- `LockService` references occur in Code.gs, Security.gs, Database.gs, DatabaseSchemaRepair.gs and DigestDispatchLedger.gs; locks remain script-wide rather than distributed transactions.
- `PropertiesService` references occur in Code.gs, Security.gs, Database.gs, DatabaseSchemaRepair.gs and ClientPresentation.gs; configuration/journal values remain script-wide unless explicitly partitioned.
- `ScriptApp` references occur in Code.gs, ClientPresentation.gs and PmoDigestTriggers.gs; trigger inventory/configuration is script-wide.

This scan confirms no additional Apps Script source file outside the 17-file inventory is currently in scope. It does not prove every indirect helper call is semantically safe; per-endpoint call-graph reconciliation remains the outstanding task.

### 55.3 Target ownership and design consequences

The storage inventory is consistent with the accepted MDB02 design:
- CENTRAL identity/security, project registry, operation journal, publication index, digest configuration/dispatch and portfolio-derived projections must be opened explicitly through central configuration.
- PROJECT business records must be opened only through a trusted server-side registry resolver after authentication, assignment/permission and registry lifecycle verification.
- CROSS operations must declare source/destination contexts and Operation_ID; no active spreadsheet fallback or client-provided Spreadsheet_ID.
- Cache key and invalidation must include database identity and manifest/schema version.
- Script Properties and triggers must be treated as global coordination resources; project-specific configuration belongs in central records, not one mutable global property.
- DatabaseSchema/template/repair/backup/restore paths require typed lifecycle targets and role-specific V8 manifests; ordinary reads must not create or repair tabs.

No source/test files changed, no tests were executed, and no live Sheets/Drive/trigger operations were performed.


## 56. Authentication, authorization helper and dispatcher contract recheck — 2026-12-25

A focused source re-read of `Security.gs` confirms the following exact request and identity behavior:

- `apiDispatch` accepts only the 81-name private allowlist plus password login, Google credential login and logout. It sets the request bearer token in script-global `AUTH_CALL_TOKEN_`, clears the auth-context cache, authenticates before invoking ordinary private APIs, serializes the response, and clears both globals in `finally`. API wrappers are also installed on allowlisted functions for direct calls. The public tokenized presentation endpoint remains outside this guard set.
- `getCurrentUserContextUncached_` resolves the bearer session, then the central Users row; Google OAuth additionally matches the verified session email to the registered user and checks the trusted-admin allowlist. The no-bearer Google identity path also reads Users. These identity tables must remain CENTRAL-only in the target design.
- `buildAuthenticatedUserContext_` loads Role_Permissions through the cache helper and Project_Assignments through the generic active-workbook reader. Assignment-read exceptions are logged and converted to an empty list, so dependency failure is indistinguishable from a legitimate no-assignment result (F15). The target must return a distinct unavailable/fail-closed state, not silently manufacture an empty assignment set.
- `assertPermission_` has an Administrator fast return before the module permission lookup, Project_ID-required check and assignment check (except the special Client_Presentation_Export rule). `assertProjectAssignment_` also returns immediately for Administrator. This is an intentional current privilege shortcut, but it does not satisfy the accepted MDB02 registry invariant. In the target, Administrator may bypass project membership policy only where explicitly allowed; no role may bypass unique registry binding, ACTIVE state, current verification, exact Project_ID/database binding, matching manifest and successful provisioning journal. The helper fast return also currently means a missing Project_ID is not rejected by this helper for Administrator; target project-scoped service contracts must require Project_ID independently and before any local access. This expands the evidence for F04; no new finding is added.
- `apiLoginWithPassword` and `apiLoginWithGoogleCredential` both call `ensureHybridAuthTables_` before validating the submitted credentials/token. That helper can create Auth_Credentials/Auth_Sessions tabs or append missing headers. Login is therefore not observational and may mutate central schema on an unauthenticated request (F02/F11). The target login path must only read a pre-provisioned central auth manifest and fail closed if it is missing or malformed.
- Password login resets/increments credential counters, creates a hashed session row, then writes the LOGIN audit event. Google login likewise creates the session before writing audit. If audit persistence fails after session insertion, the caller can receive an error while a valid session remains persisted. This is an uncertain multi-write outcome; target central journal/idempotency/reconciliation must cover it and must not imply the session was rolled back (F06/F12).
- Session tokens are stored as hashes, but the bearer token is returned to the client once. Existing logout revokes the matching session; current session lookup and all identity reads still route through active-workbook helpers.
- `writeAuditLog_` allocates Audit_ID by scanning the active workbook and appends the legacy ten-field record under ScriptLock. It has no Project_ID, Database_ID, Entity_Type or Operation_ID today; the MDB02 append-only central extension and local outbox correlation remain required.

### 56.1 Preserved controls and target sequence

Preserve password hashing, hashed bearer-session storage, expiry/revocation checks, verified Google issuer/audience/email claims, trusted-admin email policy, server-side role permission ceilings, response sanitization, and dispatcher allowlisting. The target sequence is: resolve explicit CENTRAL configuration → authenticate using read-only central tables → distinguish assignment-store failure from no assignments → authorize requested Project_ID and module action → verify the unique ACTIVE/current registry binding and successful journal → open only the trusted PROJECT database → execute the operation → write central audit/journal and local outbox as applicable. Administrator status never substitutes for the registry gate.

No source/test files changed, no tests were run, and no Apps Script runtime, Sheets, Drive, browser, email or trigger operations were performed. This is static source evidence only; endpoint and nested-service call-graph reconciliation remains in progress.


## 57. Project lifecycle and user-administration mutation sequence recheck — 2026-12-25

A focused Code.gs re-read cross-checked project creation/update/archive and user create/reset/delete paths against the accepted MDB02 ownership and operation-journal design.

### 57.1 Project lifecycle

- `apiCreateProjectLocked_` checks Projects.create before central Project lookup/write. It generates or accepts Project_ID, checks duplicate Projects, prepares the creator Project_Assignments row and writes Project → Assignment → primary Audit_Logs sequentially. It has no stable request key, central registry reservation, Database_Operation_Journal intent, spreadsheet creation, role-specific V8 initialization or verification. Existing partial-failure read-back/audit handling is useful evidence but cannot make these writes atomic or make project creation idempotent. Target is the full MDB02 Save Project provisioning sequence; a Project row must not become operationally selectable until registry and journal verification pass (F07/F13/F29).
- `apiUpdateProjectLocked_` checks Projects.edit before Project lookup and restricts fields to an explicit allowlist. A progress-method/rollup-basis change additionally checks WBS_Schedule.approve before the Project write, then recalculates WBS rollups and attempts a compensating Project policy restore if recalculation fails. This is a positive permission/field-control sequence to preserve, but target execution must split CENTRAL Project metadata/policy from PROJECT WBS data and coordinate the cross-file change with Operation_ID, journal/outbox and reconciliation.
- `apiArchiveProjectLocked_` validates Project_ID and checks Projects.edit before lookup. It refuses to archive while active Module/Activity/Task descendants remain, never cascades child deletion, and uses prior audit evidence to constrain restore status. This is a positive control to preserve. Target must resolve and inspect the verified project DB before changing the CENTRAL Project lifecycle record, and coordinate the local-child precondition plus central archive/audit outcome through a journaled CROSS operation.
- `apiGetClientProjectOptions` checks Client role, Projects.view and central assignments, but returns non-archived Projects without validating registry uniqueness, ACTIVE/current verification or successful provisioning journal. F29 remains the required selector gate; a project with pending/failed/stale DB provisioning must not be presented as operationally selectable.

### 57.2 User administration

- `apiCreateUser` creates an in-memory mutation-stage tracker and acquires the script lock before `apiCreateUserLocked_` performs Users_Admin.create authorization. The tracker itself is not a durable journal. For password users, the locked path calls `ensureHybridAuthTables_`, then reads credentials/users/projects, validates requested Project_IDs, writes Users, optionally changes trusted-admin Script Properties, writes password credentials, creates assignment rows and appends audit. The stage tracker reports partial/uncertain outcomes but its fallback journal is another best-effort Audit_Logs append; it is not the accepted central write-ahead journal.
- `apiAdminResetPasswordLocked_` checks Administrator before reading the target user and credential, then updates the password credential, revokes sessions and appends audit. Preserve authorization-before-target-read and credential/session security. The three writes still need a durable central Operation_ID/journal and explicit uncertain-state reconciliation.
- `apiAdminDeleteUserLocked_` checks Administrator and exact confirmation before target-user lookup. It protects against self-deletion and deletion of the last active trusted Administrator; it writes an intent audit before deleting sessions, credentials, assignments and the user profile. Preserve those safety controls and historical audit retention. Target deletion must be a centrally journaled staged operation, with idempotent per-table completion and read-back.

No new finding is added: F06/F07/F13/F29 cover the cross-write and lifecycle gaps. Existing permission-before-read, explicit field allowlist, child-archive blocker, exact delete confirmation and last-Administrator protection are positive controls to preserve. No source/test files changed; tests run 0; no live operations.


## 58. Database lifecycle, PMO snapshot/control, digest scheduler and presentation cross-check — 2026-12-25

This batch re-read the lifecycle, integrity, repair, snapshot, project-control, digest and presentation source paths to test the target ownership model against concrete helper behavior.

### 58.1 Schema, integrity, repair and audit services

- `validatePMSDatabaseSchema_(spreadsheet)` accepts an optional Spreadsheet object but defaults to `getMasterSpreadsheet_()`; it validates the single V8 manifest against all 30 tabs, ordered headers, duplicates and blanks. The default must be removed from project-facing target calls: central and project-role manifests must be explicit and validated against the already-bound typed context.
- `createPMSDatabaseTemplateFromSchema_()` uses `SpreadsheetApp.create` to make a blank full V8 template. It is not a project database provisioner and does not implement the accepted role-specific PROJECT manifest, project binding metadata, access restrictions or activation journal. Keep template creation distinct from Save Project provisioning.
- `runPMSDatabaseSchemaReadOnlyAudit()` is genuinely marked READ_ONLY and reports all 30 schema tabs, workbook-only tabs and a narrow staging-only header preflight. It nevertheless selects the active workbook through `getMasterSpreadsheet_()`; the preflight expressly reports `liveMutationAuthorized:false` and `READY_FOR_STAGING_ONLY`, not permission to mutate. Target audit must accept a typed CENTRAL or PROJECT binding and the corresponding role manifest.
- `apiVerifyDatabaseIntegrity()` checks the V8 30-tab manifest is present, required tabs, a single declared primary-key header and blank/duplicate primary-key values. It appends a best-effort lifecycle event to Script Properties. It does not certify exact ordered schema headers, foreign keys, Project_ID ownership, cross-database references, registry binding, outbox or complete content integrity. A `COMPLETED` outcome is therefore only completion of this limited key-integrity scan, not a fully healthy database certification (F16).
- `apiAuditDatabaseCompleteness()` is an Administrator-gated adapter that calls `apiGetSystemReadinessStatus()` and appends best-effort Script Properties history. This is a nested public API re-entry rather than a typed internal service call, and the readiness result remains bound to the active workbook. The target must share an internal audit service with explicit context and write durable operation history to the central journal; do not create a second competing schema inventory.
- `apiRepairDatabaseSchemaV8()` is V8-only, Administrator-gated, exact-confirmation protected and takes a ScriptLock. It plans against the active workbook, creates a Drive backup, structurally verifies the copy, persists an in-progress Script Properties journal, then applies ordered create/initialize/header-insert operations with per-operation read-back. Partial failures are recorded as `PARTIAL_UNKNOWN`. This is useful structural hardening but its backup verification is structural, journal is script-wide/non-central, and manifest is full V8 rather than role-specific. The source constant `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_` remains true, so the code's disabled-pending-acceptance branch does not currently act as a runtime gate. Do not invoke or change it during MDB03.
- The completeness audit, schema read-only audit, integrity verification and repair all still use active-workbook or Script Properties context rather than the accepted typed resolver and central operation journal. Legacy V7 migration remains incompatible with the V8-only target and must not be used as an alternative.

### 58.2 Project controls and snapshots

- `apiSaveProjectControlRecordLocked_` resolves the configured table, reads an existing record by caller-provided ID and checks record ownership before calling `assertPermission_`. This confirms F19's pre-authorization local lookup and potential record-existence disclosure. Target order: validate requested Project_ID → central auth/assignment/action authorization → ACTIVE/current registry gate → trusted project DB open → record lookup/ownership → mutation.
- Project Controls save/delete retain explicit field contracts, validation, WBS scope checks and mutation-stage tracking. But the stage tracker is in-memory; save/update/delete and subsequent Audit_Logs append are separate workbook operations. Delete checks permission before record lookup, then deletes the row and writes audit; an audit failure after deletion is an uncertain cross-file result. Target requires Operation_ID, central journal, local outbox and replay/reconciliation.
- `apiGetSnapshotsAndTemplatesData` checks privileged role and Projects.view, computes current metrics through nested dashboard/alert/risk/escalation APIs, reads Projects to determine visible IDs, then reads stored snapshots. Target must filter authorized central Projects first and fan out only to bounded, ACTIVE/current verified project DBs; derived portfolio snapshots need source coverage, watermarks, completeness and calculation version.
- `apiCapturePmoSnapshotLocked_` checks privileged role, Projects.edit and scope before idempotency lookup. Same-key replay returns the existing snapshot; a new request calculates metrics, ensures/creates the optional snapshot tab, appends the snapshot and then audits. This is a useful same-key replay behavior, but the key record and snapshot are not protected by a durable central journal/local outbox and the replay path re-enters a public getter. Preserve immutable same-key replay while moving to typed internal services and journaled local snapshot writes.

### 58.3 Digest scheduler and dispatch ledger

- `apiSaveDigestTriggerConfigLocked_` checks Administrator and Projects.view, validates recipient count/format, creates a replacement Apps Script trigger, persists a single Script Properties configuration, then attempts old-trigger cleanup and writes audit. A cleanup failure is surfaced as a warning; old triggers should be inert because the worker compares event UID with the currently configured UID. If audit fails after config persistence, it reports that configuration was saved and must be inspected before retry. Preserve this explicit uncertain outcome and stale-trigger rejection. Target configuration is central per-project plus optional portfolio, with a single bounded central scheduler and durable audit/journal.
- The scheduled worker verifies the installed trigger UID and occurrence fields, reads script-wide configuration, then calls the public `apiBuildUnifiedPmoDigest` wrapper with a synthetic Administrator-shaped context before dispatching through the idempotency ledger. This is not a durable typed internal service identity and does not implement per-project fan-out; F09/F17 remain. Runtime identity and Apps Script trigger behavior must be tested only in the later non-production runtime gate.
- Digest dispatch reserves a request key, records send-start, sends email, and transitions to SENT/UNKNOWN. It correctly blocks blind resend when delivery outcome is uncertain and marks SENT even if the later audit write fails. Preserve those semantics. The ledger is currently active-workbook storage, may be initialized by mutation paths, and the ledger read API can mark stale PENDING records UNKNOWN (F11/F21).
- `apiReconcilePmoDigestDispatch` currently ensures/reads the ledger and locates the request key before Administrator authorization (F20). It writes the reconciled ledger state before writing audit; audit failure therefore leaves a reconciled record with an explicit error response, which must not be blindly repeated. Target authorization must precede all ledger access and reconciliation must be journaled/idempotent.

### 58.4 Client presentations

- Presentation scope options check privileged role, Projects.view, export view and composite-source permissions before reading, but call `ensureClientPresentationsSheet_()` on the read path. Generation checks role, Projects.edit, export and required module permissions before reading source datasets; it persists deck payload in the active workbook and uses script-wide provider configuration. Target payload remains project-local and generation config/provider secret handling remains central/script configuration only where justified; no paid provider or unapproved external data disclosure.
- Public `apiGetPublishedClientDeckByToken` remains a separate unauthenticated route outside the 81 dispatcher allowlist. It accepts 32-hex raw tokens, searches raw `Share_Token` in the active workbook and returns a sanitized deck payload. Target must resolve a high-entropy 64-hex token against a central SHA-256 hash-only publication index, then fetch the project-local payload after checking publication status, expiry and revocation. Raw tokens must not be centrally stored or logged.

No new finding is added: the observations map to F01/F03/F06/F08/F09/F10/F11/F13/F16/F17/F19/F20/F21/F22/F23/F24. No source or test files changed, no tests were run, and no database, Drive, trigger, email or browser operation was executed.


## 59. Gantt quick update and project/portfolio read-path cross-check — 2026-12-25

### 59.1 Gantt quick update — F28 confirmation

The exact `apiQuickUpdateGanttActivityLocked_` path confirms the existing F28 finding:

1. It looks up the Task row by caller-supplied `Activity_ID` before it knows or authorizes the requested Project_ID.
2. It derives Project_ID from the returned Task row and only then calls `assertPermission_('WBS_Schedule', 'edit', pid)`.
3. It subsequently reads the Project, parent Module and parent Activity, checks ownership/archive/parent-chain consistency, validates manual progress/evidence rules, applies allowed schedule/progress fields and performs the update/recalculation/audit flow.

The later validation is meaningful and must be preserved, but it cannot undo the pre-authorization local lookup or prevent record-existence disclosure. Target API contract must require Project_ID as explicit business scope; central authentication/assignment and WBS_Schedule.edit authorization plus registry ACTIVE/current verification must occur before the trusted PROJECT resolver opens the database or reads Activity_ID. Then verify Task.Project_ID matches the requested project and validate the Module/Activity parent chain. Never infer database scope from a record ID.

### 59.2 Gantt and WBS read endpoints

- `apiGetGanttAndBaselines` checks Gantt_Chart.view before Project lookup and reads Project, Module, Activity, Task, Schedule_Dependencies and Project_Baselines. This is a positive authorization-before-read sequence. Target splits central Project metadata from local WBS/dependency/baseline records and uses the verified project context.
- `apiGetProjectWbsAndSchedule` similarly checks WBS_Schedule.view before Project and WBS/dependency reads, and validates parent chain/progress projections. Preserve those domain validations; target database binding is still required.
- `apiGetProjectRegisterData` authenticates page access, but loads all Module/Activity/Task rows before filtering visible Projects and applying each project's WBS permission. This is F03: target must filter authorized central Projects first, then bounded fan-out to only ACTIVE/current registered project DBs. Unavailable DBs must be reported as unavailable, not silently treated as zero progress.
- `apiGetPortfolioData` checks Portfolio.view and composite-source permissions, then reads Projects and all Milestones/Risks/Issues/Deliverables before filtering visible projects; it subsequently loads all Module/Activity/Task rows before calculating only visible-project summaries. Target must authorize/filter central Project IDs first, then read only relevant local tables from bounded verified DB contexts. Portfolio output must carry source coverage/watermarks/completeness so partial data is never represented as a complete portfolio.
- `apiGetClientProjectOptions` authenticates Client role, Projects.view and assignments, but does not verify unique ACTIVE/current registry binding or successful provisioning journal before returning non-archived Projects. This is F29 and must be enforced before a client project is selectable.

### 59.3 Regression and preservation notes

Preserve Gantt's measurement-method restrictions (quantity/binary values are derived/approval-controlled), privileged manual progress correction with documented reason/evidence, and parent-chain/archive checks. Preserve permission-before-read behavior in the ordinary Gantt and WBS read endpoints. Add future tests that specifically assert F28 rejects an unauthorized or mismatched Project_ID before any Task/Module/Activity lookup, and that same Activity_ID in two project DBs cannot cross-read or mutate. Add portfolio tests for central filter-before-fan-out, registry gate, bounded concurrency and explicit incomplete-source reporting. Existing test inventory does not yet prove these multi-DB properties.

No new finding is added. F03, F28 and F29 remain the governing entries. No source/test files changed; tests run 0; no live operations.


## 60. Exact regression-test mapping for Gantt quick update and V8/V7 contract drift — 2026-12-25

The test source was re-read against Sections 58–59 to distinguish existing domain regression coverage from missing multi-database assertions.

### 60.1 Gantt quick update test

- `tests/wbs_leaf_regression.test.js` includes a Gantt quick-update failure test. It stubs `findRecordRowById_` to return the Task and parent records, stubs `assertPermission_` as an unconditional success, and verifies that a later progress-rollup failure is audited while the Task persistence remains visible. This is useful coverage for the partial-failure path, but it does not assert that authorization precedes the first Task lookup. It does not pass an explicit Project_ID to the quick-update API, test mismatched Project_ID, test same Activity_ID in two project DBs, or exercise the registry resolver. Therefore it does not close F28.
- `tests/progress_wbs_permission.test.js` checks composite Progress/WBS read permission behavior for `apiGetProgressAndWeeklyReports`; it does not cover quick-update first-read ordering or registry verification.
- `tests/api_dispatch_contract.test.js` checks allowlist/dispatcher behavior and selected operation-level guards. It does not assert every endpoint's first local read, nested public API call graph or typed context binding.

### 60.2 Project Controls and snapshot tests

- `tests/project_controls_server_validation.test.js` covers field allowlists, server-owned Project_ID, validation, WBS parent/project scope and uncertain mutation responses after audit failure. Its save harness supplies an existing-record lookup and permission stub but does not assert that permission/registry authorization precedes the lookup. It does not prove separate-database isolation or durable central journal/outbox semantics.
- `tests/pmo_snapshot_scope.test.js` covers visibility filtering, portfolio snapshot scope and some ordering around metric calculation. It does not prove central registry validation, typed PROJECT context, bounded multi-database fan-out, no ensure-tab side effect or central journal/outbox reconciliation.
- `tests/pmo_digest_dispatch_integrity.test.js` covers no-send on source permission failure and selected UNKNOWN/reconciliation behaviors, but not the target central ledger resolver, authorization-before-ledger-lookup, typed trigger service identity or multi-project bounded scheduler.
- `tests/client_presentation_public_sanitization.test.js` currently exercises the 32-hex raw-token lookup contract. It must be deliberately replaced with the accepted 64-hex/hash-only central index and project-local payload tests when the later implementation is authorized; do not keep the legacy token test as proof of target security.

### 60.3 V8/V7 test and UI contract drift

- Current `DatabaseSchema.gs` declares schema version 8. The source integrity verifier requires V8 with 30 tabs. However, `tests/api_dispatch_contract.test.js` still asserts `PMS_DATABASE_SCHEMA_VERSION_ = 7`, expects a V7 30-tab/462-header UI message, and expects template creation to remain disabled under the V7 explanation. This is a stale regression assertion relative to the accepted V8-only source/target contract and must be reconciled during controlled test modernization; it is not evidence that V7 is an approved target.
- This exact test drift reinforces F10 and the need for a single V8 manifest contract across source, UI, test fixtures and lifecycle operations. The target project database manifest is a role-specific subset/extension derived from V8, not a V7 alternative.

### 60.4 Required MDB07 assertions

Add explicit tests that: (a) quick Gantt update requires Project_ID and authorizes/validates registry before any Task lookup; (b) the same Activity_ID in two project DBs cannot cross-read or mutate; (c) Project Controls save rejects unauthorized requests before lookup; (d) Project Controls delete/update plus audit are journal/outbox reconciled; (e) snapshot capture/replay uses verified local context and central idempotency; (f) digest reconciliation authorizes before ledger lookup and uses durable central ledger; (g) trigger worker uses a typed service identity and bounded project fan-out; (h) public deck token lookup uses a 64-hex token hash and local payload; (i) schema source/UI/test fixtures agree on V8 and role-specific manifests. These are future test requirements, not tests executed in MDB03.

No new finding is added. Existing findings F03/F08/F09/F10/F11/F13/F17/F19/F20/F22/F23/F24/F28 remain the governing entries. No source/test files changed and no tests were run.


## 61. Remaining user administration, employee identity and module-report endpoint trace — 2026-12-25

### 61.1 User administration endpoints

- `apiGetSessionContext` returns the authenticated context from the shared auth resolver; it does not independently resolve a project database. Target identity/session/role/assignment records remain CENTRAL-only and authentication reads must not create schema.
- `apiUpdateUserLocked_` checks Administrator before reading the target Users list, then ensures auth tables, validates assigned Project_IDs against central Projects, checks last trusted Administrator demotion, reads credentials, validates profile/login constraints and performs profile/credential/assignment changes with stage tracking and audit. Authorization-before-target-read is positive and must be preserved. The ensure helper remains a read/mutation-side effect; multiple central sheet/property writes still lack durable write-ahead journal/reconciliation.
- `apiToggleUserStatusLocked_` checks Users_Admin.edit before target lookup, prevents self-deactivation and last trusted Administrator deactivation, updates Users, revokes sessions on deactivation, updates trusted-admin Script Properties and writes audit. Preserve these safety checks; target must journal the central multi-store outcome and reconcile Script Properties/session changes. The script lock serializes but does not make these writes atomic.
- `apiGetUsersList` checks Users_Admin.view before reading but calls `ensureHybridAuthTables_()` on the read path, potentially creating/repairing auth tabs. It redacts to a fixed client-safe user projection and derives assignment list from canonical Project_Assignments. Keep redaction and canonical assignment behavior; move all schema preparation to controlled lifecycle operations.
- `apiGetRoleAccessAdminData` checks Projects.view before reads and strips password/secret/token/hash fields. `resolvePhase12TabName_('roles')` resolves to Role_Permissions, not legacy Roles. Keep the sensitive-field redaction and do not repurpose the excluded legacy Roles tab.
- Existing `tests/user_admin_mutation_integrity.test.js` verifies shared lock release, last-Administrator protection, selected stage/uncertain outcomes, reset confirmation and UI no-blind-retry warnings. It does not prove durable central journal semantics, multi-store crash recovery, central resolver use, or that all auth reads are side-effect free. Existing assignment precedence tests cover canonical Assignment_Status versus legacy Is_Active fallback, not assignment-store outage versus an empty assignment set (F15).

### 61.2 Employee directory and workload endpoints

- `apiGetProjectReferenceNames` requires Project_ID, authenticates, checks assignment and WBS_Schedule/Team_Workload composite source permissions before reading. Preserve its positive authorization-before-read ordering; target still requires the registry gate and typed PROJECT context.
- `apiGetProjectEmployeeDirectory` checks Team_Workload.view before reading local workload records, but deduplicates by lower-cased Employee_Name and keeps the first Employee_ID. This confirms F27; target directory identity must be Employee_ID-based where globally stable, with missing/ambiguous IDs reported as data-quality exceptions rather than silently merged by display name.
- `apiGetTeamWorkloadData` checks Team_Workload.view for the requested project, then reads all central Projects and all Team_Workload rows before constructing visible-project utilization. It groups by Employee_ID or falls back to Employee_Name. This confirms F26 and the need for bounded authorized fan-out plus Employee_ID-only cross-project aggregation.
- Existing `tests/team_workload_server_validation.test.js` covers allocation/date/status validation, WBS relationship checks and partial-failure audit reporting for create/update/delete. It does not prove Employee_ID global stability, no display-name fallback, auth/registry before first local read, same-ID isolation or bounded cross-project reads. `tests/project_assignment_canonical_precedence.test.js` covers canonical assignment status but not unavailable-store semantics.

### 61.3 Project module reports

- `apiGetProjectModuleReportData` uses a closed module map, checks module view and export permissions before Project lookup and data read, and applies submitter scoping for Project Team Member progress exports. It reads Team_Workload by Assigned_Project_ID rather than Project_ID. Phase 10 reports use a mutation lock even for read-only normalization. Preserve the closed allowlist, separate export permission and submitter scoping; target report sources are project-local and export audit is central. Procurement/financial report reads should not take mutation locks absent a write requirement.
- No new finding is added. Findings F05/F06/F09/F11/F14/F15/F17/F25/F26/F27 continue to cover the observed cache, journal, trigger, side-effect, lock, assignment-store and identity issues. No source/test files changed; tests run 0; no live operations.


## 62. WBS-depth compatibility, readiness/session, authentication and restore-alias trace — 2026-12-25

This batch reviewed the exact endpoint bodies and related security helpers in Code.gs and Security.gs. It is static source inspection only.

### 62.1 Legacy WBS-depth endpoint

- `apiSaveProjectWbsDepth(projectId, depth)` is retained as a backward-compatible endpoint while the dashboard uses a fixed two-tier hierarchy. It calls `assertPrivilegedWbsRole_(projectId, 'edit')`, reads the Projects row by Project_ID and returns `{success:true, depth:2, fixed:true}`; the supplied depth is not persisted and no schema or hierarchy change occurs.
- `assertPrivilegedWbsRole_` authenticates, calls `assertProjectAssignment_` (which requires a nonblank Project_ID and checks assignment for non-Administrators), checks the privileged project-role set, then calls `assertPermission_`. This is a positive authorization-before-Project-row-lookup control to preserve.
- The Projects lookup still uses the active-workbook generic helper and there is no registry/current-verification gate or typed CENTRAL context. The endpoint is not a reason to add a configurable hierarchy feature; keep it as a compatibility no-op until a controlled retirement decision. It is not a separate finding; F01/F04 govern the missing trusted context and registry gate.
- No dedicated existing test was found for this endpoint or its ignored depth argument. MDB07 should test assignment/role/registry ordering, fixed response semantics, and that a caller cannot use it to alter hierarchy depth.

### 62.2 Readiness and session-context endpoints

- `apiGetSystemReadinessStatus(activeProjectId)` checks privileged management role, then Projects.view permission, before reading the workbook. It reads the active workbook/schema, returns spreadsheet ID/name as readiness/display metadata, checks the current user's visible Apps Script trigger inventory and reads the single Script Properties digest configuration. It reports unknown trigger inventory as unknown rather than zero and reports final acceptance/cutover as pending/not authorized.
- The readiness response's spreadsheet ID is display/readiness metadata, not a client database-routing selector. Preserve that distinction; never accept it back as authority for project storage.
- Its authorization-before-read ordering is useful, but schema validation remains full V8 active-workbook validation and digest status remains script-wide/current-user scoped. Target readiness must report central and project DB roles separately, with role-specific manifests, registry/journal verification and explicit coverage; trigger visibility must not be presented as a global inventory when the API only sees the current user's triggers. This is covered by F01/F09/F10/F16.
- `apiGetSessionContext()` returns the authenticated user context assembled by `getCurrentUserContext_`. It does not establish a database context. Dispatcher authentication and session resolution currently read central-intended identity/session/policy tables through active-workbook helpers.
- `buildAuthenticatedUserContext_` catches Project_Assignments read failures and logs them, then returns an authenticated context with an empty assignment list. This conflates an unavailable assignment store with a genuinely empty assignment set (F15). The target must propagate a typed CENTRAL data-unavailable error and must never downgrade an outage to an empty authorization result.
- Existing `api_dispatch_contract.test.js` covers allowlist parity and dispatcher invocation, but no dedicated test was found for readiness or session-context database isolation, assignment-store outage semantics, or the no-active-workbook invariant.

### 62.3 Login, dispatcher and logout security boundary

- `apiDispatch` accepts only the private allowlist plus the explicit password-login, Google-login and logout exceptions; it resets request token/context globals in a finally block. Authenticated calls resolve the session before invoking the endpoint. Preserve the closed allowlist, request cleanup and server-side authorization checks.
- Password login and Google credential login both call `ensureHybridAuthTables_` before credential validation. That helper can create Auth_Credentials/Auth_Sessions tabs or append missing headers. This is an unauthenticated schema mutation path and reinforces F02/F11; authentication tables must be provisioned in CENTRAL before login and login must be read-only with respect to schema.
- Password login retains salted password-hash comparison, failed-attempt counters/temporary lockout, active-user checks and prohibition on password login for Administrator accounts. Google login retains issuer, audience, verified-email and expiry checks, plus trusted-Administrator validation. Preserve these controls.
- Both login routes insert a hashed-token session before writing LOGIN audit. An audit failure can leave a persisted session even if the caller sees a failed response; this is the previously recorded F06/F12 journal/reconciliation issue. The target must correlate session creation and audit intent/outcome through the central durable journal without logging raw bearer tokens.
- `findValidAuthSession_` hashes the supplied token, checks expiry and revocation, and returns the session only when valid. `apiLogout` revokes the current session. Preserve hashed-token storage and expiry/revocation semantics, but route all session access through explicit CENTRAL context.
- `assertProjectAssignment_` requires Project_ID, but permits Administrator assignment bypass. `assertPermission_` also returns early for Administrator for most modules before its ordinary required-Project_ID/assignment checks. Endpoint-specific helpers may perform assignment first, but this is not a registry check. The accepted target still requires explicit Project_ID for project-scoped operations and the same unique ACTIVE/current registry, manifest and successful provisioning-journal gate for every role, including Administrator (F04).
- No login/logout/session test currently proves read-only auth schema, central-only routing, audit-failure reconciliation or registry-before-project access. Existing security tests cover selected authentication/authorization behavior, not the multi-database contract.

### 62.4 Database import/restore compatibility aliases

- `apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId)` is a direct alias to `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)`; it is a full schema-defined application-data restore, not a selective row/tab import. It is allowlisted and inherits the restore helper's Administrator guard.
- `apiPreviewDatabaseImportFromGoogleSheet(sourceSpreadsheetId)` is a source compatibility alias to `apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId)`; it is not in the private dispatcher allowlist. The preview/restore sourceSpreadsheetId is an explicit source descriptor. The destination is currently `getMasterSpreadsheet_()` (active workbook), so this is not a project database resolver.
- Preserve the existing restore protections: Administrator authorization, source/destination identity check, read-only preflight, destination full-workbook backup, operation journal, ScriptLock, per-table progress, destination read-back, explicit uncertain/DO NOT RETRY result after mutation begins, and preserved workbook-only tabs. The operation remains sequential/non-atomic and does not have an independent second server-side confirmation gate.
- No restore/import operation was executed. Do not call these aliases during MDB03. Later lifecycle design must separate typed destination role/context from explicit source descriptor, use the role-specific V8 manifest, require a fresh preflight/backup and durable central journal, and block blind retry/recovery.
- Existing dispatcher tests assert Admin guards on the underlying preview/restore functions and allowlist parity for the import alias; they do not directly assert the alias-to-full-restore behavior, no-selective-import contract, or source/destination context separation. Add these as MDB07 tests.

### 62.5 Batch conclusion

No new finding is added. Existing F01/F02/F04/F06/F09/F10/F11/F12/F15/F16 govern the observed issues. Positive controls to preserve are the WBS-depth assignment/role check before Project lookup, readiness permission checks before reads, closed dispatcher allowlist and request cleanup, strong credential/session validation, hashed session tokens, logout revocation, and restore preflight/backup/journal/read-back/uncertain-outcome safeguards. No source or test files changed; tests run: 0; no live Sheets/Drive/runtime/browser operations were performed.


## 63. WBS archive/delete, Progress Log review/delete, Weekly Report retention and workload delete trace — 2026-12-25

This batch traced the locked mutation handlers and relevant existing test suites. Static source/test inspection only; no tests were run.

### 63.1 WBS archive and permanent delete

- `apiSetWbsRecordArchivedLocked_` calls `assertPrivilegedWbsRole_(Project_ID, 'edit')` before the first record lookup. The helper authenticates, requires Project_ID, checks assignment for non-Administrators, checks privileged project role and WBS_Structure.edit. It then verifies record ownership.
- Archive checks active child Activities/Tasks before archiving a Module or Activity. Restore checks parent Module/Activity exists, belongs to the same Project_ID and is not archived; Task restore also requires a valid Activity parent. It writes the record, audits, recalculates Project progress and records partial failures if roll-up/audit fails.
- `apiDeleteWbsRecordLocked_` similarly requires WBS_Structure.delete through the privileged WBS helper before record lookup. It verifies ownership, reads Progress_Updates, Schedule_Dependencies, Activity and Task rows, and blocks deletion when children, progress history or dependencies remain. Delete, primary audit and Project roll-up are separately stage-tracked; partial failures are audited without masking the original error.
- Preserve these authorization-before-read, parent/child, history/dependency blocker and partial-failure controls. They still use active-workbook storage and do not provide typed PROJECT context or durable cross-file journal/outbox; target all local reads/writes through the registry-verified context and central Operation_ID.
- Existing WBS tests cover archive/restore ordering, delete blockers, hierarchy integrity and partial-failure auditing. They do not prove the future registry gate, no-active-workbook fallback or same local ID isolation across project DBs.

### 63.2 Progress Log review and delete

- `apiDeleteProgressLogLocked_` requires Project_ID/Log_ID, checks Progress.edit first, and for non-Team Members also checks Progress.delete before looking up the log. It verifies project ownership, permits deletion only for unreviewed Submitted logs that have not been applied, and limits Project Team Members to their own submissions. Delete/audit failures trigger a persistence reread and partial-failure evidence; no speculative retry.
- `apiReviewProgressLogLocked_` checks Progress.approve before looking up the log. It accepts only Approved/Rejected decisions, verifies project ownership and Submitted state, and prevents rejection of an already applied log. It writes review state and primary audit before optional schedule application. Application failures are separately audited; immutable reviewed evidence and stale/duplicate application guards must be preserved.
- The application helper receives the already-authorized review context and applies approved evidence to the matching active Task or eligible leaf Activity, validates parent chain, measurement method, quantities/percentages and milestone evidence, updates the execution target, recalculates Project roll-up and audits each stage. This review/apply sequence is a multi-write operation and needs central journal/local outbox semantics in MDB07; preserve its explicit separation between evidence submission and reviewer-triggered application.
- Existing progress lifecycle and WBS regression suites cover review state, immutable evidence, application idempotency/stale snapshots and partial-failure handling. They do not prove registry-before-local-read, typed context or durable cross-database recovery.

### 63.3 Weekly Report delete and void

- `apiDeleteWeeklyReportLocked_` and `apiVoidWeeklyReportLocked_` both require Project_ID and check Weekly_Reports.delete before schema-header validation or the first Report_ID lookup. They verify same-project ownership.
- Hard delete is limited to Draft reports. Submitted, Approved and legacy reports must be voided with a reason; voiding retains the row, actor, timestamp and reason, and blocks Draft/already-Voided/unsupported states. Approved reports may be voided but remain retained. Write/audit failures reread persistence and record partial outcomes.
- `assertWeeklyReportRetentionHeaders_` verifies required lifecycle/provenance headers and fails without adding columns. It runs after authorization. Preserve this non-mutating schema guard and lifecycle rules; route it to explicit PROJECT context and move any schema migration to the governed migration lifecycle.
- `tests/weekly_report_mutation_recovery.test.js` directly covers lock release, Draft delete partial failure, void reason/retention and immutable hard-delete restrictions. Contract tests cover lifecycle/correction/provenance. These tests do not establish registry/context or first-read authorization under multi-DB routing.

### 63.4 Team Workload delete

- `apiDeleteTeamWorkloadAssignmentLocked_` checks Team_Workload.delete before looking up Assignment_ID, then verifies Assigned_Project_ID matches the requested project. It deletes the row and writes audit as separately tracked in-memory mutation stages; the returned Operation_ID is generated after the writes and is not a durable write-ahead journal key.
- Preserve authorization-before-lookup, Assigned_Project_ID ownership and uncertain mutation reporting. Target local storage through PROJECT context and reserve a central Operation_ID/journal intent before mutation; the operation identifier must exist before writes and be shared with the outbox/audit path.
- `tests/team_workload_server_validation.test.js` covers delete audit failure/uncertain outcome and UI refresh, but not authorization-before-first-lookup, registry verification, same-ID cross-DB isolation or durable journal recovery.

### 63.5 Cross-handler comparison and findings impact

- The positive ordering above does not close F03: save handlers for Progress Logs, Weekly Reports and Team Workload still perform existing-record lookup/ownership checks before module permission. The delete/review/archive handlers show useful ordering to preserve while correcting those save paths.
- The in-memory stage tracking and audit-after-write patterns remain subject to F06/F13; active-workbook routing remains F01; registry parity for Administrators and other roles remains F04.
- No new finding is added. No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser operations were performed.


## 64. Baseline, weighted recalculation, childless Module progress and Gantt/WBS read trace — 2026-12-25

### 64.1 Baseline capture

- `apiCreateProjectBaselineLocked_` checks WBS_Schedule.approve before the first Projects lookup, then reads the Project and project-filtered Module, Activity, Task and active dependency rows to construct a versioned snapshot of progress policy, schedule, hierarchy and dependencies.
- It generates a revision number and Baseline_ID, enforces the Sheets 50,000-character cell limit, inserts Project_Baselines, reads back and validates the stored JSON, and audits the operation. Existing failure paths distinguish insert/read-back/audit uncertainty; no speculative retry is allowed.
- Preserve approval-before-read, complete snapshot provenance, size guard, read-back and partial-failure audit. Target all snapshot sources in one verified PROJECT context and correlate baseline insertion/audit with a pre-write central Operation_ID and local outbox event.
- Existing WBS regression tests cover baseline helper success/uncertain failure and insert/audit partial failures, but do not prove the public endpoint's registry-before-read or durable cross-DB journal contract.

### 64.2 Weighted progress recalculation

- `apiRecalculateWeightedProgressLocked_` checks WBS_Schedule.approve before reading the Project. If the method changes, it validates and writes the new Project.Progress_Method, then recalculates WBS roll-ups. A roll-up failure triggers an attempt to restore the previous method and audit the rollback; rollback/audit failures are separately surfaced. Successful recalculation is audited and may capture a weighted-recalculation baseline.
- Preserve permission-before-read, method validation, rollback only when the roll-up fails, uncertainty reporting and final audit-before-success. The Project policy update, local roll-up, central summary projection, baseline capture and audit must become an explicit cross-context operation with durable journal/outbox and provenance; a script lock alone is not a distributed transaction.
- Existing `wbs_leaf_regression.test.js` covers method rollback, audit failures and baseline helper failure paths; `project_progress_integrity.test.js` covers canonical method normalization and selected read contracts. These do not prove the target central/local transaction sequence or registry gate.

### 64.3 Childless Module progress

- `apiUpdateChildlessModuleProgress` requires Project_ID and Main_WBS_ID, calls the privileged WBS edit guard before the Module lookup, verifies ownership and active state, and validates the full hierarchy before allowing progress changes only when the Module has no active child Activities and no orphan Tasks.
- It enforces measurement-method restrictions, manual evidence/remarks, finite 0–100 progress, and audit/read-back uncertainty; it recalculates Project progress and preserves manual/technical weighting behavior.
- Preserve the privileged authorization-before-lookup, leaf eligibility, orphan rejection, measurement/evidence and roll-up contracts. Target local PROJECT hierarchy reads/writes plus central policy/summary projection through explicit contexts and Operation_ID.
- Existing tests cover lock, childless eligibility, measurement method, manual evidence and roll-up behavior, but not the registry gate or multi-database routing.

### 64.4 Gantt and WBS read endpoints

- `apiGetGanttAndBaselines` checks Gantt_Chart.view before Project lookup; `apiGetProjectWbsAndSchedule` checks WBS_Schedule.view before Project lookup. Both then read the Project and hierarchy/dependency sources, build shared progress/dependency projections and surface orphan/relationship diagnostics.
- Preserve these permission-before-read controls, shared calculation projections, active dependency filtering, parent-chain/orphan diagnostics and Gantt's monitoring-only progress boundary. In the target architecture, read only the requested verified PROJECT database; never preload another project's rows or convert unavailable data to zeros.
- F28 remains the separate quick-update exception: `apiQuickUpdateGanttActivityLocked_` still looks up Task by Activity_ID and derives Project_ID before permission. Do not infer that the read endpoints' positive ordering closes F28.

### 64.5 Regression evidence and conclusion

- `wbs_leaf_regression.test.js` contains broad baseline, rollback, childless Module, Gantt and WBS behavior coverage. `project_progress_integrity.test.js` and `progress_measurement_contract.test.js` cover selected calculation/schema wiring. The reviewed tests do not establish registry verification, typed contexts, same-ID isolation, bounded fan-out or durable central journal/outbox.
- No new finding is added. Existing F01/F03/F04/F06/F12/F13 govern active-workbook routing, pre-authorization save lookups, Administrator registry gate, multi-write uncertainty and audit provenance. No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser operations were performed.


## 65. Executive/alert/schedule-risk aggregation, unified digest and Phase 10 read trace — 2026-12-25

### 65.1 Executive dashboard and alert thresholds

- `apiGetExecutiveDashboardData` checks Projects.view and composite Team_Workload/Progress/Weekly_Reports/WBS_Schedule source permissions before its first read. It reads the central-intended Projects set, derives visible Project_IDs, then loads all Module/Activity/Task rows and workload rows before filtering workload by Assigned_Project_ID. The WBS rows are not restricted at storage-read time to the visible set.
- `apiGetAlertThresholdsData` checks privileged management role, Projects.view and Team_Workload/Financial_Monitoring/Procurement_Logistics source permissions before reads. It derives visible Projects, then loads workload, financial and procurement rows from the shared workbook and filters afterward.
- Both endpoints contain cross-project Employee_ID-or-Employee_Name fallback behavior already recorded as F26. Target must not merge people by display name; use a proven globally stable Employee_ID or surface an identity-quality exception.
- Preserve the current permission-before-read checks and the distinction between unavailable source data and valid zero values. Target must first filter CENTRAL Projects/assignments, then fan out only to each eligible ACTIVE/current verified PROJECT database within a bounded batch. Missing/unavailable DBs must be marked incomplete with source watermarks, never silently omitted or treated as zero. F03/F26 apply.

### 65.2 Schedule Risk and Cross-Module Work

- `apiGetScheduleRiskData` and `apiGetCrossModuleWorkData` check privileged management role, Projects.view and composite WBS_Schedule/Milestones/Deliverables/Permits permissions before reading. They load Projects to derive visible IDs, then load shared Activity/Task/Milestone/Deliverable/Permit sources and filter by visible project afterward.
- Preserve bounded lookahead input, date validation, actual-versus-forecast/baseline distinctions, completed-event suppression, permit-expiry handling, and explicit failure for invalid populated dates or unavailable required sources.
- Target uses central visibility filtering before bounded per-project reads. Every source row is local to its verified project DB; central portfolio projections must include coverage, as-of/watermark, completeness and calculation version. Do not flatten partial data into an apparently complete portfolio list.
- `tests/schedule_risk_schema_v2.test.js` covers schema-v2 Activity baseline/Task forecast dates, fallbacks, completed events, permit expiry, invalid dates and missing sources. It does not prove multi-DB registry gates, bounded fan-out or completeness provenance.

### 65.3 Unified digest and email dispatch

- `apiBuildUnifiedPmoDigest` checks privileged management role and Projects.view, then calls the public executive dashboard, alert-threshold and schedule-risk API functions. These nested public wrapper calls repeat authorization and independently read the active workbook rather than sharing one typed request context.
- `apiDispatchPmoDigestEmail` checks privileged management role and Projects.view, validates a UUID request key and recipient list (including a 50-recipient bound), then rebuilds the digest server-side before dispatch. It does not trust a caller-supplied body as the authoritative digest. Preserve this control.
- Existing digest ledger tests cover request-key idempotency, changed-attribute rejection, one-send behavior, UNKNOWN on uncertain mail response, no automatic resend, stale PENDING transition, Administrator reconciliation and SENT_AUDIT_FAILED handling. Preserve all these semantics; email provider exactly-once is not guaranteed.
- Target internal service composition should pass one immutable typed context and shared operation correlation instead of re-entering public API wrappers. The bounded central scheduler must resolve each project independently from central config/registry. UNKNOWN remains a reconciliation state, never a blind retry. Existing F09/F13/F17/F20/F21 remain applicable.

### 65.4 Procurement/Financial read serialization

- `apiGetProcurementFinancialData` acquires the Phase 10 shared mutation lock, checks Procurement_Logistics.view and Financial_Monitoring.view, then reads the two source tables and builds schema-compatibility diagnostics/summary values.
- The lock is also used by Phase 10 CRUD and is explicitly tested as a consistent-snapshot serialization contract. Do not remove it based solely on the fact that the endpoint is a read. In the multi-database design, the lock scope and cross-file consistency must be reconsidered; correctness must be provided by explicit context/snapshot/versioning, with any lock optimization based on measured evidence.
- `tests/phase10_schema_adapter.test.js` covers schema compatibility, project scoping, CRUD compensation, permission-before-identity lookup, and shared read/write lock behavior. It does not establish typed database context or cross-database consistency.

### 65.5 Findings and test conclusion

- This batch adds no new finding. F03/F09/F13/F17/F20/F21/F26 continue to cover pre-filter portfolio reads, scheduler/digest context, cross-file uncertainty, nested public wrapper calls, digest reconciliation and employee identity. Preserve positive permission-before-read, source validation, bounded user options, digest server rebuild and no-blind-resend semantics.
- No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser or email operations were performed.


## 66. Procurement/Financial CRUD and project-module report export trace — 2026-12-25

### 66.1 Procurement and Financial writes

- `apiSaveProcurementItem` and `apiSaveFinancialItem` run under the shared Phase 10 mutation lock, require Project_ID, and check the relevant create/edit permission before schema compatibility checks and existing-record identity lookup. Updates verify record ownership and WBS Module scope before persistence.
- Both paths use the Phase 10 physical-schema adapter, fail closed when required fields cannot be mapped safely, and preserve legacy/canonical compatibility without deleting raw fields. Updates retain prior values and attempt rollback when primary audit fails; create paths recover/inspect insert uncertainty. Preserve these field/identity/compensation controls.
- `apiDeleteProcurementItem` and `apiDeleteFinancialItem` check delete permission before record lookup, verify Project_ID ownership, capture physical row values and formulas, delete, invalidate cache and audit. Failed row deletion invokes recovery helpers; audit/compensation outcomes are surfaced. Preserve formula-aware recovery and no-cross-project deletion.
- These paths still resolve active-workbook storage and use script-wide lock/cache. Target project-local typed context and central audit/journal/outbox; physical row indexes and storage adapters remain server-only. Operation_ID must be reserved centrally before writes rather than inferred after the event.
- `tests/phase10_schema_adapter.test.js` explicitly covers permission-before-identity lookup, project-scoped CRUD, canonical/legacy conflict handling, duplicate identities, create/update/delete compensation, formula restoration and shared lock serialization. This is positive existing coverage, but not proof of multi-DB context, registry verification or durable central journaling.

### 66.2 Project module reports

- `apiGetProjectModuleReportData` uses a closed module-to-table map; rejects unknown module keys before reads; checks module view and export permissions before Project lookup and source-table reads. Project Progress export additionally requires WBS_Schedule.view. Team Workload rows are scoped by Assigned_Project_ID; other module rows use Project_ID.
- It preserves submitter scoping for Project Team Member Progress exports and performs central audit after report generation. Phase 10 report reads share the Phase 10 lock for a consistent snapshot.
- Preserve the closed export allowlist, distinct export permission, submitter scoping, Assigned_Project_ID semantics, and audit behavior. Target local PROJECT reads and central export audit, with no client-supplied database selector.
- Existing report/CSV tests cover selected closed-map, permission and output-sanitization behavior. They do not prove registry-before-open, cross-project same-ID isolation or cross-file export audit reconciliation.

### 66.3 Findings and conclusion

- No new finding is added. Positive authorization-before-lookup and compensation controls should be preserved; F01/F03/F06/F12/F13/F14/F18 continue to govern active-workbook routing, remaining save-path ordering, durable operation/audit correlation, lock scope and export egress controls.
- No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser or email operations were performed.


## 67. Project lifecycle and overview/register/portfolio read trace — 2026-12-25

### 67.1 Project creation

- `apiCreateProjectLocked_` checks Projects.create before Project_ID allocation/duplicate lookup. Non-default progress policy/roll-up selections additionally require WBS_Schedule.edit. It validates project fields and rejects client progress overrides.
- Current writes are sequential: Projects row, creator Project_Assignments row, then Audit_Logs. The handler rereads Project and assignment state and reports partial persistence/audit outcomes, but there is no request-key idempotency, registry reservation, database provisioning or central write-ahead Database_Operation_Journal. This confirms F07 and F06/F13; do not mistake the current create handler for the accepted MDB02 Save Project provisioning flow.
- Target Save Project must use the accepted 17-step MDB02 provisioning contract, create exactly one project workbook, initialize the project V8 manifest, verify exact binding and only then expose ACTIVE/selectable state. No source implementation in MDB03.

### 67.2 Project update and archive/restore

- `apiUpdateProjectLocked_` checks Projects.edit before Project lookup and uses a closed project-field allowlist. Changes to progress method/roll-up policy require WBS_Schedule.approve; it updates central-intended Project metadata, recalculates progress, attempts rollback on roll-up failure, captures a policy baseline and audits uncertain outcomes.
- This is a cross-domain write today because project metadata and WBS execution rows share the same workbook. Target must split CENTRAL Projects metadata from PROJECT WBS roll-up and central derived summary projection, with one Operation_ID, journal/outbox, provenance and explicit recovery. Preserve field allowlist, approval gate, rollback boundary and baseline capture.
- `apiArchiveProjectLocked_` checks Projects.edit before Project lookup, blocks archive until Module/Activity/Task children are archived, and restores prior Project_Status from audit history (or requires explicit status for legacy records). It reads local child state before archive. Target must resolve the verified PROJECT context after central authorization and inspect local children before changing central business status/registry lifecycle. Do not conflate Project_Status with database registry state.

### 67.3 Project Overview

- `apiGetProjectOverviewData` checks Projects.view and all required composite source permissions before Project lookup. It then reads Project, WBS, Deliverables, Risks, Issues, Milestones and Weekly Reports; Approvals are read only for Admin or Approvals.view.
- Preserve permission-before-read, optional Approvals authorization, archived project handling and shared progress projection. Target local sources come from one verified PROJECT context; central Project metadata and derived portfolio summary remain central. Incomplete/unavailable source data must remain explicit, not be coerced to zero.

### 67.4 Project Register and Portfolio

- `apiGetProjectRegisterData` first checks page access, but currently reads all Module/Activity/Task rows before reading/filtering visible Projects and before its per-project WBS_Schedule.view check. This is a direct instance of F03: data access precedes project-specific authorization and visible-project filtering.
- `apiGetPortfolioData` checks Portfolio.view and composite source permissions first, but reads all Projects, Milestones, Risks, Issues and Deliverables before filtering visible projects; it later reads all Module/Activity/Task rows and indexes them by Project_ID. This reinforces F03 and the target central-first/bounded fan-out requirement.
- Preserve closed source composition, permission checks, archive filters, project filters, weighted progress projections and current no-zero-on-unavailable semantics. Target must filter eligible Projects and assignments in CENTRAL first, then open only unique ACTIVE/current verified project DBs within a bounded fan-out, report coverage/watermarks/completeness and distinguish unavailable from zero.
- Client project selector remains F29: it must require the same verified registry and successful provisioning journal gate before displaying an operationally selectable project.

### 67.5 Regression coverage and conclusion

- Existing tests cover project create partial-persistence/audit stages, update progress-method rollback, archive child blockers/restore status, overview/Gantt progress projection and portfolio visibility/weighting. They do not prove request-key idempotent provisioning, registry-before-open, central-first filter-before-local-read, bounded fan-out or cross-database journal/outbox.
- No new finding is added. F01/F03/F04/F06/F07/F13/F29 remain applicable. No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser operations were performed.


## 68. WBS Module/Activity/Task save and leaf-progress authorization-order trace — 2026-12-25

### 68.1 Existing-record save ordering

- `apiSaveMainWbsLocked_` looks up an existing Module by Main_WBS_ID and checks its Project_ID ownership before calling `assertPrivilegedWbsRole_`. Only after that does it check any changed weight approval and read Project/hierarchy rows. This confirms a pre-authorization existence/ownership lookup under F03.
- `apiSaveSubWbsLocked_` similarly looks up an existing Activity by Sub_WBS_ID and checks ownership before privileged WBS edit/create authorization. It then evaluates weight/reparent approval, execution mode, parent Module, child Task references and reparent synchronization. This is the same F03 first-read ordering defect; preserve the later approval, parent-chain, reparent and compensation controls.
- `apiSaveActivityLocked_` looks up an existing Task by Activity_ID and checks Project_ID ownership before `assertScheduleActivityPermission_`. It then validates Module/Activity parent chain, dependencies, schedule and measurement contracts; synchronizes dependencies; writes/audits Task; and recalculates Project progress. This is also F03 and should be fixed only by authorizing requested Project_ID/action and passing the registry gate before the first local lookup.
- Target order for all three: validate explicit business Project_ID and action; authenticate/authorize central role and assignment; verify unique ACTIVE/current registry, exact Project_ID/database binding, role manifest and successful provisioning journal; open the trusted PROJECT context; then look up the record and verify its stored Project_ID/parent ownership. Do not accept client Spreadsheet_ID.

### 68.2 Leaf Activity progress

- `apiUpdateLeafActivityProgress` requires Project_ID/Sub_WBS_ID and checks privileged WBS edit/assignment before calling `getActivityExecutionState_` and reading the Activity/parent Module. It rejects non-leaf Activities, invalid parent chains and archived parents; applies measurement/evidence validation, writes progress, audits, recalculates roll-up and audits roll-up failure.
- Preserve this positive authorization-before-read behavior and the Activity-only leaf rule. Target still requires the same registry/current verification gate and typed PROJECT context before execution-state reads.

### 68.3 Existing tests and regression gap

- `tests/wbs_leaf_regression.test.js` covers privileged WBS role/assignment/permission, Task authorization, hierarchy, parent-chain, dependency, progress measurement, reparent compensation, partial-write/audit and leaf progress behavior. It does not assert that Main_WBS_ID/Sub_WBS_ID/Activity_ID lookup occurs only after permission and registry verification.
- `tests/progress_wbs_permission.test.js` verifies Progress and WBS_Schedule source permissions before WBS lookup in the Progress endpoint; it does not cover these three WBS save first-lookups.
- Future MDB07 tests must instrument the first local lookup for each create/update endpoint, prove unauthorized requests do not invoke it, require explicit Project_ID, reject mismatched registry bindings, and use identical local IDs in two project DBs to prove isolation.

### 68.4 Findings and conclusion

F03 is reinforced; no separate finding is added. F01/F04 still govern active-workbook routing and registry checks for every role; F06/F13 govern Task/Activity/Module multi-write and reparent/dependency/audit uncertainty. Preserve all existing hierarchy, measurement, dependency, reparent compensation and partial-failure safeguards. No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser operations were performed.


## 69. Progress/Weekly Report, workload and project-reference read endpoints — 2026-12-25

### 69.1 Progress and Weekly Reports

- `apiGetProgressAndWeeklyReports` requires Project_ID, checks Progress.view and WBS_Schedule source permission before reading. It filters Progress_Updates by Project_ID and applies submitter-only scoping for Project Team Members. Weekly Reports are read only when the authenticated role permission map grants Weekly_Reports.view. It then reads Project and WBS rows to construct current progress projection/diagnostics.
- Preserve separate Progress/WBS source permissions, submitter scope, optional Weekly Report visibility, immutable history and shared progress projection. Target all records from one registry-verified PROJECT context and central audit/journal where applicable. Unavailable required source must be explicit, not represented as empty history or zero progress.

### 69.2 Team Workload and employee directory

- `apiGetTeamWorkloadData` checks Team_Workload.view for the requested Project_ID, then reads all central Projects and all shared Team_Workload rows to build project assignments and cross-project utilization. It filters visible projects after the full read and groups by Employee_ID or falls back to Employee_Name (F26). It also reads Module/Activity references for display.
- `apiGetProjectEmployeeDirectory` checks Team_Workload.view before reading Assigned_Project_ID-scoped rows, but deduplicates by lower-cased Employee_Name and retains the first Employee_ID (F27).
- Preserve the positive permission-before-read behavior and Assigned_Project_ID as the workload ownership key. Target CENTRAL visibility first, bounded reads from verified project DBs, and Employee_ID-only cross-project aggregation where global stability is proven. Within one project, missing/duplicate identity must be a quality exception; do not silently merge different people by display name.

### 69.3 Project reference names

- `apiGetProjectReferenceNames` requires Project_ID, authenticates, checks project assignment and composite WBS_Schedule/Team_Workload permissions before reading Module/Activity/Task, Team_Workload and Project reference data. This is a positive authorization-before-read path.
- Preserve its closed project scope and reference projection; add the ACTIVE/current registry gate and explicit PROJECT context before local reads. Do not use the returned display maps as authoritative identity or permission data.

### 69.4 Regression mapping

- `tests/progress_wbs_permission.test.js` covers Progress.view plus WBS_Schedule.view before WBS lookup; it does not cover registry resolution or every report read.
- `tests/progress_reporting_security.test.js` covers evidence-only submission and explicit reviewer application UI separation, not multi-DB routing.
- `tests/team_workload_server_validation.test.js` covers workload input validation and selected partial failures, not Employee_ID-only identity or bounded fan-out.
- `tests/project_assignment_canonical_precedence.test.js` covers canonical assignment status precedence, not assignment-store unavailable-versus-empty.
- No new finding is added. F01/F03/F15/F26/F27 remain applicable. No source/test files changed; tests run: 0; no live operations.


## 70. Digest trigger status, configuration and scheduled worker trace — 2026-12-25

### 70.1 Trigger status read

- `apiGetDigestTriggerStatus(activeProjectId)` checks privileged management role and Projects.view before reading. It loads Projects to derive visible Project_IDs, inventories Apps Script triggers visible to the current user, reads the single Script Properties configuration and returns bounded history filtered to visible projects.
- It explicitly reports trigger inventory scope as CURRENT_USER and preserves unknown inventory/configuration states rather than treating unavailable as zero. Recipients are exposed only to Administrator. Preserve these disclosure and unknown-state controls.
- Target configuration/history is central and project-aware; trigger visibility must remain clearly distinguished from global trigger existence. The status API must not use the current user's trigger inventory as proof that no trigger exists for other identities.

### 70.2 Trigger configuration write

- `apiSaveDigestTriggerConfigLocked_` checks Projects.view and then requires Administrator before validating the target Project_ID, frequency/hour and up to 50 recipients. It installs a replacement trigger first, validates its unique ID, persists the replacement configuration to Script Properties, and only then deletes older matching triggers. On config persistence failure it attempts to delete the replacement and retains the prior config. Audit failure after config save is an uncertain outcome.
- Preserve replacement-before-cleanup and UID gating, hour 0 support, recipient validation, cleanup warnings and fail-closed invalid config. Target configuration is central PMO_Digest_Configurations with a bounded central scheduler; each scheduled project target is independently resolved through the registry. No one-project Script Properties singleton.
- Existing `tests/pmo_digest_dispatch_integrity.test.js` covers hour 0, stale trigger identity, replacement-before-delete, cleanup failure and lock behavior. It does not prove central per-project configuration, trusted worker context or bounded registry-verified fan-out.

### 70.3 Scheduled worker

- `runScheduledPmoDigestTrigger_` reads Script Properties, fails closed on unavailable/invalid configuration, ignores disabled/stale trigger UID, validates recipients, builds the digest via the public `apiBuildUnifiedPmoDigest` function and dispatches through the idempotent ledger using a synthetic Administrator-shaped audit context and scheduled-trigger identity.
- Preserve trigger UID validation, stale trigger no-op, occurrence-key idempotency, recipient bounds, server-generated digest and ledger UNKNOWN/no-blind-resend. Target must use a trusted internal job descriptor, not a synthetic public Administrator identity; central scheduler selects bounded project targets and resolves each registry binding. Runtime behavior and Apps Script trigger execution identity remain unverified.
- No trigger was created/deleted and no scheduled worker or email was executed.

### 70.4 Conclusion

No new finding is added. F09/F13/F17/F20/F21 remain applicable to script-wide configuration, synthetic worker identity, nested public API calls, ledger reconciliation and UNKNOWN handling. No source/test files changed; tests run: 0; no live operations.


## 71. Client Presentation, escalation, snapshot and Project Controls service trace — 2026-12-25

### 71.1 Client Presentation

- `apiGetPresentationScopeOptions` checks privileged management, Projects.view, Client_Presentation_Export.view and composite WBS/Permits/Milestones/Deliverables/Risks permissions before calling `ensureClientPresentationsSheet_`. It then reads Project and project source data. The permission ordering is positive, but the ordinary scope-options read can create/initialize the presentation tab (F23).
- `apiGenerateClientPresentation` checks privileged management, Projects.edit, Client_Presentation_Export.export and source-module permissions before generation. It validates scope/WBS selection limits, uses the presentation storage helper, writes the local deck payload and audit. The provider/API configuration remains in Script Properties; external generation provider use must remain zero-cost and data disclosure must be separately approved before any future execution.
- `apiGetPublishedClientDeckByToken` is a separate unauthenticated public route, not the private dispatcher. It accepts 32-hex raw token, searches Share_Token in the active workbook, requires PUBLISHED status and sanitizes the deck. Current route has no central hash index or explicit expiry/revocation gate. Target is 64-hex high-entropy token, central SHA-256 hash-only publication record, exact verified PROJECT payload resolution, expiry/revocation and unchanged response sanitization (F08/F22).
- Preserve public read as a narrow capability-token route; never require a normal user session for published deck access and never expose raw token in logs, audit or central index.

### 71.2 Escalations

- `apiUpsertEscalationItemLocked_` derives PROJECT versus PORTFOLIO scope, checks privileged management authority, then checks Projects.edit for project scope or portfolio escalation authority for portfolio scope before ensure-sheet and data writes. It creates/updates parent and project-link rows separately, audits and refreshes via nested public `apiGetEscalationsData`.
- Preserve the distinct central portfolio parent/link ownership and project-local escalation records, normalized/deduplicated linked Project_IDs, active-project validation, authority boundary and compensation/uncertain-state reporting. Target internal service call with typed CENTRAL/PROJECT contexts, no ensure-on-read, one Operation_ID/journal/outbox and no public-wrapper re-entry.
- `apiGetEscalationsData` is lock-protected and returns project/portfolio rows under role/visibility checks; ensure helpers and active-workbook reads remain incompatible with the target context model.

### 71.3 PMO Snapshots

- `apiGetSnapshotsAndTemplatesData` checks privileged management and Projects.view, computes current metrics, derives visible Projects and reads saved snapshots. Preserve project/portfolio visibility and source-coverage semantics; target central-first visibility, project-local snapshots and central portfolio-derived snapshots with provenance.
- `apiCapturePmoSnapshotLocked_` checks privileged management, Projects.edit and portfolio scope authority before processing an idempotency key. Same-key replay reads the existing snapshot and returns the refreshed collection without recalculating or appending. New capture computes metrics, ensures the optional snapshot tab, appends a row, audits and refreshes via nested public getter.
- Preserve same-key replay, collision-resistant snapshot identity, scope guard and audit. Move tab creation to provisioning, keep local project snapshots separate from central portfolio projections, add source coverage/watermarks/calculation version and durable central journal/outbox. No ordinary read may create a tab.

### 71.4 Project Controls

- `apiGetProjectControlRegistry` checks the configured module view permission before reading registry records and WBS references. Preserve this permission-before-read behavior and the closed field contracts.
- `apiSaveProjectControlRecordLocked_` validates registry key/field allowlist, then looks up existing record and checks ownership before module create/edit permission. This confirms F19; target must authorize requested Project_ID/action and pass registry gate before local record lookup.
- `apiDeleteProjectControlRecordLocked_` checks module delete permission before record lookup, verifies Project_ID, deletes and audits with in-memory mutation stages. Preserve positive ordering, field/WBS validation and uncertain outcomes; target typed PROJECT context plus durable central Operation_ID/journal/outbox.

### 71.5 Existing tests and findings

- Client Presentation suites cover storage headers, scope, collision-resistant Deck_ID, generation compensation, publication status and sanitization. The public token suite still tests legacy 32-hex raw-token lookup; replace with 64-hex/hash-only central index and expiry/revocation tests.
- Snapshot suites cover scope, idempotency and escalation parent/link governance; they include stale V7 migration assertions that must be reconciled to the V8-only target during controlled MDB07 test modernization.
- Project Controls suite covers field/WBS validation and uncertain create/update/delete outcomes, but not F19 authorization-before-first-lookup or typed context/registry.
- No new finding is added. F01/F03/F06/F08/F11/F13/F17/F19/F22/F23/F24 remain applicable. No source/test files changed; tests run: 0; no live Sheets/Drive/runtime/browser/trigger/email/provider operations were performed.


## 72. Preliminary WP-MDB03 exit-gate assessment — 2026-12-25

This is a preliminary gate assessment, not a WP closure or owner acceptance.

| Gate | Status | Evidence / remaining condition |
|---|---|---|
| 1. Allowlist and source declaration reconciliation | **PASS** | 81 unique allowlisted names; all have source declarations and appear in the endpoint matrix and audit. Password login/logout dispatcher exceptions, public presentation route and compatibility aliases are separately identified. |
| 2. Exact endpoint call-graph evidence | **PASS** | Sections 16–71 trace all 81 allowlisted endpoints and special routes at source level, including first authorization/storage ordering, nested services, side effects, audit/recovery and test gaps. Remaining defects/uncertainties are explicitly listed under F01–F29 and assigned downstream; PASS denotes completed audit evidence, not remediation. |
| 3. Apps Script platform/storage inventory | **PASS** | All 17 .gs files were inventoried for SpreadsheetApp, DriveApp, CacheService, LockService, PropertiesService and ScriptApp use; direct active-workbook paths and script-wide services are classified. |
| 4. CENTRAL/PROJECT/CROSS ownership | **PASS** | Target allocation and mixed-scope rules align with accepted MDB02 manifests and ownership decisions; no V7 schema target introduced. |
| 5. Critical/High design resolution and WP allocation | **PARTIAL** | F01–F29 have target controls and downstream WP dependencies. Section 75 consolidates DR-01–DR-07 recommended technical defaults and DR-08 legacy presentation-link continuity choice; Gate 5 remains PARTIAL pending owner acceptance. |
| 6. Explicit uncertainty/untraced endpoint disposition | **PASS** | F01–F29 and special routes are explicitly dispositioned in Sections 62–74. PASS means documented disposition, not defect remediation. |
| 7. Regression risk-to-test mapping | **PASS** | Section 74 maps every F01–F29 finding to relevant existing tests and explicit future assertions. No tests were executed; PASS is documentation/mapping only. |
| 8. Governance/schema/branch constraints | **PASS** | V8-only, zero-cost, no scope expansion, existing-data preservation and branch restrictions remain intact. No source/test/live operation occurred. |
| 9. Tracking-document consistency | **PASS** | All seven tracking documents are synchronized to Sections 75–76 and the same current gate/decision disposition. |
| 10. Owner acceptance | **PENDING** | WP-MDB03 remains In Progress — Design Only. User must explicitly accept its exit before MDB04 design begins. |

### 72.1 Current disposition

WP-MDB03 is not closed. Gates 1, 3, 4, 6, 7 and 8 are evidenced as satisfied. Gate 5 requires owner acceptance of DR-01–DR-08; Gate 10 requires explicit owner acceptance of WP-MDB03 exit. Do not start MDB04 design/implementation, source changes, provisioning, migration, deployment, merge, cutover or live validation based on this preliminary assessment.

### 72.2 Findings and evidence baseline

- Current findings register: 29 findings — 4 Critical, 14 High, 11 Medium (F01–F29).
- Source inventory: 17 Apps Script .gs files and 2 HTML files.
- Existing test inventory: 35 .test.js files. Tests executed during MDB03: 0.
- Current branch remains `pms-multidb/project-isolated-databases`; only the seven tracking documents were changed in the reviewed batches.
- No live Apps Script, Google Sheets, Drive, trigger, email, provider, browser or production operation was performed.

### 72.3 Next audit work

Obtain owner acceptance of DR-01–DR-08 in Section 75, then obtain explicit WP-MDB03 exit acceptance. Gates 1,2,3,4,6,7,8,9 are PASS; known defects remain open for their assigned downstream work packages. Ask the user only for the documented owner decisions; do not ask for routine schema/table allocation.


## 73. 81-endpoint evidence locator and route disposition — 2026-12-25

This locator ties every dispatcher allowlist endpoint to the detailed source evidence in Sections 16–71. It is a navigation index, not a substitute for reading the cited call graph or closing the findings listed there.

| Domain | Allowlisted endpoints | Source evidence |
|---|---|---|
| Authentication/user administration (9) | apiGetSessionContext; apiGetBootstrapData; apiGetUsersList; apiGetRoleAccessAdminData; apiCreateUser; apiUpdateUser; apiAdminResetPassword; apiAdminDeleteUser; apiToggleUserStatus | Sections 24, 56, 61, 62 |
| Project register/lifecycle (7) | apiGetClientProjectOptions; apiGetProjectRegisterData; apiGetProjectOverviewData; apiCreateProject; apiUpdateProject; apiArchiveProject; apiGetPortfolioData | Sections 27, 53, 57, 59, 67 |
| WBS/schedule (13) | apiGetProjectWbsAndSchedule; apiGetGanttAndBaselines; apiCreateProjectBaseline; apiRecalculateWeightedProgress; apiQuickUpdateGanttActivity; apiSaveMainWbs; apiSaveSubWbs; apiSaveActivity; apiSetWbsRecordArchived; apiDeleteWbsRecord; apiSaveProjectWbsDepth; apiUpdateLeafActivityProgress; apiUpdateChildlessModuleProgress | Sections 30, 38–40, 50–53, 59, 62–64, 68 |
| Progress/weekly reports (7) | apiGetProgressAndWeeklyReports; apiSaveProgressLog; apiDeleteProgressLog; apiReviewProgressLog; apiSaveWeeklyReport; apiDeleteWeeklyReport; apiVoidWeeklyReport | Sections 38–40, 51, 63, 69 |
| Team workload (5) | apiGetProjectEmployeeDirectory; apiGetProjectReferenceNames; apiGetTeamWorkloadData; apiSaveTeamWorkloadAssignment; apiDeleteTeamWorkloadAssignment | Sections 38–40, 51–53, 61, 63, 69 |
| Procurement/financial (6) | apiGetProcurementFinancialData; apiSaveProcurementItem; apiDeleteProcurementItem; apiSaveFinancialItem; apiDeleteFinancialItem; apiExportPhase10ReconciliationReport | Sections 28, 38–40, 58, 65–66 |
| Portfolio analytics/exports (5) | apiGetExecutiveDashboardData; apiGetAlertThresholdsData; apiGetScheduleRiskData; apiGetCrossModuleWorkData; apiExportScopedDatasetCsv | Sections 27, 38–40, 53, 59, 65 |
| Project Controls (3) | apiGetProjectControlRegistry; apiSaveProjectControlRecord; apiDeleteProjectControlRecord | Sections 30, 44, 58, 61, 71 |
| Escalations/snapshots (4) | apiGetEscalationsData; apiUpsertEscalationItem; apiGetSnapshotsAndTemplatesData; apiCapturePmoSnapshot | Sections 28–30, 44, 58, 71 |
| Digest/trigger lifecycle (6) | apiBuildUnifiedPmoDigest; apiDispatchPmoDigestEmail; apiGetPmoDigestDispatchLedger; apiReconcilePmoDigestDispatch; apiGetDigestTriggerStatus; apiSaveDigestTriggerConfig | Sections 24, 28, 44, 58, 65, 70 |
| Client Presentation (2) | apiGetPresentationScopeOptions; apiGenerateClientPresentation | Sections 28, 44, 58, 71 |
| Database lifecycle/readiness (12) | apiGetSystemReadinessStatus; apiAuditDatabaseCompleteness; apiGetDatabaseLifecycleHistory; apiVerifyDatabaseIntegrity; apiCreateDatabaseBackupCopy; apiCreateDatabaseTemplateCopy; apiPreviewDatabaseRestoreFromGoogleSheet; apiRestoreDatabaseFromGoogleSheet; apiImportDatabaseFromGoogleSheet; apiRepairDatabaseSchemaV8; apiMigrateDatabaseSchemaV7; apiStartFreshDatabase | Sections 31, 44, 58, 62 |
| Project module report export (1) | apiGetProjectModuleReportData | Sections 53, 61, 66 |
| Google login (1) | apiLoginWithGoogleCredential | Sections 24, 56, 62 |

**Count check:** 81 allowlisted endpoint names across the 14 domain groups. Special routes outside the allowlist remain separately classified: `apiLoginWithPassword` and `apiLogout` are dispatcher exceptions; `apiGetPublishedClientDeckByToken` is a separate public unauthenticated capability route; `apiPreviewDatabaseImportFromGoogleSheet` is a non-allowlisted compatibility alias to full restore. `apiLoginWithGoogleCredential` is allowlisted and receives special login handling.

**Remaining sign-off:** The locator establishes a section reference for every allowlisted name. The cited sections provide source-level semantic evidence for all 81 allowlisted endpoints and special routes. F01–F29 remain open defects/controls assigned to downstream packages; Gate 2 PASS denotes completed audit evidence, not implementation or production readiness.


## 74. F01–F29 regression evidence and explicit gap map — 2026-12-25

The table distinguishes related existing test coverage from the exact multi-database assertion still required. Test names are not claims of execution. The repository currently contains 35 .test.js files; none were executed during MDB03.

| Finding | Relevant existing test evidence | Required future regression / remaining gap |
|---|---|---|
| F01 active-workbook routing / trusted resolver | api_dispatch_contract.test.js; database_schema.test.js; aggregate_source_availability.test.js | Prove every repository call uses immutable typed context; reject active-spreadsheet fallback and caller Spreadsheet_ID; two-project isolation |
| F02 central authentication/schema | api_dispatch_contract.test.js; user_admin_mutation_integrity.test.js; project_assignment_canonical_precedence.test.js | Login schema is read-only; all auth/session/policy tables resolve CENTRAL; auth failure fails closed |
| F03 authorization-before-lookup / bounded fan-out | progress_wbs_permission.test.js; wbs_leaf_regression.test.js; weekly_report_mutation_recovery.test.js; team_workload_server_validation.test.js; project_controls_server_validation.test.js; scoped_csv_contract.test.js | Assert forbidden local lookup/read is never invoked before requested Project_ID permission and registry validation; central filter before bounded fan-out |
| F04 Administrator registry gate | project_assignment_canonical_precedence.test.js; api_dispatch_contract.test.js | Administrator cannot open missing/duplicate/inactive/stale/mismatched registry or unsuccessful provisioning journal |
| F05 cache namespace collision | No dedicated cache partition regression identified | Same table name across CENTRAL and two PROJECT DBs must never collide; invalidation uses identical full key |
| F06 durable multi-write journal | user_admin_mutation_integrity.test.js; project_controls_server_validation.test.js; wbs_leaf_regression.test.js; pmo_digest_dispatch_integrity.test.js | Crash/replay across central journal and local outbox; one Operation_ID; read-back and UNKNOWN reconciliation |
| F07 idempotent project provisioning | wbs_leaf_regression.test.js; project_assignment_canonical_precedence.test.js provide related create/assignment coverage | Same request key creates at most one DB; changed payload rejected; partial provision reconciles without blind retry |
| F08 presentation token hardening | client_presentation_public_sanitization.test.js; client_presentation_generation_integrity.test.js | Replace raw 32-hex token lookup with 64-hex/hash-only central index, project binding, expiry/revocation |
| F09 scheduler identity/fan-out | pmo_digest_dispatch_integrity.test.js; pmo_digest_dispatch_ledger.test.js | Trusted internal worker descriptor, central per-project config, registry-gated bounded fan-out and runtime identity verification |
| F10 V8 lifecycle contract | api_dispatch_contract.test.js; database_schema.test.js; database_import_preflight.test.js | Remove stale V7 assertions; test V8 role-specific manifests and explicit lifecycle target/source descriptors |
| F11 read-side effects | client_presentation_generation_integrity.test.js; pmo_snapshot_scope.test.js; pmo_snapshot_idempotency.test.js; pmo_digest_dispatch_ledger.test.js | Ordinary reads/login do not create tabs or mutate ledger state; explicit repair/reconciliation owns mutations |
| F12 audit provenance | user_admin_mutation_integrity.test.js; project_controls_server_validation.test.js | Central audit preserves legacy rows and records Project_ID, Database_ID, Entity_Type and Operation_ID |
| F13 cross-file uncertainty/email UNKNOWN | pmo_digest_dispatch_integrity.test.js; pmo_digest_dispatch_ledger.test.js; project_controls_server_validation.test.js; user_admin_mutation_integrity.test.js | Prepared/committed outbox, idempotent ingestion, evidence-based UNKNOWN reconciliation; never blindly resend |
| F14 lock/property/trigger scope | phase10_schema_adapter.test.js; pmo_digest_dispatch_integrity.test.js | Preserve tested snapshot serialization; prove lock ordering, central critical sections and bounded scheduler behavior under concurrency |
| F15 assignment store unavailable vs empty | project_assignment_canonical_precedence.test.js | Inject CENTRAL assignment-store failure and prove explicit dependency error, not empty assignment |
| F16 backup/integrity completeness | database_schema.test.js; database_import_preflight.test.js | Separate structural/content verification; test formulas, rows, foreign keys, project binding, registry and outbox integrity |
| F17 nested public wrappers/read helpers | api_dispatch_contract.test.js; pmo_snapshot_scope.test.js; pmo_digest_dispatch_integrity.test.js; client_presentation_generation_integrity.test.js | Internal services share one typed context; no public API re-entry or ensure-on-read |
| F18 export data egress | scoped_csv_contract.test.js; progress_reporting_security.test.js; phase10_schema_adapter.test.js | Central export audit records actor, Project_ID, dataset, outcome and source coverage; no cross-project leakage |
| F19 Project Controls save lookup | project_controls_server_validation.test.js | Prove module permission and registry gate occur before first record lookup; same local ID in two projects |
| F20 digest reconciliation lookup | pmo_digest_dispatch_ledger.test.js | Unauthorized Administrator-only reconciliation cannot read ledger or distinguish Request_Key existence |
| F21 digest ledger read mutation | pmo_digest_dispatch_ledger.test.js | Listing is observational; stale PENDING transition occurs only through explicit authorized reconciliation |
| F22 cross-service active-workbook/nested calls | project_controls_server_validation.test.js; pmo_snapshot_scope.test.js; pmo_digest_dispatch_integrity.test.js; client_presentation_generation_integrity.test.js | Typed CENTRAL/PROJECT service composition, no public wrapper re-entry, registry and bounded fan-out |
| F23 ensure-on-read side effects | client_presentation_public_sanitization.test.js; pmo_snapshot_scope.test.js | Assert presentation/snapshot/escalation/auth reads never create tabs or headers |
| F24 mutation/audit uncertainty | pmo_digest_dispatch_integrity.test.js; pmo_digest_dispatch_ledger.test.js; pmo_snapshot_idempotency.test.js; project_controls_server_validation.test.js | Durable central journal/outbox and recovery after write succeeds but audit/second context fails |
| F25 User List schema mutation | user_admin_mutation_integrity.test.js | apiGetUsersList never calls ensure/create/append-header helpers; missing CENTRAL auth schema fails closed |
| F26 Employee_Name fallback | team_workload_server_validation.test.js | Same display name with different Employee_IDs never merges; missing/unstable Employee_ID produces quality exception |
| F27 Employee Directory display-name dedup | team_workload_server_validation.test.js | Two distinct Employee_IDs with same name remain distinct; stable identity is primary key |
| F28 Gantt quick-update pre-authorization lookup | wbs_leaf_regression.test.js; progress_wbs_permission.test.js | Explicit Project_ID, permission/assignment/registry before Task lookup; same Activity_ID across two project DBs |
| F29 Client selector registry gate | project_assignment_canonical_precedence.test.js | Selector requires unique ACTIVE/current registry, exact binding and successful provisioning journal before returning selectable Project |

### 74.1 Coverage disposition

The risk-to-test mapping is now explicit for F01–F29. Where no dedicated test exists, the gap is recorded as a required future regression rather than silently treating related tests as sufficient. This satisfies the documentation portion of Gate 7; it does not mean tests passed or that multi-database behavior is implemented.

The open endpoint/uncertainty inventory is F01–F29 plus the special routes in Section 73. Gate 6 is therefore PASS as a documentation/disposition requirement: no known defect or special route is silently omitted. Gate 2 is PASS for source-level semantic audit evidence; known defects remain open under F01–F29. No source/test files changed; tests run: 0.


## 75. WP-MDB03 technical decision register — recommended defaults for owner acceptance

The source and test mapping review is complete at design-evidence level. This register converts the seven open technical choices from Section 12.4 into bounded recommendations. It does not authorize source implementation, migration, deployment or live operations.

| ID | Decision | Recommended default | Reason / consequence |
|---|---|---|---|
| DR-01 | Central database ID configuration | Store one explicit `PMS_CENTRAL_SPREADSHEET_ID` in trusted Script Properties, with a configuration version and documented owner-controlled rotation/recovery. Validate it at request start; fail closed if missing, inaccessible or schema-mismatched. | No active-spreadsheet fallback; no client exposure; simple zero-cost server configuration. |
| DR-02 | Internal context authenticity | Create contexts only through private server-side factories; track issued objects in a module-private WeakSet/WeakMap and freeze with Object.freeze. Validate factory issuance at repository boundaries. Never serialize Spreadsheet handles/context. | Prevents caller-shaped objects and mutable global “current DB” state; compatible with request-local Apps Script V8 object lifetimes, subject to MDB07 unit/runtime verification. |
| DR-03 | Registry/journal freshness | Do not cache registry ACTIVE state, latest provisioning outcome or verification status initially. Re-read CENTRAL on each project operation; require unique binding, ACTIVE, current verification, exact Project_ID/Spreadsheet_ID/manifest match and latest successful journal. Invalidate derived caches on lifecycle transitions. | Prioritizes fail-closed correctness. Add TTL only after measured performance evidence and a separately accepted staleness bound. |
| DR-04 | Cache namespace and sensitive tables | Key project/central data as `db:<Database_ID>:<Manifest_Hash>:<Cache_Version>:<Table>`; invalidation uses the exact same key. Do not cache credentials, sessions, role policy or assignments initially. Authorization and registry checks precede any data-cache read. | Prevents same-name table collisions and stale permission/registry decisions. |
| DR-05 | Locking strategy | Retain ScriptLock as the initial correctness boundary for central ID reservation, registry/journal transitions and existing multi-write critical sections; keep critical sections short. Do not claim per-project locks. Do not hold mutation locks across external provider/email calls or unbounded fan-out. Keep the tested Phase 10 snapshot lock until a measured replacement consistency contract exists. | Avoids inventing unsupported locking guarantees; cross-file correctness comes from journal/outbox/reconciliation, not a lock. |
| DR-06 | Lifecycle source/destination routing | Use private server-created typed lifecycle descriptors with explicit target role (CENTRAL or PROJECT), Project_ID/registry identity, operation type and Operation_ID. Resolve destination only from central config/registry. Restore source remains a separate explicit, validated source descriptor; caller-supplied destination Spreadsheet_ID is rejected. | Prevents restore/backup/repair from inheriting the active workbook or an untrusted client target. |
| DR-07 | Read-only schema/integrity audit target | Accept only a private server-created audit target descriptor. Administrator chooses a Project_ID or approved scope; server resolves registry entries and performs bounded read-only audits. Never accept caller Spreadsheet_ID or open active workbook. | Allows central and project role-specific audits without creating a general-purpose arbitrary-spreadsheet reader. |

### 75.1 Additional owner policy decision

| ID | Decision | Recommended default | Owner choice required |
|---|---|---|---|
| DR-08 | Existing 32-hex published Client Presentation links | Preserve existing links through a controlled migration: hash each legacy token into the central publication index, retain an explicitly versioned legacy-token verification path for a bounded transition, remove raw token from local/central new storage, and issue 64-hex tokens for all new publications. If preserving legacy links is not acceptable, revoke and reissue them. | **Yes — choose link continuity or mandatory reissue.** This affects externally shared URLs and cannot be inferred from source code alone. |

### 75.2 Evidence-gated policy (no immediate owner decision)

- Employee_ID is the only permitted cross-project employee identity. Before enabling utilization rollups, prove global stability/uniqueness from data evidence. If not proven, suppress cross-project person aggregation and report identity-quality exceptions; never fall back to Employee_Name. This is the safe default, not a request to invent a global identity registry in MDB03.
- Retain `apiSaveProjectWbsDepth` as a fixed-depth compatibility no-op until all callers are confirmed absent; do not add a configurable hierarchy feature.
- Retire/disable the V7 migration endpoint in the controlled implementation package because V8 is the sole target schema family. V7 is not an alternative.
- No decision is requested about individual tab/header allocation; the accepted MDB02 manifests remain authoritative and the user has authorized autonomous structural allocation within governance.

### 75.3 Owner acceptance boundary

The technical defaults DR-01–DR-07 are recommended as one coherent architecture decision set. DR-08 requires the one explicit business choice described above. Acceptance of this decision register would close the design-decision portion of Gate 5; it would not authorize implementation, tests, live database operations, migration, merge, deployment, cutover or production use.


## 76. Authoritative current disposition — 2026-12-25

This section supersedes earlier interim checkpoint status statements in this file and the tracking set.

- Gate 1 PASS — 81-name allowlist/source declaration/route reconciliation.
- Gate 2 PASS — source-level semantic review and evidence locator cover all 81 allowlisted endpoints and special routes; defects remain open under F01–F29 for downstream remediation.
- Gate 3 PASS — 17 Apps Script source files and platform/storage surfaces inventoried.
- Gate 4 PASS — CENTRAL/PROJECT/CROSS ownership aligns with accepted MDB02.
- Gate 5 PASS — DR-01–DR-07 and DR-08 Option A explicitly accepted by the user; see Section 77.
- Gate 6 PASS — all known defects, uncertainty paths and special routes explicitly dispositioned.
- Gate 7 PASS — F01–F29 mapped to existing tests and future regression gaps; tests executed: 0.
- Gate 8 PASS — V8-only, zero-cost, no scope expansion, data preservation and branch constraints maintained.
- Gate 9 PASS — all seven tracking documents synchronized to this current disposition and Section 75 decision register.
- Gate 10 PENDING — explicit user acceptance of WP-MDB03 exit.

WP-MDB03 remains In Progress — Design Only until formal package exit is accepted. MDB04 must not begin before Gate 10. No implementation, source/test changes, live database operations, migration, merge, deployment or cutover is authorized.


## 77. Owner decision acceptance — 2026-12-25

The user explicitly confirmed and accepted all eight decisions in Section 75.

- DR-01 accepted: explicit trusted Script Properties configuration for the permanent Central Database ID; fail closed; no active-spreadsheet fallback.
- DR-02 accepted: private server-created immutable database contexts, with factory authenticity validation.
- DR-03 accepted: fresh central registry, verification and provisioning-journal checks before each project operation; no initial authoritative-status cache.
- DR-04 accepted: database/manifest/version-aware cache keys; do not cache credentials, sessions, role policy, assignments or authoritative registry state initially.
- DR-05 accepted: retain ScriptLock for bounded critical sections; use journal/outbox/idempotency/reconciliation for cross-file consistency; no claim of distributed transactions or per-project locks.
- DR-06 accepted: trusted typed lifecycle descriptors; destination resolved from central configuration/registry; restore source independently validated.
- DR-07 accepted: private server-created audit target descriptors; authorized, bounded, read-only audit targets; no caller-supplied arbitrary Spreadsheet ID.
- DR-08 accepted — Option A: preserve existing 32-hex Client Presentation links through a controlled, verified hash migration with a narrowly scoped/versioned legacy verification transition; issue 64-character high-entropy tokens for new publications and store only SHA-256 hashes for new tokens. Ambiguous, revoked or expired legacy publications must not be silently activated.

**Gate 5 is now PASS** for the owner decision component. Gate 9 PASS — all seven tracking documents now contain the owner acceptance record; post-update re-fetch verification completed. Gate 10 remains PENDING: the user has accepted the decisions, but has not yet explicitly accepted formal WP-MDB03 package exit.

This acceptance approves the design baseline only. It does not authorize source implementation, test execution, live Google Sheets/Drive mutation, legacy token migration, database migration, repair, merge, deployment, cutover or production use. Those retain separate work-package and explicit approval gates.

WP-MDB03 remains In Progress — Design Only. Do not start MDB04 before formal WP-MDB03 exit acceptance.


## 78. Post-acceptance gate reconciliation — 2026-12-25

All seven tracking documents now contain the owner acceptance record. Gate 9 is therefore PASS after cross-document synchronization and source re-fetch verification. Current disposition: Gates 1–9 PASS; Gate 10 PENDING explicit formal WP-MDB03 exit acceptance. This is a design-only exit state; no implementation or live operation is authorized.


## WP-MDB03 formal package exit acceptance — 2026-12-25

The user explicitly confirmed: “WP-MDB03 (Target Architecture & Database Context/Access Layer Design) is complete and its closure is authorized.” This is the formal owner acceptance for Gate 10.

- DR-01–DR-07 and DR-08 Option A remain accepted as recorded in Section 77.
- Gates 1–10: PASS. Gate 10 is PASS by explicit owner acceptance; Gates 1–9 were already evidenced and synchronized.
- WP-MDB03 status: **Closed / Accepted — Design Complete**.
- Findings F01–F29 remain open as downstream implementation/remediation requirements; package closure accepts the design and disposition, not the existence of a production-ready multi-database implementation.
- Existing test inventory was reviewed/mapped; **tests executed during WP-MDB03: 0**. No Apps Script runtime, browser, Drive ACL, or live Google Sheets verification was performed.
- No source/test files, schemas, spreadsheets, Drive permissions or deployments were changed. No migration, repair, merge, cutover or production operation was performed or authorized.
- WP-MDB04 (Provisioning & Initialization Design) is the next planned package. This closure alone does not start it or authorize implementation/live operations; proceed only under the roadmap's package gate and the user's next instruction.

This section is the authoritative final WP-MDB03 disposition and supersedes all earlier statements that Gate 10 was pending or that WP-MDB03 remained open.


## WP-MDB03 closure confirmation and successor handoff — 2026-12-25

The owner explicitly accepted WP-MDB03 as complete and authorized closure. The formal exit record above is authoritative: Gates 1–10 PASS; DR-01–DR-07 and DR-08 Option A accepted. WP-MDB03 is Closed / Accepted — Design Complete. Findings F01–F29 remain downstream remediation requirements. Tests executed: 0; no source/test/live changes or runtime verification occurred.

Successor WP-MDB04 — Provisioning & Initialization Design — has started in design-only mode. Its current artifacts are listed in `WP-MDB04_SCOPE_AND_EXIT_AUDIT.md` and the four companion specifications/registers. This successor note does not reopen MDB03 or authorize implementation/live operations.
