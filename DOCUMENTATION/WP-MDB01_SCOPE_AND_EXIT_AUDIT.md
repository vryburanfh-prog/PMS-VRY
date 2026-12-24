# WP-MDB01 — Current-State Database Dependency Audit


> **Source baseline synchronization — 2026-12-24:** At the owner's explicit direction, the application source snapshot from `pms-modernization/workspace-actions-and-compact-forms` was copied into this branch before the WP-MDB01 audit. Source sync commit: `d6ca91ceec4d8d233280eeb6ecc57335628c3cf9`. It added 11 source files and updated 6 existing files under `SOURCE_CODE/`; the three other shared source files were already identical. No tests were run as part of the copy. This is a baseline synchronization only, not multi-database implementation, and does not authorize live Sheets changes, migration, merge or deployment. The charter's earlier prohibition on source edits is superseded only for this owner-directed baseline sync. From this synchronized baseline onward, WP-MDB01 remains read-only: do not edit application source, tests, schemas or live spreadsheets during the audit. Record and investigate any findings without implementing fixes.


**Status:** Evidence Review / Exit Audit Prepared — pending owner review and acceptance  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** None  
**Successor:** WP-MDB02, only after owner acceptance  
**Mode:** Read-only source/test audit

## 1. Objective

Establish a complete evidence-backed picture of how the current PMS-VRY application stores, retrieves, validates, scopes, aggregates, exports and maintains data in Google Sheets. Identify all architectural assumptions that must be addressed before one portfolio can route projects to independent spreadsheets.

## 2. Included scope

1. Inventory all spreadsheet access APIs and patterns, including active spreadsheet, open-by-ID, active sheet/range, spreadsheet ID configuration and indirect wrappers.
2. Trace database helpers, schema/header definitions, tab initialization, migration/preflight, generic CRUD, locks, audit logging and error recovery.
3. Trace every server endpoint and UI call path that reads/writes project-owned and global records.
4. Inventory all physical/logical tabs and classify ownership candidates: central, project-owned, shared-reference, derived, historical, compatibility or uncertain.
5. Trace Project_ID, record identifiers, parent/foreign references, uniqueness assumptions and audit-event relationships.
6. Inspect authentication, users, roles, permissions, project assignments and authorization checks at the data boundary.
7. Trace portfolio dashboards, project register, KPIs, reports, exports, imports, snapshots, presentation outputs and cross-module consumers.
8. Inspect triggers, scheduled/background jobs, email/digest paths, reset, backup/restore and other non-interactive database access.
9. Inventory tests and identify what they actually verify about database routing, isolation, persistence and failures.
10. Record platform constraints that materially affect design; distinguish documented limits from assumptions requiring verification.

## 3. Explicit exclusions

- No application source edits or refactoring.
- No test changes merely to align expectations.
- No live Google Sheets inspection or mutation unless separately authorized; use repository artifacts and supplied non-production samples already available.
- No creation/copying/deletion/renaming of project spreadsheets.
- No schema/header/row changes.
- No migration or test cutover.
- No architecture implementation or user-interface changes.
- No multi-portfolio design.
- No paid services or dependencies.
- No merge, deployment or changes to the active modernization branch.

## 4. Required method

- Verify branch and exact HEAD.
- Enumerate the full repository tree and all relevant source/test files.
- Search for direct and wrapped spreadsheet access patterns.
- Trace callers and callees until each persistence path and consumer is understood.
- Build a tab-by-tab and endpoint-by-endpoint inventory.
- Record evidence as exact file path, symbol/function, call chain, test name and commit.
- Mark incomplete findings **Uncertain**; do not infer ownership from names alone.
- Cross-check that every discovered database helper has been considered across interactive and background call paths.

## 5. Required deliverables

1. Spreadsheet access API inventory.
2. Physical tab/header inventory cross-referenced to source definitions.
3. Table ownership candidate matrix with rationale and confidence.
4. Server endpoint and UI caller-to-database dependency map.
5. Project/user authorization and project-isolation dependency map.
6. Identifier/reference and cross-project uniqueness assessment.
7. Import/export, report, trigger, snapshot, reset and background access inventory.
8. Existing automated test coverage matrix and test gaps.
9. Findings, assumptions, risks, unresolved decisions and source evidence register.
10. Completed exit audit and moving-forward conclusion.

