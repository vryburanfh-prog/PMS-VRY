# PMS-VRY Multi-Database Modernization — Session Handoff


> **Source baseline synchronization — 2026-12-24:** At the owner's explicit direction, the application source snapshot from `pms-modernization/workspace-actions-and-compact-forms` was copied into this branch before the WP-MDB01 audit. Source sync commit: `d6ca91ceec4d8d233280eeb6ecc57335628c3cf9`. It added 11 source files and updated 6 existing files under `SOURCE_CODE/`; the three other shared source files were already identical. No tests were run as part of the copy. This is a baseline synchronization only, not multi-database implementation, and does not authorize live Sheets changes, migration, merge or deployment. The charter's earlier prohibition on source edits is superseded only for this owner-directed baseline sync. From this synchronized baseline onward, WP-MDB01 remains read-only: do not edit application source, tests, schemas or live spreadsheets during the audit. Record and investigate any findings without implementing fixes.


**Handoff date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Latest source/test checkpoint:** `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`. **Branch-wide documentation checkpoint before this reconciliation:** `5eefbec23c7a3a232c055a45972549ffe3370332`; subsequent commits in this reconciliation are documentation-only. Confirm the exact branch HEAD before further work.

## 1. Purpose

Continue the separate multi-database architecture workstream: one PMS-VRY portfolio and Web App, with a central portfolio registry and an intended independent Google Sheets database for each project.

## 2. Files that govern this workstream

1. `DOCUMENTATION/MULTI_DATABASE_ARCHITECTURE_CHARTER.md` — authority, confirmed direction and hard restrictions.
2. `DOCUMENTATION/MULTI_DATABASE_ROADMAP.md` — eight work packages, sequence and exit gates.
3. `DOCUMENTATION/MULTI_DATABASE_DEVELOPMENT_STATUS.md` — current status, decisions, risks, blockers and test register.
4. `DOCUMENTATION/MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md` — mandatory exit audit structure.
5. `DOCUMENTATION/WP-MDB01_SCOPE_AND_EXIT_AUDIT.md` — first work package boundary and acceptance criteria.
6. `DOCUMENTATION/WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` — active implementation package boundary, monitoring and exit criteria.
6. `DOCUMENTATION/MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md` — next-session instructions.

## 3. What has been done

- Dedicated branch created from `pms-modernization/workspace-actions-and-compact-forms`.
- Architecture charter records one portfolio / per-project database direction.
- Tracking and monitoring documents are being established on this dedicated branch.
- The owner-directed source baseline sync was followed by approved MDB07 source/mock increments on this branch.
- Selected mock/compatibility regression evidence is documented in the MDB07 status and implementation matrix; native Node and Apps Script runtime are not verified.
- No Google Sheets files or production data changed.
- No migration, merge or deployment authorized.

## 4. Current status

Overall: WP-MDB01–WP-MDB06 Closed / Accepted (design). WP-MDB07 In Progress — Controlled Source/Mock Implementation.  
Current WP: MDB07 — Controlled Implementation & Regression.  
MDB05 was accepted on 2026-12-25, including PPC_HEALTH_V1 and its default 5% schedule-slippage / 10% cost-overrun thresholds. MDB06 was accepted on 2026-12-26 with its documented residual risks. MDB07 implementation remains bounded to approved source/mock increments. No live data movement, production operation, migration execution, merge, deployment or cutover is authorized.

## 5. Operating rules for continuation

- Verify branch and HEAD before work.
- Re-read the charter, roadmap, development status, handoff and current WP scope document.
- Inspect complete relevant source and tests; do not rely on a partial file sample.
- Record exact file paths, symbols, callers, data tables, tests and evidence.
- Do not modify application source during MDB01.
- Keep this branch isolated from the active structural-integrity/UX branch.
- Do not merge, cherry-pick, deploy, or mutate live Sheets.
- Maintain zero-cost tooling.
- Update status, decision/risk logs, handoff and continuation prompt at the end of each substantive session.
- Do not mark a WP complete until its exit audit is recorded and the required approval is received.

## 6. Handoff conclusion

WP-MDB01–WP-MDB06 are Closed / Accepted design packages. WP-MDB07 is the active controlled source/mock implementation package. Continue from the latest MDB07 continuation checkpoint below; do not reopen accepted designs without new evidence.


## 7. Mandatory final programme gate — PG-01

After all eight WPs have passed their individual exit audits, complete **PG-01 — Integrated Live Validation & Operational Acceptance**. This is a programme-level acceptance gate, not a ninth WP.

WP-MDB08 is limited to controlled non-production runtime checks, migration rehearsal, rollback evidence and cutover-readiness assessment. PG-01 is the final integrated validation under actual Apps Script, Google Sheets and browser conditions, covering runtime/deployment behavior, schema and persistence integrity, project isolation/security, project lifecycle, portfolio aggregation/reconciliation, end-to-end browser/role acceptance and recovery.

Before PG-01 starts, all eight WP gates must be satisfied, the release candidate and validation environment must be identified, the protocol and recovery plan approved, and the user must explicitly authorize the target and scope of live validation. Passing PG-01 does not authorize production migration, deployment, data/schema/permission changes, source DB retirement or merge; each remains a separate owner decision.

Read `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md` for the binding checklist. PG-01 is Planned / Not Started; it is not eligible to begin now.


## 8. Current execution checkpoint — WP-MDB01 Exit Audit Prepared

The source-level current-state audit is assembled. The formal report is `DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md`; consolidated findings are in `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`. Do not restart the inventory.

Evidence package includes:
- `WP-MDB01_INITIAL_SOURCE_INVENTORY.md`
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`
- `WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`
- `WP-MDB01_ENDPOINT_PERMISSION_MATRIX.md`
- `WP-MDB01_REFERENCE_INTEGRITY_AND_IDENTITY_MATRIX.md`
- `WP-MDB01_TEST_COVERAGE_MATRIX.md`
- `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`
- `WP-MDB01_SCOPE_AND_EXIT_AUDIT.md`
- `WP-MDB01_EXIT_AUDIT.md`

Current result: 30 canonical tabs / 469 headers; all 81 allowlisted endpoints resolved; 80 direct/delegated operation guards plus the expected Google login exception; both HTML clients traced; all 35 test files reviewed, none run. Current architecture is one active container-bound spreadsheet, without a project DB registry/resolver/provisioner or cross-database aggregator. Critical Start Fresh and schema-repair gate inconsistencies and schema/test/UI contract discrepancies are documented.

No source/test/schema/live Sheets changes after the owner-directed baseline sync. No tests, runtime, browser, backup, restore, Start Fresh, repair or migration operations were performed. No merge/deployment.

**Current status:** Exit Audit Prepared — pending explicit owner review and acceptance. Only after acceptance may MDB02 design begin.


## 9. Second audit checkpoint — 2026-12-24

Verified branch HEAD: `fb128f51a4d74411855f5783ffc9ba46780f1571`. Audited source schema family: V8, 30 tabs and 469 headers; five ancillary tabs are optional/lazy in the source. Code.gs contains 89 API functions; Security.gs contains 37 functions. Existing test/UI expectations require reconciliation to the audited V8 source definitions and the separate CENTRAL and PROJECT manifests. A legacy schema-migration endpoint remains allowlisted; the schema-repair endpoint is allowlisted with its enable flag true despite comments describing a hard gate pending final acceptance. No test run, endpoint invocation, source edit, schema edit or live Sheets action occurred. Continue full endpoint/UI/persistence and authorization audit; MDB01 remains In Progress and MDB02 remains gated.


## 10. Third audit checkpoint — 2026-12-24

Latest documentation checkpoint is after the three evidence artifacts were committed; source baseline reviewed remains `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`.

Evidence files now include:
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`
- `WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`
- `WP-MDB01_TEST_COVERAGE_MATRIX.md`

The audit confirms one active container-bound spreadsheet resolver, no per-project database registry/resolver, and Project_ID row partitioning in shared tabs. Project creation does not provision a separate spreadsheet. IDs are allocated by scanning the current workbook; Audit_Logs has no Project_ID. All 35 test files have been reviewed but none run.

High-priority unresolved controls: Start Fresh source flag true vs UI statement disabled; actual Start Fresh clears System_Settings, all five optional tabs and workbook-only data rows despite UI/test preservation claims; schema repair flag true vs hard-gate comment; restore confirmation is client-side only. Integrity/completeness checks append lifecycle events to Script Properties.

No source/test/schema/live Sheets changes or destructive endpoint calls occurred. Continue exact endpoint-level authorization and CRUD tracing, consolidate risks and complete the MDB01 exit audit. MDB02 remains gated on owner acceptance.


## 11. API authorization scan checkpoint — 2026-12-24

All 81 allowlisted names resolve to source functions. 80 show direct/delegated operation-level authorization; Google credential login is the expected exception. Dispatcher authentication and direct-call wrappers are present. The tokenized public deck route is separate. Continue semantic permission/scope and record-ownership review; no runtime validation has occurred.


## 12. Workbook-only dependency correction — 2026-12-24

The `Roles` tab is not in the canonical schema and has no confirmed application/external consumer. `apiGetRoleAccessAdminData()` resolves its `roles` alias to `Role_Permissions`, not the workbook-only `Roles` tab. `Import_Export_History` also has no confirmed application/external consumer. Restore preflight preserves both workbook-only tabs unchanged, while Start Fresh clears their data rows if present. `System_Settings` is read by Bootstrap but has no application writer and is cleared by Start Fresh. `Role_Permissions` is a separate canonical table with standalone seeding/policy-updater functions and no public API writer found.


## 13. Endpoint permission and CRUD checkpoint — 2026-12-24

Latest source baseline reviewed remains `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`; later commits are documentation only. New files:
- `WP-MDB01_ENDPOINT_PERMISSION_MATRIX.md` — all 81 allowlisted API names resolved with source line and guard expressions; 80 direct/delegated operation guards, one Google login exception.
- `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md` — prioritized risks and open MDB02 decisions.

The table matrix includes CRUD ownership. Current source maps the admin role-access endpoint to Role_Permissions; neither Roles nor Import_Export_History has a confirmed app/external consumer. Restore preserves these workbook-only tabs; Start Fresh clears their data rows. System_Settings is read by Bootstrap, has no app writer found and is cleared by Start Fresh. Role_Permissions is separate, canonical and seeded by standalone helpers.

Open semantic permission review item: Project Register data uses page access + assignment filtering + WBS_Schedule.view, but no explicit Projects.view check. Do not classify as an exploit without reviewing intended policy. No source/test/schema/live data changes; no tests/runtime/browser checks.


## 14. Read/list operation side effects — 2026-12-24

Client Presentation scope options can create its optional tab; Escalations/Snapshots readers can initialize headers on existing empty tabs; digest ledger listing can transition stale PENDING rows to UNKNOWN; integrity/completeness audits append Script Properties history. Treat these as source-defined side effects; no endpoint was called.


## 15. UI/API callsite inventory — 2026-12-24

The main index UI invokes 77 distinct allowlisted API property methods via the shared proxy/dispatcher, plus Google credential login through a dispatcher string. No main-UI property call is missing from the allowlist. Presentation.html calls the public published-deck token endpoint directly. System-readiness has an internal consumer; import alias and project WBS depth setter have no direct HTML caller found. These remain documented compatibility endpoints pending purpose review.


## 16. Source-comment reconciliation — 2026-12-24

Earlier interpretation was incorrect: apiGetRoleAccessAdminData resolves the roles alias to Role_Permissions; it does not read the workbook-only Roles tab. PMO_Digest_Dispatches Start Fresh “preservation” wording is ambiguous: code clears data rows but retains tab/header structure. Role_Permissions seed is called by manual runPMSecurityMigration_(); no public API writer found.


## 17. Formal WP-MDB01 exit audit prepared — 2026-12-24

- Exit report: `DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md`.
- Evidence package: initial inventory; table ownership/CRUD; endpoint storage/auth; endpoint permission matrix (81 endpoints); reference integrity/ID matrix; 35-suite test coverage; consolidated findings/open decisions; scope/exit audit.
- Audit conclusion: current source is a single active container-bound workbook, with no project DB registry/resolver/provisioning or cross-database aggregation. Critical Start Fresh and schema-repair gate inconsistencies remain open; schema/test contract and Start Fresh scope discrepancies remain open; ID/audit lineage and shared/portfolio data ownership are MDB02 design decisions.
- 35 test files reviewed; 0 tests run. No Apps Script runtime, live Sheets or browser validation. No source/test/schema/live data changes after baseline sync. No destructive operation invoked.
- WP-MDB01 is at Evidence Review / Exit Audit Prepared, not Closed / Accepted. MDB02 remains blocked until the user explicitly accepts the audit baseline.


## 18. Current handoff decision gate

WP-MDB01 source-level audit evidence and the formal exit report are prepared. Read `DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md` and `DOCUMENTATION/WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`. Do not repeat the audit from scratch. Await explicit owner acceptance or process only bounded rework the owner identifies. After acceptance, proceed to WP-MDB02 design only. No source implementation, schema mutation, live spreadsheet operation, merge or deployment is authorized by this handoff.


## 11. Cross-branch reference review — owner-approved, read-only source

The owner approved reviewing modernization documentation as reference input. The reference branch is `pms-modernization/workspace-actions-and-compact-forms` at verified HEAD `74b7afc3a44b75dd87a93ce7dca4c816714323fa`. It is read-only for this programme: do not edit, commit, push, merge, cherry-pick or trigger workflows there. Continue all work on `pms-multidb/project-isolated-databases` only.

Review record: `DOCUMENTATION/MULTI_DATABASE_CROSS_BRANCH_ARCHITECTURE_REFERENCE_REVIEW.md`. The review captures approved database lifecycle boundaries, comprehensive schema audit/repair governance, backup verification limits, non-atomic restore semantics, migration preflight/staging/go-no-go controls and operation-history requirements. Apply these as design constraints; do not assume their existing single-workbook implementation already supports multiple databases.

This approval is not WP-MDB01 exit acceptance. WP-MDB01 remains pending explicit acceptance; MDB02 must not start until that gate is separately satisfied.


## 12. Owner acceptance and WP-MDB02 start — 2026-12-24

The owner explicitly accepted `WP-MDB01_EXIT_AUDIT.md` and its residual findings. WP-MDB01 is Closed / Accepted; no not-tested or partial criteria are represented as passed. WP-MDB02 has started in design-only mode. Read the WP-MDB02 artifacts and latest delegated decisions before continuing. The owner has delegated central/local allocation and application-driven schema decisions; complete the integrated package and respect all later implementation gates. Work only on `pms-multidb/project-isolated-databases`; the modernization branch remains a read-only reference.


## 10. Latest handoff — WP-MDB02 design refinement (2026-12-24)

**Current branch:** `pms-multidb/project-isolated-databases`  
**Previously verified HEAD before this tracking refresh:** `2312133a78802e57e75e60e1c4255a214a4b0eae`  
**Current WP:** WP-MDB02 — Target Architecture & Data Ownership Design  
**Status:** In Progress — Design Only; owner decision pending.

WP-MDB01 was accepted by the owner and must not be repeated. The current MDB02 package has been refined with concrete proposed defaults. Read ADR Section 16, the allocation matrix decision refinement, the expanded decision/risk register, scope checkpoint and data-flow Sections 8–10 (audit/outbox sequence, public presentation token resolution and explicit no-transaction boundary). These proposals are not approvals.

Selected design: dedicated central registry; project-local presentation payload with central hash-only publication index; scope-based Escalations and PMO snapshot split; central digest configuration and dispatch ledger; central write-ahead journal with PREPARED/COMMITTED project outbox and idempotent ingestion; Project_ID + Entity_Type + Record_ID cross-project identity preserving legacy IDs; strict schema compatibility; controlled Drive ownership; bounded/resumable portfolio fan-out; Roles and Import_Export_History excluded from active central manifest and preserved in legacy source/verified backup; coordinated restore activation.

**Next:** continue source-grounded review of the refined recommendations and prepare one consolidated owner decision package. Do not close MDB02 until the owner explicitly approves or amends the ADR. Do not begin implementation or later work-package execution without the applicable gate.

No code/tests/schema/live data/permissions changed; no tests or live runtime operations were performed. Keep modernization branch read-only and all work on the dedicated multi-database branch.


## 11. Owner requirement update — Save Project provisions V8 database

The owner clarified the intended UX: **Web App → Project Register → Save Project** creates a separate Google Sheets database for each newly saved project, initialized only with the approved PROJECT-role subset derived from V8. The central database retains its own separate CENTRAL-role subset. This is now documented in MDB02 ADR Section 17, data-flow Section 11, decision/risk register Section 7 and scope/exit audit Section 10.

Treat this as a target requirement, not current functionality. MDB04 owns detailed provisioning design; MDB03 owns trusted project context resolution; MDB05 owns existing-data migration. The new project remains PROVISIONING until the exact PROJECT-role tabs/headers, project binding, access and registry read-back are verified. Duplicate clicks and uncertain outcomes must reconcile using one Operation_ID. Existing-project edits never reprovision. V8 must first be reconciled against the audited source/test mismatch (30 tabs/469 headers/version 8 versus tests asserting 462/obsolete schema-version assertion).

No source/tests/schema/live Sheets changes were made. No spreadsheet was created. Keep MDB02 design-only and preserve all approval gates.


## 12. Delegated architecture decision — central control plane and project database split (2026-12-24)

The owner delegated the technical decision about central versus project-local tables. Do not ask the owner to allocate individual tabs again; use the selected design in:
- WP-MDB02 ADR Section 18.
- WP-MDB02_TABLE_ALLOCATION_MATRIX.md.
- WP-MDB02_DATA_FLOW_AND_SEQUENCE.md Section 12.
- WP-MDB02_DECISION_AND_RISK_REGISTER.md Section 8.
- WP-MDB02_SCOPE_AND_EXIT_AUDIT.md Section 11.

