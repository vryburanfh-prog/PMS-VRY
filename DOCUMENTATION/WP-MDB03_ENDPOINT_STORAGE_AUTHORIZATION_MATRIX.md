# WP-MDB03 — Endpoint Storage, Authorization and Routing Matrix

**Status:** Design evidence only  
**Branch:** pms-multidb/project-isolated-databases  
**Source basis:** 81 names in SOURCE_CODE/Security.gs PMS_API_ALLOWLIST_; 17 Apps Script source files.  
**Important:** This is a target ownership/routing matrix, not evidence that multi-database routing is implemented. Current storage is still predominantly active-workbook based. Do not use it as production authorization configuration.

## 1. Routing and authorization invariants

1. Every authenticated request starts with CENTRAL identity, session, role policy and assignment records.
2. For project-scoped operations, authorize requested Project_ID and operation centrally before resolving a project database or looking up a local record.
3. Validate registry state ACTIVE, current schema verification, exact Spreadsheet_ID binding, and successful latest provisioning journal before opening a project DB. Administrator status never bypasses this lifecycle gate.
4. Resolve database IDs only from trusted server-side registry/configuration. Never accept client Spreadsheet_ID/databaseId as a routing selector.
5. Project-local IDs are scoped by Project_ID + Entity_Type + Record_ID. Physical row indexes and spreadsheet handles remain server-only.
6. Cross-context writes use one Operation_ID, central write-ahead journal, local prepared/committed outbox, read-back and reconciliation. Unknown outcomes block blind retry.
7. Portfolio operations first filter authorized/eligible Projects centrally, then perform bounded fan-out. Partial/unavailable source coverage must not be represented as zero.
8. Export is separately authorized from view and is recorded as a central data-egress audit event.
9. Schema creation/repair is not permitted as a side effect of login or ordinary reads.
10. Public presentation retrieval is a separate unauthenticated route and must use the central hash-only publication index.

## 2. Public dispatcher endpoint matrix

The target ownership column describes where authoritative data resides after the accepted MDB02 design. “CROSS” means the operation coordinates CENTRAL and one or more PROJECT contexts. The named permission modules are current source concepts; their future enforcement must occur before project resolution.

