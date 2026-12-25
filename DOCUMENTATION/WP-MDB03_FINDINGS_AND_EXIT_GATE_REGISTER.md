# WP-MDB03 — Consolidated Findings, Severity and Exit Gate Register

**Status:** In Progress — Design Only  
**Branch:** pms-multidb/project-isolated-databases  
**Decision basis:** Accepted WP-MDB01 audit and WP-MDB02 target architecture.  
**Scope control:** No source implementation, schema mutation, runtime verification, live database operation, migration, deployment, merge or cutover is authorized by this document.

## 1. Severity definitions

- **Critical:** Directly prevents safe multi-database operation or creates an unacceptable authorization/data-integrity boundary if implementation proceeds without resolution.
- **High:** Can cause cross-project data access, incomplete/incorrect reporting, unresolved multi-step writes, token/identity exposure or unsafe lifecycle behavior.
- **Medium:** Operational reliability, performance, observability or maintainability risk that must be addressed or explicitly accepted before implementation exit.
- Severity is an audit assessment, not a claim that an exploit or production incident has occurred.

## 2. Consolidated findings

| ID | Severity | Finding / source evidence | Required design or implementation acceptance evidence |
|---|---|---|---|
| MDB03-F01 | Critical | Generic CRUD and many domain services resolve SpreadsheetApp.getActiveSpreadsheet() through getMasterSpreadsheet_(); no trusted project DB registry resolver exists. | Every business storage call receives immutable typed CENTRAL/PROJECT context; no active-spreadsheet fallback; registry-bound resolver tests. |
| MDB03-F02 | Critical | Current authentication/session/role/assignment tables are active-workbook based; auth ensure helper can create/extend tables during login. | Central-only auth manifest; read-only login; schema absence fails closed; no identity lookup in project DB. |
| MDB03-F03 | Critical | Several update handlers perform local record lookup before requested-project authorization; portfolio/dashboard readers load shared local data before filtering eligible Projects. | Automated tests prove authorization and registry checks occur before any project resolver, record lookup or local data read; bounded authorized fan-out. |
| MDB03-F04 | Critical | Administrator assignment shortcut currently bypasses assignment membership; target must still require registry ACTIVE/current verification/exact binding/successful provisioning journal. | Registry gate applies to every role including Administrators; no database open on invalid/stale/unknown binding. |
| MDB03-F05 | High | Cache namespace is table-only; same-named CENTRAL/PROJECT tables can collide. | Database_ID + manifest/schema/cache version in keys and invalidation; cross-project collision tests. |
| MDB03-F06 | High | User-admin and project operations span multiple writes; current locks serialize execution but do not provide cross-file transactions or durable journal reconciliation. | Central write-ahead journal, local outbox where applicable, idempotent Operation_ID, read-back and UNKNOWN reconciliation tests. |
| MDB03-F07 | High | Project creation writes Project → creator assignment → audit only; no request-key idempotency, project workbook provisioning, registry or provisioning journal. | Save Project sequence per MDB02; duplicate replay creates at most one DB; mismatched payload under same key rejected; activation only after exact verification. |
| MDB03-F08 | High | Public presentation retrieval currently searches raw 32-hex Share_Token in active workbook. | 64-hex high-entropy token, hash-only CENTRAL index, PROJECT payload, expiry/revocation and sanitized public response tests. |
| MDB03-F09 | High | Scheduled worker relies on one Script Properties config and calls wrapped digest API without an explicit trusted internal service descriptor; trigger inventory is actor-scoped. | Central per-project/portfolio config, bounded eligible projects, typed internal identity, registry revalidation and UNKNOWN/no-blind-resend tests; runtime identity verification. |
| MDB03-F10 | High | V8 repair and Start Fresh are enabled in source; V7 migration endpoint remains allowlisted although V8 is sole target schema family. | Role-specific lifecycle target, feature gates, preflight/backup/journal/confirmation/reconciliation; retire or exclude V7 endpoint. No live invocation during design. |
| MDB03-F11 | High | Escalation/snapshot/presentation/digest/auth ensure helpers may create tabs during ordinary reads/auth; digest ledger listing may change stale PENDING to UNKNOWN. | All ordinary reads/auth are observational; explicit provisioning/reconciliation owns schema and state transitions. Side-effect regression tests. |
| MDB03-F12 | High | Audit_Logs currently lacks accepted project/database/operation/entity provenance fields; Record_ID can be ambiguous across project DBs. | Append-only compatible central audit extension; Project_ID, Database_ID, Entity_Type, Operation_ID; preserve legacy rows and field semantics. |
| MDB03-F13 | High | Cross-file writes cannot be treated as atomic; email provider uncertainty can produce UNKNOWN dispatch outcome. | Prepared/committed outbox, central ingestion idempotency, explicit UNKNOWN and evidence-based reconciliation; never blindly resend. |
| MDB03-F14 | Medium | ScriptLock, Script Properties and installable triggers are script-wide; read-side procurement/financial endpoint currently takes mutation lock. | Document lock ordering/scope and contention evidence; separate read paths from mutation locks; central scheduler bounded by quotas. |
| MDB03-F15 | Medium | Assignment-store read exceptions are caught and returned as an empty assignment list, obscuring dependency outage. | Distinguish empty assignment from unavailable central store; fail closed with explicit dependency error and telemetry. |
| MDB03-F16 | Medium | Backup verification currently checks structural tab/header properties rather than full workbook content/formulas; integrity verifier focuses on primary-key blanks/duplicates. | Distinct structural and complete-content verification levels; role-specific full manifest, formula, FK, project binding, registry and outbox checks. |
| MDB03-F17 | Medium | Several read/ensure and nested public API patterns assume one workbook and browser identity. | Typed internal service contracts, no public-wrapper re-entry, no schema side effects, service call graph tests. |
| MDB03-F18 | Medium | Export is a data-egress operation; module report/CSV routes have separate permissions but target audit semantics must remain explicit. | Preserve closed dataset/module allowlists, distinct export permission, central actor/project/dataset/outcome audit. |

