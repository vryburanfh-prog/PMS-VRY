# WP-MDB01 — Initial Source Inventory & Findings

**Audit state:** In Progress — preliminary evidence only; not an exit audit  
**Repository:** vryburanfh-prog/PMS-VRY  
**Branch:** pms-multidb/project-isolated-databases  
**Audit baseline HEAD:** 14350b37f243f0357b312aecd200ca2ce8934228  
**Source baseline:** owner-directed sync commit d6ca91ceec4d8d233280eeb6ecc57335628c3cf9  
**Tree:** 163 repository files; 20 source files under SOURCE_CODE; 35 test files under tests. Recursive tree was not truncated.  
**Mode:** Read-only source/test inspection. No source, test, schema or spreadsheet was changed.

## 1. Initial findings summary

1. **Single-container-bound database assumption is explicit.** SOURCE_CODE/Database.gs lines 32–45 define getMasterSpreadsheet_() using SpreadsheetApp.getActiveSpreadsheet(), with a comment that the application must run from the container-bound Google Sheet. Generic table readers/writers resolve sheets through this spreadsheet.
2. **Spreadsheet resolution is not centralized across every source path.** SOURCE_CODE/ClientPresentation.gs lines 14, 27 and 560 independently call SpreadsheetApp.getActiveSpreadsheet(). A future database context abstraction must account for these direct calls, not only generic CRUD.
3. **Spreadsheet ID opening currently appears in backup/restore transfer paths, not as a project-routing abstraction.** SOURCE_CODE/Code.gs line 8867 opens a backup copy for verification; line 9907 opens a supplied source workbook for restore preview; line 9943 opens a supplied source workbook for restore. Restore paths compare the source with getMasterSpreadsheet_(). No openById project registry resolver was identified in the 17 audited source modules.
4. **The core schema defines 25 DB_CONFIG tabs, while the canonical schema declares 30 application-owned tabs.** SOURCE_CODE/Database.gs lines 1–27 contains the 25-tab map. SOURCE_CODE/DatabaseSchema.gs lines 4–31 documents 25 plus five ancillary tabs: Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations and PMO_Digest_Dispatches. Their creation/read paths are distributed across modules.
5. **Project scoping currently relies on Project_ID filtering within shared tables.** SOURCE_CODE/Code.gs lines 533–548 loads project WBS/activity and other records then filters by Project_ID; portfolio functions around lines 742–793 load multiple projects' records together and aggregate/index by Project_ID. This is logical row scoping inside one spreadsheet, not independent spreadsheet routing.
6. **Authentication and authorization are stored/read through the same master spreadsheet.** SOURCE_CODE/Security.gs lines 211–282, 355–388 and 405–528 accesses Role_Permissions, Users, Project_Assignments, Auth_Credentials and Auth_Sessions via getMasterSpreadsheet_() / generic table helpers. This supports a central-control-plane candidate but requires complete authorization call-chain audit before allocation.
7. **Backup, reset, schema migration/repair and restore are spreadsheet-wide lifecycle operations.** Examples: SOURCE_CODE/Database.gs lines 1059–1280; SOURCE_CODE/DatabaseSchemaRepair.gs lines 137–309; SOURCE_CODE/Code.gs line 8300 (schema migration backup), line 8693 (Start Fresh backup), line 8903 (database backup copy), and line 9973 (restore backup). Current targets are the active/master spreadsheet.
8. **Background jobs and ancillary ledgers are coupled to the current spreadsheet.** SOURCE_CODE/DigestDispatchLedger.gs lines 6 and 18–20 resolves the master spreadsheet for the dispatch ledger; SOURCE_CODE/PmoDigestTriggers.gs lines 154 and 263–332 manages project triggers and scheduled execution; digest dispatch also uses MailApp/GmailApp. Escalations, snapshots and Client Presentations use direct sheet creation/read paths.
9. **A test/source version assertion discrepancy requires investigation.** SOURCE_CODE/DatabaseSchema.gs line 24 sets schema version 8, while tests/database_schema.test.js asserts version 7. The test also expects 30 schema tabs. This is a source/test consistency finding only; no test was executed and no failure is claimed.
10. **Existing tests provide static/mock coverage but do not establish live multi-spreadsheet isolation.** Representative tests cover schema shape/header validation, ancillary tab contracts, dispatch allowlist parity, CSV scope, Start Fresh recovery, assignment status precedence, snapshot scope/idempotency and digest ledger idempotency. Reviewed tests use Node VM/mock helpers and source assertions. No evidence yet establishes that each endpoint routes to the correct independent spreadsheet at runtime.

## 2. Direct spreadsheet/service access inventory — first pass

The first-pass scan covered 17 of 17 server-side .gs source modules.

