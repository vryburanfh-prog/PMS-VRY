# WP-MDB07 — Controlled Implementation Matrix

**Status:** In Progress — Controlled Source/Mock Implementation  
**Opened:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Authority:** Accepted MDB02–MDB06 designs and `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md`

## 1. Implementation rules

- One bounded increment at a time; each change must map to an accepted design decision and have focused regression assertions.
- Use the accepted V9 role contracts, not the historical MDB04 V1 manifest.
- Preserve legacy V8 source schema until the role-specific path is fully adopted and compatibility impact is addressed.
- Authorize centrally before any PROJECT registry-detail lookup or database open; no active-spreadsheet fallback and no client-selected storage ID.
- No global mutable current-database context. Context is server-created, immutable per operation and passed explicitly.
- No cross-project employee merge by Employee_Name. No presentation-specific active target tables/routes. No per-project digest triggers.
- Zero-cost only. No live Sheets/Drive operations, actual trigger/email/snapshot/ledger side effects, deployment, merge, migration or cutover.

## 2. Increment register

| Increment | Scope | Planned source/test artifacts | Status | Evidence / limitations |
|---|---|---|---|---|
| MDB07-01 | Pure V9 CENTRAL/PROJECT role manifests, V2 SHA-256 and fail-closed validation | `SOURCE_CODE/MultiDatabaseManifest.gs`; `tests/multi_database_manifest.test.js` | 7/7 compatibility PASS | Checked-in test source passed in isolated V8 compatibility harness; native Node and Apps Script runtime pending. |
| MDB07-02 | Freeze immutable Event_Hash canonicalization, SHA-256 and known vectors | `SOURCE_CODE/ProjectEventIntegrity.gs`; `tests/project_event_integrity.test.js`; decision record | 9/9 compatibility PASS | Shared canonicalizer/vector tests passed; writer/reader integration remains pending. |
| MDB07-03 | Trusted central config and immutable typed contexts | `SOURCE_CODE/MultiDatabaseContext.gs`; `tests/multi_database_context.test.js`; decision record | 11/11 compatibility PASS | Native Node and Apps Script runtime pending; project resolver tested separately in MDB07-04. |
| MDB07-04 | Central authentication/assignment/registry/journal/metadata gate and exact project resolver | `SOURCE_CODE/MultiDatabaseAuthorization.gs`; context layer; `tests/multi_database_authorization.test.js` | 13/13 compatibility PASS | No-PROJECT-open failure gates and exact registry-selected open covered. Native/runtime pending. |
| MDB07-05 | Two bounded read-only service pilots (employee directory and Gantt/baselines), with explicit project-local progress evidence | `SOURCE_CODE/Code.gs` `apiGetProjectEmployeeDirectory` / `apiGetGanttAndBaselines`; `SOURCE_CODE/Database.gs`; service/evidence regression tests | 18/18 compatibility PASS | Both endpoints resolve a server-selected PROJECT context; Gantt reads CENTRAL Projects and six PROJECT tables; local-ID collisions isolated. Legacy global RPC pre-auth remains a transition dependency. |
| MDB07-06A–06D | CENTRAL request principal, login/logout/auth storage, allowlist authorization inventory, and request-context reuse | `Security.gs`, `MultiDatabaseAuthorization.gs`, selected `Code.gs` paths and 15 focused test suites | Implemented — mock/compatibility verified | 118/118 selected isolated V8 compatibility checks; not native Node, Actions or Apps Script runtime evidence. |
| MDB07-06E1 | Project Register request normalization and deterministic fingerprint | `SOURCE_CODE/ProjectProvisioningRequest.gs`; `tests/project_provisioning_request.test.js` | Complete — native Node 8/8 PASS (Node v22.16.0); exact source/test Git blob hashes verified | Pure request contract; no API/UI integration or resource writes. |
| MDB07-06E2 | Typed CENTRAL reservation and operation-journal primitives | `SOURCE_CODE/ProjectProvisioningCentral.gs`; `tests/project_provisioning_central.test.js` | Complete — source review passed; native Node 14/14 PASS; combined E1/E2 22/22 PASS | PROJECT V2 manifest bound to registry; four-table CENTRAL preflight; lock-bounded append/read-back; strict Request_Key/fingerprint idempotency; journal identity/sequence validation; no Drive/PROJECT writes. |
| MDB07-06E3 | PROJECT initializer and read-only verifier | Trusted descriptor boundary, exact PROJECT V2 initializer, metadata writer, structural/identity verifier and failure-injection tests | In Progress — contract/design audit started | E3 must not create Drive files or accept caller-supplied Spreadsheet_ID; verifier performs no repair/activation. |
| MDB07-06E4 | Provisioning orchestration and bounded recovery | Drive creation/placement, marker reconciliation, same-Operation_ID recovery and cross-step journal tests | Not Started | Separate gate; no automatic retries or replacement file creation. |
| MDB07-06E5 | Project Register API/UI integration | Existing apiCreateProject/apiGetProjectRegisterData integration and UI request-key/status handling | Not Started | Remove client Project_ID from create payload; CENTRAL-only pending status; no live deployment. |
| MDB07-07A–07O | Bounded read-service conversions and context-reader compatibility | Mapped APIs, typed CENTRAL/PROJECT reads, regression suites and decision records | Implemented — focused mock/compatibility evidence | 139 isolated V8 behavior checks across 07C–07O; not a cumulative native Node run. Bootstrap, Project Register, and Project Employee Directory are already context-bound; avoid duplicate conversion. |
| MDB07-07P+ | Remaining approved read/write service routing and lifecycle endpoints | Candidate-specific audit, source change and regression coverage | In Progress — audit/triage | Convert only endpoints required by approved MDB02–MDB06 designs; keep cross-Project identity/provenance deferrals explicit. |

## 3. First increment — MDB07-01 role-manifest contract

### 3.1 Accepted target

| Role | Contract | Tabs | Headers | Expected SHA-256 |
|---|---|---:|---:|---|
| CENTRAL | `PMS_CENTRAL_V2` / V9 | 15 | 222 | `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7` |
| PROJECT | `PMS_PROJECT_V2` / V9 | 21 | 373 | `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51` |

Canonical hash input is ordered UTF-8 JSON with property order `schemaFamily`, `databaseRole`, `contractVersion`, `tabs`; each tab property order is `name`, `headers`, `required`. Every target role tab is required. SHA-256 bytes are rendered as lowercase hexadecimal. No IDs, timestamps, row data or actor values enter the hash.

### 3.2 Explicit role boundaries

- CENTRAL owns portfolio identity, authentication/permissions/assignments, registry, operation journal, central audit, PORTFOLIO-scope escalations/snapshots, dispatches and digest configuration.
- PROJECT owns project execution and project-scope operational rows plus local metadata/outbox.
- `Projects`, `Audit_Logs` and CENTRAL `PMO_Snapshots` receive only the accepted CENTRAL V2 extensions.
- PROJECT `PMO_Snapshots` retains the exact V8 14-field local record structure.
- `Client_Presentations` and `Client_Presentation_Publications` are absent from both active V2 manifests. The Client role itself remains unchanged.
- Roles and `Import_Export_History` are not placed in either active role manifest.

## 4. Known test baseline drift

The current V8 source reports 30 tabs / 469 header positions. Existing `tests/database_schema.test.js` and `tests/api_dispatch_contract.test.js` contain V7/462 assertions. They are not evidence of the V9 role contracts and are not modified in MDB07-01. Reconcile them in a separate targeted test-contract change before using them as release evidence.

## 5. Evidence status and next actions

- Static source inventory: reviewed.
- V2 manifest counts/hashes: independently reconstructed and matched to accepted MDB05 values.
- New regression test source: authored; execution NOT RUN.
- GitHub Actions: not triggered.
- Apps Script runtime, browser, live Sheets/Drive and quota behavior: NOT TESTED.
- Next: review exact source/test diff, commit MDB07-01, then move only to the next bounded increment after the manifest test can be executed at an identified repository head.


### MDB07-01 mock execution checkpoint — 2026-12-26

The checked-in `DatabaseSchema.gs` and `MultiDatabaseManifest.gs` source were executed together in an isolated V8 compatibility harness with a mocked `Utilities.computeDigest` implementation. The SHA-256 `abc` known vector passed. The builder returned valid CENTRAL (15/222, approved hash) and PROJECT (21/373, approved hash) manifests; PROJECT/CENTRAL `PMO_Snapshots` remained 14/18 headers respectively; retired Client Presentation tables were absent; and contract-version tampering was rejected. Static call inspection found no SpreadsheetApp, DriveApp, PropertiesService, CacheService, LockService or URL-fetch service calls in executable code.