## 3. Work-package dependencies

| Dependency | Required before |
|---|---|
| MDB03 accepted typed context, ownership and endpoint authorization design | Any implementation of resolver or multi-database CRUD |
| MDB04 accepted provisioning and initialization design | Project creation can create a dedicated database |
| MDB05 accepted migration design plus separate explicit migration approval | Any existing-project data move |
| MDB06 accepted portfolio aggregation and security design | Cross-project reads, digest fan-out and portfolio projections |
| MDB07 accepted implementation plan and separate implementation approval | Source/test implementation |
| MDB08 approved runtime/migration/acceptance plan | Non-production runtime, controlled migration rehearsal and final verification |
| PG-01 integrated live validation and operational acceptance | Programme completion / operational acceptance |
| Separate production go/no-go | Production cutover or release |

## 4. WP-MDB03 exit gate checklist

WP-MDB03 cannot close until every item is evidenced and owner-accepted:

1. [ ] 81-name allowlist reconciled to exact source function, wrapper/dispatcher route and public/private status.
2. [ ] Every endpoint has exact first authorization check, table reads/writes, nested helper calls, context role, side effects, audit and recovery sequence.
3. [ ] All source files with SpreadsheetApp, DriveApp, CacheService, LockService, PropertiesService and ScriptApp use are classified.
4. [ ] CENTRAL/PROJECT/CROSS ownership matches the accepted MDB02 manifests and mixed-scope rules.
5. [ ] All Critical and High findings have an accepted design resolution and downstream work-package allocation.
6. [ ] Every uncertain or untraced endpoint is explicitly listed as an open item; no silent assumptions.
7. [ ] Regression catalogue maps each risk to tests; tests are not claimed as executed unless actually run.
8. [ ] No design decision conflicts with V8-only schema, zero-cost policy, no scope expansion, existing-data preservation, or branch controls.
9. [ ] Exit audit, status, roadmap, handoff and continuation documents agree on scope, open decisions, gates and evidence.
10. [ ] User explicitly accepts WP-MDB03 exit before MDB04 design begins.

## 5. Evidence and limitations

