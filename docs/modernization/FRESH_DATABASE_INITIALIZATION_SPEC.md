# Fresh Phase 1–5 Database Initialization Specification

## Status
Implementation specification. This document does not authorize clearing, resetting, or migrating any live spreadsheet.

## Objective
Provision a genuinely fresh PMO database that retains the complete Phase 1–5 application architecture and modules, including all approved Phase 4 and Phase 5 additions before the final schema is frozen while containing no inherited project execution data or historical operational transactions. The final schema must reflect the completed Phase 1–5 architecture; Phase 4 and Phase 5 additions must be incorporated before the initializer is finalized.

The initializer is separate from the additive `runPMSecurityMigration()` function. It must not repurpose or weaken that migration.

## Required safety model
- Provision a new, dedicated, container-bound Google Spreadsheet. Do not clear or repurpose the user's existing database.
- The initializer must fail closed if the target spreadsheet contains non-empty business data, unexpected tabs, or an existing initialization marker.
- It must be explicit, owner-run, and idempotent only after a verified successful initialization. A repeat run must report the existing initialized state and must not erase or reseed user data.
- Do not create a Drive backup as a substitute for the empty-target check. The target is new and the existing source database remains untouched.
- No automatic production deployment, web-app deployment, or modification of the existing live spreadsheet.
- No paid services, paid APIs, or billing activation. Use native Apps Script and Sheets services only.

## Architecture to retain
- Preserve every canonical database module and schema required by the combined Phase 1–5 source, including authentication/RBAC, projects, WBS and scheduling, progress, reports, portfolio controls, risks/issues, milestones/deliverables/permits, repository links, workload, approvals, procurement, financial monitoring, calendars, change management, meetings/actions, document control, quality, EVM, change-set journal, audit, and system settings.
- Preserve the execution hierarchy: Project > Main WBS > Activity > Sub-Activity > Task.
- Retain `Sub_WBS` only as a legacy compatibility/archive table where required by the source; it is not an active hierarchy level and must not be populated with migrated historical records.
- Preserve all module names, field names, identifiers, and source contracts. Do not silently rename, omit, or consolidate tabs as part of initialization.

## Initial data state
- Zero Projects, Main WBS records, Activities, Sub-Activities, Tasks, dependencies, baselines, and project assignments.
- Zero project-specific financial, EVM, procurement, quality, governance, change, meeting, action, document, risk, issue, milestone, deliverable, permit, workload, progress, and weekly-report records.
- Zero inherited audit events, sessions, credentials, user accounts, or trusted-admin sheet records.
- Seed only the minimum non-transactional system configuration and role-permission matrix required for the application to operate.
- Establish the first Administrator through the existing trusted owner-controlled bootstrap flow; never infer administrator identity from sheet data or an editable email field.
- No fake/demo project, transaction, or history rows.

## Schema source of truth
The current approved application source and its explicit data contracts are authoritative for the database schema. Google Sheets is the persistence layer and must be provisioned or upgraded to satisfy those contracts; source code must not be weakened merely to accommodate undocumented legacy headers. Define each required sheet and its exact ordered headers in one source-controlled canonical schema manifest, then have initialization, compatibility checks, and migrations consume that manifest rather than maintaining competing header definitions. Derive fields from actual source reads, writes, API payloads, validations, and tests. Do not invent fields or retain obsolete legacy fields without a demonstrated compatibility requirement. The manifest remains non-authoritative until every required table has been reconciled against the current source and validated by automated tests.

## Required implementation behavior
1. Preflight target spreadsheet identity, emptiness, ownership/context, required Apps Script scopes, and absence of an initialization marker.
2. Validate the full schema manifest before the first write.
3. Create every required tab with its exact ordered header row; do not modify the source/live spreadsheet.
4. Seed only required static role-permission and system-setting defaults, with deterministic IDs and duplicate protection.
5. Leave all operational tables with headers only.
6. Set an initialization/version marker only after all schema and seed checks pass.
7. On failure, report exactly which steps completed. Do not attempt unsafe partial deletion or pretend rollback succeeded; provide a safe retry/recovery path.
8. Run post-initialization assertions: required tabs present, headers match, no unexpected business records, no inherited operational history, required static configuration present, first-admin bootstrap pending/verified as appropriate.
9. Provide a read-only audit function that reports tab names, row counts, header hashes, and record counts without exposing credentials or personal data.

## Test requirements
- Unit tests for empty-target guard, populated-target refusal, repeat-run safety, schema completeness, header order, static seed idempotency, and failure-state reporting.
- Static/source tests proving the initializer never calls the destructive Start Fresh/reset routine and never targets a hard-coded production spreadsheet ID.
- Runtime acceptance on a disposable, newly created test spreadsheet before any real rollout.
- The existing Phase 3 migration must remain additive and separate.

## Acceptance criteria
A fresh database is accepted only when all Phase 1–5 canonical modules and headers are present, only approved static configuration is seeded, all operational/history tables contain zero records, first Administrator setup is securely controlled, and the source-level tests pass. Live Apps Script execution and Google Sheets runtime acceptance must be reported separately from source-level CI.

