# PMS-VRY Multi-Database Modernization — Development Status


> **Source baseline synchronization — 2026-12-24:** At the owner's explicit direction, the application source snapshot from `pms-modernization/workspace-actions-and-compact-forms` was copied into this branch before the WP-MDB01 audit. Source sync commit: `d6ca91ceec4d8d233280eeb6ecc57335628c3cf9`. It added 11 source files and updated 6 existing files under `SOURCE_CODE/`; the three other shared source files were already identical. No tests were run as part of the copy. This is a baseline synchronization only, not multi-database implementation, and does not authorize live Sheets changes, migration, merge or deployment. The charter's earlier prohibition on source edits is superseded only for this owner-directed baseline sync. From this synchronized baseline onward, WP-MDB01 remains read-only: do not edit application source, tests, schemas or live spreadsheets during the audit. Record and investigate any findings without implementing fixes.


**Last updated:** 2026-12-27  
**Branch:** `pms-multidb/project-isolated-databases`  
**Programme:** One portfolio / independent project databases  
**Current overall status:** WP-MDB01–WP-MDB06 CLOSED / ACCEPTED (DESIGN); WP-MDB07 IN PROGRESS — CONTROLLED SOURCE/MOCK IMPLEMENTATION

## 1. Current checkpoint

| Control | Current value |
|---|---|
| Repository | `vryburanfh-prog/PMS-VRY` |
| Dedicated branch | `pms-multidb/project-isolated-databases` |
| Base branch | `pms-modernization/workspace-actions-and-compact-forms` |
| Base commit | `a855ea918005c17b302e34f95e41572182eda83b` |
| Audited WP-MDB02 package HEAD | `2c095e6b82dc341d1ea48c838b1fb50b51cebed0` (all nine design/tracking artifacts consistent; formal exit audit committed separately) |
| Confirmed portfolio model | One portfolio |
| Intended storage model | Central registry + one database per project |
| Application source modified after synchronized baseline | Yes — bounded MDB07 source increments only; no live schema/data changes |
| Tests reviewed | 35 of 35 test files |
| Tests run for this workstream | E1/E2 native Node historical suites 22/22 PASS; E3 local Node 22.16.0 mock suite 13/13 PASS; exact branch-head integration and broader suite pending |
| Live Google Sheets changed | No |
| Migration/deployment/merge | Not authorized |

## 2. Work-package status

| WP | Status | Progress evidence | Exit audit | Next action |
|---|---|---|---|---|
| MDB01 — Current-State Audit | Closed / Accepted | Full evidence package; formal exit audit accepted by owner 2026-12-24 | Accepted with documented residual findings | No further audit repetition; use as MDB02 baseline |
| MDB02 — Target Architecture | Closed / Accepted (2026-12-24) | Integrated ADR, role manifests, ownership matrix, data flow, risk register and formal exit audit; explicit owner acceptance | Accepted; tests 0; design-only evidence | Baseline for MDB03/MDB04/MDB06; no implementation authorization |
| MDB03 — Access Layer Design | Closed / Accepted | Gates 1–10 passed; DR-01–DR-08 accepted; formal owner closure recorded | Accepted | Use accepted context/resolver design as MDB04 dependency; F01–F29 remain downstream remediation requirements |
| MDB04 — Provisioning Design | Closed / Accepted — Design Complete | Five design artifacts; exact manifests, hashes, verifier, activation and recovery design; owner acceptance 2026-12-25 | Accepted | Do not reopen absent new evidence/change approval |
| MDB05 — Migration Design | Closed / Accepted — Design Complete (2026-12-25) | Full migration design package, V9/V2 supersession, row-level reconciliation/rollback plan, PPC_HEALTH_V1 policy and formal exit audit; explicit whole-package owner acceptance recorded 2026-12-25 | Accepted | No further MDB05 design work; any execution requires separate explicit authorization |
| MDB06 — Aggregation & Security | Closed / Accepted — Design Only (owner accepted 2026-12-26) | Accepted portfolio aggregation/security design, access boundaries, partial-availability/freshness controls and residual-risk register | Accepted; design only | Use as approved MDB07 implementation baseline; numeric performance and runtime behavior remain untested until separately authorized MDB08 validation |
| MDB07 — Implementation & Regression | In Progress — Controlled Source/Mock Implementation | Foundational MDB07-01–04; MDB07-06E1 request contract (native Node 8/8 PASS) and MDB07-06E2 typed CENTRAL reservation/journal (native Node 14/14 PASS); bounded read conversions MDB07-07C–07O; latest 07O focused check 14/14; 139 focused 07C–07O isolated V8 behavior checks in total (not a cumulative native Node run); E3 PROJECT V2 initializer/verifier source added with 13/13 local Node mock tests; four later audits: two deferred (System Readiness, Executive Dashboard) and two already context-bound (Bootstrap, Project Employee Directory). | Exit audit not started | Continue only within MDB07: exact-head checkout/re-run E3 tests with the real role manifest and E1/E2 dependencies; expand failure-injection coverage; review E3 source/API allowlist boundary; then proceed to E4 Drive orchestration only after E3 evidence is accepted. E3 is not closed; Apps Script/live runtime gates remain open. |
| MDB08 — Runtime & Acceptance | Not Started | Depends on implementation and test plan | Not started | Requires explicit user authorization |

## 3. Evidence-based progress rule

Progress is measured by accepted deliverables and passed exit criteria. Do not assign a percentage based only on elapsed time, commits, files created, lines changed or tests rerun.

Use these states:
- **Not Started:** no work evidence.
- **In Progress:** work underway; not yet audited.
- **Evidence Review:** deliverables assembled.
- **Exit Audit:** criteria being checked.
- **Closed / Accepted:** exit audit passed and conclusion accepted.
- **Blocked / On Hold / Rework Required:** record the cause and next resolution action.

## 4. Decision / change log

| Date | Decision or change | Evidence / reference | Approval / status |
|---|---|---|---|
| 2026-12-22 | One portfolio with independent per-project Google Sheets databases selected as target direction. | User conversation; architecture charter. | Direction confirmed; detailed architecture not yet approved. |
| 2026-12-22 | Dedicated branch created. | Branch ref and commit history. | Complete. |
| 2026-12-22 | No application code, live database, migration, merge or deployment authorized. | Architecture charter. | Binding restriction. |

## 5. Risks, assumptions and dependencies

| ID | Type | Description | Status / treatment |
|---|---|---|---|
| R-01 | Risk | Existing code may assume one active spreadsheet across many modules. | Audit all source access paths before design. |
| R-02 | Risk | User/project authorization may not automatically scope all database reads and writes. | Trace all server endpoints and background processes. |
| R-03 | Risk | Portfolio aggregation across many spreadsheets may encounter execution/quota/latency constraints. | Evaluate with actual source patterns and documented platform limits. |
| R-04 | Risk | Spreadsheet ownership and sharing may prevent intended users or Apps Script execution identity from accessing project DBs. | Resolve Drive ownership and access model before provisioning design. |
| R-05 | Risk | Migration may break IDs, history, references, imports/exports or reports. | Preserve source, map records and require reconciliation/rollback proof. |
| A-01 | Assumption | One central portfolio remains the only portfolio-level authority. | Confirmed direction; detailed data allocation remains open. |
| D-01 | Dependency | Complete current-state inventory before target data allocation. | MDB01 → MDB02. |

## 6. Test and validation register

This workstream now has source/mock compatibility evidence. Do not describe it as native Node, Apps Script runtime, browser or live Google verification.

| Date | Commit tested | Suite / command | Result | Classification |
|---|---|---|---|---|
| 2026-12-26 | Prior MDB07 checkpoint | Selected 17-suite compatibility baseline | 129/129 | Isolated shared-global V8 harness with mocked Node/Apps Script services; not rerun cumulatively at the latest head |
| 2026-12-26 | `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20` | MDB07-07C Client Project Options behavior checks | 8/8 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `cb1bf6c2a230052bdc0d57f2123cb415bdd46272` | MDB07-07D Progress / Weekly Reports behavior checks | 10/10 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `9fa7a119de42e6500c33d96a21193b6a91d73e75` | MDB07-07E User Administration CENTRAL read behavior checks | 7/7 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `bb698f483a6defddeab5887cefca3ce63dfa5c44` | MDB07-07F Role Access Administration CENTRAL read behavior checks | 6/6 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `31e0dea30dc541022160859db68f11b2b7990797` | MDB07-07G Project Overview composite read behavior checks, including legacy date serialization | 12/12 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `4208742d9a7ae5510ebcede2ea2414e9c9874d5d` | MDB07-07H Project Module Report read/export behavior checks | 12/12 | Isolated V8 compatibility harness against committed endpoint source; checked-in Node test file not run by Node |
| 2026-12-26 | `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20` | GitHub Actions push runs | No runs returned | Not executed / not evidenced |

Native Node checkout/test execution was blocked because the environment could not resolve `github.com`. No Apps Script runtime, browser, live Sheets/Drive/Script Properties, permission, migration, trigger, email, merge, deployment or cutover operation was performed.

## 7. Current blockers

- WP-MDB01–WP-MDB06 are Closed / Accepted design packages. MDB06 closure was owner-accepted on 2026-12-26; the former In Progress row above is superseded.
- WP-MDB07 remains In Progress — Controlled Source/Mock Implementation. MDB07-01–MDB07-04 foundational increments, MDB07-06 gateway/auth increments, MDB07-07A bootstrap CENTRAL reads, MDB07-07B project reference names and MDB07-07C Client project options are recorded in the implementation matrix.
- MDB07-07C is limited to one CENTRAL-owned `Projects` read for the Client project selector. MDB07-07D is a single-Project Progress/Weekly Reports read using CENTRAL `Projects` plus PROJECT-owned progress/WBS tables. MDB07-07E is a CENTRAL-only User Administration read of `Auth_Credentials`, `Project_Assignments` and `Users`; MDB07-07F is a CENTRAL-only Role Access read of `Role_Permissions` and `Users`; MDB07-07G is a Project Overview composite read using CENTRAL `Projects` and PROJECT-owned execution/reporting tables. All use typed contexts; 07D and 07G pass PROJECT-local progress evidence explicitly into the calculation helpers.
- The public non-allowlisted `apiPreviewDatabaseImportFromGoogleSheet` alias remains unchanged pending external compatibility confirmation.
- Cross-project Team Workload remains blocked because global Employee_ID uniqueness/stability is NOT PROVEN; never merge by Employee_Name.
- The remaining domain endpoint set is not bulk-converted. Each next service requires a separate static source/helper/UI/permission/storage audit before selection. `apiGetAlertThresholdsData()` is specifically deferred: it is multi-project, reads project-local Team_Workload through legacy active-workbook helpers and merges people by Employee_ID or Employee_Name; the global identity contract remains unproven.
- Native Node test execution, deployed Apps Script runtime, browser, live Sheets/Drive/Script Properties, Actions, migration, merge, deployment and cutover remain unperformed or separately gated.

## 8. Next action

Continue MDB07-06E3 only: implement the exact PROJECT V2 initializer and independent read-only verifier under `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`. Keep the factory-authentic descriptor boundary, blank-workbook-only precondition, 21-tab/373-header contract, one metadata row, append-only journal steps 9–11, and no-repair/no-activation verifier rule. Keep Drive creation/placement orchestration in E4 and public API/UI/reload integration in E5. Run native Node failure-injection tests against exact committed source/test blobs before closing E3. Do not perform live Drive/Sheets operations, migration, merge, deployment or cutover.

## 9. Mandatory final programme validation gate

**PG-01 — Integrated Live Validation & Operational Acceptance** is required after WP-MDB01 through WP-MDB08 have passed their individual exit gates. It is a programme-level gate, not a ninth WP.

- WP-MDB08: controlled non-production Apps Script/Sheets runtime verification, migration rehearsal, rollback evidence and cutover-readiness assessment.
- PG-01: integrated validation using actual Apps Script, Google Sheets and browser workflows, including project isolation/security, persistence/data integrity, lifecycle/provisioning, portfolio aggregation/report reconciliation, role-based end-to-end acceptance and recovery.
- PG-01 entry requires all eight WP exit gates, an identified/frozen release candidate, approved environment/test protocol, backup/recovery arrangements and explicit authorization for the validation target and scope.
- PG-01 exit requires evidence for mandatory scenarios, no unresolved critical safety/security/data-integrity defects, documented disposition of all partial/failed/untested cases, and explicit user acceptance.
- Live validation is not automatically authorized by this plan. Production mutation, migration, deployment, permission changes, source DB retirement and merge remain separately authorized actions only.

Authoritative checklist: `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md`.

**Current PG-01 status:** Planned / Not Started. It is not eligible to start because MDB02–MDB08 and the final validation entry criteria remain outstanding. No live testing or production action has been performed or authorized.


## 10. WP-MDB01 execution checkpoint — 2026-12-24

- Audit initial baseline HEAD: 14350b37f243f0357b312aecd200ca2ce8934228. Latest verified branch HEAD at second checkpoint: fb128f51a4d74411855f5783ffc9ba46780f1571.
- Repository tree enumerated: 163 files; 20 source files; 35 test files; recursive tree response not truncated.
- First-pass scan: 17 server-side source modules inspected; direct spreadsheet API call sites and service-family references recorded.
- Initial finding: current database resolver is container-bound and uses the active spreadsheet; independent per-project routing is not present as an identified abstraction in the scanned source.
- Initial schema finding: 25 DB_CONFIG tabs and 30 canonical schema tabs (five optional/lazy ancillary tabs).
- Confirmed source/test contract discrepancies: source schema definitions and existing test expectations are not aligned; no test was run, so no test failure is claimed.
- Evidence file: DOCUMENTATION/WP-MDB01_INITIAL_SOURCE_INVENTORY.md.
- Source/test/schema/live data changes: none.
- Tests run: none.
- Runtime/live Sheets/browser validation: none.
- WP-MDB01 exit decision: not eligible; audit remains In Progress. MDB02 not authorized.

Second checkpoint: 30 canonical tabs / ${total} headers inventoried; 89 Code.gs API functions and 37 Security.gs functions counted. Open findings include the stale schema assertion mismatch, retained allowlisted legacy schema-migration endpoint, and v8 repair gate/allowlist inconsistency. Next: finish endpoint/UI/persistence and authorization mapping, lifecycle/background consumers and all 35 tests.


## 11. Second WP-MDB01 audit checkpoint — 2026-12-24

- Latest verified branch HEAD: `fb128f51a4d74411855f5783ffc9ba46780f1571`.
- Canonical schema manifest: v8; 30 tabs; 469 ordered headers; 25 DB_CONFIG core tabs and five optional/lazy ancillary tabs.
- Source schema/test contract discrepancy confirmed: audited source definitions versus stale test expectations; no test executed.
- A legacy schema-migration endpoint remains defined and allowlisted.
- `apiRepairDatabaseSchemaV8` remains allowlisted while its enable flag is true, despite source comments describing a hard gate pending final live acceptance. Open control inconsistency; no endpoint invoked.
- Code.gs API function declarations counted: 89. Security.gs function declarations counted: 37. Endpoint/UI/persistence trace incomplete.
- No source/test/schema/live Sheets changes; no tests or runtime checks.
- WP-MDB01 remains In Progress; MDB02 not authorized.

Next: complete API dispatcher/UI call graph and table-level reads/writes, then project creation, import/export, reporting, triggers, lifecycle, authorization, ID/reference and full test coverage matrices.


## 12. WP-MDB01 third execution checkpoint — 2026-12-24

**Latest audit evidence baseline:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57` (source baseline reviewed; subsequent commits are documentation only).

- Added three audit artifacts: table ownership/reference matrix; endpoint/storage/authorization matrix; 35-suite test coverage/gap matrix.
- Confirmed current database resolution remains `SpreadsheetApp.getActiveSpreadsheet()`; no project database registry/resolver or cross-database aggregator found.
- Private API allowlist: 81 names; UI routes through shared apiDispatch proxy. Operation-level authorization remains endpoint-specific and requires complete tracing.
- Project creation is sequential Project + creator assignment + audit writes; no separate database provisioning. ID generation scans the current workbook. Audit_Logs has no Project_ID.
- High-priority Start Fresh mismatch: source flag true/endpoint allowlisted while UI says disabled. Actual code clears all schema tabs except the special security preservation rules, including System_Settings and all five optional tabs, plus data rows in Roles/Import_Export_History. UI/test says settings/workbook-only preserved and lists only four optional tabs / 19 core tables.
- High-priority schema repair mismatch: source flag true/endpoint allowlisted while comment describes hard gate pending final acceptance.
- Restore UI has a confirmation modal; server API signature itself accepts only sourceSpreadsheetId and has no independent confirmation parameter.
- Integrity/completeness audits append Script Properties lifecycle history; the primary-key scan is read-only for business rows but not side-effect-free.
- All 35 test files source-reviewed; 0 tests run. Multi-database routing/provisioning/isolation/aggregation/lifecycle coverage is absent.
- Source/test/UI discrepancies: source schema definitions versus stale test/UI header assertions; Start Fresh 30-tab/five-optional implementation vs stale 19-plus-four test/UI assumptions and obsolete asserted source tokens.
- No source/test/schema/live Sheets changes; no Apps Script runtime/browser validation; no destructive endpoints invoked.

WP-MDB01 remains In Progress. Next: close endpoint-by-endpoint permission and CRUD trace, compile consolidated risk/decision register and complete exit audit. MDB02 not authorized.


## 13. API authorization scan checkpoint — 2026-12-24

- 81 allowlisted API names reconciled; all 81 resolve to server declarations.
- 80 methods have direct or delegated operation-level authorization guards; `apiLoginWithGoogleCredential` is the expected login exception.
- Dispatcher authentication applies to non-login/non-logout calls; allowlisted methods are also wrapped for direct invocation.
- Public Client Presentation token reader is separate and validates token, PUBLISHED status and sanitization.
- Remaining: verify each endpoint's exact module/action permission, Project_ID/record ownership and correct future database context; source guard presence is not runtime proof.


## 14. Workbook-only / central configuration refinement — 2026-12-24

- `Roles` is a workbook-only tab. Current source `apiGetRoleAccessAdminData()` resolves its `roles` alias to `Role_Permissions`; it does not read the `Roles` tab. `Role_Permissions` is the canonical table seeded by a standalone helper; no public API writer was found.
- `Import_Export_History` has no confirmed app reader/writer. Restore excludes and preserves both workbook-only tabs; Start Fresh includes both present tabs in its plan and clears their data rows.
- `System_Settings` is read by Bootstrap for `enable_financial_module`; no app writer found. Start Fresh clears its rows.
- This refines the Start Fresh safety finding: the UI's “preserved” language does not match data-row behavior. Roles is not a current app dependency based on the traced resolver; its legacy data still must be preserved until retention is decided.


## 15. WP-MDB01 endpoint permission and CRUD evidence — 2026-12-24

New evidence artifacts now include:
- `WP-MDB01_ENDPOINT_PERMISSION_MATRIX.md`: all 81 allowlisted endpoints resolved, with source file/line and direct/delegated authorization guard expressions.
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`: 30 tabs / 469 headers / PK and scope fields, plus CRUD ownership and central configuration notes.
- `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`: consolidated prioritized findings and MDB02 design decisions.

Authorization scan: all 81 allowlisted names resolve; 80 have direct/delegated operation-level authorization guards; Google credential login is the expected exception. A policy alignment item remains for `apiGetProjectRegisterData()`: page-role gate and WBS.view checks are present, but there is no explicit Projects.view check. This is recorded for semantic policy review, not declared an exploit.

CRUD refinement: Roles and Import_Export_History are workbook-only tabs with no confirmed app/external consumer. `apiGetRoleAccessAdminData()` maps its `roles` alias to `Role_Permissions`, not the `Roles` tab. Restore preserves both unchanged; Start Fresh clears their data rows. System_Settings is read by Bootstrap and has no application writer; Start Fresh clears its rows. Role_Permissions is canonical and seeded by standalone helper(s), with no public API writer; the manual runPMSecurityMigration_() routine calls the seed helper. Project_Assignments is normalized access source; Users.Assigned_Project_IDs is a legacy backfill mirror.

WP-MDB01 remains In Progress. Exact endpoint permission semantics and final exit review remain outstanding; no source/test/schema/live Sheets changes, tests or runtime checks occurred.


## 16. Read-path side effects identified — 2026-12-24

Read/list endpoint trace found lazy initialization and state-transition behavior: Client Presentation scope options can create its optional tab; Escalations/Snapshots readers can write headers to existing empty tabs; PMO digest ledger listing can transition stale PENDING rows to UNKNOWN; integrity/completeness audits append Script Properties lifecycle events. These behaviors are documented in the endpoint/storage matrix and consolidated findings register. No endpoint was invoked.


## 17. UI/API callsite parity checkpoint — 2026-12-24

- Main `index.html`: 77 distinct allowlisted API property methods; Google credential login is invoked through an apiDispatch string. No main-UI property call missing from the allowlist.
- `Presentation.html`: public tokenized `apiGetPublishedClientDeckByToken` via direct google.script.run, outside private allowlist by design.
- Three allowlisted endpoints lack a direct main-UI property call: system readiness (internal consumer), import alias (UI uses preview + restore), and project WBS depth setter (no HTML caller found). Purpose review remains open.


## 18. Source-comment reconciliation — 2026-12-24

The earlier interpretation that apiGetRoleAccessAdminData reads the workbook-only Roles tab was incorrect: its resolver maps to Role_Permissions. The DatabaseSchema.gs header comment is consistent with the current source. Its Start Fresh preservation statement for PMO_Digest_Dispatches is structurally ambiguous because the current reset clears data rows while retaining tab/header structure. Role_Permissions seeding is invoked by manual runPMSecurityMigration_(), not an in-app API.


## 19. WP-MDB01 formal exit audit prepared — 2026-12-24

The source-level audit evidence package is assembled. Formal exit report: `DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md`.

Evidence includes: initial source inventory; table ownership/CRUD matrix; endpoint storage and authorization matrix; 81-name endpoint permission matrix; reference integrity and identifier matrix; 35-suite test coverage matrix; consolidated findings/open decisions register; and WP-MDB01 scope/exit audit.

Current architecture finding: one active container-bound spreadsheet, row-level Project_ID scoping, no project DB registry/resolver/provisioning or cross-database aggregation. High-priority open findings include Start Fresh enabled vs UI disabled and actual reset scope mismatch, schema repair enabled vs hard-gate comment, restore confirmation only in UI, schema/test contract mismatch, and cross-database ID/audit-lineage decisions.

Tests: 35 files reviewed, 0 run. Runtime/live Sheets/browser: not tested. Source/test/schema/live data changes: none after baseline sync. No destructive endpoint invoked.

**WP-MDB01 state:** Evidence Review / Exit Audit Prepared — pending explicit owner acceptance. **WP-MDB02 remains blocked.**


> Historical note: Sections 10–18 are chronological audit checkpoints and are superseded by the latest delegated architecture and Section 19 onward. The current WP-MDB02 status is Integrated Design Review / Exit Audit In Progress; central/local schema decisions are delegated and selected.


## 11. Cross-branch architecture reference review — 2026-12-24

**Owner-approved review direction:** Use the modernization branch as a read-only reference source while keeping all programme work and documentation changes on `pms-multidb/project-isolated-databases`. The modernization branch is not a work target. No commits, file edits, pushes, merges, cherry-picks or workflow triggers are authorized there.

- Reference branch: `pms-modernization/workspace-actions-and-compact-forms`
- Reference branch HEAD verified: `74b7afc3a44b75dd87a93ce7dca4c816714323fa`
- Current work branch HEAD before this documentation update: `cb02b887ac3d844c463df588280ef5a1530113a6`
- Reference review is supplementary architecture evidence; it does not itself constitute acceptance of WP-MDB01 or authorize WP-MDB02.