| Domain | Public allowlisted API names | Target ownership and routing | Authorization / control boundary |
|---|---|---|---|
| Authentication and user administration | apiGetSessionContext; apiGetBootstrapData; apiGetUsersList; apiGetRoleAccessAdminData; apiCreateUser; apiUpdateUser; apiAdminResetPassword; apiAdminDeleteUser; apiToggleUserStatus | CENTRAL only | Login entrypoint is unauthenticated by design; all other user/admin actions require central identity and role policy. User assignments are central authorization records, not Drive sharing. |
| Project register and lifecycle | apiGetClientProjectOptions; apiGetProjectRegisterData; apiGetProjectOverviewData; apiCreateProject; apiUpdateProject; apiArchiveProject; apiGetPortfolioData | CENTRAL for Projects/register metadata; PROJECT for execution sources; CROSS for create/update/archive and derived progress | Projects/Portfolio view/create/edit and module composite permissions. Create uses stable request key and idempotent provisioning. Archive checks project-local child state after registry validation. |
| WBS and schedule | apiGetProjectWbsAndSchedule; apiGetGanttAndBaselines; apiCreateProjectBaseline; apiRecalculateWeightedProgress; apiQuickUpdateGanttActivity; apiSaveMainWbs; apiSaveSubWbs; apiSaveActivity; apiSetWbsRecordArchived; apiDeleteWbsRecord; apiSaveProjectWbsDepth; apiUpdateLeafActivityProgress; apiUpdateChildlessModuleProgress | PROJECT for Module/Activity/Task, dependencies, baselines and hierarchy rollups; CENTRAL for project-level policy/configuration and derived portfolio summary; CROSS for policy changes that recalculate local progress | WBS_Schedule view/create/edit/delete/approve as applicable. Authorize Project_ID and registry before any local ID lookup. Preserve hierarchy, dependency, blocker and progress rules. |
| Progress and weekly reporting | apiGetProgressAndWeeklyReports; apiSaveProgressLog; apiDeleteProgressLog; apiReviewProgressLog; apiSaveWeeklyReport; apiDeleteWeeklyReport; apiVoidWeeklyReport | PROJECT for progress evidence and weekly report lifecycle; CENTRAL for audit/journal; CROSS when approved progress changes schedule or summary projections | Progress and Weekly_Reports permissions; review requires approve; preserve immutable reviewed logs, Draft delete, Submitted/Approved void/correction rules. |
| Team workload | apiGetProjectEmployeeDirectory; apiGetProjectReferenceNames; apiGetTeamWorkloadData; apiSaveTeamWorkloadAssignment; apiDeleteTeamWorkloadAssignment | PROJECT for Team_Workload and project references; bounded CROSS for permitted portfolio utilization | Team_Workload permissions. Cross-project aggregation only by globally stable Employee_ID, never display name. |
| Procurement and financial monitoring | apiGetProcurementFinancialData; apiSaveProcurementItem; apiDeleteProcurementItem; apiSaveFinancialItem; apiDeleteFinancialItem; apiExportPhase10ReconciliationReport | PROJECT for Procurement_Logistics and Financial_Monitoring; CENTRAL for audit | Module-specific view/create/edit/delete; reconciliation export remains diagnostic/read-only. Preserve supported V8 schema contract and existing compensation semantics. |
| Portfolio analytics and exports | apiGetExecutiveDashboardData; apiGetAlertThresholdsData; apiGetScheduleRiskData; apiGetCrossModuleWorkData; apiExportScopedDatasetCsv | CENTRAL for project visibility and policy; PROJECT for source records; derived results may be CENTRAL projections with provenance | Portfolio/Projects view plus composite module permissions; management role where currently required. Export permission is distinct and must be audited centrally. Filter eligible Projects before fan-out. |
| Project Controls registry | apiGetProjectControlRegistry; apiSaveProjectControlRecord; apiDeleteProjectControlRecord | PROJECT for control-register records; CENTRAL for audit/journal | Registry module view/create/edit/delete. Permission check before local lookup; validate WBS references inside the same project DB. |
| Escalations and snapshots | apiGetEscalationsData; apiUpsertEscalationItem; apiGetSnapshotsAndTemplatesData; apiCapturePmoSnapshot | PROJECT for project escalation records and snapshots; CENTRAL for portfolio escalation parent/link records and portfolio-derived snapshots | Project/portfolio scope permission and privileged capture guard. Avoid tab creation in reads; preserve provenance and source coverage. |
| Digest and scheduled dispatch | apiBuildUnifiedPmoDigest; apiDispatchPmoDigestEmail; apiGetPmoDigestDispatchLedger; apiReconcilePmoDigestDispatch; apiGetDigestTriggerStatus; apiSaveDigestTriggerConfig | CENTRAL for configurations, dispatch ledger, scheduler and audit; PROJECT for source data | Authenticated module permissions for interactive calls; trusted internal job descriptor for scheduled calls. Bounded fan-out; UNKNOWN is not automatically resent. |
| Client presentation | apiGetPresentationScopeOptions; apiGenerateClientPresentation | PROJECT for deck payload; CENTRAL for publication index and token hash | Privileged management role plus Projects and Client_Presentation_Export permissions and source-module permissions. Scope-options read must not create schema. |
| Database lifecycle and readiness | apiGetSystemReadinessStatus; apiAuditDatabaseCompleteness; apiGetDatabaseLifecycleHistory; apiVerifyDatabaseIntegrity; apiCreateDatabaseBackupCopy; apiCreateDatabaseTemplateCopy; apiPreviewDatabaseRestoreFromGoogleSheet; apiRestoreDatabaseFromGoogleSheet; apiImportDatabaseFromGoogleSheet; apiRepairDatabaseSchemaV8; apiMigrateDatabaseSchemaV7; apiStartFreshDatabase | CENTRAL or PROJECT only through an explicit typed lifecycle target; restore source is a separate source descriptor; never infer target from active workbook | Administrator/lifecycle authority, exact role manifest, preflight, backup, durable operation journal, explicit confirmation and reconciliation. V7 migration is legacy and incompatible with V8-only target; Start Fresh and V8 repair currently have enabled flags and must not be invoked during MDB03. |
| Project module report export | apiGetProjectModuleReportData | PROJECT for report source; CENTRAL for export audit | Closed module allowlist; require both view and export permission. |
| Google login | apiLoginWithGoogleCredential | CENTRAL only | Unauthenticated login entrypoint; validate provider token claims and create central session. |

**Count reconciliation:** 81 public allowlisted names. api* declaration counts in source are higher because they include locked implementation helpers. The special login method apiLoginWithPassword is permitted by the dispatcher but is not in the allowlist array. The separate public presentation retrieval route apiGetPublishedClientDeckByToken is intentionally not in the dispatcher allowlist.

## 3. Known ordering exceptions / design defects

- Main WBS, Sub WBS, Task, Progress Log, Weekly Report and Team Workload update handlers currently perform record lookup and/or ownership inspection before authorization of the requested Project_ID. Correct this in the controlled implementation work package; MDB03 does not patch source.
- Project Register, Portfolio, Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work load shared project-local tables before fully filtering/iterating eligible Projects. Target central filtering must precede project DB fan-out.
- User administration mutation lock serializes calls but does not make multiple central sheet/property writes atomic. Partial failure uses best-effort audit, not durable journal reconciliation.
- Project creation is not idempotent provisioning; it writes current single-workbook Project, assignment and audit rows only.
- Read-only procurement/financial aggregation currently acquires a mutation lock.
- Presentation scope-options read may create the presentation tab; public token lookup uses raw 32-hex Share_Token in active workbook.
- Digest ledger listing can mutate stale PENDING rows to UNKNOWN; this transition should be an explicit reconciliation action, not a read side effect.
- Auth/ancillary ensure helpers can create tabs during ordinary request paths.
- Lifecycle endpoints still target the active workbook; the import compatibility alias is full restore, not selective import.

## 4. UI invocation exceptions

Three allowlisted utility/compatibility APIs have no direct main-UI invocation: apiGetSystemReadinessStatus, apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth. This does not make them unreachable: dispatcher/compatibility/other internal callers may still invoke them. Preserve their explicit route and authorization review.

## 5. Verification status and exit requirements

- Matrix is source-level static evidence only.
- No tests were executed for this audit.
- No source/test files were changed.
- No Apps Script runtime, browser, Sheets, Drive, trigger or email operations were performed.
- Before WP-MDB03 exit, cross-check every endpoint above against the exact source call graph, first authorization check, tables read/written, nested service calls, audit/recovery behavior and regression test. Then conduct formal risk/severity and exit review.
- This matrix does not authorize implementation, production migration, deployment, merge, cutover or live acceptance.

