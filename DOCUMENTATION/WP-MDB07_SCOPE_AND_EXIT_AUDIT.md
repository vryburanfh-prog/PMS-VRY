# WP-MDB07 — Controlled Implementation & Regression

**Status:** In Progress — Controlled Source/Mock Implementation (opened 2026-12-26)  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Implement only the approved designs from MDB02–MDB06 through small, reviewable increments, with regression coverage and strict branch isolation.

## 2. Included scope

- Implement approved central registry/data context/provisioning/aggregation/migration tooling as authorized
- preserve API behavior where possible
- add deterministic tests
- run focused and relevant regression suites
- document commits, failures, recovery and residual limitations.

## 3. Explicit exclusions

- Unapproved scope changes
- multi-portfolio
- unrelated feature work
- live production mutation
- migration execution
- deployment
- merge
- paid dependencies
- changes to active modernization branch.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Each increment maps to an approved design decision
- security and project isolation tests pass
- idempotency/failure recovery covered
- regressions and compatibility tests pass at exact head
- no unexplained test failures
- documentation and status updated
- owner reviews implementation evidence.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** Implementation may be staged and held. Source/mock success does not authorize runtime migration, deployment or merge. A design deviation requires a new decision and approval.

## 7. Monitoring

- Start date: 2026-12-26
- Current status: In Progress — Controlled Source/Mock Implementation
- Evidence produced: MDB07-01–MDB07-04 foundations, MDB07-06 gateway/auth, MDB07-07A bootstrap, MDB07-07B reference names, MDB07-07C–07O bounded read-service conversions, focused regression specifications and decision records. Later audits: System Readiness and Executive Dashboard deferred; Bootstrap, Project Employee Directory and Project Register confirmed already context-bound.
- Findings / dependency disposition: 2 major portfolio/diagnostic conversion deferrals (System Readiness role-aware contract; Executive Dashboard portfolio identity/provenance contract); Team Workload and Alert Thresholds remain deferred on the shared global employee identity/provenance dependency. Three audited services (Bootstrap, Project Employee Directory, Project Register) are already context-bound and require no duplicate conversion. These are documented scope decisions, not untracked defects.
- Tests: 139 focused isolated V8 behavior checks across MDB07-07C–07O (8, 10, 7, 6, 12, 12, 14, 8, 13, 13, 12, 10, 14 respectively). These are per-increment compatibility checks, not one cumulative native Node run. The checked-in Node suites and native Node runner were not executed; the prior selected 129/129 baseline was not rerun cumulatively.
- Blockers / remaining gates: Native Node and exact-head regression execution remain outstanding; Apps Script runtime/browser/live Google checks remain deferred to the separately authorized validation stage. Bounded writer/reader integration and approved idempotency/failure-recovery coverage remain part of MDB07; do not treat read-service work as the complete package.
- Exit audit: Not started; criterion-level review must follow completion of remaining implementation and exact-head regression/security evidence.
- Owner decision: MDB07 continuation instructed; final package acceptance pending


## 8. MDB07 start authorization and first bounded increment — 2026-12-26

The owner instructed continuation after MDB06 acceptance. WP-MDB07 is therefore opened in controlled implementation mode on the existing branch. The permitted first increment is **MDB07-01 — V9 role-manifest implementation**.

