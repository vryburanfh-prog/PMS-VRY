# Fresh Phase 1–5 Database Initialization Specification

## Status
**Source schema:** `SOURCE_SCHEMA_APPROVED` for guarded creation of a separate fresh database. **Execution status:** not initialized. This document does not authorize clearing, resetting, binding, repointing, or migrating any existing/live spreadsheet.

## Objective
Provision a genuinely fresh PMO database that retains the complete Phase 1–5 application architecture and modules, including all approved Phase 4 and Phase 5 additions before the final schema is frozen while containing no inherited project execution data or historical operational transactions. The final schema reflects the completed source-first Phase 1–5 architecture, including the Main-WBS-only hierarchy and all approved Phase 4/5 additions.

The initializer creates 47 source-defined tabs: 44 `DB_CONFIG.TABS` tabs and 3 auxiliary tabs. There are zero optional compatibility tabs. The initializer is separate from the additive `runPMSecurityMigration()` function and must not repurpose or weaken that migration.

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
- Do not create a `Sub_WBS` table or any `Sub_WBS_ID` / `Related_Sub_WBS_ID` columns. The active hierarchy is Project → Main WBS → Activity → Sub-Activity → Task; every Activity references its Main WBS directly.
- Preserve all module names, field names, identifiers, and source contracts. Do not silently rename, omit, or consolidate tabs as part of initialization.

## Initial data state
- Zero Projects, Main WBS records, Activities, Sub-Activities, Tasks, dependencies, baselines, and project assignments. No legacy Sub-WBS table or foreign-key columns are provisioned.
- Zero project-specific financial, EVM, procurement, quality, governance, change, meeting, action, document, risk, issue, milestone, deliverable, permit, workload, progress, and weekly-report records.
- Zero inherited audit events, sessions, credentials, user accounts, or trusted-admin sheet records.
- Seed only the minimum non-transactional system configuration and role-permission matrix required for the application to operate.
- Establish the first Administrator through the existing trusted owner-controlled bootstrap flow; never infer administrator identity from sheet data or an editable email field.
- No fake/demo project, transaction, or history rows.

## Schema source of truth
The current approved application source and its explicit data contracts are authoritative for the database schema. Google Sheets is the persistence layer and must be provisioned or upgraded to satisfy those contracts; source code must not be weakened merely to accommodate undocumented legacy headers. Define each required sheet and its exact ordered headers in one source-controlled canonical schema manifest, then have initialization, compatibility checks, and migrations consume that manifest rather than maintaining competing header definitions. Derive fields from actual source reads, writes, API payloads, validations, and tests. Do not invent fields or retain obsolete legacy fields without a demonstrated compatibility requirement. The manifest is authoritative for separate fresh-database schema creation after the 2026-12-09 source/header parity approval. This schema approval does not authorize binding, repointing, migration, or modification of an existing or production database.

## Required implementation behavior
1. Preflight target spreadsheet identity, emptiness, ownership/context, required Apps Script scopes, and absence of an initialization marker.
2. Validate the full schema manifest before the first write.
3. Create every required tab with its exact ordered header row; do not modify the source/live spreadsheet.
4. Seed only required static role-permission and system-setting defaults, with deterministic IDs and duplicate protection.
5. Leave all operational tables with headers only.
6. Set an initialization/version marker only after all schema and seed checks pass.
7. On failure, report exactly which steps completed. Do not attempt unsafe partial deletion or pretend rollback succeeded; provide a safe retry/recovery path.
8. Run post-initialization assertions: required tabs present, headers match, no unexpected business records, no inherited operational history, required static configuration present, first-admin bootstrap pending/verified as appropriate.
9. Provide a read-only audit function that reports tab names, row counts, header hashes, and record counts without exposing credentials or personal data. Implemented as `auditPmsDatabaseSchemaReadOnly_(spreadsheetId)` in `DatabaseSchemaAudit.gs`; it requires the configured owner, verifies the explicit target's Drive owner, and does not write or bind the spreadsheet. For an Apps Script editor run without arguments, set `PM_DATABASE_BINDING_OWNER_EMAIL` and `PM_TEST_DATABASE_SPREADSHEET_ID` Script Properties, then run `auditPmsDatabaseSchemaReadOnly_`.