This is a focused mock execution of the actual manifest source, **not** execution of the checked-in Node test file or Google Apps Script runtime. The Node test file remains NOT RUN at a native Node runner. No Actions workflow was triggered. MDB07-01 remains In Progress pending native regression execution and review.


## 6. MDB07-02 — Event_Hash canonicalization

**Decision record:** `DOCUMENTATION/WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md`  
**Source:** `SOURCE_CODE/ProjectEventIntegrity.gs`  
**Tests:** `tests/project_event_integrity.test.js`

Selected algorithm: `PMS_EVENT_SHA256_V1` — lowercase SHA-256 over UTF-8 canonical JSON for the exact ordered immutable event envelope. Required field order and normalization rules are frozen in the decision record. Mutation/delivery lifecycle fields are excluded from Event_Hash; Mutation_Status remains included in the separate MDB06 outer `OUTBOX_WM_V1` digest. No schema fields or status values were added.

The source exposes the common canonicalizer/hash/verifier/set-validation functions for both future writer and reader paths. Redaction remains caller responsibility under MDB02; the helper does not inspect or redact arbitrary business payloads.

Eight checked-in cases passed in an isolated V8 compatibility harness with mocked Node/Apps Script APIs, including the pinned base/Unicode SHA vectors, lifecycle exclusion, tamper and malformed-input rejection, duplicate identity/sequence, NFC key collision and `__proto__` safety. This is not native Node or Apps Script runtime evidence. No writer/outbox persistence or reader/watermark endpoint was integrated yet; those are later bounded increments and must reuse these helpers.


## 7. MDB07-03 — Trusted configuration and typed database contexts

**Decision:** `WP-MDB07_CONTEXT_PRIMITIVES_DECISION.md`  
**Source:** `SOURCE_CODE/MultiDatabaseContext.gs`  
**Tests:** `tests/multi_database_context.test.js`

Added trusted central ID lookup from Script Property `PMS_CENTRAL_SPREADSHEET_ID`, exact read-only CENTRAL V2 workbook manifest verification, branded/frozen/non-enumerable CENTRAL and PROJECT context factories, and fail-closed context guards. The PROJECT factory requires ACTIVE/VERIFIED/SUCCEEDED registry state, matching V9 PROJECT V2 registry/metadata/hash, authorization evidence scoped to the same project/action, exact terminal `PROVISIONING_SUCCEEDED` journal binding, and exact physical PROJECT manifest.

Ten checked-in test cases passed in the isolated V8 compatibility harness. Important: provisioning Operation_ID is distinct from the latest Last_Operation_ID; the registry's latest operation pointer may advance after successful provisioning. The factory retains the provisioning ID and checks its terminal journal proof.

**Not yet implemented:** the actual central-only authentication/assignment/registry reader, the Project resolver that enforces permission-before-registry and registry-before-open, context-bound CRUD repositories, and endpoint conversion. The PROJECT context factory accepts a workbook handle from its trusted caller; it does not prove that the caller opened it only after authorization. The resolver must enforce that sequence.

## 8. MDB07 evidence summary — 2026-12-26

| Suite | Cases executed | Compatibility harness | Native Node | Runtime / live |
|---|---:|---|---|---|
| V9 role manifests | 7 | PASS | Not run | Not tested |
| Event_Hash canonicalization | 9 | PASS | Not run | Not tested |
| CENTRAL/PROJECT context primitives | 11 | PASS | Not run | Not tested |
| CENTRAL authorization / PROJECT resolver / current-user API dispatch / request reuse | 21 | PASS | Not run | Not tested |
| Employee directory read service | 6 | PASS | Not run | Not tested |
| Explicit progress-evidence context | 6 | PASS | Not run | Not tested |
| Gantt/baseline read service | 6 | PASS | Not run | Not tested |
| WBS/schedule read service | 6 | PASS | Not run | Not tested |
| Project Register read service | 6 | PASS | Not run | Not tested |
| Dedicated CENTRAL page-access gate | 4 | PASS | Not run | Not tested |
| CENTRAL request-context reuse/fallback | 6 | PASS | Not run | Not tested |
| **Total cases** | **88** | **PASS** | **Not run** | **Not tested** |

The 88 cases passed in an isolated V8 compatibility harness with mocked Node and Apps Script APIs. The harness was corrected to emulate Apps Script's shared global namespace across .gs files, allowing all 20 authorization/current-user/API-dispatch tests to execute. This is not native Node or Apps Script runtime evidence. No Actions workflow was triggered.


## 9. MDB07-04 — CENTRAL authorization and PROJECT registry resolver

**Source:** `SOURCE_CODE/MultiDatabaseAuthorization.gs`  
**Related context source:** `SOURCE_CODE/MultiDatabaseContext.gs`  
**Regression:** `tests/multi_database_authorization.test.js`

The first resolver implementation is added. It resolves auth/session/user/role permission/assignment from CENTRAL only, constructs a branded authenticated-user context, applies module/action permission plus canonical assignment policy before any registry read, then checks CENTRAL Projects and Project_Database_Registry. It requires one Project record and one registry record; unique Project_Database_ID, Spreadsheet_ID and Provisioning_Operation_ID; ACTIVE/VERIFIED/SUCCEEDED state; V9/PROJECT V2 manifest; valid verification timestamp; and a consistent append-only provisioning-journal chain ending in the matching `PROVISIONING_SUCCEEDED` record with a prior matching `REGISTRY_ACTIVATED` record. Only then is the exact registry-provided Spreadsheet_ID opened.

Additional compatibility safeguards:
- bearer token hashing delegates to the existing `hashToken_()` implementation rather than duplicating token encoding;
- assignment rows with User_ID use that canonical identity; email matching is fallback only when User_ID is blank;
- Assignment_Status is authoritative when present; legacy Is_Active is fallback only when it is blank;
- Administrator policy may preserve existing global authorization, but registry/lifecycle/manifest/journal gates still apply;
- Last_Operation_ID is separate from Provisioning_Operation_ID and may advance after provisioning; no equality assumption is made;
- pre-reservation journal entries may have blank Project_ID, but any populated identity must match; Operation_Type, Request_Key and Request_Fingerprint must be present/consistent; registry DB/file/provisioning-operation bindings are unique.

**Evidence status:** tests have been authored and test fixtures updated for the hardened journal and registry rules. The earliest mock pass was against an earlier revision; the latest hardened test revision still requires a complete rerun at the exact current HEAD before claiming MDB07-04 verification. Native Node and Apps Script runtime remain untested. No GitHub Actions workflow was triggered. No live workbook/property/Drive access was performed.

**Explicit non-claim:** no existing browser endpoint, legacy Security wrapper, generic Database.gs CRUD helper, report, or domain mutation has been switched to the resolver. The first read-only service conversion remains the next increment after MDB07-04 test evidence.


### MDB07-04 final hardening checkpoint — 2026-12-26

The implementation now preserves existing token and assignment semantics by using `hashToken_()`, preferring populated User_ID and using email only when blank, and prioritizing Assignment_Status over Is_Active. Registry uniqueness covers Project_ID, Project_Database_ID, Spreadsheet_ID and Provisioning_Operation_ID. Exactly one CENTRAL Projects record is required. The provisioning journal checks consistent Operation_Type / Request_Key / Request_Fingerprint, matching identity fields and prior matching registry activation before terminal success.

The checked-in resolver test was expanded for token-hash parity, canonical User_ID precedence, legacy email-only fallback, duplicate provisioning-operation binding and zero PROJECT opens on denied/incomplete cases. The PROJECT context factory now requires a private branded authorization-evidence object and a nonblank Last_Operation_ID while preserving its distinction from the original Provisioning_Operation_ID.

**Verification gate:** earlier compatibility checks were against prior revisions; the full final suite after these hardening edits is not recorded as passed. Keep MDB07-04 In Progress until a complete suite result and exact-head review are established. Native Node and Apps Script runtime remain untested.


## 10. Exact-branch compatibility verification — 2026-12-26

The checked-in regression files were fetched from the active branch and executed as test source in an isolated V8 compatibility harness using mocked Node and Apps Script services. The current results are:

| Suite | Cases | Passed | Failed |
|---|---:|---:|---:|
| `multi_database_manifest.test.js` | 7 | 7 | 0 |
| `project_event_integrity.test.js` | 9 | 9 | 0 |
| `multi_database_context.test.js` | 11 | 11 | 0 |
| `multi_database_authorization.test.js` | 13 | 13 | 0 |
| `multi_database_read_service.test.js` | 6 | 6 | 0 |
| **Total** | **46** | **46** | **0** |