- Add a pure, deterministic CENTRAL V2 / PROJECT V2 manifest builder using the accepted V8 source header definitions and the accepted MDB05 V9 role allocation.
- Reproduce the approved CENTRAL hash `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7` (15 tabs / 222 headers) and PROJECT hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51` (21 tabs / 373 headers).
- Keep the legacy V8 single-workbook schema intact; no live schema initialization or mutation.
- Exclude Client Presentation tables from both target roles; retain the Client role and its existing access policy outside this manifest change.
- Add deterministic Node regression specifications for manifest counts, ordered hashes, retired-tab exclusion, defensive copies and fail-closed schema drift.
- This increment must not perform SpreadsheetApp/DriveApp access, create files/tabs, read live Sheets, or invoke migrations.

The repository inventory found the current `DatabaseSchema.gs` source is V8 (30 tabs / 469 headers), while older `database_schema.test.js` and `api_dispatch_contract.test.js` assertions still refer to V7/462. This pre-existing source/test drift is not silently rewritten in MDB07-01; it is recorded for focused test-contract reconciliation before relying on those legacy suites.

**Current evidence boundary:** source inventory and canonical-manifest reconstruction are static. No test or GitHub Actions workflow has been executed. MDB07-01 test code is added as a regression specification; execution status must remain NOT RUN unless verified at a local/CI head.

**Implementation sequence (controlled, one bounded increment at a time):**
1. MDB07-01 — V9 role manifests and deterministic hashes (first).
2. MDB07-02 — Freeze Event_Hash canonical serialization/algorithm and test vectors.
3. MDB07-03 — CENTRAL configuration and typed context primitives; preserve authorization-before-project-open.
4. MDB07-04 — CENTRAL-only identity/registry verification and fail-closed PROJECT resolver.
5. MDB07-05 — Convert a narrowly selected read-only PROJECT service with two-project isolation coverage.
6. MDB07-06 — Project provisioning/journal/outbox mutation path and bounded recovery, only after the foundational resolver gates pass.
7. MDB07-07 onward — remaining endpoint/service migration and portfolio aggregate implementation in mapped groups; no production/runtime actions.

Each increment requires its own source diff review, deterministic regression evidence and updated implementation matrix. Do not use a generic global current-database variable, client-supplied Spreadsheet_ID, active-workbook fallback, name-based cross-project employee merge, per-project triggers, new KPI/module, or false-green completeness state.


## 9. MDB07-01 / MDB07-02 verification checkpoint — 2026-12-26

### MDB07-01 — V9 role manifests
- `MultiDatabaseManifest.gs` and its checked-in 7-case regression file are in the branch.
- All seven test cases passed when the checked-in test source was executed in an isolated V8 compatibility harness with mocked Node/Apps Script APIs.
- Manifest totals and approved hashes match the accepted contracts. Legacy V8 source schema remains unchanged.
- Native Node runner was not executed; outbound GitHub DNS prevented cloning the exact branch checkout. GitHub Actions were not triggered.

### MDB07-02 — Event_Hash canonicalization
- `ProjectEventIntegrity.gs`, `project_event_integrity.test.js` and the formal decision `WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md` were added.
- `PMS_EVENT_SHA256_V1` freezes the immutable envelope, field order, Unicode/string/number/timestamp/null handling and lowercase SHA-256 output. Mutable lifecycle/delivery fields are excluded from Event_Hash; Mutation_Status remains part of the separate MDB06 outer watermark input.
- All eight checked-in regression cases passed in the isolated compatibility harness. Base and Unicode known vectors are pinned. NFC key collisions reject; `__proto__` is preserved as data, not a prototype mutation.
- Native Node runner and Apps Script runtime were not executed. No outbox writer, central ingestion or watermark reader was integrated; future paths must use the common helper functions.

**Current package status:** In Progress — Controlled Source/Mock Implementation. The first two increments have mock/compatibility evidence; native Node verification remains outstanding. The event-hash contract is frozen at helper level, while actual writer/reader service integration remains open. No live Sheets/Drive, migration, trigger, email, merge, deployment or cutover operations occurred.


## 10. MDB07-03 trusted configuration and typed contexts — 2026-12-26

Added `SOURCE_CODE/MultiDatabaseContext.gs`, `tests/multi_database_context.test.js` and `WP-MDB07_CONTEXT_PRIMITIVES_DECISION.md`.

- CENTRAL ID is read only from Script Property `PMS_CENTRAL_SPREADSHEET_ID`; missing/malformed config blocks before openById; no active-workbook fallback.
- CENTRAL physical structure is checked read-only against exact V9/CENTRAL V2 tab order and ordered headers.
- Frozen/non-enumerable private-branded contexts prevent plain object/JSON round-trip context forgery and keep Spreadsheet handles out of serialized objects.
- PROJECT context construction checks matching ACTIVE/VERIFIED/SUCCEEDED registry binding, metadata, V2 hash, spreadsheet ID and terminal provisioning journal identity, together with server-side authorization evidence.
- Ten checked-in cases passed in isolated compatibility harness.

The PROJECT context factory is not the resolver and does not prove authorization-before-open; it receives an already opened handle from its trusted internal caller. The forthcoming resolver must perform authentication and relevant action/assignment checks before registry lookup, validate the unique ACTIVE binding and terminal journal before opening the exact server-stored Spreadsheet_ID, then verify local metadata/manifest. No PROJECT resolver or legacy CRUD conversion has occurred in MDB07-03.

Native Node and Apps Script runtime remain NOT TESTED. No live Script Property/workbook/Drive object/permission was read or changed.


## 11. MDB07-04 CENTRAL authorization and registry resolver — 2026-12-26

Added `SOURCE_CODE/MultiDatabaseAuthorization.gs` and `tests/multi_database_authorization.test.js`; strengthened `MultiDatabaseContext.gs` to require branded server-created authorization evidence and a complete latest-operation registry binding.

The resolver's required order is: branded CENTRAL/auth context → module/action and canonical assignment check → CENTRAL Projects/registry/journal reads → unique project/registry/database/file/provisioning-operation identities → ACTIVE/VERIFIED/SUCCEEDED and V9/PROJECT V2 binding → valid provisioning journal chain → exact registry-selected PROJECT open → exact physical manifest and single local metadata binding → frozen PROJECT context.

The resolver uses the existing `hashToken_()` implementation for session-token compatibility and applies canonical User_ID assignment precedence, with email fallback only when the assignment's User_ID is blank. Assignment_Status takes precedence over legacy Is_Active. The Administrator exception does not bypass registry or lifecycle checks.

Regression coverage was added for zero PROJECT opens on authentication, module-permission, assignment, missing/duplicate project/registry, global binding collisions, lifecycle/schema/timestamp, and journal-evidence failures. Successful resolution must open only the registry-selected Spreadsheet_ID; a post-open metadata mismatch is rejected after exactly that single bound open.

**Verification limitation:** this latest hardened resolver/test revision has not yet been conclusively rerun as a complete checked-in suite at the current exact HEAD. Earlier mock checks on a prior resolver revision do not certify the final changes. Native Node and Apps Script runtime remain NOT TESTED. Do not close MDB07-04 until its full tests execute and all final changes are reviewed. No existing app endpoint or generic storage helper has been migrated yet.

No live Google resources, Script Properties, permissions, trigger/email/snapshot/ledger actions, migration, deployment or merge were performed.


## 12. MDB07-04 final hardening and verification gate — 2026-12-26

The resolver and test fixtures now include:
- exact compatibility with the legacy `hashToken_()` bearer hash;
- populated User_ID precedence, email fallback only when User_ID is blank;
- Assignment_Status precedence over legacy Is_Active;
- unique Project_ID, Project_Database_ID, Spreadsheet_ID and Provisioning_Operation_ID registry bindings;
- exactly one CENTRAL Projects record;
- consistent Operation_Type / Request_Key / Request_Fingerprint for all provisioning journal steps;
- same database/file identity in the activation and terminal success steps;
- tolerance of append-only activation retries while requiring one final terminal success; and
- private branded authorization evidence in the returned PROJECT context.

The latest regression source adds negative and positive cases for token parity, conflicting User_ID/email, legacy email-only rows, binding collisions and no-open behavior. The full final suite after these edits is **not yet recorded as passed at the current exact HEAD**. MDB07-04 remains open. No existing API or generic CRUD path has been converted.


## 13. MDB07-04 exact-branch regression verification — 2026-12-26

The final hardened resolver test source was executed from the active branch in the isolated compatibility harness. Results: `multi_database_authorization.test.js` 13/13 PASS and `multi_database_context.test.js` 11/11 PASS. The other foundation suites also pass: manifest 7/7 and Event_Hash 9/9. These results supersede the earlier pending-verification statements in Sections 10–12.

This is a compatibility/mock execution of the checked-in test source and mocked Apps Script APIs, not native Node execution or Apps Script runtime evidence. No Actions workflow or live Google operation occurred.

## 14. MDB07-05 first read-only endpoint pilot — 2026-12-26

Converted the existing `apiGetProjectEmployeeDirectory(projectId)` in `SOURCE_CODE/Code.gs` to use the new CENTRAL auth and PROJECT resolver path. The endpoint requires `Team_Workload.view`, validates a PROJECT context and reads only its local `Team_Workload` table. The return shape remains unchanged for the existing datalist consumer in `index.html`.

Six focused tests pass in the compatibility harness. Coverage includes a collision of local Assignment_ID and Employee_ID values across two project contexts, no read on auth/permission failure, rejection of missing Project_ID, ignoring extra client-supplied storage arguments, and no legacy active-workbook/generic table access in the endpoint itself.

The endpoint remains behind the existing legacy RPC authentication pre-check in `apiDispatch` / direct-call wrappers. This is documented as a transitional dependency, not proof that the entire dashboard authentication gateway has moved to the new central context layer. MDB07-05 is a single-service pilot only; no other endpoint or CRUD helper was converted.


## 15. MDB07-05B Gantt and baseline read-only pilot — 2026-12-26

Converted `apiGetGanttAndBaselines(projectId)` to the CENTRAL auth + `Gantt_Chart.view` PROJECT context path. CENTRAL `Projects` is the only central table read by the service. PROJECT `Module`, `Activity`, `Task`, `Progress_Updates`, `Schedule_Dependencies` and `Project_Baselines` are read through the verified PROJECT context. Its response keys, progress/dependency projections, baseline ordering and edit/approve display flags are preserved.

A hidden context leak was found and corrected before conversion: `getEffectiveTaskActualProgress_()` calls `hasApprovedProgressEvidenceForTask_()`, which previously called the generic global `getTableRecords_()`. The evidence-row argument is now injected through the helper chain and the WBS projection. Explicit evidence arrays are authoritative; invalid explicit input fails closed; omitted arguments retain legacy behavior for existing unconverted single-workbook callers.

Verification on the active branch: Gantt service 6/6 and progress-evidence context 6/6 pass. The existing focused Gantt assertion in `project_progress_integrity.test.js` was updated and passes 1/1. The complete seven-suite multi-database set passes 58/58 in the isolated compatibility harness.

This remains mocked compatibility evidence only. Native Node, Apps Script runtime, browser, live Sheets/Drive/Script Properties, Actions and deployment were not used. The global `apiDispatch` and direct-call wrappers retain the legacy auth pre-check. No additional endpoint or generic CRUD helper was converted in this increment.


## 16. MDB07-05C WBS and schedule read-only pilot — 2026-12-26

Converted `apiGetProjectWbsAndSchedule(projectId)` to use CENTRAL authentication and the `WBS_Schedule.view` PROJECT resolver. CENTRAL `Projects` is read centrally; PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies` and `Progress_Updates` are read from the selected PROJECT context only.