## WebApp-to-database binding requirement

A header-only spreadsheet created with `SpreadsheetApp.create()` is not, by itself, a runnable PMS installation. The current `getMasterSpreadsheet_()` resolves the database using `SpreadsheetApp.getActiveSpreadsheet()`, and the existing WebApp deployment belongs to the current container-bound Apps Script project. Therefore, fresh-database provisioning must explicitly solve how the same approved application source and WebApp will use the new spreadsheet.

Before implementing the final initializer or declaring a fresh database ready, choose and test one supported binding strategy:

1. A verified copy/provisioning flow that preserves or creates the required container-bound Apps Script association and WebApp deployment; or
2. A controlled, owner-managed database binding configuration (for example, a validated Script Property) that makes the existing Apps Script project resolve the explicitly selected database spreadsheet, with strict identity checks and a documented rollback to the previous target.

Do not assume that creating a spreadsheet with `SpreadsheetApp.create()` automatically binds the existing Apps Script project to it. The initializer must report the new spreadsheet ID/URL and its binding state. The WebApp must not silently switch databases as a side effect of creating a template. Test the chosen binding strategy on a disposable spreadsheet before any cutover. The current template-copy function is header-only and does not establish this binding.

## Integration with existing PMO Database Tools
The existing Administrator-only Database & Template Import / Export modal in `index.html` already exposes:
- Create Database Copy (`apiCreateDatabaseBackupCopy`)
- Create Blank Template (`apiCreateDatabaseTemplateCopy`)
- Import from Google Sheets (`apiImportDatabaseFromGoogleSheet`)
- Start Fresh Database (`apiStartFreshDatabase`)

The fresh-install implementation should extend this existing interface, not introduce a competing database-tools screen.

### Findings and required corrections
- `apiCreateDatabaseTemplateCopy()` creates a new spreadsheet and copies headers only from tabs that already exist in the current source spreadsheet. It skips missing tabs and does not independently establish the complete canonical Phase 1–5 schema. Therefore it is not a reliable full fresh-install generator when the source database is incomplete or outdated.
- `apiStartFreshDatabase()` clears a defined set of operational tabs, but intentionally preserves Users, Auth_Credentials, Auth_Sessions, Role_Permissions, System_Settings, and Audit_Logs. It therefore does not satisfy a clean-install requirement that excludes inherited accounts and operational history.
- The reset list must be audited against every Phase 1–5 operational/history table, including later-phase additions present in the current code, before it can be described as clearing all historical transactions.
- The existing UI's wording must distinguish (a) reset current database, (b) create a new clean Phase 1–5 database, and (c) create a header-only template. These are different actions and must not be conflated.

### Intended UI behavior
Add a distinct Administrator-only action, e.g. **Create Fresh Phase 1–5 Database**, alongside existing backup/template/import/reset options. It must create a separate spreadsheet and must never clear or replace the currently connected database. The new database should be initialized from a complete source-controlled schema manifest, seed only approved static configuration, and leave all operational/history tables empty. Return the new spreadsheet URL and a machine-readable initialization report. Do not automatically switch the live app's database pointer; any later cutover is a separate controlled action.

Keep the existing Start Fresh action available but accurately label its preserved data and its scope. Do not silently change its semantics as part of the new initializer.

## Phase scheduling and final target clarification
This specification is a forward-looking design record, not authorization to provision a database immediately. The final clean installation target is the **current approved application architecture**, including all modules and changes that are accepted into the active release branch. Schema work is source-prioritized: whenever an approved source change introduces or changes persisted fields, update the canonical manifest and migration/initializer tests in the same change set. Do not defer all schema alignment until Phase 5 if the source contract is already established. The final fresh-database initializer must be based on the complete, tested manifest for the release being prepared.

The intended final action belongs in the existing PMO Database Tools interface and creates a separate spreadsheet. It must not clear or automatically replace the currently connected database. The existing in-place Start Fresh operation remains separate and retains its documented preservation behavior. See the Phase 5 completion / clean database release gate in `docs/modernization/ROADMAP.md`.


## Phase 4 schema inventory carry-forward

The current source-controlled inventory is docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json. It enumerates every current DB_CONFIG.TABS entry plus the auxiliary Escalations, PMO_Snapshots, and Client_Presentations sheets, and records ordered headers where they are explicitly defined in source.

**The manifest is intentionally marked DRAFT_INCOMPLETE and is not authorized as a fresh-database initializer.** Several Phase 1/2 legacy tabs are referenced by current APIs but do not have a complete ordered base-header declaration in the repository. Their exact headers must be recovered from approved Phase 1/2 schema evidence and reconciled before a new database is created. Do not infer or invent legacy headers, and do not run a schema initializer against the existing live database.

Phase 5 must finalize the manifest, validate every tab and ordered header array, add all Phase 4/5 tables, and make the fresh initializer consume the finalized manifest rather than duplicating schema definitions across migration functions.