## 6. Allowlist/source declaration reconciliation — 2026-12-25

A fresh static comparison verified 81 unique names in `SOURCE_CODE/Security.gs` `PMS_API_ALLOWLIST_`; all 81 appear in this matrix and all 81 have source function declarations across the 17 `.gs` files. No missing allowlist names, duplicate allowlist entries, or undeclared allowlisted functions were found. The source scan counted 116 `api*` declarations overall because locked/internal and compatibility helpers are also declared.

Special routes remain distinct: `apiLoginWithPassword` and `apiLogout` are dispatcher exceptions outside the 81-name array; `apiLoginWithGoogleCredential` is included in the array and specially handled; `apiGetPublishedClientDeckByToken` is a separate public presentation route outside the private dispatcher allowlist. The non-allowlisted `apiPreviewDatabaseImportFromGoogleSheet` remains a source compatibility alias, while `apiImportDatabaseFromGoogleSheet` is allowlisted.

This is name-level reconciliation only. It does not certify complete endpoint call graphs, nested service behavior, authorization ordering, audit/recovery semantics or test coverage. No tests were run and no source/test files changed.

### Additional confirmed ordering exception — F28

`apiQuickUpdateGanttActivity` currently discovers Project_ID by looking up the Task using Activity_ID before checking `WBS_Schedule.edit`. Target contract: accept/validate Project_ID as business scope, authorize and pass the registry gate first, resolve the trusted project context, then look up Activity_ID and verify ownership. Do not accept a client-supplied database ID/Spreadsheet_ID. This is recorded as F28 (High); no source patch is made in MDB03.

## 7. Additional endpoint finding — client project selector registry gate

The target selector must not equate an active Project row or valid Project_Assignment with an operational database. `apiGetClientProjectOptions` currently filters Projects by Client role, Projects.view, assigned Project_IDs and archive state, but does not inspect Project_Database_Registry or Database_Operation_Journal. This is recorded as F29 (Medium). A project is operationally selectable only when its registry binding is unique, ACTIVE, current and matched to a successful provisioning journal, consistent with the accepted MDB02 lifecycle invariant. No source patch is made in MDB03.

## 8. Cross-module employee identity aggregation evidence

F26 applies to three Code.gs cross-project rollups: `apiGetTeamWorkloadData`, `apiGetExecutiveDashboardData` and `apiGetAlertThresholdsData`. Each currently uses Employee_Name when Employee_ID is absent. All cross-project rollups must use a proven globally stable Employee_ID only; otherwise report an identity-quality exception and do not merge records. F27 separately governs project employee-directory deduplication.

## 9. Additional read-path evidence — Section 53

Positive permission ordering to preserve: `apiGetProjectReferenceNames` checks authentication, assignment and composite source permissions before reading; `apiGetProjectEmployeeDirectory` checks Team_Workload.view before reading; `apiGetProjectOverviewData` checks Projects.view and composite permissions before the first Project lookup; `apiGetGanttAndBaselines` checks Gantt_Chart.view before Project lookup; and module/CSV export paths validate module or dataset export permissions before project-scoped reads. All still require the accepted ACTIVE/current registry gate and typed PROJECT context before local storage access. Portfolio CSV currently reads all WBS rows before filtering eligible projects, reinforcing F03. No new finding added.

## 10. Regression-test mapping update

Section 54 of WP-MDB03_SCOPE_AND_EXIT_AUDIT.md maps seven exact existing test suites to current endpoint findings and distinguishes related coverage from missing assertions. It also identifies the additional existing suites relevant to users, presentation, digest, snapshots, schema/lifecycle, weekly reports and Phase 10. MDB07 must add registry-before-read, no active-workbook fallback, same-ID cross-project isolation, bounded fan-out, read-side-effect, Employee_ID identity, journal/outbox/UNKNOWN, presentation-token and full-content lifecycle tests. Tests remain unexecuted.

## 11. Full Apps Script source inventory

Section 55 of the WP-MDB03 audit rechecked all 17 current Apps Script files for API declarations and SpreadsheetApp/DriveApp/CacheService/LockService/PropertiesService/ScriptApp usage. The source inventory confirms storage surfaces already captured by the endpoint matrix and findings register. Specialized APIs reside in the security, integrity, schema repair, presentation, digest, escalation, snapshot and Project Controls modules. The review remains static and does not close every nested call graph.


## 12. Authentication and authorization helper contract — Section 56

The exact Security.gs recheck confirms the dispatcher allowlist and direct-call wrappers, central identity/session/role/assignment dependencies, and current privilege ordering. Preserve hashed session tokens, expiry/revocation, Google issuer/audience/email verification, trusted-admin policy, role permission ceilings and response sanitization. Target authentication must be read-only against CENTRAL; assignment-store failure must be distinguishable from an empty assignment set; project-scoped APIs must require Project_ID even for Administrator; and every role, including Administrator, must pass the same ACTIVE/current registry and successful provisioning-journal gate before PROJECT storage access. Current Administrator fast returns in `assertPermission_`/`assertProjectAssignment_` are not sufficient. Login session insertion precedes audit today, so target journal/reconciliation must explicitly handle an audit failure after session persistence. Static review only; no source/test/live changes.