The endpoint now reuses `progressProjection.activityProgressById[Activity_ID]` for effective Task actual progress rather than making a second direct call to the evidence helper. This prevents a second read or hidden fallback after the explicit PROJECT progress-evidence array has already been consumed by the WBS projection. The existing response keys, permissions metadata, hierarchy, progress/dependency diagnostics and UI caller remain unchanged.

Six tests pass in `tests/multi_database_wbs_read_service.test.js`. Coverage includes CENTRAL-before-PROJECT detail ordering, table ownership, two-project local-ID collision isolation, denial before detail reads, blank Project_ID rejection and response/source compatibility.

The current eight-suite multi-database test set passes 64/64 in the isolated compatibility harness. Native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge and deployment remain untested/not performed. The global API gateway's legacy authentication pre-check remains a transitional dependency.


## 17. Next endpoint candidate screening — 2026-12-26

Added `WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`. No further endpoint was converted.

Project overview was deferred due its ten-source-table and composite-permission footprint. Team workload was blocked by the unresolved global Employee_ID uniqueness gate and its cross-project `Employee_ID || Employee_Name` aggregation. Project Register was deferred because full authorized-project fan-out and portfolio completeness semantics are required. Schedule Risk was deferred pending a complete Safe Phase 15 adapter/alias helper map.

This is a deliberate scope-control disposition, not an implementation failure. The three existing read-only pilots remain the bounded reference pattern. The next work item should separately inspect the global RPC authentication gateway transition or identify a genuinely narrow single-project read service. Do not combine gateway redesign with another endpoint conversion.


## 18. Global RPC authentication gateway transition audit — 2026-12-26

Static audit completed and documented in `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`. The existing RPC dispatcher and direct-call wrappers still use legacy `getCurrentUserContext_()`, whose session/user/role/assignment storage path resolves via `SpreadsheetApp.getActiveSpreadsheet()`. This is not the accepted Script-Property-selected CENTRAL context.

The audit records additional fail-closed differences: duplicate token hashes are not rejected by the legacy session lookup; assignment-source read failures can still return an authenticated context; email can match despite a different populated User_ID; and login calls `ensureHybridAuthTables_()`, which can mutate auth sheet schema at runtime.

Target design: one server-created CENTRAL request principal per RPC; unique, valid central session; fail-closed central identity/permission/assignment dependencies; preserved allowlist and endpoint-specific page/module/action checks; explicit login/logout lifecycle; no active-workbook fallback; and no PROJECT open until all central checks pass. Implementation and tests remain NOT STARTED. This audit changed documentation only.


## 19. Global RPC gateway transition design — 2026-12-26

The audit and proposed design are documented in `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md` and `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`. The legacy dispatcher/direct-call authentication path still resolves the active workbook; legacy session and assignment behavior also differs from the strict MDB07 central resolver.

The target plan defines four separately bounded steps: (A) one CENTRAL request principal per authenticated dispatch; (B) CENTRAL password/Google login and logout with no schema repair during login; (C) method allowlist authorization inventory; (D) reuse of the dispatcher-created context by the three existing service pilots. Source implementation is NOT STARTED. This plan changes the global security boundary and is kept separate from endpoint conversions.


## 16. MDB07-05D Project Register read-only service pilot — 2026-12-26

Converted `apiGetProjectRegisterData(filters)` to a CENTRAL-derived page gate plus per-project PROJECT resolution. New `assertPmsPageAccess_()` validates the private branded/frozen authenticated-user context and requires the requested page key to be true in the CENTRAL-derived `pageAccess` map. The endpoint checks `Project_Register` before listing central Projects.

