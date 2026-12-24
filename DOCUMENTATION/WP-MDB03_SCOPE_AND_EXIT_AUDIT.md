# WP-MDB03 — Database Context / Access Layer Design

**Status:** In Progress — Design Only  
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