The source and test files were fetched from the active branch revision during this session. This is a compatibility/mock harness result, not a native Node test-runner invocation or Apps Script runtime verification. GitHub Actions were not triggered. No live Script Properties, Sheets, Drive files, permissions or runtime services were accessed.

## 11. MDB07-05 — first read-only endpoint pilot

**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectEmployeeDirectory(projectId)`  
**Regression:** `tests/multi_database_read_service.test.js`  
**Existing UI caller:** employee responsible-person datalist loader in `SOURCE_CODE/index.html`

The existing endpoint is retained and its response contract remains `{ success, employees }`. The endpoint now obtains a CENTRAL context, resolves a CENTRAL authenticated-user context using the active RPC bearer token, requests a `Team_Workload.view` PROJECT context, verifies its role, and reads only the PROJECT-local `Team_Workload` table through `getPmsContextTableRecords_()`. It filters to the requested Project_ID and preserves the previous active-assignment filtering and employee-name display grouping.

Six focused test cases pass. The two-project collision case uses identical local `Assignment_ID` and `Employee_ID` values in separate PROJECT contexts while varying employee name/position; each result contains only its own project's data. Additional cases cover authorization before table read, empty Project_ID rejection, ignored extra caller arguments, preserved result shape and absence of the legacy active-workbook/generic-table reader in the converted endpoint body.

**Transition caveat:** the existing global `apiDispatch` and direct-call authentication wrapper still perform their legacy authentication pre-check before invoking the endpoint. This pilot adds the new explicit CENTRAL authorization/resolution path inside the endpoint but does not yet migrate the global RPC gateway or remove that transitional legacy pre-check. No browser behavior or deployment was tested. The next endpoint conversion must not expand into bulk gateway migration without its own bounded design and regression coverage.


## 12. MDB07-05B — Gantt and baseline read-only endpoint pilot

**Decision:** `DOCUMENTATION/WP-MDB07_GANTT_READ_ONLY_ENDPOINT_PILOT_DECISION.md`  
**Evidence contract:** `DOCUMENTATION/WP-MDB07_PROGRESS_EVIDENCE_CONTEXT_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetGanttAndBaselines(projectId)`; `SOURCE_CODE/Database.gs`  
**Tests:** `tests/multi_database_gantt_read_service.test.js`; `tests/progress_evidence_context.test.js`

The existing Gantt/baseline API now uses a CENTRAL authenticated-user context and the `Gantt_Chart.view` PROJECT resolver. CENTRAL `Projects` remains the source for project-level metadata and progress policy. PROJECT `Module`, `Activity`, `Task`, `Progress_Updates`, `Schedule_Dependencies` and `Project_Baselines` are read through that PROJECT context only.

The hidden milestone evidence lookup was removed from this context-bound path by adding an optional explicit evidence-row argument to the approved-progress helper chain. An explicit array is authoritative, including an empty array; invalid explicit input fails closed. Only legacy callers omitting the argument retain the previous generic-table fallback.

Six Gantt service cases and six progress-evidence context cases pass. Two-project tests deliberately reuse local IDs across project databases and confirm each request receives only its own Module/Task/Baseline data. The Gantt response surface and `Gantt_Chart.view` access contract are preserved.

The existing global RPC dispatcher/direct-call wrapper still performs its legacy auth pre-check. This is not a global gateway migration. Native Node, Apps Script runtime, browser, live Google resources and GitHub Actions remain untested.


## 13. MDB07-05C — WBS and schedule read-only endpoint pilot

**Decision:** `DOCUMENTATION/WP-MDB07_WBS_SCHEDULE_READ_ONLY_ENDPOINT_PILOT_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectWbsAndSchedule(projectId)`  
**Test:** `tests/multi_database_wbs_read_service.test.js`

The existing endpoint now uses CENTRAL authentication and the `WBS_Schedule.view` PROJECT resolver. CENTRAL `Projects` remains central-owned. PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies` and `Progress_Updates` are read through the verified project context.

The Task response now reuses `progressProjection.activityProgressById` instead of invoking the milestone evidence helper a second time. This avoids a duplicate read or legacy fallback after the explicit PROJECT evidence snapshot is already in the progress projection. Existing response keys, hierarchy depth, progress/dependency diagnostics and permission display flags are preserved; the existing UI caller is unchanged.

Six tests pass, including two-project collisions for local Module/Activity/Task/Dependency identifiers, auth/resolver failure before detail reads, blank Project_ID rejection, response-surface compatibility and source inspection for absence of legacy database readers.

The eight-suite compatibility result is now 64/64. Native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge and deployment remain untested/not performed. The global dispatcher/direct-call legacy authentication pre-check remains a transition dependency.


## 14. Next endpoint candidate screening — 2026-12-26

**Decision record:** `DOCUMENTATION/WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`

No fourth endpoint was selected. Static review found:
- `apiGetProjectOverviewData`: ten source tables and composite permissions, too broad for a safe next single-service change.
- `apiGetTeamWorkloadData`: portfolio-wide cross-project personnel roll-up keyed by `Employee_ID || Employee_Name`; blocked by MDB06's NOT PROVEN global Employee_ID uniqueness and no-name-merge decisions.
- `apiGetProjectRegisterData`: multi-project WBS fan-out requires accepted coverage/watermark/completeness semantics; not a single-project read pilot.
- `apiGetScheduleRiskData`: safe Phase 15 source adapters and alias/table ownership need a separate helper-level dependency audit.

Disposition: do not partially convert these endpoints. The next bounded audit should focus on the existing global RPC authentication gateway transition or another truly single-project, single-permission read service. Keep gateway analysis separate from any further endpoint conversion.


## 15. Global RPC authentication gateway transition audit — 2026-12-26

**Audit:** `DOCUMENTATION/WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`  
**Status:** Static audit complete; gateway source implementation NOT STARTED.

The legacy `apiDispatch` and direct-call wrappers still authenticate using `getCurrentUserContext_()`, whose bearer session lookup and User/Role/Assignment reads use `getMasterSpreadsheet_()` / generic readers. `getMasterSpreadsheet_()` currently resolves `SpreadsheetApp.getActiveSpreadsheet()`, not Script Property `PMS_CENTRAL_SPREADSHEET_ID`.

Additional discrepancies: legacy session lookup returns the first matching Token_Hash rather than requiring exactly one; legacy assignment-source failures are caught and still produce an authenticated context; legacy assignment matching accepts email OR populated User_ID; and login calls `ensureHybridAuthTables_()`, which may create or extend authentication tabs at runtime. The new MDB07 resolver has stricter duplicate-session, assignment-source and canonical User_ID behavior.

The audit defines a proposed request-context lifecycle, login/logout handling, allowlist/typed-operation requirements, direct-call policy, endpoint permission preservation, no-active-workbook rule and regression gates. No gateway code or tests were changed in this audit.


## 16. Global RPC gateway transition design plan — 2026-12-26

**Audit:** `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`  
**Design plan:** `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`  
**Disposition:** Design/audit complete; source implementation NOT STARTED.

The target is one private CENTRAL authenticated request context per dashboard dispatch, shared by the dispatcher, wrappers and endpoint-level authorization helpers. It preserves the allowlist, login/logout exceptions and existing endpoint-specific page/module/action checks; fails closed for duplicate/expired sessions and unavailable identity/permission/assignment sources; and removes the active-workbook fallback from the authenticated RPC path.

The design separates non-login request context (MDB07-06A), CENTRAL login/logout lifecycle and removal of ensure-on-login schema repair (MDB07-06B), allowlist endpoint authorization inventory (MDB07-06C), and conversion of the three existing pilots to reuse the request context (MDB07-06D). These remain unimplemented. Do not combine into one large refactor or combine with another endpoint conversion.


## 14. MDB07-05D — Project Register read-only service pilot

**Decision:** `DOCUMENTATION/WP-MDB07_PROJECT_REGISTER_READ_ONLY_ENDPOINT_PILOT_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectRegisterData(filters)`  
**Tests:** `tests/multi_database_project_register_read_service.test.js`; `tests/multi_database_page_access.test.js`

Added `assertPmsPageAccess_()` to `MultiDatabaseAuthorization.gs`. It validates the branded/frozen CENTRAL-derived authenticated-user context and requires the requested page to be explicitly enabled by the CENTRAL-derived role policy.