Non-admin project listings are restricted to `assignedProjectIds`. Duplicate central Project_ID values fail closed. Each visible project is separately resolved with `WBS_Schedule.view`; its Module, Activity, Task and Progress_Updates are read only through that PROJECT context. The original response shape and archive filter are preserved.

Per-project authorization or source failure preserves the central project row but marks progress as null with `PERMISSION_DENIED` or `UNAVAILABLE` and a reason. No false zero or silent project omission is introduced. Archived CENTRAL project metadata may still be listed when requested; because the current resolver requires an ACTIVE registry, such archived project progress is explicitly UNAVAILABLE rather than bypassing lifecycle controls.

Six Project Register service tests and four dedicated page-access tests pass. The existing UI caller is unchanged.

## 17. MDB07 Team Workload read-service audit — 2026-12-26

`apiGetTeamWorkloadData(projectId)` was audited but not converted. Its existing cross-project resource rollup groups records by `(Employee_ID || Employee_Name).toLowerCase()`, merging utilization and assignments across projects. The accepted architecture has not proven global Employee_ID uniqueness, and Employee_Name is not a valid cross-project identity. Converting the table reads while retaining this aggregation could combine unrelated project-local employees; changing the aggregation to a Project_ID-qualified key would change existing UI semantics.

Decision: block conversion pending a separately accepted global Person_ID/Employee identity contract or an explicitly revised project-local rollup contract. Do not introduce a people registry or schema change as incidental scope. See `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`.

## 18. Selected compatibility evidence — 2026-12-26

After correcting the isolated compatibility harness to emulate Apps Script's shared global namespace across .gs files, the full ten-suite regression set passed **81/81**: manifest 7, Event_Hash 9, context 11, authorization/current user/apiDispatch 20, employee directory 6, explicit progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6 and dedicated page access 4.

The six previously excluded current-user/`apiDispatch` tests now pass as part of the 20/20 authorization suite. This remains mocked compatibility execution, not native Node or Apps Script runtime verification. Browser, live Google resources and GitHub Actions were not used.


## 19. Full authorization / API dispatcher compatibility rerun — 2026-12-26

The earlier six-test exclusion was a harness issue: each source file had been evaluated in an isolated function scope, while Apps Script .gs files share one global namespace. The harness now resolves the one cross-file Security.gs reference through the shared sandbox. With that correction, all 20 tests in `multi_database_authorization.test.js` pass, including the current-user view, token/session failure, per-request caching and apiDispatch cleanup cases.

The complete selected regression set is 81/81 across ten suites. No production source workaround was introduced for the harness limitation; only the test execution adapter emulates the Apps Script shared global namespace. Native Node and Apps Script runtime remain untested.


## 20. MDB07-06A CENTRAL RPC request context source increment — 2026-12-26

Updated `SOURCE_CODE/Security.gs` so authenticated non-login current-user resolution uses the trusted CENTRAL resolver and central authenticated-user context. A private branded/frozen request context is reused by nested current-user/wrapper checks, while the public `getCurrentUserContext_()` return remains a JSON-safe legacy-compatible user view. The dispatcher now explicitly manages token/cache/context through `globalThis` at entry and `finally`.

Six new dispatcher-context regression tests were appended to `multi_database_authorization.test.js` (suite currently 19 cases). They cover context non-serialization, duplicate sessions, assignment-source failure, request reuse and cleanup after both success and endpoint exception. The updated exact-head suite has not yet been recorded as a final PASS in this audit. MDB07-06A remains In Progress — test verification pending.

No login/logout handler, allowlist, endpoint authorization rule, generic table reader or domain storage helper was changed. MDB07-06B/C/D remain not started. No live Google resource or runtime operation occurred.
 

## 20. Request-scoped CENTRAL context reuse — 2026-12-26

Added `getOrCreatePmsCentralRequestContext_()`. It reuses the private branded/frozen request context established by `apiDispatch` or the direct-call authentication guard; only calls without an existing context bootstrap CENTRAL resolution, authenticate the current principal, set the context and verify it is observable. The helper fails closed if context establishment fails.

The four converted services—employee directory, Gantt/baselines, WBS/schedule and Project Register—now use this shared request context. This removes repeated CENTRAL open/authentication work within a single RPC and ensures service-level project authorization uses the same authenticated principal as the RPC boundary.

Added six direct helper tests and an additional authorization/API-dispatch integration test. The four service suites remain 24/24. The full eleven-suite compatibility run is now **88/88**: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch/request reuse 21, employee directory 6, progress evidence 6, Gantt 6, WBS 6, Project Register 6, page access 4 and request-context helper 6.

This is still isolated V8 compatibility execution using mocked Node and Apps Script services. Native Node, deployed Apps Script, browser and live Google runtime remain unverified.


## 21. MDB07-06C allowlist authorization inventory — 2026-12-26

Created `WP-MDB07_ALLOWLIST_AUTHORIZATION_INVENTORY.md` and `tests/multi_database_allowlist_authorization.test.js`. Static call-chain review resolved all 81 current allowlisted method names across 12 source modules and grouped their authorization gates. Eight regression cases pass.

The public non-allowlisted surface was also reviewed. `apiPreviewDatabaseImportFromGoogleSheet` is a public legacy alias with no UI reference; it delegates to the allowlisted Administrator-gated restore preview. It is not added to the allowlist or removed by this audit. The tokenized deck endpoint remains an intentional separate public route; dispatcher/password-login/logout are explicit entrypoint/lifecycle exceptions. Locked underscore-suffixed helper functions remain private.

06A, 06B and 06D source/mock work is now present and tested:
- 06A request context: authorization suite 21/21;
- 06B CENTRAL auth lifecycle/storage/User Admin: 22/22 across three suites;
- 06D context reuse: 6/6, with all four project read services retaining their 24/24 tests.

The selected 15-suite MDB07 set is **118/118** in the isolated shared-global V8 compatibility harness. This supersedes older 64/64 and 88/88 interim totals. No native Node, deployed Apps Script, browser, live Google resources or Actions were used. No source endpoint or allowlist content changed in the 06C audit itself.


## 22. MDB07-07A CENTRAL bootstrap display-data reads — 2026-12-26