Reviewed modernization documents include:
- `DOCUMENTATION/WP-SI09_DATABASE_TRANSFER_INTEGRITY_HARDENING.md`
- `DOCUMENTATION/WP-CR08_CONTROLLED_DATABASE_SCHEMA_MIGRATION_PLAN.md`
- `DOCUMENTATION/WP-CR09_READ_ONLY_SCHEMA_MIGRATION_PREFLIGHT.md`
- `DOCUMENTATION/WP-CR10_AUTOMATED_SCHEMA_MIGRATION_EXECUTOR_DESIGN.md`
- `DOCUMENTATION/WP-CR11_BACKUP_INTEGRITY_AND_STAGING_REHEARSAL_DESIGN.md`
- `DOCUMENTATION/WP-CR12_MIGRATION_APPROVAL_AND_GO_NO_GO_CONTROL.md`
- `DOCUMENTATION/PMO_TOOLS_DATABASE_MANAGEMENT_SCOPE.md`

Consolidated review and applicability decisions: `DOCUMENTATION/MULTI_DATABASE_CROSS_BRANCH_ARCHITECTURE_REFERENCE_REVIEW.md`.

**Immediate governance effect:** Carry forward the approved database-management boundaries, comprehensive audit/repair principle, backup-vs-content-verification distinction, non-atomic restore and uncertain-outcome handling, staging and go/no-go discipline, and lifecycle operation history. Apply these as design constraints in MDB02–MDB06 where relevant; do not copy modernization implementation blindly or duplicate existing mechanisms. The later owner-approved manifest-wide repair direction in WP-CR11 supersedes the earlier 14-header selective-repair description.

**Status:** Cross-branch reference review documented on the multi-database branch only. WP-MDB01 remains Exit Audit Prepared — pending explicit owner acceptance. MDB02 remains gated.


## 12. Owner acceptance and WP-MDB02 start — 2026-12-24

- Owner explicitly accepted WP-MDB01 exit audit and its documented residual findings.
- WP-MDB01 status: **Closed / Accepted**. Not-tested and partial items remain accurately classified; no claim of remediation or live acceptance.
- WP-MDB02 status: **In Progress — Design Only**.
- Draft deliverables: `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md`, `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`, `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md`, `WP-MDB02_DECISION_AND_RISK_REGISTER.md`.
- Owner approval of final MDB02 architecture remains required before MDB02 closes and before MDB03/MDB04/MDB06 are finalized or implementation begins.
- Exclusive working branch remains `pms-multidb/project-isolated-databases`; modernization branch remains read-only.
- No application source, tests, schema, spreadsheet, permissions, backup, restore, migration, deployment or merge changed/performed.


## 20. Current authoritative checkpoint — WP-MDB02 design refinement (2026-12-24)

- Working branch verified: `pms-multidb/project-isolated-databases`; current base before this tracking refresh was `348cea2a09f7e9ad766428b8c8911197cae80444`.
- WP-MDB01 remains Closed / Accepted. Its accepted audit findings and limitations are not being re-audited or represented as remediated.
- WP-MDB02 remains In Progress — Design Only. Architecture recommendations were refined for registry storage, mixed-scope data ownership, public presentation token routing, audit/outbox consistency, cross-database identity, schema compatibility, Drive ownership, bounded portfolio fan-out, legacy tabs and coordinated recovery.
- Updated design artifacts: `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md` (Section 16), `WP-MDB02_TABLE_ALLOCATION_MATRIX.md` (decision refinement), `WP-MDB02_DECISION_AND_RISK_REGISTER.md` (D02/D06–D18 and R15–R19), and `WP-MDB02_SCOPE_AND_EXIT_AUDIT.md` (Section 9), and `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md` (Sections 8–10: mutation audit/outbox, public token resolution and no-transaction boundary).
- These recommendations are **proposed only**. No architecture choice is recorded as owner-approved. Final ADR approval is still required to close MDB02 and authorize the next design WP.
- No application source, tests, schema, live spreadsheets, permissions, deployment, migration, backup, restore, repair, Start Fresh or production operation changed/performed. No tests were run.
- Modernization branch remains read-only. All commits in this checkpoint are documentation-only on the multi-database branch.


## 21. Owner-stated Project Register provisioning requirement — 2026-12-24

The owner specified that **Project Register → Save Project** for a new project should create a separate project Google Sheets database initialized only from the approved PROJECT-role subset derived from V8, while the central workbook retains its separate CENTRAL-role subset. This is now a target architecture requirement recorded in MDB02 ADR Section 17, data-flow Sections 11–11.3, decision/risk register Section 7 and MDB02 scope checkpoint Section 10. Detailed provisioning design belongs to WP-MDB04; MDB03 supplies the trusted project resolver. Existing-project edits must not reprovision. Project activation must wait for schema, identity, access and registry verification. Duplicate requests/uncertain outcomes require operation-key reconciliation, not blind retry.

A blocking design dependency is the accepted audit's source/test drift: audited source definitions versus stale test assertions. A canonical V8 manifest/initializer must be reconciled and baselined before implementation. This entry does not authorize schema changes, code, tests, live spreadsheet creation or migration. MDB02 remains In Progress — Design Only.


## 22. Delegated central/local architecture decision — 2026-12-24

The owner delegated the technical allocation of data/tabs between central and project databases. The working architecture is now selected and documented:
- One persistent central control-plane workbook and one PMS-VRY Web App/codebase.
- Save Project for a new project creates one dedicated project workbook only; it does not create another central workbook or copy the full 30-tab schema.
- The project workbook receives the PROJECT-role V8-derived manifest only: 17 project core tables, 3 project ancillary tables, Project_Database_Metadata and Project_Event_Outbox (22 defined tabs). The central workbook has a separate CENTRAL-role manifest containing only central-owned tabs and headers.
- Central owns project register, identity/authentication, permissions/assignments, registry, operation journal, audit, portfolio-scope records, digest dispatch and public presentation index.
- The central registry owns provisioning lifecycle. The project is not ACTIVE until exact schema, binding, access and journal/registry read-back are verified.
- Project workbook Drive access remains controlled by the deploying identity/custodians; application assignment is not direct Drive sharing.

Detailed design is in WP-MDB02 ADR Section 18, table allocation matrix, data-flow Section 12 and decision/risk register Section 8. The earlier per-tab unresolved wording is superseded by this delegated allocation. The full ADR still requires integrated final review before WP-MDB02 closure.

Blocking dependency: the audited V8 source definitions and existing test expectations require reconciliation. Freeze the CENTRAL and PROJECT role manifests and their regression tests independently in the approved later work package before implementation.

No application source, tests, schemas, live spreadsheets, Drive permissions or deployment changed. No tests, runtime checks or browser acceptance were performed. Work remains design-only on pms-multidb/project-isolated-databases; modernization branch remains read-only.


## 23. Schema ownership clarification — separate role-specific subsets

V8 is the source of tab and ordered-header definitions, not a full-schema copy target. The architecture uses two independent schema contracts:
- CENTRAL: only the tabs and headers required for centrally owned portfolio, project-register, identity, authorization, registry, lifecycle, audit and portfolio-control records.
- PROJECT: only the tabs and headers required for one project's operational records and project-local supporting records.

The selected PROJECT manifest contains 20 source-defined tab contracts (349 ordered header positions) plus Project_Database_Metadata and Project_Event_Outbox (22 defined tabs). The CENTRAL manifest contains 12 source-defined tab contracts (146 ordered header positions), plus selected compatibility/history and new central logical infrastructure records. Escalations and PMO_Snapshots have separate central/project instances with disjoint record scopes; no business records are duplicated. Neither database receives the entire V8 schema. Exact ordered headers, keys, references, requiredness and manifest hashes for both roles remain a WP-MDB04 design/freeze dependency. No source, test, schema or live database changes are authorized in MDB02.


## 24. Application-driven infrastructure schema contracts — 2026-12-24

The owner explicitly delegated technical authority to determine and make necessary central/project-local database structure changes based on PMS-VRY application requirements. Do not ask the owner to allocate individual tabs or headers again.

Selected contracts are now documented in WP-MDB02 ADR Section 19:
- Central Project_Database_Registry and append-only Database_Operation_Journal.
- Central Audit_Logs retains its ten V8 legacy fields and appends seven project-aware identity/correlation fields (17 target columns).
- Central Client_Presentation_Publications stores token hashes and publication/revocation/expiry metadata only.
- Project-local Project_Database_Metadata records immutable project/schema provenance.
- Project-local Project_Event_Outbox stages redacted, immutable events for idempotent central audit ingestion.

Source-defined role baselines remain CENTRAL 12 tabs / 146 headers and PROJECT 20 tabs / 349 headers. The project target has 22 defined tabs including its two infrastructure tabs. The central target adds four infrastructure tabs, extends Audit_Logs/Projects/central PMO_Snapshots, and excludes Roles / Import_Export_History from the active manifest based on the accepted no-consumer review. Preserve legacy source tabs unchanged in the original/verified backup. Neither database is a full V8 clone.

WP-MDB02 remains In Progress — Design Only pending integrated consistency review and exit audit. No source, tests, live spreadsheets, Drive permissions, deployment or production records were changed. Later implementation, migration, cutover and final live acceptance gates remain in force.


## 25. Source/test contract reconciliation checkpoint — 2026-12-24

Static review of current branch source and existing tests confirms:
- `SOURCE_CODE/DatabaseSchema.gs`: schema version 8, 30 tab contracts, 469 ordered header positions.
- `tests/database_schema.test.js`: stale target assertions for schema version and 462 total headers (including template result).
- `tests/database_import_preflight.test.js`: stale 462-header expectation and old destination-version expectations in restore fixtures.
- Historical source-version compatibility tests must be reviewed individually; do not remove valid legacy import/restore coverage simply because target schema assertions are stale.
- Existing tests do not yet define the CENTRAL/PROJECT role-specific manifests or the new infrastructure contracts.

No tests were run. No source or test files were changed. WP-MDB04 must freeze the exact role manifests and align regression tests before implementation. WP-MDB02 remains In Progress — Design Only while the integrated consistency/exit audit is completed.



## 26. Multi-project digest, outbox and presentation design refinement — 2026-12-24

Source-grounded review added the following selected controls:
- PMO_Digest_Configurations is a new central table, one schedule per Project_ID. It is separate from the existing PMO_Digest_Dispatches idempotency/history ledger. A single bounded script-wide scheduler replaces the current single-project Script Properties configuration; Script Properties retain only global trigger/cursor metadata.
- Project_Event_Outbox now separates Mutation_Status from Delivery_Status. It is prepared before the project mutation, committed only after read-back, and delivered centrally only after COMMITTED.
- Public presentation token resolution moves from active-workbook/raw-token lookup to a central hash-only publication index and registry-bound local deck payload. Existing links require controlled transition.
- Snapshot read paths must not create tabs/headers; role initializers own schema creation.

The central target now adds four new infrastructure tables (not three), plus the seven-column Audit_Logs extension. No source/test/live database changes were made. MDB02 remains In Progress — Design Only.


## 27. Central target inventory and compatibility evidence

The selected active CENTRAL target is 16 tabs / 236 headers: 12 source-defined V8 tabs plus four new infrastructure tabs and the extensions to Audit_Logs, Projects and central PMO_Snapshots. Roles and Import_Export_History are excluded from the active manifest based on the accepted no-consumer review; preserve their legacy source tabs unchanged in the original/verified backup. This does not change the source-defined CENTRAL baseline of 12 tabs / 146 headers.

The PROJECT target remains 22 defined tabs: 20 source-defined V8 tabs plus Project_Database_Metadata and Project_Event_Outbox. No full V8 clone is permitted.



## 28. Final target schema arithmetic and legacy disposition — 2026-12-24

The exact source-defined subset totals were recomputed from the current branch V8 source: 30 / 469 overall, CENTRAL 12 / 146, PROJECT 20 / 349. The selected target contracts now total:
- CENTRAL: 16 tabs / 236 ordered headers (12 V8 tabs, extended Audit_Logs/Projects/portfolio PMO_Snapshots, plus four new infrastructure tabs).
- PROJECT: 22 tabs / 386 ordered headers (20 V8 tabs plus Project_Database_Metadata and Project_Event_Outbox).

Roles and Import_Export_History are excluded from the active central manifest because the accepted consumer-integrity review found no application/external consumer. Preserve their legacy source tabs unchanged in the original workbook/verified backup; this is not deletion authorization.

Central project progress/health fields are derived read-model projections with source watermark/completeness metadata. Central portfolio snapshots carry source coverage/watermarks; project-local snapshots remain V8-shaped. Cross-database project identity is Project_ID + Entity_Type + Record_ID. Employee_ID portfolio aggregation remains conditional on source identity-quality evidence.


## 29. Integrated WP-MDB02 package checkpoint — 2026-12-24

- The source-defined V8 allocation was independently recomputed from the branch source: 30 tabs / 469 headers overall; CENTRAL 12 / 146; PROJECT 20 / 349. Their union covers all 30 source tabs; their only shared tab contracts are Escalations and PMO_Snapshots, whose record populations are disjoint.
- Active target CENTRAL is 16 tabs / 236 headers; active target PROJECT is 22 tabs / 386 headers. The detailed extensions and counts are in ADR Sections 19.6–19.14 and the allocation matrix.
- Roles and Import_Export_History are excluded from the active CENTRAL manifest based on the accepted no-consumer review; preserve legacy source tabs unchanged in the original/verified backup. No deletion is authorized.
- Remaining source/test discrepancies are documented for WP-MDB04; no tests were run. No source, tests, live spreadsheet, Drive ACL, deployment, migration or merge were changed.
- WP-MDB02 final package is ready for owner review; it remains In Progress until the package gate is accepted.


## 30. Correction to historical Roles reader interpretation — 2026-12-24

A final targeted source trace corrects the earlier MDB01 tracking-note interpretation: in the current branch, `apiGetRoleAccessAdminData()` calls `resolvePhase12TabName_('roles')`, which returns `DB_CONFIG.TABS.ROLE_PERMISSIONS` / `Role_Permissions`. The endpoint does not read the workbook-only `Roles` tab. The accepted consumer-integrity review's no-consumer conclusion for Roles is therefore consistent with the current source. The earlier lines in Sections 10–18 that state Roles is read by that endpoint are superseded by this correction. Do not delete the legacy Roles or Import_Export_History data; preserve the original source/verified backup unchanged.


## 31. Formal WP-MDB02 exit audit checkpoint — 2026-12-24

- Audited design package HEAD: `2c095e6b82dc341d1ea48c838b1fb50b51cebed0`.
- Formal exit audit committed in `WP-MDB02_SCOPE_AND_EXIT_AUDIT.md` Section 18; audit report commit: `3e5bb7d08c4c2ea9ca5951531d98f6f6e0f7b104`.
- Branch comparison from the prior MDB02 tracking checkpoint confirms documentation-only changes across nine files; no source/test files changed and no live operations performed.
- Source manifest arithmetic reconciled: V8 30/469; CENTRAL source subset 12/146; PROJECT source subset 20/349; union covers all 30; overlap is Escalations and PMO_Snapshots only.
- Active target contracts: CENTRAL 16/236; PROJECT 22/386.
- Exit decision: BLOCKED only on final owner acceptance of the integrated WP-MDB02 package. No technical rework is currently identified for package presentation. No successor WP is authorized yet.
- Tests run: 0. Static source/schema/test review only; runtime, Drive ACL, live Sheets, browser and operational acceptance remain untested.


## 32. WP-MDB02 owner acceptance and WP-MDB03 start — 2026-12-24

- Owner explicitly accepted the integrated WP-MDB02 architecture, central/project ownership allocation and target schema package on 2026-12-24 (“Accepted, please proceed”).
- WP-MDB02 is Closed / Accepted. Acceptance is design-only; no tests were run and no runtime, browser, Drive ACL, live Sheets, quota/performance or operational readiness is claimed.
- Accepted target remains CENTRAL 16 tabs / 236 ordered headers and PROJECT 22 tabs / 386 ordered headers, based on V8 source-derived subsets and documented infrastructure extensions.
- WP-MDB03 — Database Context / Access Layer Design is now In Progress, Design Only. Scope is trusted server-side database context resolution, typed context propagation, API/helper boundaries, fail-closed authorization and active-spreadsheet fallback elimination design.
- MDB03 must inspect the full relevant current source and tests, identify all call sites/callers, define test cases and compatibility/transition rules. No source/test implementation, live spreadsheet operation, provisioning, migration, deployment or merge is authorized.
- MDB04/MDB06 remain separate design gates; MDB05 remains migration design with execution separately gated. WP-MDB07 implementation is not authorized by MDB02 acceptance.


## 33. WP-MDB03 initial source evidence — 2026-12-24

- WP-MDB03 scope and exit audit opened and expanded in DOCUMENTATION/WP-MDB03_SCOPE_AND_EXIT_AUDIT.md (Sections 11–15).
- Confirmed primary active-workbook resolver: SOURCE_CODE/Database.gs getMasterSpreadsheet_() calls SpreadsheetApp.getActiveSpreadsheet(); generic CRUD and ID helpers depend on it.
- Confirmed additional direct active-spreadsheet paths in SOURCE_CODE/ClientPresentation.gs for local deck storage and unauthenticated public token lookup.
- Authentication/session/user/role/assignment reads in SOURCE_CODE/Security.gs currently flow through generic helpers and therefore the same active workbook; target must use CENTRAL context.
- Code.gs project APIs currently filter Project_ID records in the active workbook; row filtering is not physical database isolation. apiCreateProject currently does not provision a project workbook.
- PmoSnapshots.gs and ProjectControlsRegistry.gs use the active resolver; snapshot ensure/read paths can initialize a missing tab. Role initializers, not read APIs, must own schema creation.
- PmoDigestTriggers.gs stores one projectId and recipients in script-wide Script Properties; MDB02 target central schedule configuration and bounded scheduler must resolve each project independently.
- ScriptCache currently keys Role_Permissions/System_Settings by table name only; future keys must include database identity and contract version. ScriptLock is script-wide and may serialize unrelated project mutations.
- Existing MDB01 test inventory has 35 files; relevant test names and missing multi-DB coverage are mapped in MDB03 scope document. Tests run in this checkpoint: 0.
- Initial context/resolver proposal and test gaps are documented. Full source/caller inventory and endpoint classification remain in progress.
- No source/test changes, live Sheets/Drive operations, provisioning, migration, deployment or merge performed.


## 34. MDB03 expanded source/frontend checkpoint — 2026-12-24

- Expanded source review now includes ProgressMeasurement.gs, PmoEscalations.gs, index.html and Presentation.html.
- PmoEscalations.gs has four active-resolver call sites and contains mixed-scope Escalations/Escalation_Project_Links behavior; routing must distinguish CENTRAL portfolio records from PROJECT records.
- index.html routes dashboard API calls through PMS_SERVER_RUN → apiDispatch and, in the inspected UI source, does not submit Spreadsheet_ID/databaseId. Project_ID is a requested business scope only and must be authorized and registry-resolved server-side. A spreadsheetId returned by system readiness is display metadata, not a routing input.
- Presentation.html is a separate public capability-token flow. Code.gs openById calls are currently backup verification and administrator-selected restore source operations, not a project resolver; the restore source ID remains a separate privileged lifecycle input.
- The 81-name private API allowlist has an initial context classification in MDB03 scope Sections 16–17. The classification remains preliminary until every endpoint and nested helper is traced.
- Current branch comparison from the last accepted MDB01/MDB02 tracking checkpoint 584eec922e99952c68b2a8aa6bdc4dec48dda7ff shows 18 commits ahead, 0 behind, and only six documentation files changed. No source or test files changed.
- Tests run: 0. No live Sheets, Drive ACL, provisioning, migration, deployment or merge performed.
- MDB03 remains In Progress — Design Only; complete the exhaustive call-site and 81-endpoint trace, failure matrix, sequence diagrams and exit audit before asking for acceptance.


## 35. WP-MDB03 allowlist, test and dispatcher checkpoint — 2026-12-24

- Repository-wide scan across all 17 server-side .gs files confirmed all 81 names in Security.gs PMS_API_ALLOWLIST_ have a corresponding function definition. The earlier Code.gs-only apparent 16 missing functions are implemented in other .gs modules; there is no symbol gap.
- WP-MDB03 scope Sections 18–24 now record the full allowlist context grouping, public presentation endpoint outside the allowlist, storage/cache/lock/Script Properties boundaries, test harness inspection, regression catalogue, dispatcher/auth wrapper behavior and scheduled digest execution.
- Eight relevant test files were inspected. Existing tests use Node VM extraction and mocked single-workbook helpers; they do not prove two-database isolation, Drive ACL, Apps Script runtime, quota performance or actual concurrency. Several schema-version/header assertions are stale against the accepted V8 source inventory and are assigned for reconciliation in MDB04; they are not alternative schema targets.
- apiDispatch checks allowlist and authentication, then invokes endpoint; installApiAuthenticationGuards_ also wraps private endpoints for direct calls. Operation-specific guards remain inside API bodies. Authentication data currently uses generic helpers tied to getActiveSpreadsheet().
- Digest schedule is one Script Properties record with a single projectId and a time-driven trigger; target scheduler requires central per-project configuration and independently resolved project contexts.
- Tests run: 0. No source/test changes, live Sheets/Drive changes, provisioning, migration, deployment or merge.
- MDB03 remains In Progress — Design Only. Remaining work: endpoint-by-endpoint nested helper/auth order, full Code.gs call-site map, lifecycle and trigger failure matrix, context/cache/lock contracts, sequence diagrams, final exit audit and owner acceptance.


## 36. MDB03 endpoint-body scan checkpoint — 2026-12-24

- Static extraction scan was run against all 81 private allowlisted endpoint bodies. Every symbol resolves; preliminary inline guard/storage helper references are captured in WP-MDB03_SCOPE_AND_EXIT_AUDIT.md Section 25.
- Important interpretation: many API entrypoints delegate to Locked_ functions, and private endpoints are also wrapped by installApiAuthenticationGuards_. A missing inline guard in a thin wrapper is not by itself an authorization defect; trace the full wrapper → locked function → nested helper chain.
- AUTH_CALL_TOKEN_ and AUTH_CONTEXT_CACHE_ are request authentication globals, not database contexts. The target must not introduce a mutable global current-project selector.
- Internal scheduled execution requires a dedicated trusted execution descriptor, not a browser token or unchecked project/database selector.
- Full endpoint authorization ordering and nested storage call graph remain in progress. Tests run: 0. No source/test/live changes.


## 37. MDB03 central/project access ordering and portfolio read checkpoint — 2026-12-24

- Detailed current-source trace now covers central identity data access, authentication context caching, assignment checks, generic CRUD/ID helpers, cache and ScriptLock behavior, project overview, portfolio and Project Register reads, project create/update/archive boundaries, lifecycle target/source separation and central audit limitations.
- Target ordinary project request order is: configured CENTRAL → authenticate → permission and assignment → validate Project_ID → read/validate registry and journal → open exact registered PROJECT DB → validate local metadata → perform scoped operation → central audit/local outbox as required.
- The Administrator assignment shortcut does not bypass registry ACTIVE/current verification and database binding.
- Current apiGetPortfolioData preloads project-owned Milestones/Risks/Issues/Deliverables/Module/Activity/Task for all projects before visibility filtering. Current apiGetProjectRegisterData similarly preloads all Module/Activity/Task before per-project WBS permission. These single-workbook patterns must not be copied into the target; filter and authorize centrally first, then resolve each project DB independently.
- Current apiGetProjectOverviewData checks project permission before reads, but all data still comes from the same active workbook. Target splits central Projects metadata from local execution/control tables.
- Current apiCreateProject writes Project, creator assignment and audit sequentially and does not provision a DB. MDB04 owns the idempotent provisioning workflow. Metadata-only updates remain central; progress-policy updates and archive/restore require explicit coordinated local operations.
- Generic storage helper signatures are tab-only and active-workbook bound. Target requires explicit immutable contexts and a closed role manifest. Cache keys must include DB identity and manifest version. ScriptLock is global and not a cross-spreadsheet transaction.
- writeAuditLog_ currently lacks project/database/operation identity; accepted MDB02 central extensions and journal/outbox must preserve legacy rows and identify new cross-database events.
- Tests run: 0. No source/test/live changes. MDB03 remains design-only.