## 13. Project and user lifecycle endpoint cross-check — Section 57

Preserve current positive controls: Project update checks Projects.edit before lookup and uses an explicit field allowlist; weighting changes require WBS_Schedule.approve before mutation; archive checks permission before lookup and blocks while active Module/Activity/Task descendants remain; restore uses prior audit evidence; user reset/delete authorize Administrator before target lookup; delete requires exact User_ID confirmation and protects the last active trusted Administrator. Target design must split central Project metadata from project-local execution data and coordinate cross-file lifecycle operations through Operation_ID/journal/outbox. Project creation currently writes Project → assignment → audit without request-key idempotency or DB provisioning; client selector remains subject to F29. User-admin stage trackers are in-memory and fallback audit is best-effort, not durable journaling. Static review only.


## 14. Lifecycle and PMO service endpoint cross-check — Section 58

Target lifecycle services must use explicit typed CENTRAL/PROJECT bindings and role-specific V8 manifests; the current schema validator, read-only audit, integrity verifier and repair default to the active workbook. Integrity verification checks primary-key blanks/duplicates but is not full schema/FK/project/registry certification. Repair has useful backup, per-operation read-back and PARTIAL_UNKNOWN controls but uses full V8, active workbook and Script Properties journal; its enable flag remains true. Project Controls save reads/ownership-checks a record before module authorization; delete authorizes first but writes row deletion then audit. Snapshot capture preserves same-key replay but uses active storage, ensure-tab and nested public getter paths. Digest scheduler uses one Script Properties project config and synthetic Administrator-shaped worker context; dispatch UNKNOWN/no-blind-resend semantics must be preserved. Reconciliation currently reads the ledger before Administrator auth and writes state before audit. Public presentation lookup remains 32-hex raw-token/active-workbook based; target is 64-hex hash-only central index and project-local payload. Static review only.


## 15. Gantt quick update and project/portfolio read path — Section 59

F28 is confirmed: `apiQuickUpdateGanttActivityLocked_` looks up Task by Activity_ID and derives Project_ID before WBS_Schedule.edit. Target requires explicit Project_ID, central authorization and registry verification before PROJECT lookup; preserve subsequent measurement/evidence/parent-chain/archive checks. Ordinary Gantt/WBS reads have permission-before-read behavior to preserve. Project Register and Portfolio APIs load project-local rows before visible-project filtering, reinforcing F03; target filters CENTRAL Projects first and performs bounded fan-out only to ACTIVE/current verified DBs, with completeness/watermarks. Client selector still requires F29 gate. Static review only.


## 16. Exact regression-test mapping and schema version contract — Section 60

The current Gantt quick-update test verifies partial-failure audit behavior but does not assert permission-before-first-Task-lookup, explicit Project_ID, registry gate or same-ID cross-DB isolation; it does not close F28. Project Controls tests cover field/ownership validation and uncertain outcomes but not auth-before-lookup or durable multi-DB journaling. Snapshot/digest/presentation suites cover selected existing single-workbook behavior, not typed contexts, bounded fan-out or central journal requirements. The client presentation test still asserts legacy 32-hex raw-token behavior and must be replaced with 64-hex/hash-only target tests. A concrete contract drift exists: DatabaseSchema.gs and integrity verifier require V8, while api_dispatch_contract.test.js still asserts V7 and V7 UI/header text. Treat as stale test fixture/contract, not a V7 target. Future MDB07 tests must cover the Section 60 list. Tests not run.


## 17. User administration, employee identity and module report cross-check — Section 61

User update/status endpoints authorize before target lookup and preserve last-trusted-Administrator/self-deactivation safeguards; keep those controls while replacing in-memory stage/best-effort audit with durable central journal and moving ensure-table calls out of read paths. User List and bootstrap still need read-only CENTRAL auth tables. Employee directory deduplicates by display name (F27); Team Workload rollup reads all workload rows and falls back to Employee_Name (F26). Module reports have closed module/export permission checks and submitter scoping to preserve, but require typed PROJECT reads and central export audit. Exact existing test mapping is in Section 61; tests not run.


## 18. WBS-depth, readiness/session, authentication and restore-alias endpoint matrix — Section 62