Selected target: one persistent central control-plane workbook and one Web App/codebase. A new Project Register Save Project creates only one dedicated project workbook. That workbook has the project-owned V8-derived manifest: 17 project core tabs + 3 project ancillary tabs + Project_Database_Metadata + Project_Event_Outbox = 22 defined tabs. Central identity/authentication, permissions, assignments, Projects, registry, operation journal, audit, portfolio-scope records, digest dispatch and public presentation index remain central. The central workbook is not recreated for each project.

Registry lifecycle, not Projects.Project_Status, controls PROVISIONING/ACTIVE. Success requires exact manifest verification, project binding/access verification, registry read-back and matching journal SUCCEEDED. Duplicate submissions/timeouts reconcile through the same request key/Operation_ID; never blindly create another workbook. Existing-project edits never reprovision. Project_Assignments do not imply direct Drive sharing.

Stale test assertions and source/header contract differences remain blocking before MDB04 can freeze either role initializer. Do not modify source/tests/schema during MDB02.

WP-MDB02 remains Design Only pending integrated ADR final review. No implementation, live spreadsheet creation, migration, Drive permission change, deployment, merge or production cutover occurred. Keep work on pms-multidb/project-isolated-databases; modernization branch remains read-only.


## 13. Schema composition clarification — authoritative

V8 is the source of tab/header definitions, not a mandate to copy all V8 tabs into either database. The central workbook receives only the CENTRAL-role subset; every project workbook receives only the PROJECT-role subset. Each role manifest must list exact tab names, exact ordered headers, requiredness, keys/references and its own contract version/hash. Project-only operational records must not be duplicated centrally; central identity, credentials, permissions, registry and portfolio-control records must not be copied into project workbooks. The project manifest's 22-tab logical count does not imply the central manifest has the same shape or that either database is a full-schema clone.


## 14. Application-driven schema contract continuation — 2026-12-24

The owner explicitly delegated technical authority to determine and make necessary central/project-local database structure changes based on application requirements. Do not ask for individual tab/header allocation approval again.

Continue from ADR Section 19, which now defines:
- Central Project_Database_Registry (authoritative binding/lifecycle).
- Central Database_Operation_Journal (append-only step/reconciliation evidence).
- Central Audit_Logs extension (preserve 10 V8 fields; append Project_ID, Project_Database_ID, Entity_Type, Operation_ID, Event_ID, Outcome, Correlation_ID).
- Central Client_Presentation_Publications (hash-only token index).
- Project_Database_Metadata (local project/schema provenance).
- Project_Event_Outbox (local immutable event staging and delivery state).

Next: perform the integrated cross-document review, reconcile any remaining status/approval wording, verify all risk/sequence/manifest statements against source, and complete the WP-MDB02 exit audit. Do not implement source or mutate live spreadsheets during this design pass. WP-MDB03/WP-MDB04/WP-MDB07 and final PG-01 remain gated as chartered.


## 15. Source/test drift found during integrated review

Current `DatabaseSchema.gs` is V8 / 30 tabs / 469 ordered headers. `database_schema.test.js` still asserts an obsolete schema-version value and 462 headers; `database_import_preflight.test.js` still expects 462 headers and the older destination version in its restore fixtures. These assertions are not reported test failures because no tests were run. Preserve valid historical import/restore compatibility cases while updating target expectations and adding separate CENTRAL/PROJECT manifest coverage in WP-MDB04. No source/tests were changed.



## 16. Additional source-grounded design decisions

- Add central PMO_Digest_Configurations (one schedule per Project_ID) distinct from PMO_Digest_Dispatches; one bounded script-wide scheduler replaces single-project Script Properties config.
- Project_Event_Outbox has separate Mutation_Status and Delivery_Status. Prepare before mutation, commit only after read-back, and deliver only committed events.
- Public presentation token lookup uses central hash-only publication index plus registry-bound project-local payload; legacy raw-token links remain a controlled transition.
- Snapshot read APIs do not create tabs/headers; role-specific initializers own schema creation.

See ADR Sections 19.6, 19.9 and 19.10, and Data Flow Section 14. Continue integrated consistency review and exit audit; no source/test/live changes were made.



## 17. Final role-contract totals and ownership refinements

- Active CENTRAL: 16 tabs / 236 ordered headers. Includes four new infrastructure tabs, seven appended Audit_Logs fields, five Projects projection-provenance fields, and four central PMO_Snapshots provenance fields.
- Active PROJECT: 22 tabs / 386 ordered headers, including 10 metadata fields and 27 event-outbox fields.
- Roles and Import_Export_History are excluded from the active central schema (no application/external consumer identified); preserve legacy source tabs unchanged in original/verified backup, no deletion.
- Cross-database project record identity is Project_ID + Entity_Type + Record_ID. Existing local IDs remain unchanged.
- Central project progress/health are derived projections with source freshness; central portfolio snapshots record coverage/watermarks; project snapshots remain V8-shaped.
- Do not aggregate Team_Workload people by name; Employee_ID needs uniqueness/stability evidence in MDB06.


## 18. Correction — Roles reader trace

Current branch source confirms `resolvePhase12TabName_('roles')` maps to `Role_Permissions`; `apiGetRoleAccessAdminData()` does not read the workbook-only `Roles` tab. The previous handoff statement to the contrary is superseded. Roles and Import_Export_History remain excluded from the active CENTRAL manifest under the accepted no-consumer review, with legacy source tabs preserved unchanged until a separate retention decision.


## 19. Final package review checkpoint

The integrated WP-MDB02 design package is prepared for owner review. Selected active target contracts: CENTRAL 16 tabs / 236 headers; PROJECT 22 tabs / 386 headers. The V8 source subset arithmetic reconciles exactly (30 source tabs / 469 headers; central 12/146; project 20/349; overlap only Escalations and PMO_Snapshots). Source trace correction: apiGetRoleAccessAdminData resolves to Role_Permissions, not the workbook-only Roles tab. No tests were run and no source/tests/live databases were changed.

Next action is the owner's review/acceptance of the complete WP-MDB02 package. Do not start MDB03/MDB04/MDB06 or implementation until the formal gate is satisfied. Continue only on the multi-db branch; modernization branch remains read-only.


## 20. Formal exit audit status

WP-MDB02 formal exit audit is prepared in `WP-MDB02_SCOPE_AND_EXIT_AUDIT.md` Section 18. Its decision is BLOCKED only pending final owner acceptance of the integrated package; no technical rework is currently identified for presentation. Audited design package HEAD: `2c095e6b82dc341d1ea48c838b1fb50b51cebed0`; audit report commit: `3e5bb7d08c4c2ea9ca5951531d98f6f6e0f7b104`. No tests were run and no source/test/live database changes were made. Do not begin successor WPs until owner acceptance is recorded.


## 21. Owner acceptance and current work package — 2026-12-24

Owner acceptance received: WP-MDB02 integrated architecture, central/project ownership allocation and target schema package accepted. Formal closure is recorded in WP-MDB02_SCOPE_AND_EXIT_AUDIT.md. Accepted role totals remain CENTRAL 16/236 and PROJECT 22/386. No tests, runtime checks, live Sheets, Drive ACL or quota/performance evidence were produced for MDB02.

**Current WP:** WP-MDB03 — Database Context / Access Layer Design (In Progress — Design Only).

First actions: verify branch HEAD; reread charter, roadmap, status, handoff, MDB01/MDB02 evidence and exit template; inspect all current source and tests for spreadsheet resolution and access; build a complete caller/callee map; design server-created typed central/project contexts and fail-closed registry resolution. Never accept client-supplied Spreadsheet_ID. Do not edit source/tests or mutate live data. Record exact evidence and limitations; finish with formal exit audit and owner acceptance.


## 22. WP-MDB03 initial evidence checkpoint — 2026-12-24

WP-MDB03 is In Progress — Design Only. Initial source review confirms Database.gs getMasterSpreadsheet_() relies on SpreadsheetApp.getActiveSpreadsheet(), generic CRUD/ID helpers inherit that implicit selector, ClientPresentation.gs contains direct active-spreadsheet storage/public lookup paths, Security.gs authenticates against active-workbook Users/Auth_Sessions/Role_Permissions/Project_Assignments, and project APIs in Code.gs filter records inside the active workbook rather than opening isolated project databases. PmoSnapshots.gs, ProjectControlsRegistry.gs, schema/integrity tools and PmoDigestTriggers.gs also require explicit context treatment.

The initial inventory, test coverage map, proposed CentralDatabaseContext/ProjectDatabaseContext contracts, resolver sequence, helper signatures, cache namespacing and lock implications are recorded in WP-MDB03_SCOPE_AND_EXIT_AUDIT.md Sections 11–15. This is not yet the exhaustive inventory or an exit conclusion. Tests run: 0. No source/test/live Sheets/Drive/deployment changes. Continue the full caller and API classification before freezing the design.


## 23. MDB03 expanded source/frontend checkpoint — 2026-12-24

The MDB03 scope audit now includes expanded evidence for ProgressMeasurement.gs, PmoEscalations.gs, index.html and Presentation.html; mixed-scope Escalations routing; the dashboard PMS_SERVER_RUN/API dispatcher; absence of client-supplied Spreadsheet_ID/databaseId in the inspected UI; the public presentation token flow; and separation of backup verification / administrator-selected restore source IDs from project DB routing. An initial context classification of the 81-name API allowlist is documented in MDB03 scope Sections 16–17 and remains preliminary.

Do not assume the call-site inventory is complete. Continue tracing all 81 APIs, nested helper calls, every source module, client arguments, export/restore/backup paths, triggers and background jobs. Tests run: 0. No source/test/live changes. MDB03 remains design-only.


## 24. MDB03 allowlist/test/dispatcher checkpoint — 2026-12-24

A repository-wide static scan confirmed all 81 private API allowlist names have server function definitions across the 17 .gs modules. The MDB03 audit now records the complete preliminary context grouping, direct storage and cache/lock paths, Node VM single-workbook test harness limitations, a two-database regression catalogue, dispatcher/wrapper authentication behavior, and the single-project Script Properties digest scheduler. Eight relevant tests were inspected but none executed. Stale schema-version/header assertions remain assigned for reconciliation in MDB04 against the approved V8 source schema; no alternative schema family is proposed. No source/test/live changes. WP-MDB03 remains design-only and open.


## 25. MDB03 endpoint-body scan checkpoint — 2026-12-24

A static scan of all 81 allowlisted endpoint bodies was completed for inline authorization and storage-helper references. Section 25 of WP-MDB03_SCOPE_AND_EXIT_AUDIT.md records the interpretation: many endpoints delegate to Locked_ functions and private endpoints are additionally wrapped by installApiAuthenticationGuards_, so thin-wrapper absence of inline guards is not itself a defect. Full wrapper-to-locked-function and nested-helper ordering remains open. AUTH_CALL_TOKEN_/AUTH_CONTEXT_CACHE_ are authentication globals, not database contexts. No tests or source changes.


## 26. MDB03 access ordering and cross-project read checkpoint — 2026-12-24

WP-MDB03 audit Sections 26–27 now trace central authentication/assignment dependencies, the authorization-before-project-resolution sequence, generic storage helper contract, cache and ScriptLock requirements, portfolio and Project Register preloading patterns, project overview reads, project create/update/archive boundaries, privileged lifecycle source/target separation, and audit log field limitations. The current portfolio and Project Register APIs preload project-owned records before filtering/authorizing each project; this single-workbook pattern must not be ported into the target. Filter central project visibility and assignment first, then independently validate registry and open each project DB. No tests/source/live changes.


## 27. MDB03 mixed-scope services checkpoint — 2026-12-24

MDB03 audit Section 28 now covers mixed-scope Escalations, project/portfolio snapshot ownership, Client Presentation local payload + central hash-only publication index, legacy public token migration, digest config/scheduler/central ledger, and nested API composition. Preserve UNKNOWN/no-blind-resend digest semantics. Remove ensure-on-read side effects from ordinary read endpoints. Any AI generation provider remains subject to zero-cost and data-disclosure approval; no paid provider is authorized. No tests/source/live changes.


## 28. MDB03 sequence and failure/recovery checkpoint — 2026-12-24

MDB03 audit Section 29 now includes authenticated project read, cross-database mutation and portfolio aggregation sequence diagrams, a failure/unknown-state recovery matrix, context ownership invariants and deferred quota/lock/cache decisions. No numeric performance or quota claims are made without measured test-copy evidence. No tests/source/live changes.


## 29. MDB03 Project Controls and WBS boundary checkpoint — 2026-12-24

Audit Section 30 documents Project Controls permission-before-read, local WBS reference validation, a Main WBS save pre-authorization lookup ordering concern, WBS archive/delete ownership, and the central/local split required by recalculateProjectProgressEngine_. Current progress engine writes local WBS rollups and Projects overall progress in one workbook; target must write local hierarchy then publish central derived summary with provenance/journal/outbox. No tests/source/live changes.


## 30. MDB03 privileged lifecycle checkpoint — 2026-12-24

Audit Section 31 documents backup verification depth (structural, not full content), restore source/destination binding and missing independent server confirmation, enabled Start Fresh and schema-repair flags despite UI/comment disabled messaging, legacy V7-named migration incompatibility, limited identifier integrity checks, and bounded Script Properties lifecycle history. No lifecycle endpoint was invoked; no source/test/live changes.

## 31. MDB03 identity, user administration, project lifecycle and scheduler checkpoint — 2026-12-24

WP-MDB03 audit Sections 32–35 now trace central identity resolution, user administration partial-write behavior, project create/update/archive/restore sequencing and the scheduled digest trigger/background execution path. Key target constraints: all identity/access tables remain CENTRAL; assignment failures must be distinguished from empty assignments; user assignment must require an eligible registry binding; Save Project becomes idempotent provisioning; metadata and local execution updates require coordinated contexts; archive checks local child state before central status change; scheduled jobs use a trusted internal descriptor and bounded registry-validated project contexts. The current trigger worker calls an allowlisted digest builder that is also authentication-wrapped; verify trigger identity in non-production runtime rehearsal rather than assuming success or failure. No source/test/live changes; tests run 0.

## 32. MDB03 source storage and API coverage checkpoint — 2026-12-25

Audit Sections 36–37 inventory the 17 Apps Script files, classify active-workbook storage paths by target CENTRAL/PROJECT/CROSS ownership, and reconcile the 81-method API allowlist against 114 api* declarations and 78 main-UI API calls. Key cross-cutting risks: table-only cache namespace, script-wide locks/properties/triggers, ensure-tab side effects during auth/ordinary reads, and missing multi-database regression suites. Existing test files were inspected but not executed. Next: finish endpoint-by-endpoint mapping for remaining business API families and prepare MDB03 formal exit review. Design-only; no source/test/live changes.

## 33. MDB03 endpoint authorization ordering checkpoint — 2026-12-25

Audit Section 38 traces WBS/schedule, progress-log, weekly-report and Team_Workload paths. Several update handlers lookup caller-supplied record IDs before authorizing the requested Project_ID; target must authorize centrally and validate registry before opening a project DB or looking up a local record. Project Register and Portfolio readers also preload shared local data before visibility filtering. Keep WBS/progress/reports/workload local, with only bounded Employee_ID-based portfolio aggregation. Preserve immutable progress/report lifecycle and use central journal/local outbox for split writes. No source/test/live changes; tests run 0.

## 34. MDB03 procurement/financial and portfolio analytics checkpoint — 2026-12-25

Audit Section 39 traces Procurement/Financial CRUD and recovery, executive dashboard, alerts, schedule risk, cross-module work and exports. Procurement/Financial are PROJECT-owned; write/delete endpoints authorize before record lookup and use single-workbook recovery, not cross-file transactions. Dashboard/alert/risk readers load shared local tables then filter by visible IDs; target must centrally filter authorized and registry-eligible Projects before bounded DB fan-out. Export permission remains distinct from view, with central audit; reconciliation export is diagnostic, not repair. Read-only Procurement/Financial API currently takes a mutation lock. No source/test/live changes; tests run 0.

## 35. MDB03 presentation and lifecycle compatibility checkpoint — 2026-12-25

Audit Section 40 completes source tracing for Client Presentation, public published-deck retrieval, module report export and lifecycle compatibility endpoints. Scope-options read still has a schema-creation side effect. Public presentation still uses 32-hex raw token lookup in the active workbook; target is a 64-hex hash-only CENTRAL index and project-local payload. Module reports require distinct view and export permission. V7 migration, Start Fresh, backup/template/restore and import aliases remain allowlisted; import is full restore. Start Fresh and V8 repair flags are true. Do not invoke or change them during MDB03. Next consolidate the complete endpoint matrix and formal exit report. No source/test/live changes.

## 36. MDB03 consolidated endpoint matrix checkpoint — 2026-12-25

Created WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md for all 81 allowlisted API names, with target ownership and permission/routing boundaries. Special password-login and public presentation routes are separately documented. Continue formal source cross-check for each endpoint's first authorization, tables, nested calls, mutation/audit/recovery path and regression test; do not treat the matrix as proof that every path has been fully verified. MDB03 remains design-only; tests run 0; no source/test/live changes.

## 37. MDB03 authentication and scheduler deep trace — 2026-12-25

Audit Section 42 confirms auth/session/role/assignment data is active-workbook based; login may create auth tabs/headers; session writes precede login audit; assignment read failure is swallowed into an empty assignment list. Admin assignment shortcut must not bypass registry validation. User-admin multi-tab writes are lock-serialized/stage-tracked but lack durable operation journal. Project create remains sequential Project → creator assignment → audit without provisioning/idempotency. Scheduled worker uses one Script Properties config and calls wrapped digest API without a typed trusted internal identity; runtime identity remains unverified. Next consolidate risk severity and formal MDB03 exit criteria. No source/test/live changes; tests run 0.

## 38. MDB03 consolidated risk and exit-gate register — 2026-12-25

