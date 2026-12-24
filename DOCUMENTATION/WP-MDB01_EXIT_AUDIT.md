# WP-MDB01 — Formal Exit Audit

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Branch HEAD at exit-audit preparation checkpoint:** `b688ada5d4f0caa08f98d9df9d7e22b0d707a13f` (later tracking updates are documentation-only)  
**Decision state:** <strong>Closed / Accepted — owner acceptance recorded 2026-12-24</strong>

## 1. Executive conclusion

The source-level WP-MDB01 current-state dependency audit is materially complete and its evidence package is assembled. The current application uses one container-bound active spreadsheet as its persistence target. Project_ID is used for row-level filtering within shared tabs; there is no project-database registry, project spreadsheet resolver, project database provisioning path or cross-spreadsheet portfolio aggregation in the reviewed source.

The audit identified significant safety-control inconsistencies in Start Fresh and schema repair, schema/test contract discrepancies, cross-project identity and audit-lineage design needs, and missing multi-database test coverage. These findings have been documented without changing application source, tests, schema or live spreadsheet data.

**WP-MDB01 is Closed / Accepted.** The owner explicitly accepted this exit audit on 2026-12-24, including its documented partial/not-tested items and residual findings. Acceptance closes the audit baseline; it does not mean residual findings have been remediated or live verification passed. WP-MDB02 is authorized to proceed with design only.

## 2. Scope and evidence baseline

- Repository: `vryburanfh-prog/PMS-VRY`.
- Dedicated branch: `pms-multidb/project-isolated-databases`.
- Source snapshot synchronized from the modernization branch by the one-time owner-directed sync commit `d6ca91ceec4d8d233280eeb6ecc57335628c3cf9`.
- Source baseline reviewed for this audit: `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`.
- Latest branch HEAD at preparation: `b688ada5d4f0caa08f98d9df9d7e22b0d707a13f`.
- Repository tree: 176 files total; 20 files under SOURCE_CODE; 35 `.test.js` files under tests.
- GitHub compare from source baseline to latest branch shows 11 changed files, all under DOCUMENTATION; no source or test files changed during the audit.

## 3. Exit-criteria assessment

| # | Acceptance criterion | Result | Evidence / limitation |
|---:|---|---|---|
| 1 | Dedicated branch and synchronized source baseline verified | Pass | Branch ref and source baseline compared; documentation-only changes after source baseline |
| 2 | All source modules and UI templates inventoried | Pass | 20 SOURCE_CODE files enumerated; server modules and both HTML clients reviewed |
| 3 | Spreadsheet API, resolver and wrapper inventory | Pass | Active spreadsheet resolver and generic CRUD path mapped; Client Presentation direct reader identified; openById/create paths classified |
| 4 | Canonical schema tabs, ordered headers and primary keys inventoried | Pass | 30 tabs, 469 headers, 25 core + five optional; primary-key map covers all 30 |
| 5 | Table ownership, scope fields, relationships and CRUD consumers mapped | Pass | Table ownership/reference and CRUD matrix recorded; ownership remains a candidate, not an approved target design |
| 6 | API allowlist and browser callsites mapped | Pass | All 81 allowlisted names resolve; 80 have direct/delegated operation guards; Google credential login is expected exception; main UI and public deck route traced |
| 7 | Authorization and project scoping reviewed | Partial | Source guard inventory complete; Project Register page-access vs Projects.view policy requires owner/security intent review; no runtime/deployed proof |
| 8 | Project creation and write consistency traced | Pass | Project + creator assignment + audit sequence, lock and partial-failure handling documented; no separate DB provisioning exists |
| 9 | Import/export, backup/restore, reset, migration and repair paths traced | Pass | Full restore, backup, Start Fresh, schema repair, v7 migration, template gate and migration adapter documented; high-priority control contradictions remain open |
| 10 | Portfolio/reporting, controls, escalation, snapshots, presentation and digest flows traced | Pass | Endpoint/storage matrix includes table consumers, project/portfolio scope and public token route |
| 11 | Trigger/background and Script Properties dependencies traced | Pass | Single projectId digest configuration, time-driven trigger, dispatch ledger, lifecycle history and side effects documented |
| 12 | Identifier and cross-table reference integrity reviewed | Partial | Primary keys, relationships, selected write/import validation and cross-project risks mapped; no live rows or cross-database collision test |
| 13 | Full test-suite inventory and coverage gaps reviewed | Pass | All 35 test files reviewed; no multi-database resolver/provisioning/isolation/aggregation coverage |
| 14 | Tests executed and results recorded | Not Tested | No test command or GitHub Actions run was triggered during this read-only audit |
| 15 | Apps Script runtime / live Google Sheets / browser validation | Not Tested | Explicitly deferred to WP-MDB08 and mandatory PG-01 integrated live validation |
| 16 | Source/test/schema/live data changes excluded during MDB01 | Pass | Compare confirms documentation-only changes after synchronized source baseline |
| 17 | Zero-cost, no merge/deploy/production operation constraints respected | Pass | No paid tools, merge, deployment, live spreadsheet operation, backup, restore, reset or migration performed |