Project Register now checks `Project_Register` page access before reading CENTRAL Projects, filters non-admin listings to assigned project IDs, rejects duplicate central Project_IDs, and resolves each visible project with `WBS_Schedule.view`. Each PROJECT is read independently from Module, Activity, Task and Progress_Updates. Progress failures retain the Project row but set progress values to null and an explicit `PERMISSION_DENIED` or `UNAVAILABLE` status/reason. The existing response `{ success, projects, includeArchived }` and UI caller remain unchanged.

Six Project Register service cases and four dedicated page-access cases pass. The cross-project Team Workload endpoint was audited and deliberately not converted because it currently merges people by local Employee_ID or Employee_Name; global Employee_ID uniqueness is not proven. See `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`.

The 75 selected compatibility cases include the four service pilots, context/resolver, manifest, Event_Hash, progress-evidence and page-access coverage. Six legacy current-user/apiDispatch cases remain excluded from this isolated harness and must be verified separately. Native Node, Apps Script runtime, browser, live Google resources and GitHub Actions remain untested.


## 15. MDB07 consolidated authorization and service regression rerun — 2026-12-26

After correcting the compatibility harness to emulate the Apps Script shared global namespace across .gs files, the full authorization suite passed 20/20, including all current-user request-context, token/cache cleanup and apiDispatch cases. The full ten-suite selected regression set now passes **81/81**:

- Manifest 7
- Event_Hash 9
- Context 11
- Authorization / current user / API dispatch 20
- Employee directory 6
- Explicit progress evidence 6
- Gantt/baseline 6
- WBS/schedule 6
- Project Register 6
- Page access 4

This remains isolated compatibility execution using mocked Node and Apps Script services, not native Node or Apps Script runtime verification.


## 17. MDB07-06A — CENTRAL authenticated RPC request context source increment

**Decision:** `WP-MDB07_CENTRAL_RPC_REQUEST_CONTEXT_DECISION.md`  
**Source:** `SOURCE_CODE/Security.gs`  
**Test:** `tests/multi_database_authorization.test.js`

The authenticated non-login current-user path now resolves CENTRAL through the trusted Script Property and uses `getPmsCentralAuthenticatedUserContext_()`. A private frozen/non-enumerable CENTRAL request context is created and reused by nested wrapper/current-user calls within the dispatch. A JSON-safe legacy-compatible user view is returned to existing permission/UI consumers; the Spreadsheet handle and bearer token are excluded. Dispatcher entry and `finally` explicitly set/clear the request token, cache and private request context via `globalThis`.

Six dispatcher/request-context tests were appended to the resolver suite (current suite source count 19), covering central principal exposure, duplicate token hash, assignment source failure, context/cache reuse, and cleanup after success and exception. The final complete 19-case rerun at the exact current source/test revision is not yet accepted as PASS; keep MDB07-06A **In Progress — verification pending** until confirmed.

Login/logout remain on the legacy path pending MDB07-06B. Endpoint allowlist inventory remains pending MDB07-06C. The three pilots still independently perform CENTRAL auth pending MDB07-06D. No generic domain storage helper was redirected.


## 16. MDB07 request-scoped CENTRAL context reuse — 2026-12-26

Added `getOrCreatePmsCentralRequestContext_()` to `MultiDatabaseAuthorization.gs`. It first reuses the branded, verified current request context created by `apiDispatch` or the direct-call guard. Only when no request context exists does it resolve trusted CENTRAL, authenticate the principal with the current bearer token, set the private request context and verify it is observable. Failure to establish a valid context fails closed.

The four converted read services now consume this request context rather than independently resolving CENTRAL and authenticating again. This keeps the permission/resolver path tied to the same principal authenticated at the RPC boundary and avoids duplicate CENTRAL workbook opens/authentication reads. The employee, Gantt, WBS schedule and Project Register service suites each remain 6/6. Added a six-case helper suite and an API-dispatch integration regression proving object reuse, one CENTRAL open, and dispatcher cleanup.

The full eleven-suite selected compatibility set passes **88/88**: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch/request reuse 21, employee directory 6, progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6, page access 4 and request-context helper 6. This remains mocked compatibility execution, not native Node or deployed Apps Script runtime evidence.


## 18. MDB07-06A/06B/06D and 06C — current implementation disposition — 2026-12-26

The gateway/auth work has progressed beyond the earlier planning-only and verification-pending notes:

| Increment | Current source disposition | Regression evidence |
|---|---|---|
| MDB07-06A — CENTRAL request principal | Implemented in `Security.gs`; dispatcher token/cache/context setup and cleanup are explicit; current-user view is JSON-safe; context is private and reusable | Authorization suite 21/21 |
| MDB07-06B — CENTRAL login/logout and auth storage | Implemented in `Security.gs`, `MultiDatabaseAuthorization.gs`, and selected User Admin auth paths in `Code.gs`; no login-time schema repair | Lifecycle 10/10; auth storage 8/8; User Admin paths 4/4 |
| MDB07-06D — pilot request-context reuse | Four context-bound services use `getOrCreatePmsCentralRequestContext_()` and reuse the same dispatcher principal | Request reuse 6/6; the four service suites remain 24/24 |
| MDB07-06C — allowlist authorization inventory | Static review of all 81 allowlisted public methods across 12 source modules; no source authorization changes | New allowlist suite 8/8 |

The 06C static inventory classifies all 81 methods: 42 module/action, 16 composite module/action, 5 Administrator, 11 database-transfer Administrator, 4 PROJECT resolver, 2 authenticated bootstrap/session and 1 Google credential login exception. It also documents the non-allowlisted public import-preview alias as an unresolved compatibility exception and the intentional published-deck token endpoint.

The full selected current MDB07 set passes **118/118 across 15 suites**: manifest 7, Event_Hash 9, contexts 11, auth/resolver/dispatch 21, page access 4, request reuse 6, CENTRAL auth lifecycle 10, central auth storage 8, User Admin auth paths 4, employee directory 6, progress evidence 6, Gantt 6, WBS 6, Project Register 6 and allowlist inventory 8. This is isolated shared-global compatibility execution with mocks, not native Node or deployed Apps Script evidence.

Remaining work is not a reason to broaden scope: the public import-preview alias needs a compatibility decision; bootstrap still reads some CENTRAL-owned display tables via legacy generic readers; most domain handlers remain on legacy project storage paths; Team Workload aggregation remains blocked by the unresolved cross-project employee identity contract. Native/runtime/browser/live/Actions gates remain open.


## 19. MDB07-07A — CENTRAL bootstrap display-data read ownership

**Decision:** `WP-MDB07_BOOTSTRAP_CENTRAL_READ_OWNERSHIP_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetBootstrapData()`  
**Regression:** `tests/multi_database_bootstrap_central_read_service.test.js`

The bootstrap method now gets the existing request-scoped CENTRAL context once and uses `getPmsContextTableRecords_()` for all CENTRAL-owned tables it reads: `System_Settings`, `Users`, `Project_Assignments` and `Auth_Credentials`. The existing `Users_Admin.view` condition still governs the Users/Assignments/Credentials reads. The method contains no remaining `getTableRecords_()` or `getCachedTableRecords_()` calls.

The response shape, client-visible setting allowlist, sanitized User object fields, assignment grouping/filtering and password-login availability flags remain unchanged. A CENTRAL table read failure propagates; there is no generic-reader or active-workbook fallback.

Five focused tests pass. Current checks confirm 5/5 bootstrap behavior, 4/4 User Admin path static checks, 21/21 authorization, and 8/8 allowlist audit. Full selected MDB07 regression baseline increases from 118/118 to **123/123 across 16 suites**, all compatibility/mock tests. Native Node, deployed Apps Script, browser, live Google resources and Actions remain untested.


## 20. MDB07-07B — project reference-name read-only service

**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectReferenceNames(projectId)`  
**UI caller:** `SOURCE_CODE/index.html` details-modal reference-name directory  
**Decision:** `WP-MDB07_REFERENCE_NAMES_READ_ONLY_ENDPOINT_PILOT_DECISION.md`  
**Test:** `tests/multi_database_reference_names_read_service.test.js`

The method now uses the dispatcher-created CENTRAL request context. It authorizes `Team_Workload.view` before invoking the `WBS_Schedule.view` PROJECT resolver, then reads Module, Activity, Task and Team_Workload only through the selected PROJECT context. The Project name map is read from CENTRAL Projects. Existing response keys and the details-modal UI caller are unchanged.

Six tests pass, including same-local-ID collisions across two projects, denial before resolver/open, registry failure before detail reads, blank Project_ID rejection and source/UI contract checks. The allowlist inventory test remains 8/8 and reclassifies the method as a PROJECT-resolver route.

The cumulative selected MDB07 suite baseline is now **129/129 across 17 suites** in the shared-global compatibility harness. This is mock evidence only; native Node, Apps Script runtime, browser, live Google resources and Actions remain untested.


## 21. MDB07-07C — Client Project Options CENTRAL read

**Decision:** `WP-MDB07_CLIENT_PROJECT_OPTIONS_CENTRAL_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetClientProjectOptions()`  
**UI caller:** Client workspace selector in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_client_project_options_read_service.test.js`

