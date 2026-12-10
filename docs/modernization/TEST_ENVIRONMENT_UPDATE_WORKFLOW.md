# Controlled Test Environment Update Workflow

**Status:** Phase 4 test-release operating procedure. This document does not authorize production deployment, destructive reset, or fresh-database initialization.

## Objective and application architecture

PMS-VRY has one Google Apps Script project. The project is container-bound to its Google Sheets host and is opened through **Google Sheets → Extensions → Apps Script**. The WebApp URL is a deployment of that same Apps Script project; it is not a separately maintained application source.

The authoritative flow is:

1. Maintain and validate the Apps Script source in the active GitHub branch.
2. Synchronize the complete Apps Script source to the designated TEST Apps Script project.
3. Reconcile the TEST spreadsheet schema against the source-defined database schema.
4. Verify which spreadsheet the WebApp execution context will actually open.
5. Create/update the TEST WebApp deployment from the synchronized Apps Script project.
6. Run live runtime and browser acceptance against that deployment and its verified TEST spreadsheet.

The Apps Script source defines database tables, ordered headers, APIs, and business rules. Google Sheets is the data store and must adapt to the source-defined schema through controlled initialization or migration. The WebApp uses the same Apps Script project and APIs; it must not carry a separate schema or business-logic implementation.

**Deployment distinction:** Editing or pushing source files into an Apps Script project does not, by itself, publish a new version to an existing WebApp deployment. After source synchronization and database verification, the TEST WebApp deployment must be explicitly updated or a new version deployed. Production remains separate.

## Current source synchronization automation

The existing manual GitHub Actions workflow is:

`.github/workflows/push-phase3-to-integration-test.yml`

Despite its historical filename, it is the Phase 4 integration-test source push. It:
- accepts only `pms-modernization/phase4-integration-workflow`;
- requires explicit TEST-target confirmation;
- requires the TEST Script ID, TEST Spreadsheet ID, and clasp credentials as repository secrets;
- clones and verifies the configured Apps Script project identity;
- overlays the root-level `.gs` and `.html` files while preserving the cloned TEST project's manifest and script identity;
- pushes source and pulls it back for content comparison.

This workflow synchronizes source only. It does **not** reconcile or migrate Google Sheets data, publish a WebApp deployment, or perform runtime acceptance. A successful source sync is not evidence that the database or deployed WebApp is updated.

**Execution-identity preflight:** before pushing, the workflow reads the cloned TEST project's existing `appsscript.json` and requires `webapp.executeAs = USER_ACCESSING`. It fails closed when the TEST manifest is unset or uses a different mode; it does not rewrite the manifest or deploy a WebApp. Under this original model, the accessing Google user authorizes the Apps Script services and must have Editor access to the explicitly configured TEST spreadsheet. The application's Google and password login flows separately establish an app-managed session token; authenticated API calls use that token for PMS user identity and permissions. Real Google sign-in, password login, session identity, audit actor identity, and trigger behavior still require TEST runtime validation.

The workflow must use one complete branch snapshot. Do not mix files from different branches, commits, ZIP archives, or earlier handovers. Include every root-level Apps Script `.gs` and `.html` file required by the project, not only a selected subset. Preserve the TEST project's identity and verify the manifest intentionally rather than copying an unrelated project manifest.

## Source-first database reconciliation

The source-derived manifest is `docs/modernization/PHASE1_5_DATABASE_SCHEMA_MANIFEST.json`, with a runtime projection in `DatabaseSchemaManifest.gs`. The fresh schema inventory defines 47 required tabs and ordered headers: 44 `DB_CONFIG.TABS` tabs plus 3 auxiliary tabs. There are zero optional compatibility tabs, and no `Sub_WBS` table or `Sub_WBS_ID` / `Related_Sub_WBS_ID` columns.

The manifest is `SOURCE_SCHEMA_APPROVED` and `authoritativeForFreshInitialization=true`: 47 required ordered-header tables, zero optional compatibility tabs, zero retired Sub-WBS fields. The former 18 gaps have source-derived contracts, and automated source/header parity, DB_CONFIG inventory, auxiliary-table, and migration-header checks pass. `liveDatabaseMutationAuthorized` remains false; this permits only guarded creation of a separate fresh database and does not authorize binding, repointing, or modifying any existing database.

Reconciliation rules:
- Treat Apps Script source and its persisted-data contracts as authoritative.
- Compare actual TEST spreadsheet tabs and ordered headers against the source-derived manifest.
- Add missing tabs/headers through a reviewed, idempotent schema migration.
- Handle renamed, obsolete, or reordered fields through an explicit data-preserving migration; never silently delete populated columns or tabs.
- Preserve existing records unless a separately approved migration defines a transformation.
- Verify schema version, tab inventory, ordered headers, row counts, and migration report after execution.
- Do not create compatibility tabs or undocumented legacy headers; the approved manifest has no optional compatibility tables.
- Never use `apiStartFreshDatabase` as a schema migration or fresh initializer.