Converted only the CENTRAL-owned reads inside `apiGetBootstrapData()`. The endpoint now obtains the request-scoped CENTRAL context once and uses the explicit context reader for System_Settings, Users, Project_Assignments and Auth_Credentials. The Users_Admin.view condition remains the gate for the latter three. The endpoint no longer calls the legacy generic/cache table readers.

The existing bootstrap response contract, public setting allowlist, user field sanitization, assignment filtering/grouping and password login availability calculation are preserved. Failure to read a CENTRAL table propagates; no active-workbook fallback exists.

Added `tests/multi_database_bootstrap_central_read_service.test.js`: 5/5 pass. Strengthened `multi_database_central_auth_user_admin_paths.test.js` to assert all four explicit CENTRAL table reads: 4/4 pass. The main authorization suite remains 21/21 and allowlist inventory remains 8/8. All changed source/test files pass syntax checking.

No other endpoint, generic table reader, schema, browser caller, API response shape, login/logout rule or allowlist entry was changed. No live Google, runtime, Actions or deployment operation occurred.


## 23. MDB07-07B Project Reference Names read-only pilot — 2026-12-26

Converted `apiGetProjectReferenceNames(projectId)` to use the CENTRAL request context and server-selected PROJECT context. The service preserves its composite authorization requirements with two explicit gates: `Team_Workload.view` is checked before the resolver; `WBS_Schedule.view` and assignment are checked by the resolver before registry/journal validation and PROJECT open.

Its table ownership is now explicit: CENTRAL `Projects`; PROJECT `Module`, `Activity`, `Task`, `Team_Workload`. The existing details-modal caller and response shape remain unchanged. Employee rows are filtered to the requested project's Assigned_Project_ID and are not merged across projects.

Six tests pass in `tests/multi_database_reference_names_read_service.test.js`, including same local IDs across two projects, permission denial before resolver, registry failure before detail reads and absence of legacy generic readers. The allowlist inventory remains 8/8 with `apiGetProjectReferenceNames` reclassified under PROJECT resolver.

The cumulative selected MDB07 compatibility baseline is **129/129 across 17 suites**. No native Node, Apps Script runtime, browser, live Google resources, Actions, migration, merge or deployment was used.


## 12. MDB07-07C — Client Project Options CENTRAL read — 2026-12-26

**Disposition:** Implemented and source/compatibility checked; WP-MDB07 remains open.

- Endpoint: `apiGetClientProjectOptions()` in `SOURCE_CODE/Code.gs`.
- The endpoint now establishes/reuses the request-scoped CENTRAL context and reads only CENTRAL `Projects` through the typed context reader.
- Existing Client-only role, Projects.view permission, assigned Project_ID filtering, per-row assignment recheck, archived-row exclusion, response structure and fields remain unchanged.
- The Client workspace UI caller remains unchanged.
- No PROJECT database is opened. No generic table reader, active-workbook fallback, schema/manifest, permission, persisted data or live resource was changed.
- Seven checked-in Node regression cases were added. Eight deterministic behavior checks against the committed endpoint source passed in an isolated V8 compatibility harness at commit `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`.
- Native Node did not run: repository checkout was blocked by DNS resolution for `github.com`. No Actions run was returned. Apps Script/browser/live Google verification remains unperformed.
- The prior 129/129 selected MDB07 baseline was not rerun cumulatively at this head.

**Next:** statically audit one bounded read-only service and all hidden helper/UI/permission/storage dependencies before selecting another conversion. Do not bulk-convert or change generic readers globally.


## 13. MDB07-07D — Progress and Weekly Reports PROJECT read service — 2026-12-26