## 4. Established current-state architecture

1. `getMasterSpreadsheet_()` resolves `SpreadsheetApp.getActiveSpreadsheet()`; generic table helpers use that workbook.
2. Project data is stored in shared tabs and filtered by Project_ID; Team_Workload uses Assigned_Project_ID.
3. Projects currently contains project identity/metadata but no project database spreadsheet ID or provisioning lifecycle fields.
4. `apiCreateProject` writes the Project row, creator Project_Assignments row and Audit_Logs event sequentially. It does not create a project spreadsheet.
5. `generateNextId_()` allocates by scanning a table in the active workbook; there is no cross-spreadsheet ID namespace.
6. Audit_Logs has no Project_ID column.
7. Portfolio aggregation reads multiple project rows from one workbook; it does not fan out to independent databases.
8. Script Properties and time-driven triggers are script-wide. Digest scheduling currently stores one projectId configuration.
9. Escalations, snapshots, digest dispatches and Client Presentations use optional/lazy ancillary tabs in the active workbook.
10. No project-to-database registry or project database resolver was found.

## 5. High-priority findings requiring explicit attention

### MDB-F03 / MDB-F04 — Start Fresh safety and scope mismatch
- Source sets `PMS_DATABASE_START_FRESH_ENABLED_ = true` and allowlists the endpoint, while UI text says the destructive control remains disabled pending final live acceptance.
- Current code plans all 30 schema tabs plus present workbook-only Roles and Import_Export_History. It specially preserves Users and credentials, revokes active sessions while retaining session rows, retains only Authentication/LOGIN audit rows, and rebuilds Role_Permissions. Other planned data rows are cleared, including System_Settings, all five optional ancillary tabs (including PMO_Digest_Dispatches), and workbook-only Roles / Import_Export_History data rows.
- UI copy says settings and workbook-only tabs are preserved and names only four optional tabs / 19 core tables. The test asserts an older scope and obsolete implementation tokens.
- The Roles tab is read by the admin role-access endpoint, so clearing its rows can affect an application dependency.
- No Start Fresh endpoint was invoked.

### MDB-F05 — Schema repair gate mismatch
- Source sets `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true` and allowlists `apiRepairDatabaseSchemaV8`, while a source comment describes a hard gate pending final live acceptance.
- No repair endpoint was invoked.

### MDB-F06 — Restore confirmation boundary
- UI performs preflight and a confirmation modal. The server restore API accepts only sourceSpreadsheetId and has no independent confirmation parameter. It remains administrator-only and backup/journal/read-back protected.

### MDB-F14 — Schema/test/UI contract discrepancy
- Source schema is v8 / 30 tabs / 469 headers.
- Tests/UI assert v7 / 30 tabs / 462 headers.
- Start Fresh source, test and UI describe different reset scopes.

### MDB-F08 / MDB-F07 — Cross-database identity and audit lineage
- IDs are generated within the active workbook table; local IDs may collide if databases are separated.
- Audit_Logs has no Project_ID, so Record_ID alone may not identify a project record after separation.

### MDB-F11 / MDB-F12 — Background and provisioning transaction model
- Digest trigger configuration is script-wide and stores one projectId.
- Project creation is sequential multi-record persistence with partial-failure audit, not a cross-resource atomic provisioning workflow.