## 38. MDB03 mixed-scope services checkpoint — 2026-12-24

- WP-MDB03 audit Section 28 now traces Escalations, PMO snapshots, Client Presentations/public token retrieval, digest configuration/scheduler/dispatch ledger, and nested API composition.
- Escalations: CENTRAL portfolio parent/link records; PROJECT escalation records local. Existing read paths load shared mixed-scope rows then filter; target must resolve central + only authorized project DBs. Existing ensure-on-read behavior must be removed from ordinary reads.
- Snapshots: project snapshots local; portfolio snapshots central with source coverage/watermarks/completeness/calculation version. Nested dashboard/alert/risk/escalation calls must share explicit immutable contexts and preserve partial source status.
- Client presentation: local deck payload + central hash-only publication index. Current raw 32-hex token lookup in active workbook must be replaced by central hash resolution then exact project/deck fetch; legacy tokens need controlled migration. AI slide generation uses an external provider/API dependency; no paid provider, billing or unapproved external data disclosure is authorized under zero-cost constraints.
- Digest: central per-project/portfolio config and central dispatch ledger; bounded central scheduler; preserve UNKNOWN/no-blind-resend semantics and distinguish provider delivery uncertainty. Ledger reads must not initialize or mutate tables.
- Internal nested API composition should become typed internal service calls that share request contexts rather than re-enter public wrappers and resolve independent contexts.
- Tests run: 0. No source/test/live changes. MDB03 remains design-only.


## 39. MDB03 sequence and failure/recovery matrix checkpoint — 2026-12-24

- WP-MDB03 audit Section 29 now contains authenticated project-read, project-mutation and portfolio-aggregation sequence diagrams; a failure/unknown-state recovery matrix; ten context/ownership invariants; and decisions deferred pending quota/concurrency evidence.
- Explicit fail-closed cases cover central configuration, auth, permission/assignment, registry, local metadata, schema, cache namespace, cross-file writes, partial portfolio sources, public tokens, digest delivery uncertainty, backup/restore source/target and audit failure.
- No quota throughput, latency, concurrency or headroom claims are made. Those require representative test-copy measurements and remain MDB06/MDB08 evidence gates.
- MDB03 remains In Progress — Design Only. Tests run: 0. No source/test/live changes.


## 40. MDB03 Project Controls and WBS boundary checkpoint — 2026-12-24

- Scope audit Section 30 now traces Project Controls Registry reads/mutations, WBS save/archive/delete ordering, progress engine ownership split, local baseline dependencies and composite local-record identity.
- apiGetProjectControlRegistry checks permission before reading; target must use one authorized PROJECT context for registry and WBS lookup tables.
- apiSaveMainWbsLocked_ currently looks up an existing Main_WBS_ID before calling assertPrivilegedWbsRole_; target must authorize requested Project_ID and resolve registry before any local lookup, then validate row ownership in that project DB.
- recalculateProjectProgressEngine_ currently reads Project and WBS tables from one active workbook and writes both local hierarchy rollups and Projects overall progress. Target split: central project policy read, local hierarchy calculation/write, then central derived summary projection with source DB/watermark/completeness/calculation provenance and journal/outbox reconciliation.
- WBS archive/delete and Project Controls writes are local; Audit_Logs is central. Local IDs can collide across project DBs and must be referenced by Project_ID + Entity_Type + Record_ID.
- Tests run: 0. No source/test/live changes.


## 41. MDB03 privileged lifecycle and schema-operation checkpoint — 2026-12-24

- Audit Section 31 traces backup, restore, Start Fresh, schema repair, legacy V7-named migration, read-only schema audit, identifier integrity verification and Script Properties lifecycle history.
- Backup verifier compares tab count/order/names, dimensions and headers only; it is structural verification, not complete content integrity. Preserve this distinction in target lifecycle contracts.
- Restore source Spreadsheet_ID is caller-supplied while destination implicitly uses active workbook. Restore has strong preflight, destination backup, independent journal, per-table audit, read-back and DO NOT RETRY handling, but lacks independent server-side confirmation/second approval. Source ID is not a project DB resolver.
- Start Fresh and V8 schema repair flags are both currently true, despite UI/comments saying disabled pending final live acceptance. Both endpoints are allowlisted. This is a high-risk configuration mismatch; neither endpoint was invoked or modified.
- Start Fresh and repair currently operate on the active full V8 workbook. Target must use explicit role-specific CENTRAL/PROJECT manifest and target binding. Start Fresh is not routine project provisioning.
- apiMigrateDatabaseSchemaV7 is legacy-named and targets V7; incompatible with accepted V8-only direction. No V7 target is proposed.
- Integrity verification checks blank/duplicate primary keys only; it does not certify full relational, cross-database, registry or outbox integrity.
- Script Properties lifecycle history is bounded to 15 entries, script-wide, and supplementary only; it cannot replace central operation journal and project outbox.
- Tests run: 0. No source/test/live changes.

## 42. MDB03 identity, user administration, project lifecycle and scheduled-job checkpoint — 2026-12-24

- Audit Sections 32–35 now trace central authentication context construction, trusted Administrator policy, user create/update/reset/delete/activation, project create/update/archive/restore and scheduled digest trigger execution.
- User administration is CENTRAL-only. Multi-step profile/credential/session/assignment/Script Properties changes are serialized by ScriptLock but are not transactional; partial failures create only best-effort Audit_Logs evidence, not durable Database_Operation_Journal reconciliation. Target requires central journal, idempotent desired-state assignment reconciliation and verified session revocation.
- buildAuthenticatedUserContext_() currently catches Project_Assignments read errors and returns an authenticated context with an empty assignment list. This denies ordinary project access but obscures assignment-store unavailability; target must distinguish unavailable from empty and fail closed.
- User assignment validation checks Project_ID existence in Projects only; target must also enforce registry ACTIVE/current verification/journal state before making a project selectable.
- Project create currently writes Projects, creator assignment and audit sequentially; no request key, registry, database provisioning or schema verification. Target Save Project must use the accepted MDB02 idempotent provisioning sequence.
- Project update spans central metadata and current same-workbook WBS recalculation/baseline capture. Target must separate CENTRAL and PROJECT writes under one Operation_ID/outbox/reconciliation sequence.
- Project archive checks active local hierarchy children before changing central business status; current implementation scans shared tables by Project_ID. Target must resolve one authorized project DB and keep Project_Status separate from registry lifecycle.
- Digest scheduling is one Script Properties configuration and trigger. Background execution has no browser bearer session; internal call to the wrapped digest builder needs non-production runtime identity verification. Target uses central per-project config and a trusted bounded scheduler.
- Tests run: 0. No source/test/live changes.

## 43. MDB03 complete source storage inventory and API/test-coverage checkpoint — 2026-12-25

- Audit Sections 36–37 inventory all 17 Apps Script source files by storage behavior and target CENTRAL/PROJECT/CROSS ownership.
- Ordinary business storage still routes through active-workbook generic helpers and direct domain modules. openById backup/restore and SpreadsheetApp.create template utilities are lifecycle paths, not project DB resolvers.
- CacheService remains table-name-only; ScriptLock, Script Properties and installable triggers are script-wide. ensure* helpers can create tabs during authentication or ordinary reads.
- Public API allowlist contains 81 methods; 114 api* declarations include locked private helpers. Main UI calls 78 API names; three utility/compatibility endpoints have no direct main UI call.
- Relevant tests cover user-admin mutation safety, assignment precedence, dispatcher parity, aggregate source availability, presentation sanitization, digest dispatch/ledger and snapshot scope. They were inspected but not executed and do not prove Apps Script runtime or multi-database behavior.
- Section 37.3 defines 15 required multi-database regression categories before implementation exit.
- Remaining audit: complete endpoint-by-endpoint authorization/storage/write/recovery mapping for WBS/schedule, progress/weekly reports, workload, procurement/financial, dashboard/alerts, exports, public presentation and lifecycle compatibility. Tests run: 0. No source/test/live changes.

## 44. MDB03 endpoint authorization ordering and execution-data checkpoint — 2026-12-25

- Audit Section 38 identifies pre-authorization record lookups in Main WBS, Activity/Sub WBS, Progress Log, Weekly Report and Team Workload update handlers. These handlers later check ownership/permission, but the lookup ordering can expose record-existence distinctions and violates the target authorize-before-resolve/read invariant.
- Target order: central authorization and assignment → registry ACTIVE/current verification/journal → server-side project resolver → local record lookup and ownership validation → mutation/audit/outbox/reconciliation.
- WBS hierarchy, progress logs, weekly reports and workload are project-local; portfolio workload utilization is a bounded cross-project aggregation keyed only by globally stable Employee_ID.
- Project Register and Portfolio readers currently preload shared local rows before project visibility filtering. Target must filter authorized Projects centrally before opening only eligible project DBs.
- Weekly-report delete/void and progress/WBS/workload mutation paths have multi-step local write + central audit requirements and need Operation_ID/outbox/reconciliation.
- Tests run: 0. No source/test/live changes.

## 45. MDB03 procurement/financial, dashboard, alert and export checkpoint — 2026-12-25

- Audit Section 39 traces project Procurement/Financial reads, writes and recovery; executive dashboard; Alert Thresholds; Schedule Risk; Cross-Module Work; scoped CSV and Phase 10 reconciliation export.
- Procurement/Financial write/delete endpoints authorize before record lookup and use physical-schema recovery helpers, but remain active-workbook based. Target ownership is PROJECT with central journal/audit and local outbox.
- apiGetProcurementFinancialData takes a mutation ScriptLock for a read, a contention concern to review in implementation.
- Dashboard/alert/risk/cross-module readers filter Projects centrally/currently but load shared local tables before filtering rows by visible project IDs. Target must resolve only registry-eligible project DBs after central visibility filtering, with bounded fan-out and completeness provenance.
- CSV export checks a distinct export permission before read; retain explicit dataset allowlist and central export audit. Reconciliation export is diagnostic/read-only, not repair.
- Tests run: 0. No source/test/live changes.

## 46. MDB03 presentation, report-export and lifecycle endpoint checkpoint — 2026-12-25

- Audit Section 40 traces Client Presentation scope/generation, public published-deck retrieval, project module report export and lifecycle compatibility APIs.
- Presentation scope options check permissions before reads but call a helper that may create Client_Presentations during an ordinary read. Public retrieval still accepts a 32-hex raw Share_Token from the active workbook; target is 64-hex token hashed into the central publication index and payload stored project-locally.
- Project module report generation requires both view and export permission and uses a closed module allowlist; target remains PROJECT read + CENTRAL export audit.
- V7 migration, Start Fresh, backup, template, restore and import compatibility endpoints remain allowlisted. Import alias is full restore, not selective import. Start Fresh and V8 repair enabled flags rechecked true. No lifecycle endpoint invoked or flag changed.
- Remaining formal work is consolidated endpoint matrix, risk/gate review and WP-MDB03 exit report. Tests run: 0. No source/test/live changes.

## 47. MDB03 consolidated 81-endpoint matrix checkpoint — 2026-12-25

- Added DOCUMENTATION/WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md covering all 81 public dispatcher allowlist names, target CENTRAL/PROJECT/CROSS ownership and authorization/routing invariants.
- Special apiLoginWithPassword route and public apiGetPublishedClientDeckByToken route are separately identified outside the allowlist array.
- Matrix consolidates the endpoint families already traced in audit Sections 16–40; it does not replace final per-endpoint source call-graph verification.
- WP-MDB03 formal exit review remains open. Tests run: 0. No source/test/live changes.

## 48. MDB03 deeper authentication, user-admin, project-lifecycle and scheduler checkpoint — 2026-12-25

- Audit Section 42 confirms all identity/session/policy/assignment data currently resolves through active-workbook helpers; login calls ensureHybridAuthTables_(), which may create or extend auth schema during login.
- Password/Google login insert hashed sessions before writing login audit; audit failure after session insertion can leave a persisted session although the API reports failure.
- Assignment-store exceptions are caught and converted to an empty assignedProjectIds list. Non-admin access is denied, but dependency outage is indistinguishable from a genuine no-assignment state.
- Administrator assignment shortcut does not satisfy the target registry verification gate.
- Dispatcher allows 81 allowlisted APIs plus special password login, Google login and logout; wrappers do not provide a typed internal service identity for scheduled jobs.
- User-admin mutations are lock-serialized and stage-tracked, but multi-tab changes and trusted-admin Script Properties are not durable journal transactions.
- Project create sequence confirmed: Project → creator assignment → audit, with best-effort read-back on failure; no database provisioning, registry, operation journal or request-key idempotency.
- Project update/archive target requires cross-context coordination; archive child check must query authorized local project DB.
- Scheduled worker uses one Script Properties config and actor-scoped trigger inventory; it calls wrapped apiBuildUnifiedPmoDigest without a browser token or explicit trusted internal descriptor. Runtime identity remains unverified.
- Tests run: 0. No source/test/live changes.

## 49. MDB03 severity and exit-gate register checkpoint — 2026-12-25

- Created WP-MDB03_FINDINGS_AND_EXIT_GATE_REGISTER.md with 18 findings (4 Critical, 9 High, 5 Medium), source evidence, required acceptance evidence, work-package dependencies and ten exit gates.
- Critical findings concern active-workbook routing, central auth/schema side effects, authorization-before-local-lookup/portfolio fan-out, and registry enforcement for Administrators.
- The endpoint matrix covers all 81 allowlist names, but individual nested call-graph verification remains incomplete.
- MDB03 remains In Progress — Design Only; no source/test/live operations and tests run 0.

## 50. MDB03 Project Controls / escalation / snapshot / presentation / digest ledger trace — 2026-12-25

- Section 44 confirms Project Controls save looks up record ID and ownership before module permission; add to pre-authorization regression tests. Project Controls getter/delete authorize before their primary record reads.
- Digest reconciliation ensures/reads the ledger and looks up Request_Key before Administrator permission; add to pre-authorization regression tests. Digest ledger listing mutates stale PENDING to UNKNOWN during a read.
- Escalation getter authorizes first but loads central Projects/parent/link data and calls Alert Thresholds/Schedule Risk public APIs; upsert authorizes before lookup and has parent/link compensation, but target must split project-local versus portfolio-central records.
- Snapshot read/capture authorize first and capture has request-key idempotency, but snapshot calculations re-enter multiple public APIs and all source/snapshot reads use active workbook.
- Presentation scope/generate authorize before data reads; scope-options read may create Client_Presentations tab. Public deck endpoint remains raw 32-hex token/active workbook.
- Tests run 0; no source/test/live operations. MDB03 remains In Progress — Design Only.

## 51. MDB03 administration, lifecycle, export and report trace — 2026-12-25

- Section 45 confirms Bootstrap reads approved settings and conditional central user/assignment/credential data only after authenticated context; User List checks Users_Admin.view but calls ensureHybridAuthTables_ during a read and may create/extend auth schema.
- Role access admin uses Role_Permissions mapping, not excluded legacy Roles.
- Readiness endpoint is a central control-plane report; current Spreadsheet_ID is display metadata only, never a project routing selector.
- Lifecycle history is Script Properties diagnostic history, not durable central journal. V7 migration is incompatible with V8-only target; Start Fresh and V8 repair are enabled in source and remain uninvoked.
- Export/report APIs use closed dataset/module allowlists and export permissions before data reads; target must read project datasets from authorized local DBs and centralize export audit.
- MDB03 remains design-only; tests run 0; no source/test/live operations.

## 52. MDB03 findings register reconciliation — 2026-12-25

- Findings register now contains 25 items: 4 Critical, 13 High and 8 Medium. Count arithmetic was corrected after Sections 44–45.
- New findings F19–F25 include Project Controls pre-auth lookup, digest reconciliation pre-auth lookup, digest listing mutation during read, nested active-workbook services, ensure-tab read side effects, cross-context audit/recovery gaps and User List auth-schema creation during read.
- No source/test changes; tests run 0; no live operations. MDB03 remains In Progress — Design Only.

## 53. WP-MDB03 endpoint trace update — 2026-12-25

- Reconciled `apiGetClientProjectOptions`, `apiGetProjectReferenceNames`, `apiGetProjectEmployeeDirectory` and `apiGetTeamWorkloadData` against current `SOURCE_CODE/Code.gs`.
- Confirmed `apiGetProjectReferenceNames` checks assignment and composite WBS_Schedule / Team_Workload permissions before reading; its future storage must still be split CENTRAL project metadata and verified PROJECT references.
- Confirmed `apiGetClientProjectOptions` filters Projects by Client assignment but does not yet check the project DB registry's ACTIVE/current verification gate before listing the project as selectable.
- Confirmed `apiGetTeamWorkloadData` reads all Projects and all Team_Workload rows before filtering visible project IDs, reinforcing F03. It also uses Employee_Name as an aggregation fallback when Employee_ID is absent.
- Confirmed `apiGetProjectEmployeeDirectory` deduplicates by display name and keeps the first Employee_ID.
- Added F26 and F27 (both Medium) to the findings register. The workload pre-filter read is recorded as further evidence for F03, not as a duplicate finding.
- WP-MDB03 remains Design Only. No source/test files changed, no tests run, no live operations performed.

## 54. Current checkpoint and findings count — 2026-12-25

- Current WP-MDB03 findings register: **27 total — 4 Critical, 13 High, 10 Medium** (F01–F27). The prior 25-finding figure is superseded by F26/F27.
- Current source trace checkpoint: Sections 44–47; endpoint matrix covers the 81-name dispatcher allowlist, while nested call-graph reconciliation remains incomplete.
- The branch was rechecked against pre-update HEAD `328eef3e459457735a8206ec2bf43f0338cd970a`: six commits ahead, zero behind; the six changed paths are documentation only. No source or test paths changed.
- WP-MDB03 remains In Progress — Design Only. Tests run: 0. Live Apps Script/Sheets/Drive/browser verification: not performed.

## 55. Dispatcher/source name reconciliation — 2026-12-25

- Re-parsed the current `PMS_API_ALLOWLIST_`: 81 unique names, no duplicates.
- Confirmed 81/81 names appear in the endpoint matrix and all 81 have source declarations across the 17 Apps Script files.
- Source scan found 116 `api*` declarations overall, including locked/internal helpers and compatibility functions; no allowlisted name is undeclared.
- Confirmed dispatcher exceptions/special routes: password login and logout outside the allowlist array; Google login included and specially handled; public presentation token lookup outside the private dispatcher allowlist.
- This closes the name-level coverage check only. Nested call-graph, authorization-order, storage, audit/recovery and test mapping remain incomplete.
- No tests run; no source/test files changed.

## 56. WBS / lifecycle endpoint deep trace — 2026-12-25

- Reviewed project creation/update/archive, overview and WBS/Gantt reads, baseline capture, weighted progress recalculation, childless Module/leaf Activity updates, and Gantt quick update.
- Positive ordering to preserve: overview, WBS/schedule, Gantt/baseline, Project update/archive, baseline capture and weighted recalculation check relevant permission before their first Project/local data lookup. Childless Module and leaf Activity updates authorize explicit Project_ID before local lookup.
- Confirmed F28 (High): `apiQuickUpdateGanttActivityLocked_` looks up Task by Activity_ID, derives Project_ID, then checks WBS_Schedule.edit. Target must authorize requested Project_ID and pass the registry gate before local lookup; no client database ID.
- Reconfirmed F07: current project creation writes Project, creator assignment and audit sequentially; no request-key idempotent dedicated DB provisioning.
- Current findings register: **28 total — 4 Critical, 14 High, 10 Medium (F01–F28)**.
- No source/test files changed; tests run 0; no live runtime/Sheets/Drive/browser operations.

- Related test mapping for F28: `tests/wp_si07_frontend_api_alignment.test.js` F04 covers measured-progress role enforcement but does not assert authorization-before-first-record-lookup or explicit Project_ID/registry gating. A focused regression test is still required; test not run.

## 57. WBS save/archive/delete ordering cross-check — 2026-12-25

- Reconfirmed F03 with exact source order: Main WBS, Activity and Task save handlers read an existing local record and check ownership before checking the requested Project_ID permission.
- Archive and permanent-delete handlers have the positive sequence: privileged authorization first, record lookup second, Project_ID ownership third, then child/dependency/progress blockers before mutation.
- Existing `tests/wbs_leaf_regression.test.js` covers guard rules, deletion blockers, weight approvals and schedule-date validation, but does not establish authorization-before-first-lookup for every save endpoint or registry-gated project resolution.
- No new finding added; F03 reinforced. F28 remains separate for Gantt quick update.
- Current register remains 28 findings (4 Critical, 14 High, 10 Medium). No source/test files changed and no tests run.

## 58. Progress/report/workload and procurement/financial endpoint trace — 2026-12-25

- Section 51 of WP-MDB03 traces Progress Log, Weekly Report, Team Workload and Procurement/Financial endpoint ordering.
- F03 is reinforced by pre-authorization record lookups in Progress Log save, Weekly Report save and Team Workload assignment save; these are not duplicate findings.
- Positive ordering to preserve: Progress Log delete/review; Weekly Report delete/void; Team Workload delete; Procurement/Financial save/delete; Procurement/Financial reads and reconciliation export check permissions before the first local record/data lookup.
- Progress approval and later schedule application are separate persistence stages; target must preserve approved evidence and reconcile failed application.
- Procurement/Financial read and reconciliation export currently take a mutation ScriptLock despite being read-only; reinforces F14 lock-contention concern.
- Added F29 (Medium): Client project selector does not require ACTIVE/current registry verification and successful provisioning journal before presenting a project as operationally selectable.
- Current register: **29 findings — 4 Critical, 14 High, 11 Medium (F01–F29)**.
- No source/test files changed; tests run 0; no live Apps Script, Sheets, Drive, browser, trigger, migration, deployment or merge operations.

## 59. Cross-module employee identity aggregation — 2026-12-25

- Full Code.gs scan found three cross-project aggregation fallbacks using `Employee_ID || Employee_Name`: Team Workload, Executive Dashboard and Alert Thresholds.
- F26 evidence now covers all three; no additional finding added.
- Target cross-project utilization/alert rollups use only globally stable Employee_ID; missing or unstable IDs remain unmerged and visible as data-quality exceptions.
- F27 remains the separate Project Employee Directory display-name deduplication finding.
- No source/test changes; tests run 0; no live operations.

## 60. Project reference/employee directory, overview, Gantt and export trace — 2026-12-25

- Section 53 records positive permission-before-read paths in Project Reference Names, Employee Directory, Project Overview, Gantt/Baselines and module/CSV exports. Preserve those checks while adding the registry-verified context gate.
- Project reference data mixes central Project name with project-local WBS/workload references; target must route each to the correct owner.
- Employee Directory's display-name deduplication confirms F27.
- Project Overview conditionally reads Approvals only for Administrator or Approvals.view; preserve this restriction.
- Module report export preserves a closed module map and distinct export permission; Team Member Progress rows are submitter-scoped. Procurement/Financial export reads currently use mutation lock.
- Portfolio CSV reads all shared WBS rows before filtering eligible projects; reinforces F03. Export audit occurs after serialization; audit failure must not produce verified success.
- No new finding added. No source/test changes; tests run 0; no live operations.

## 61. Existing test mapping and future test requirements — 2026-12-25

- Section 54 of WP-MDB03 audit inspected seven exact test files: progress WBS permission, workload validation, scoped CSV, assignment precedence, API dispatcher, WBS leaf regression and Project Controls server validation.
- Existing tests cover selected permission/validation/dispatcher/blocker/export-failure behavior, but not registry-before-first-project-read, trusted DB context, active-workbook fallback rejection or same-ID cross-project isolation.
- Other relevant suites cover user admin, presentation, digest ledger/triggers, snapshots, schema/import/Start Fresh, weekly reports and Phase 10 adapters; none proves the full target multi-DB behavior.
- MDB07 required test families are enumerated in Section 54, including registry gate for Administrator, bounded fan-out, read-only behavior, Employee_ID-only rollups, central journal/local outbox and lifecycle verification.
- Test files were inspected only; tests run 0. No source/test changes or live operations.