## Test requirements
- Unit tests for empty-target guard, populated-target refusal, repeat-run safety, schema completeness, header order, static seed idempotency, and failure-state reporting.
- Static/source tests proving the initializer never calls the destructive Start Fresh/reset routine and never targets a hard-coded production spreadsheet ID.
- Read-only audit tests for all 47 canonical tabs, ordered-header hashes, missing/unexpected tabs, owner/target identity, and non-disclosure of personal or credential records.
- Runtime acceptance on a disposable, newly created test spreadsheet before any real rollout.
- The existing Phase 3 migration must remain additive and separate.

## Acceptance criteria
A fresh database is accepted only when all Phase 1–5 canonical modules and headers are present, only approved static configuration is seeded, all operational/history tables contain zero records, first Administrator setup is securely controlled, and the source-level tests pass. Live Apps Script execution and Google Sheets runtime acceptance must be reported separately from source-level CI.

## WebApp-to-database binding requirement

A header-only spreadsheet created with `SpreadsheetApp.create()` is not, by itself, a runnable PMS installation. The current `getMasterSpreadsheet_()` originally resolved the database through `SpreadsheetApp.getActiveSpreadsheet()`. Google Apps Script documentation states that the bound-container active-spreadsheet methods are not available when a bound script runs as a WebApp. A copied container or a new standalone spreadsheet therefore does not, by itself, solve WebApp database access. The WebApp must use an explicit, validated database target.

### Preferred candidate — owner-executed WebApp with explicit database binding

The active branch now has a fail-closed resolver candidate using two owner-managed Script Properties:

- `PM_DATABASE_SPREADSHEET_ID` — exact database spreadsheet ID.
- `PM_DATABASE_BINDING_OWNER_EMAIL` — expected effective/deploying account.

When the explicit ID is present, `getMasterSpreadsheet_()` verifies the ID format, verifies that `Session.getEffectiveUser().getEmail()` matches the configured owner, opens that exact spreadsheet with `SpreadsheetApp.openById()`, and verifies the returned spreadsheet ID. An invalid ID, owner mismatch, open failure, or identity mismatch throws an error; it never silently falls back to the container spreadsheet. If no explicit ID is configured, the active-container fallback remains available only in editor/menu/sidebar/trigger contexts; WebApp execution fails with a clear binding instruction.

**These Script Properties are not set, and the WebApp execution mode has not been changed.** The Apps Script manifest previously supplied for this project uses `USER_ACCESSING`. Under that mode, a property-based `openById()` database would run under each accessing user's identity; each user would need direct access to the backend spreadsheet. That would expose the raw database and bypass the intended app-only access boundary. Do not configure the database ID under `USER_ACCESSING` for a multi-user deployment.

The candidate architecture is to deploy the WebApp as `USER_DEPLOYING` (the trusted owner) while retaining application-level user identity through the existing token-based authentication flow. The current browser client routes API calls through `PMS_SERVER_RUN` → `apiDispatchV2` → `apiDispatch`, passing a session token. Google sign-in validates the Google ID token and creates an app session; password sign-in also creates an app session. Authenticated API calls resolve the user from that session token rather than substituting the script owner identity. The no-token `Session.getActiveUser()` path remains for unauthenticated detection/editor contexts and must be covered by tests.

The TEST project must be prepared for this candidate before source synchronization:
1. Set the isolated TEST Apps Script project's manifest to `webapp.executeAs = USER_DEPLOYING`. This changes TEST project configuration only; it does not publish or replace an existing WebApp deployment. The source-sync workflow now checks this field and refuses to push if it is unset or still `USER_ACCESSING`.
2. Synchronize the approved Phase 4 source to the verified TEST Script ID and pull it back for exact content comparison.
3. Create or update a TEST WebApp deployment as `USER_DEPLOYING` only after source synchronization and the TEST database target are verified.
4. Validate Google OAuth login and non-Google/password login under `USER_DEPLOYING`.
5. Validate session-token propagation, expiry, logout, role checks, project assignment checks, and audit actor identity across every API wrapper.
6. Validate owner-only initialization of trusted administrators and default role permissions from the Apps Script editor.
7. Validate installable trigger execution and digest/report behavior under the owner identity.
8. Verify backend spreadsheet access remains owner-only; application users are not granted direct access to the database file.
9. Verify a failed binding or rollback restores the previous property values and never points the WebApp at an unverified spreadsheet.