Created WP-MDB03_FINDINGS_AND_EXIT_GATE_REGISTER.md: 18 findings (4 Critical, 9 High, 5 Medium), acceptance evidence, downstream WP dependencies and ten formal exit gates. Critical architecture blockers are active-workbook resolution, auth/schema mutation, authorization-before-lookup and registry enforcement. Matrix covers 81 allowlist names, but exact nested call-graph verification remains open. Continue the endpoint source cross-check; do not close MDB03 or start implementation. Design-only; tests run 0.

## 39. MDB03 endpoint trace — Project Controls, escalations, snapshots, presentations and digest ledger

Section 44 adds exact traces. Two additional pre-authorization lookup defects are confirmed: Project Controls save finds the existing record and checks ownership before module permission; digest reconciliation ensures/reads the ledger and looks up Request_Key before Administrator permission. Digest ledger listing changes stale PENDING to UNKNOWN during a read. Escalation upsert authorizes before lookup and compensates parent/link writes; snapshot capture has request-key idempotency but nested public API calls; presentation scope-options may create its tab during read; public deck token remains 32-hex/raw/active-workbook. No source/test/live operations; tests run 0.

## 40. MDB03 administration/lifecycle/export trace

Section 45 traces Bootstrap, User List, role access, readiness, lifecycle, CSV and module report endpoints. User List still calls ensureHybridAuthTables_ during a read. Readiness is central-only; spreadsheet ID is display metadata. Lifecycle history is Script Properties, not durable journal; V7 endpoint conflicts with V8-only target; Start Fresh and V8 repair flags are enabled and must remain uninvoked. Export/report APIs enforce closed allowlists and export permissions before data reads. No source/test/live operations; tests run 0.

## 41. MDB03 findings register reconciled

Findings register is at 25 total (4 Critical, 13 High, 8 Medium); totals corrected. F19–F25 cover Project Controls/digest pre-auth lookups, digest read-side mutation, nested active-workbook service calls, ensure-tab side effects and User List auth schema creation. Continue remaining endpoint reconciliation and verify documentation/source HEAD; no implementation or live operations.

## 42. WP-MDB03 continuation — workload/reference endpoints

Current verified branch HEAD remains `328eef3e459457735a8206ec2bf43f0338cd970a` before this documentation-only update. New source trace covers `apiGetClientProjectOptions`, `apiGetProjectReferenceNames`, `apiGetProjectEmployeeDirectory` and `apiGetTeamWorkloadData`.

Key outcomes:
- F03 is reinforced by the workload endpoint loading all Projects and Team_Workload rows before filtering visible projects.
- F26 (Medium): workload rollup falls back to Employee_Name when Employee_ID is missing; prohibited by the accepted global identity rule.
- F27 (Medium): employee directory deduplicates by display name and retains the first ID, risking false merges.
- Client project selector currently does not require registry ACTIVE/current verification before showing a project as selectable.
- Project reference endpoint's authorization-before-read order is positive and should be preserved when context-aware repositories are implemented.

After this handoff documentation update, recheck branch HEAD and all changed files. MDB03 remains open, design-only; no tests or runtime/live operations were run.

## 43. Current verified checkpoint — 2026-12-25

- Findings register is now **27 total (4 Critical, 13 High, 10 Medium)**, F01–F27. The 25-finding count in earlier handoff notes is historical and superseded.
- Six commits were added after prior HEAD `328eef3e459457735a8206ec2bf43f0338cd970a`; compare shows six changed files, all documentation, zero source/test changes.
- Latest work remains design-only. No tests executed and no live Apps Script, Sheets, Drive, browser, migration, deployment or cutover activity.
- Continue exact reconciliation of the remaining allowlisted API call graphs and map evidence to existing regression tests. Do not treat the 81-name matrix as proof that every nested service path is fully traced.

## 44. Dispatcher name coverage checkpoint

Current source reconciliation confirms 81 unique dispatcher allowlist names, all 81 represented in the endpoint matrix and all 81 declared across the 17 Apps Script source files. The source scan counted 116 `api*` declarations including internal locked helpers and compatibility aliases. Special password-login/logout and public presentation-token routes were kept distinct from the 81-name allowlist as described in the MDB03 audit.

Do not overstate this result: name-level coverage is complete, but full nested call-graph, authorization ordering, table ownership, audit/recovery and regression-test mapping remain open.

## 45. WBS / lifecycle endpoint deep trace

New static review covers project create/update/archive, overview, WBS/Gantt reads, baseline capture, progress-policy recalculation, leaf Activity/childless Module progress and Gantt quick update. Positive authorization-before-read sequences are documented in MDB03 Section 49. F28 (High) records the Gantt quick-update pre-auth lookup: Activity_ID is read to derive Project_ID before WBS_Schedule.edit. Target must accept Project_ID as business scope, authorize and pass registry validation before local lookup.

Current findings: **28 (4 Critical, 14 High, 10 Medium)**. No source/test changes, no tests run, no live operations. Continue remaining endpoint call-graph and regression-test mapping.

Related existing test `tests/wp_si07_frontend_api_alignment.test.js` F04 checks measured-progress role enforcement, but not the F28 authorization-before-lookup order or registry gate. A dedicated regression assertion remains required; no tests were executed.

## 46. WBS structure save/archive/delete trace

Section 50 confirms the pre-authorization lookup pattern for Main WBS, Activity and Task save handlers (reinforces F03). Archive and permanent delete authorize first, then lookup and verify ownership before blockers/mutation. Existing `wbs_leaf_regression.test.js` covers several WBS rules but not authorization-before-first-lookup for every save endpoint or future registry gating. No new finding added; F03 reinforced. Current findings remain 28 (4 Critical, 14 High, 10 Medium). No tests run or source changes.

## 47. Progress/report/workload and procurement/financial endpoint trace

WP-MDB03 Section 51 adds the progress, weekly report, workload mutation, procurement and financial endpoint review.

- F03 is reinforced by pre-authorization record lookups in Progress Log save, Weekly Report save and Team Workload assignment save.
- Positive permission-before-read paths to preserve include Progress Log delete/review, Weekly Report delete/void, workload delete, procurement/financial save/delete, and procurement/financial read/export.
- Progress approval and schedule application are distinct persistence stages; an application failure must not erase approved evidence.
- Procurement/Financial read and reconciliation export currently hold a mutation ScriptLock despite being read-only; this reinforces F14.
- F29 (Medium) records that Client project options do not require an ACTIVE/current registry binding and successful provisioning journal before showing a project as operationally selectable.
- Findings: **29 total (4 Critical, 14 High, 11 Medium)**. No source/test changes; tests run 0; no live operations.

## 48. Cross-module employee identity aggregation

F26 now covers the Employee_ID-or-name fallback in Team Workload, Executive Dashboard and Alert Thresholds. The accepted target rule is strict: globally stable Employee_ID only for cross-project rollups; missing/unstable IDs are not name-merged and must be visible as data-quality exceptions. F27 remains project-directory deduplication by display name. No source/test changes or tests run.

## 49. Project reference, overview, Gantt and export endpoint trace

WP-MDB03 Section 53 documents positive permission-before-read paths and the remaining multi-database boundary. Project Reference Names, Employee Directory, Project Overview, Gantt/Baselines and module/CSV exports check the relevant assignment/module/export permissions before project-scoped record reads. Those checks must be retained and followed by registry ACTIVE/current verification and typed PROJECT resolution. Employee Directory confirms F27. Portfolio CSV reads shared WBS rows before filtering visible Projects, reinforcing F03. Project Overview conditionally reads Approvals only when authorized. Export audit failure must continue to withhold verified success. No new finding; no source/test changes or tests run.

## 50. Regression-test mapping and MDB07 requirements

WP-MDB03 Section 54 records exact test evidence and gaps. Existing suites cover selected progress permission, workload validation, scoped CSV allowlists/audit failure, assignment precedence, dispatcher parity, WBS blockers and Project Controls validation. They do not prove the future registry-before-read gate, no active-workbook fallback, same-ID cross-project isolation, or all first-local-lookup ordering. Additional current suites for user admin, presentation, digest, snapshots, schema/lifecycle, weekly reports and Phase 10 are relevant but not sufficient for target multi-DB behavior. MDB07 must add the 14 test families listed in Section 54. No tests were executed.

## 51. Full source inventory recheck

WP-MDB03 Section 55 re-fetches and scans all 17 current Apps Script files for API declarations and platform storage services. The source inventory aligns with the existing target design and findings: explicit central/project routing, DB-aware cache, script-wide lock/property/trigger coordination, read-only request paths and typed role-specific lifecycle operations. No new finding added; full nested call-graph reconciliation remains in progress. No source/test changes or tests run.


## 52. Security helper and authentication flow checkpoint

Read WP-MDB03_SCOPE_AND_EXIT_AUDIT.md Section 56 and the F04/F02 clarifications in the findings register. Administrator fast returns in current permission helpers do not satisfy the target registry gate and currently bypass the helper's normal Project_ID-required check; target services must require Project_ID and apply registry ACTIVE/current verification to every role. Both login routes can create/extend auth tabs before credential validation, and session rows are persisted before LOGIN audit, creating an uncertain session/audit outcome. Assignment-store exceptions become empty assignment lists (F15). Preserve hashed sessions, expiry/revocation, Google verification, trusted-admin policy and role ceilings; redesign the target login as read-only CENTRAL with journaled outcomes. No source/test changes or tests run.


## 53. Project and user lifecycle checkpoint

Section 57 confirms the positive project/user controls to preserve and the remaining target gap. Project creation has no idempotent provisioning sequence (F07); Project update/archive must coordinate CENTRAL and PROJECT stores through a journal; the Client selector must apply F29. User create/reset/delete use in-memory stage tracking and best-effort audit rather than a durable central journal (F06/F13). Preserve permission-before-read, project field allowlist, active-child archive blocker, audit-backed restore, exact delete confirmation and last-Administrator protection. No source/test changes or tests run.


## 54. Lifecycle and PMO service checkpoint

Section 58 documents the remaining database lifecycle and PMO service target gaps. Keep V8-only lifecycle, role-specific manifests, typed database contexts, and durable central journal. Preserve repair's backup/read-back/PARTIAL_UNKNOWN controls and digest UNKNOWN/no-blind-resend behavior. Project Controls save still reads before authorization (F19); digest reconciliation reads before Administrator authorization (F20); snapshot capture has replay but no durable journal; trigger worker uses synthetic identity; public presentation uses raw 32-hex token (F08). No new finding or source/test/live changes.


## 55. Gantt and portfolio path checkpoint

Section 59 confirms F28's exact lookup ordering and reinforces F03/F29. Preserve Gantt measurement/evidence/parent validation and permission-before-read on ordinary Gantt reads. Target quick update requires explicit Project_ID and registry gate before Task lookup; portfolio/project register must filter CENTRAL Projects before bounded local DB fan-out and report incomplete sources. No new finding or source/test/live change.


## 56. Test-contract checkpoint

Section 60 maps exact tests to remaining gaps. Gantt quick-update test does not prove F28 ordering or registry gate; Project Controls/snapshot/digest tests do not prove target multi-DB journaling/context/fan-out; presentation test still asserts legacy 32-hex token. One explicit drift: source schema and integrity verifier require V8 while api_dispatch_contract.test.js still asserts V7 and V7 UI text. Reconcile as stale test contract under MDB07; never use V7 as target. No tests run or source/test changes.


## 57. User administration and identity checkpoint

Section 61 rechecked User update/status, Role Access, Project references, Employee Directory, Team Workload and module reports. Preserve authorization-before-read, last-Administrator/self-deactivation safeguards, redaction, canonical assignments, closed module/export permissions and submitter scoping. F25 ensure-on-read, F26 Employee_Name fallback, F27 display-name deduplication and durable journal/typed context gaps remain. No new finding or source/test/live changes.


## 58. WBS-depth, readiness/session, authentication and restore-alias checkpoint

Read WP-MDB03 audit Section 62 and endpoint matrix Section 18. Preserve the WBS-depth endpoint as a fixed-depth compatibility no-op; it does not implement a configurable hierarchy. Readiness/session still use active-workbook context; assignment-store errors must not become empty assignments (F15). Login keeps password lockout, Google claim and hashed-session controls, but schema ensure-on-login and session-before-audit need CENTRAL provisioning and durable reconciliation. Import alias means full restore, not selective import; source and active-workbook destination remain distinct. Preserve restore preflight/backup/journal/read-back/DO NOT RETRY. No new finding; no source/test/live actions.


## 59. WBS and module mutation checkpoint

Section 63 documents positive authorization-before-lookup in WBS archive/delete, Progress Log delete/review, Weekly Report delete/void and Team Workload delete. Preserve hierarchy blockers, parent restoration order, immutable progress evidence, Draft-only hard delete, reasoned report voiding, workload ownership and uncertain-outcome rereads. F03 remains open for save handlers that read existing records before permission. Team Workload delete currently creates its operation ID after writes; durable central write-ahead journal/outbox is still required. No new finding or source/test/live actions.


## 60. Baseline and progress-control checkpoint

Section 64 confirms permission-before-read on baseline capture, weighted recalculation, childless Module progress and Gantt/WBS reads. Preserve snapshot/read-back, rollback, measurement/evidence, childless/orphan validation and shared progress/dependency projections. These still use active-workbook storage and need typed contexts plus durable journal/outbox. F28 remains the separate Gantt quick-update exception. No new finding or source/test/live actions.


## 61. Portfolio aggregation and digest checkpoint

Section 65 documents Executive Dashboard, Alert Thresholds, Schedule Risk and Cross-Module Work pre-filter shared-workbook reads; target central-first visibility and bounded verified DB fan-out. F26 Employee_Name fallback remains. Unified digest uses nested public APIs; target shared typed internal context. Preserve digest idempotency/UNKNOWN no-resend. Phase 10 read lock is tested for snapshot consistency and should only be changed with measured replacement evidence. No new finding or source/test/live actions.


## 62. Phase 10 and module-report checkpoint

Section 66 confirms permission-before-identity lookup and schema-aware compensation in Procurement/Financial CRUD, formula-preserving delete recovery, and closed view/export permission checks in module reports. Preserve these controls while moving to verified PROJECT storage and central audit/journal. Phase 10 lock is intentionally tested for consistent snapshots. No new finding or source/test/live actions.


## 63. Project lifecycle and portfolio checkpoint

Section 67 confirms Project create still writes Project → assignment → audit without idempotent DB provisioning (F07); Project update requires a CENTRAL/PROJECT journaled operation; archive preserves local child blockers and audit-backed restore status. Project Overview has positive permission-before-read; Project Register/Portfolio prefilter reads remain F03; selector gate remains F29. No new finding or source/test/live actions.


## 64. WBS save ordering checkpoint

Section 68 confirms F03 for Module, Activity and Task save handlers: existing-record lookup and ownership checks precede authorization. Require Project_ID/action/assignment/registry before local lookup. Preserve weight/reparent approvals, dependency and parent-chain validation, measurement rules and compensation. Leaf Activity progress is a positive auth-before-read path; add registry/context. No new finding or source/test/live actions.


## 65. Progress, workload and reference-read checkpoint

Section 69 confirms positive permission-before-read in Progress/Weekly Report, Project references and Employee Directory. Team Workload remains a pre-filter all-project read and Employee_Name fallback (F03/F26); Employee Directory display-name dedup remains F27. Preserve submitter scoping, Assigned_Project_ID ownership and source permissions; add typed PROJECT context and registry gate. No new finding or source/test/live actions.


## 66. Digest trigger checkpoint

Section 70 traces trigger status/configuration and scheduled worker. Preserve current-user inventory labeling, unknown-state semantics, replacement-before-cleanup, UID gate, stale-trigger no-op and ledger UNKNOWN/no-blind-resend. Target central per-project config, trusted worker descriptor and registry-verified bounded fan-out. No trigger/email action; no new finding or source/test/live changes.


## 67. Presentation, escalation, snapshot and controls checkpoint

Section 71 confirms public presentation remains 32-hex raw-token/active-workbook, scope-options can ensure a tab, escalation and snapshot services use nested public wrappers, and Project Controls save remains F19. Preserve sanitizer, scope, snapshot idempotency, escalation governance and controls validation; target typed contexts, hash-only publication index, no ensure-on-read and durable journal/outbox. No new finding or source/test/live actions.


## 68. Preliminary MDB03 exit-gate checkpoint

Section 72 records gates 1, 3, 4, 6, 7 and 8 as PASS; gates 2, 5 and 9 as PARTIAL; gate 10 as PENDING owner acceptance. Continue semantic endpoint closure and the Section 12.4 decision register. Do not start MDB04. Current findings 29 (4 Critical, 14 High, 11 Medium); tests run 0.


## 69. Audit baseline reconciliation

The initial source inventory and broad endpoint review listed in scope-audit Section 15 are now completed through Sections 16–71. The remaining exit work is recorded in Section 72; do not repeat the initial inventory as an open task. WP-MDB03 remains open.


## 70. 81-endpoint evidence locator

Scope-audit Section 73 provides a domain-grouped evidence locator for all 81 allowlisted API names and special routes. Use it as the evidence locator for completed source-level semantic review; Gate 2 is PASS, while F01–F29 remain open for downstream remediation.


## 71. Regression and open-item closure

Read scope-audit Section 74 for F01–F29 to test mapping. Gate 7 is PASS for documentation only; no tests were run. Gate 6 is PASS because known defects/special routes are explicitly listed. Gate 2 remains PARTIAL for semantic endpoint sign-off; Gates 5/9 PARTIAL and Gate 10 pending.


## 72. Technical decision register ready for owner review

Read scope-audit Section 75. DR-01–DR-07 are recommended technical defaults; DR-08 asks whether to preserve or revoke/reissue existing 32-hex public presentation links. Gate 2 is PASS for source-level semantic review; Gates 5 and 9 remain PARTIAL, Gate 10 awaits owner acceptance. No implementation/live approval.