- WP-MDB01 and WP-MDB02 are accepted; their decisions are the governing baseline.
- Sections 16–42 of WP-MDB03_SCOPE_AND_EXIT_AUDIT.md contain the source-domain findings; WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md contains the 81-name grouping and target ownership map.
- The matrix confirms literal coverage of all 81 allowlisted names. It is not yet proof that every endpoint's full nested call graph has been individually verified.
- Existing 35 .test.js files were reviewed selectively in earlier sessions; no tests were run during this audit.
- Static source review cannot prove Apps Script execution identity, Google Drive ACL inheritance, cross-spreadsheet concurrency, trigger visibility, quotas, or Google Sheets runtime behavior.
- No source/test files were modified. No live Sheets/Drive/browser/trigger/email operations were performed.

## 6. Current disposition

WP-MDB03 remains **In Progress — Design Only**. Critical findings F01–F04 are blocking architecture implementation until accepted context/routing/authorization contracts exist. High findings F05–F13 require resolution in MDB03 design and the dependent implementation/lifecycle packages. Medium findings F14–F18 require explicit controls or documented acceptance.

Do not start MDB04 implementation, modify application source, run lifecycle endpoints, provision databases, migrate data, deploy, merge or cut over based solely on this register. Continue the remaining endpoint source cross-check and formal MDB03 exit review.

## 7. Additional findings from Section 44

| ID | Severity | Finding / source evidence | Required acceptance evidence |
|---|---|---|---|
| MDB03-F19 | High | Project Controls save reads the target record and checks ownership before module permission. | Permission + registry resolution precede all record lookups; cross-project record-existence probing tests. |
| MDB03-F20 | High | Digest reconciliation ensures/reads ledger and locates Request_Key before Administrator authorization. | Administrator authorization precedes ledger access; project scope checked after central authorization; unauthorized caller cannot distinguish key existence. |
| MDB03-F21 | Medium | Digest ledger listing changes stale PENDING rows to UNKNOWN during a read. | Listing is observational; a separate authorized reconciliation worker/action performs state transitions with evidence and audit. |
| MDB03-F22 | High | Project Controls, escalation, snapshot and presentation services still use active-workbook storage; nested APIs re-enter public wrappers. | Immutable contexts and typed internal services; exact CENTRAL/PROJECT routing and bounded cross-context orchestration tests. |
| MDB03-F23 | Medium | Presentation scope-options read can create Client_Presentations; snapshot and escalation paths use ensure helpers in ordinary/read-adjacent flows. | Reads never create/repair schema; provisioning/repair owns tab creation; side-effect assertions. |
| MDB03-F24 | High | Escalation parent/link writes and digest reconciliation state writes can persist before later audit failure; snapshot capture has request-key idempotency but not cross-DB journal/outbox. | Durable central journal/local outbox and explicit uncertain-state reconciliation; preserve existing compensation and no-blind-retry semantics. |

Section 44 is the source evidence for these additions. Counts after Section 44: 4 Critical, 13 High, 7 Medium (24 total). These are audit classifications, not evidence of a production incident.

## 8. Administration read-side schema side effect

| ID | Severity | Finding / source evidence | Required acceptance evidence |
|---|---|---|---|
| MDB03-F25 | Medium | `apiGetUsersList` checks Users_Admin.view but calls `ensureHybridAuthTables_` during a read, which can create/extend central authentication tables. | User listing and all ordinary auth/admin reads are observational; missing schema returns a controlled dependency error; only provisioning/repair may create or extend tabs. |

Counts after Section 45: 4 Critical, 13 High, 8 Medium (25 total). These are audit classifications, not evidence of a production incident.

| MDB03-F26 | Medium | `apiGetTeamWorkloadData`, `apiGetExecutiveDashboardData` and `apiGetAlertThresholdsData` group cross-project utilization by `Employee_ID || Employee_Name`, allowing display-name fallback when Employee_ID is missing. This can merge different people and produce incorrect portfolio utilization. | Cross-project aggregation uses only a globally stable Employee_ID; missing IDs are not name-merged and are surfaced as data-quality exceptions. |
| MDB03-F27 | Medium | `apiGetProjectEmployeeDirectory` deduplicates employees by lower-cased display name and retains the first Employee_ID, potentially collapsing distinct people with identical names and making results row-order dependent. | Directory identity uses Employee_ID where present; duplicate/missing identity is diagnosed rather than silently deduplicated by display name. |