The endpoint now obtains the existing request-scoped CENTRAL context through `getOrCreatePmsCentralRequestContext_()` and reads the CENTRAL-owned Projects table through `getPmsContextTableRecords_()`. It does not open a PROJECT workbook.

Existing Client-only role restriction, `Projects.view` check, assigned Project_ID filter, per-row assignment recheck, archived-project exclusion, response keys and selected output fields are preserved. No client-supplied argument can select a spreadsheet or widen the assignment set. The no-assignment path avoids the Projects read.

Seven focused Node test cases were added. The committed endpoint source was compiled and exercised in an isolated V8 compatibility harness with mocked request-context and table readers: **8/8 behavior checks passed** at `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`. This does not mean the checked-in Node test file ran under Node. Native checkout/test execution was blocked by DNS resolution for `github.com`; no GitHub Actions run was returned.

No schema, manifest, permissions, API response, UI caller, persisted record or live database changed. The prior selected 129/129 baseline was not rerun cumulatively. Continue with a separate static audit before selecting another service; no bulk conversion or global reader reroute.


## 22. MDB07-07D — Progress and Weekly Reports PROJECT read service

**Decision:** `WP-MDB07_PROGRESS_WEEKLY_REPORTS_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProgressAndWeeklyReports(projectId)`  
**UI caller:** Project Progress / Weekly Reports loader in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_progress_weekly_reports_read_service.test.js`

The endpoint is a bounded single-Project read service. It now obtains the request-scoped CENTRAL context, retains Progress.view and WBS_Schedule.view checks, resolves the registry-selected PROJECT context, and reads CENTRAL Projects plus PROJECT Progress_Updates, optional Weekly_Reports, Module, Activity and Task through typed context readers.

The source audit found and closed a hidden context leak: the WBS progress projection and task progress calculation can use a generic Progress_Updates fallback when the evidence array is omitted. The endpoint now passes the same PROJECT-local Progress_Updates snapshot explicitly to both calculation paths. The endpoint also rejects blank/whitespace Project_ID values before CENTRAL context creation and fails closed on duplicate CENTRAL Project_ID rows.

Nine focused Node test cases were added. The committed endpoint source passed **10/10 deterministic behavior checks** in an isolated V8 compatibility harness at `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`. The checked-in Node test file was not run under Node; checkout was blocked by DNS resolution for `github.com`. No Actions run was returned.

The existing UI caller, response keys, Project Team Member log filtering, optional Weekly_Reports permission and progress calculations remain unchanged. No schema, manifest, permissions, live data, runtime or deployment operation occurred. The prior selected 129/129 MDB07 baseline was not rerun cumulatively.


## 23. MDB07-07E — User Administration CENTRAL read service

**Decision:** `WP-MDB07_USERS_ADMIN_CENTRAL_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetUsersList()`  
**UI callers:** User Administration list refresh and edit-load paths in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_users_admin_central_read_service.test.js`

The endpoint already reused the request-scoped CENTRAL context for Auth_Credentials. Its remaining generic reads have now been moved to the same typed CENTRAL context: Project_Assignments and Users. The three table reads are therefore all explicitly CENTRAL-owned. No PROJECT database is opened.

The existing Users_Admin.view gate remains first and blocks before context creation/table reads. Active assignment grouping, duplicate Project_ID removal, active credential lookup, selected safe user fields, actor value, response structure and UI callers remain unchanged. No schema, role, permission or assignment policy changed.

Seven focused Node test cases were added. The committed endpoint source passed **7/7 deterministic behavior checks** in an isolated V8 compatibility harness at `9fa7a119de42e6500c33d96a21193b6a91d73e75`. The checked-in Node test file was not run under Node; native checkout remains blocked by DNS resolution for `github.com`, and no Actions run was returned. The prior selected 129/129 MDB07 baseline was not rerun cumulatively.


## 24. MDB07-07F — Role Access Administration CENTRAL read service

**Decision:** `WP-MDB07_ROLE_ACCESS_ADMIN_CENTRAL_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetRoleAccessAdminData(projectId)`  
**UI caller:** Role Access administration UI in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_role_access_admin_central_read_service.test.js`

The endpoint now reads CENTRAL `Role_Permissions` and `Users` through the same request-scoped CENTRAL context. Its existing Projects.view gate remains first. Administrator/global-viewer determination, non-Administrator empty arrays, sensitive-field redaction, current-user/role fields, response shape, optional Project_ID permission scope and UI caller are unchanged. No PROJECT workbook is opened.

Six focused Node test cases were added. The committed endpoint source passed **6/6 deterministic behavior checks** in an isolated V8 compatibility harness at `bb698f483a6defddeab5887cefca3ce63dfa5c44`. The checked-in Node test file was not run under Node; native checkout remains blocked by DNS resolution for `github.com`, and no Actions run was returned.

### Deferred candidate audit — Alert Thresholds portfolio read

`WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md` records why `apiGetAlertThresholdsData()` was not converted. It aggregates visible projects rather than a single selected project, reads project-local Team_Workload from the legacy active workbook, and merges people by `Employee_ID || Employee_Name`. Global Employee_ID uniqueness is not proven and names are not safe cross-project identity keys. Financial/procurement reads also pass through a helper that uses a mutation lock. This endpoint is deferred to a separately bounded portfolio service; no source changes were made.


## 25. MDB07-07G — Project Overview composite read service

**Decision:** `WP-MDB07_PROJECT_OVERVIEW_COMPOSITE_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectOverviewData(projectId)`  
**UI caller:** Project Overview dashboard request/render flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_project_overview_composite_read_service.test.js`

The endpoint is now explicitly split across the accepted role manifests: CENTRAL `Projects`; PROJECT `Module`, `Activity`, `Task`, `Progress_Updates`, `Deliverables`, `Risks`, `Issues`, `Milestones`, `Weekly_Reports`, and conditional `Approvals`. Existing Projects.view and composite source-view gates remain before PROJECT resolution. The selected PROJECT context is obtained through the trusted resolver; no generic active-workbook reader remains.

The PROJECT-local Progress_Updates snapshot is passed explicitly into the WBS progress projection, closing the legacy evidence-reader fallback. Approval visibility remains conditional: Administrator or explicit Approvals.view; unauthorized callers do not read Approvals. Existing endpoint signature, UI caller, response contract, progress calculations, WBS/archive rules, weekly narrative selection and summaries are preserved.

The typed context reader returns native Date values; to preserve the legacy generic reader's `yyyy-MM-dd` response serialization, the endpoint normalizes Date-valued source fields before calculations and response construction. Twelve focused Node test cases were added. The committed endpoint source passed **12/12 deterministic behavior checks** in an isolated V8 compatibility harness at `31e0dea30dc541022160859db68f11b2b7990797` (source commit `8fb6c66c62e4e476fcd7fb1a94262bc5590729e6`). The checked-in Node test file was not run under Node; native checkout remains blocked by DNS resolution for `github.com`, and no Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.


## 26. MDB07-07H — Project Module Report read/export service

**Decision:** `WP-MDB07_PROJECT_MODULE_REPORT_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProjectModuleReportData(projectId, moduleKey)`  
**UI caller:** Project Module Report export/print flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_project_module_report_read_service.test.js`

The endpoint now reads CENTRAL `Projects` and the selected report source from the registry-selected PROJECT context. Existing module view/export gates and the Project Progress WBS_Schedule.view gate remain before PROJECT resolution. All supported module mappings and response/UI contracts are preserved.

The Project Progress branch reads PROJECT Progress_Updates, Module, Activity and Task; its complete evidence snapshot is passed explicitly to the progress projection while the existing Project Team Member report-row filter remains. Procurement/Financial reads now derive their normalization contract from the PROJECT V2 manifest rather than the legacy `getPhase10StorageContract_()` helper, which read the active workbook. Existing alias normalization and mutation-lock wrapper are retained. Date-valued fields preserve legacy `yyyy-MM-dd` serialization.

Twelve focused Node test cases were added. The committed endpoint source passed **12/12 deterministic behavior checks** in an isolated V8 compatibility harness at `4208742d9a7ae5510ebcede2ea2414e9c9874d5d` (source commit `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5`). The checked-in Node test file was not run under Node; native checkout remains blocked by DNS resolution for `github.com`, and no Actions run was returned.


## 27. MDB07-07I — Portfolio multi-Project context aggregation

**Decision:** `WP-MDB07_PORTFOLIO_PROJECT_CONTEXT_AGGREGATION_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetPortfolioData(filters)`  
**UI caller:** Portfolio dashboard load/filter flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_portfolio_project_context_aggregation.test.js`