## 62. Full 17-file source inventory recheck — 2026-12-25

- Re-fetched all 17 Apps Script source files on the active branch.
- API declarations are distributed across Code.gs and specialized Security, Integrity, Schema Repair, Client Presentation, Digest, Escalation, Snapshot and Project Controls modules; locked helpers are not public allowlist entries.
- Direct storage/platform surfaces remain: SpreadsheetApp in Code.gs/Database/Schema/Presentation/Digest ledger; DriveApp in Code/Database/Schema Repair; CacheService in Database; LockService in Code/Security/Database/Schema Repair/Digest ledger; PropertiesService in Code/Security/Database/Schema Repair/Presentation; ScriptApp in Code/Presentation/Digest Triggers.
- Findings already cover the design consequences: explicit central/project resolver, DB-aware cache, script-wide lock/property/trigger coordination, no read-side schema mutation and role-specific lifecycle manifests.
- No new finding added. The inventory scan is not full semantic closure of all nested calls. No source/test changes; tests run 0; no live operations.


## 63. Authentication and registry-gate helper recheck — 2026-12-25

- Re-read Security.gs dispatcher, login, user-context, assignment, permission and audit helpers.
- Confirmed login routes call ensureHybridAuthTables_ before validating credentials, so unauthenticated login can create/extend auth tabs/headers; target login must be read-only CENTRAL.
- Confirmed session persistence precedes LOGIN audit for password and Google login; audit failure can leave a valid session despite an error response. Target journal/reconciliation must cover this uncertain outcome.
- Confirmed Administrator fast returns bypass current module/Project_ID/assignment checks in generic helpers. This does not meet MDB02: every role must pass the unique ACTIVE/current registry, exact binding, manifest and successful provisioning-journal gate; project-scoped service contracts require Project_ID independently.
- Assignment-store exceptions are logged and converted to an empty list, reinforcing F15.
- F04 remains Critical; no new finding. No source/test changes; tests run 0; no live operations.


## 64. Project and user lifecycle source recheck — 2026-12-25

- Project create remains Project → creator assignment → audit, with no idempotent request key, registry reservation, dedicated workbook provisioning or verified activation; F07/F13 remain.
- Project update and archive retain positive permission-before-read, explicit field allowlist, WBS approval on weighting changes, active-child archive blocker and audit-backed restore status. Target must split central/local data and journal the cross-file operation.
- Client selector still omits the ACTIVE/current registry and successful provisioning-journal gate; F29 remains.
- User create/reset/delete have useful validation, authorization-before-target-read (reset/delete), exact delete confirmation and last-trusted-Administrator protection. Their stage tracker is in-memory and partial-failure audit is best-effort, not a durable central journal (F06/F13).
- No new finding. No source/test changes; tests run 0; no live operations.


## 65. Lifecycle, PMO services and presentation cross-check — 2026-12-25

- Database validation/read-only audit/integrity/repair remain active-workbook based. Integrity verification is limited to declared primary-key blank/duplicate checks; repair has backup/read-back/PARTIAL_UNKNOWN controls but full V8 manifest, Script Properties journal and enabled flag. Do not invoke.
- Project Controls save performs a record lookup before module authorization (F19); delete authorizes first but row delete and audit are separate writes. Snapshot capture has same-key replay but still active storage, ensure-tab and nested public API behavior.
- Digest trigger configuration is script-wide and stores one projectId; scheduled worker uses a synthetic Administrator-shaped context and public digest API wrapper (F09/F17). Preserve trigger UID stale rejection, request-key ledger, UNKNOWN/no-blind-resend and explicit audit-failure semantics. Reconciliation reads ledger before Administrator authorization and writes state before audit (F20/F24).
- Presentation scope read can ensure/create a tab. Public presentation token route remains unauthenticated, raw 32-hex token and active-workbook lookup; target is central SHA-256 hash-only publication index and project-local deck payload (F08/F22/F23).
- No new finding. No source/test changes; tests run 0; no live operations.


## 66. Gantt quick-update and portfolio read-path recheck — 2026-12-25

- F28 confirmed at source: Gantt quick update reads Task by Activity_ID and derives Project_ID before WBS_Schedule.edit. Target requires explicit Project_ID and authorization/registry before any local lookup; preserve measurement/evidence and parent-chain checks.
- Gantt and WBS read endpoints check permissions before reads; preserve this positive ordering while routing through verified PROJECT context.
- Project Register and Portfolio endpoints preload project-local WBS/control rows before visible-project filtering, reinforcing F03. Target central filtering before bounded project DB fan-out and explicit incomplete-source reporting.
- Client project options still omit ACTIVE/current registry and successful journal gate (F29).
- No new finding; no source/test/live changes.


## 67. Regression-test mapping and V8/V7 drift — 2026-12-25

- Existing Gantt quick-update regression verifies partial-failure auditing, not authorization-before-first-Task-lookup, explicit Project_ID, registry gate or same-ID cross-DB isolation (F28 remains open).
- Project Controls, snapshot and digest tests verify selected current behavior, not typed multi-DB contexts, durable central journal/outbox, bounded fan-out or all first-read ordering.
- Client presentation public test still asserts legacy 32-hex raw-token lookup; target requires 64-hex/hash-only central index and project-local payload.
- `DatabaseSchema.gs` and integrity verifier require V8, but `tests/api_dispatch_contract.test.js` still asserts V7 and V7 UI/header text. This is stale test contract; V7 is not a permitted target. Align tests/UI/source on V8 during MDB07.
- No new finding. No source/test changes; tests run 0; no live operations.


## 68. User administration and employee identity review — 2026-12-25

- User update/status authorize before target lookup and preserve last-trusted-Administrator/self-deactivation safeguards; stage tracking is in-memory and multi-store writes need durable central journal. User List calls ensureHybridAuthTables_ during read; F25 remains.
- Role access reads Role_Permissions (not legacy Roles) and redacts secret/token/hash fields. Preserve.
- Employee directory deduplicates by display name (F27); Team Workload rollup reads all workload rows and falls back to Employee_Name (F26). Require globally stable Employee_ID only and bounded authorized fan-out.
- Project reference endpoint checks assignment and composite permissions before reads; module report checks view+export before read and submitter-scopes progress. Preserve these positive controls; route to verified PROJECT context and central export audit.
- Existing tests cover selected lock/validation/partial-failure/assignment precedence, not durable recovery, assignment-store outage, identity quality or multi-DB routing. No new finding; no source/test/live changes.


## 69. WBS-depth, readiness/session, authentication and restore-alias review — 2026-12-25

- WBS-depth endpoint is a compatibility no-op: it checks Project_ID/assignment/privileged role before Projects lookup, ignores requested depth and returns fixed depth 2. Preserve; no hierarchy feature expansion.
- Readiness API checks privilege and Projects.view before reads, but still validates the active workbook V8 schema and reports current-user trigger visibility/Script Properties digest state. Spreadsheet_ID is display metadata only, never a routing selector.
- Session context uses active-workbook auth helpers. Project_Assignments read errors are swallowed into an empty list (F15); target must distinguish unavailable from empty.
- Password/Google login retain strong credential checks, but ensureHybridAuthTables_ can create/extend auth tabs before validation. Session creation precedes LOGIN audit. Preserve security controls and add CENTRAL-only, read-only schema plus durable audit reconciliation.
- Import alias is full restore, not selective import; sourceSpreadsheetId is the explicit source while destination remains active workbook. Preserve preflight/backup/journal/read-back/DO NOT RETRY; do not execute in MDB03.
- No new finding. No source/test files changed; tests run 0; no live Sheets/Drive/runtime/browser actions.


## 70. WBS and module mutation ordering — 2026-12-25

- WBS archive/restore and permanent delete authorize privileged WBS role, Project_ID and assignment before local lookup. Preserve child/history/dependency blockers, parent restore order, roll-up and partial-failure audit.
- Progress Log delete checks Progress permissions before lookup; review checks Progress.approve before lookup and audits approval before optional execution application. Preserve immutable reviewed/applied evidence, duplicate/stale guards and uncertainty handling.
- Weekly Report delete/void check permission before header validation/record lookup. Preserve Draft-only hard delete, reasoned void retention and non-mutating header guard.
- Team Workload delete checks permission before lookup and verifies Assigned_Project_ID; its operation ID is currently generated after writes, not as a durable write-ahead intent.
- F03 remains open for save handlers that perform existing-record lookup/ownership before permission. All handlers still require typed PROJECT context/registry gate and durable central journal/outbox.
- Existing tests cover selected lifecycle, blockers and partial-failure outcomes, not target multi-DB context/registry/order. No new finding; tests run 0; no source/test/live operations.


## 71. Baseline and progress-control endpoint review — 2026-12-25

- Baseline capture checks WBS_Schedule.approve before Project lookup, snapshots project policy/schedule/WBS/dependencies, reads back stored JSON and audits.
- Weighted recalculation checks approval before Project lookup, preserves method validation/rollback and final audit; target needs explicit central policy/local roll-up operation and durable journal/outbox.
- Childless Module progress checks privileged WBS edit/assignment before lookup and preserves active-leaf, orphan, measurement/evidence and roll-up controls.
- Gantt/WBS read endpoints check view permission before Project lookup and use shared progress/dependency projections. Preserve; route through verified PROJECT context.
- F28 remains the distinct quick-update ordering defect. Existing tests cover selected behavior, not target registry/context/journal. No new finding; tests run 0; no source/test/live actions.


## 72. Portfolio aggregation, digest and Phase 10 review — 2026-12-25

- Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work authorize before reads but load shared project data before filtering visible projects. Target central-first filtering and bounded registry-verified project DB fan-out with explicit completeness/watermarks.
- F26 Employee_Name fallback remains in executive/alert/workload aggregation; only proven globally stable Employee_ID may join people across projects.
- Unified digest calls public dashboard/alert/risk APIs and repeats active-workbook reads; target internal service composition with one typed context. Preserve server-side digest rebuild, request-key idempotency and UNKNOWN/no-blind-resend.
- Phase 10 read shares the CRUD mutation lock for a tested consistent snapshot; do not remove without a measured replacement consistency contract.
- Existing schedule-risk, digest-ledger and Phase 10 tests cover selected current behavior, not multi-DB registry/fan-out/provenance. No new finding; tests run 0; no source/test/live actions.


## 73. Phase 10 CRUD and module-report review — 2026-12-25

- Procurement/Financial save and delete paths authorize before identity lookup, use schema-aware physical adapters, enforce same-project/WBS scope and preserve audit compensation; deletes retain row values/formulas for recovery.
- Project module report export uses a closed module map, distinct view/export permissions before reads, Progress source permission and Assigned_Project_ID for Team Workload.
- Preserve these controls; move storage to verified PROJECT context and central audit/journal/outbox. Phase 10 lock remains an intentional tested snapshot consistency contract.
- Existing tests cover selected schema, permissions, CRUD compensation and formula restoration, not multi-DB registry/context/journal. No new finding; tests run 0; no source/test/live actions.


## 74. Project lifecycle and portfolio path review — 2026-12-25

- Project create checks Projects.create before lookup but remains Project → assignment → audit; no request-key idempotency, registry reservation or project DB provisioning (F07).
- Project update preserves field allowlist, WBS approval, rollback and baseline safeguards; target splits CENTRAL metadata from PROJECT execution and derived summary under a journaled Operation_ID.
- Project archive preserves child-WBS blocker and audit-backed restore status; target must inspect verified local DB and keep business status separate from registry lifecycle.
- Project Overview checks composite permissions before reads. Project Register and Portfolio still load shared project rows before visible-project filtering (F03). Client selector registry gate remains F29.
- Existing tests cover selected create/update/archive and projection behavior, not idempotent provisioning or bounded multi-DB fan-out. No new finding; tests run 0; no source/test/live actions.


## 75. WBS save authorization-order review — 2026-12-25

- F03 is reinforced by three save handlers: Module save reads Main_WBS_ID, Activity save reads Sub_WBS_ID and Task save reads Activity_ID before privileged WBS/schedule authorization.
- Target order: explicit Project_ID/action authorization → assignment → unique ACTIVE/current registry and provisioning journal → trusted PROJECT context → local lookup → ownership/parent validation.
- Preserve weight/reparent approval, hierarchy, dependency, schedule, measurement, compensation and partial-failure safeguards.
- Leaf Activity progress already checks privileged WBS edit/assignment before local execution-state reads; preserve and add registry/context.
- Existing WBS tests do not assert first-local-lookup ordering/registry for these save handlers. No new finding; tests run 0; no source/test/live actions.


## 76. Progress, workload and project-reference read review — 2026-12-25

- Progress/Weekly Report read checks Progress.view and WBS_Schedule source permission before reads; Weekly Reports remain conditionally visible and Team Member Progress Logs are submitter-scoped.
- Project reference names check authentication, assignment and composite source permissions before reads; Employee Directory checks Team_Workload.view before read.
- Team Workload still loads all shared Projects/workload rows before visible-project filtering and falls back to Employee_Name (F03/F26); Employee Directory deduplicates by display name (F27). Use stable Employee_ID only for cross-project joins.
- Preserve Assigned_Project_ID ownership and positive permission ordering; add verified PROJECT context/registry. Existing tests do not prove target multi-DB routing/fan-out/identity. No new finding; tests run 0; no source/test/live actions.


## 77. Digest trigger endpoint review — 2026-12-25

- Digest status checks privilege/Projects.view before reads and labels trigger inventory CURRENT_USER; preserve unknown-state semantics and never claim global absence from a user's trigger list.
- Trigger config replaces the trigger before cleanup and stores UID/config in Script Properties; target central PMO_Digest_Configurations and bounded central scheduler.
- Scheduled worker validates config/UID/recipients and uses digest ledger, but calls public builder and synthetic Administrator-shaped audit context. Target trusted internal job descriptor and per-project registry resolution.
- Preserve stale trigger no-op, idempotency and UNKNOWN/no-blind-resend. No trigger/email action executed; no new finding; tests run 0.


## 78. Presentation, escalation, snapshot and Project Controls review — 2026-12-25

- Presentation scope options authorize before ensure-tab; target read must not create schema. Generation keeps local payload and Script Properties provider config; public retrieval remains separate unauthenticated 32-hex raw-token active-workbook path (F08), to become 64-hex hash-only central index with expiry/revocation.
- Escalation parent/link writes remain separate and refresh via nested public getter; target typed CENTRAL/PROJECT contexts and durable journal/outbox.
- Snapshot same-key replay is a positive control; new capture currently ensures tab, appends/audits and refreshes via nested public getter. Target no ensure-on-read and local/central snapshot provenance.
- Project Controls save confirms F19 pre-authorization lookup; getter/delete authorize before lookup. Preserve validation and uncertain outcomes.
- Existing tests cover selected sanitization, idempotency, governance and validation, not target context/registry/journal. No new finding; tests run 0; no source/test/live actions.


## 79. Preliminary MDB03 exit-gate checkpoint — 2026-12-25

- Gates 1, 3, 4 and 8 are evidenced PASS: 81-name source/matrix reconciliation, 17-file storage inventory, MDB02 ownership alignment, and V8/zero-cost/branch governance.
- Gates 5 and 9 remain PARTIAL pending owner acceptance of the decision register and final tracking-document synchronization. Gate 2 is PASS for source-level semantic audit evidence; Gates 6 and 7 are PASS for documented disposition/mapping.
- Gate 10 is PENDING explicit owner acceptance. MDB03 remains In Progress — Design Only; do not begin MDB04.
- Current register: 29 findings (4 Critical, 14 High, 11 Medium). Existing tests: 35; tests run during MDB03: 0. No source/test/live changes.


## 80. Audit baseline reconciliation — 2026-12-25

Scope-audit Section 15 has been reconciled: initial source inventory and broad endpoint review are complete through Sections 16–71; 81-name reconciliation and 17-file storage inventory are complete. Remaining work is exactly the partial gates in Section 72, not the superseded initial inventory tasks. WP-MDB03 remains open.


## 81-endpoint evidence locator — 2026-12-25

Section 73 of the scope audit now maps every one of the 81 allowlisted API names to its detailed evidence sections and lists special routes outside the allowlist. This is an index only; semantic sign-off remains a partial exit gate.


## 81. Risk-to-test and explicit open-item register — 2026-12-25

- Scope-audit Section 74 maps every finding F01–F29 to relevant existing tests and exact future regression gaps.
- Gate 7 is now PASS for documentation/mapping only; tests run remain 0.
- Gate 6 is PASS as an explicit disposition requirement: all known defects/special routes are captured in F01–F29 and Sections 62–73.
- Gate 2 is PASS for source-level semantic audit evidence; F01–F29 remain open for remediation. Gates 5 and 9 remain PARTIAL; Gate 10 awaits explicit user acceptance.


## 82. Technical decision register prepared — 2026-12-25

- Scope-audit Section 75 converts the seven technical choices into recommended defaults DR-01–DR-07.
- One owner policy decision remains: DR-08, preserve existing 32-hex published presentation links through controlled hash migration or revoke/reissue.
- Employee_ID global uniqueness is evidence-gated; no Employee_Name fallback. V7 migration endpoint is to be retired/disabled under V8-only governance; WBS depth endpoint remains a fixed no-op compatibility route until callers are confirmed absent.
- Gate 2 is now PASS for source-level semantic evidence across all 81 allowlisted routes and special routes; defects remain open under F01–F29. Gates 1,3,4,6,7,8 PASS; Gates 5,9 PARTIAL; Gate 10 PENDING.


## 83. Authoritative current MDB03 status — 2026-12-25

Scope-audit Section 76 supersedes earlier interim gate summaries: Gates 1,2,3,4,6,7,8,9 PASS; Gate 5 PARTIAL pending owner acceptance of DR-01–DR-08; Gate 10 PENDING explicit WP-MDB03 exit acceptance. Current findings remain 29 (4 Critical, 14 High, 11 Medium). Tests run 0. No source/test/live operations; MDB04 not started.


## 84. WP-MDB03 owner decisions accepted — 2026-12-25

The user explicitly accepted DR-01–DR-07 and DR-08 Option A. Gate 5 is PASS. DR-08 means controlled preservation and hash migration of existing links, a bounded/versioned legacy verification transition, and 64-character high-entropy tokens with SHA-256 hash-only storage for new publications. Gate 10 remains pending explicit WP-MDB03 exit acceptance. Design only; no source/test/live changes. Findings: 29 (4 Critical, 14 High, 11 Medium); tests executed: 0; MDB04 not started.


## 85. Post-acceptance gate reconciliation — 2026-12-25

All seven tracking documents were re-fetched after update and contain the owner acceptance record. Current authoritative disposition: Gates 1–9 PASS; Gate 10 PENDING explicit formal WP-MDB03 exit acceptance. Findings remain 29 (4 Critical, 14 High, 11 Medium); tests executed: 0. No source/test/live operations; MDB04 not started.


## 86. WP-MDB03 formally closed — 2026-12-25

The user explicitly accepted WP-MDB03 (Target Architecture & Database Context/Access Layer Design) as complete and authorized closure. Scope-audit Section 79 is authoritative. Gates 1–10 PASS; WP-MDB03 is Closed / Accepted — Design Complete. DR-01–DR-07 and DR-08 Option A remain accepted. Findings F01–F29 remain downstream remediation requirements; tests executed during MDB03: 0. No source/test/live changes, runtime verification, migration, merge, deployment or cutover occurred or is authorized. WP-MDB04 is the next planned package and has not started.


## 87. WP-MDB03 formal closure and WP-MDB04 commencement — 2026-12-25

The owner explicitly accepted WP-MDB03 as complete and authorized closure. The final scope audit records Gates 1–10 PASS; DR-01–DR-07 and DR-08 Option A remain accepted. WP-MDB03 is Closed / Accepted — Design Complete. Findings F01–F29 remain downstream remediation requirements. Tests executed during MDB03: 0; no source/test/live changes or Apps Script/Drive/Sheets/browser runtime verification occurred.

WP-MDB04 — Provisioning & Initialization Design — has now started in design-only mode on this branch. Initial source review confirms DatabaseSchema.gs is V8 / 30 tabs / 469 headers; the existing full-schema template builder and active-workbook validator are not suitable for project-role initialization. Existing apiCreateProject still writes central Project/assignment/audit records sequentially and does not provision a project workbook. The target role manifests are CENTRAL 16/236 and PROJECT 22/386. Companion design artifacts:
- DOCUMENTATION/WP-MDB04_PROVISIONING_STATE_MACHINE.md
- DOCUMENTATION/WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md
- DOCUMENTATION/WP-MDB04_FAILURE_RECOVERY_AND_TEST_MATRIX.md
- DOCUMENTATION/WP-MDB04_DECISION_AND_RISK_REGISTER.md
- DOCUMENTATION/WP-MDB04_SCOPE_AND_EXIT_AUDIT.md

WP-MDB04 remains In Progress — Design Only. Tests run: 0. Source/test files changed: 0. Live Sheets/Drive/Script Properties/triggers/email/deployment operations: 0. Exact manifest hashes and semantic key/reference policy remain to be frozen; actual Drive ownership/ACL behavior remains Not Tested. No implementation, migration, repair, live database operation, merge, deployment, cutover or production use is authorized.


## 88. WP-MDB04 canonical manifest and activation-order checkpoint — 2026-12-25

The PROJECT and CENTRAL role manifests now have canonical tab order, requiredness and recorded structural SHA-256 values in `WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`:
- CENTRAL / `PMS_CENTRAL_V1`: 16 tabs / 236 headers; hash `3563d8778e309495439cb1a9a3b8e6657b7e036270708623a6ab83dc1a10c6d8`.
- PROJECT / `PMS_PROJECT_V1`: 22 tabs / 386 headers; hash `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6`.

The hashes use the V8 header arrays from DatabaseSchema.gs blob `a754afc5e355cfe349435f63f6d9601c57669826`, the accepted MDB02 extensions, fixed tab order and required=true. The hash routine was checked against the standard SHA-256 `abc` vector. MDB07 must independently reproduce the values in code/tests; this is not live workbook evidence.

The V8 primary-key map and project-local/CENTRAL reference rules are now documented. The provisioning state machine also specifies the final activation write order to avoid a registry/journal circular dependency: registry ACTIVE/ACTIVATING, journal terminal success, registry Last_Operation_Status SUCCEEDED, then fresh read-back of the complete activation predicate.

WP-MDB04 remains In Progress — Design Only. Remaining design work: semantic reference/requiredness cross-review, initializer/verifier completeness, Drive ACL evidence boundary, failure injection coverage and final exit audit. Tests run 0; no source/test/live operations.



## 89. WP-MDB04 cross-review checkpoint — 2026-12-25

Verified isolated branch HEAD before this checkpoint: `ecf8b9986b8077a1a5b229640a0a48befd431289`. Work remains exclusively on `pms-multidb/project-isolated-databases`; the modernization branch remains read-only.

Design review completed:
- V8 role allocation reconciles to 30 unique source tabs / 469 ordered headers after accounting for the intentional Escalations and PMO_Snapshots role-scoped overlaps.
- The 30 source-defined primary-key declarations align with the CENTRAL/PROJECT role allocation; project-local Project_ID, WBS, dependency, workload, report and outbox reference boundaries were cross-reviewed.
- The effective ACTIVE predicate and fresh registry/journal checks align with accepted MDB03 DR-01–DR-07. No initial authoritative-status cache; no Project_Assignments-to-Drive-sharing assumption.
- A journal-order inconsistency was found and corrected: `PROJECT_METADATA_WRITTEN` now follows metadata flush/read-back and precedes `PROJECT_MANIFEST_INITIALIZED`, which represents complete 22-tab/header/metadata read-back.

Updated WP-MDB04 documents: scope/exit audit, provisioning state machine, role manifest/initializer spec, failure/recovery/test matrix and decision/risk register. The checkpoint is design evidence only.

**Current status:** WP-MDB01/02/03 Closed / Accepted; WP-MDB04 In Progress — Design Only; WP-MDB05–08 and PG-01 Not Started. Remaining MDB04 work: detailed initializer/verifier completeness review, Drive ACL evidence boundary, full per-step failure-injection coverage, and final exit audit for explicit owner acceptance.