## 73. Authoritative current handoff status

Scope-audit Section 76 supersedes earlier interim checkpoint statements: Gates 1,2,3,4,6,7,8,9 PASS; Gate 5 PARTIAL pending DR-01–DR-08 owner acceptance; Gate 10 PENDING explicit WP-MDB03 exit acceptance. Findings 29 (4 Critical, 14 High, 11 Medium); tests run 0. Do not begin MDB04.


## 74. Owner decisions accepted — 2026-12-25

User accepted DR-01–DR-07 and DR-08 Option A. Gate 5 is PASS; Gate 10 remains pending explicit WP-MDB03 exit acceptance. No implementation or live operation approval.


## 75. Post-acceptance gate reconciliation

All seven tracking documents were re-fetched after update and contain the owner acceptance record. Current authoritative disposition: Gates 1–9 PASS; Gate 10 PENDING explicit formal WP-MDB03 exit acceptance. Do not start MDB04 before Gate 10.


## 76. WP-MDB03 formally closed — 2026-12-25

The user explicitly accepted WP-MDB03 as complete and authorized closure. Scope-audit Section 79 is authoritative; Gates 1–10 PASS and WP-MDB03 is Closed / Accepted — Design Complete. Findings F01–F29 remain downstream remediation requirements. Tests run: 0; no source/test/live operations or runtime verification. WP-MDB04 remains not started.


## 77. Authoritative handoff — WP-MDB04 current state (2026-12-25)

### Current branch and package
- Repository: `vryburanfh-prog/PMS-VRY`
- Branch: `pms-multidb/project-isolated-databases`
- WP-MDB01: Closed / Accepted.
- WP-MDB02: Closed / Accepted.
- WP-MDB03: Closed / Accepted — Gates 1–10 PASS; DR-01–DR-07 and DR-08 Option A accepted.
- WP-MDB04: In Progress — Design Only.
- Modernization branch `pms-modernization/workspace-actions-and-compact-forms`: read-only reference only.

### Read these current WP-MDB04 artifacts first
1. `DOCUMENTATION/WP-MDB04_SCOPE_AND_EXIT_AUDIT.md`
2. `DOCUMENTATION/WP-MDB04_PROVISIONING_STATE_MACHINE.md`
3. `DOCUMENTATION/WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`
4. `DOCUMENTATION/WP-MDB04_FAILURE_RECOVERY_AND_TEST_MATRIX.md`
5. `DOCUMENTATION/WP-MDB04_DECISION_AND_RISK_REGISTER.md`
6. Accepted predecessor: `DOCUMENTATION/WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md` Sections 17–20.
7. Accepted access-layer predecessor: `DOCUMENTATION/WP-MDB03_SCOPE_AND_EXIT_AUDIT.md` Sections 75–79 and DR acceptance/closure record.

### Design baseline
- One persistent CENTRAL control-plane workbook; one new PROJECT workbook per newly saved project.
- Save Project never creates a new central workbook or copies full V8.
- V8 source: 30 tabs / 469 ordered headers.
- CENTRAL target: 16 tabs / 236 headers.
- PROJECT target: 22 tabs / 386 headers; all 22 required for new project initialization.
- New project receives one Project_Database_Metadata row; Project_Event_Outbox and business tabs start header-only.
- Request_Key + canonical payload fingerprint + server Operation_ID; duplicate same payload returns same operation; changed payload rejects.
- Trusted folder config: `PMS_PROJECT_DATABASE_FOLDER_ID` and folder config version; central ID remains `PMS_CENTRAL_SPREADSHEET_ID`.
- Drive create uncertainty becomes UNKNOWN; reconcile by exact operation marker; no blind retry or automatic deletion.
- Effective ACTIVE requires exact manifest, local metadata, access, registry and terminal journal read-back.
- Existing project metadata edit never provisions/rebinds a workbook.

### Next actions
1. Cross-review the frozen CENTRAL/PROJECT manifest order and hashes (CENTRAL `3563d8778e309495439cb1a9a3b8e6657b7e036270708623a6ab83dc1a10c6d8`; PROJECT `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6`) and the documented key/reference rules.
2. Validate the final registry/journal activation ordering against MDB03 typed lifecycle descriptors.
3. Review Drive folder ownership/ACL verification assumptions and identify which are only provable in MDB08 runtime rehearsal.
4. Complete initializer/verifier review, failure-injection coverage and package exit audit.
5. Present the complete MDB04 design for explicit owner acceptance.

### Hard boundaries
No source or test changes/execution in MDB04. No live spreadsheet or Drive creation, no permission/Script Property/trigger/email changes, no backup/restore/repair/Start Fresh, no migration, no deployment, merge, cutover or production operation. Zero-cost only. Do not start MDB05/MDB06/MDB07 merely because MDB04 design work is underway.



## 78. WP-MDB04 cross-review checkpoint — 2026-12-25

Current verified work branch HEAD before this checkpoint: `ecf8b9986b8077a1a5b229640a0a48befd431289`; all subsequent documentation commits remain on the same isolated branch.

The design cross-review verified:
- CENTRAL source subset 12 tabs / 146 headers plus PROJECT source subset 20 tabs / 349 headers reconcile to V8's 30 unique tabs / 469 headers after subtracting the two intentionally shared role-scoped structures: Escalations (12) and PMO_Snapshots (14).
- Source primary-key definitions align with the role manifests. New central/project infrastructure keys are explicitly specified. Project-local references remain within the metadata-bound Project_ID/workbook.
- Accepted MDB03 DR-01–DR-07 controls are preserved in the MDB04 activation design: trusted central configuration, factory-authentic contexts, fresh registry/verification/journal reads, short ScriptLock reservation, and no automatic Drive sharing through assignments.
- Corrected the initializer/journal ordering: metadata is written/flushed/read back and journaled as PROJECT_METADATA_WRITTEN before PROJECT_MANIFEST_INITIALIZED confirms the full 22-tab/header/metadata read-back.

Updated design artifacts: WP-MDB04 scope audit, state machine, role manifest/initializer spec, failure/recovery matrix and decision/risk register. This is documentation-only.

**Continue next:** complete the detailed read-only verifier and initializer contract review, confirm every failure-injection point maps to a journal step and recovery disposition, and finish the Drive ACL/effective-identity evidence boundary. Then prepare the WP-MDB04 exit audit and present the complete design for explicit owner acceptance.

Hard boundaries remain unchanged: no source/test edits or test execution in MDB04; no live spreadsheet/Drive/permission/Script Property/trigger/email changes; no migration, repair, backup/restore, Start Fresh, merge, deployment, cutover or production use. MDB05–MDB08 and PG-01 remain gated/not started.



## 79. MDB04 initializer/verifier and failure-injection checkpoint — 2026-12-25

Added to the isolated branch:
- A sequence diagram and central/project record write-order map.
- A strict new-workbook precondition and deterministic initializer contract.
- An independent read-only verifier covering exact 22-tab order/headers, frozen headers, metadata row identity/cardinality, empty business/outbox data, forbidden central-only structures, manifest hash and central journal/registry evidence.
- A 17-step failure-injection coverage map, including uncertain Drive creation, partial tab/header writes, metadata uncertainty, verifier failures and activation/journal uncertainty.

The corrected journal order is: metadata row flush/read-back → PROJECT_METADATA_WRITTEN → complete 22-tab/header/metadata read-back → PROJECT_MANIFEST_INITIALIZED.

Continue with a final consistency review across the five MDB04 artifacts, particularly whether every failure state and journal event has a matching recovery action and whether the verifier claims only evidence Apps Script/Drive can actually establish. Actual effective identity, owner, folder inheritance and custodian ACL behavior remain Not Tested until MDB08. WP-MDB04 is still Design Only and awaits explicit owner acceptance.


## 80. Browser-disconnect recovery design checkpoint — 2026-12-25

Closed the design gap between the MDB02 Save Project UX and MDB04 idempotency/recovery: Project Register reload/refresh must perform a read-only CENTRAL status lookup from registry + journal, including partial reservations where the registry is absent/uncertain. It must show the authorized creator the derived state and last completed step without opening PROJECT or exposing Spreadsheet_ID/Drive markers. Polling never creates/retries; retries use the original Request_Key/fingerprint/Operation_ID. The future MDB07 regression cases are in the failure/recovery matrix.

Next: final consistency review of the five MDB04 artifacts and exit-gate evidence. No implementation, tests, live Sheets/Drive operations, migration, merge, deployment or cutover.

## 81. API and initial-data contract checkpoint — 2026-12-25

The existing public Project Register APIs are mapped: `apiCreateProject(payload)` for Save Project, `apiGetProjectRegisterData(filters)` for CENTRAL-only derived provisioning status after reload, and `apiUpdateProject(...)` for metadata-only edits. No new public API is required; the current create implementation is not yet the provisioning orchestrator.

The initial PROJECT data policy is reconciled: no required seed/reference row is evidenced by the current source/ownership review. Create one Project_Database_Metadata row; keep business tabs and Project_Event_Outbox header-only. Any future evidence of a required seed must be raised before implementation and contract-versioned.

MDB04-01 through MDB04-09 are now Pass at design/specification level. MDB04-10 still requires explicit owner acceptance. Runtime identity/ACL remains Not Tested.



## 82. Project Register read-model qualification — 2026-12-25

`apiGetProjectRegisterData(filters)` is CENTRAL-first and mixed only for ACTIVE projects: it first authenticates/filters CENTRAL Projects and reads registry/journal status; it may then resolve a currently verified ACTIVE PROJECT database for the existing WBS progress projection after the MDB03 permission gate. PENDING/FAILED/UNKNOWN/partial operations are status-only from CENTRAL and must not open their PROJECT workbook. No active-workbook fallback or caller-supplied Spreadsheet_ID.

## 83. Partial-reservation status visibility — 2026-12-25

The Project Register read model must include a separate actor-scoped pending-operation collection from CENTRAL. It must surface a journaled operation to its creator even if Projects, creator assignment or registry reservation is incomplete. The status-only path never opens the non-active PROJECT workbook and does not expose Spreadsheet_ID/Drive markers. Normal project visibility rules continue for other users.


## 84. WP-MDB04 exit audit prepared — 2026-12-25

Formal exit audit: `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md`. MDB04-01 through MDB04-09 pass at design/specification level. MDB04-10 awaits explicit owner acceptance. The package remains In Progress — Design Only until accepted. No source/test implementation, tests, live Sheets/Drive operations, migration, merge, deployment or cutover are authorized. Next permitted action: owner review and explicit decision on the exit audit.


## 85. WP-MDB04 closure and next permitted step — 2026-12-25

WP-MDB04 is **Closed / Accepted — Design Complete** by explicit owner decision. See `DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md` and `DOCUMENTATION/WP-MDB04_SCOPE_AND_EXIT_AUDIT.md`. This is design acceptance only; no implementation, test execution, live Sheets/Drive operations, migration, merge, deployment, cutover or production use is authorized.

The next permitted package is WP-MDB05 — Existing Data Migration Design (design-only). WP-MDB05 remains Not Started until opened. It may define per-table mapping, identity/reference preservation, control totals, reconciliation, rollback and rehearsal plan. No data movement, source-row modification, test-copy migration or production migration without separate explicit authorization.


## 9. WP-MDB05 session handoff — 2026-12-25

MDB05 has opened in design-only mode. Current design artifacts:
1. DOCUMENTATION/WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
2. DOCUMENTATION/WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
3. DOCUMENTATION/WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
4. DOCUMENTATION/WP-MDB05_DECISION_AND_RISK_REGISTER.md
5. DOCUMENTATION/WP-MDB05_SCOPE_AND_EXIT_AUDIT.md

At session start, the active branch compared identical to prior HEAD 623c7f5e5b426b9811fe68c43b2b7260ccb7f977. MDB05 documentation was added on this branch only. Verify current HEAD before the next session.

**Next:** read the five MDB05 artifacts, accepted MDB02 allocation/ADR, MDB01 ownership and reference matrices, and MDB04 role manifest. Perform cross-artifact consistency review; record all remaining row-level evidence dependencies. Prepare exit audit only when design deliverables are complete. No live source profiling or migration execution is authorized by this handoff.

**Not performed:** live data inspection, source backup verification, test-copy movement, tests, Apps Script/Drive/Sheets runtime, permissions, browser acceptance, production migration, cutover, merge or deployment.


## 10. Superseding authoritative status — 2026-12-25

This section supersedes older historical handoff entries that still show MDB04 as In Progress or MDB05 as Not Started. WP-MDB04 is Closed / Accepted — Design Complete by explicit owner acceptance on 2026-12-25. WP-MDB05 is the current package and is In Progress — Design Only. The latest continuation instructions are in MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md. Historical entries are retained for audit chronology and must not be treated as current status.

MDB05 design artifacts: SOURCE_TO_TARGET_MIGRATION_MATRIX; IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION; RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN; DECISION_AND_RISK_REGISTER; and SCOPE_AND_EXIT_AUDIT. No source data was inspected or moved. Actual row-level evidence and backup verification remain Not Tested. No tests, live Sheets/Drive operations, migration rehearsal, production migration, merge, deployment, cutover or source retirement are authorized.


## 11. MDB05 static workbook evidence addendum — 2026-12-25

The uploaded Library workbook CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx was found and inspected offline; no re-upload was needed. It is a static Excel sample, not a live Sheets read and not yet confirmed as the authoritative migration source. It contains 32 tabs (30 application / 469 headers plus two workbook-only tabs), 572 application data rows, three Projects rows, six Roles rows and zero Import_Export_History rows.

Two migration blockers were identified in this sample: two duplicate Audit_ID groups (one conflicting) and 14 Progress_Updates.Activity_ID references to Tasks belonging to another Project_ID; two more progress rows have blank Activity_ID. These are documented in the MDB05 matrix, identity preservation document, risk register and scope audit. No rows were changed, deleted, repaired or moved. Confirm sample freshness before using counts as migration control totals. No live source operation or migration rehearsal was performed.


## 12. MDB05 field-level mapping checkpoint — 2026-12-25

Two additional design artifacts were added:
- DOCUMENTATION/WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
- DOCUMENTATION/WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md

The six-artifact MDB05 set now covers every V8 source table and role selector, exact source PKs, field-preservation rules, extended/new target fields, static sample counts, exact exception locators, and future reconciliation/recovery. Corrected sample findings: both Audit_ID duplicate groups differ at stored-value level; fourteen Approved progress logs point across projects and mismatch WBS parents; one blank Task key is valid Activity-only history while one is invalid Module-only history; one Approval_ID is a native date; three published decks contain legacy 32-hex tokens (not reproduced). Keep all rows and tokens protected. No data has been changed or moved. Mapping remains Partial pending explicit exception disposition and source snapshot confirmation.


## 13. Accepted predecessor cross-review — 2026-12-25

The current session cross-reviewed MDB05 field mapping against the accepted MDB01 ownership/reference matrix, MDB02 table allocation and ADR Sections 18–20, and MDB04 role manifest/initializer specification. One ambiguous MDB01 statement about the workbook-only Roles tab was corrected: the Phase 12 resolver maps logical 'roles' to Role_Permissions, not the legacy Roles worksheet. This supports the accepted exclusion of the legacy Roles tab. MDB02 ADR/allocation matrix and MDB04 manifest/exit-audit status headers were also reconciled with their already-recorded owner acceptance; no decision was reopened.

Next work remains MDB05 design-only: finish field-level exception dispositions and verify reconciliation/control-total equations against the mapping spec. Keep the current sample-only limitations explicit. No source/test changes, tests, live Sheets/Drive operations, data movement, rehearsal, merge, deployment or cutover are authorized.


## 14. MDB05 exception disposition and reconciliation checkpoint — 2026-12-25

The static sample ledger now recommends conservative handling if the workbook is confirmed authoritative: source-retain/quarantine duplicate Audit_ID rows, fourteen Approved cross-project progress logs, the invalid Module-only rejected log and the date-typed Approval_ID; migrate the valid Activity-only rejected log unchanged; migrate Weekly_Reports unchanged; migrate legacy presentations only after trusted token/deck verification and hash-only central index creation. These are recommendations, not approvals or execution.

The reconciliation design now requires a stable migration-only Source_Row_Identity for every row, mutually exclusive/exhaustive dispositions, and multiplicity-aware comparison for duplicate-key source rows. Do not rely on key-set equality alone. Continue with cross-artifact reconciliation and exit-criteria assessment. No tests, source edits, live operations or data movement.


## 15. MDB05 PMO scope and JSON profile — 2026-12-25

The PMO_Snapshots selector is now grounded in the accepted MDB01 scope field: Project_ID=PORTFOLIO goes to CENTRAL; a canonical real Project_ID goes to its PROJECT DB; blank/unknown/conflicting values are quarantined. The sample has zero snapshot rows, so no empirical partition test is possible.

Sample JSON syntax checks passed for all populated Client_Presentations Selected_WBS_JSON / Deck_JSON values and all populated Audit_Logs Previous_Value / Updated_Value values. Both Project_Baselines Snapshot_JSON cells are blank. This is syntax-only evidence; no semantic transformation fixtures or live behavior were tested. Data validation: three rules across Projects and Schedule_Dependencies. Continue the remaining exception dispositions and mapping/exit review; no source/test/live operations.


## 16. MDB05 existing-project bootstrap sequence — 2026-12-25

A bounded migration bootstrap sequence was added to the reconciliation plan. It explicitly preserves the existing central Projects row and Project_ID, reserves Project_Database_ID/Operation_ID centrally, creates one project workbook under the accepted MDB04 role initializer/verifier, binds one metadata row, migrates/reconciles project records and only then considers activation. It must not use ordinary Save Project in a way that creates a new Project_ID, Projects row or creator assignment. This is design-only; no file creation or data movement occurred.


## 17. MDB05 progress import-preflight finding — 2026-12-25