| Endpoint/helper | Current authorization / first storage access | Current scope / side effects | Target contract / regression gap |
|---|---|---|---|
| `apiSaveProjectWbsDepth` | `assertPrivilegedWbsRole_` authenticates, requires Project_ID, checks assignment for non-Admins and privileged role before Projects lookup | Reads Projects through active-workbook helper; ignores requested depth and returns fixed depth 2 | Preserve as compatibility no-op; typed CENTRAL lookup plus registry gate; test no hierarchy mutation and auth/registry order |
| `apiGetSystemReadinessStatus` | Privileged-management and Projects.view checks precede workbook reads | Active workbook V8 schema audit, spreadsheet ID/name display metadata, current-user trigger inventory and Script Properties digest config | Separate CENTRAL/PROJECT readiness and registry/journal coverage; label trigger scope accurately; no readiness/session isolation test found |
| `apiGetSessionContext` | Dispatcher authenticates; endpoint returns current authenticated user context | Identity, sessions, Role_Permissions and Project_Assignments currently use active-workbook generic helpers; assignment-store exceptions are swallowed as empty | CENTRAL-only typed auth context; distinguish assignment-store unavailable from no assignments (F15); no dedicated multi-DB test found |
| `apiLoginWithPassword` / `apiLoginWithGoogleCredential` | Explicit unauthenticated dispatcher exceptions; credentials/Google claims validated | Both call `ensureHybridAuthTables_` before credential validation; session inserted before LOGIN audit | Pre-provisioned CENTRAL auth schema; login schema-read-only; durable session/audit reconciliation; preserve password lockout, Google issuer/audience/email/expiry and trusted-admin controls |
| `apiLogout` / `findValidAuthSession_` | Dispatcher logout exception; hashed token lookup and expiry/revocation validation | Reads and revokes Auth_Sessions via active workbook | CENTRAL-only typed session access; preserve hash/expiry/revocation; test central-only routing |
| `apiDispatch` | Closed allowlist plus explicit login/logout exceptions; authenticates before ordinary endpoint; clears request globals in finally | Global request token/context cache, not database context | Preserve allowlist and cleanup; add endpoint-level typed context/registry tests |
| `apiImportDatabaseFromGoogleSheet` | Allowlisted alias delegates to Administrator-guarded full restore | Explicit caller-supplied source spreadsheet; active-workbook destination; sequential full restore | Treat as restore only, not selective import; typed destination role/context and separate source descriptor; no operation executed |
| `apiPreviewDatabaseImportFromGoogleSheet` | Source alias delegates to Administrator-guarded restore preview; alias itself not allowlisted | Explicit source ID; active-workbook destination; read-only preflight | Keep source/destination distinct; verify no mutation; no direct alias behavior test found |

The existing `api_dispatch_contract.test.js` verifies allowlist parity/dispatcher behavior and Admin guards on underlying preview/restore functions, but it does not directly test WBS-depth behavior, readiness/session central isolation, auth-table no-creation during login, assignment-store outage semantics, or alias full-restore/source-destination behavior. `tests/database_schema.test.js` verifies selected V8 schema helper behavior but still contains stale V7 assertions; do not treat it as a passing V8 contract. Static review only; tests not run.


## 19. WBS, Progress Log, Weekly Report and Team Workload mutation ordering — Section 63

| Endpoint family | Authorization before first record lookup? | Important preserved contract | Multi-DB gap |
|---|---|---|---|
| WBS archive/restore | Yes — privileged WBS role, Project_ID and assignment before lookup | Child blockers; parent restore order; ownership; roll-up and partial-failure audit | Active workbook; no registry-verified PROJECT context or durable central journal |
| WBS permanent delete | Yes — privileged WBS delete permission before lookup | Blocks child, progress-history and dependency deletion; staged delete/audit/roll-up recovery | Active workbook; cross-file operation journal/outbox absent |
| Progress Log delete | Yes — Progress.edit and, for non-Team Members, Progress.delete before lookup | Submitted/unapplied only; Team Member own-record rule; reread and uncertain audit | Active workbook; no registry gate or durable central journal |
| Progress Log review/apply | Yes — Progress.approve before lookup | Approved/Rejected only; immutable evidence; audit before optional application; idempotent/stale application guards | Application is a multi-write local execution update plus roll-up/audit; needs Operation_ID/outbox |
| Weekly Report hard delete | Yes — Weekly_Reports.delete before schema check/lookup | Draft-only delete; schema guard does not add headers; persistence reread on uncertainty | Active workbook; no registry gate/journal |
| Weekly Report void | Yes — Weekly_Reports.delete before schema check/lookup | Reason required; retained actor/time/reason; Approved may be voided; no repeat void | Active workbook; no registry gate/journal |
| Team Workload delete | Yes — Team_Workload.delete before lookup | Assigned_Project_ID ownership; staged delete/audit uncertainty | Operation_ID is generated after writes; replace with pre-write durable central intent |

Existing suites: `wbs_leaf_regression.test.js` covers WBS archive/delete blockers and partial failures; `progress_log_lifecycle.test.js` and WBS regression cover review/application lifecycle; `weekly_report_mutation_recovery.test.js` covers Draft delete and void retention/recovery; `team_workload_server_validation.test.js` covers delete uncertain outcomes. These do not establish the target registry gate, typed contexts, same-ID isolation or durable multi-DB journal. F03 remains open for the save handlers that read before permission. No tests run.


## 20. Baseline, recalculation, childless Module and Gantt/WBS endpoint matrix — Section 64

| Endpoint | Authorization ordering | Current storage/work | Target contract |
|---|---|---|---|
| `apiCreateProjectBaseline` | WBS_Schedule.approve before Project lookup | Captures Project policy/schedule, Module/Activity/Task and dependencies; inserts revisioned JSON snapshot, reads back and audits | One verified PROJECT context; durable central Operation_ID/outbox; preserve snapshot/version/size/read-back |
| `apiRecalculateWeightedProgress` | WBS_Schedule.approve before Project lookup | May update Project.Progress_Method, recalculate WBS, rollback on roll-up failure, audit and capture baseline | Explicit CROSS operation: central policy/projection + local roll-up + journal/outbox; preserve rollback and uncertainty |
| `apiUpdateChildlessModuleProgress` | Privileged WBS edit/assignment before Module lookup | Validates active leaf Module, orphan Tasks, measurement method/evidence, then write/roll-up/audit | PROJECT context before hierarchy read; preserve eligibility/evidence/roll-up contracts |
| `apiGetGanttAndBaselines` | Gantt_Chart.view before Project lookup | Reads Project, hierarchy, dependencies and baseline data; builds shared progress/dependency projection | Requested verified PROJECT only; preserve diagnostics and no-zero-on-unavailable |
| `apiGetProjectWbsAndSchedule` | WBS_Schedule.view before Project lookup | Reads Project, hierarchy and dependencies; builds shared projections/orphan diagnostics | Requested verified PROJECT only; preserve permission-before-read |
| `apiQuickUpdateGanttActivity` | Exception F28: Task lookup and Project_ID derivation precede WBS_Schedule.edit | Reads local Task before requested project is authorized | Require explicit Project_ID, authorize and verify registry before Task lookup |