Source/test files changed: 0. Tests executed: 0. Live Sheets/Drive/Script Properties/triggers/email/deployment operations: 0. Migration/merge/cutover: not authorized. No production operation occurred.



## 90. WP-MDB04 initializer/verifier and failure-map checkpoint — 2026-12-25

The design was advanced without crossing the MDB04 design-only boundary:
- Added a cross-component provisioning sequence diagram and CENTRAL/PROJECT write-order map.
- Detailed the exact blank-new-workbook precondition, safe 22-tab initialization, metadata flush/read-back, and independent read-only verifier.
- Defined verifier checks for exact tab order/headers, frozen header rows, metadata identity/cardinality, empty business/outbox rows, forbidden central-only structures, manifest hash, registry/journal evidence and access boundary.
- Added a 17-step failure-injection map linking each journal step to its uncertain/failed boundary, operator state, recovery evidence and forbidden side effects.
- Kept actual Drive owner, effective deployment identity, inherited ACL, custodian visibility and file-move behavior Not Tested until MDB08.

The metadata/journal ordering correction remains in force: PROJECT_METADATA_WRITTEN precedes PROJECT_MANIFEST_INITIALIZED. No source/test files changed; no tests, Sheets/Drive operations, Script Property, permission, trigger, email or deployment actions were performed. WP-MDB04 remains In Progress — Design Only; final consistency review and explicit owner exit acceptance remain outstanding.


## 91. WP-MDB04 browser-disconnect recovery checkpoint — 2026-12-25

A design gap was identified between the owner-approved Save Project UX (reopen Project Register and see status after browser disconnect) and the earlier reliance on the browser retaining Request_Key/Operation_ID. The design now requires a read-only CENTRAL status read on Project Register load/refresh, deriving state from registry + journal and surfacing partial reservations from journal evidence even if the registry row is missing/uncertain.

Status output is limited to Project_ID, Operation_ID/reference, derived state, last completed step, safe timestamp and redacted operator detail. It does not expose Spreadsheet_ID/Drive markers/secrets and does not open PROJECT. Polling does not create or repair; retries/reconciliation reuse the original Request_Key/fingerprint/Operation_ID. Future MDB07 tests are specified. This is part of the existing Save Project workflow, not scope expansion.

WP-MDB04 remains In Progress — Design Only. No source/test changes or execution; no live operations.

## 92. WP-MDB04 API and initial-data reconciliation — 2026-12-25

The existing source entry points were mapped: `apiCreateProject(payload)` remains Save Project; `apiGetProjectRegisterData(filters)` is the CENTRAL-only Project Register status/read model after reload; `apiUpdateProject(...)` remains metadata-only and cannot provision/rebind. No new public API endpoint is required by the design. Current `apiCreateProjectLocked_()` is not the target provisioning service.

The MDB02 generic reference to required baseline/reference data was reconciled against current source/ownership evidence. No mandatory project-role seed row was identified; initial PROJECT data remains one metadata row, with business tabs and outbox header-only. Any newly discovered mandatory seed row must be evidenced and contract-versioned before implementation.

MDB04-01 through MDB04-09 now pass at design/specification level; MDB04-10 awaits explicit owner acceptance. This is not source/test implementation or runtime proof.



## 93. Project Register central-first read-model clarification — 2026-12-25

Source inspection confirmed `apiGetProjectRegisterData(filters)` also produces the existing WBS progress projection. Its target is therefore CENTRAL-first, not universally CENTRAL-only: authorize/filter Projects in CENTRAL, derive provisioning status from registry/journal, and only then resolve/read ACTIVE + currently verified project databases for progress after the MDB03 permission-before-resolution gate. PENDING/FAILED/UNKNOWN/partial reservations remain CENTRAL-only and their PROJECT workbook must not be opened. No active-workbook fallback or client Spreadsheet_ID.

This qualification preserves existing Project Register behavior while ensuring pending-save reload/status recovery is safe. No source/test changes or tests.


## 94. Partial-reservation status visibility — 2026-12-25

Project Register status recovery must include a separate actor-scoped pending-operation collection from CENTRAL. This allows the initiating creator to see a journaled operation even if the Projects row, creator assignment or registry row is missing/uncertain. It must not require a complete record chain, expose another user's operation, expose Spreadsheet_ID/Drive markers, or open the non-active PROJECT workbook. This is a design contract for the existing Project Register workflow, not a new public API.


## 95. WP-MDB04 formal exit audit prepared — 2026-12-25

The formal exit audit is now available at `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. MDB04-01 through MDB04-09 pass at design/specification level; MDB04-10 is pending explicit owner review and acceptance. The audit records runtime/ACL/browser behavior as Not Tested and does not authorize MDB07 implementation, MDB08 runtime operations, migration, merge, deployment, cutover or production use.

**Current WP-MDB04 state:** In Progress — Design Only / Exit Audit Prepared — Owner Decision Pending.


## 96. WP-MDB04 owner acceptance and closure — 2026-12-25

**Status:** Closed / Accepted — Design Complete. The owner formally accepted the WP-MDB04 design package and directed closure. MDB04-01 through MDB04-10 are satisfied for design closure. The authoritative exit decision is in `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`.

**Closure limits:** No source/test implementation or execution; no live Sheets/Drive operations; no data migration, merge, deployment, cutover or production use. Drive identity/ACL, browser and runtime behavior remain Not Tested.

**Next permitted package:** WP-MDB05 Existing Data Migration Design, design-only. It remains Not Started until opened. No test-copy data movement or migration execution is authorized; these require separate explicit approval.


## 97. WP-MDB05 opened — design-only baseline (2026-12-25)

**Status:** In Progress — Design Only. The owner continued the workstream after MDB04 acceptance; this opens MDB05 design work only and does not authorize migration execution.

**Current branch:** pms-multidb/project-isolated-databases. Prior verified HEAD before the MDB05 documentation commits: 623c7f5e5b426b9811fe68c43b2b7260ccb7f977 (branch compared identical to this SHA at session start). Latest design baseline before this status update: 8e117af27994e15e6e5b3e2b67504180726a8321.

**New deliverables:**
- DOCUMENTATION/WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
- DOCUMENTATION/WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
- DOCUMENTATION/WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
- DOCUMENTATION/WP-MDB05_DECISION_AND_RISK_REGISTER.md

**Established:** source/target table dispositions based on accepted MDB02/MDB04 contracts; Team_Workload partition by Assigned_Project_ID; explicit split for Escalations and PMO_Snapshots; source-only retention for Roles and Import_Export_History; exact identity preservation; cross-database tuple identity; conservative legacy audit attribution; measurable row/key/checksum/reference/history reconciliation; staged recovery and rollback boundaries.

**Not established:** actual live row counts, project volumes, data anomalies, formula/value patterns, source backup integrity, live target binding/ACL, runtime behavior or migration correctness. No live data or workbook was inspected. No tests or migration rehearsal were run.

**Safety confirmation:** no SOURCE_CODE or tests changed; no live Sheets/Drive/Script Properties/triggers/email/deployment operations; no row movement or source modification; no merge, deployment, cutover or production use.

**Next bounded action:** perform cross-artifact consistency review against MDB02–MDB04 and source evidence; refine mapping exceptions and the migration run/recovery contract; then prepare the MDB05 exit audit. Any actual read-only source profiling, backup verification, test-copy rehearsal or data movement requires its own explicit authorization and environment boundary.


## 98. MDB05 static workbook sample inspection — 2026-12-25

A previously uploaded Library artifact, CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx, was located and inspected offline. It is a static Excel copy, not a live Google Sheets inspection and not yet confirmed as the authoritative migration source.

**Observed structure:** 32 visible tabs; 30 application tabs / 469 headers; two workbook-only tabs (Roles and Import_Export_History) / 16 additional headers. The sample contains 572 non-empty application data rows, three Projects rows, six Roles rows and zero Import_Export_History rows. No formulas, merged ranges or protected worksheets were found in the Excel artifact; three sheets contain data validations. Live Sheets protections, named ranges, sharing and ACL remain unverified.

**Migration blockers found in the sample:**
- Audit_Logs has two duplicated Audit_ID groups; neither pair is exact. AUD-00008 differs by one second in Timestamp; AUD-00032 differs in Updated_Value JSON boolean representation. No deduplication, normalization or repair performed.
- Progress_Updates has 14 rows whose Activity_ID points to a Task primary key in a different Project_ID. Source Code.gs import-preflight logic confirms Activity_ID is validated against Task.Activity_ID and same-project ownership. Two additional rows have blank Activity_ID.
- Other tested checks passed for Activity→Module, Task→Module/Activity, Project_Assignments user/project, Team_Workload Assigned_Project_ID/WBS and selected project-control WBS references. This is a bounded sample profile, not full integrity acceptance.

**Disposition:** All exceptions remain in source and must be included in the future migration exception ledger. Do not reassign IDs/project ownership, deduplicate audit rows or repair data during migration design. Confirm the sample's freshness and authoritative status before using its counts as a control-total baseline. No source data was changed or moved; no tests or migration rehearsal were run.


## 99. MDB05 field-level mapping and exception review — 2026-12-25

**New artifacts:**
- DOCUMENTATION/WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
- DOCUMENTATION/WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md

The field-level mapping now covers all 30 V8 source tables, exact source primary keys, target role and row selectors, exact-field preservation defaults, central extensions, new infrastructure records and special mixed-scope/token/history handling. The static profile applies the source primary-key map in SOURCE_CODE/DatabaseIntegrityVerification.gs to 572 non-empty application rows in the uploaded XLSX sample.

**Corrected/expanded sample findings:**
- Two duplicate Audit_ID groups; neither pair is exact. AUD-00008 differs by one second in Timestamp. AUD-00032 differs in Updated_Value JSON boolean representation (native false versus text FALSE).
- Fourteen Approved Progress_Updates rows (LOG-0003–LOG-0015 and LOG-0018) have Project_ID PRJ-BSCS but reference Task records in PRJ-BFHB/PRJ-LFSCS and conflict with the Task's Module/Activity parent chain.
- LOG-0019 has blank Activity_ID but is a valid rejected Activity-only historical log: its Activity has no active Tasks. LOG-0020 is a rejected Module-only historical row, which the current progress-log API does not permit as a new progress-log scope.
- Approvals row 2 has a native Excel date value in Approval_ID; the key type/meaning requires disposition before loading.
- Three published Client_Presentations rows contain 32-hex legacy Share_Token values; tokens were not printed. A verified hash-only central publication index is required to preserve accepted legacy link behavior.

**Mapping remains Partial:** PMO_Snapshots legacy portfolio discriminator, duplicate Audit_ID representation, progress exception disposition, Approval_ID type mapping, first central Projects projection and source snapshot freshness remain open. No live Sheets source was inspected, no data was changed or moved, and no tests or rehearsal were run.


## 100. MDB05 cross-review — legacy Roles resolver clarification — 2026-12-25

A potential inconsistency in the accepted MDB01 ownership matrix was rechecked against current source. resolvePhase12TabName_('roles') returns DB_CONFIG.TABS.ROLE_PERMISSIONS / Role_Permissions. apiGetRoleAccessAdminData() therefore reads the active Role_Permissions application tab, not the workbook-only legacy Roles tab. The MDB01 matrix's earlier wording was ambiguous and has been corrected with a superseding Section 15 clarification. This supports the accepted MDB02/MDB04 exclusion of workbook-only Roles from active manifests. No source change or test was made.


## 101. MDB05 conservative exception disposition design — 2026-12-25

The static sample exception ledger now includes recommended, non-executed dispositions. If the sample is confirmed authoritative: retain/quarantine both duplicate Audit_ID pairs until a unique legacy identity policy is approved; retain/quarantine fourteen Approved cross-project Progress_Updates rows from active roll-up; migrate LOG-0019 unchanged as valid Activity-only history; retain/quarantine rejected Module-only LOG-0020; retain/quarantine the date-typed Approval_ID pending proof; migrate three published decks only after trusted token/deck binding and hash-only central index creation; migrate seven Weekly_Reports unchanged. This is design guidance only. The workbook remains unconfirmed as the authoritative source and no data movement occurred.

The reconciliation plan now uses a migration-only Source_Row_Identity and multiplicity-aware accounting to avoid losing duplicate-key rows. No schema, source or test code was changed; no tests or live operations were performed.


## 102. MDB05 scope/value transformation cross-review — 2026-12-25

The PMO_Snapshots partition rule is now defined from the accepted MDB01 scope contract: Project_ID=PORTFOLIO routes centrally; a canonical real Project_ID routes to that project's PROJECT database; blank/unknown/conflicting scope is quarantined. The sample has zero PMO_Snapshots rows, so the selector is not empirically exercised.

Additional sample value profiling: all populated Client_Presentations Selected_WBS_JSON and Deck_JSON fields parse as JSON; all populated Audit_Logs Previous_Value and Updated_Value fields parse as JSON; both Project_Baselines Snapshot_JSON fields are blank. The AUD-00032 duplicate still differs semantically at serialized value level despite both JSON values parsing. Three data-validation rules exist across two worksheets (Projects and Schedule_Dependencies). No formulas, merged ranges or protected worksheets were found in the XLSX sample. These observations are static-file evidence only; semantic fixtures and live Sheets behavior remain Not Tested.


## 103. MDB05 existing-project bootstrap sequence — 2026-12-25

The migration plan now explicitly prevents accidental creation of duplicate projects. Existing-project migration preserves the canonical central Projects row and Project_ID, reserves a new Project_Database_ID/Operation_ID in CENTRAL, creates one PROJECT workbook using the accepted MDB04 role manifest/initializer/verifier, writes one Project_Database_Metadata binding row, migrates only eligible project-owned data, performs read-back reconciliation, and activates only after the accepted lifecycle/data-integrity gates. It must not call the ordinary Save Project path in a way that generates a new Project_ID, duplicate Projects row or creator assignment. This sequence is design-only; no Drive file, test database or data movement was performed.


## 104. MDB05 source-validation gap — legacy progress import preflight — 2026-12-25

A static source review found that apiSaveProgressLogLocked_ enforces same-project Task ownership and exact Task → Activity → Module parent scope for new progress logs. The inspected restore/import preflight progress-specific block resolves Activity_ID to Task (or Sub_WBS_ID to Activity) for measurement checks, but does not visibly enforce the progress row's Project_ID and WBS parent chain against that target for legacy rows. The fourteen Approved cross-project sample rows therefore require an independent migration-specific validator; do not assume existing import preflight catches them. Recorded in the sample exception ledger, field-level mapping and risk register. No source code or tests were changed/run.


## 105. MDB05 source-backed CENTRAL progress projection — 2026-12-25

Static review of current source identified `buildProjectWbsProgressProjection_()` in SOURCE_CODE/Database.gs and `calculateProjectProgressSummaryFromProjection_()` / `getProjectRollupWeight_()` in SOURCE_CODE/ProgressMeasurement.gs. The field-level mapping now specifies a deterministic read-only CENTRAL summary contract: same-project active Module → Activity → Task parent validation; configured manual/technical/legacy weights; quantity/duration fallbacks; Task effective measurement; Activity/Module childless behavior; two-decimal intermediate/final precision; orphan count and unavailable/degraded handling. The persisted recalculation engine is explicitly not to be run as a migration shortcut because it writes roll-ups back to the project workbook.

This closes the algorithm-definition portion of the CENTRAL summary dependency only. Source watermark, completeness/provenance integration, fixture parity and live project data remain unverified. Project_Health is a separately stored source field, not calculated by the progress summary; existing-project preservation policy remains to be reconciled with MDB04's new-project initial-state rule. PMO_Snapshots selector is already defined from MDB01 but has zero sample rows. No source/test changes or tests were made; no live operation or data movement occurred.


## 106. MDB05 Project_Health metadata disposition — 2026-12-25

Source inspection confirms Project_Health is a separately stored Projects metadata field: the existing project update API accepts it and portfolio views read/filter it; the WBS progress summary does not calculate it. MDB05 mapping now preserves existing Project_Health exactly (including blank/null distinction) and prohibits deriving it from progress. MDB04's accepted blank initial state for newly provisioned projects remains unchanged; later values must use an authorized business update. This closes the mapping-policy ambiguity at design level. No source code or data changed.


## 107. MDB05 Project_Health architecture conflict — 2026-12-25

A further cross-review found that the earlier MDB05 recommendation to preserve Project_Health as central metadata conflicts with accepted MDB02 ADR Section 19.11, which classifies target Project_Health as a derived read-model refreshed from the owning PROJECT database. Current V8 source accepts/stores/filters Project_Health but no derivation function was located. The earlier preservation-as-target-metadata recommendation is superseded. Preserve legacy values only in verified source-retention evidence; do not publish them as verified target health or invent a calculation. New open dependency MDB05-O10 requires an evidence-backed health derivation/source contract. This is a design blocker for complete Projects-field mapping. No source or data change.


## 108. MDB05 summary completeness enum alignment — 2026-12-25

The field-level mapping now uses the exact accepted MDB02 ADR Section 19.11 summary completeness values: CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA. Source progress quality (VALID/DEGRADED/UNAVAILABLE) remains a separate diagnostic and must map only through a versioned rule. No new enum is introduced. The Project_Health conflict remains open as MDB05-O10; preserve its legacy value in source-retention evidence only until an approved derived health contract exists.


## 109. MDB05 exact summary status and health contract — 2026-12-25

The CENTRAL summary completeness field is aligned with the accepted MDB02 values CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA. The source's Progress_Data_Quality remains separate and any mapping must be versioned.

The prior Project_Health-as-metadata migration recommendation is superseded by accepted MDB02 ADR Section 19.11, which requires a derived read-model. V8 stores/updates/filters Project_Health but no derivation function was located. MDB05-O10 remains open; retain legacy values in source evidence only and do not publish as derived target health until an approved contract exists.


## MDB05 owner decisions and schema supersession — 2026-12-25

The owner has confirmed CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx is a downloaded sample of the updated Google Sheets database and accepted it as the static design reference. The native live source identity, freshness and exact execution snapshot remain to be verified.

Duplicate Audit_ID groups and fourteen approved cross-project Progress_Updates references are attributed by the owner to manual deletion/edit activity. The owner states backend programming should be working normally; no backend defect is assigned and no code change is planned from these sample observations. This explanation is owner-reported and not independently proven. All affected rows must be preserved unchanged; no deduplication, normalization, key rewrite, reassignment, re-parenting or replay. Exact live snapshot checks and safe target disposition remain required.

The owner selected replacement-key migration for the single date-typed Approval_ID. Preserve the source cell as-is and map to a deterministic next-unused APR-#### target key, with full snapshot key scan and Source_Row_Identity binding. APR-0001 is only the sample candidate.

The owner directed complete Client Presentation retirement. New target V9/V2 manifests exclude PROJECT Client_Presentations and CENTRAL Client_Presentation_Publications; retire Client_Presentation_Export and presentation APIs/routes/UI/Presentation.html/feature-only configuration in the later implementation package. The Client role and its PPCS read-only grants remain unchanged. Three sample legacy decks/tokens are source-only retained and not hashed/migrated. See WP-MDB05_CLIENT_PRESENTATION_RETIREMENT_CHANGE.md. This supersedes MDB02/04 V1 presentation-specific decisions only.

New active contracts: V9 source schema 29 tabs / 456 ordered headers; CENTRAL V2 15 tabs / 222 headers (hash e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7); PROJECT V2 21 tabs / 373 headers (hash 984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51). Hash values were recomputed and prior V1 hashes reproduced as a check; MDB07 must independently reproduce and test V2.

The owner authorized a proposed Project_Health algorithm. PPC_HEALTH_V1 is a rules-based multi-dimensional RAG model. It is not yet approved for implementation; dimensions, 5%/10% starting tolerances, baselines, applicability and evidence-freshness gates require owner review. Legacy stored health values are kept in the source-retention archive, not copied as calculated target health.

The owner selected a controlled source write-freeze plus verified retention-copy strategy. This is a future execution design choice only. No live source access, backup creation/verification, write freeze, data movement, tests, source code changes, merge or deployment occurred.


## 110. MDB05 owner directions, target retirement and design verification checkpoint — 2026-12-25

Repository branch `pms-multidb/project-isolated-databases` verified at HEAD `9869aea488d2635ec394ff3abe6311aeb0b5fe45`.

The owner-confirmed sample, owner-reported manual-deletion explanation for duplicate Audit_ID/cross-project progress exceptions, target-only Approval_ID replacement, complete Client Presentation retirement, Client role retention, PPC_HEALTH_V1 proposal and controlled write-freeze/verified-retention strategy are documented. New active target baseline is V9 / CENTRAL V2 / PROJECT V2 with 29/456, 15/222 and 21/373 tab/header counts respectively and V2 hashes in the owner decision/change record. The presentation-only permission rows are excluded from target Role_Permissions by Module_Name; the Client role's PPCS grants stay unchanged.

The exact next-unused Approval_ID cannot be finalized from the static sample; APR-0001 is only a candidate pending full snapshot scan. PPC_HEALTH_V1 thresholds/baseline/applicability/freshness rules need owner acceptance before code. Live source identity/cut-off, backup and controlled freeze remain unverified/not performed.

Compare from prior design checkpoint 8f95f5cf7b54eb9ed70e4ae3d611760da5201b6b: 70 commits ahead / 0 behind; 18 changed files, all documentation. No application source/test/workflow changes, no tests, no live DB operations, no data movement, no rehearsal, no merge/deployment/cutover. WP-MDB05 remains Design Only.


## 111. Final MDB05 documentation-only verification — 2026-12-25

**Verified HEAD:** `33e204ffeefc771e9e13ba3f46c9a977c98189e2` on `pms-multidb/project-isolated-databases`. Compare from `8f95f5cf7b54eb9ed70e4ae3d611760da5201b6b`: 77 commits ahead / 0 behind; 18 changed files, all within DOCUMENTATION/. No non-documentation files changed.

The final review added explicit data-coverage limits for PPC_HEALTH_V1 (baseline snapshots, quality inspection evidence, resource availability, and PV/EV/AC limitations), kept historical Audit_Logs presentation actions for audit lineage, and reconciled the Approval_ID replacement-key rule in the field mapping, migration matrix, sample ledger and identity rules.

This checkpoint is documentation-only. No source/test/manifest code, tests, live Sheets/Drive operations, write freeze, backup, data movement, migration rehearsal, merge, deployment or cutover occurred. WP-MDB05 remains In Progress — Design Only; package exit audit not started.

## 112. Owner approval of PPC_HEALTH_V1 — policy gate closed — 2026-12-25

The owner approved PPC_HEALTH_V1 as the starting PMO Project_Health policy, including 5%/10% default schedule-slippage and cost-overrun bands and the full documented controls for dimensions, severity precedence, hard stops, baseline precedence, applicability, source freshness and completeness. MDB05-O10 is closed at the owner-policy/design level. See WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md Section 12 and WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md Section 9.

The approved percentages are PMO starting defaults, not universal industry mandates; stricter formally approved project/contract/funding/milestone/compliance tolerances govern. Missing or stale mandatory evidence cannot produce On Track. Current health must use the same verified project source and watermark/as-of basis as the central summary. Known source-coverage limitations remain binding.

**Current WP status:** WP-MDB05 remains In Progress — Design Only; package exit audit has not passed and is not being closed by this policy decision. Exact live source identity/cut-off, verified source retention backup, full-snapshot exception accounting, transformation fixture evidence and migration rehearsal remain unverified/not authorized.

**Change boundary:** documentation only. No application source, tests, schema, workflow or permissions changed; no tests, live Sheets/Drive reads, freeze, backup, data movement, migration, rehearsal, merge, deployment or cutover were performed.

## 113. MDB05 formal design exit-gate audit prepared — 2026-12-25

**Audited design baseline:** `cd576c9ee49bd3ef7c6ccd1a6b1a80f17a94abfe` on `pms-multidb/project-isolated-databases`.  
**Audit artifact:** `DOCUMENTATION/WP-MDB05_EXIT_GATE_AUDIT.md`.  
**Audit decision:** **BLOCKED — pending whole-package owner acceptance.**

The audit assesses all design-scope acceptance criteria as specified: per-table/record disposition; source-to-target field mapping; exhaustive row disposition and multiplicity-aware reconciliation equations; identity/reference/history preservation; deterministic Approval_ID replacement rule; existing-project bootstrap on the V9/PROJECT V2 manifest; idempotency/UNKNOWN recovery; rollback boundaries; and future rehearsal assertions. It records the owner-approved PPC_HEALTH_V1 policy and Client Presentation retirement/V2 schema supersession.

The only outstanding MDB05 design closure gate is explicit owner acceptance of the complete migration design package. Individual decisions do not substitute for whole-package acceptance. Exact live source identity/cut-off, verified retention copy, full-snapshot exception and APR key scans, fixture comparison, implementation, tests, migration and runtime/rehearsal proof remain execution or later-WP evidence—not passed MDB05 design evidence.

**Programme status:** MDB05 remains In Progress — Design Only. MDB06 is not started pending MDB05 closure. No source/test/executable manifest/workflow changes, tests, live Sheets/Drive reads, freeze, backup, migration, merge, deployment or cutover occurred.

## 114. MDB05 owner acceptance; MDB06 opened — 2026-12-25

**WP-MDB05:** The owner explicitly accepted the complete migration design package on 2026-12-25. Formal audit `WP-MDB05_EXIT_GATE_AUDIT.md` is updated to **CLOSE / ACCEPTED — DESIGN COMPLETE**. The source remains authoritative. Live source snapshot/freeze/backup, migration, tests/rehearsal, merge, deployment and cutover were not performed or authorized by design acceptance.

**WP-MDB06:** Opened **In Progress — Design Only** on the same branch following the predecessor closure. Initial source-backed artifacts:
- `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md`
- `WP-MDB06_DECISION_AND_RISK_REGISTER.md`
- `WP-MDB06_SCOPE_AND_EXIT_AUDIT.md`

Initial design findings: CENTRAL-first user-scope filtering before PROJECT DB access; verified registry binding and module-specific permissions; visible partial/stale/unavailable coverage; no Employee_Name identity merge; one authorized context/read set per project request to avoid nested repeated reads. No new metrics/modules.

No application source, tests, executable schema manifests, workflows, live Sheets/Drive, triggers, cache, email, snapshots, permissions, deployment or production state were changed. No tests or performance measurements were run.


## 115. WP-MDB06 UI and access-contract reconciliation checkpoint — 2026-12-25

- Status remains **In Progress — Design Only**.
- Reconciled direct `SOURCE_CODE/index.html` consumers for all major portfolio/report/snapshot/digest APIs and recorded exact caller signatures and request-scope semantics in `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md` Section 12.
- Reconciled accepted MDB03 endpoint authorization matrix: central identity/assignment and page/module/action permissions precede registry resolution; ACTIVE/current verification and successful provisioning journal apply to every actor, including Administrator; no client Spreadsheet_ID; project IDs are scoped composite identities.
- Clarified that browser-selected Project_ID is only a requested business scope. It is not authorization evidence or a database selector.
- Reconfirmed role policy source remains CENTRAL Role_Permissions + active Project_Assignments; no new role grants or blanket module access are introduced.
- Clarified current summary freshness requires trusted source DB identity, manifest, watermark, as-of and calculation-version consistency. No universal age threshold/cache TTL or numeric fan-out cap is invented.
- Historical MDB03 V1 target counts are superseded by accepted MDB05 V9 / CENTRAL V2 / PROJECT V2 contracts.
- Remaining: nested internal/background call graph; Employee_ID global uniqueness proof; measured non-production fan-out/latency/row-volume; complete regression specification.
- Evidence: static branch source/document review only. No tests, source/schema/workflow changes, live Sheets/Drive operations, runtime/browser checks, triggers, email, snapshot capture or performance measurements.


## 116. WP-MDB06 nested service call-graph checkpoint — 2026-12-25

Static source review confirmed nested public API composition across digest, snapshots and escalations; dispatch ledger GET mutates stale PENDING entries to UNKNOWN; scheduled digest uses legacy Script Properties and an Administrator-shaped audit context; and digest text can collapse unavailable values into zero. Findings F06-07–F06-11 are recorded with controls in the MDB06 matrix and risk register. Finding count is now 11 open / 0 closed. No source/test changes, tests, live operations, trigger/email/snapshot execution or performance measurement occurred.


## 117. WP-MDB06 unified service and response contract checkpoint — 2026-12-25

Added matrix Section 14 and decisions D18–D24: one server-only request context; one verified per-project read snapshot reused across internal report services; stable source watermark and registry/manifest/provenance for CURRENT; a transient API coverage/response envelope; read-only GET semantics; distinct scheduled-service principal; and separation of request authorization failures from authorized source failures.

Coverage semantics and source-level partial failures are explicit. No new DB columns/tables/enums/KPIs. Google Sheets has no multi-workbook transaction, so before/after watermark validation is required and is not represented as atomic snapshot isolation. Remaining work: full regression traceability, exact watermark encoding verification, nested/scheduled caller completion, Employee_ID proof and separately authorized performance measurement. No tests, source changes or live operations.


## 118. WP-MDB06 regression traceability checkpoint — 2026-12-25

Added 28 regression specifications (MDB06-T01–T28) covering auth-before-open, assignment scope, registry/metadata verification, module gates, composite record identity, one-read reuse, stable/changed watermarks, partial coverage, null-vs-zero, schema/read-only behavior, snapshot idempotency, digest UNKNOWN/reconciliation, scheduled identity, data minimization, Employee_ID and performance measurement. Mapped existing tests for reuse; no tests run.

Opened F06-12 (snapshot GET can create/repair its tab/header) and F06-13 (Escalation GET uses a mutation lock). MDB06 now has 13 open / 0 closed findings. No implementation or live operations.


## 119. WP-MDB06 deterministic watermark checkpoint — 2026-12-25

Specified transient OUTBOX_WM_V1 in matrix Section 16 and decision D25: verified metadata identity/version/hash plus canonical SHA-256 of the complete ordered immutable outbox mutation envelope; excludes delivery-only fields and includes mutation state. CURRENT requires matching before/after watermarks, unchanged registry/manifest, valid required sources and no unresolved mutation event. No schema additions. Full scan cost is unmeasured; any optimization is MDB08-only after authorized non-production measurement. Watermark limitations for out-of-band edits and privileged rewrite are documented.


## 120. WP-MDB06 evidence-gate disposition — 2026-12-25

Employee_ID global uniqueness is NOT PROVEN/BLOCKED; no authorized complete live multi-database data audit was performed. No portfolio person-level utilization may merge by Employee_Name or claim complete identity coverage. MDB02 requires Event_Hash but does not freeze its exact algorithm/canonical serialization; OUTBOX_WM_V1 includes stored Event_Hash in its outer SHA-256 digest, while MDB07 must define/pin event writer-reader hash semantics. Both limitations are recorded; no live data or implementation was accessed.


## 121. WP-MDB06 UI RPC gateway checkpoint — 2026-12-25

Inspected the full index.html and Security.gs RPC path. The UI uses PMS_SERVER_RUN → apiDispatch with a closed PMS_API_ALLOWLIST_ and explicit login/logout exceptions. Static inventory: 77 identifier-referenced API methods plus 3 string-dispatched authentication methods (80 distinct UI RPC names), all accepted by the allowlist or explicit exceptions. Direct report consumers across all MDB06 surfaces are mapped. D26 requires server-defined method schemas, typed scope and request context; browser arguments cannot select storage or authority. Gateway authentication does not replace endpoint page/assignment/module/action/registry/manifest/lifecycle checks. Static only; no tests/browser run.


## 122. WP-MDB06 scheduled-job and side-effect lifecycle checkpoint — 2026-12-25

Static source review completed the scheduled digest, snapshot, escalation and dispatch-ledger lifecycle classification. The metric matrix Section 18 records entrypoint behavior, side-effect boundaries and MDB07 target controls.

- Scheduled digest status uses a current-user-visible trigger inventory; schedule save can partially complete across trigger creation, Script Properties persistence, old-trigger cleanup and audit. The worker validates trigger identity, builds a digest and dispatches email through the ledger. Its synthetic Administrator-shaped audit context is not an acceptable target principal.
- Snapshot history GET recomputes nested live metrics and can reach schema initialization/legacy migration; capture is a separate idempotent write with audit/compensation.
- Escalation GET holds a WBS mutation lock and recursively composes alert/schedule APIs; upsert remains an explicit multi-row write.
- Dispatch-ledger GET mutates stale PENDING rows to UNKNOWN; explicit reconciliation can commit before its audit write fails.
- Added MDB06-T29 for scheduled configuration partial-completion and trigger inventory failure cases; opened F06-14 for scheduler partial-commit/reconciliation risk.

**Current state:** MDB06 In Progress — Design Only; 14 open / 0 closed findings; T01–T29 specified, not run. No source/test/schema/workflow changes, test execution, live Sheets/Drive operations, trigger execution, email, snapshot capture, ledger reconciliation, browser/runtime checks, performance measurement, merge, deployment or migration occurred. Zero-cost policy maintained.


## 123. WP-MDB06 internal consistency audit checkpoint — 2026-12-25

Completed the cross-package consistency review against accepted MDB02, MDB03, MDB04 and owner-approved MDB05 contracts. Formal audit: `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md`.

- Confirmed the V9 / CENTRAL V2 / PROJECT V2 counts/hashes, ownership, central-first authorization, registry/manifest gates, five summary provenance fields, existing completeness statuses, PPC_HEALTH_V1, snapshot record ownership and digest dispatch UNKNOWN behavior.
- Corrected T29 to test the accepted MDB02 single bounded global scheduler and CENTRAL PMO_Digest_Configurations; no per-project triggers. Script Properties remain limited to global trigger identity/cursor/lock metadata. Existing Config_Status / Config_Error_Code represent configuration state.
- Acceptance criteria: metric/source mapping PASS; authorization-before-open PASS; unavailable/partial coverage PASS; test specification PASS (T01–T29, not run); fan-out strategy PARTIAL pending separately authorized MDB08 measurement; owner acceptance PENDING.
- Employee_ID global uniqueness remains NOT PROVEN/BLOCKED. Event_Hash writer/reader canonicalization remains an MDB07 prerequisite. Numeric fan-out/row-volume limits remain unmeasured.

**Audit decision: HOLD — internal consistency review complete; owner acceptance pending.** MDB06 remains In Progress — Design Only; F06-01–F06-14 remain 14 open / 0 closed. No source/test/schema/workflow changes, tests, live Sheets/Drive operations, trigger execution, email, snapshot capture, ledger reconciliation, runtime/browser checks, performance measurement, migration, merge or deployment occurred. Zero-cost policy maintained.

## 124. WP-MDB06 owner acceptance and formal closure — 2026-12-26


**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.


## 125. WP-MDB07 opened; MDB07-01 role-manifest implementation checkpoint — 2026-12-26

The owner instructed continuation following formal MDB06 acceptance. WP-MDB07 is now **In Progress — Controlled Source/Mock Implementation** on the existing `pms-multidb/project-isolated-databases` branch. The bounded package scope is recorded in `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md`; increment sequencing is in `WP-MDB07_IMPLEMENTATION_MATRIX.md`.

**MDB07-01 artifacts added:**
- `SOURCE_CODE/MultiDatabaseManifest.gs` — pure V9 CENTRAL/PROJECT role-manifest builder, canonical SHA-256 calculation and fail-closed structural/hash validation.
- `tests/multi_database_manifest.test.js` — Node regression specifications for approved totals/hashes, retired table exclusion, role-specific PMO_Snapshots headers, defensive copies, canonical hash sensitivity and schema drift failure.
- `DOCUMENTATION/WP-MDB07_IMPLEMENTATION_MATRIX.md` — bounded implementation sequence and increment evidence register.

The accepted manifest constants are CENTRAL V2 = 15 tabs / 222 headers / `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`; PROJECT V2 = 21 tabs / 373 headers / `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. The V8 `DatabaseSchema.gs` source was not changed. Both role manifests exclude Client Presentation tables; Client role access is not changed.