## Count correction after Section 47 — 2026-12-25

The register now contains **27 findings: 4 Critical, 13 High and 10 Medium**. F26 and F27 are the two additional Medium findings. The earlier 25-finding count above is a historical checkpoint before the Section 47 workload/reference endpoint review, not the current total.

| MDB03-F28 | High | `apiQuickUpdateGanttActivityLocked_` reads a project-local Task by Activity_ID and derives Project_ID before checking `WBS_Schedule.edit`. This permits a pre-authorization record lookup and possible record-existence/timing disclosure. | Require Project_ID as business scope; authorize centrally; validate ACTIVE/current registry binding; resolve trusted PROJECT context; then look up Activity_ID and verify record ownership. No client Spreadsheet_ID/database handle. |

## Current findings count after Section 49 — 2026-12-25

The current register contains **28 findings: 4 Critical, 14 High and 10 Medium (F01–F28)**. F28 is the additional High finding for Gantt quick-update pre-authorization Task lookup. Earlier counts of 27 or fewer are historical checkpoints.

| MDB03-F29 | Medium | `apiGetClientProjectOptions` returns Client-assigned, non-archived Projects without validating that each has exactly one ACTIVE registry binding with current verification and a successful provisioning journal. A project can therefore appear operationally selectable before its database is ready or after its binding is stale. | The selector must show only projects whose central assignment is valid and whose registry binding passes the same ACTIVE/current verification/exact binding/successful journal gate used by project operations. Missing, duplicate, pending, failed or stale bindings must be excluded or shown as non-operational; never open a project DB using a client-supplied ID. |

## Current findings count after Section 51 — 2026-12-25

The register contains **29 findings: 4 Critical, 14 High and 11 Medium (F01–F29)**. F29 is the additional Medium finding for the Client project selector's missing registry lifecycle/verification gate. F03 is reinforced by Progress Log, Weekly Report and workload save pre-authorization lookups; F14 is reinforced by mutation-lock use in read-only procurement/financial diagnostics.

F26 evidence expansion — 2026-12-25: the same `Employee_ID || Employee_Name` fallback is present in `apiGetTeamWorkloadData`, `apiGetExecutiveDashboardData` and `apiGetAlertThresholdsData` (Code.gs lines 5381, 6622 and 7143). The risk affects workload page, executive dashboard and portfolio alert calculations; no new finding is added.

No new finding added in Section 53. Existing permission-before-read paths are recorded as positive controls to preserve. F01 remains the governing gap for the missing trusted registry-verified database context; F03 is reinforced by portfolio CSV reading all WBS tables before filtering eligible projects. F27 is confirmed by project employee-directory deduplication by display name.

## 9. Regression-test mapping update — Section 54

Exact source inspection was completed for seven relevant suites: progress WBS permission, Team Workload server validation, scoped CSV, canonical assignment precedence, API dispatcher contract, WBS leaf regression and Project Controls server validation. They cover selected permission, validation, dispatcher, blocker and export-failure contracts, but do not prove the future registry gate, no-active-spreadsheet resolver, per-project DB isolation or all first-local-lookup ordering defects. Additional relevant suites are listed in WP-MDB03 audit Section 54. No tests were executed.

Section 55 rechecked all 17 Apps Script files for API declarations and storage/platform service references. The inventory remains 17 source files; API declarations are distributed across Code.gs and specialized modules. Direct spreadsheet, Drive, cache, lock, properties and trigger references remain consistent with the existing F01/F05/F09/F10/F11/F14/F16/F17/F22 findings. This is a source inventory scan, not a claim that every nested helper call graph is closed.


### F04 clarification — Security.gs helper ordering (2026-12-25)