The initializer must create the new spreadsheet and report its ID/URL and `bindingState: "not_bound"`; it must not set the properties or switch the running WebApp automatically. Do not set `PM_DATABASE_SPREADSHEET_ID` or `PM_DATABASE_BINDING_OWNER_EMAIL` until the TEST spreadsheet has been independently verified and the owner explicitly authorizes binding. Binding the new database is a separate cutover action with a recorded previous target and rollback path.

### First Administrator bootstrap requirement

The normal `apiCreateUser()` flow requires an authenticated Administrator, so it cannot create the first user in an empty fresh database. The initializer intentionally leaves `Users` empty and returns `firstAdministratorSetupRequired: true`.

A guarded owner-only implementation now exists in `FreshDatabaseAdminBootstrap.gs`:

- Editor entry point: `initializeFirstAdministrator(databaseSpreadsheetId)`.
- Internal worker: `initializeFirstAdministratorForSpreadsheet_(databaseSpreadsheetId, schemaManifest)`.
- Required Script Properties: `PM_DATABASE_BINDING_OWNER_EMAIL` and one-time `PM_INITIAL_ADMIN_EMAILS` (JSON array or delimited email list).
- Optional `PM_INITIAL_ADMIN_NAMES_JSON` maps normalized email addresses to display names; otherwise the email is used as the initial display name.
- It requires both active and effective user identities to match the configured owner, an explicit spreadsheet ID, a Drive owner match, and the guarded fresh-initializer filename prefix. It refuses to target the currently bound database.
- It verifies the exact complete tab inventory and ordered headers for every manifest table, and requires every non-Role_Permissions table (including all operational, authentication, audit, and system tables) to remain header-only before writing. It also verifies the complete default role-permission matrix.
- It creates active Administrator user rows without password credentials, reads them back, writes and verifies a bootstrap audit event, merges the new emails into the trusted `PM_ADMIN_EMAILS` allowlist, and deletes the one-time bootstrap properties only after success.
- If a write or verification fails, it attempts exact-after-image rollback of inserted audit/user rows and restoration of the previous trusted allowlist. It refuses to delete rows whose contents have changed.
- It does not bind or repoint the WebApp database.

The canonical manifest is now `SOURCE_SCHEMA_APPROVED` and `authoritativeForFreshInitialization=true`; `liveDatabaseMutationAuthorized` remains false. The guarded initializer and first-Administrator bootstrap can create and prepare a separate fresh spreadsheet only when the owner explicitly runs them with the required Script Properties and target checks. Neither helper has been run against any spreadsheet. Automated source-level tests pass; Apps Script owner-context, TEST WebApp binding, and live runtime acceptance remain required.

Do not use `setPMSuperAdminEmails_()` alone as a fresh-database bootstrap: it configures the trusted-email allowlist but does not create the matching Users records. Do not create a password credential for the initial trusted Administrator; subsequent user accounts can be provisioned through the normal Administrator UI.

### Other candidate

A copied spreadsheet with a copied container-bound Apps Script project could be evaluated as a separate application/database pair. However, it still requires its own WebApp deployment, and the copied bound project must not rely on `getActiveSpreadsheet()` from WebApp execution. Copying the container alone is not sufficient.

The current `apiCreateDatabaseTemplateCopy()` creates a standalone spreadsheet and copies available headers; it does not establish this binding. The destructive `apiStartFreshDatabase()` remains out of scope and must not be repurposed as a fresh initializer.

**Current status:** resolver support and static tests are in the active branch; no Script Property has been set, no Apps Script manifest or deployment setting has been changed, no spreadsheet has been created or repointed, and no WebApp has been deployed.

Official references:
- [Container-bound scripts](https://developers.google.com/apps-script/guides/bound)
- [Web Apps and execution identity](https://developers.google.com/apps-script/guides/web)
- [Web App manifest settings](https://developers.google.com/apps-script/manifest/web-app-api-executable)
- [clasp create and parentId](https://developers.google.com/apps-script/guides/clasp)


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

**Superseding 2026-12-09 source-first approval:** the manifest contains 47 required fresh-initialization tables with ordered headers, 44 `DB_CONFIG.TABS` entries, 3 auxiliary tables, and zero optional compatibility tabs. All 18 formerly unresolved required table contracts have source-derived definitions; retired Sub-WBS tables and foreign-key fields are absent. Approval permits only guarded creation of a separate fresh database; it does not authorize changes to the currently bound or production database.

Phase 5 must finalize the manifest, validate every tab and ordered header array, add all Phase 4/5 tables, and make the fresh initializer consume the finalized manifest rather than duplicating schema definitions across migration functions.