**Evidence status:** regression test source authored; tests NOT RUN. GitHub Actions were not triggered. Static source/schema review only. No live Sheets/Drive operations, provisioning, trigger/email/snapshot/ledger action, runtime/browser verification, benchmark, migration, merge, deployment or cutover occurred. Existing legacy V7/462 test assertions against current V8/469 source remain separately identified for test-contract reconciliation; they are not treated as V9 manifest evidence.

**Current increment:** MDB07-01 is implemented at source/test-authoring level and awaits executable regression verification before being marked complete. Next: verify/execute the test at an identified repository head, correct any deterministic failures, then freeze the Event_Hash canonicalization decision in MDB07-02. Do not start broader context/resolver or provisioning conversions until the first increment's regression evidence is established.


## 126. MDB07-01 isolated mock execution — 2026-12-26

Executed the actual checked-in V8 schema and new role-manifest source together in an isolated V8 compatibility harness using a mocked Apps Script Utilities SHA-256 service.

- SHA-256 `abc` known vector: PASS.
- CENTRAL V2: 15 tabs / 222 headers, approved hash reproduced, validator PASS.
- PROJECT V2: 21 tabs / 373 headers, approved hash reproduced, validator PASS.
- PROJECT/CENTRAL PMO_Snapshots: 14/18 headers respectively.
- Retired Client Presentation tables absent; changed contract version rejected.
- Executable source scan: 0 calls to SpreadsheetApp, DriveApp, PropertiesService, CacheService, LockService or UrlFetchApp.

This is focused mock execution, not native Node test-runner evidence or Apps Script runtime verification. `tests/multi_database_manifest.test.js` remains NOT RUN; Actions were not triggered. MDB07-01 remains open until native regression execution and exact-head review. No live operations occurred.


## 127. MDB07-02 Event_Hash canonicalization and vector checkpoint — 2026-12-26

Added `SOURCE_CODE/ProjectEventIntegrity.gs`, `tests/project_event_integrity.test.js` and formal decision `WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md`.

- Selected `PMS_EVENT_SHA256_V1`: lowercase SHA-256 of UTF-8 canonical JSON over the 15 ordered immutable event-envelope fields.
- Frozen strict strings/IDs, positive safe-integer Event_Sequence, UTC ISO timestamp to milliseconds, NFC normalization, lowercased optional Actor_Email, sorted nested object keys, preserved array order, null/blank snapshot representation, finite numeric values and lowercase 64-hex digest.
- Mutation/delivery lifecycle fields are excluded from Event_Hash. Mutation_Status remains an input to the distinct MDB06 OUTBOX_WM_V1 outer digest.
- Added a shared canonicalizer/hash/verifier and event-set validator; no persisted schema/header/status changes.
- All eight checked-in Event_Hash test cases passed in an isolated V8 compatibility harness with mocked Node/Apps Script APIs. Base and Unicode test vectors are pinned; hash tamper, malformed input, duplicate IDs/sequences, NFC key collisions and `__proto__` safety are covered.

Native Node execution was not possible because the container could not resolve github.com to obtain an exact repository checkout; GitHub Actions were not triggered. This is compatibility/mock evidence, not native Node or Apps Script runtime proof. The helper is not yet wired into a project mutation writer, central event ingestion or the portfolio watermark reader. Future writer and reader code must call the same helper. No live Google resources were accessed.


## 128. MDB07-03 trusted configuration and typed contexts — 2026-12-26

Added `SOURCE_CODE/MultiDatabaseContext.gs`, `tests/multi_database_context.test.js` and decision record `WP-MDB07_CONTEXT_PRIMITIVES_DECISION.md`.

- `PMS_CENTRAL_SPREADSHEET_ID` is the only source of central workbook identity in the new resolver; malformed/missing values fail before openById.
- CENTRAL resolver validates exact V9/CENTRAL V2 physical tabs and ordered headers without creating or repairing anything.
- Context objects are frozen, privately branded and non-enumerable so Spreadsheet handles and identifiers are not serialized into API responses.
- PROJECT factory requires ACTIVE/VERIFIED/SUCCEEDED registry state, exact V9/PROJECT V2 registry/metadata binding, matching spreadsheet ID, terminal provisioning journal record and same-project authorization evidence.
- Provisioning_Operation_ID remains distinct from Last_Operation_ID; later successful operations may advance the latest-operation pointer.
- All ten checked-in context tests passed in isolated compatibility harness.

Limitations remain: no central-only identity/assignment reader or Project resolver has been implemented; no current endpoint has been routed through these contexts; PROJECT factory relies on its trusted caller to have performed authorization before opening the workbook. Native Node runner and Apps Script runtime were not executed. No live property/workbook/Drive/permission operation occurred.


## 129. MDB07-04 CENTRAL authorization and registry resolver implementation — 2026-12-26

Added `SOURCE_CODE/MultiDatabaseAuthorization.gs` and `tests/multi_database_authorization.test.js`; strengthened branded authorization proof in `MultiDatabaseContext.gs`.

The server-side resolver reads identity/session/role permission/assignment only through a branded CENTRAL context. For non-Administrators it enforces module/action permission and canonical active assignment before registry lookup. It then requires one central Project and registry row, globally unique Project_Database_ID / Spreadsheet_ID / Provisioning_Operation_ID, ACTIVE/VERIFIED/SUCCEEDED registry state, exact V9/PROJECT V2 contract/hash, valid verification time, consistent append-only provisioning journal evidence, and a single exact local metadata binding. Only then does it open the server-stored Spreadsheet_ID. Caller-supplied spreadsheet arguments are not accepted.

Compatibility corrections: use existing `hashToken_()`; User_ID is canonical when present and email is a legacy fallback only when User_ID is blank; Assignment_Status overrides Is_Active; Last_Operation_ID remains distinct from Provisioning_Operation_ID; Administrator does not bypass registry state; failed CENTRAL assignment reads remain unavailable, not empty.

The final test fixtures were aligned to the journal contract and added negative cases for reused provisioning-operation bindings and canonical assignment precedence. **Final full-suite verification is pending at the exact current HEAD.** Earlier mock checks were against an earlier resolver revision and are not used to claim final pass. Native Node / Apps Script runtime not run; Actions were not triggered. No live properties, spreadsheet, Drive or permissions were touched. No existing endpoint or generic CRUD path has been converted.


## 130. MDB07-04 resolver hardening and final verification gate — 2026-12-26

Further hardening aligned the resolver with the legacy authentication/assignment contracts and strengthened multi-database binding integrity. The new auth helper delegates to `hashToken_()`; a populated User_ID is authoritative and email is fallback only for a blank User_ID; Assignment_Status overrides Is_Active. The registry is globally unique by Project_ID / Project_Database_ID / Spreadsheet_ID / Provisioning_Operation_ID and the matching central Projects row must be unique. Provisioning journal evidence now requires a consistent operation type, request key and fingerprint, with activation and terminal records bound to the same database/file. Activation retries remain append-only and non-destructive.

The PROJECT context factory requires branded authorization evidence and a complete latest-operation ID, while retaining the distinction between latest-operation and original provisioning-operation IDs. Regression fixtures were expanded for these rules.

**Current disposition:** MDB07-04 implementation and test source are in the branch, but final full-suite pass is not recorded after the latest changes. Do not claim the resolver increment complete yet. Native Node and Apps Script runtime are not tested. No GitHub Actions or live Google resource operations were performed.


## 131. MDB07-04 verification and MDB07-05 read-only endpoint pilot — 2026-12-26

The final active-branch compatibility test run passed all 46 checked-in cases across five suites:

- Role manifest: 7/7
- Event_Hash canonicalization: 9/9
- CENTRAL/PROJECT context primitives: 11/11
- CENTRAL authorization and PROJECT registry resolver: 13/13
- Read-only endpoint pilot: 6/6

Converted the existing `apiGetProjectEmployeeDirectory(projectId)` in `SOURCE_CODE/Code.gs`. The endpoint now resolves CENTRAL authentication and `Team_Workload.view` authorization, obtains the exact PROJECT context from the registry resolver, validates that context and reads only its project-local `Team_Workload` table. The UI caller in `index.html` remains unchanged and the return shape remains `{ success, employees }`.

The endpoint's two-project collision test uses identical `Assignment_ID` and `Employee_ID` values in separate PROJECT databases and verifies that each request returns only the local employee data. Other tests cover authorization-before-read, missing Project_ID, ignored extra client storage arguments and absence of the legacy generic table reader in the endpoint.

Verification limitation: these 46 cases were run as checked-in test source in an isolated V8 compatibility harness with mocked Node and Apps Script services. Native Node, Google Apps Script runtime, browser behavior and live Sheets/Drive remain NOT TESTED. GitHub Actions were not triggered.

Transition caveat: the existing global `apiDispatch` and direct-call wrapper still perform the legacy auth pre-check before the new endpoint body. This single-service pilot does not claim that the global gateway has been migrated. No live property, spreadsheet, permission, Drive object, migration, deployment, merge or cutover occurred.


## 132. MDB07-05B Gantt/baseline read-only pilot and progress-evidence context — 2026-12-26

Converted `apiGetGanttAndBaselines(projectId)` in `SOURCE_CODE/Code.gs` to use CENTRAL authentication and the server-selected `Gantt_Chart.view` PROJECT context. CENTRAL `Projects` remains central-owned; schedule and WBS data is read through the PROJECT context from `Module`, `Activity`, `Task`, `Progress_Updates`, `Schedule_Dependencies` and `Project_Baselines`.

The hidden milestone evidence lookup was made context-aware in `SOURCE_CODE/Database.gs`: `hasApprovedProgressEvidenceForTask_`, `getEffectiveTaskActualProgress_` and `buildProjectWbsProgressProjection_` accept explicit progress-evidence rows. Explicit arrays (including empty arrays) are authoritative; invalid explicit input fails closed; omitted arguments preserve the legacy fallback for existing unconverted callers. Gantt passes PROJECT-local `Progress_Updates` into the projection.

Added `tests/progress_evidence_context.test.js` (6/6) and `tests/multi_database_gantt_read_service.test.js` (6/6). Existing `project_progress_integrity.test.js` Gantt assertion was updated and its focused Gantt case passes 1/1. Two-project collision coverage reuses local Module/Activity/Task/Dependency/Baseline IDs and verifies project-specific data.

The consolidated seven-suite multi-database compatibility run passed **58/58**: manifest 7, Event_Hash 9, context 11, authorization/resolver 13, employee directory 6, progress evidence 6, Gantt 6. This is checked-in test source executed through an isolated V8 compatibility harness with mocked Node/Apps Script APIs, not native Node or Apps Script runtime. GitHub Actions were not triggered.

The existing global `apiDispatch` and direct-call wrapper still perform the legacy authentication pre-check; no global gateway migration is claimed. No live property, spreadsheet, Drive object, permission, runtime, browser, migration, merge, deployment or cutover operation occurred.


## 133. MDB07-05C WBS/schedule read-only pilot — 2026-12-26