### Fresh database initialization gate

`FreshDatabaseInitializer.gs` contains a guarded initializer that:
- validates the 47 required source-derived table definitions and their ordered headers, with 44 DB_CONFIG tabs and 3 auxiliary tabs;
- creates tabs only in a newly created, blank spreadsheet;
- seeds only the default `Role_Permissions` matrix (7 roles × 27 modules = 189 rows);
- leaves Users, System_Settings, audit history, project calendars, and operational data empty;
- verifies tab inventory, header order, row counts, and frozen header rows;
- does not set `PM_DATABASE_SPREADSHEET_ID` or bind the WebApp automatically.

The schema-approved initializer and owner-only first-Administrator bootstrap are implemented and covered by Node/VM tests, but neither has been run against Google Sheets. They create a separate spreadsheet and do not bind or repoint the WebApp. TEST execution identity, WebApp database binding, TEST deployment, and live acceptance remain separate gates. Do not modify the currently bound or production database.

### Read-only TEST spreadsheet audit

Before initialization or binding, the owner can run `auditPmsDatabaseSchemaReadOnly_` from the Apps Script editor. Set Script Properties `PM_DATABASE_BINDING_OWNER_EMAIL` to the verified owner email and `PM_TEST_DATABASE_SPREADSHEET_ID` to the explicit isolated TEST spreadsheet ID. These properties do not bind the WebApp database. Run the function with no arguments; it opens only the TEST ID, verifies Drive ownership, and reports all 47 tab names, ordered-header hashes, and row counts. It performs no writes and does not expose cell values, user records, credentials, or spreadsheet names. Record the returned report before any schema initialization, Administrator bootstrap, or database-binding step.

## WebApp database binding

A container-bound Apps Script project and its WebApp deployment are related, but execution context matters. Opening the script from Sheets → Extensions establishes the container relationship for editor/menu workflows. It does not prove that `SpreadsheetApp.getActiveSpreadsheet()` will return the intended database during a WebApp request.

The current `getMasterSpreadsheet_()` resolver:
- uses an explicit `PM_DATABASE_SPREADSHEET_ID` when configured;
- opens only that spreadsheet ID under the accessing user's Apps Script identity;
- does not apply `PM_DATABASE_BINDING_OWNER_EMAIL` as a visitor access gate; owner-only setup, schema-audit, and first-Administrator functions retain their own owner checks;
- fails closed on an invalid ID, inaccessible spreadsheet, or returned-ID mismatch;
- uses the active-container spreadsheet only as a fallback for editor/menu/sidebar/trigger contexts;
- fails clearly in WebApp context when no explicit database binding is configured.

The TEST WebApp must retain the original `USER_ACCESSING` execution mode. The source-sync workflow verifies this mode before pushing source and refuses a different or unset mode; it does not rewrite the manifest or publish a deployment. It also prints the TEST manifest's WebApp access mode and explicit `oauthScopes` (or reports that scopes are auto-detected), without exposing credentials. With `USER_ACCESSING`, each accessing Google account must be granted the required Apps Script scopes and have Editor access to the configured TEST spreadsheet. This is distinct from PMS application authentication: Google sign-in and username/password login continue to create and validate the app-managed PMS session. Verify the actual WebApp URL and spreadsheet ID used by requests.

## OAuth authorization diagnosis

With `USER_ACCESSING`, every accessing Google account must authorize the scopes required by the Apps Script project. Apps Script derives scopes by scanning project code unless an explicit `oauthScopes` array is present. The source includes `SpreadsheetApp` and `DriveApp` operations for database access, backup, import, and maintenance, so do not remove the Sheets or Drive scopes without auditing and redesigning those operations.