The endpoint now reads CENTRAL `Projects` and resolves each visible Project independently. Per-Project PROJECT reads include Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables. Existing Portfolio.view and composite source-view checks remain before resolution. Existing assignment visibility, archive handling, project/manager/client/status/health/priority/search filters, progress calculations, KPIs, filter options and response contract are preserved.

Each Project's own Progress_Updates snapshot is passed into its WBS projection. Any visible Project resolution or required source-read failure aborts the portfolio response rather than silently undercounting KPIs; per-Project progress calculation unavailability retains the existing UNAVAILABLE marker and makes average portfolio progress unavailable.

The includeArchived flag is now normalized once through `isTruthySheetFlag_()` and that boolean is used for both the privileged gate and archive filter, closing inconsistent string-flag handling. Date-valued fields preserve legacy `yyyy-MM-dd` serialization.

Fourteen focused Node test cases were added. The committed endpoint source passed **14/14 deterministic behavior checks** in an isolated V8 compatibility harness at `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b` (source commit `cd4d2eecafa954d6354412d0b67b83d9873d717f`). The checked-in Node test file was not run under Node; native checkout remains blocked by DNS resolution for `github.com`, and no Actions run was returned.


## 28. MDB07-07J — Typed context reader Date compatibility

**Decision:** `WP-MDB07_TYPED_CONTEXT_READER_DATE_COMPATIBILITY_DECISION.md`  
**Source:** `SOURCE_CODE/MultiDatabaseAuthorization.gs` — `getPmsContextTableRecords_()`  
**Regression:** `tests/multi_database_context_reader_date_serialization.test.js`

The typed context reader now formats Date-valued cells to the same `yyyy-MM-dd` strings as the legacy generic database reader. This closes the serialization/compatibility gap for all endpoints using the typed reader. Non-Date values, row indexes, blank-row omission, role ownership and exact header checks remain unchanged.