## 6. Acceptance / exit criteria

MDB01 may be recommended for closure only when:

- All direct spreadsheet API usages are inventoried and indirect wrappers are traced.
- All database tabs and schema owners are listed, including lazy-created/ancillary tabs.
- All material read/write endpoints and non-UI/background paths are mapped to their storage dependencies.
- Project-scoping and authorization checks are mapped, with unverified paths explicitly identified.
- Portfolio/report/import/export consumers are included.
- IDs, foreign references and audit relationships are assessed.
- Test coverage and gaps are stated without overstating runtime coverage.
- Every table ownership proposal is evidence-backed or explicitly marked uncertain.
- No source, test, schema, or live data change has been made.
- All mandatory deliverables are reviewable and traceable.

## 7. Exit audit and forward decision

Use `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`. The audit must select Close / Close with accepted residual risks / Rework / Block / Hold and explain why.

**Permitted forward conclusion:** MDB02 may begin only after the owner accepts the MDB01 baseline. If material access paths or ownership remain uncertain, MDB01 remains open or is closed only with explicit accepted limitations; do not hide uncertainty in the architecture design.

## 8. Monitoring fields

- Start date:
- Audit HEAD:
- Completion date:
- Findings opened / closed:
- Evidence deliverables completed:
- Tests reviewed:
- Unresolved questions:
- Blockers:
- Exit audit reference:
- Owner decision:
- Next authorized action:


## 9. Initial audit checkpoint — 2026-12-24

The read-only first-pass source inventory is recorded in DOCUMENTATION/WP-MDB01_INITIAL_SOURCE_INVENTORY.md. Audit baseline HEAD before this documentation update: 14350b37f243f0357b312aecd200ca2ce8934228.

Initial evidence establishes a container-bound active-spreadsheet assumption in Database.gs:getMasterSpreadsheet_(), additional direct active-spreadsheet calls in ClientPresentation.gs, restore/backup openById paths in Code.gs, 25 DB_CONFIG tabs plus five optional/lazy ancillary schema tabs, and widespread Project_ID row filtering for project data. Initial tests reviewed are source/static/mock contracts and do not establish independent spreadsheet routing. A potential schema-version assertion discrepancy (source version 8 versus test assertion 7) is recorded for confirmation; no test was run and no failure is claimed.

This checkpoint is preliminary, not a completed deliverable or exit audit. Complete all schema, endpoint, UI, authorization, project creation, import/export, reporting, trigger/background and test traces before recommending closure.


## 10. Second audit checkpoint — 2026-12-24

The canonical schema and lifecycle source audit is recorded in `WP-MDB01_INITIAL_SOURCE_INVENTORY.md`. At branch HEAD `fb128f51a4d74411855f5783ffc9ba46780f1571`, the v8 manifest declares 30 tabs and 469 ordered headers: 25 core DB_CONFIG tabs plus five optional/lazy ancillary tabs. The source/test contract discrepancies are confirmed: source manifest v8 vs test assertion v7, and source manifest totals 469 headers vs test assertion 462. These are not test failure results because no test was run. The legacy `apiMigrateDatabaseSchemaV7` remains defined and allowlisted. The v8 repair flag is true and its endpoint is allowlisted despite comments describing a hard gate pending final live acceptance; this is an open source-level control inconsistency requiring trace/review, not an action taken.

A scan found 89 API functions in Code.gs and 37 functions in Security.gs. Full endpoint/UI/persistence mapping is still incomplete. No tests were run and no source, tests, schema or live data were changed. WP-MDB01 remains In Progress; MDB02 remains blocked pending completed audit and owner acceptance.


## 11. Third WP-MDB01 checkpoint — endpoint, ownership, lifecycle and test coverage — 2026-12-24