Existing regression suites cover baseline partial failures, rollback, childless Module eligibility, measurement/evidence and calculation behavior, but not the target registry/context/journal/fan-out contract. No tests run.


## 21. Portfolio aggregation, risk, digest and Phase 10 read matrix — Section 65

| Endpoint | Current permission/read order | Current multi-project behavior | Target contract |
|---|---|---|---|
| `apiGetExecutiveDashboardData` | Projects.view + composite source permissions before reads | Reads Projects, then all shared Module/Activity/Task and workload rows; filters workload afterward; Employee_Name fallback (F26) | Central visibility first; bounded verified project DB fan-out; Employee_ID only; completeness/watermarks |
| `apiGetAlertThresholdsData` | Privileged management + Projects.view + composite permissions before reads | Loads shared workload/financial/procurement sources, filters visible IDs afterward; Employee_Name fallback | Same central-first bounded fan-out and stable identity contract |
| `apiGetScheduleRiskData` | Privileged management + Projects.view + composite permissions before reads | Loads shared WBS/Milestones/Deliverables/Permits sources after visible-project set | Per-project verified DB reads; preserve date/source failure semantics; report incomplete coverage |
| `apiGetCrossModuleWorkData` | Privileged management + Projects.view + composite permissions before reads | Loads shared Activity/Milestone/Deliverable/Permit rows and filters later | Central-first bounded fan-out and provenance |
| `apiBuildUnifiedPmoDigest` | Privileged management + Projects.view | Calls public dashboard/alert/risk APIs, re-entering wrappers and repeating active-workbook reads | Internal service composition with shared typed context; central scheduler and per-project registry resolution |
| `apiDispatchPmoDigestEmail` | Privileged management + Projects.view; validates UUID request key and recipients | Rebuilds digest server-side, then uses dispatch ledger/email state machine | Preserve server rebuild, request-key idempotency, UNKNOWN/no-blind-resend and durable central ledger |
| `apiGetProcurementFinancialData` | Shared Phase 10 lock, then both module view permissions before source reads | Reads procurement and financial data plus schema diagnostics | Preserve snapshot consistency; explicit PROJECT context and measured lock strategy |

Existing tests cover schedule-risk schema/date/source behavior, digest request-key/UNKNOWN/reconciliation and Phase 10 schema/CRUD/lock behavior. They do not establish central-first filtering, bounded multi-DB fan-out, registry gates or completeness provenance. Tests not run.


## 22. Procurement/Financial and module-report endpoint matrix — Section 66

| Endpoint family | Current authorization / integrity controls | Target context and gaps |
|---|---|---|
| Procurement save/update | Procurement create/edit before identity lookup; physical-schema compatibility; same-project/WBS scope; audit rollback/recovery | PROJECT storage context + central durable Operation_ID/journal/outbox |
| Financial save/update | Financial create/edit before identity lookup; canonical/legacy adapter; duplicate/conflict fail-closed; audit rollback/recovery | PROJECT storage context + central durable Operation_ID/journal/outbox |
| Procurement/Financial delete | Delete permission before lookup; same-project check; captures row values/formulas; compensating recovery and audit | PROJECT storage context; central journal/outbox; preserve formula-safe compensation |
| Project module report | Closed module map; view+export permission before Project/data read; Progress also WBS_Schedule.view; Team Workload by Assigned_Project_ID | Verified PROJECT reads, central export audit, stable local identity and same-ID isolation |
| Phase 10 read/report lock | Shared lock intentionally serializes reads with CRUD for consistent snapshot | Preserve until a measured cross-DB snapshot/version contract replaces it |

`tests/phase10_schema_adapter.test.js` covers schema compatibility, permission-before-identity lookup, project-scoped CRUD and compensation/formula restoration. This is positive single-workbook coverage only; target registry/context/journal tests remain required. No tests run.


## 23. Project lifecycle and portfolio read matrix — Section 67

| Endpoint | Current authorization / first-read order | Target architecture requirement |
|---|---|---|
| `apiCreateProject` | Projects.create before ID allocation/duplicate lookup; writes Project → creator assignment → audit sequentially | MDB04 idempotent provisioning: central reservation/journal, exactly one project DB, role-specific V8 initialize/verify, ACTIVE only after successful binding |
| `apiUpdateProject` | Projects.edit before Project lookup; closed field allowlist; WBS_Schedule.approve for policy changes | Explicit CENTRAL metadata update + PROJECT roll-up + CENTRAL derived projection with one journal/outbox Operation_ID |
| `apiArchiveProject` | Projects.edit before Project lookup; checks local WBS children before archive; restore status from audit | Resolve verified PROJECT before child inspection; keep Project_Status separate from registry lifecycle |
| `apiGetProjectOverviewData` | Projects.view + composite source permissions before Project lookup; optional Approvals read separately gated | CENTRAL metadata plus verified PROJECT sources; preserve permission-before-read and explicit incomplete source state |
| `apiGetProjectRegisterData` | Page access only, then reads all WBS rows before filtering visible Projects and per-project WBS permission | CENTRAL filter/authorize first; bounded verified PROJECT fan-out |
| `apiGetPortfolioData` | Portfolio.view + composite permissions before reads, but reads all central and shared project tables before visible-project filtering | CENTRAL visibility first, then bounded project DB fan-out with coverage/watermarks/completeness |
| `apiGetClientProjectOptions` | Client assignment and business filters; no unique ACTIVE/current registry and successful journal gate | Apply F29 registry lifecycle/verification gate before selectable project is returned |