- `apiGetProgressAndWeeklyReports(projectId)` is now bound to the request-scoped CENTRAL context and registry-selected PROJECT context.
- CENTRAL owns `Projects`; PROJECT owns `Progress_Updates`, optional `Weekly_Reports`, `Module`, `Activity` and `Task`. All reads use typed context readers.
- Existing `Progress.view` and `WBS_Schedule.view` gates are preserved before PROJECT resolution; Weekly_Reports remains conditional on its existing view permission.
- The local Progress_Updates snapshot is explicitly passed into WBS projection and task progress calculation, closing the hidden legacy active-workbook evidence fallback.
- Blank/whitespace Project_ID is rejected before CENTRAL context creation; duplicate CENTRAL Project_ID matches fail closed.
- Existing response contract, UI caller, Project Team Member log filtering and calculation semantics remain unchanged.
- Nine Node test cases added; 10/10 deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`. Checked-in Node tests were not run by Node.
- Native Node, Apps Script runtime, browser, live Google resources and Actions remain unverified; no migration, merge, deployment or cutover occurred.
- The prior 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** statically audit one bounded read-only service and its full UI/helper/permission/storage dependency set before any next conversion.


## 14. MDB07-07E — User Administration CENTRAL read service — 2026-12-26

- `apiGetUsersList()` now reads `Auth_Credentials`, `Project_Assignments` and `Users` only through the same request-scoped CENTRAL context.
- Existing `Users_Admin.view` gate remains first and denies before context creation or table reads.
- Active credential detection, active assignment grouping/deduplication, selected safe user-field projection, actor field, response contract and both existing UI callers remain unchanged.
- No PROJECT database is opened. No generic table reader, schema, manifest, permission, role, assignment policy, persisted data or live resource changed.
- Seven Node test cases were added; 7/7 deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `9fa7a119de42e6500c33d96a21193b6a91d73e75`.
- The checked-in Node test file was not run by Node; checkout failed on DNS resolution for `github.com`. No Actions run was returned.
- The prior 129/129 selected MDB07 baseline was not rerun cumulatively; native/runtime/browser/live Google gates remain unverified.

**Next:** statically audit one bounded read-only service and its full UI/helper/permission/storage dependency set before another conversion. Do not batch-convert.


## 15. MDB07-07F — Role Access Administration CENTRAL read — 2026-12-26

- `apiGetRoleAccessAdminData(projectId)` now reads `Role_Permissions` and `Users` through the same request-scoped CENTRAL context.
- Existing Projects.view permission gate remains first. Administrator/global-viewer response behavior, non-Administrator empty privileged arrays, sensitive-field redaction, current-user/role metadata, response contract and UI caller remain unchanged.
- No PROJECT workbook is opened. No schema, manifest, permission, role, persisted data or live resource changed.
- Six Node test cases were added; 6/6 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `bb698f483a6defddeab5887cefca3ce63dfa5c44`. Checked-in Node tests were not run by Node.
- Native Node, Apps Script runtime, browser, live Google resources and Actions remain unverified; the prior 129/129 selected MDB07 baseline was not rerun cumulatively.

### Deferred Alert Thresholds candidate

The static audit `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md` blocks mechanical conversion of `apiGetAlertThresholdsData()`: it is a multi-project portfolio aggregation, reads project-local Team_Workload through legacy active-workbook helpers, merges by Employee_ID or Employee_Name, and financial/procurement reads use a mutation-lock wrapper. Global person identity remains unproven. Defer this endpoint until a dedicated portfolio aggregation increment with explicit identity and coverage contracts; no source change was made.


## 16. MDB07-07G — Project Overview composite read — 2026-12-26

- `apiGetProjectOverviewData(projectId)` now reads CENTRAL `Projects` through the typed CENTRAL context and reads the WBS, progress evidence, deliverables, risks, issues, milestones, weekly reports and conditionally authorized approvals through the registry-selected PROJECT context.
- Existing Projects.view and composite source-view gates remain before PROJECT resolution. Blank Project_ID is rejected before context creation; missing/duplicate CENTRAL project identity fails closed.
- PROJECT `Progress_Updates` is passed explicitly into the WBS progress projection; no hidden active-workbook progress-evidence fallback remains in this endpoint.
- Administrator/explicit Approvals.view behavior remains conditional; callers without approval visibility do not read Approvals.
- Existing UI caller, response contract, progress semantics, WBS validation/archive filtering, weekly narrative selection and summaries remain unchanged.
- Eleven test cases were added; 12/12 deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `31e0dea30dc541022160859db68f11b2b7990797` (source commit `8fb6c66c62e4e476fcd7fb1a94262bc5590729e6`). The endpoint preserves legacy `yyyy-MM-dd` serialization for Date-valued fields. Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** continue with a static audit of one bounded read-only service and its full UI/helper/permission/storage dependencies. Do not batch-convert.


## 17. MDB07-07H — Project Module Report read/export — 2026-12-26

- `apiGetProjectModuleReportData(projectId, moduleKey)` now reads CENTRAL `Projects` and the selected module/report table from the registry-selected PROJECT context.
- Existing module view/export gates and Project Progress WBS_Schedule.view gate remain before PROJECT resolution. Supported module map, response contract and UI export/print caller remain unchanged.
- Project Progress uses PROJECT Progress_Updates, Module, Activity and Task; the full progress evidence snapshot is passed explicitly to the WBS projection while the Project Team Member report-row filter is preserved.
- Procurement/Financial normalization now uses the immutable PROJECT V2 manifest contract instead of the legacy active-workbook `getPhase10StorageContract_()` helper. Existing alias normalization and mutation lock remain.
- Date-valued source fields retain legacy `yyyy-MM-dd` serialization.
- Twelve test cases were added; 12/12 deterministic behavior checks passed against the committed endpoint source in an isolated V8 compatibility harness at `4208742d9a7ae5510ebcede2ea2414e9c9874d5d` (source commit `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** statically audit one bounded read-only service and its full UI/helper/permission/storage dependencies before another conversion. Do not batch-convert.


## 18. MDB07-07I — Portfolio multi-Project context aggregation — 2026-12-26