New audit artifacts:
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`: 30 schema tabs / 469 headers / primary keys / scope and relationship fields / ownership candidates.
- `WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`: active-spreadsheet persistence path, 81-name private API allowlist, UI dispatch, endpoint storage families, lifecycle and authorization.
- `WP-MDB01_TEST_COVERAGE_MATRIX.md`: all 35 test files reviewed and multi-database gaps.

High-priority open findings: (a) Start Fresh flag is true and endpoint allowlisted while UI says disabled pending final acceptance; (b) Start Fresh source clears System_Settings, PMO_Digest_Dispatches and workbook-only data rows, while UI/test claims settings/workbook-only preservation and only four optional tabs; (c) schema repair flag is true and endpoint allowlisted despite hard-gate comment; (d) restore confirmation is only in UI, not independently represented in server endpoint signature; (e) integrity/completeness audits append Script Properties lifecycle history.

Current source uses one active container-bound spreadsheet, not per-project spreadsheet routing. Project creation writes Project, creator assignment and audit rows but does not provision a new database. IDs are generated by scanning the active workbook table; Audit_Logs has no Project_ID. No multi-database registry/resolver or cross-database aggregator was found.

All 35 test files were reviewed; none was run. Test suites are source/VM/mock based and do not prove Apps Script runtime or live Sheets behavior. Confirmed schema/test mismatch: v8 source / 469 headers vs test/UI v7 / 462. Start Fresh test/UI contract is also stale relative to current source. No source/test/schema/live data changes or destructive operations occurred.

WP-MDB01 source-level evidence is assembled. Formal exit report: `WP-MDB01_EXIT_AUDIT.md`. Status is Evidence Review / Exit Audit Prepared — pending owner review and acceptance. No further broad inventory restart is needed; review the report and findings register. MDB02 is not authorized until explicit owner acceptance.


## 12. Endpoint authorization scan — 2026-12-24

All 81 allowlisted names resolve to source functions. Static scan found direct/delegated operation-level authorization in 80; `apiLoginWithGoogleCredential` is the expected login exception. Dispatcher and wrapper authentication checks apply to non-login/non-logout calls. Public tokenized Client Presentation reader is a separate token/PUBLISHED/sanitization path. This closes the declaration/guard-presence inventory but not the semantic permission-by-permission review or deployed runtime validation.


## 13. Fourth WP-MDB01 checkpoint — endpoint permissions and CRUD ownership — 2026-12-24

Evidence files added/expanded:
- `WP-MDB01_ENDPOINT_PERMISSION_MATRIX.md`: all 81 allowlisted names resolve; 80 direct/delegated operation guards, one Google credential login exception; source file/line recorded.
- `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`: all 30 schema tabs/469 headers, PK/scope/relationship and CRUD ownership summary.
- `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`: prioritized findings and MDB02 open decisions.

Authorization policy item for review: `apiGetProjectRegisterData()` uses Project_Register page access, assignment filtering and WBS_Schedule.view but does not explicitly check Projects.view. Treat as policy alignment question pending owner-approved permission intent, not as a confirmed exploit.

Workbook-only correction: Roles is read by `apiGetRoleAccessAdminData()`; Import_Export_History has no confirmed app reader/writer. Restore preserves both; Start Fresh clears their data rows. System_Settings is read by Bootstrap and has no app writer; Start Fresh clears its data rows. Role_Permissions is a distinct canonical table seeded by standalone helper(s).

MDB01 remains In Progress; no tests/runtime/live data changes or destructive operations. Complete remaining semantic permission, endpoint-to-table and lifecycle checks before the formal exit audit. MDB02 is not authorized until owner acceptance.


## 14. Formal exit audit preparation — 2026-12-24

The complete source-level evidence package is assembled. See `DOCUMENTATION/WP-MDB01_EXIT_AUDIT.md` for criterion-by-criterion Pass / Partial / Not Tested assessment, established architecture, high-priority findings, residual risks, scope-drift confirmation and the owner decision gate.

All 35 tests were source-reviewed; none executed. No Apps Script runtime, live Sheets or browser validation. No source/test/schema/live data changes after the one-time baseline synchronization. No backup, restore, Start Fresh, schema repair or migration endpoint was invoked.

**Decision state:** Exit audit prepared; pending owner review and explicit acceptance. WP-MDB02 remains blocked.


> The earlier checkpoint notes in this file are historical. The current decision state is the formal exit audit prepared, pending owner review and acceptance.