Existing tests cover selected project create/update/archive and progress projection behaviors, not idempotent DB provisioning or central-first multi-DB filtering. Tests not run.


## 24. WBS save and leaf-progress authorization matrix — Section 68

| Endpoint | Current first local lookup | Permission ordering | Target |
|---|---|---|---|
| `apiSaveMainWbs` | Existing Module by Main_WBS_ID | Lookup + ownership check occur before privileged WBS create/edit guard (F03) | Project/action authorization + registry gate before Module lookup |
| `apiSaveSubWbs` | Existing Activity by Sub_WBS_ID | Lookup + ownership check occur before privileged WBS create/edit guard (F03) | Same; preserve weight/reparent approval, parent/child and compensation controls |
| `apiSaveActivity` | Existing Task by Activity_ID | Lookup + ownership check occur before schedule-activity permission helper (F03) | Same; preserve dependency, schedule, measurement and parent-chain validation |
| `apiUpdateLeafActivityProgress` | Activity execution state | Privileged WBS edit/assignment occurs before execution-state/local lookup | Preserve positive ordering; add registry gate and typed PROJECT context |

`wbs_leaf_regression.test.js` covers selected role/assignment, hierarchy, dependency, reparent and partial-failure contracts but not authorization/registry before the first local lookup in the three save handlers. `progress_wbs_permission.test.js` covers a different Progress read path. F03 remains open.


## 25. Progress, workload and reference-read matrix — Section 69

| Endpoint | Current authorization/read behavior | Target |
|---|---|---|
| `apiGetProgressAndWeeklyReports` | Progress.view + WBS_Schedule source permission before reads; Weekly Reports only when role permission allows; Team Member logs submitter-scoped | Verified PROJECT context; preserve independent source permissions, submitter scope and explicit unavailable state |
| `apiGetTeamWorkloadData` | Team_Workload.view before read, but loads all Projects and all workload rows before visible-project filtering; Employee_Name fallback | CENTRAL visibility first, bounded verified DB reads, stable Employee_ID only, completeness provenance |
| `apiGetProjectEmployeeDirectory` | Team_Workload.view before project-assigned workload read; deduplicates by display name | Keep permission-before-read; use stable Employee_ID identity and report missing/ambiguous IDs |
| `apiGetProjectReferenceNames` | Auth + assignment + WBS_Schedule/Team_Workload composite permissions before reads | Preserve positive ordering; add registry/current verification and typed PROJECT context |

Existing progress, workload and assignment tests cover selected permission, validation, UI and canonical assignment behavior, not the target registry/context/fan-out/identity contracts. Tests not run.


## 26. Digest trigger endpoint matrix — Section 70

| Endpoint | Current authorization and behavior | Target |
|---|---|---|
| `apiGetDigestTriggerStatus` | Privileged management + Projects.view before reads; current-user trigger inventory, single Script Properties config, visible-project history | Central per-project/portfolio configuration and explicit current-user versus global trigger visibility |
| `apiSaveDigestTriggerConfig` | Projects.view then Administrator; creates replacement trigger, persists UID/config, then cleans old triggers | Central configuration plus bounded central scheduler and trusted target resolution |
| `runScheduledPmoDigestTrigger_` | Validates config/UID/recipients, builds digest via public API, dispatches with synthetic Administrator-shaped audit context | Trusted internal job descriptor, per-project registry gate, bounded fan-out and durable central ledger |

Existing trigger tests cover selected replacement/cleanup/UID/hour semantics, not target central configuration, trusted worker identity or registry fan-out. No trigger or email action executed.


## 27. Presentation, escalation, snapshot and Project Controls matrix — Section 71

| Service | Current ordering / side effects | Target |
|---|---|---|
| Presentation scope options | Privileged + Projects.view + export.view + composite permissions before ensureClientPresentationsSheet_ and source reads | Read-only scope options; verified PROJECT reads; no ensure-on-read |
| Presentation generation | Privileged + Projects.edit + export permission + source permissions before generation; local payload and audit; Script Properties provider config | PROJECT payload + central hash-only publication index; zero-cost/provider disclosure gate |
| Public deck token route | Separate unauthenticated route; 32-hex raw token lookup in active workbook; PUBLISHED check and sanitizer | 64-hex token; central SHA-256 hash-only index; expiry/revocation; exact PROJECT payload; preserve sanitizer |
| Escalation upsert | Scope authority before ensure; separate parent/link writes; audit then nested public getter | CENTRAL portfolio parent/link + PROJECT local record; typed service, durable journal/outbox, no ensure-on-read/public-wrapper re-entry |
| Snapshot getter/capture | Permission/scope checks; capture same-key replay; ensure tab on new capture; append/audit and nested public getter | PROJECT local snapshots, CENTRAL derived portfolio snapshots with provenance; no read-side schema creation; durable journal/outbox |
| Project Controls getter/save/delete | Getter and delete authorize before lookup; save looks up/ownership-checks before permission (F19) | Verified PROJECT context; save authorization/registry before lookup; durable central journal/audit |