Eight focused Node tests were added. The committed reader source passed **8/8 deterministic behavior checks** in an isolated V8 compatibility harness at `89580fee41b4a98983ee3edecc6727eabc313771` (source commit `cc227ca390180067e64ae645d273aceb95169347`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 29. MDB07-07K — Schedule Risk multi-Project context read

**Decision:** `WP-MDB07_SCHEDULE_RISK_PROJECT_CONTEXT_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetScheduleRiskData(activeProjectId, options)`  
**UI caller:** Schedule Risk panel/modal in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_schedule_risk_project_context.test.js`

The endpoint now reads CENTRAL `Projects` and resolves each visible Project independently for PROJECT-owned `Activity`, `Task`, `Milestones`, `Deliverables` and `Permits`. Existing privileged management, Projects.view and composite source-view gates remain before resolution. activeProjectId remains a focus marker; portfolio visibility and risk scan behavior are preserved.

The legacy `safePhase15Rows_()` active-workbook path has been removed from this endpoint. Required resolution/source-read failures propagate rather than silently omitting risks. Existing lookahead, date-event, fallback, actual-date suppression, status exclusions, permit rules, sorting, counts, digest and response contract remain unchanged.

Thirteen focused Node tests were added. The committed endpoint source passed **13/13 deterministic behavior checks** in an isolated V8 compatibility harness at `38dffc1c0caca8730c9175a4316ce5310d245bac` (source commit `2d6e6d52239567afffde0bdaa3fbc7434077fc10`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 30. MDB07-07L — Cross-Module Work multi-Project context read

**Decision:** `WP-MDB07_CROSS_MODULE_WORK_PROJECT_CONTEXT_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetCrossModuleWorkData(activeProjectId, options)`  
**UI caller:** Cross-Module Work panel/modal in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_cross_module_work_project_context.test.js`

The endpoint now reads CENTRAL `Projects` and resolves each visible Project independently for PROJECT-owned `Activity`, `Milestones`, `Deliverables` and `Permits`. Existing privileged management, Projects.view and composite source-view gates remain before resolution. Global-viewer/assigned visibility and activeProjectId behavior are preserved.

Legacy Phase 11/15 active-workbook source helpers have been removed from this endpoint. Required resolution/source-read failures propagate instead of silently substituting empty arrays. Existing module mappings, date field priority, owner/progress selection, done-status/100% behavior, risk-state calculations, lookahead, item shape, counts and response contract remain unchanged.

Thirteen focused Node test cases were added. The committed endpoint source passed **13/13 deterministic behavior checks** in an isolated V8 compatibility harness at `55779c41589e75c4acd51388a86e261364be6ff6` (source commit `575db35f25ba528726ccee1f92a9afcfb317e7fa`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 31. MDB07-07M — Procurement and Financial Project read service

**Decision:** `WP-MDB07_PROCUREMENT_FINANCIAL_PROJECT_READ_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetProcurementFinancialData(projectId)`  
**UI caller:** Procurement and Financials module load flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_procurement_financial_project_read.test.js`

The endpoint now resolves the selected PROJECT database and reads Procurement_Logistics, Financial_Monitoring and Module only through the typed PROJECT context. Existing Procurement_Logistics.view and Financial_Monitoring.view checks remain before resolution; the Phase 10 mutation lock is retained around reads, normalization, summaries and diagnostics.

Phase 10 contracts now derive from the immutable PROJECT V2 role manifest. The shared `getPhase10WriteCompatibility_()` helper accepts an optional supplied contract; legacy callers remain compatible. This endpoint passes the manifest-derived contracts to compatibility checks and diagnostics, preserves physical row indexes for diagnostics, and removes legacy safeGetRecordsBySheetName_/getPhase10StorageContract_/getTableRecords_ dependencies.

Budget/committed/actual/variance/burn calculations, procurement totals/status summaries, alias normalization, Module filtering, schema diagnostics, response keys and permission capabilities remain unchanged. Blank/whitespace Project_ID is rejected before authorization.

Twelve focused Node test cases were added. The committed endpoint source passed **12/12 deterministic behavior checks** in an isolated V8 compatibility harness at `b5de8bf6a767265823ade8740713523b05bdfd63` (source commit `8c03a3d8af60dd0de1581418a28bd6d0503aba70`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 32. MDB07-07N — Phase 10 reconciliation CSV PROJECT export

**Decision:** `WP-MDB07_PHASE10_RECONCILIATION_PROJECT_EXPORT_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiExportPhase10ReconciliationReport(projectId)`  
**UI caller:** Phase 10 reconciliation report export flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_phase10_reconciliation_project_export.test.js`

The export now resolves the selected PROJECT context after the existing Procurement_Logistics.view and Financial_Monitoring.view gates. It reads Procurement_Logistics and Financial_Monitoring through typed PROJECT reads only. The Phase 10 mutation lock remains around reads, diagnostics and CSV construction.

Phase 10 identity/alias contracts derive from the PROJECT V2 role manifest. Physical rows retain _rowIndex for diagnostics. Existing issue classifications, recommended actions, metadata-only CSV privacy, CSV escaping, row count, truncation/example cap and response fields remain unchanged. Blank/whitespace Project_ID is rejected before permissions; required typed read failures propagate.

Ten focused Node test cases were added. The committed endpoint source passed **10/10 deterministic behavior checks** in an isolated V8 compatibility harness at `f27be6cfe3604d2169b2906ea602bcb448a5c526` (source commit `49dd71efb781c6efd019fb1639161b6f7360814b`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 33. MDB07-07O — Scoped CSV export context binding

**Decision:** `WP-MDB07_SCOPED_CSV_EXPORT_CONTEXT_DECISION.md`  
**Source:** `SOURCE_CODE/Code.gs` — `apiExportScopedDatasetCsv(datasetKey, projectId)`  
**UI caller:** Scoped CSV download flow in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_scoped_csv_export_contexts.test.js`

All four dataset paths now use typed contexts:
- workload: selected PROJECT Team_Workload
- procurement: selected PROJECT Procurement_Logistics
- financials: selected PROJECT Financial_Monitoring
- portfolio: CENTRAL Projects plus each visible PROJECT's Module, Activity, Task and Progress_Updates

Existing permission/audit labels, filenames, filters, CSV headers and response behavior remain. Portfolio project-local progress evidence is passed explicitly. Duplicate CENTRAL Project_ID values fail closed; required project reads abort export preparation rather than silently undercounting. CSV serialization still precedes success audit persistence; audit failure remains explicitly uncertain and is never reported as verified success.

Fourteen focused Node test cases were added. The committed endpoint source passed **14/14 deterministic behavior checks** in an isolated V8 compatibility harness at `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe` (source commit `1719fb2e7c758dee820a5ed39229a8c1bcd40e98`). The checked-in Node test file was not run under Node; no Actions run was returned.


## 34. MDB07 Executive Dashboard portfolio read audit — 2026-12-26

**Audit:** `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`  
**Endpoint:** `apiGetExecutiveDashboardData(activeProjectId)`  
**Decision:** DEFER conversion — multi-Project identity and provenance contracts are unresolved.

The endpoint is a visible-portfolio aggregation despite receiving an active Project_ID for report focus. It still reads CENTRAL and PROJECT-owned sources through legacy active-workbook helpers, uses `Employee_ID || Employee_Name` for cross-Project workload deduplication, does not pass explicit per-Project Progress_Updates evidence into progress projection, and obtains Phase 10 schema contracts from the active workbook. Global Employee_ID uniqueness is not proven; Employee_Name is not a safe identity key. A conversion requires accepted identity, source completeness/provenance, central audit scope and per-Project Phase 10 contracts. No source, UI, permission, schema or test changes were made.

**Related candidate:** `apiGetProjectRegisterData(filters)` already uses typed CENTRAL/PROJECT contexts and explicit local progress evidence, fails closed on duplicate central Project_ID values, and returns explicit unavailable states. No duplicate conversion was created.

Static audit only; no tests or live operations.


## 35. MDB07 Bootstrap CENTRAL context read audit

**Audit:** `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`  
**Endpoint:** `apiGetBootstrapData()`  
**UI caller:** `initApp()` in `SOURCE_CODE/index.html`  
**Decision:** already CENTRAL-context-bound; no conversion required.

The current authentication path establishes a branded CENTRAL/principal request context. Users, Auth_Sessions (bearer path), Role_Permissions and Project_Assignments are typed CENTRAL reads. System_Settings is also typed; only the explicitly allowlisted `enable_financial_module` setting is sent to the browser. The optional Users_Admin.view user list is redacted and exposes only a boolean password-login indicator, never credential hashes/salts or sessions. The UI checks bootstrap request sequence, sign-out state and auth-token continuity before accepting the response. No PROJECT DB is opened during bootstrap by design.

Static audit only; no source or test changes.


## 36. MDB07 Project Employee Directory read audit — 2026-12-26

**Audit:** `WP-MDB07_PROJECT_EMPLOYEE_DIRECTORY_READ_AUDIT.md`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetProjectEmployeeDirectory(projectId)`  
**UI caller:** `loadResponsibleEmployeeOptions_(targetInput)` in `SOURCE_CODE/index.html`  
**Decision:** already context-bound; no implementation increment.

The endpoint resolves the selected Project with the CENTRAL/authenticated request context and the `Team_Workload.view` permission gate, asserts PROJECT context, and reads PROJECT `Team_Workload` through `getPmsContextTableRecords_()`. It filters to the requested Project and returns a minimal name/employeeId/position suggestion list. Name grouping is single-Project only. The UI validates response identity/shape and rejects stale responses after Project switching; existing F61 tests cover those contracts but were not executed in this audit.

No source/test changes; no isolated behavior checks or live/runtime verification were performed. Existing same-name-within-one-Project suggestion collapse is documented and unchanged. Continue with one remaining non-context-bound read service at a time.


## 37. Increment register reconciliation and next bounded stream — 2026-12-26

The initial increment table above is superseded where it conflicts with the later implementation records. The earlier single MDB07-06 “provisioning/outbox/journal” row had become ambiguous after the gateway/auth sub-increments were recorded as MDB07-06A through MDB07-06D. This matrix now separates those completed gateway increments from the still-unimplemented provisioning/outbox stream, labelled MDB07-06E. The 07A–07O read-service sequence is likewise distinguished from later candidate audit/conversion work.

**Next bounded implementation stream: MDB07-06E — Project Register provisioning and mutation evidence.** Static entry-point audit confirms the existing `apiCreateProjectLocked_()` still writes Projects, creator Project_Assignments and Audit_Logs through legacy active-workbook helpers; it does not accept a Request_Key, reserve a registry/journal binding, create/initialize/verify a dedicated PROJECT workbook, write Project_Database_Metadata or activate a verified registry binding. The browser Save Project flow also supplies no stable Request_Key and has no operation-status/reconnect contract. The current Project Register read model does not return the actor-scoped pending/partial operation collection required by MDB04. This is a material unimplemented MDB04 design, not a completed feature.

The first source increment must remain pure/deterministic and have no Drive/Sheets side effects: implement and test the approved normalized payload fingerprint/request-key validation contract before any reservation or orchestration. Subsequent bounded increments may add typed CENTRAL reservation/journal writes, PROJECT initializer and independent verifier, event/outbox mutation integration, then existing API/UI wiring and reload-safe status recovery. Each stage requires failure-injection tests and exact source/test evidence. Do not create a generic active-workbook writer or use the full V8 template builder as the PROJECT initializer.

No source or test changes were made by this matrix reconciliation.

 
## MDB07-06E1 — Project Register request fingerprint — 2026-12-26

| Increment | Source / tests | Evidence | Disposition / next gate |
|---|---|---|---|
| MDB07-06E1 | `SOURCE_CODE/ProjectProvisioningRequest.gs`; `tests/project_provisioning_request.test.js` | 22-field ordered V1 request contract; defaults and strict validation; versioned canonical JSON; pinned SHA-256 vector `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`; six focused source checks passed; source syntax and no-forbidden-service scan passed. Eight native Node test cases authored but NOT RUN. | In Progress — source authored, native suite and evidence review pending. No API/UI integration or resource writes. Run the checked-in Node test and review exact diff before MDB07-06E2. |


## E1 review update — 2026-12-26 (supersedes earlier provisional evidence)

- Corrected the pinned versioned canonical SHA-256 vector to `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. The earlier vector was incorrect and is superseded.
- Tightened numeric normalization to reject booleans and objects; blank strings use the approved default. Added regression assertions for those invalid types.
- The Project Register UI still includes a caller-supplied `Project_ID` field in its submit payload. The E1 contract rejects it by design. E5 must remove it from the create request; do not weaken E1.
- Source and test syntax compilation plus static service-boundary review passed. Eight focused Node test cases are authored. **Native `node --test` execution remains NOT RUN** because the execution environment could not resolve github.com for a branch checkout. No native test success is claimed.
- E1 remains In Progress. Do not begin MDB07-06E2 until native execution is available and the corrected vector/tests are reviewed.


## MDB07-06E1 — Native Node regression execution result (2026-12-26)

**Result: PASS — 8 tests passed, 0 failed, 0 skipped.**

- Executed the checked-in command: `node --test tests/project_provisioning_request.test.js`.
- Runtime: Node.js `v22.16.0`.
- Source under test was verified byte-for-byte against the current GitHub branch blob SHA `2c6452ecf9151b6167e0f093fdcc8ba49932f4b0`.
- Test file was verified byte-for-byte against the current GitHub branch blob SHA `1cf5fcea7ac8cf6dada90c402f75d0a49524f3b2`.
- Covered normalization/defaults; property-order-independent canonical JSON/fingerprint; Request_Key exclusion; Unicode NFC; server-generated identifier rejection; unknown/derived field rejection; invalid required/type/numeric/date/enum/WBS-depth inputs; and versioned SHA-256.
- The first execution exposed a cross-realm plain-object guard incompatibility between Node's `vm` test context and the source's realm-local `Object.prototype` comparison. Corrected the source guard to recognize ordinary objects across realms while rejecting non-record object types. The corrected source was committed as `644b16f44dff119515160b528810d5bd5c9a6f70`; the exact committed source and exact checked-in test file were then rerun successfully.
- This is native Node regression evidence, not Apps Script runtime, browser, Google Sheets, Drive, or live integration acceptance.

**E1 disposition:** Native regression gate satisfied. E1 may be marked source/test complete subject to normal code review. Proceed to MDB07-06E2 only as a separate bounded increment: design/implement typed CENTRAL reservation and operation-journal primitives, backed by mocks and failure-path tests. Do not create live resources, alter production schema/data, migrate, deploy, merge or cut over.


## E1 architecture-alignment correction — 2026-12-26

A cross-review against the accepted MDB04 provisioning design found that `Project_Health` is a derived CENTRAL summary field, not an initial Project Register business input. The E1 request contract has therefore been corrected to reject caller-supplied `Project_Health`, alongside the already-rejected derived progress values. The Projects reservation must leave `Project_Health`, `Overall_Planned_Progress` and `Overall_Actual_Progress` blank before the first verified project-source projection; `Summary_Completeness_Status` is `UNAVAILABLE`. The reserved Project_Database_ID may populate `Summary_Source_Database_ID`; summary watermark/as-of/calculation version remain blank.

- E1 now contains **21 ordered business fields**, not 22.
- Corrected V1 fixture SHA-256: `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`. Earlier vectors are superseded.
- Source commit: `b32ffc91306bf2701004d6ada266b657829c4a82`; exact source blob: `fffbffb897fd213a2c10f5582dc995011a0eb612`.
- Test commit: `5aff1aa52cfb78a305f7bf80faa50bfa8d619f9b`; exact test blob: `27fe97d75dbf59331bcffc5c96e6884c524f6824`.
- Native Node `v22.16.0`: 8 passed, 0 failed, 0 skipped, rerun against exact source and test Git blobs above.
- This supersedes the earlier E1 evidence's 22-field description and previous fingerprint vector. E1 remains source/test complete.

**E2 guardrail:** The initial CENTRAL Projects row must not seed false zero progress or a default health rating. It must honor the MDB04 summary-provenance rules above.


## MDB07-06E2 — Typed CENTRAL reservation and journal primitives (2026-12-26)

**Source implemented; focused native Node regression: PASS — 12/12.** Combined E1 + E2 run: 20 passed, 0 failed, 0 skipped on Node.js `v22.16.0`.

- Source: `SOURCE_CODE/ProjectProvisioningCentral.gs`, current Git blob `40af6ec1d92de275ed4c1cd9d03cb1e708df540c`.
- Tests: `tests/project_provisioning_central.test.js`.
- Writes are restricted to four manifest-owned CENTRAL tables: Projects, Project_Assignments, Project_Database_Registry and Database_Operation_Journal.
- All four exact table headers are preflighted before the first write. A short ScriptLock protects the CENTRAL reservation sequence only; each append is flushed and read back across every written field.
- The append-only sequence is REQUEST_VALIDATED → CENTRAL_RESERVATION_STARTED → PROJECT_RECORD_CREATED → CREATOR_ASSIGNMENT_CREATED → REGISTRY_RESERVED.
- Request_Key plus the E1 business fingerprint prevents duplicate reservations; a changed payload under the same key is rejected. Existing requests return their original Operation_ID and derive current lifecycle/operation status from CENTRAL registry evidence.
- Project_ID and Assignment_ID follow the existing PRJ/ASG sequence conventions. Operation_ID and Project_Database_ID are server-generated. IDs are checked against existing CENTRAL operation/registry evidence.
- The registry remains REQUESTED / PENDING / IN_PROGRESS. No Spreadsheet_ID is set and no project becomes ACTIVE/selectable.
- The initial Projects row leaves Overall_Planned_Progress, Overall_Actual_Progress and Project_Health blank; Summary_Completeness_Status is UNAVAILABLE; summary provenance is limited to the reserved Project_Database_ID.
- Failure-injection coverage confirms that write/read-back failures stop subsequent stages, preserve preceding journal evidence and release the lock. No Drive API, PROJECT open, active-spreadsheet fallback, permission grant or live resource operation is present.

**Boundary:** E2 is not yet closed pending final source/test review and reconciliation of any review findings. The function is not wired to `apiCreateProject`; no live CENTRAL workbook was opened or changed. MDB07-06E3 initializer/verifier, E4 orchestration/recovery and E5 public API/UI integration remain separate gates.


## MDB07-06E2 review hardening — 2026-12-26

Follow-up review strengthened existing-operation handling before the E2 gate is closed:

- Existing Request_Key journal rows must agree on Operation_ID, Request_Fingerprint, Operation_Type, Project_ID and Project_Database_ID.
- Step_Sequence must be positive, unique and contiguous from 1; gaps/duplicates fail closed.
- Idempotent lookup reads the current registry lifecycle and last-operation status rather than assuming REQUESTED.
- Request_Key must be a string in the approved bounded character/length format.
- All fields in each newly appended CENTRAL record and journal entry are compared during read-back, not only identity columns.
- Project ID allocation considers both Projects and Project_Database_Registry.
- Operation_ID and Project_Database_ID collisions are checked against existing CENTRAL evidence.
- A retry after a partial reservation returns the existing operation and last completed step; it does not automatically repeat any write.

Updated source commit: `bb408dec1de2be08aa5bc5d3942b8db9d0f6fc95`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Updated test commit: `96615a613182871cb6b66738616f9b37f2d8421d`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Native Node v22.16.0: E2 **14/14 PASS**; combined E1 + E2 **22/22 PASS**, 0 failures, 0 skipped.

E2 remains In Progress pending final review and formal increment closure. No live CENTRAL data, Drive, PROJECT workbook, deployment, merge or cutover was used.


## MDB07-06E2 target-manifest correction — 2026-12-26

Final contract review found that the initial registry builder had been passed the CENTRAL manifest. The registry must reserve the target PROJECT database contract, not describe the CENTRAL workbook. Corrected the builder to use the accepted PROJECT role manifest:

- `Schema_Family = V9`
- `Schema_Contract_Version = PMS_PROJECT_V2`
- `Schema_Manifest_Hash = 984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`

CENTRAL manifest remains the source for preflighting the four CENTRAL write tables. The registry now records the PROJECT target manifest. The Node harness includes a separate PROJECT V2 manifest fixture and asserts the registry's contract version/hash.

Latest source commit: `73ad9b11566aa4da9fdf0c059ce6dc6d6c9c4743`; source blob: `29e3747e01a371d5cafbc567516478f5e984f9d4`.
Latest test commit: `6b48ad80827392f3e89d51ddf7c9f87e99c91d21`; test blob: `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
Re-executed on Node.js v22.16.0: E2 14/14 PASS; combined E1 + E2 22/22 PASS, 0 failed, 0 skipped.

This correction supersedes the earlier E2 note's source/test blob hashes. E2 remains In Progress pending final review. No live CENTRAL workbook or Drive/PROJECT resource was accessed.


## 2027-01-01 monitoring checkpoint — MDB07-06E3

E1 and E2 are completed source/mock increments under the E3 onward implementation gate. E3 source and focused mock tests are present, but E3 is not closed. The exact committed source/test blobs are `c4c3e0fea663a1f83feed8a1e237be400811476a` and `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`; the active PROJECT manifest blob is `38f24ff2603ca7b8c0c6a40ce4677583181784b5`.

**Open E3 blockers:** full-field journal append read-back; full immutable operation/request/project/database/actor identity revalidation across all journal steps and registry last-operation binding; targeted corruption and mutation tests; exact-blob native Node execution; integrated real-manifest/context/authorization/E1/E2 regression. The earlier 13/13 local mock result is not exact-blob or integrated evidence. See `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md` Section 12.

**Next:** harden only these E3 integrity boundaries, then test and exit-audit. E4 and E5 remain gated. No live resource or production operation.


## MDB07-06E3 — journal-integrity hardening checkpoint (2027-01-01)

E3 source now compares every manifest-owned field on journal append read-back. Descriptor revalidation checks the full operation/request/project/database/actor identity tuple across each present journal step, contiguous unique sequences, Drive/E3 Spreadsheet_ID binding, and registry Last_Operation_ID / Provisioning_Operation_ID agreement. Four targeted failure-injection tests cover corrupted read-back, post-factory journal mutation, registry operation-pointer drift and mutation in a newly appended E3 step.

Source blob `0ca3cae258958c8e518351382bfb7246e24ad612` (commit `b21a862eb6b1c2d0f96baba32da18c7a391296b5`); test blob `28064bd620af2cd3ea8463d8e770d1893f0314ad` (commit `fd223af8055318d3c5ee8b7e00d73d433d5cb3d1`). Exact-blob native Node and integrated real-manifest regression are NOT RUN. E3 remains In Progress; E4/E5 remain gated. No live operations.