The source review distinguishes normal save from restore/import preflight. apiSaveProgressLogLocked_ checks same-project Task ownership and exact Task → Activity → Module scope. The inspected restore/import preflight progress block resolves Task/Activity IDs for measurement checks but does not visibly enforce the Progress_Updates row's Project_ID and WBS parent chain for legacy rows. The fourteen Approved sample exceptions must therefore be detected by a migration-specific validator. Do not rely on the existing preflight as sufficient. This is static source evidence only; no tests/source edits were made.


## 18. MDB05 CENTRAL progress projection source analysis — 2026-12-25

The source-backed progress projection contract is now documented in WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md Section 10. It uses the read-only projection functions in Database.gs / ProgressMeasurement.gs and preserves current method/weight behavior, validated same-project parent chains, childless Activity/Module progress, Task measurement, two-decimal precision and degraded/unavailable states. Do not invoke the persisted recalculateProjectProgressEngine_ during migration; it writes roll-up values back into the source project workbook.

Remaining projection items: prove read-only projection parity with deterministic fixtures in a separately authorized MDB08 rehearsal; bind source database/as-of/watermark and completeness/calculation version in CENTRAL; settle Project_Health metadata preservation for existing projects without deriving it from progress. MDB05 remains design-only. No source changes, tests, live Sheets/Drive operations or data movement.


## 19. MDB05 Project_Health mapping resolved — 2026-12-25

Project_Health is a separately stored project metadata field, not an output of the WBS progress projection. The source update API accepts it and portfolio views read/filter it. MDB05 now preserves existing Project_Health values exactly, including blank/null distinction, and does not derive or normalize them from progress. MDB04's blank initial state for new projects remains unchanged. This is documented in field mapping Section 10 and the decision/risk register. No source/data change.


## 20. MDB05 Project_Health contract conflict — 2026-12-25

Important correction: the prior handoff statement that Project_Health was to be preserved as ordinary target metadata is superseded. Accepted MDB02 ADR Section 19.11 says target Project_Health is a derived read-model from the owning PROJECT database. Current V8 only stores/updates/filters the value; no derivation function was found. Keep legacy value only in verified source-retention evidence and do not publish it as verified target health. MDB05-O10 is open until the health derivation/source contract is evidenced and approved. Do not reopen MDB02; record the conflict and request the narrow decision at the appropriate design gate.


## 21. MDB05 summary completeness enum alignment — 2026-12-25

The central summary completeness contract is aligned to MDB02 ADR Section 19.11: CURRENT, STALE, PARTIAL, UNAVAILABLE and INCOMPATIBLE_SCHEMA. Do not substitute source Progress_Data_Quality values or invent a COMPLETE/DEGRADED enum in Summary_Completeness_Status. Use an explicitly versioned mapping rule. Project_Health remains open under MDB05-O10 because accepted target architecture requires a derived read-model while V8 has no located derivation function.


## 22. MDB05 final cross-artifact correction — summary enum and health contract

Use exact MDB02 Summary_Completeness_Status values: CURRENT, STALE, PARTIAL, UNAVAILABLE, INCOMPATIBLE_SCHEMA. Progress_Data_Quality is separate. The old recommendation to migrate Project_Health as ordinary metadata is superseded: MDB02 requires derived target health, but V8 has no located derivation function. MDB05-O10 remains a blocker; preserve legacy health only in source-retention evidence and do not publish it as a verified target value.


## 23. MDB05 owner decision and target contract supersession — 2026-12-25

Read these new controlling documents first:
- `DOCUMENTATION/WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md`
- `DOCUMENTATION/WP-MDB05_CLIENT_PRESENTATION_RETIREMENT_CHANGE.md`
- `DOCUMENTATION/WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md`

Current direction: Version12.23.2026.xlsx is owner-confirmed as the downloaded sample/reference, not yet proven as exact live execution snapshot. Duplicate Audit_ID and cross-project progress exceptions are owner-attributed to manual delete/edit activity; do not assign backend defects or change backend source on that basis. Preserve affected records unchanged and independently confirm exact execution snapshot before migration. Approval_ID date anomaly receives a deterministic target replacement APR-#### after full snapshot scan; APR-0001 is only a candidate.

Client Presentation is fully removed from the future active application/target architecture. Retire both presentation tables, APIs/routes/UI/public page, permission module and feature-only config/test dependencies in the later source implementation package. Keep the Client role and its PPCS read-only access. Three legacy decks stay in restricted source retention only; no token hash/publication index.

New active target contracts: V9 29/456, CENTRAL V2 15/222, PROJECT V2 21/373; exact hashes in the owner decision/retirement docs. These V2 contracts supersede only Client Presentation portions of accepted V1 manifests.

PPC_HEALTH_V1 is an owner-authorized proposal, not approved implementation policy. Obtain owner approval of dimensions, 5%/10% defaults, baseline precedence and data completeness/freshness rules before code. Source freeze + verified backup/retention was selected as future snapshot approach, but live operations require separate written execution authorization. No code/tests/live operations/data movement/merge/deployment/cutover were done. MDB05 remains In Progress — Design Only.


## 24. Verified MDB05 design-only checkpoint — 2026-12-25

**Verified branch HEAD:** `9869aea488d2635ec394ff3abe6311aeb0b5fe45`.

Before continuing, read the current status, roadmap, this handoff, continuation prompt, WP-MDB05 scope, owner decision record, Client Presentation retirement change, Project Health Derivation Standard, field mapping, static sample ledger, risk register and reconciliation plan.

The V1 presentation design is superseded by V9/CENTRAL V2/PROJECT V2. Do not restore Client_Presentations, Client_Presentation_Publications, Client_Presentation_Export, public deck route/API/UI or Gemini deck generation. Keep Client role/PPCS read-only permissions. Three legacy deck rows remain restricted source-only retained; no hash index.

The owner explanation for duplicate audit keys and fourteen cross-project approved progress references is recorded as manual delete/edit activity, not independently verified and not treated as a backend defect. Do not fix backend or rewrite these rows based on sample. Preserve unchanged; enforce target integrity at migration.

Approval_ID uses a deterministic target replacement APR-#### after full snapshot next-unused-key scan; APR-0001 is only sample candidate. The owner selected controlled write freeze + verified native backup/export, but execution requires separate written authorization.

PPC_HEALTH_V1 is proposed and owner review remains required for 5%/10% thresholds, dimension/applicability and baseline/freshness gates. No source/test changes, tests, live operations, freeze, backup, data movement, rehearsal, merge, deployment or cutover.


## 25. Final verified MDB05 checkpoint — 2026-12-25

**Verified HEAD:** `33e204ffeefc771e9e13ba3f46c9a977c98189e2` on `pms-multidb/project-isolated-databases`. Compare from `8f95f5cf7b54eb9ed70e4ae3d611760da5201b6b`: 77 commits ahead / 0 behind; 18 changed files, all within DOCUMENTATION/. No non-documentation files changed.

The final review added explicit data-coverage limits for PPC_HEALTH_V1 (baseline snapshots, quality inspection evidence, resource availability, and PV/EV/AC limitations), kept historical Audit_Logs presentation actions for audit lineage, and reconciled the Approval_ID replacement-key rule in the field mapping, migration matrix, sample ledger and identity rules.

This checkpoint is documentation-only. No source/test/manifest code, tests, live Sheets/Drive operations, write freeze, backup, data movement, migration rehearsal, merge, deployment or cutover occurred. WP-MDB05 remains In Progress — Design Only; package exit audit not started.

## 26. Owner-approved PPC_HEALTH_V1 policy — 2026-12-25

The owner approved PPC_HEALTH_V1 as the starting PMO Project_Health policy, including the 5%/10% schedule-slippage and cost-overrun default bands. This supersedes earlier handoff sections stating that the health thresholds or policy parameters remain pending. Read `WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md` Section 12 for the binding policy.

Implementation rules to carry forward: five documented dimensions; worst-dimension severity (RED/hard stop → Critical; else AMBER → At Risk; On Track only when every mandatory/applicable dimension is current GREEN); stricter formally approved project/contract tolerances override the PMO defaults; use an approved, internally consistent baseline; require same verified project source and summary watermark/as-of basis; missing/stale/inconsistent mandatory evidence must fail closed. Do not infer quality inspection, resource capacity or EVM inputs that the schema does not provide.

MDB05-O10 is closed at design/owner-policy level. MDB05 itself remains In Progress — Design Only and still needs its evidence-based exit audit. No source implementation, tests, live read/freeze/backup, migration or deployment was authorized by this policy decision.

## 27. MDB05 formal design exit-gate audit — 2026-12-25

Current verified design baseline: `cd576c9ee49bd3ef7c6ccd1a6b1a80f17a94abfe`; audit file: `DOCUMENTATION/WP-MDB05_EXIT_GATE_AUDIT.md`.

**Decision: BLOCKED pending owner acceptance of the complete MDB05 design package.** The design criteria (all-table dispositions, complete mapping, multiplicity-aware reconciliation, ID/reference/history rules, V2 bootstrap, retry/UNKNOWN behavior, rollback boundaries and rehearsal assertions) are documented and audited as design-complete. PPC_HEALTH_V1 and Client Presentation retirement/V9-V2 supersession are incorporated.

Do not confuse design acceptance with execution authorization. No exact live snapshot, freeze, retention backup, migration, target write, test or rehearsal has been executed. Keep source rows unchanged; preserve duplicates and cross-project records; quarantine target-invalid rows at execution; keep Client Presentation source-only retained; use the full-snapshot APR-#### scan when separately authorized.

Next: obtain explicit owner acceptance of the entire MDB05 migration design. After closure, proceed to MDB06 Portfolio Aggregation & Security Design under the roadmap. Keep all work on the multi-database branch, zero-cost, with no source implementation or live operations unless separately authorized.

## 28. WP-MDB05 accepted; WP-MDB06 current work — 2026-12-25

**WP-MDB05:** Closed / Accepted — Design Complete following the owner's explicit whole-package acceptance in this conversation on 2026-12-25. The formal accepted exit audit is `DOCUMENTATION/WP-MDB05_EXIT_GATE_AUDIT.md`. Its closure does not authorize migration execution or any live operation.

**Current WP-MDB06:** In Progress — Design Only on `pms-multidb/project-isolated-databases`. Read first:
- `WP-MDB06_SCOPE_AND_EXIT_AUDIT.md`
- `WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md`
- `WP-MDB06_DECISION_AND_RISK_REGISTER.md`
- accepted MDB02 ADR Sections 19.11–19.14;
- MDB03 endpoint/storage/authorization matrix and access-layer audit;
- MDB04 role manifest/initializer/verifier contract;
- MDB05 V9/V2 and PPC_HEALTH_V1 approved design.

Initial evidence confirms that current portfolio APIs use one active workbook, so they are not evidence of an implemented multi-DB aggregator. The target must authorize the visible project set centrally before opening PROJECT DBs, independently enforce each source module permission, verify every registry binding, preserve same-project references, and label partial/stale/unavailable sources. Do not merge Team_Workload people by Employee_Name; global Employee_ID uniqueness is still unproven. Digest/snapshot composition should reuse an already-authorized request context rather than re-enter public APIs and repeat full reads.

Keep the scope to current-report parity, existing data and security/failure behavior. No new KPI or module. Exact fan-out caps/cache TTL/performance thresholds remain unmeasured. No tests, runtime, live Sheets/Drive, performance or quota measurements, source changes, snapshots, emails, merge, deployment or cutover occurred.


## 29. WP-MDB06 continuation — UI and authorization contract reconciled — 2026-12-25

Current package: **WP-MDB06 Portfolio Aggregation & Security Design — In Progress / Design Only**.

Completed in this checkpoint:
1. Verified the branch was unchanged from the previous recorded MDB06 HEAD before starting this work.
2. Re-read MDB06 scope, matrix, decision/risk register, development status and accepted MDB03 endpoint authorization contract.
3. Inspected current branch `SOURCE_CODE/index.html` and mapped direct UI consumers for the portfolio/reporting/snapshot/digest APIs. Exact calls and target rules are in matrix Section 12.
4. Added MDB06 decisions D13–D17 and risks R06-13–R06-17 for browser-supplied Project_ID, role/module gates, summary freshness and mixed report composition.
5. Clarified MDB03 historical V1 schema counts are superseded by accepted MDB05 V9/V2 contracts.

Binding controls:
- CENTRAL derives project visibility and permissions before any PROJECT database is opened.
- Project_ID from the browser is only a requested scope. It cannot select a database or prove authorization.
- All roles, including Administrator, pass current registry verification and successful provisioning journal checks.
- Page, module and action permissions remain independent; no new role grants.
- PORTFOLIO snapshots/escalations/digest configuration remain central; project records remain local according to the accepted record-scope contracts.
- Summary freshness is provenance/watermark-bound; no invented age threshold, TTL, or fan-out cap.
- Employee_ID uniqueness remains unproven; never merge by Employee_Name.

Next bounded tasks:
1. Reconcile nested internal API/service call graphs and scheduled digest job descriptors.
2. Finalize same-request read snapshot/watermark and partial-result response envelope.
3. Complete regression cases and trace every case to the relevant API/source boundary.
4. Keep numeric fan-out/performance limits unassigned until a separately authorized non-production measurement.
5. Update all MDB06 records and prepare exit audit only after every criterion is evidenced; obtain explicit owner acceptance.

No source/test/schema/workflow edits, tests, live Sheets/Drive reads, runtime/browser checks, triggers, email, snapshot capture, performance measurements, merge, deployment, migration or cutover occurred.


## 30. WP-MDB06 nested call-graph checkpoint — 2026-12-25

Additional static source review confirmed:
- Digest builder re-enters Executive Dashboard, Alerts and Schedule Risk public APIs.
- Snapshot current-metric calculation re-enters Executive Dashboard, Alerts, Schedule Risk and Escalations; Escalations itself re-enters Alerts and Schedule Risk.
- Snapshot history GET therefore computes live metrics; capture computes metrics and then reloads through the public getter.
- Dispatch ledger GET can mutate aged PENDING rows to UNKNOWN.
- Scheduled digest uses single-project Script Properties and an Administrator-shaped synthetic audit context.
- Digest rendering can show zero for unavailable/null values.

Findings F06-07–F06-11 and target controls are in MDB06 matrix Section 13 and decision/risk register Section 10. Total finding count: 11 open / 0 closed.

Next: define the unified internal service graph and response envelope; make GET/read strictly side-effect free; use a server-created scheduled-job descriptor and central configuration; preserve null/coverage; finish regression mapping. No implementation, tests or live operations.


## 31. WP-MDB06 unified service/response contract checkpoint — 2026-12-25

Completed the logical target contract in matrix Section 14 and decisions D18–D24:
- One authenticated, centrally authorized immutable request context per public report request.
- Central authorization and authorized-project derivation before registry resolution/open.
- One verified project read snapshot per request; internal digest/snapshot/escalation services reuse it rather than re-enter public APIs.
- Existing Project_Event_Outbox/Event_Sequence and registry/manifest provenance anchor the source watermark; no new persisted watermark field or arbitrary age threshold.
- Stable API envelope for scope, coverage, source results, existing completeness status, as-of, calculation version and bounded warnings; endpoint-specific data properties remain for UI compatibility.
- No unauthorized projects in coverage; authorized failed sources remain visible. Null/unavailable never collapses to zero.
- GET/read operations are side-effect free; snapshot capture, digest dispatch, ledger reconciliation and schedule mutation are separate authorized operations.
- Scheduled digest uses central PMO_Digest_Configurations and a server-created service principal, not synthetic Administrator identity.
- No new tables, columns, modules, KPIs or completeness enums.

Important limitation: Google Sheets offers no multi-workbook read transaction. One read context and before/after watermark checks improve consistency but do not create atomic snapshot isolation.

Next: map every regression case to API/service boundary and expected no-open/read count; finish full nested/background call graph; confirm deterministic watermark encoding; Employee_ID proof; MDB08-only performance measurement. No implementation, tests or live operations.


## 32. WP-MDB06 regression traceability checkpoint — 2026-12-25

Added regression specification MDB06-T01–T28 in matrix Section 15. The cases explicitly assert no unauthorized registry/file lookup/open, no open on invalid binding, independent module permissions, same-project composite IDs, one project/table read per request, stable/changed watermark behavior, coverage denominator and no-silent-omission, null versus zero, no false averages, no lazy schema creation, strictly read-only ledger GET, explicit reconciliation, snapshot idempotency, digest UNKNOWN/no-blind-resend, scheduled principal, no secret/file-ID leakage, Employee_ID identity gate and separately authorized fan-out measurement.

Existing test reuse is mapped: snapshot scope/idempotency, digest ledger/integrity, schedule schema and workload server validation. New multi-database context/aggregation tests are required. None were run.

Additional findings F06-12 and F06-13: snapshot history GET may create/migrate its tab/header through a helper; Escalation GET holds a WBS mutation lock. Target reads must not mutate schema or hold mutation locks across fan-out. Finding count: 13 open / 0 closed.


## 33. WP-MDB06 deterministic watermark checkpoint — 2026-12-25

Defined the transient `OUTBOX_WM_V1` representation in matrix Section 16 / decision D25. It combines the verified local metadata identity and manifest with a canonical digest of the complete ordered immutable Project_Event_Outbox mutation envelope. Delivery-only fields are excluded; Mutation_Status is included. Read A before source extraction and B after; CURRENT requires A=B, unchanged registry/manifest, valid records and no unresolved PREPARED/UNKNOWN/RECONCILIATION_REQUIRED events.

The full outbox scan is the correctness baseline; cost remains unmeasured. No hash-chain, cache/checkpoint, schema field, TTL or shortcut selected. MDB07 must define/pin canonicalization and event-hash test vectors. MDB08 may measure full-scan cost in an authorized non-production copy. The watermark cannot detect out-of-band business-row edits or guarantee multi-workbook atomicity.


## 34. WP-MDB06 evidence-gate checkpoint — 2026-12-25