Static recheck confirms `assertPermission_` returns early for Administrator before enforcing the normal module-permission, required-Project_ID and assignment checks (except the dedicated Client Presentation export permission); `assertProjectAssignment_` also returns early for Administrator. This is a current privilege shortcut, not a registry authorization. The target must require a valid requested Project_ID for every project-scoped service and apply the same unique ACTIVE/current registry, exact binding, manifest and successful provisioning-journal gate to Administrators and all other roles. Administrator may bypass membership only where the accepted policy permits; it may never bypass database lifecycle verification. F04 remains Critical; no new finding is added.

### F02/F06/F11/F12 evidence clarification — authentication flow (2026-12-25)

Both login routes call `ensureHybridAuthTables_` before validating credentials, so unauthenticated login can create/extend Auth_Credentials and Auth_Sessions. Password and Google login persist a session before appending the LOGIN audit event; an audit failure can therefore leave a valid session despite a failed response. The target must make login read-only against a pre-provisioned CENTRAL manifest and reconcile session/audit outcomes through the central operation journal. No source changes or tests were made.


### F06/F07/F13/F29 evidence clarification — project and user lifecycle (2026-12-25)

Section 57 confirms Project creation remains Project → creator assignment → audit with partial-failure handling but no request-key idempotency, registry reservation, provisioning journal or dedicated workbook. Project update and archive preserve useful permission-before-read, field allowlist, child-archive blocker and read-back safeguards, but require CENTRAL/PROJECT split and a journaled CROSS operation. Client project options still omit the ACTIVE/current registry gate (F29). User create/reset/delete use ordered in-memory stage tracking and best-effort audit rather than a durable central write-ahead journal; preserve last-Administrator protection, exact deletion confirmation and audit history. No new finding is added.


### F09/F10/F11/F16/F17/F19/F20/F21/F22/F23/F24 clarification — lifecycle and PMO services (2026-12-25)

Section 58 cross-checks schema audit/repair, integrity verification, project controls, snapshots, digest scheduling/dispatch and client presentations. Preserve V8-only repair safeguards, exact confirmation, backup-before-mutation, per-operation read-back, PARTIAL_UNKNOWN behavior, digest request-key reservation and no-blind-resend UNKNOWN semantics, snapshot same-key replay, Project Controls field/WBS validation, and sanitized public presentation output. Remaining gaps are active-workbook/Script Properties routing, role-specific manifests, incomplete integrity certification, read-side effects, nested public wrapper calls, pre-authorization Project Controls save lookup, digest reconciliation lookup before Administrator authorization, trigger worker synthetic identity, and raw 32-hex presentation tokens. These are covered by existing findings; no new finding added. No operations run.


### F28 source-path confirmation — Gantt quick update (2026-12-25)

Section 59 re-read `apiQuickUpdateGanttActivityLocked_`: it retrieves the Task by Activity_ID, derives Project_ID from the record and only then calls WBS_Schedule.edit. Parent Module/Activity ownership, archive, measurement-method, evidence and schedule validations happen later and should be preserved. Target must require Project_ID explicitly, authorize centrally and pass the registry gate before opening PROJECT storage or looking up Activity_ID. Test same Activity_ID in two project DBs and assert unauthorized requests perform no local lookup. F28 remains High; no new finding.


### Regression evidence clarification — F28 and V8 contract (2026-12-25)

Section 60 confirms `tests/wbs_leaf_regression.test.js` covers Gantt quick-update partial failure but stubs permission success and does not assert authorization-before-Task-lookup, explicit Project_ID, registry verification or cross-database same-ID isolation. Project Controls, snapshot, digest and presentation suites similarly cover selected current single-workbook contracts, not target multi-DB invariants. `tests/api_dispatch_contract.test.js` still asserts schema V7 and V7 UI/header text while current schema source and integrity verifier require V8. This is stale test contract to reconcile under controlled MDB07 test modernization; V7 is not an approved alternative. No new finding added; F10/F28 and related existing findings remain.


### User administration and employee identity evidence clarification — Section 61