### MDB-F15 — Permission policy alignment
- `apiGetProjectRegisterData()` uses Project_Register page access, assignment filtering and WBS_Schedule.view, but does not explicitly check Projects.view. Treat this as a policy alignment question pending the intended permission contract, not a confirmed exploit.

### MDB-F18 / MDB-F19 / MDB-F20 — Read side effects, API compatibility and stale comments
- Read/list operations can create optional tabs or headers, transition stale digest PENDING records to UNKNOWN, and append lifecycle history.
- Three allowlisted endpoints have no direct main-UI property call; two have no direct HTML caller found.
- DatabaseSchema.gs comments are stale/ambiguous about Roles and PMO_Digest_Dispatches Start Fresh preservation.

Full details and residual risks are in `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`.

## 6. Evidence package

1. `WP-MDB01_INITIAL_SOURCE_INVENTORY.md`
2. `WP-MDB01_TABLE_OWNERSHIP_AND_REFERENCE_MATRIX.md`
3. `WP-MDB01_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`
4. `WP-MDB01_ENDPOINT_PERMISSION_MATRIX.md`
5. `WP-MDB01_REFERENCE_INTEGRITY_AND_IDENTITY_MATRIX.md`
6. `WP-MDB01_TEST_COVERAGE_MATRIX.md`
7. `WP-MDB01_FINDINGS_AND_OPEN_DECISIONS.md`
8. `WP-MDB01_SCOPE_AND_EXIT_AUDIT.md`
9. Updated `MULTI_DATABASE_DEVELOPMENT_STATUS.md`, `MULTI_DATABASE_ROADMAP.md`, `MULTI_DATABASE_SESSION_HANDOFF.md` and `MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md`.

## 7. Residual risks and limitations

- Actual live workbook tab presence, header order, rows, formulas, workbook-only tab contents and spreadsheet permissions were not inspected.
- Actual deployed Apps Script code/flags may differ from this branch source.
- Apps Script runtime behavior, trigger owner identity, Drive copy/restore behavior, browser/device UX and live Sheets integration remain unverified.
- No test suite was run; the 35 test files were source-reviewed only.
- Some permission intent and cross-database ownership decisions remain open and belong to MDB02.
- These limitations are explicit and do not constitute a claim of live operational readiness.

## 8. Scope-drift and safety confirmation

- No application source changes after the synchronized baseline.
- No test changes.
- No schema/header/data-row changes.
- No live Google Sheets access or mutation.
- No project spreadsheet created/copied/deleted.
- No backup, restore, Start Fresh, schema repair or migration endpoint invoked.
- No tests or GitHub Actions run.
- No paid services or billing changes.
- No merge, deployment, production cutover or source database retirement.

## 9. Exit decision and forward gate

**Audit decision:** Evidence Review / Exit Audit Prepared. Pending owner review and acceptance.

The source-level audit evidence package is ready for review. The owner may accept the baseline with the documented residual risks and limitations, or identify specific findings requiring bounded rework. The audit is not marked Closed / Accepted until that decision is explicit.

**Next permitted action after acceptance:** begin WP-MDB02 Target Architecture & Data Ownership Design using the accepted source inventory and findings register. Do not implement a project database resolver, provisioning, schema changes or migration during MDB02 design. PG-01 and the separate production go/no-go remain mandatory later gates.


## 6. Owner acceptance record — 2026-12-24

**Decision:** ACCEPTED. The owner explicitly accepted the WP-MDB01 exit audit and its documented residual findings. This is the formal closure decision for WP-MDB01.

**Accepted limitations remain visible:** 35 test files were reviewed but no tests were run; Apps Script runtime, live Google Sheets and browser verification were not performed; authorization and identifier/reference criteria retain the partial/not-tested limitations described above. No residual finding is silently marked fixed.

**Forward authorization:** Begin WP-MDB02 Target Architecture & Data Ownership Design on `pms-multidb/project-isolated-databases`. This authorizes design/documentation only. It does not authorize source implementation, tests, live spreadsheet changes, provisioning, migration, backup/restore, repair, Start Fresh, deployment, merge or production cutover.