Employee_ID global uniqueness remains NOT PROVEN/BLOCKED. No complete live multi-database audit was authorized or performed; no portfolio person-level utilization may merge by Employee_Name or be labelled complete.

The MDB02 Project_Event_Outbox contract includes Event_Hash and canonicalized immutable event content but does not specify exact Event_Hash algorithm/canonical byte serialization. OUTBOX_WM_V1 uses SHA-256 for its outer token and includes the stored Event_Hash; MDB07 must freeze writer/reader Event_Hash semantics and test vectors before claiming content verification. No schema change is needed for this design checkpoint.


## 35. WP-MDB06 UI RPC gateway checkpoint — 2026-12-25

Confirmed the full dashboard RPC route in index.html/Security.gs: PMS_SERVER_RUN Proxy → apiDispatch → closed PMS_API_ALLOWLIST_, with explicit login/logout exceptions and authentication wrappers. Static count: 77 API method identifiers + 3 string-dispatched login/logout methods = 80 distinct UI RPC names. All are accepted by the allowlist or explicit exceptions. The direct report UI consumers match the MDB06 endpoint/source matrix.

D26: preserve one closed RPC gateway; MDB07 binds each method to a server-defined request schema/typed operation descriptor and server-created scope/context. Client args can narrow only; no client-selected Spreadsheet_ID, project binding, principal, module allowlist or scope expansion. Gateway auth is not a substitute for endpoint authorization or registry/manifest/lifecycle checks.


## 36. WP-MDB06 scheduled-job and side-effect lifecycle checkpoint — 2026-12-25

Static review completed the current scheduled digest and side-effect call graph. Read matrix Section 18 and decision/risk register Section 16.

- Schedule status is a read; schedule save is a privileged multi-step trigger/config/audit mutation and can partially complete.
- The scheduled worker is not a browser RPC request. It validates trigger identity, reads legacy Script Properties, builds the digest and dispatches through the email ledger. Current synthetic Administrator-shaped audit context must be replaced by a distinct server-created scheduled principal and CENTRAL configuration.
- Snapshot history GET recomputes nested metrics and can initialize/migrate schema; capture is a separate idempotent write with audit/compensation.
- Escalation GET holds a mutation lock and recursively calls alert/schedule public APIs; upsert is an explicit multi-row mutation.
- Dispatch-ledger GET changes stale PENDING to UNKNOWN; reconciliation can commit before audit failure.
- T29 specifies schedule partial-completion and trigger-inventory cases. F06-14 is open. Total 14 open / 0 closed.

Next: cross-check response DTO/status semantics and exact CENTRAL scheduled configuration contract against MDB02/MDB03/MDB05; reconcile all findings and T01–T29 across matrix, scope, status and risk register; then run the formal internal consistency audit. Do not begin MDB07 or tests. Keep all live operations and runtime activity outside MDB06.


## 37. WP-MDB06 internal consistency audit — 2026-12-25

Read `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md` and matrix Sections 3–18. Cross-package consistency against MDB02–MDB05 is complete. T29 was corrected to the accepted single bounded global scheduler/CENTRAL configuration model; per-project triggers are explicitly prohibited. MDB06 acceptance: metric/source mapping, auth-before-open, coverage and regression specification pass at design level; numeric fan-out profile is partial/deferred to separately authorized MDB08; owner acceptance pending. Employee_ID uniqueness is NOT PROVEN/BLOCKED; Event_Hash canonicalization remains MDB07 prerequisite. F06-01–F06-14 remain 14 open / 0 closed. Decision: HOLD pending owner acceptance. No implementation, tests or live operations.

## 38. WP-MDB06 owner acceptance and closure — 2026-12-26


**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.

Next package: MDB07 remains Not Started and separately gated; do not infer implementation authorization from MDB06 acceptance.


## 39. WP-MDB07 started — MDB07-01 role-manifest increment — 2026-12-26