- Converted `apiGetPortfolioData(filters)` to CENTRAL `Projects` plus per-visible-Project PROJECT contexts for Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables.
- Preserved Portfolio.view and composite source-view gates before resolution; existing assigned/global visibility, archive behavior, project/manager/client/status/health/priority/search filters, progress calculations, KPIs, filter options and response contract remain.
- Each Project's own progress evidence is passed to its WBS projection. Visible Project resolution/source-read failures abort the response to prevent partial/understated portfolio KPIs; calculation-level progress unavailability remains explicitly marked and suppresses the average.
- Normalized includeArchived once and reused the boolean for both privilege gate and filtering; preserved legacy date serialization.
- Added fourteen Node test cases; 14/14 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b` (source commit `cd4d2eecafa954d6354412d0b67b83d9873d717f`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** audit one remaining multi-Project aggregation and its identity/coverage contract; do not mechanically convert Team Workload or Executive Dashboard person roll-ups by employee name.


## 19. MDB07-07J — Typed context reader Date compatibility — 2026-12-26

- Updated `getPmsContextTableRecords_()` to format Date-valued cells using the same project-time-zone `yyyy-MM-dd` serialization as the legacy generic reader.
- Preserved non-Date values, blank-row omission, physical row indexes, role-manifest ownership and exact physical header validation.
- Added eight regression tests; 8/8 deterministic behavior checks passed against the committed reader source in an isolated V8 compatibility harness at `89580fee41b4a98983ee3edecc6727eabc313771` (source commit `cc227ca390180067e64ae645d273aceb95169347`).
- Native Node runner, Apps Script runtime, browser and live Google resources remain unverified; the prior 129/129 selected MDB07 baseline was not rerun cumulatively.

### Deferred cross-Project dashboard audit

The read-only audit `WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md` defers `apiGetTeamWorkloadData()` and `apiGetExecutiveDashboardData()`. Both need cross-Project fan-out and a safe global employee identity contract; they currently merge people by Employee_ID or Employee_Name. Do not merge by name or assume Employee_ID global uniqueness.


## 20. MDB07-07K — Schedule Risk multi-Project context read — 2026-12-26

- Converted `apiGetScheduleRiskData(activeProjectId, options)` to typed CENTRAL Projects plus per-visible-Project PROJECT reads of Activity, Task, Milestones, Deliverables and Permits.
- Existing privileged management, Projects.view and composite source-view gates remain before PROJECT resolution. activeProjectId remains a focus marker; all visible assigned/global-viewer Projects remain in the scan.
- Duplicate CENTRAL IDs fail closed. Required project resolution/source-read failures propagate instead of silently returning an incomplete scan.
- Preserved lookahead bounds, date-event/fallback/actual-date rules, status exclusions, permit behavior, invalid-date rejection, ordering, counts, digest and response contract.
- Added thirteen test cases; 13/13 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `38dffc1c0caca8730c9175a4316ce5310d245bac` (source commit `2d6e6d52239567afffde0bdaa3fbc7434077fc10`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** audit Cross-Module Work as a separate read service; do not bulk-convert other Phase 15/20 endpoints.


## 21. MDB07-07L — Cross-Module Work multi-Project context read — 2026-12-26

- Converted `apiGetCrossModuleWorkData(activeProjectId, options)` to typed CENTRAL Projects plus per-visible-Project PROJECT reads of Activity, Milestones, Deliverables and Permits.
- Existing privileged management, Projects.view and composite source-view gates remain before PROJECT resolution. Global-viewer/assigned visibility and activeProjectId behavior remain.
- Duplicate CENTRAL IDs fail closed. Required resolution/source-read failures propagate instead of silently substituting empty source arrays.
- Preserved module mappings, date field priority, owner/progress selection, done-status/100% behavior, risk-state calculation, lookahead, item shape, counts and response contract.
- Added thirteen test cases; 13/13 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `55779c41589e75c4acd51388a86e261364be6ff6` (source commit `575db35f25ba528726ccee1f92a9afcfb317e7fa`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.

**Next:** statically audit one remaining read-only endpoint and its full UI/helper/permission/storage dependencies before selecting another conversion.


## 22. MDB07-07M — Procurement and Financial Project read — 2026-12-26

- Converted `apiGetProcurementFinancialData(projectId)` to a registry-selected PROJECT context for `Procurement_Logistics`, `Financial_Monitoring` and `Module`.
- Existing Procurement_Logistics.view and Financial_Monitoring.view gates remain before resolution; blank/whitespace Project_ID is rejected before authorization. The Phase 10 mutation lock remains around reads and calculations.
- Phase 10 storage/compatibility contracts are now derived from the PROJECT V2 role manifest. `getPhase10WriteCompatibility_()` accepts an optional supplied contract while existing callers remain compatible. Schema diagnostics retain physical row indexes.
- Preserved aliases, committed/budget/actual/variance/burn calculations, procurement status/value summaries, module filtering, response keys and permission capabilities.
- Added twelve test cases; 12/12 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `b5de8bf6a767265823ade8740713523b05bdfd63` (source commit `8c03a3d8af60dd0de1581418a28bd6d0503aba70`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 MDB07 baseline was not rerun cumulatively.

**Next:** audit the Phase 10 reconciliation CSV export independently; do not batch-convert it with this read service.


## 23. MDB07-07N — Phase 10 reconciliation CSV PROJECT export — 2026-12-26

- Converted `apiExportPhase10ReconciliationReport(projectId)` to a registry-selected PROJECT context for Procurement_Logistics and Financial_Monitoring after both existing view permission checks.
- Phase 10 contracts derive from the PROJECT V2 role manifest; existing mutation lock remains. Physical row indexes remain available to schema diagnostics.
- Preserved reconciliation issue classifications, recommended actions, metadata-only/redacted CSV, CSV escaping, row count, truncation/example cap and response fields. Blank/whitespace Project_ID fails before authorization; required source-read failures propagate.
- Added ten test cases; 10/10 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `f27be6cfe3604d2169b2906ea602bcb448a5c526` (source commit `49dd71efb781c6efd019fb1639161b6f7360814b`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 MDB07 baseline was not rerun cumulatively.

**Next:** audit one remaining bounded read-only service and its complete helper/UI/permission/storage dependencies before another conversion.


## 24. MDB07-07O — Scoped CSV export context binding — 2026-12-26

- Converted all four `apiExportScopedDatasetCsv()` dataset paths: Team_Workload, Procurement_Logistics, Financial_Monitoring and Portfolio.
- Single-Project exports now resolve their matching PROJECT context. Portfolio reads CENTRAL Projects and resolves each visible Project for Module, Activity, Task and Progress_Updates.
- Existing module/Projects/WBS permissions, assigned/global visibility, filenames, row filters, CSV headers, audit labels and response contracts remain.
- Portfolio passes each Project's local progress evidence explicitly; duplicate CENTRAL IDs fail closed; required source failures abort CSV preparation. CSV serialization still precedes success audit; audit failure remains uncertain/not verified.
- Added fourteen test cases; 14/14 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe` (source commit `1719fb2e7c758dee820a5ed39229a8c1bcd40e98`). Checked-in Node tests were not run by Node.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred. The earlier 129/129 MDB07 baseline was not rerun cumulatively.

**Next:** audit the system readiness/status endpoint independently; do not combine operational diagnostics with business data export conversion.


## 25. System Readiness role-aware audit — 2026-12-26

`apiGetSystemReadinessStatus(activeProjectId)` was audited and deferred. It validates one active workbook using the legacy V8 single-workbook schema and returns a flat tab inventory; it does not resolve/inspect the selected PROJECT database. A CENTRAL-only replacement would still not establish whole-system readiness. The existing UI response contract needs a separate CENTRAL/PROJECT role-aware design, and Apps Script trigger/digest status must remain distinct from database readiness.

See `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md`. No source, UI, schema, trigger, digest, live resource or persisted data changed.


## Executive Dashboard portfolio read audit — 2026-12-26

The audit is recorded in `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`. Conversion is deferred because the dashboard still uses active-workbook reads across CENTRAL/PROJECT-owned data, merges employees by `Employee_ID || Employee_Name`, omits explicit per-Project progress evidence, and uses active-workbook Phase 10 schema inspection. No source or tests changed. Project Register is already typed/context-bound. The audit adds no MDB07 source-completion credit; MDB07 remains In Progress and requires further bounded endpoint work plus native/runtime gates.


## Bootstrap CENTRAL context read audit — 2026-12-26

`apiGetBootstrapData()` was statically audited and is already CENTRAL-context-bound. Authentication, roles, assignments and optional user-list sources use typed CENTRAL reads; settings are allowlisted and the user list is redacted. No source/test changes were required. See `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`. This audit does not close MDB07 or satisfy runtime/production verification gates.


## Branch-wide scope and monitoring reconciliation — 2026-12-26

The current WP-MDB07 work remains within the approved Controlled Implementation & Regression package. The read-service sequence is one bounded part of that package, not its entirety. Remaining package work must address the approved writer/reader integration and idempotency/failure-recovery controls, followed by exact-head regression/security evidence and the formal exit audit. No new feature scope is approved by this tracking note.