User update/status operations preserve authorization-before-target-read, last trusted Administrator and self-deactivation protections, and client-safe redaction. However, auth-table ensure calls and in-memory stage tracking remain, and Script Properties/session/sheet writes are not durably journaled. Existing user-admin tests cover selected lock/stage/last-admin behavior, not durable recovery or read-only auth. Employee directory deduplicates by display name (F27); Team Workload rollup uses Employee_Name fallback and reads all workload rows (F26). Existing workload tests cover validation and partial failures, not stable Employee_ID-only rollup or bounded fan-out. Module reports preserve closed module/export permission and submitter scoping, but need typed PROJECT reads and central export audit. No new finding.


### F01/F02/F04/F06/F09/F10/F11/F12/F15/F16 clarification — WBS depth, readiness, authentication and restore aliases (2026-12-25)

Section 62 confirms the legacy WBS-depth endpoint is a fixed-depth compatibility no-op with assignment/privileged-role checks before its Projects lookup; keep that authorization ordering and do not add configurable hierarchy scope. Readiness checks privilege/Projects.view before reads but still audits the active workbook and reports current-user trigger visibility. Session context remains active-workbook based; assignment read exceptions are swallowed into an empty assignment list (F15). Both login routes call ensureHybridAuthTables_ before credential validation and persist session before LOGIN audit; preserve strong password/Google validation and hashed-token/logout controls while making auth schema pre-provisioned CENTRAL and journaling session/audit uncertainty. The import alias is a full restore, not selective import; its explicit source ID is distinct from its active-workbook destination. Preserve restore preflight, backup, journal, read-back and DO NOT RETRY safeguards; do not invoke it during MDB03. No new finding, no source/test changes, no tests run, no live operations.


### F01/F03/F04/F06/F13 clarification — WBS and module mutation ordering (2026-12-25)

Section 63 records positive authorization-before-first-lookup controls in WBS archive/delete, Progress Log delete/review, Weekly Report delete/void and Team Workload delete. Preserve WBS child/history/dependency blockers, restore parent order, immutable reviewed/applied Progress Logs, Draft-only Weekly Report hard delete, reasoned retained voiding, Team Workload Assigned_Project_ID ownership and partial-failure rereads. F03 remains open because Progress Log, Weekly Report and Team Workload save handlers still read/ownership-check existing records before module permission. All handlers still use active-workbook storage and need registry-verified PROJECT context. In-memory stage/audit-after-write and post-write Workload Operation_ID remain F06/F13 gaps. No new finding; no source/test/live changes.


### F01/F03/F04/F06/F12/F13 clarification — baseline and progress control endpoints (2026-12-25)

Section 64 confirms baseline capture and weighted recalculation check WBS_Schedule.approve before Project lookup; childless Module progress checks privileged WBS edit/assignment before Module lookup; Gantt/WBS reads check view permission before Project lookup. Preserve snapshot version/size/read-back, method rollback, measurement/evidence, childless/orphan validation, shared projections and read diagnostics. These remain active-workbook operations and require typed PROJECT/CROSS contexts with durable journal/outbox. F28 remains the separate Gantt quick-update pre-authorization Task lookup. Existing tests cover selected calculation and partial-failure behavior, not registry/context/journal invariants. No new finding or source/test/live changes.


### F03/F09/F13/F17/F20/F21/F26 clarification — portfolio aggregation and digest paths (2026-12-25)

Section 65 confirms Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work check their permission sets before reads but still load shared project rows before filtering visible IDs. Preserve those permission checks, date/source validation and explicit unknown/unavailable semantics; target central-first visibility and bounded registry-verified project DB fan-out with completeness/watermarks. F26 Employee_Name fallback remains in executive/alert/workload rollups. Unified digest re-enters public dashboard/alert/risk APIs instead of sharing a typed service context. Preserve server-side digest rebuild, request-key idempotency and UNKNOWN/no-blind-resend. Phase 10 shared read/write lock is an intentional tested snapshot-consistency contract; revisit only with measured cross-DB consistency evidence. No new finding or source/test/live changes.


### F01/F03/F06/F12/F13/F14/F18 clarification — Phase 10 and report endpoints (2026-12-25)