For a Google `403: access_denied`, verify the exact account shown in the authorization request and inspect the complete error page text. Google lists Testing-mode allowlist omissions, account-type restrictions, and Workspace administrator restrictions among possible causes. An External consent screen set to **In production** is not the same as an OAuth client verified by Google; publishing status alone does not prove verification. Apps Script projects requesting sensitive scopes can still show an unverified-app authorization flow to Gmail users, including the Gmail account that published the app. See [Google Account sign-in error guidance](https://support.google.com/accounts/answer/16668185) and [Apps Script OAuth client verification](https://developers.google.com/apps-script/guides/client-verification).

The scope list must be evaluated, not reduced blindly. In particular, `https://www.googleapis.com/auth/spreadsheets` is classified as sensitive, while `https://www.googleapis.com/auth/drive` is classified as restricted by Google's API scope guidance. The current source uses Drive operations for ownership checks, backup copies, and database maintenance. Restricted-scope verification rules and exceptions depend on the app's actual use case; a personal-use exception may apply, but the consent-screen status and the exact failure still need to be checked. See [Sheets scope classifications](https://developers.google.com/workspace/sheets/api/scopes) and [Drive scope classifications](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).

Do not create a new Cloud project or remove scopes speculatively. First inspect the scope list emitted by the TEST source-sync preflight, compare it with Apps Script Project OAuth Scopes and the actual TEST OAuth consent-screen state, and distinguish `access_denied` from `rate_limit_exceeded` (Google documents the latter as an authorization-rate limit). This Apps Script authorization step is separate from PMS username/password and Google Identity Services login.

## Controlled TEST execution sequence

1. Confirm the active branch and exact commit SHA.
2. Confirm the TEST Apps Script project ID and designated TEST spreadsheet ID.
3. Synchronize the complete Apps Script source and pull it back for exact content comparison.
4. Run a read-only target check to prove the TEST project and TEST spreadsheet identities.
5. Compare TEST tabs and ordered headers against the source manifest.
6. Select the exact additive migration or fresh-initialization operation. Record its version, affected tabs/columns, row-preservation behavior, and recovery procedure.
7. Create and verify a recoverable backup when required.
8. Execute only the approved operation against the TEST spreadsheet; capture its structured result.
9. Verify schema, headers, preserved values, row counts, and migration-specific invariants.
10. Verify the WebApp database binding and execution identity.
11. Record the current TEST deployment/version, then explicitly update or create the TEST WebApp deployment.
12. Verify the returned deployment/version details and WebApp URL.
13. Run sign-in, role/access, core module, database read/write, denied-access, and browser smoke tests.
14. Record defects against the same active branch and repeat affected automated and live tests.

Stop on any target-identity mismatch, incomplete schema, missing trusted Administrator, failed backup, failed migration, or unexpected data change. Do not improvise destructive rollback by deleting tabs or columns.

## Acceptance record

For every TEST update, record:
- branch and commit SHA;
- TEST Script ID and Spreadsheet ID (never print credentials or tokens);
- source push and pull-back verification result;
- schema manifest version and before/after tab/header verification;
- migration name/version, backup reference, structured report, and preserved-data checks, or an explicit statement that no migration ran;
- WebApp execution mode, verified database-binding outcome, deployment/version, and URL;
- runtime/browser test results and unresolved defects.

## Cost and safety boundary

Use existing GitHub Actions and native Apps Script, Google Sheets, and Drive capabilities. Do not introduce paid runners, paid APIs, subscriptions, or external database services. Respect free quotas and Drive storage limits. Never print clasp credentials, tokens, password hashes, or sensitive user records in workflow logs.

Never modify production Apps Script, production deployment, or production spreadsheet as part of this TEST workflow.

## Implementation status

- [x] Single Apps Script project / bound spreadsheet / WebApp relationship documented.
- [x] Manual TEST-only source push workflow identified.
- [x] Branch/target confirmation and source pull-back verification documented.
- [x] Source-first schema reconciliation rules documented.
- [x] Separate source sync, database operation, and WebApp deployment gates documented.
- [x] Owner-run read-only database schema audit implementation (`auditPmsDatabaseSchemaReadOnly_`); source tests cover owner identity, explicit target ID, Drive ownership, all 47 tabs, ordered headers, row counts, and header hashes.
- [ ] Execute the read-only schema audit against the isolated TEST spreadsheet and record the result.
- [ ] Automated TEST spreadsheet identity/read-only preflight in the source-sync workflow.
- [x] Complete whole-schema approval and parity validation.
- [x] Owner-only first-Administrator bootstrap implementation and source-level regression tests (not yet executed against Google Sheets).
- [x] First-Administrator bootstrap verifies the complete manifest tab inventory and ordered headers, and refuses any nonempty non-Role_Permissions table.
- [x] TEST source-sync workflow fails closed unless the cloned TEST manifest uses `USER_ACCESSING`.
- [ ] Disposable-TEST runtime validation of WebApp execution identity and database binding.
- [ ] Approved schema initialization/migration and structured result verification.
- [ ] Controlled TEST WebApp version/deployment step.
- [ ] End-to-end runtime/browser acceptance automation.

Unchecked items are implementation or acceptance work, not delivered capabilities. No spreadsheet, Apps Script project, or WebApp deployment is modified merely by documenting this procedure.