MDB06 is Closed / Accepted. The owner instructed continuation, and MDB07 is now In Progress in controlled source/mock mode. Read `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and `WP-MDB07_IMPLEMENTATION_MATRIX.md`.

MDB07-01 added `SOURCE_CODE/MultiDatabaseManifest.gs` and `tests/multi_database_manifest.test.js`. It builds the accepted V9 CENTRAL V2 and PROJECT V2 manifests from the existing V8 source header definitions plus the role-specific accepted extensions. Reproduced approved targets: CENTRAL 15/222, hash `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`; PROJECT 21/373, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. It excludes Client Presentation tables and leaves legacy V8 schema definitions unchanged.

Tests are authored but NOT RUN; no Actions workflow was triggered. Static evidence only. Next is executable verification of MDB07-01 at a known repository head. After that, MDB07-02 freezes the Event_Hash canonicalization and vectors. Do not begin the project resolver/provisioning changes as one broad change; retain the increment gates and the central authorization-before-open rule.

No live Sheets/Drive operations, provisioning, trigger/email/snapshot/ledger actions, runtime/browser checks, performance testing, migration, merge, deployment or cutover were performed.


### MDB07-01 mock verification note — 2026-12-26

The actual `DatabaseSchema.gs` + `MultiDatabaseManifest.gs` source executed in an isolated V8 compatibility harness with a mocked `Utilities.computeDigest`. Approved CENTRAL/PROJECT totals and hashes matched; `abc` SHA-256 vector passed; PROJECT/CENTRAL snapshot headers were 14/18; retired presentation tables were absent; version tampering failed closed. Executable source contained no SpreadsheetApp/DriveApp/PropertiesService/CacheService/LockService/UrlFetchApp calls.

Do not call the Node suite passed: `tests/multi_database_manifest.test.js` remains NOT RUN under native Node, and no GitHub Actions workflow was launched. MDB07-01 remains In Progress pending native suite execution and exact-head review.


## 40. WP-MDB07-02 Event_Hash contract checkpoint — 2026-12-26

Read `WP-MDB07_IMPLEMENTATION_MATRIX.md` and `WP-MDB07_EVENT_HASH_CANONICALIZATION_DECISION.md`.

Added `SOURCE_CODE/ProjectEventIntegrity.gs` and `tests/project_event_integrity.test.js`. The selected contract is `PMS_EVENT_SHA256_V1`: lowercase SHA-256 over UTF-8 canonical JSON with the 15 exact immutable event fields in fixed order. Text and JSON strings normalize to NFC; nested object keys sort; arrays preserve order; timestamps require UTC millisecond ISO; Event_Sequence must be a positive safe integer; snapshots normalize blank/null to JSON null; nonfinite/unsupported values reject. Lifecycle/delivery state is excluded from Event_Hash but Mutation_Status remains in the separate OUTBOX_WM_V1 digest.

Eight checked-in cases passed through the isolated V8 compatibility harness. Base/Unicode vectors are pinned. This is not native Node execution or Apps Script runtime proof. Container GitHub DNS prevented an exact native Node checkout; no Actions workflow was triggered. No writer/reader integration, outbox mutation, central ingestion or watermark API change has been made yet. Reuse the helper in those future paths.


## 41. MDB07-03 typed context foundation — 2026-12-26

New files: `SOURCE_CODE/MultiDatabaseContext.gs`, `tests/multi_database_context.test.js`, `WP-MDB07_CONTEXT_PRIMITIVES_DECISION.md`.

The new `resolveCentralDatabaseContext_()` reads only Script Property `PMS_CENTRAL_SPREADSHEET_ID`, opens the exact CENTRAL workbook and validates the full V9/CENTRAL V2 tab order and headers without repair. Context objects are frozen, privately branded and non-enumerable. The PROJECT context factory checks matching ACTIVE/VERIFIED/SUCCEEDED registry, V2 manifest, local metadata, file identity and terminal provisioning journal evidence plus same-project authorization evidence.

All 10 checked-in context test cases passed under the isolated compatibility harness. The PROJECT factory is not the resolver: it receives a workbook handle from a trusted caller and does not establish that authorization preceded openById. Next increment must implement central-only authorization/registry reads and the Project resolver, with explicit tests that denied, unassigned, stale, duplicate, suspended, non-ACTIVE and journal-incomplete projects cause zero project open calls.

No live properties, spreadsheets, Drive ACL, migration, runtime, deployment or merge.


## 42. MDB07-04 resolver source checkpoint — 2026-12-26

Read `WP-MDB07_AUTHORIZATION_AND_REGISTRY_RESOLVER_DECISION.md`, `WP-MDB07_IMPLEMENTATION_MATRIX.md` and `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md`.

Added the CENTRAL-only auth/assignment/permission layer and private PROJECT resolver. Security order is permission/assignment before registry, then exact unique registry/journal verification before any PROJECT open. Global ID collisions (Project_Database_ID, Spreadsheet_ID, Provisioning_Operation_ID), missing CENTRAL Project record, non-ACTIVE/unverified status, incompatible V2 manifest, stale/invalid timestamp and incomplete provisioning journal all block. Only the exact registry-selected Spreadsheet_ID is opened after those gates. The PROJECT database is then checked against physical manifest and single metadata row.

Token hashing now delegates to the existing `hashToken_()`; User_ID is canonical, email only fallback when blank; Assignment_Status is canonical, Is_Active only fallback when blank. Last_Operation_ID does not equal/replace the original Provisioning_Operation_ID.

Final fixture and source hardening continued after initial mock tests. Do not claim the entire current resolver suite passed until rerun at exact current HEAD. Native Node/runtime and live Google resources remain untested. Next work: complete exact-head regression verification and review resolver diff, then only after that migrate a narrowly scoped read-only endpoint/service.


## 43. Resolver hardening note — 2026-12-26

Latest MDB07-04 source review must include:
- `hashPmsAuthBearerToken_()` delegates to `hashToken_()`;
- populated User_ID is authoritative; email is fallback only when assignment User_ID is blank;
- Assignment_Status is authoritative over Is_Active;
- registry Project_ID, Project_Database_ID, Spreadsheet_ID and Provisioning_Operation_ID are each globally unique;
- the CENTRAL Projects record is unique;
- provisioning journal Operation_Type / Request_Key / Request_Fingerprint are present and consistent; activation and terminal event must carry the same database/file identity; append-only activation retries are supported, but terminal success is unique;
- authorization evidence is private branded context, not plain caller object.

The current exact-head resolver suite must be executed/reviewed after these changes; earlier mock results refer to older revisions. Continue to keep page-level permission and endpoint-specific checks at their server-side service boundary before resolver invocation. No page-specific endpoint or generic CRUD conversion is claimed yet.


## 44. MDB07-05 read-only endpoint pilot — 2026-12-26

Read `WP-MDB07_READ_ONLY_ENDPOINT_PILOT_DECISION.md`.

The first existing project read endpoint, `apiGetProjectEmployeeDirectory(projectId)`, now uses the explicit CENTRAL auth context, `Team_Workload.view` resolver and PROJECT-local `Team_Workload` reader. Its `{ success, employees }` response shape is unchanged and the `index.html` datalist caller is unchanged.

Six service tests pass in the compatibility harness. A two-project test deliberately reuses the same local Assignment_ID and Employee_ID in both project databases, with different employee names/positions, and verifies each request receives only the matching project-local result. Auth/authorization denial happens before a project table read; no client storage ID or active-workbook fallback is used.

The exact-branch five-suite total is 46/46 compatibility cases passing (manifest 7, Event_Hash 9, context 11, authorization 13, read service 6). Native Node/Apps Script/browser/runtime evidence is still absent. The existing global gateway/direct-call wrapper still authenticates via its legacy pre-check; this pilot does not convert the whole gateway. No other endpoint was migrated.


## 45. MDB07-05B Gantt and progress evidence context pilot — 2026-12-26

Read:
- `WP-MDB07_GANTT_READ_ONLY_ENDPOINT_PILOT_DECISION.md`
- `WP-MDB07_PROGRESS_EVIDENCE_CONTEXT_DECISION.md`
- `WP-MDB07_IMPLEMENTATION_MATRIX.md`

The existing `apiGetGanttAndBaselines(projectId)` now uses CENTRAL auth and the `Gantt_Chart.view` PROJECT resolver. It reads CENTRAL `Projects`, then PROJECT `Module`, `Activity`, `Task`, `Progress_Updates`, `Schedule_Dependencies` and `Project_Baselines` only from the selected project database. Its response fields and access requirement are preserved.

The hidden milestone evidence lookup was fixed by adding optional evidence rows to `hasApprovedProgressEvidenceForTask_`, `getEffectiveTaskActualProgress_` and `buildProjectWbsProgressProjection_`. Gantt passes its PROJECT-local `Progress_Updates` rows. Explicit arrays are authoritative, invalid explicit inputs fail closed, and omitted arguments retain the legacy fallback for other callers.

Seven multi-database test suites pass 58/58 in the isolated compatibility harness. The focused Gantt consumer assertion in the broader project-integrity file also passes. A separate broader `progress_measurement_contract.test.js` run returned 10/12 in the compatibility harness; both failures are stale schema-v7 / V2-to-V7 assertions unrelated to this change, and this wider suite must not be represented as passing. Native Node and Apps Script runtime remain untested.

The global dispatcher and direct-call wrapper retain the legacy auth pre-check. No browser, live Google resources, Actions, migration, merge or deployment were used.


## 46. MDB07-05C WBS/schedule read-only pilot — 2026-12-26

Read `WP-MDB07_WBS_SCHEDULE_READ_ONLY_ENDPOINT_PILOT_DECISION.md` and `WP-MDB07_IMPLEMENTATION_MATRIX.md`.

Converted the existing `apiGetProjectWbsAndSchedule(projectId)` to resolve CENTRAL authentication, require `WBS_Schedule.view`, and read through a server-selected PROJECT context. CENTRAL `Projects` is read centrally; PROJECT `Module`, `Activity`, `Task`, `Schedule_Dependencies` and `Progress_Updates` are read locally.

Task effective actual progress now comes from `progressProjection.activityProgressById`; this reuses the evidence-aware projection and avoids a second helper call with a possible legacy global fallback. Existing WBS response, hierarchy, progress/dependency integrity and UI caller are preserved.

Six tests pass. The two-project test deliberately reuses local Module/Activity/Task/Dependency IDs and checks that results remain project-specific. The consolidated dedicated multi-database suites now pass 64/64 in the isolated compatibility harness. Native Node / Apps Script runtime, browser and live Google operations remain untested. The global dispatcher/direct-call legacy auth pre-check remains; this is not a gateway migration.


## 47. Next read-only endpoint screening — 2026-12-26

Read `WP-MDB07_READ_ONLY_ENDPOINT_CANDIDATE_SCREENING.md`.

No fourth read endpoint was converted. Project Overview was too broad (ten source tables/composite permissions); Team Workload remains blocked by NOT PROVEN global Employee_ID uniqueness and the forbidden name fallback; Project Register requires complete portfolio fan-out/coverage semantics; Schedule Risk needs a Phase 15 adapter/helper ownership map.

Keep the three current pilots as bounded examples. The next planned audit is the legacy global RPC authentication gateway transition, without changing it in the audit stage and without combining that work with another endpoint conversion.


## 48. Global RPC authentication gateway audit — 2026-12-26

Read `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`.

The existing dashboard calls `apiDispatch(method, args, token)`, but the dispatcher and direct-call wrapper still authenticate via legacy `getCurrentUserContext_()`. Legacy session/user/role/assignment reads use `getMasterSpreadsheet_()`, currently based on `SpreadsheetApp.getActiveSpreadsheet()`, not the Script Property-selected CENTRAL context. The converted three read-only pilots then perform a second, explicit CENTRAL authentication/resolution inside their endpoint bodies. Do not describe global auth as migrated.

The audit also records: duplicate token hash rows are not rejected by legacy `findValidAuthSession_()`; legacy assignment read failures are caught; email matches can override a conflicting populated User_ID; and login calls `ensureHybridAuthTables_()`, which can create/extend auth tabs.

Next bounded step: design and test the gateway request-context change as a separate increment. It must preserve the closed method allowlist and endpoint-specific page/module/action permissions, centralize bearer/session validation and fail closed, handle login/logout separately, remove active-workbook fallback, and avoid opening a PROJECT database before CENTRAL checks. Gateway source has not been changed.


## 49. Global RPC gateway design plan — 2026-12-26

Read `WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md` and `WP-MDB07_RPC_GATEWAY_TRANSITION_DECISION_PLAN.md`.

The audit found that the global dispatcher/direct-call wrappers still use `getCurrentUserContext_()`, whose session/user/role/assignment reads use the legacy active-workbook resolver. This path does not yet use the trusted CENTRAL Script Property and duplicates authentication with the explicit central checks inside the three new service pilots.

The proposed next sequence is MDB07-06A central request context for authenticated dispatch, 06B CENTRAL password/Google login and logout lifecycle without ensure-on-login schema repair, 06C allowlist endpoint authorization inventory, and 06D pilot reuse of the dispatcher context. No gateway source changes have been made; the work is design-only at this handoff point. Do not combine it with additional endpoint conversions.


## 46. MDB07-05D Project Register read-only pilot and Team Workload audit — 2026-12-26

Read:
- `WP-MDB07_PROJECT_REGISTER_READ_ONLY_ENDPOINT_PILOT_DECISION.md`
- `WP-MDB07_TEAM_WORKLOAD_READ_SERVICE_AUDIT.md`
- Updated `WP-MDB07_IMPLEMENTATION_MATRIX.md`, `WP-MDB07_SCOPE_AND_EXIT_AUDIT.md` and development status.

Project Register `apiGetProjectRegisterData(filters)` now checks `Project_Register` page access against the trusted CENTRAL-derived authenticated-user context, filters non-admin listings to assigned projects, rejects duplicate Project_IDs, and resolves each visible project with `WBS_Schedule.view`. It reads each project's own Module, Activity, Task and Progress_Updates tables. Null progress and explicit status/reason are preserved for denied or unavailable projects; the return shape and archive filter are unchanged.

Added `assertPmsPageAccess_()` and a four-case focused page-access test. Project Register service tests pass 6/6. Employee directory, Gantt/baseline and WBS/schedule pilots remain as previously recorded.

Team Workload was audited and deliberately left unchanged: its current cross-project rollup merges by local Employee_ID or Employee_Name. Global Employee_ID uniqueness is unproven; names are not safe identity keys. Do not convert it until a global Person_ID or project-local rollup contract is separately accepted.

The selected ten-suite compatibility set passes 75/75. This includes authorization/resolver core and the new page helper (14 cases selected from the authorization test file) and four dedicated page-access cases. Six older current-user/`apiDispatch` tests were excluded because the isolated test harness does not model their full dispatcher/cache runtime. They remain unverified by this run. Native Node, Apps Script runtime, browser and live Google operations remain untested.

A separate progress-measurement-contract compatibility run is 10/12 because two assertions still expect V7 schema and V2-to-V7 migration identifiers. Do not claim that wider suite as passing.

**Next bounded increment:** either (a) create a runtime-faithful test harness for the six existing current-user/`apiDispatch` cases and then review the global auth transition, or (b) audit the next read-only service without bulk conversion. Do not convert Team Workload before the Employee_ID/Person_ID identity contract is settled. No native/runtime or live Google operation is authorized by this handoff.


## 47. Full authorization and RPC dispatcher test rerun — 2026-12-26

The prior six-test exclusion is superseded. The isolated compatibility harness now emulates Apps Script's shared global namespace across .gs files, so the Security.gs cross-file reference to the authenticated-user assertion helper resolves as it does in the Apps Script global namespace. All 20 tests in `multi_database_authorization.test.js` pass, including the legacy current-user view and API dispatcher context/token/cache cleanup tests.

The selected ten-suite total is now **81/81**: manifest 7, Event_Hash 9, context 11, authorization/current-user/apiDispatch 20, employee directory 6, progress evidence 6, Gantt 6, WBS schedule 6, Project Register 6, page access 4. This is still compatibility/mock evidence, not native Node or Apps Script runtime. Live Google operations, browser acceptance, Actions and deployment remain unperformed.


## 48. Request-scoped CENTRAL context reuse — 2026-12-26

Read `WP-MDB07_IMPLEMENTATION_MATRIX.md` Section 16 and the updated source/test files.

The four converted read services now call `getOrCreatePmsCentralRequestContext_()`. When the dispatcher/direct-call guard has already authenticated the current request, this helper returns the exact existing branded/frozen CENTRAL/principal context. It bootstraps and verifies a new context only for trusted internal calls without one. This avoids re-opening CENTRAL and reauthenticating inside each endpoint.

The helper suite passes 6/6. The authorization suite passes 21/21, including a new dispatcher-to-endpoint assertion that verifies the same context object is reused and only one CENTRAL spreadsheet open occurs. All four service suites remain 24/24.

The full eleven-suite selected compatibility set passes **88/88**. This is still an isolated V8 harness with mocked Node/Apps Script services and a shared-global compatibility shim, not native Node or Apps Script runtime. No live Google operations, browser, Actions or deployment occurred.

Team Workload remains intentionally blocked due unresolved global employee identity; see the Team Workload audit decision. Continue bounded work only; do not batch-convert endpoints.


## 52. MDB07-06C allowlist audit and current regression baseline — 2026-12-26

Read `WP-MDB07_ALLOWLIST_AUTHORIZATION_INVENTORY.md` and `WP-MDB07_IMPLEMENTATION_MATRIX.md`.

The closed dispatcher allowlist contains 81 methods, all resolved across 12 source modules and classified: 42 module/action, 16 composite, 5 Administrator, 11 database-transfer Administrator, 4 PROJECT resolver, 2 authenticated bootstrap/session and 1 Google credential login exception. The separate public API scan records the tokenized deck route and the legacy import-preview alias. The alias is not in `index.html`, is not allowlisted, delegates to the allowlisted Administrator-gated restore preview, and remains unresolved pending an explicit compatibility decision. Do not add/remove it without a separate decision.

MDB07-06A, 06B and 06D are no longer pending: the CENTRAL request-context lifecycle, central login/logout/auth storage, and reuse of the request context by the four read-only project services are implemented in the current source and have focused tests. MDB07-06C static audit/regression is also complete (8/8).

The 15-suite selected current regression set is **118/118** in the shared-global V8 compatibility harness. Native Node, Apps Script runtime, browser, live Google resources and Actions remain untested/not run. No migration, merge, deployment or cutover occurred.

Next bounded item: review the bootstrap endpoint's remaining generic reads of CENTRAL-owned System_Settings/Users/Project_Assignments and define a small explicit-central read change. Keep that isolated from the public alias decision and do not globally reroute generic data helpers.


## 53. MDB07-07A CENTRAL bootstrap display-data read ownership — 2026-12-26

Read `WP-MDB07_BOOTSTRAP_CENTRAL_READ_OWNERSHIP_DECISION.md`.

The bootstrap API now reads CENTRAL `System_Settings`, `Users`, `Project_Assignments` and `Auth_Credentials` only through the request-scoped CENTRAL context. The context is obtained once. Users, assignments and credentials remain conditional on `Users_Admin.view`. The endpoint retains the same response shape, whitelisted setting, sanitized user fields and assignment/password-login status behavior; generic readers are gone from this method. No generic helpers were redirected globally.

Focused verification: bootstrap 5/5; User Admin path 4/4; authorization 21/21; allowlist audit 8/8. Changed source/test syntax checks pass. The cumulative selected MDB07 baseline is 123/123 across 16 compatibility suites. Native Node, Apps Script runtime, browser, live Google resources and Actions remain untested.

Open item: the public non-allowlisted `apiPreviewDatabaseImportFromGoogleSheet` alias has no UI caller but delegates to the Administrator-gated allowlisted restore-preview method. Keep it unchanged until compatibility with any external callers is confirmed. Next work should be a source-only dependency audit of another read-only project service; do not remove the alias or redirect generic table readers.


## 54. MDB07-07B Project Reference Names read-only pilot — 2026-12-26

Read `WP-MDB07_REFERENCE_NAMES_READ_ONLY_ENDPOINT_PILOT_DECISION.md`.

`apiGetProjectReferenceNames(projectId)` now uses the CENTRAL request context, requires `Team_Workload.view`, then resolves a server-selected PROJECT context through `WBS_Schedule.view`. It reads CENTRAL Projects and PROJECT Module/Activity/Task/Team_Workload. The existing details-modal caller and response contract are unchanged. The employee map is project-local, with no cross-project name/ID aggregation.

Focused tests pass 6/6; the allowlist regression passes 8/8 with the endpoint reclassified as a PROJECT resolver. Cumulative selected MDB07 suite total: 129/129 across 17 suites. Mock-only; native Node, deployed Apps Script, browser, live Google resources and Actions remain untested.

Next candidate should be statically audited before conversion. Keep Team Workload aggregation blocked by the global person-identity decision and keep the public import-preview alias unchanged pending external compatibility confirmation.


## 55. MDB07-07C — Client Project Options CENTRAL read — 2026-12-26

**Latest source/test checkpoint:** `7e3e3763bf35af6d1e5b9e033d54ded531f4ac20`.

- `apiGetClientProjectOptions()` now obtains/reuses the trusted request-scoped CENTRAL context and reads the CENTRAL `Projects` table through `getPmsContextTableRecords_()`.
- Client-only role restriction, `Projects.view` permission, assigned Project_ID filtering, per-row assignment recheck, archived-project exclusion, response shape and UI caller remain unchanged.
- No PROJECT workbook is opened; no generic reader or active-workbook fallback remains in this endpoint.
- Added `tests/multi_database_client_project_options_read_service.test.js` with seven Node test cases. The committed endpoint source passed 8/8 deterministic checks in an isolated V8 compatibility harness.
- Native Node test execution was not performed because GitHub checkout failed on DNS resolution for `github.com`; no Actions run was returned. The seven checked-in Node cases are therefore NOT RUN by Node.
- The prior selected MDB07 baseline remains 129/129 at its earlier checkpoint; it was not rerun cumulatively with 07C.
- No Apps Script runtime, browser, live Script Properties/Sheets/Drive, migration, merge, deployment or cutover operation occurred.

**Next:** statically audit one bounded read-only service and its complete UI caller, authorization, direct/hidden helper and table-ownership dependencies. Select one next conversion only after the boundary is proven. Keep the Team Workload global-person identity blocker and public import-preview alias decision unchanged. No batch conversion or global generic-reader reroute.


## 56. MDB07-07D — Progress and Weekly Reports PROJECT read — 2026-12-26

**Latest source/test checkpoint:** `cb1bf6c2a230052bdc0d57f2123cb415bdd46272`.

- `apiGetProgressAndWeeklyReports(projectId)` now uses the trusted request-scoped CENTRAL context and registry-selected PROJECT context.
- CENTRAL reads are limited to `Projects`; PROJECT reads are `Progress_Updates`, optional `Weekly_Reports`, `Module`, `Activity` and `Task`.
- Existing Progress.view / WBS_Schedule.view gates and optional Weekly_Reports.view behavior remain. The existing UI caller, response keys, Project Team Member log filtering and calculation semantics remain unchanged.
- PROJECT-local Progress_Updates rows are passed explicitly to both the WBS progress projection and Task progress calculation; no hidden global progress-evidence fallback remains in this endpoint.
- Blank/whitespace Project_ID is rejected before context creation; duplicate CENTRAL Project_ID rows fail closed.
- Nine checked-in Node test cases were added. The committed endpoint source passed 10/10 deterministic behavior checks in an isolated V8 compatibility harness.
- Native Node test execution was not performed because checkout could not resolve `github.com`; no Actions run was returned. The prior 129/129 MDB07 selected baseline was not rerun cumulatively.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** statically audit one bounded read-only service, including its UI caller, permissions, direct/hidden helper reads, exact table ownership and cross-project implications. Do not batch-convert, change generic readers globally, or alter the Team Workload identity blocker or import-preview alias decision.


## 57. MDB07-07E — User Administration CENTRAL read — 2026-12-26

**Latest source/test checkpoint:** `9fa7a119de42e6500c33d96a21193b6a91d73e75`.

- `apiGetUsersList()` now reads Auth_Credentials, Project_Assignments and Users through the same request-scoped CENTRAL context.
- The existing Users_Admin.view permission check remains first and blocks before context creation/table reads.
- Active credential status, assignment grouping/deduplication, safe-field projection, actor field, response contract and existing User Administration UI callers are unchanged.
- Seven Node test cases were added; the committed endpoint source passed 7/7 deterministic behavior checks in an isolated V8 compatibility harness.
- Native Node test execution was not performed because checkout could not resolve `github.com`; no Actions run was returned. The prior 129/129 MDB07 selected baseline was not rerun cumulatively.
- No PROJECT workbook, live Google resource, schema, permission, role, persisted data, migration, merge, deployment or cutover operation was changed or performed.

**Next:** statically audit one bounded read-only service, including UI caller, authorization, all direct/hidden helper reads, storage ownership and cross-project implications. Continue one increment at a time.


## 58. MDB07-07F — Role Access Administration CENTRAL read and Alert Thresholds audit — 2026-12-26

**Latest source/test checkpoint:** `bb698f483a6defddeab5887cefca3ce63dfa5c44`.

- `apiGetRoleAccessAdminData(projectId)` now reads CENTRAL `Role_Permissions` and `Users` through the same request-scoped CENTRAL context. The existing Projects.view gate remains first.
- Administrator/global-viewer behavior, non-Administrator empty privileged arrays, sensitive-field redaction, current-user/role metadata, response structure and UI caller remain unchanged.
- Six checked-in Node test cases were added; the committed endpoint source passed 6/6 deterministic behavior checks in an isolated V8 compatibility harness.
- Native Node test execution was not performed because checkout could not resolve `github.com`; no Actions run was returned. The prior 129/129 selected MDB07 baseline was not rerun cumulatively.
- A separate static audit of `apiGetAlertThresholdsData()` found it is a multi-project portfolio aggregation that merges Team_Workload rows by `Employee_ID || Employee_Name` and uses legacy active-workbook helpers. It remains deferred until the accepted global person-identity and portfolio aggregation contracts can be applied. See `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md`. No code change was made to that endpoint.

**Next:** audit one bounded CENTRAL-only or single-Project read service. Do not batch-convert, merge people by name, or mechanically convert the Alert Thresholds portfolio endpoint.


## 59. MDB07-07G — Project Overview composite read — 2026-12-26

**Latest source/test checkpoint:** `e3a85a6cc2a6b84c8f2e530115f3199cf79ca7ff`.

- `apiGetProjectOverviewData(projectId)` now reads CENTRAL `Projects` through the request-scoped CENTRAL context and project execution/reporting tables through the registry-selected PROJECT context.
- PROJECT tables: Module, Activity, Task, Progress_Updates, Deliverables, Risks, Issues, Milestones and Weekly_Reports. Approvals is read only for Administrator or explicit Approvals.view.
- Existing Projects.view and composite source-view checks remain before PROJECT resolution. Blank Project_ID is rejected before context creation; the resolver enforces assignment, registry uniqueness, lifecycle, schema, journal and physical-manifest checks.
- PROJECT-local Progress_Updates is passed explicitly into the WBS progress projection; no legacy active-workbook fallback remains in this endpoint.
- Existing UI caller, response contract, WBS/progress semantics, archive filtering, weekly narrative selection and approval visibility behavior are preserved.
- Twelve deterministic behavior checks passed in an isolated V8 compatibility harness, including legacy `yyyy-MM-dd` serialization of Date-valued source fields. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred. Prior 129/129 selected MDB07 baseline not rerun cumulatively.

**Next:** statically audit one bounded read-only service with complete UI/helper/permission/storage trace. Keep one increment at a time.


## 60. MDB07-07H — Project Module Report read/export — 2026-12-26

**Latest source/test checkpoint:** `4208742d9a7ae5510ebcede2ea2414e9c9874d5d`.

- `apiGetProjectModuleReportData(projectId, moduleKey)` now uses CENTRAL `Projects` and the selected PROJECT source table via typed contexts.
- Existing module view/export checks and Project Progress WBS_Schedule.view gate remain before PROJECT resolution. The supported module map and report response/UI contract are unchanged.
- Project Progress passes the full PROJECT Progress_Updates evidence snapshot explicitly to the progress projection while preserving the Project Team Member output filter.
- Procurement/Financial report normalization now uses the PROJECT V2 manifest-derived contract; no active-workbook helper remains in this endpoint. Alias normalization and the Phase 10 mutation lock remain.
- Twelve deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** statically audit one bounded read-only service and all UI/helper/permission/storage dependencies before another conversion.


## 61. MDB07-07I — Portfolio multi-Project context aggregation — 2026-12-26

**Latest source/test checkpoint:** `3eb2b187552f5dde2ad0c2d58c97abfe1bebfd9b`.

- `apiGetPortfolioData(filters)` now reads CENTRAL Projects and resolves each visible Project independently for PROJECT-owned Module, Activity, Task, Progress_Updates, Milestones, Risks, Issues and Deliverables.
- Existing Portfolio.view/composite permission checks, visible assignment scope, archive and metadata filters, KPIs, progress calculations and response contract remain.
- Every Project's own Progress_Updates evidence is passed to its WBS projection. Resolution/source-read failure aborts the portfolio response rather than silently undercounting records.
- The normalized includeArchived boolean is used consistently for the privileged gate and archive filtering; legacy Date serialization is preserved.
- Fourteen deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** audit the Executive Dashboard / Team Workload portfolio aggregations for exact source coverage and employee identity. Do not group cross-Project records by Employee_Name or assume Employee_ID is globally unique.


## 62. MDB07-07J — Typed context reader Date compatibility — 2026-12-26

**Latest source/test checkpoint:** `89580fee41b4a98983ee3edecc6727eabc313771`.

- `getPmsContextTableRecords_()` now converts Date-valued cells to legacy `yyyy-MM-dd` strings using the Apps Script project time zone.
- Non-Date values, row indexes, blank-row omission, role ownership and header validation are unchanged.
- Eight deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No live Apps Script, browser, Google resource, migration, merge, deployment or cutover operation occurred.

### Deferred cross-Project aggregations

See `WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md`. Team Workload and Executive Dashboard require multi-Project source fan-out and a safe global employee identity contract; neither may merge people by name or assume Employee_ID is globally unique.


## 63. MDB07-07K — Schedule Risk multi-Project context read — 2026-12-26

**Latest source/test checkpoint:** `38dffc1c0caca8730c9175a4316ce5310d245bac`.

- `apiGetScheduleRiskData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project for PROJECT-owned Activity, Task, Milestones, Deliverables and Permits.
- Existing privileged management, Projects.view and composite source-view gates remain. activeProjectId remains a focus marker while the scan covers all visible projects.
- Duplicate CENTRAL IDs fail closed. Required source-resolution/read errors propagate; no legacy active-workbook reader remains in the endpoint.
- Existing lookahead/date-event/fallback/actual-date/status/permit rules, sorting, counts, digest and response contract remain.
- Thirteen deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** statically audit Cross-Module Work independently before any conversion.


## 64. MDB07-07L — Cross-Module Work multi-Project context read — 2026-12-26

**Latest source/test checkpoint:** `55779c41589e75c4acd51388a86e261364be6ff6`.

- `apiGetCrossModuleWorkData(activeProjectId, options)` now reads CENTRAL Projects and resolves each visible Project for PROJECT-owned Activity, Milestones, Deliverables and Permits.
- Existing privileged management, Projects.view and composite source-view checks remain. Assigned/global visibility, activeProjectId input behavior, module mapping, date/owner/progress selection, done-status/risk-state rules, lookahead, item shape and counts remain.
- Duplicate CENTRAL IDs fail closed; required source resolution/read failures propagate. Legacy Phase 11/15 active-workbook helpers are removed from this endpoint.
- Thirteen deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** audit one remaining read-only endpoint end-to-end before conversion.