Section 66 confirms Procurement/Financial save handlers authorize before identity lookup and use schema-aware adapters, same-project/WBS checks and audit compensation; delete handlers authorize before lookup and preserve physical row values/formulas during recovery. Project module reports use a closed map and view+export permission before data reads, with additional WBS_Schedule.view for Progress and Assigned_Project_ID for Team Workload. Preserve these controls. All still use active-workbook storage and require typed PROJECT context plus durable central journal/audit. Phase 10 read lock is intentionally tested for snapshot consistency. No new finding; no source/test/live changes.


### F01/F03/F04/F06/F07/F13/F29 clarification — project lifecycle and portfolio paths (2026-12-25)

Section 67 reconfirms Project creation checks Projects.create before lookup but remains Project → assignment → audit with no request-key idempotency or DB provisioning (F07). Project update preserves closed field allowlist, WBS approval, rollback and baseline behavior but becomes a CENTRAL/PROJECT cross-context operation. Archive preserves local-child blocker and audit-backed restore status. Project Overview checks permissions before reads; Project Register loads all WBS rows before visible-project filtering and per-project permission; Portfolio loads shared project data before filtering (F03). Client selector still lacks the ACTIVE/current registry and successful journal gate (F29). No new finding; no source/test/live changes.


### F03 evidence expansion — WBS Module/Activity/Task save handlers (2026-12-25)

Section 68 confirms three additional first-read ordering cases: apiSaveMainWbsLocked_ looks up Main_WBS_ID and checks ownership before privileged WBS authorization; apiSaveSubWbsLocked_ does the same for Sub_WBS_ID; apiSaveActivityLocked_ does the same for Activity_ID before schedule-activity authorization. Require explicit Project_ID, central action/assignment authorization and the registry gate before opening PROJECT storage or looking up the record; then verify record ownership and hierarchy. Preserve weight/reparent approval, dependency/schedule/measurement checks and compensation. apiUpdateLeafActivityProgress is a positive permission-before-read control to preserve, with registry/context added. No new finding; no source/test/live changes.


### F01/F03/F15/F26/F27 clarification — Progress, workload and project-reference reads (2026-12-25)

Section 69 confirms Progress/Weekly Report reads check Progress and WBS source permissions before local reads and submitter-scope Team Member logs; Project reference names check auth, assignment and composite permissions before reads; Employee Directory checks Team_Workload.view before read. Preserve these positive controls and Assigned_Project_ID ownership. Team Workload still loads all shared Projects/workload rows before visibility filtering and uses Employee_Name fallback (F03/F26); Employee Directory deduplicates by display name (F27). Assignment-store outage remains distinct from empty assignment (F15). No new finding; no source/test/live changes.


### F09/F13/F17/F20/F21 clarification — digest trigger status/configuration/worker (2026-12-25)

Section 70 confirms digest status is permission-gated and distinguishes current-user trigger visibility from global existence; preserve that distinction. Trigger configuration replaces the trigger before cleanup and commits its UID to Script Properties, with uncertain audit outcome after configuration persistence. Scheduled worker validates config/UID and dispatches through the idempotent ledger but calls the public digest API and constructs a synthetic Administrator-shaped audit context. Target central per-project configuration, trusted internal job descriptor, registry-verified bounded fan-out and durable ledger. No new finding; no source/test/live changes.


### F01/F03/F06/F08/F11/F13/F17/F19/F22/F23/F24 clarification — presentation, escalation, snapshot and controls (2026-12-25)

Section 71 confirms presentation scope options authorize before a helper that may create the tab (F23); generation uses local payload and Script Properties provider config; public deck retrieval is a separate unauthenticated 32-hex raw-token active-workbook route (F08). Escalation parent/link writes remain split and refresh via nested public getter; snapshot same-key replay is preserved but new capture ensures tab/appends/audits and refreshes via nested public getter. Project Controls save still looks up/ownership-checks before permission (F19), while getter/delete authorize first. Preserve scope, sanitizer, idempotency, governance, validation and uncertainty controls; target typed contexts, no ensure-on-read, central hash index, and durable journal/outbox. No new finding; no source/test/live changes.