Converted `apiGetProjectWbsAndSchedule(projectId)` in `SOURCE_CODE/Code.gs` to use CENTRAL authentication and the server-selected `WBS_Schedule.view` PROJECT context. CENTRAL `Projects` is the only central detail table read by the endpoint; PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies` and `Progress_Updates` are read only through that context.

Task effective actual progress now comes from `progressProjection.activityProgressById`, reusing the same progress projection/evidence snapshot instead of calling the milestone evidence helper again. This prevents duplicate/implicit legacy evidence reads. Existing response surface, WBS hierarchy, progress/dependency diagnostics, capability flags and UI caller remain unchanged.

Added `tests/multi_database_wbs_read_service.test.js`: 6/6 compatibility PASS. It covers central authorization before detail reads, exact table ownership, same local Module/Activity/Task/Dependency IDs across two projects, denial before detail reads, blank Project_ID handling, and response/source compatibility.

The eight dedicated multi-database suites now pass **64/64** in the isolated V8 compatibility harness: manifest 7, Event_Hash 9, context 11, authorization/resolver 13, employee directory 6, progress evidence 6, Gantt 6, WBS/schedule 6. This remains mocked compatibility evidence, not native Node or Apps Script runtime evidence. No Actions or live Google operation occurred.

The global `apiDispatch` / direct-call legacy authentication pre-check remains in place. No global gateway, mutation endpoint, generic CRUD helper or other endpoint conversion is claimed. No live property, spreadsheet, Drive object, permission, migration, merge, deployment or cutover occurred.


## 134. MDB07 next read-only endpoint candidate screening — 2026-12-26

Static screening recorded in `WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`. No fourth service was converted.

- Project overview was deferred: ten source tables plus composite permissions and multiple roll-up/approval/report dependencies.
- Team workload is blocked: global Employee_ID uniqueness is NOT PROVEN and current cross-project aggregation uses `Employee_ID || Employee_Name`, contrary to MDB06's no-name-merge rule.
- Project Register was deferred: it needs all-authorized-project fan-out, registry binding and portfolio coverage/watermark/completeness behavior.
- Schedule Risk was deferred: Safe Phase 15 row adapters and storage alias ownership require separate helper tracing.

The current three read-only endpoint pilots remain intact. Next bounded design/audit target: the legacy global RPC authentication gateway transition, kept separate from any endpoint conversion. No code changed in this screening increment.


## 135. MDB07 global RPC authentication gateway audit — 2026-12-26

Completed a static review of `apiDispatch`, `installApiAuthenticationGuards_`, `getCurrentUserContext_`, `getCurrentUserContextUncached_`, `findValidAuthSession_`, `buildAuthenticatedUserContext_`, login/logout and the `PMS_SERVER_RUN` browser adapter.

Main finding: the global dispatcher and direct-call wrappers still use legacy authentication reads through `getMasterSpreadsheet_()`, which currently resolves `SpreadsheetApp.getActiveSpreadsheet()`. The new CENTRAL/PROJECT context resolver is called only from the three converted service endpoints, after this legacy pre-auth check. The entire dashboard is therefore not yet CENTRAL-authoritative.

Additional findings: legacy session lookup uses the first token-hash match instead of enforcing uniqueness; assignment source errors are logged and swallowed; legacy assignment matching uses email OR User_ID; and password/Google login calls `ensureHybridAuthTables_()`, which can create/extend authentication tabs at runtime.

Created `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md` with the proposed request-context lifecycle, direct-call/login/logout handling, permission-preservation requirements and test gates. No gateway source, test, schema, workflow or runtime file was changed by this audit. Gateway implementation remains NOT STARTED.


## 136. MDB07 global RPC gateway transition plan — 2026-12-26

Completed static gateway audit and proposed implementation sequence. See `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md` and `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`.

The legacy `apiDispatch` and direct-call wrappers still authenticate through the active-workbook `getCurrentUserContext_()` path before endpoint invocation. The audit identifies token uniqueness, swallowed assignment-source failures, email-over-User_ID assignment matching and runtime auth-table schema repair as compatibility/security gaps relative to the new CENTRAL resolver.

Proposed bounded work:
- MDB07-06A: one private CENTRAL auth/request context per authenticated dispatch and wrapper reuse;
- MDB07-06B: migrate password/Google login and logout session lifecycle to CENTRAL, remove ensure-on-login schema repair;
- MDB07-06C: inventory method-level page/module/action/admin authorization for the closed allowlist;
- MDB07-06D: update the three converted pilots to reuse dispatcher-created context.

**Source implementation NOT STARTED.** No gateway source or test file was changed in the audit/design. The global security boundary is kept separate from further endpoint conversion.


## 133. MDB07-05D Project Register pilot and Team Workload identity blocker — 2026-12-26

Converted `apiGetProjectRegisterData(filters)` to use the new trusted page-level authorization helper `assertPmsPageAccess_()` and a per-project `WBS_Schedule.view` PROJECT resolver. The page gate checks the CENTRAL-derived branded authenticated-user context before listing CENTRAL Projects. Non-admin users see only assigned projects; duplicate central Project_ID values fail closed.

Each visible project is independently resolved and reads only its own Module, Activity, Task and Progress_Updates tables. The existing response `{ success, projects, includeArchived }`, archive filter and UI caller are preserved. When one project's access or data source is unavailable, the central project row remains visible with null progress and an explicit `PERMISSION_DENIED` or `UNAVAILABLE` status/reason. No false zero is substituted.

Added `assertPmsPageAccess_()` to `SOURCE_CODE/MultiDatabaseAuthorization.gs` and its four-case direct helper suite `tests/multi_database_page_access.test.js` (4/4). Project Register service tests pass 6/6. The existing full authorization test file now contains 20 tests; the 13 resolver/auth policy cases and the added page-helper case passed in the selected harness. Six older current-user/`apiDispatch` cases were excluded because this compatibility harness does not model their complete dispatcher/cache runtime; do not claim those six pass or fail from this run.

Audited `apiGetTeamWorkloadData(projectId)` and deliberately blocked conversion. Its resource rollup merges across project databases by Employee_ID or Employee_Name, while global Employee_ID uniqueness remains unproven. See `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`; no source changes were made to this endpoint.

The consolidated selected compatibility set passed **75/75** across ten suites: manifest 7, Event_Hash 9, context 11, authorization/resolver/page helper 14, employee directory 6, progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6 and dedicated page access 4. This is isolated V8 compatibility execution with mocked Node/Apps Script services, not native Node or Apps Script runtime evidence. The separate progress contract suite remains 10/12 in the compatibility harness due to two stale V7 schema/migration assertions.

Native Node, Apps Script runtime, browser, live Sheets/Drive/Script Properties, GitHub Actions, migrations, merges, deployments and cutover remain unperformed.


## 134. Full authorization / API dispatcher compatibility rerun — 2026-12-26

The earlier note that six current-user/`apiDispatch` tests were excluded is superseded. The compatibility harness was corrected to emulate Apps Script's shared global namespace across .gs files; the prior harness evaluated each file in a separate function scope and did not resolve one cross-file Security.gs helper reference.

With the corrected harness, all 20 checked-in authorization tests pass, including request-context privacy, duplicate/expired session handling, CENTRAL assignment-source failure, bearer-token request caching, and `apiDispatch` cleanup on both success and endpoint exception.

The full ten-suite multi-database regression set now passes **81/81**: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch 20, employee directory 6, explicit progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6, and dedicated page access 4.

This remains isolated V8 compatibility execution with mocked Node and Apps Script APIs, not native Node or deployed Apps Script runtime evidence. Native Node, browser, live Sheets/Drive/Script Properties, GitHub Actions and production operations remain unperformed.


## 137. MDB07-06A CENTRAL RPC request-context source increment — 2026-12-26

Added the first global gateway transition source increment in `SOURCE_CODE/Security.gs`. Authenticated non-login `getCurrentUserContext_()` now resolves the configured CENTRAL context and uses the strict MDB07 central authentication/session/role/assignment logic. The request principal and CENTRAL context are held in a private frozen/non-enumerable object and shared across nested current-user/wrapper calls during one dispatcher execution. Existing consumers receive a JSON-safe legacy-compatible view without Spreadsheet handle or bearer token. Dispatcher entry and `finally` explicitly set/reset the token, cache and private request holder using `globalThis`.

Added six dispatcher-lifecycle test cases to `tests/multi_database_authorization.test.js` (19 total): request context non-serialization, duplicate Token_Hash fail-closed, assignment source failure, same-request reuse, cleanup after success and cleanup after endpoint exception.

**Verification disposition:** final full 19-case suite has not yet been recorded as PASS at exact current source/test HEAD. Keep 06A in progress until conclusive re-execution. Login/logout still use the legacy path and remain MDB07-06B; allowlist method-level authorization inventory is MDB07-06C; duplicate CENTRAL resolution in the three pilots is MDB07-06D. No generic data helper or domain endpoint was redirected in 06A.


## 135. Request-scoped CENTRAL context reuse — 2026-12-26

Added `getOrCreatePmsCentralRequestContext_()` to the authorization layer. It reuses the private branded/frozen request context already created by `apiDispatch` or the direct-call guard. If no context exists, it resolves the trusted CENTRAL database, authenticates the current principal using the active bearer token, sets the request context and confirms it can be read back. A missing/invalid result fails closed.

Updated all four converted read services to consume this shared context rather than independently reopening and reauthenticating CENTRAL. This ensures that endpoint-specific permission checks use the principal authenticated by the RPC boundary and avoids duplicate CENTRAL spreadsheet opens/auth reads within one request.

Added `tests/multi_database_request_context_reuse.test.js` (6/6) and a new `apiDispatch` integration test in `multi_database_authorization.test.js` proving that the endpoint receives the same request context and only one CENTRAL workbook open occurs. The full eleven-suite selected regression run passed **88/88**: manifest 7, Event_Hash 9, context 11, authorization/current-user/API dispatch/request reuse 21, employee directory 6, progress evidence 6, Gantt 6, WBS 6, Project Register 6, page access 4 and request-context helper 6.

This remains mocked compatibility execution with a shared-global Apps Script shim, not native Node test-runner or deployed Apps Script runtime evidence. Live Google operations, browser acceptance and GitHub Actions were not run.


## 139. MDB07-06C allowlist authorization inventory and regression — 2026-12-26

Static inventory completed for all 81 names in `PMS_API_ALLOWLIST_` across 12 server-side modules. All names resolve to an implementation. Category results: 42 module/action, 16 composite module/action, 5 Administrator, 11 database-transfer Administrator, 4 PROJECT context resolver, 2 authenticated bootstrap/session, 1 Google credential login exception.

The dispatcher remains closed to the allowlist plus explicit password login, Google credential login and logout exceptions. The direct-call guard wraps allowlisted methods, with Google credential login handled by its dedicated flow. Locked underscore-suffixed handlers are excluded. The published-deck token route is a separate intentional public endpoint. One non-allowlisted public import-preview alias remains documented as a compatibility exception; it delegates to the Administrator-gated allowlisted preview target and is unused by the current UI.

Added `tests/multi_database_allowlist_authorization.test.js`: 8/8 pass. The current 15-suite MDB07 regression set passes **118/118** in the isolated shared-global V8 compatibility harness: manifest 7, Event_Hash 9, context 11, authorization 21, page access 4, context reuse 6, CENTRAL auth lifecycle 10, auth storage 8, User Admin auth paths 4, employee read 6, progress evidence 6, Gantt 6, WBS 6, Project Register 6, allowlist 8.

Source/mock status: MDB07-06A, 06B, 06D and 06C have implementation/audit evidence. Remaining follow-ups are the import-preview alias compatibility decision and explicit CENTRAL routing for bootstrap display-data reads. The wider legacy project-domain endpoint set remains unconverted; Team Workload stays blocked until global employee identity is separately resolved.

This 118/118 result is not native Node, deployed Apps Script, browser or live Google runtime evidence. GitHub Actions were not triggered. No live auth or spreadsheet operation, migration, merge, deployment or cutover occurred.


## 140. MDB07-07A CENTRAL bootstrap display-data reads — 2026-12-26

Converted `apiGetBootstrapData()` so its CENTRAL-owned display/auth table reads use the existing request-scoped CENTRAL context:
- `System_Settings`
- `Users`
- `Project_Assignments`
- `Auth_Credentials`

This replaces the three remaining legacy generic/cache reads in this method. The single CENTRAL context is obtained once per request. `Users_Admin.view` still gates Users/Project_Assignments/Auth_Credentials; all existing response keys, setting whitelist, redacted user field selection, assignment grouping/filtering and password-login flag behavior are preserved. Unavailable CENTRAL reads propagate rather than returning a generic-table fallback.

Added `tests/multi_database_bootstrap_central_read_service.test.js` (5/5). Updated the User Admin storage-path test to assert all four explicit CENTRAL readers (4/4). Main authorization suite 21/21 and allowlist inventory suite 8/8 also pass. The selected MDB07 suite baseline is now **123/123 across 16 suites** in the isolated shared-global V8 compatibility harness.

This remains mock/compatibility evidence, not native Node or deployed Apps Script runtime evidence. No browser, live Script Properties, Sheets, Drive, GitHub Actions or deployment was used. No migration, merge or cutover occurred.


## 141. MDB07-07B Project Reference Names context conversion — 2026-12-26

Converted `apiGetProjectReferenceNames(projectId)` in `SOURCE_CODE/Code.gs`. It uses the existing CENTRAL request context, explicitly requires `Team_Workload.view`, and resolves the selected PROJECT database with `WBS_Schedule.view` plus assignment/registry/journal/schema checks. PROJECT Module, Activity, Task and Team_Workload are read only from the resolved PROJECT context; CENTRAL Projects supplies the project display name.

The `index.html` details-modal caller and response shape remain unchanged. The employee map remains project-local and uses Assigned_Project_ID; no cross-project employee merge is performed.

Added `tests/multi_database_reference_names_read_service.test.js`: 6/6 compatibility PASS. Two-project collision tests reuse Module_ID, Activity_ID, Task_ID and Employee_ID values and verify each response remains local. Permission and registry failure happen before detail reads.

The allowlist inventory regression remains 8/8 and now places this endpoint in the PROJECT-resolver category. The selected MDB07 compatibility total is **129/129 across 17 suites**. This is shared-global mock execution only, not native Node or deployed Apps Script evidence. No live Google access or Actions/runtime/browser/deployment was performed.


## 142. MDB07-07C — Client Project Options CENTRAL read — 2026-12-26

- Source: `SOURCE_CODE/Code.gs` — `apiGetClientProjectOptions()`; UI caller unchanged in `SOURCE_CODE/index.html`.
- The endpoint now obtains the request-scoped CENTRAL context and reads the CENTRAL `Projects` table only through `getPmsContextTableRecords_()`.
- Existing Client-only role restriction, `Projects.view` permission, assigned Project_ID filter, per-row assignment recheck, archived-project exclusion, response shape and selected fields are preserved.
- No PROJECT workbook is opened; no generic reader, active-workbook fallback, schema, manifest, permission, API or UI contract was changed.
- Checked-in regression: `tests/multi_database_client_project_options_read_service.test.js` (seven Node test cases added). The committed endpoint source was exercised in an isolated V8 compatibility harness: 8/8 behavior checks passed at `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`.
- The checked-in Node test file was not run by Node; native checkout was blocked by DNS resolution for `github.com`. No Actions run was returned. The prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- Continue with one static service dependency audit before another conversion. All live/runtime/migration/merge/deployment gates remain closed.


## 143. MDB07-07D — Progress and Weekly Reports PROJECT read — 2026-12-26

- Converted `apiGetProgressAndWeeklyReports(projectId)` to use the request-scoped CENTRAL context and registry-selected PROJECT context. CENTRAL `Projects`; PROJECT `Progress_Updates`, optional `Weekly_Reports`, `Module`, `Activity`, `Task`.
- Preserved Progress.view and WBS_Schedule.view authorization, optional Weekly_Reports.view behavior, Project Team Member log filtering, UI caller, response shape and calculation semantics.
- Explicitly passes the PROJECT Progress_Updates snapshot to both `buildProjectWbsProgressProjection_()` and `getEffectiveTaskActualProgress_()`, eliminating the hidden generic active-workbook evidence fallback.
- Whitespace-only Project_ID is rejected before context creation; duplicate CENTRAL Project_ID fails closed.
- Added nine checked-in Node test cases. Ten deterministic checks passed against committed endpoint source in isolated V8 compatibility harness at `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`.
- Native Node test runner was not executed; checkout was blocked by DNS resolution for `github.com`. No Actions run was returned. The prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: statically audit one bounded read-only service before selecting another conversion. Do not batch-convert endpoints or reroute generic readers globally.


## 144. MDB07-07E — User Administration CENTRAL reads — 2026-12-26

- Converted the remaining generic reads in `apiGetUsersList()` to `getPmsContextTableRecords_()` using the existing request-scoped CENTRAL context. `Auth_Credentials`, `Project_Assignments` and `Users` are now all explicitly CENTRAL-owned reads.
- `Users_Admin.view` remains the first gate; denial occurs before context creation or table reads. Existing active credential logic, assignment grouping/deduplication, safe-field projection, actor field, response contract and UI callers remain unchanged.
- Added seven checked-in Node test cases. Seven deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `9fa7a119de42e6500c33d96a21193b6a91d73e75`.
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: statically audit one bounded read-only service before another conversion; do not batch-convert endpoints or redirect generic readers globally.


## 145. MDB07-07F — Role Access Administration CENTRAL reads — 2026-12-26

- Converted `apiGetRoleAccessAdminData(projectId)` to read `Role_Permissions` and `Users` through the request-scoped CENTRAL context. The existing Projects.view gate remains first.
- Preserved Administrator/global-viewer behavior, non-Administrator empty privileged arrays, sensitive-field redaction, current-user/role metadata, response contract and UI caller.
- Added six checked-in Node test cases. Six deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `bb698f483a6defddeab5887cefca3ce63dfa5c44`.
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

### Deferred Alert Thresholds candidate

`apiGetAlertThresholdsData()` was audited but not converted. It aggregates multiple visible projects; reads PROJECT-owned Team_Workload via the legacy active workbook; groups employees by `Employee_ID || Employee_Name`; and uses mutation-lock-wrapped legacy reads for Financial_Monitoring / Procurement_Logistics. The accepted global identity contract remains unresolved. See `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md`. No source change was made.

Next: select another bounded CENTRAL-only or single-Project read after a full dependency audit. Do not treat Alert Thresholds as a single-project endpoint or merge by name.


## 146. MDB07-07G — Project Overview composite read — 2026-12-26

- Converted `apiGetProjectOverviewData(projectId)` to typed CENTRAL/PROJECT reads. CENTRAL: `Projects`. PROJECT: `Module`, `Activity`, `Task`, `Progress_Updates`, `Deliverables`, `Risks`, `Issues`, `Milestones`, `Weekly_Reports`, and conditional `Approvals`.
- Existing Projects.view and composite source-view checks remain before PROJECT resolution. Blank Project_ID is rejected before context creation; resolver enforces assignment/registry/schema/journal binding; duplicate project rows fail closed.
- Passed the PROJECT-local Progress_Updates snapshot explicitly to the progress projection. Conditional approval read and existing Administrator/Approvals.view behavior are retained.
- Added eleven Node test cases; 11/11 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `e3a85a6cc2a6b84c8f2e530115f3199cf79ca7ff`.
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: statically audit one bounded read-only service before another conversion; do not batch-convert endpoints or reroute generic readers globally.


## 147. MDB07-07H — Project Module Report read/export — 2026-12-26

- Converted `apiGetProjectModuleReportData(projectId, moduleKey)` to typed CENTRAL/PROJECT reads. CENTRAL: `Projects`; PROJECT: selected module source, with Project Progress additionally reading `Progress_Updates`, `Module`, `Activity` and `Task`.
- Preserved view/export permission order, Project Progress WBS_Schedule.view gate, Team Member log filtering, full evidence input to progress calculation, weekly normalization, report response/UI contract and date serialization.
- Replaced the hidden active-workbook Phase 10 storage-contract read with a contract derived from the PROJECT V2 role manifest; retained Phase 10 alias normalization and mutation lock.
- Added twelve Node test cases; 12/12 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `4208742d9a7ae5510ebcede2ea2414e9c9874d5d` (source commit `28cc8ecf6e5ed8e32250fb712aa4eacf8307bfe5`).
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: statically audit one bounded read-only service before another conversion; do not batch-convert.


## 148. MDB07-07I — Portfolio multi-Project context aggregation — 2026-12-26

- Converted `apiGetPortfolioData(filters)` to typed CENTRAL/PROJECT reads. CENTRAL owns Projects; each visible PROJECT context owns Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables.
- Preserved Portfolio.view/composite source-view gates, assignment visibility, filters, archive policy, response structure and KPI calculations. Duplicate CENTRAL Project_ID fails closed. Project resolution and required source-read failures abort the aggregate rather than silently undercounting visible projects.
- Passed each Project's local Progress_Updates evidence into its WBS progress projection. Per-Project calculation unavailability continues to suppress average portfolio progress.
- Normalized includeArchived once for both privilege gate and filtering; preserved legacy date serialization.
- Added fourteen Node test cases; 14/14 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b` (source commit `cd4d2eecafa954d6354412d0b67b83d9873d717f`).
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: audit a remaining multi-Project aggregation and its person identity/source coverage; do not mechanically convert employee roll-ups by name.


## 149. MDB07-07J — Typed context reader Date compatibility — 2026-12-26

- Updated `getPmsContextTableRecords_()` in `SOURCE_CODE/MultiDatabaseAuthorization.gs` to convert Date-valued cells using the same `Utilities.formatDate(..., Session.getScriptTimeZone(), 'yyyy-MM-dd')` behavior as the legacy generic reader.
- Non-Date values, blank-row omission, physical `_rowIndex`, role-manifest ownership, exact header validation and typed-context enforcement remain unchanged.
- Added eight focused Node tests; 8/8 deterministic behavior checks passed against the committed reader source in an isolated V8 compatibility harness at `89580fee41b4a98983ee3edecc6727eabc313771` (source commit `cc227ca390180067e64ae645d273aceb95169347`).
- Native Node test runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

### Deferred cross-Project dashboard audits

`WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md` records why `apiGetTeamWorkloadData()` and `apiGetExecutiveDashboardData()` are not mechanically converted. Both aggregate project-local Team_Workload across visible projects and merge people by `Employee_ID || Employee_Name`; global Employee_ID uniqueness is unproven and Employee_Name is not a safe cross-project identity. Executive Dashboard also uses legacy Phase 11/Phase 10 active-workbook helpers. Keep these deferred until person identity and portfolio source coverage/provenance are resolved.


## 150. MDB07-07K — Schedule Risk multi-Project context read — 2026-12-26

- Converted `apiGetScheduleRiskData(activeProjectId, options)` to typed CENTRAL Projects plus per-visible-Project PROJECT reads of Activity, Task, Milestones, Deliverables and Permits.
- Preserved privileged management, Projects.view and composite source-view gates, assigned/global visibility, activeProjectId focus behavior, lookahead, date-event rules, sorting, counts, digest and response shape.
- Duplicate CENTRAL Project_ID fails closed; required source resolution/read failures propagate rather than silently omitting risk records.
- Added thirteen Node test cases; 13/13 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `38dffc1c0caca8730c9175a4316ce5310d245bac` (source commit `2d6e6d52239567afffde0bdaa3fbc7434077fc10`).
- Native Node runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: audit Cross-Module Work separately and preserve its source/response semantics; do not batch-convert related endpoints.


## 151. MDB07-07L — Cross-Module Work multi-Project context read — 2026-12-26

- Converted `apiGetCrossModuleWorkData(activeProjectId, options)` to typed CENTRAL Projects plus per-visible-Project PROJECT reads of Activity, Milestones, Deliverables and Permits.
- Preserved privileged management, Projects.view and composite source-view gates, assigned/global visibility, activeProjectId input behavior, module mappings, date field priority, owner/progress selection, done-status/100% behavior, risk-state calculation, lookahead and response shape.
- Duplicate CENTRAL Project_ID fails closed; required resolution/source-read failures propagate instead of silently returning incomplete source arrays.
- Added thirteen Node test cases; 13/13 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `55779c41589e75c4acd51388a86e261364be6ff6` (source commit `575db35f25ba528726ccee1f92a9afcfb317e7fa`).
- Native Node runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: statically audit another read-only endpoint and its complete UI/helper/permission/storage dependencies; do not batch-convert related services.


## 152. MDB07-07M — Procurement and Financial Project read — 2026-12-26