## 65. MDB07-07M — Procurement and Financial Project read — 2026-12-26

**Latest source/test checkpoint:** `b5de8bf6a767265823ade8740713523b05bdfd63`.

- `apiGetProcurementFinancialData(projectId)` now resolves a PROJECT context after the existing Procurement_Logistics.view and Financial_Monitoring.view gates. It reads Procurement_Logistics, Financial_Monitoring and Module only from that PROJECT context.
- Phase 10 contracts are derived from the PROJECT V2 role manifest; shared compatibility helper accepts optional supplied contract. Phase 10 lock remains, and schema diagnostics retain physical row indexes.
- Existing alias normalization, financial/procurement summaries, module filtering, response contract and permission capabilities remain.
- Twelve deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** audit Phase 10 reconciliation CSV export independently.


## 66. MDB07-07N — Phase 10 reconciliation CSV PROJECT export — 2026-12-26

**Latest source/test checkpoint:** `f27be6cfe3604d2169b2906ea602bcb448a5c526`.

- `apiExportPhase10ReconciliationReport(projectId)` now reads Procurement_Logistics and Financial_Monitoring through the registry-selected PROJECT context after both existing view permission checks.
- Phase 10 contracts use the PROJECT V2 role manifest; mutation lock and physical row indexes for diagnostics remain.
- Existing reconciliation issue classifications, recommended actions, metadata-only CSV privacy, escaping, truncation/example cap and response fields remain.
- Ten deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** audit one remaining read-only service end-to-end before selecting another conversion.


## 67. MDB07-07O — Scoped CSV export context binding — 2026-12-26

**Latest source/test checkpoint:** `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`.

- All four `apiExportScopedDatasetCsv()` paths now use typed contexts: PROJECT Team_Workload, Procurement_Logistics, Financial_Monitoring and CENTRAL Projects plus per-visible-Project Module/Activity/Task/Progress_Updates for Portfolio.
- Existing permissions, filenames, filters, CSV headers, audit labels and response shape remain. Portfolio passes project-local progress evidence explicitly.
- Duplicate CENTRAL IDs fail closed; required source failures abort export preparation. CSV serialization still precedes success audit; audit persistence failure remains uncertain/not verified.
- Fourteen deterministic behavior checks passed in an isolated V8 compatibility harness. Checked-in Node tests were not run by Node; no Actions run was returned.
- No Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation occurred.

**Next:** audit system readiness/status separately from business data reads.


## 68. System Readiness role-aware audit — 2026-12-26

`apiGetSystemReadinessStatus(activeProjectId)` remains unconverted. The endpoint still validates one active workbook using the legacy V8 single-workbook schema and does not resolve/inspect the selected PROJECT database. A simple CENTRAL reader swap would still misrepresent whole-system readiness. Its flat tab-check UI contract needs a role-aware CENTRAL/PROJECT decision; Apps Script trigger/digest checks remain separate operational diagnostics.

See `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md`. No source or UI change was made. Continue with another bounded business-data endpoint; do not claim this endpoint verifies multi-database readiness.


## 69. MDB07 Executive Dashboard audit — 2026-12-26

- Audited `apiGetExecutiveDashboardData(activeProjectId)` and its UI caller. The active Project_ID is only a report focus; the endpoint aggregates all visible Projects.
- Existing Projects.view and composite Team_Workload / Progress / Weekly_Reports / WBS_Schedule permissions remain. Financial_Monitoring and Procurement_Logistics sections are separately conditional on view permission.
- The endpoint still uses legacy active-workbook helpers for CENTRAL and PROJECT-owned data, including generic WBS reads and active-workbook Phase 10 contract inspection.
- Cross-Project workload deduplication by `Employee_ID || Employee_Name` is unsafe until global Employee_ID uniqueness is proven; names must not be used as identity keys.
- Progress projection lacks explicit per-Project Progress_Updates evidence. Future conversion must preserve per-Project source failures/unavailable states and never silently undercount or return failed reads as zero.
- Decision: defer conversion pending identity, portfolio provenance/completeness, central audit scope and per-Project Phase 10 contract decisions. No source/UI/test/schema changes.
- Project Register was checked separately and is already context-bound; no duplicate source increment.
- See `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md`.

**Next:** one bounded read-service audit at a time; do not bulk-convert or reroute generic readers.


## 70. MDB07 Bootstrap CENTRAL context read audit — 2026-12-26

- Audited `apiGetBootstrapData()` and its `initApp()` caller. Decision: already CENTRAL-context-bound; no source conversion required.
- Authenticated context is resolved from CENTRAL Users, Auth_Sessions (bearer session path), Role_Permissions and Project_Assignments using typed context readers. System_Settings is typed and only `enable_financial_module` is exposed.
- The optional Users_Admin.view user list is redacted; credential records are used only to derive a boolean password-login flag. No password hashes/salts or sessions are returned.
- UI bootstrap callback rejects stale request/token/sign-out callbacks. No PROJECT database is opened during bootstrap by design.
- See `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md`. No source/test/live changes.

**Next:** audit another bounded read endpoint; keep multi-Project aggregation endpoints deferred.


## 71. MDB07 Project Employee Directory read audit — 2026-12-26

**Audit:** `WP-MDB07_PROJECT_EMPLOYEE_DIRECTORY_READ_AUDIT.md`  
**Endpoint:** `apiGetProjectEmployeeDirectory(projectId)`  
**UI caller:** `loadResponsibleEmployeeOptions_(targetInput)` in `SOURCE_CODE/index.html`  
**Decision:** already PROJECT-context-bound; no source conversion required.

The endpoint uses the request-scoped CENTRAL/authenticated context, resolves the selected Project through `resolveProjectDatabaseContext_(..., 'Team_Workload', 'view')`, asserts PROJECT context, and reads only PROJECT `Team_Workload` through the typed context reader. The resolver provides the authorization/assignment, registry uniqueness/state and provisioning-journal gates before selecting the Project workbook. The endpoint filters to the requested Assigned_Project_ID and excludes inactive assignment states. Its name grouping is limited to one Project and is not a cross-Project employee merge.

The UI validates the response envelope and required fields, protects against late responses for a different selected Project, clears malformed stale suggestions and permits retry. Existing F61 tests cover these UI contracts; source was reviewed but tests were not run. Same-name employees within one Project collapse to one autocomplete option under the existing behavior; this is recorded, not changed, because it is outside the bounded database-routing correction.

No source/test/schema/permission/data changes. Static audit only; no native Node, Actions, Apps Script runtime, browser, live Google resource, migration, merge, deployment or cutover operation.

**Next:** continue one bounded, non-context-bound read audit at a time. Keep portfolio Team Workload and Executive Dashboard deferred pending global identity and portfolio completeness/provenance decisions.


## Branch-wide tracking review — 2026-12-26

A branch-wide consistency review reconciled the status tracker, roadmap, WP-MDB07 scope monitor, documentation index and charter metadata. WP-MDB06 is Closed / Accepted — Design Only (owner acceptance 2026-12-26); WP-MDB07 remains In Progress. The source/test checkpoint is `4fd5b4d303739e243c0c110dc511da9a3a6fb1fe`; the later branch history through this handoff consists of documentation-only commits.

The 139 focused MDB07-07C–07O checks are isolated V8 behavior checks, not a cumulative native Node test run. No GitHub Actions push run was returned for the source checkpoint or documentation checkpoint. Native Node, Apps Script runtime, browser and live Google validation remain unverified. No live data, schema, permissions, migration, deployment, merge or cutover operation occurred.

**Current WP-MDB07 remaining work:** bounded writer/reader integration, approved idempotency/failure-recovery coverage, exact-head regression and security/isolation verification, then formal exit audit and owner acceptance. The read-service conversion sequence alone does not satisfy the whole WP. System Readiness and Executive Dashboard remain deferred; Team Workload and Alert Thresholds remain dependent on the global employee identity/provenance contract. Bootstrap, Project Employee Directory and Project Register are already context-bound.


## Latest continuation checkpoint — Project Register provisioning audit

The latest branch review found the MDB07 implementation matrix had stale initial increment rows; these were reconciled. MDB07-06A–06D are completed gateway/auth work with mock compatibility evidence; MDB07-06E is the still-open Project Register provisioning/outbox/journal stream; MDB07-07A–07O are the bounded read-service sequence with focused mock evidence; remaining 07P+ services remain subject to candidate audit and dependency classification.

The new audit `DOCUMENTATION/WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md` confirms that `apiCreateProjectLocked_()` still uses legacy active-workbook helpers, accepts caller Project_ID and has no Request_Key/fingerprint, registry/journal reservation, dedicated PROJECT workbook initialization/verification or activation. The browser Save Project flow also sends no Request_Key. `apiGetProjectRegisterData()` reads ACTIVE project WBS via typed contexts but does not return the actor-scoped pending/partial provisioning status collection. `apiUpdateProject()` remains a separate legacy CENTRAL metadata write path.

Next: start MDB07-06E1 only — pure request normalization and deterministic SHA-256 fingerprinting, with tests and no spreadsheet/Drive/Properties/lock side effects. Then proceed in separate bounded increments for CENTRAL reservation/journal, PROJECT initializer/verifier, Drive orchestration/recovery and API/UI/status wiring. No live resource operations, migration, merge, deployment or cutover.

 
## Latest continuation checkpoint — MDB07-06E1 request fingerprint (2026-12-26)

The first bounded provisioning increment now has a pure request-normalization/fingerprint module and a focused checked-in Node test specification:

- `SOURCE_CODE/ProjectProvisioningRequest.gs`
- `tests/project_provisioning_request.test.js`
- Source commit: `97f53e105bed15d97677f6fd5a5cc68cae7f5ea4`.
- Test commit: `ef029b8585c78313039814954d05e3adf028a987`.
- Frozen contract: 21 ordered business fields, defaults, field/type/range/date/enum validation, versioned canonical JSON and SHA-256. Request_Key is excluded from the business fingerprint; client-supplied project/database identifiers and unrecognized fields are rejected.
- Six focused source-level checks passed in an isolated JavaScript harness; source syntax compilation and forbidden-service static scan passed. The eight-case checked-in Node test suite remains NOT RUN by native Node.

No API/UI integration or CENTRAL/PROJECT writes were made. No Drive, Sheets, Properties, locks, live resources, migration, deployment, merge or cutover were used.

**Next:** execute `node --test tests/project_provisioning_request.test.js` in a repository checkout, review the exact E1 source/test diff and record the result. Do not start MDB07-06E2 or Drive creation until E1 evidence is reviewed. Continue on this branch only.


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


## 2026-12-27 — branch-wide review and MDB07-06E3 handoff

The isolated branch-wide documentation review confirmed the active branch and current increment. The E3 audit is complete as a contract/source-boundary audit only; implementation has not started. Use the accepted PROJECT V2 manifest (V9 / PMS_PROJECT_V2 / 21 tabs / 373 ordered headers / hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`). Do not use historical V1/V8/22-tab initializer wording.

E1 native Node: 8/8; E2 native Node: 14/14; combined E1/E2: 22/22 on Node v22.16.0. The 139 MDB07-07C–07O checks remain isolated V8/mock checks, not a cumulative native Node suite. No E3 tests have run. This session's repository checkout attempt was blocked by DNS resolution failure for github.com; no new test evidence is claimed.

**Next:** implement only MDB07-06E3 per `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`: trusted server-created descriptor, blank-workbook precondition, exact PROJECT V2 tab/header initialization, one metadata row, flush/read-back, journal steps 9–11 and independent read-only verifier. Keep E4 Drive create/place/recovery and E5 API/UI/reload integration separate. Run native Node failure-injection tests against exact source/test blobs before E3 closure. No live Sheets/Drive operations, migration, merge, deployment or cutover.


## 2026-12-27 — MDB07-06E3 implementation handoff

E3 source/mock implementation now exists:
- `SOURCE_CODE/ProjectProvisioningProject.gs` — blob `c4c3e0fea663a1f83feed8a1e237be400811476a`.
- `tests/project_provisioning_project.test.js` — blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`.
- Local Node.js v22.16.0 result: 13/13 pass, 0 failed, 0 skipped using mocked Apps Script/Drive/CENTRAL services and a synthetic PROJECT V2 manifest fixture.

The E3 code is private and not integrated into `apiCreateProject`. It requires CENTRAL registry `INITIALIZING`, `Verification_Status=PENDING`, `Last_Operation_Status=IN_PROGRESS`, and completed journal steps 1–8. It verifies the Drive file name `PMS-VRY-PROJECT-DB__<Project_ID>__<Project_Database_ID>__<Operation_ID>`, Google Sheets MIME type, configured folder and a JSON description marker with `markerVersion:1`, Project_ID, Project_Database_ID, Operation_ID, Schema_Family=V9, Schema_Contract_Version=PMS_PROJECT_V2 and the accepted manifest hash. E4 must write that exact marker and must not call E3 before step 8.

E3 writes the exact live PROJECT manifest supplied by `getPmsDatabaseRoleManifest_('PROJECT')`; the current local Node test uses a synthetic manifest fixture and does not yet exercise the real manifest loader or all E1/E2 dependencies. The branch checkout still fails due github.com DNS resolution, so exact-head integrated rerun is outstanding. Do not claim E3 closed. No live resource operation occurred.

**Next:** exact branch-head checkout/test rerun; integrate real manifest/context modules in tests; add write/flush/read-back failure injection; review API allowlist and source-push inclusion. Keep E4 Drive orchestration and E5 API/UI separate.


**Latest E3 test update — 2026-12-27:** test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`; local Node v22.16.0 result **13/13 PASS**. Added failure injection for first header write, flush after metadata write, and metadata read-back mismatch. Each failure stops before journal steps 10/11 and blocks blind retry. Exact branch checkout and real manifest/E1/E2 integration remain pending because github.com DNS resolution is unavailable.


## API/push-boundary review — 2026-12-27

Reviewed `SOURCE_CODE/Security.gs` after adding E3. None of the E3 factory/initializer/verifier functions are added to `PMS_API_ALLOWLIST_`; all E3 entry points remain underscore-private. `SOURCE_CODE/README.md` confirms the Apps Script push workflow copies all `.gs` and `.html` source files, so the new module is included in the source transfer set. No endpoint was added or wired to `apiCreateProject`. GitHub returned no push workflow runs for the latest documentation checkpoint. This is a static allowlist/source-push review only; no deployment or runtime test occurred.


**Exact-blob test limitation:** The 13/13 Node result was produced from the local working-copy source/test files. A subsequent Git blob-hash comparison showed those local files are not byte-identical to the latest committed GitHub blobs (`SOURCE_CODE/ProjectProvisioningProject.gs` blob `c4c3e0fea663a1f83feed8a1e237be400811476a`; test blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The committed GitHub source and test contents were fetched and syntax-parsed successfully, but the exact committed bytes have **not** been run under Node. Do not treat 13/13 as exact-commit test evidence. Exact-blob checkout/reconciliation and rerun are mandatory before E3 closure; the environment still cannot resolve github.com.


## 2027-01-01 handoff — MDB07-06E3 integrity hardening

Active branch: `pms-multidb/project-isolated-databases`  
Repository: `vryburanfh-prog/PMS-VRY`  
Active package: WP-MDB07 — Controlled Implementation & Regression  
Active increment: MDB07-06E3 — PROJECT V2 initializer and read-only verifier  
Audit: `DOCUMENTATION/WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md`

The current committed E3 source/test are `SOURCE_CODE/ProjectProvisioningProject.gs` (blob `c4c3e0fea663a1f83feed8a1e237be400811476a`) and `tests/project_provisioning_project.test.js` (blob `6a004f3ffd057992c1ce69176fe1b612f1c8fb9c`). The active PROJECT V2 manifest source is `SOURCE_CODE/MultiDatabaseManifest.gs` (blob `38f24ff2603ca7b8c0c6a40ce4677583181784b5`): V9, 21 tabs, 373 ordered headers, hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.

**Open review findings:** E3 journal append read-back checks only three fields rather than the complete intended journal record. Descriptor revalidation also does not consistently enforce the full immutable operation identity tuple across all journal steps and the registry's last-operation binding. See E3 audit Section 12. Fix only these integrity issues within E3; preserve fail-closed/no-blind-retry behavior.

**Testing gate:** the historical 13/13 E3 local mock result is not exact committed-blob evidence and uses a synthetic manifest. Native Node execution against exact source/test blobs and integrated tests using the real manifest/context/authorization/E1/E2 dependencies are still required. A checkout attempt on 2027-01-01 failed because github.com DNS resolution was unavailable. Do not report a new test pass or close E3 until this gate is met.

**Next steps:** (1) implement full-record journal read-back and full identity/registry revalidation; (2) add corrupted-read-back and post-factory mutation tests; (3) run exact-blob native Node tests plus integrated real-manifest regression; (4) review exact diffs and source/API allowlist; (5) update exit audit, status, roadmap, handoff and continuation prompt; (6) close E3 only when all gates pass and owner acceptance is recorded.

No E4 Drive orchestration or E5 API/UI integration until E3 is closed. No live Sheets/Drive, production data, migration, deployment, merge or cutover. Zero-cost only.


## Current continuation handoff — 2027-01-01

Continue WP-MDB07-06E3 only. Source commit `b21a862eb6b1c2d0f96baba32da18c7a391296b5`, blob `0ca3cae258958c8e518351382bfb7246e24ad612`; test commit `fd223af8055318d3c5ee8b7e00d73d433d5cb3d1`, blob `28064bd620af2cd3ea8463d8e770d1893f0314ad`. Next retrieve exact committed bytes in a Node-capable runtime and run `node --test tests/project_provisioning_project.test.js`; then integrate the real manifest/context/authorization/E1/E2 dependencies into regression coverage. Record exact commit/blob hashes and results. Do not start E4/E5 before E3 exit audit. No live resource, migration, deployment, merge or cutover.