Existing suites cover selected presentation sanitization/generation, snapshot scope/idempotency/escalation governance and Project Controls validation/uncertainty. Public token and snapshot migration tests still contain legacy V7/32-hex contracts. Tests not run.


## 28. Preliminary WP-MDB03 exit-gate status — Section 72

| Gate | Current status |
|---|---|
| 1. 81-name/source route reconciliation | PASS |
| 2. Endpoint semantic call-graph sign-off | PASS — Sections 16–71 trace all 81 allowlisted endpoints and special routes; defects remain assigned under F01–F29 |
| 3. Platform/storage inventory | PASS — 17 .gs files |
| 4. CENTRAL/PROJECT/CROSS ownership | PASS — aligns with accepted MDB02 |
| 5. Critical/High resolution and WP allocation | PARTIAL — F01–F29 mapped; Section 12.4 decisions remain |
| 6. Untraced/uncertain endpoint disposition | PASS — all known defects and special routes are explicitly listed in F01–F29 and Sections 62–74 |
| 7. Regression risk/test mapping | PASS — F01–F29 mapped to tests and future gaps in Section 74; tests run 0 |
| 8. Governance and V8/zero-cost constraints | PASS |
| 9. Tracking document consistency | PARTIAL — final gate/decision record synchronization remains |
| 10. Owner acceptance | PENDING |

WP-MDB03 remains open. Do not begin MDB04 until Gates 5 and 9 close and the user explicitly accepts WP-MDB03 exit.


## 29. Section 15 audit-baseline reconciliation

The old initial-checkpoint task list in audit Section 15 is superseded by Sections 16–72. All 17 .gs and both HTML files are inventoried; 81 allowlisted names are reconciled; endpoint/service traces and relevant test mappings extend through Section 71. Remaining exit work is explicit in Section 72: final semantic sign-off, Section 12.4 decisions, untraced/test disposition, tracking-document consistency and owner acceptance. WP-MDB03 remains open.


## 30. 81-endpoint evidence locator — Section 73

All 81 dispatcher allowlist names are mapped to source evidence sections in WP-MDB03_SCOPE_AND_EXIT_AUDIT.md Section 73. Special dispatcher/public/compatibility routes outside the array are separately identified there. This is a navigation aid to the completed source-level traces; Gate 2 is PASS for audit evidence while F01–F29 remain open for downstream remediation.


## 31. Finding-to-test closure locator — Section 74

Scope-audit Section 74 maps every finding F01–F29 to relevant existing tests and the exact future regression still required. Related tests are not treated as proof of multi-DB behavior. Gate 7's documentation mapping and Gate 6's explicit disposition requirements are PASS; Gate 2 is PASS for source-level semantic audit evidence. No tests were executed.


## 32. Technical decision register locator — Section 75

Scope-audit Section 75 records recommended defaults DR-01–DR-07 for central configuration, context authenticity, registry freshness, cache namespace, locking, lifecycle descriptors and audit target descriptors. DR-08 is the sole identified external-link continuity choice: preserve legacy published presentation links through controlled hash migration or revoke/reissue. Employee_ID global stability is evidence-gated; no name fallback.


## 33. Authoritative current exit disposition — Section 76

Current authoritative status (supersedes older interim checkpoint statements): Gates 1, 2, 3, 4, 6, 7, 8 and 9 PASS; Gate 5 PARTIAL pending DR-01–DR-08 owner decisions; Gate 10 PENDING explicit WP-MDB03 exit acceptance. No MDB04 start.


## 34. Owner acceptance recorded — Section 77

On 2026-12-25 the user accepted DR-01–DR-07 and DR-08 Option A (controlled preservation/hash migration of legacy presentation links; 64-character tokens for new publications). Gate 5 is PASS. Gate 10 remains pending formal WP-MDB03 exit acceptance. Design approval only; no implementation or live operations.


## 35. Post-acceptance gate reconciliation — 2026-12-25

All seven tracking documents contain the DR-01–DR-08 owner acceptance record. Current authoritative disposition: Gates 1–9 PASS; Gate 10 PENDING explicit WP-MDB03 exit acceptance. Scope audit Sections 77–78 govern over older interim checkpoint notes.


## WP-MDB03 closure reference — 2026-12-25

Scope-audit Section 79 records formal owner acceptance and closure. WP-MDB03 is Closed / Accepted — Design Complete; Gates 1–10 PASS. F01–F29 remain downstream remediation requirements. Tests executed: 0; no source/test/live changes or runtime verification. WP-MDB04 is next planned, not started by this closure.


## WP-MDB03 package closure — 2026-12-25

The endpoint/storage/authorization matrix is accepted as the source-level audit evidence package for WP-MDB03. Owner accepted formal package closure; Gates 1–10 PASS. The 81-endpoint inventory and special-route analysis remain historical evidence. F01–F29 remain open downstream remediation requirements, not closed defects. No source/test changes or tests were executed in MDB03. WP-MDB04 is now In Progress — Design Only; this matrix is not an implementation authorization.