- Converted `apiGetProcurementFinancialData(projectId)` to typed PROJECT reads for Procurement_Logistics, Financial_Monitoring and Module. Existing Procurement_Logistics.view and Financial_Monitoring.view gates remain before PROJECT resolution; Phase 10 lock retained.
- Replaced active-workbook Phase 10 storage contracts with PROJECT V2 manifest-derived contracts. `getPhase10WriteCompatibility_()` accepts an optional supplied contract without changing existing callers. Schema diagnostics retain physical row indexes.
- Preserved alias normalization, committed/budget/actual/variance/burn calculations, procurement value/status summaries, Module filtering, response keys and permission capabilities. Blank/whitespace Project_ID fails before authorization.
- Added twelve Node test cases; 12/12 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `b5de8bf6a767265823ade8740713523b05bdfd63` (source commit `8c03a3d8af60dd0de1581418a28bd6d0503aba70`).
- Native Node runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier 129/129 selected MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: audit Phase 10 reconciliation CSV export separately before conversion.


## 153. MDB07-07N — Phase 10 reconciliation CSV PROJECT export — 2026-12-26

- Converted `apiExportPhase10ReconciliationReport(projectId)` to a registry-selected PROJECT context for Procurement_Logistics and Financial_Monitoring after both existing view permission checks.
- Phase 10 identity/alias contracts derive from the PROJECT V2 role manifest; the existing Phase 10 lock remains. Physical row indexes are retained for schema diagnostics.
- Preserved metadata-only/redacted CSV, issue classifications, recommended actions, escaping, row count, truncation/example cap and response fields. Blank/whitespace Project_ID fails before authorization; required read failures propagate.
- Added ten Node test cases; 10/10 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `f27be6cfe3604d2169b2906ea602bcb448a5c526` (source commit `49dd71efb781c6efd019fb1639161b6f7360814b`).
- Native Node runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: audit another bounded read-only service before conversion; do not batch-convert exports and read endpoints.


## 154. MDB07-07O — Scoped CSV export context binding — 2026-12-26

- Converted all four `apiExportScopedDatasetCsv()` dataset paths: workload, procurement, financials and portfolio. Single-Project exports resolve the matching PROJECT context; portfolio reads CENTRAL Projects plus per-visible-Project Module, Activity, Task and Progress_Updates.
- Preserved permission gates, assignment visibility, filenames, row filters, CSV headers, audit labels and response contract. Portfolio progress evidence is project-local; duplicate CENTRAL IDs fail closed; required source failures abort CSV preparation.
- CSV serialization still precedes success audit. Audit persistence failure returns uncertain/not verified rather than success.
- Added fourteen Node test cases; 14/14 deterministic behavior checks passed against committed endpoint source in an isolated V8 compatibility harness at `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe` (source commit `1719fb2e7c758dee820a5ed39229a8c1bcd40e98`).
- Native Node runner was not executed; checkout failed on DNS resolution for `github.com`. No Actions run was returned. The earlier selected 129/129 MDB07 baseline was not rerun cumulatively.
- No live Apps Script, browser, Script Properties, Sheets/Drive, migration, merge, deployment or cutover operation occurred.

Next: audit the system readiness/status endpoint independently; keep operational diagnostics separate from business data export.


### MDB07-07P — System Readiness role-aware audit — 2026-12-26

- Audited `apiGetSystemReadinessStatus(activeProjectId)`. It still treats `getMasterSpreadsheet_()` plus the legacy V8 single-workbook schema validator as the complete database.
- The activeProjectId is used for permission scope but the endpoint does not resolve or inspect the corresponding PROJECT database. A CENTRAL-only substitution would still misreport whole-system readiness.
- The current flat tab inventory and single spreadsheet name/ID are ambiguous under separate CENTRAL/PROJECT V9 role manifests. Apps Script trigger/digest checks are independent operational checks and should remain distinct.
- Documented the required role-aware response/UI decision in `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md`. No source/UI/schema/live-resource changes were made; conversion deferred until the diagnostic scope and UI contract are approved.


## 34. MDB07 portfolio dashboard audit checkpoint — 2026-12-26

- Audited `apiGetExecutiveDashboardData(activeProjectId)`, its Executive Dashboard UI caller, permission gates, source helpers and storage ownership.
- Decision: DEFER conversion. The endpoint is a multi-Project aggregation and still reads Projects, Team_Workload, Financial_Monitoring, Procurement_Logistics, Progress_Updates, Weekly_Reports, Module, Activity, Task and Audit_Logs through legacy active-workbook helpers.
- Workload deduplication uses `Employee_ID || Employee_Name`; global Employee_ID uniqueness is unproven and names are unsafe identity keys. Do not merge people by name or assume IDs are globally unique.
- The dashboard's progress projection does not receive explicit per-Project Progress_Updates evidence; the helper can fall back to a generic reader. Phase 10 financial/procurement schema inspection also remains active-workbook based.
- A safe conversion requires accepted employee identity, portfolio completeness/provenance, central audit scope, per-Project Phase 10 contracts and explicit progress evidence. No source/UI/permission/schema/test changes were made.
- `apiGetProjectRegisterData(filters)` was checked as a candidate and is already context-bound: CENTRAL Projects plus separately resolved PROJECT Module/Activity/Task/Progress_Updates; project-local progress evidence is explicit; duplicate IDs fail closed; unavailable progress is explicit rather than zero. No duplicate conversion was made.
- Audit: `DOCUMENTATION/WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`.
- Static inspection only; no tests or live operations were performed.

**Next:** continue a bounded endpoint audit. Keep Executive Dashboard, Team Workload and Alert Thresholds deferred until identity and portfolio provenance decisions are accepted. Do not modify generic readers globally.


## 35. MDB07 Bootstrap CENTRAL context read audit — 2026-12-26

- Audited `apiGetBootstrapData()`, its `initApp()` UI caller, authentication path, CENTRAL ownership and returned data exposure.
- Decision: already CENTRAL-context-bound; no conversion or source change required. Authentication uses the branded CENTRAL/principal request context; Users, Auth_Sessions (bearer path), Role_Permissions and Project_Assignments are read through typed context readers.
- System_Settings is read through the CENTRAL context and only `enable_financial_module` is exposed to the browser. The optional Users_Admin.view user list is redacted; Auth_Credentials are used only to derive `Has_Password_Login`, not returned.
- UI checks bootstrap request sequence, explicit sign-out and token continuity before accepting callbacks. No PROJECT database is opened by bootstrap, by design.
- Older `buildAuthenticatedUserContext_()` contains generic legacy readers but is not used by the current bootstrap path examined; audit its callers separately before any global change.
- Audit: `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`. Static inspection only; no tests or live operations.

**Next:** continue one bounded read endpoint at a time; keep portfolio aggregations deferred until identity/provenance contracts are accepted.


## 36. MDB07 Project Employee Directory read audit — 2026-12-26

- Audited `apiGetProjectEmployeeDirectory(projectId)` and its lazy responsible-person autocomplete UI caller.
- Decision: already PROJECT-context-bound. It resolves the selected project using the CENTRAL request/authentication context and the `Team_Workload.view` gate, then reads only PROJECT `Team_Workload` through the typed context reader. No active-workbook or client-supplied spreadsheet-ID fallback remains.
- The endpoint returns only name, employee ID and position; filtering and name grouping are confined to the selected Project. It does not merge employees across Projects.
- UI response validation and stale-project protection are covered by existing F61 frontend alignment tests. Those tests were reviewed but not executed in this audit.
- No source, test, permission, schema, data or live resource changes. No runtime/browser/Actions validation, migration, merge, deployment or cutover.
- Audit: `DOCUMENTATION/WP-MDB07_PROJECT_EMPLOYEE_DIRECTORY_READ_AUDIT.md`.

**Next:** continue auditing only remaining non-context-bound bounded read services; do not repeat already-context-bound endpoints or weaken the unresolved cross-Project employee identity/provenance blockers.


## Branch-wide tracking reconciliation — 2026-12-26

The current branch-wide review reconciles the status table with the accepted WP-MDB06 decision and the latest WP-MDB07 audit records. The authoritative branch is `pms-multidb/project-isolated-databases`; verified HEAD at this checkpoint is `5eefbec23c7a3a232c055a45972549ffe3370332`. The source/test checkpoint remains `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`; all commits after that checkpoint through the current HEAD are documentation-only. The branch is 36 commits ahead of that source/test checkpoint and 0 behind it.

WP-MDB07 read-service evidence includes MDB07-07C through MDB07-07O and 139 focused isolated V8 behavior checks across those increments. These checks are separate endpoint-level compatibility executions, not a cumulative native Node suite. The checked-in Node suites were not run by Node, no GitHub Actions push run was returned for the source checkpoint or current documentation checkpoint, and no Apps Script/browser/live Google verification occurred.

Four later audits clarify candidate disposition: System Readiness and Executive Dashboard conversions are deferred pending separate diagnostic/portfolio contracts; Bootstrap and Project Employee Directory are already context-bound and require no duplicate conversion. Project Register is also already context-bound. Team Workload and Alert Thresholds remain deferred pending a safe global employee identity and portfolio provenance contract.

**Remaining WP-MDB07 exit work:** finish the approved bounded read/write integration scope, including writer/reader integration and required idempotency/failure-recovery evidence; run the required regression and security/isolation suites at an exact verified head; complete the criterion-by-criterion exit audit; and obtain owner acceptance. Do not close MDB07 based solely on read-service conversions or documentation audits. MDB08, PG-01, live validation, migration, deployment, merge and production cutover remain separately gated.


## 38. MDB07-06E — Project Register provisioning entry-point audit — 2026-12-26

Static source/UI audit completed and recorded in `DOCUMENTATION/WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md`. The existing `apiCreateProjectLocked_()` still uses legacy active-workbook helpers and sequentially writes Projects, creator assignment and Audit_Logs. It accepts caller Project_ID and has no Request_Key/fingerprint, registry/journal reservation, dedicated PROJECT workbook creation, role initializer, metadata read-back, independent verifier or activation. The Project Register UI sends Project_ID and no stable Request_Key. `apiGetProjectRegisterData()` has context-bound ACTIVE-project progress reads but no actor-scoped pending/partial operation collection. `apiUpdateProject()` remains a separate legacy CENTRAL metadata-write path and must not be bundled into provisioning.

**Decision:** MDB07-06E is a required, still-unimplemented part of the accepted MDB04/MDB07 scope. The next bounded source increment is MDB07-06E1: pure request normalization and SHA-256 fingerprinting, with no spreadsheet, Drive, Properties or lock side effects. Freeze the business-field allowlist/defaults/type normalization and add deterministic tests first. Subsequent increments cover typed CENTRAL reservation/journal, exact PROJECT initializer/verifier, Drive orchestration/recovery, then API/UI/reload integration. No live operations are authorized.

The initial implementation matrix's ambiguous MDB07-06 and MDB07-07+ rows have been reconciled into completed 06A–06D, open 06E provisioning, completed 07A–07O reads, and remaining 07P+ service triage. No source/test changes or tests were executed in this audit.

 
## 39. MDB07-06E1 — Project Register request normalization and fingerprint — 2026-12-26

**Disposition:** Source and regression specification authored; focused source-level checks passed; native Node test suite NOT RUN. MDB07-06E1 remains In Progress pending native test execution and evidence review.

- Source: `SOURCE_CODE/ProjectProvisioningRequest.gs` (source change commit `97f53e105bed15d97677f6fd5a5cc68cae7f5ea4`; current blob `cdeefdd642ca8ee97b97ff68111a3bca5341603f`).
- Tests: `tests/project_provisioning_request.test.js` (test change commit `ef029b8585c78313039814954d05e3adf028a987`; current blob `b1d61584e0ca5b9daac8cf652cb55a008c1ed2f1`).
- Frozen request contract: 21 ordered business fields; explicit defaults; strict text/numeric/date/enum validation; version marker `PMS_PROJECT_PROVISIONING_REQUEST_V1`; deterministic canonical JSON; lowercase SHA-256.
- `Request_Key` is accepted as transport/idempotency metadata but excluded from the business fingerprint. Caller-supplied `Project_ID`, `Project_Database_ID` and `Spreadsheet_ID` are rejected. Actor-derived manager fallback, generated IDs, timestamps, derived progress, and UI-only/unknown fields are excluded or rejected.
- The pinned base vector is `b647b8ddd84792ba600086e13cb2dcf011b3e982b3b185dd5e91b77beec54286`.
- Six focused source checks passed in an isolated JavaScript harness: required/default normalization, canonical contract version, lowercase digest shape, Request_Key exclusion, client Project_ID rejection and invalid-date rejection. Source syntax compilation passed; static scan found no calls to SpreadsheetApp, DriveApp, PropertiesService, LockService, CacheService or Session.
- Eight `node:test` cases are authored, including the pinned vector, property-order stability, Request_Key exclusion, Unicode NFC, forbidden IDs, unknown/derived fields, invalid inputs and SHA-256 format. **The checked-in Node suite has not been executed by a native Node runner.** The six harness checks are not a substitute for the suite.
- No source API/UI integration, CENTRAL reservation, journal/outbox persistence, Drive/Sheets access, live data/schema changes, migration, deployment, merge or cutover occurred.

**Next permitted action:** run `node --test tests/project_provisioning_request.test.js` in a repository checkout and review the exact E1 source/test diff. Resolve any test failures and record exact evidence. Do not begin MDB07-06E2 reservation/journal writes or any Drive creation until E1 evidence is reviewed. Keep the Project Register API/UI unchanged in E1.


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


## 40. Branch-wide documentation and monitoring reconciliation — 2026-12-27

**Review scope:** active isolated branch root README, documentation index, Multi-Database development status, roadmap, architecture charter, session handoff, continuation prompt, WP-MDB07 E3 audit, PROJECT V2 role manifest, MDB03 context/authorization source and MDB07 E1/E2 provisioning source/test records.

- Confirmed active branch: `pms-multidb/project-isolated-databases`; the branch README identifies MDB07-06E3 as the current increment. No alternate branch was created or used.
- Confirmed the active target is PROJECT V2: V9 / `PMS_PROJECT_V2` / 21 tabs / 373 ordered headers / manifest hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. Earlier V1/V8/22-tab/386-header initializer text in historical MDB04 records is superseded for active MDB07 implementation; do not copy it into E3 source.
- Confirmed E1 and E2 source/test blobs and recorded native Node evidence: E1 8/8; E2 14/14; combined E1/E2 22/22 on Node v22.16.0. The 139 MDB07-07C–07O checks are isolated V8/mock behavior checks, not a cumulative native Node run.
- Confirmed E3 source and test files do not yet exist on the branch. The E3 audit is a contract/source-boundary audit only; implementation and E3 test execution have not occurred.
- Found session handoff and continuation prompt still stopped at E2; they are now synchronized to the E3 audit checkpoint and bounded next action. Roadmap/status now point to E3 implementation as the next increment. Root README and documentation index already identified E3 and were not needlessly rewritten.
- A native checkout attempt in this session failed because the execution environment could not resolve `github.com`. No Node suite was run in this session, and no new test result is claimed. This does not invalidate the previously recorded E1/E2 runs; exact-head E3 testing remains mandatory after implementation.
- No source, test, schema, live Sheets/Drive, Script Properties, permissions, migration, deployment, merge or cutover changes were made in this reconciliation.

**Disposition:** documentation and monitoring checkpoint reconciled. MDB07 remains In Progress; E3 is the next bounded source/mock increment, not complete. MDB08 and PG-01 remain separately gated.


## 41. MDB07-06E3 source/mock implementation checkpoint — 2026-12-27

Added `SOURCE_CODE/ProjectProvisioningProject.gs` (blob `c4c3e0fea663a1f83feed8a1e237be400811476a`) and `tests/project_provisioning_project.test.js` (blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). E3 now contains a private branded/frozen descriptor factory, PROJECT V2 initializer, read-only verifier, and append-only journal steps 9–11. The descriptor rechecks branded CENTRAL/auth contexts, Projects.create permission, project/creator assignment, unique registry binding, contiguous journal steps 1–8, exact Drive MIME/name/JSON marker/folder, and effective identity. The initializer accepts only the verified single blank `Sheet1`, writes the 21-tab/373-header role manifest, freezes row 1, writes one metadata row, flushes/read-backs, and appends steps 9–11. The verifier rechecks CENTRAL/Drive evidence and is read-only. E3 journal appends reuse the E2 short CENTRAL lock; no lock is held while creating tabs or writing the PROJECT workbook.

**Local Node evidence:** Node.js v22.16.0, `node --test tests/project_provisioning_project.test.js`: 13 passed, 0 failed, 0 skipped. This is a local isolated mock harness with Apps Script/Drive/CENTRAL service stubs and a synthetic 21-tab/373-header manifest fixture. It verifies descriptor authenticity, initializer shape, nonblank refusal, folder/MIME/marker failures, stale CENTRAL state, repeat-call blocking, verifier read-only behavior and no Drive create/active-spreadsheet fallback. It does **not** yet execute the real `MultiDatabaseManifest.gs` loader or the full repository E1/E2 suite. A branch checkout remains blocked by DNS resolution for github.com; exact-branch-head rerun and integration remain pending.

**E3 remains In Progress.** It is not wired into `apiCreateProject`; E4 must own Drive creation/placement/reconciliation and invoke the private descriptor/initializer only after steps 6–8 are complete. E5 owns public API/UI/reload integration. No live Sheets/Drive/Script Properties, migration, merge, deployment or cutover was performed.


## API/push-boundary review — 2026-12-27

Reviewed `SOURCE_CODE/Security.gs` after adding E3. None of the E3 factory/initializer/verifier functions are added to `PMS_API_ALLOWLIST_`; all E3 entry points remain underscore-private. `SOURCE_CODE/README.md` confirms the Apps Script push workflow copies all `.gs` and `.html` source files, so the new module is included in the source transfer set. No endpoint was added or wired to `apiCreateProject`. GitHub returned no push workflow runs for the latest documentation checkpoint. This is a static allowlist/source-push review only; no deployment or runtime test occurred.


**Exact-blob test limitation:** The 13/13 Node result was produced from the local working-copy source/test files. A subsequent Git blob-hash comparison showed those local files are not byte-identical to the latest committed GitHub blobs (`SOURCE_CODE/ProjectProvisioningProject.gs` blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The committed GitHub source and test contents were fetched and syntax-parsed successfully, but the exact committed bytes have **not** been run under Node. Do not treat 13/13 as exact-commit test evidence. Exact-blob checkout/reconciliation and rerun are mandatory before E3 closure; the environment still cannot resolve github.com.


## 42. Branch-wide continuation review — 2027-01-01

**Verified branch:** `pms-multidb/project-isolated-databases` in `vryburanfh-prog/PMS-VRY`. The latest branch commit observed during this review is `6f4681ace284cb97f64a4a95f5b313a02973d28d` (2026-12-27). No other branch was modified.

**Active work:** WP-MDB07 Controlled Implementation & Regression; MDB07-06E3 PROJECT V2 initializer/verifier remains In Progress. MDB05 and MDB06 remain accepted at their respective design/architecture gates. MDB07 is not closed.

**Verified committed E3 artifacts:** source blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`; active PROJECT role-manifest source blob `38f24ff2603ca7b8c0c6a40ce4677583181784b5`. Target contract remains V9 / `PMS_PROJECT_V2` / 21 tabs / 373 ordered headers / hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.

**New open E3 review findings:** (1) journal append read-back validates only a subset of the written record instead of every field; (2) descriptor revalidation does not consistently recheck the full operation/request/project/database/actor identity tuple across all journal steps and registry last-operation binding. Full details and required bounded correction are recorded in `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`, Section 12.

**Evidence qualification:** E3's previously recorded 13/13 local mock tests are not exact committed-blob evidence and use a synthetic manifest fixture. The current environment cannot resolve `github.com`; exact-blob Node execution and integrated tests loading the real manifest/context/authorization/E1/E2 modules remain outstanding. No new tests were run in this review. Do not claim E3 source/test closure.

**Next bounded work:** correct only the two E3 journal-integrity findings, add focused corruption/identity-mutation tests, then run native Node against exact committed source/test bytes and the integrated real PROJECT V2 manifest dependencies. Update the E3 audit and branch tracking with exact commands, runtime version, blob hashes and results before closure.

**Boundary reaffirmation:** no production workbook or Drive operation, live Sheets/Apps Script/browser test, migration, deployment, merge, cutover, paid service or scope expansion. MDB08 and PG-01 remain separately gated.


## 43. Branch-wide documentation and monitoring audit — 2027-01-01

**Audit coverage:** enumerated the committed branch tree (274 tracked files: 161 under DOCUMENTATION, 68 under tests, 27 under SOURCE_CODE, with remaining workflow/project files). Reviewed the multi-database charter, authoritative multi-database status/roadmap/handoff/continuation, WP-MDB07 implementation matrix and exit audit, WP-MDB05/MDB06 exit records, WP-MDB08 scope/exit monitoring, PG-01 live-validation monitoring, documentation index, and current E3 source/test/manifest references. This is a branch-wide inventory and control-document consistency review, not a line-by-line reread of all 161 documentation files.

**Discrepancies corrected:**
1. The architecture charter contained older V8-derived schema counts and pre-MDB05/MDB06/MDB07 stage descriptions as its latest status. Added a superseding 2027-01-01 checkpoint with V9/CENTRAL V2/PROJECT V2 and current package states.
2. WP-MDB07 implementation matrix and scope/exit audit stopped at E3 audit-open / E2-pending wording. Added current E1/E2 completed increment state and E3 implementation, open findings and exact evidence gates.
3. WP-MDB08 monitoring still appeared as an untouched template and PG-01 stated all eight WPs were pending. Corrected both to reflect MDB01–MDB06 accepted, MDB07 in progress, MDB08 not started and PG-01 not eligible/not authorized.
4. The authoritative roadmap, status, handoff and continuation prompt now point to the same bounded E3 integrity-hardening next action.

**Current monitoring baseline:** WP-MDB01–WP-MDB06 Closed / Accepted at design/architecture gates; WP-MDB07 In Progress; MDB07-06E1/E2 completed source/mock increments; MDB07-06E3 implemented but open; MDB07-06E4/E5 gated; WP-MDB08 Not Started; PG-01 Not Started and not authorized. E3's two journal/descriptor integrity findings and exact-blob/integrated test blockers remain open. No package is represented as production-ready.

**CI monitoring:** GitHub reports no push workflow runs associated with documentation-only commit `31a13e99b41f73bae52175c78d85f0424bd8f96e`. This is not a test failure; the documentation commit did not produce CI evidence. No workflow was manually triggered. Historical CI evidence remains scoped to the exact commits and test suites recorded in the relevant work-package documents; it must not be generalized to this documentation head.

**Residual limitations:** not every historical WP-MDB01–WP-MDB07 decision/audit file was reread line by line; many are immutable historical records. The branch-wide review checked the authoritative control documents and key gates for current-state consistency. The general PMS-VRY documentation files (`DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, `NEXT_SESSION_CONTINUATION_PROMPT.md`) retain broader application/modernization history and are not substituted for the multi-database-specific control set. No unrelated historical workstream was rewritten.

**Disposition:** documentation and monitoring alignment corrections committed and verified. Programme is on its bounded E3 integrity-hardening path, but branch-wide documentation is not declared universally defect-free. Continue to update the E3 audit, implementation matrix, WP07 exit audit, multi-database status/roadmap/handoff/continuation, and downstream gate monitoring whenever evidence or state changes. No source implementation, Node test, live Sheets/Drive operation, migration, deployment, merge, cutover or paid action occurred in this audit.


## 44. WP-MDB07-06E3 journal-integrity hardening — 2027-01-01

E3 source corrections and four focused failure-injection cases are committed. Journal append read-back compares every manifest-owned field. Descriptor revalidation checks the full operation/request/project/database/actor identity tuple across present journal steps, unique contiguous sequences, Drive/E3 Spreadsheet_ID binding, and registry Last_Operation_ID / Provisioning_Operation_ID agreement. Source blob: `0ca3cae258958c8e518351382bfb7246e24ad612`; test blob: `28064bd620af2cd3ea8463d8e770d1893f0314ad`. Exact-blob native Node: NOT RUN. Integrated real-manifest/context/authorization/E1/E2 regression: NOT RUN. No GitHub Actions push runs returned. E3 remains In Progress; E4/E5 remain gated. No live Sheets/Drive, migration, deployment, merge or cutover.