## 10. Preliminary exit-gate assessment — Section 72

Section 72 of the scope audit records the preliminary gate result: Gates 1, 2, 3, 4, 6, 7 and 8 PASS; Gates 5 and 9 PARTIAL; Gate 10 PENDING owner acceptance. The 81-name reconciliation and 17-file storage inventory are complete, but name-level coverage is not semantic call-graph closure. Current findings remain 29 (4 Critical, 14 High, 11 Medium). DR-01–DR-07 recommended defaults and DR-08 legacy presentation-link continuity choice are recorded in Section 75; owner acceptance remains open. WP-MDB03 is not closed and MDB04 must not begin.


### Audit-baseline reconciliation — Section 72

The initial “remaining audit tasks” list in scope-audit Section 15 is superseded by Sections 16–72. All 17 .gs and both HTML files are inventoried; 81 names are reconciled; source/service traces and selective test mapping extend through Section 71. Final semantic sign-off, seven Section 12.4 design choices, test mapping and owner acceptance remain open. WP-MDB03 remains In Progress — Design Only.


### 81-endpoint evidence locator — Section 73

Scope-audit Section 73 maps all 81 allowlisted names to the relevant source evidence sections and separately lists password login/logout, public presentation retrieval and the import-preview alias. This closes the evidence locator; Gate 2 is PASS for source-level semantic audit evidence, while F01–F29 remain open for remediation.


## 11. F01–F29 regression evidence closure — Section 74

Scope-audit Section 74 contains the complete risk-to-test mapping: relevant existing suites, what remains unproven and required MDB07 regression assertions for every finding F01–F29. It explicitly identifies findings with no dedicated existing test and prevents related single-workbook coverage from being misrepresented as multi-DB proof.

**Gate 7 disposition:** PASS for documentation/mapping only. Existing test inventory is 35 .test.js files; tests executed during MDB03 remain 0. This does not certify source behavior or runtime.


## 12. Technical decision register — Section 75

The seven Section 12.4 technical choices are converted to recommended defaults DR-01–DR-07 in scope-audit Section 75. DR-08 asks the owner to choose whether existing 32-hex published presentation links should be preserved through controlled hash migration or revoked/reissued. Acceptance of this register closes the design-decision portion of Gate 5 only; it does not authorize implementation or live operations.


## 13. Authoritative current gate disposition — Section 76

Scope-audit Section 76 is the latest gate authority: Gates 1,2,3,4,6,7,8,9 PASS; Gate 5 PARTIAL pending owner acceptance of DR-01–DR-08; Gate 10 PENDING explicit WP-MDB03 exit acceptance. This does not authorize implementation or live operations.


## 14. Owner acceptance recorded — Section 77

The user accepted DR-01–DR-07 and DR-08 Option A on 2026-12-25. Gate 5 is PASS. Gate 10 remains pending explicit WP-MDB03 package exit acceptance. No implementation, tests, live operations, migration, merge or deployment is authorized by this decision acceptance.


## 15. Post-acceptance gate reconciliation — 2026-12-25

All seven tracking documents contain the DR-01–DR-08 owner acceptance record. Current authoritative disposition: Gates 1–9 PASS; Gate 10 PENDING explicit WP-MDB03 exit acceptance. Scope audit Sections 77–78 govern over older interim checkpoint notes.


## WP-MDB03 closure reference — 2026-12-25

Scope-audit Section 79 is authoritative: formal owner exit acceptance received; Gates 1–10 PASS; WP-MDB03 Closed / Accepted — Design Complete. F01–F29 remain open for downstream remediation. No tests were run and no implementation/live operations were authorized.


## WP-MDB03 closure disposition — 2026-12-25

The owner formally accepted WP-MDB03 closure. All ten exit gates passed as documented in the scope audit. DR-01–DR-07 and DR-08 Option A are accepted. Findings F01–F29 remain open and must be addressed in their assigned downstream design/implementation packages; package closure does not claim they are fixed. Tests executed during MDB03: 0. No source/test/live changes or runtime verification occurred. WP-MDB04 is the active design-only successor.