Direct spreadsheet API occurrences:
- ClientPresentation.gs lines 14, 27 and 560 — three direct active-spreadsheet resolutions.
- Database.gs line 37 — central getMasterSpreadsheet_() active-spreadsheet resolver.
- Code.gs line 8867 — SpreadsheetApp.openById for backup-copy verification.
- Code.gs lines 9907 and 9943 — SpreadsheetApp.openById for restore preview and restore.
- DatabaseSchema.gs line 253 — SpreadsheetApp.create for an internal PMO database template.
- Database.gs line 1280 and DigestDispatchLedger.gs lines 15 and 45 — flush calls, not database resolvers.

No SpreadsheetApp.openById project-database registry lookup was identified in this first-pass scan. This inventory is preliminary and must be reconciled against indirect wrappers and test/build tooling before MDB01 closure.

Other service families found include Drive backup/copy operations in Code.gs, Database.gs and DatabaseSchemaRepair.gs; ScriptApp trigger inspection/creation/deletion in Code.gs and PmoDigestTriggers.gs; UrlFetchApp in Security.gs and ClientPresentation.gs; and MailApp/GmailApp in DigestDispatchLedger.gs. Each must be mapped to data context and actor/execution identity.

## 3. Initial table ownership candidates — not approved allocation

| Candidate class | Initial evidence | Confidence |
|---|---|---|
| Central/control-plane candidates | Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, system settings and canonical Projects registry are read together by authentication/bootstrap/user administration. | Medium; exact ownership/portfolio metadata contract remains to be audited. |
| Project-owned candidates | Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics and Financial_Monitoring. Many consumers filter by Project_ID. | Medium; confirm shared-reference and cross-project consumers before allocation. |
| Shared/derived/history/uncertain | Audit_Logs, Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations, PMO_Digest_Dispatches, System_Settings and backup/import/restore artifacts. | Low to medium; ownership depends on visibility, audit lineage, retention, dispatch scope and lifecycle. |

This is an audit hypothesis only. No table movement or final central/project allocation is approved.

## 4. Test coverage sample reviewed

| Test | What source indicates it checks | Limitation |
|---|---|---|
| database_schema.test.js | Schema parse, 30-tab contract, selected headers. | Version assertion appears stale against source v8; mock/static, not live sheet. |
| ancillary_table_integrity.test.js | Exact ordered headers and selected escalation/snapshot ownership/rollback checks. | Mock sheet/source extraction. |
| api_dispatch_contract.test.js | UI API/dispatcher allowlist parity. | Does not prove DB-context routing. |
| scoped_csv_contract.test.js | Project-scoped CSV dataset selection and audit ordering. | Mock/source contract, not independent spreadsheet boundary. |
| start_fresh_scope_recovery.test.js | Reset table scope, backup/journal ordering and partial failure markers. | Static source assertions; no live destructive run. |
| project_assignment_canonical_precedence.test.js | Assignment status precedence and auth/user list call sites. | Does not prove cross-database isolation. |
| pmo_snapshot_scope.test.js | Snapshot visibility by assigned project. | In-memory helper test. |
| pmo_snapshot_idempotency.test.js | Idempotent snapshot request handling. | Mock/source-level; not real multi-DB. |
| pmo_digest_dispatch_ledger.test.js / pmo_digest_dispatch_integrity.test.js | Ledger idempotency, uncertain delivery, reconciliation and lock behavior. | Mock spreadsheet/mail services. |
| aggregate_source_availability.test.js | Required versus lazy ancillary source availability and errors. | Mocked spreadsheet access. |

This is a representative sample, not the completed 35-test coverage matrix. No test command or GitHub Actions workflow was run in this checkpoint.

## 5. Priority questions still open

- Complete all 25 DB_CONFIG table header/schema ownership and all 30 canonical schema definitions, including exact lazy creation and compatibility paths.
- Trace all Code.gs endpoint call chains and all UI call sites to storage, including import/export, backup, restore, reset, snapshots, presentation, digest and reporting.
- Determine all Project_ID-less/global records, portfolio-level records and cross-project references.
- Verify whether audit logs and lifecycle operation history are global, project-local or require dual-level lineage.
- Trace project creation and its current non-atomic multi-table writes.
- Identify trigger execution identity and whether scheduled jobs can resolve a selected project context safely.
- Review complete test inventory and run eligibility; no tests run yet.
- Confirm platform quotas/limits from authoritative sources when needed for design; actual runtime characteristics remain unverified.

## 6. Audit checkpoint decision

**WP-MDB01 remains In Progress.** This is not an exit audit and does not authorize MDB02. No application source, tests, schemas or live spreadsheet data were modified. No Apps Script runtime, live Google Sheets or browser validation was performed.

**Next audit action:** complete tab-by-tab schema and endpoint-to-storage trace, including import/export/backup/restore/reset, project creation, reports, triggers and all 35 tests; then assemble the full dependency and authorization maps.
