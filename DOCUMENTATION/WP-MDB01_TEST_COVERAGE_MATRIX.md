# WP-MDB01 — Test Coverage and Verification Gap Matrix

**Workstream:** PMS-VRY Multi-Database Architecture Modernization  
**Work package:** WP-MDB01 Current-State Database Dependency Audit  
**Audit date:** 2026-12-24  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source baseline reviewed:** `7a6847cf629d4e65ee9ff60e0e6589574cf97b57`  
**Status:** All 35 test files inventoried and source-reviewed; tests not executed.

## 1. Test inventory

| # | Test file | Main coverage observed |
|---:|---|---|
| 1 | `aggregate_source_availability.test.js` | Required vs lazy source availability; failures must not become false zero values |
| 2 | `ancillary_table_integrity.test.js` | Ancillary ordered headers, escalation ownership, snapshot idempotency and compensation |
| 3 | `api_dispatch_contract.test.js` | UI/API allowlist parity, dispatcher behavior, operation-level checks and template gate |
| 4 | `audit_log_redaction.test.js` | Recursive secret/token/credential redaction before audit persistence |
| 5 | `client_presentation_generation_integrity.test.js` | Deck headers, IDs, progress projection, audit and compensation |
| 6 | `client_presentation_public_sanitization.test.js` | Public deck token, PUBLISHED status and response sanitization |
| 7 | `client_role_access.test.js` | Client role permissions and page/tab access |
| 8 | `composite_permissions.test.js` | Composite source permissions, restricted-data denial and no false-zero output |
| 9 | `database_import_preflight.test.js` | Restore preflight, schema mapping, IDs/references, sensitive tables and uncertain failure handling |
| 10 | `database_schema.test.js` | Schema manifest, 30-tab contract, header totals, validator and template gate |
| 11 | `dependency_archive_reconciliation.test.js` | Dependency authority/reconciliation and project/WBS archive restoration |
| 12 | `phase10_schema_adapter.test.js` | Procurement/Financial legacy-canonical field adapters, identity, validation and compensation |
| 13 | `pmo_digest_dispatch_integrity.test.js` | Digest source permission, send outcome, trigger replacement and stale trigger handling |
| 14 | `pmo_digest_dispatch_ledger.test.js` | 19-column ledger, idempotency, duplicate suppression, UNKNOWN state and reconciliation |
| 15 | `pmo_snapshot_idempotency.test.js` | Snapshot request-key idempotency, project scope, escalation compatibility and portfolio links |
| 16 | `pmo_snapshot_scope.test.js` | Snapshot visibility and capture authorization by project/portfolio scope |
| 17 | `progress_log_lifecycle.test.js` | Submitted/reviewed/applied lifecycle, immutability and correction evidence |
| 18 | `progress_measurement_contract.test.js` | Quantity/manual/binary measurement, roll-up weights and legacy schema adapters |
| 19 | `progress_reporting_security.test.js` | HTML/CSV escaping, formula injection prevention and progress-report output |
| 20 | `progress_wbs_permission.test.js` | WBS source permission must be checked before progress reads |
| 21 | `project_assignment_canonical_precedence.test.js` | Canonical Assignment_Status vs legacy Is_Active fallback and mirror conflicts |
| 22 | `project_controls_output_encoding.test.js` | Escaping of database-derived registry/workload values and URL validation |
| 23 | `project_controls_server_validation.test.js` | Registry field contracts, Project/WBS ownership, server validation and uncertain mutation states |
| 24 | `project_progress_integrity.test.js` | Progress-method policy, WBS-derived progress, financial aggregation and project create serialization |
| 25 | `schedule_risk_schema_v2.test.js` | Schedule-risk source fields, baseline/forecast fallback and date validation |
| 26 | `scoped_csv_contract.test.js` | Exact export dataset allowlist, project scope, failure handling and audit outcomes |
| 27 | `start_fresh_scope_recovery.test.js` | Start Fresh scope, backup/journal ordering, restore/import validation and UI claims |
| 28 | `team_workload_server_validation.test.js` | Workload validation, WBS parent scope and uncertain create/update/delete outcomes |
| 29 | `user_admin_mutation_integrity.test.js` | Admin mutation locking, last-admin protection, session revocation and response identity |
| 30 | `wbs_consumer_parity.test.js` | WBS/Gantt/Overview/report consumers, progress parity, schedule/dependency contracts and stale UI responses |
| 31 | `wbs_leaf_regression.test.js` | Extensive WBS hierarchy, progress, mutation, archive, rollback, authorization and UI regression |
| 32 | `weekly_report_contract.test.js` | Weekly Report canonical fields, lifecycle, provenance, chronology and correction links |
| 33 | `weekly_report_mutation_recovery.test.js` | Weekly Report locks, partial-failure audit, delete/void retention and header migration |
| 34 | `wp_si07_f14_f21_regression.test.js` | Digest triggers, client decks, user confirmation, Gantt, WBS, transfer and export regression |
| 35 | `wp_si07_frontend_api_alignment.test.js` | Extensive frontend/backend response contracts, Project identity/scope, stale callbacks and mutation confirmations |