The current endpoint audit dispositions are: System Readiness conversion deferred pending a role-aware diagnostic/UI contract; Executive Dashboard conversion deferred pending employee identity, portfolio completeness/provenance, central audit and per-Project source contracts; Team Workload and Alert Thresholds remain deferred on the global employee identity/provenance dependency; Bootstrap, Project Employee Directory and Project Register are already context-bound. These are not reasons to broaden MDB07. Resolve only by an approved in-scope design decision or carry as explicit residual/dependency at exit.


## 9. Project Register provisioning entry-point audit — 2026-12-26

The accepted MDB04 provisioning design remains unimplemented in source and is an explicit MDB07 deliverable, not optional scope. The new static audit `WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md` traces `apiCreateProject`, the Project Register form submit, `apiGetProjectRegisterData` and `apiUpdateProject` against the approved state machine. It records the current legacy active-workbook create path, caller-supplied Project_ID, missing stable Request_Key/fingerprint, missing CENTRAL reservation/journal and PROJECT initializer/verifier, and missing actor-scoped pending-operation read model.

The next bounded implementation is MDB07-06E1, pure deterministic request normalization/fingerprinting with focused tests and no spreadsheet/Drive side effects. Follow-on increments are typed CENTRAL reservation/journal, exact PROJECT initialization and independent verification, Drive orchestration/recovery, and existing API/UI/status integration. Existing-project metadata update remains a separate CENTRAL-only conversion. No live resource operations are authorized.

 
## 10. MDB07-06E1 — Request normalization/fingerprint checkpoint (2026-12-26)

**Status:** Source and test specification authored; focused source checks passed; native Node suite NOT RUN; evidence review pending.

- Source: `SOURCE_CODE/ProjectProvisioningRequest.gs`.
- Test: `tests/project_provisioning_request.test.js`.
- Source commit: `97f53e105bed15d97677f6fd5a5cc68cae7f5ea4`; test commit: `ef029b8585c78313039814954d05e3adf028a987`.
- The frozen V1 contract normalizes 21 ordered business fields and approved defaults, validates required fields/types/numbers/dates/enums, emits versioned canonical JSON and computes lowercase SHA-256.
- Request_Key is transport/idempotency metadata and excluded from the business fingerprint. Client-supplied Project_ID / Project_Database_ID / Spreadsheet_ID and unknown fields are rejected. Actor-derived values, generated IDs, timestamps and derived progress do not enter the fingerprint.
- Six isolated source-level checks passed; source syntax compilation and forbidden-service static scan passed. Eight native Node test cases are authored but NOT RUN.
- No API/UI integration, central reservation/journal, outbox, Drive/Sheets operation, live schema/data change, migration, deployment, merge or cutover.

**Gate:** E1 remains In Progress until the checked-in Node suite is executed and the source/test evidence is reviewed. Only then may the next separately bounded increment be considered. Do not start MDB07-06E2 or Drive creation before that review.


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


## MDB07-06E2 closure — 2026-12-26

**MDB07-06E2 is complete as a source/mock implementation increment.** Final source review and native Node regression evidence are accepted for the bounded CENTRAL reservation/journal primitives.

- E2 source: `SOURCE_CODE/ProjectProvisioningCentral.gs`; current source blob `29e3747e01a371d5cafbc567516478f5e984f9d4`.
- E2 tests: `tests/project_provisioning_central.test.js`; current test blob `cdfb4c2cf21f5086891301058ddb4440a555fd07`.
- E2 native Node: 14 passed, 0 failed, 0 skipped. Combined E1/E2: 22 passed, 0 failed, 0 skipped on Node v22.16.0.
- Registry reservation binds to PROJECT V2 (`PMS_PROJECT_V2`, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51)), while CENTRAL V2 remains the source for central table preflight.
- Source is not integrated into `apiCreateProject`. No live CENTRAL workbook, Drive resource or PROJECT workbook was opened or modified.

**Next active increment: MDB07-06E3 — PROJECT initializer and read-only verifier.** First audit the exact PROJECT V2 manifest, metadata row contract, trusted server-created descriptor boundary, safe blank-template handling, ordered header creation/read-back, and verifier no-repair rule. Keep Drive creation and orchestration in E4, not E3. No live resource creation or deployment.


## MDB07-06E3 audit opened — 2026-12-26

Created `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`. It freezes the E3 implementation boundary against PROJECT V2 (V9 / PMS_PROJECT_V2 / 21 tabs / 373 headers / accepted hash), the 10-field metadata provenance row, MDB03 DR-02/DR-06 factory-authentic descriptor rules, blank-workbook preconditions, exact ordered initializer/read-back, independent read-only verifier, journal steps 9–11 and minimum Node failure-injection coverage.

The older V1/V8/22-tab initializer wording is historical for active target implementation; E3 must follow the accepted V2 role manifest. E3 is design/source audit only at this checkpoint. No E3 source, Drive, Spreadsheet, deployment or live resource change has occurred.


## 2027-01-01 — current WP-MDB07 exit monitoring

WP-MDB07 remains **In Progress — Controlled Implementation & Regression**. E1 and E2 are completed source/mock increments. E3 is implemented but **not eligible for closure**. Two review findings remain open: incomplete full-record journal append read-back and incomplete revalidation of operation/request/project/database/actor identity plus registry last-operation binding. Exact-blob and integrated real-manifest test evidence is also outstanding. The previous local 13/13 synthetic-manifest mock run is not sufficient exit evidence.

The authoritative E3 finding, scope, test gates and disposition are in `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md` Section 12. E4 Drive orchestration/recovery and E5 public API/UI/reload integration remain gated on E3 closure. This audit is not a WP-MDB07 exit decision. No live Sheets/Drive, migration, deployment, merge or cutover occurred.


## 2027-01-01 E3 integrity-hardening checkpoint

The two E3 review findings have source-level corrections and four targeted regression cases. Full-field journal read-back is enforced; descriptor revalidation binds every present journal step to the immutable operation/request/project/database/actor tuple, checks sequence continuity and Spreadsheet_ID where applicable, and rechecks registry operation pointers. Exact-blob Node and integrated real-manifest/context/E1/E2 regression have not been performed. E3 exit criteria remain OPEN; E4/E5 are not authorized to start.