## 2. Test implementation style and what it proves

The reviewed files use Node's built-in `node:test`, `assert`, source extraction/parsing and VM-based test contexts with mocked Apps Script services. Several suites inspect source text, extract individual functions and execute them against mocks. The WBS regression suite includes parsing of Apps Script source and broad behavioral fixtures.

These are valuable source-contract and isolated logic tests. They do **not** prove:
- Actual Apps Script deployment behavior or execution identity.
- Real Google Sheets tab/header state, spreadsheet permissions or Drive behavior.
- Independent routing to multiple project spreadsheets.
- Cross-spreadsheet transaction, locking, retry or recovery semantics.
- Live trigger ownership/execution and Script Properties behavior.
- Browser/device acceptance or production runtime correctness.

No test command was run as part of this read-only audit. No test failure is claimed.

## 3. Confirmed source/test/UI contract discrepancies

### 3.1 Schema version and total headers
- `DatabaseSchema.gs` declares schema version 8.
- `database_schema.test.js` asserts `schema.version === 7`.
- The 30 arrays in the current source manifest total 469 headers.
- `database_schema.test.js` asserts 462 headers.
- `database_import_preflight.test.js` and UI copy in `index.html` also contain a 30-tab / 462-header expectation.

This is a confirmed source/test/UI contract discrepancy, not a test execution result.

### 3.2 Start Fresh scope and safety statements
- `start_fresh_scope_recovery.test.js` describes 19 core reset tables plus four optional application tabs and asserts implementation tokens that are absent from the current `apiStartFreshDatabase()` body.
- The v8 schema has five optional ancillary tabs, not four.
- Current Start Fresh builds a plan from all 30 schema tabs and also adds present workbook-only `Roles` and `Import_Export_History` tabs. It specially preserves Users and credentials, revokes active sessions while retaining session rows, retains only Authentication/LOGIN audit rows and rebuilds Role_Permissions. Other planned tabs use the generic clear helper.
- Therefore, current source clears data rows from `System_Settings`, the five optional tabs (including PMO_Digest_Dispatches) when present, and workbook-only `Roles` / `Import_Export_History` tabs. Headers/tab structures remain.
- UI copy says settings and workbook-only tabs are preserved, lists only four optional tabs and 19 core reset tables, and says the destructive control is disabled. Source instead sets `PMS_DATABASE_START_FRESH_ENABLED_ = true`.
- The Start Fresh source/test/UI contract requires reconciliation before any runtime use.

### 3.3 Schema repair safety gate
- `DatabaseSchemaRepair.gs` comments describe a production hard gate pending final live-database acceptance.
- The source flag is `PMS_DATABASE_SCHEMA_REPAIR_ENABLED_ = true` and `apiRepairDatabaseSchemaV8` is allowlisted.
- No endpoint was invoked. The deployed flag is unknown.

### 3.4 Legacy schema-v7 contracts
Several tests and UI contracts explicitly reference schema-v7 import/migration paths. A v7 migration function remains defined and allowlisted even though the canonical manifest is v8. This may be required compatibility behavior; its actual source/deployed callers and retirement criteria remain to be assessed, not assumed obsolete.

## 4. Multi-database test coverage gaps

No reviewed suite establishes:
1. A central project-to-spreadsheet registry with unique, validated spreadsheet IDs.
2. A database-context resolver that never falls back to the active spreadsheet for project-owned operations.
3. Isolation when two project databases contain the same local record ID.
4. Project-level authorization before opening or reading a selected database.
5. Safe project spreadsheet provisioning, initialization, registry activation and recovery.
6. Cross-database portfolio aggregation, completeness handling and partial-source failures.
7. Central identity and assignment behavior across projects stored in separate workbooks.
8. Global audit lineage when project-local IDs collide.
9. Cross-database backup/restore, migration, rollback and retirement.
10. Multi-database scheduled triggers, digest routing and idempotency boundaries.
11. End-to-end Apps Script + Google Sheets + browser operation.

## 5. Verification decision

- Test inventory: **35 of 35 files reviewed**.
- Tests executed: **0**.
- Runtime / live Sheets / browser validation: **not performed**.
- Source/test/schema/live data changes: **none**.
- Test evidence supports source-level contracts only; it does not demonstrate the target multi-database architecture.

The suite should be reconciled against the current source contract before relying on CI as a baseline. Do not modify tests or application source during MDB01. Any test corrections belong to a separately approved implementation package after MDB01 and MDB02.
