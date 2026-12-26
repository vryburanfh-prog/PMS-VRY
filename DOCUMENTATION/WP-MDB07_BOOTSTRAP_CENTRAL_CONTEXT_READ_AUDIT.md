# WP-MDB07 Bootstrap CENTRAL Context Read Audit

**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetBootstrapData()`  
**UI caller:** `SOURCE_CODE/index.html` — `initApp()`  
**Decision:** ALREADY CENTRAL-CONTEXT-BOUND — no conversion or source change required.

## 1. Authentication and request context

The endpoint first calls `getCurrentUserContext_()`. On an uncached request, `getCurrentUserContextUncached_()` resolves the configured CENTRAL database, authenticates the active Google identity or bearer session through `getPmsCentralAuthenticatedUserContext_()`, and establishes the branded request-scoped CENTRAL/principal context.

The authenticated context reader obtains Users, Auth_Sessions (for bearer-token authentication), Role_Permissions and Project_Assignments through `getPmsContextTableRecords_()`. Missing required identity, session, permission or assignment sources are errors; the context is not constructed from an empty fallback list. The bootstrap endpoint then reuses `getOrCreatePmsCentralRequestContext_().centralContext`.

This endpoint does not open or inspect a PROJECT database and does not use the active spreadsheet as a business-data source.

## 2. Data ownership and exposure

| Response section | Source | Boundary |
|---|---|---|
| `context` / permissions / page access / assignment scope | Authenticated CENTRAL principal context | Derived from CENTRAL Users, Auth_Sessions (password/OAuth session path), Role_Permissions and Project_Assignments |
| `settings` | CENTRAL System_Settings | Explicit browser allowlist contains only `enable_financial_module`; the full settings table is not serialized |
| `users` | CENTRAL Users, Project_Assignments and Auth_Credentials | Returned only when the authenticated context has `Users_Admin.view` |

The optional user list is redacted to User_ID, Email, Full_Name, Position, Department, Department_Or_Team, Role_Name, Role_ID, active assigned Project_IDs, a boolean `Has_Password_Login`, Is_Active, Created_At and Updated_At. It does not return password salts, password hashes, bearer tokens or credential/session rows. Auth_Credentials are used only to derive the password-login boolean.

## 3. UI caller behavior

The `initApp()` bootstrap callback:
- rejects unsuccessful authentication and returns to the login panel;
- stores the scoped context and allowlisted settings;
- applies role navigation and admin-user visibility;
- renders the permission matrix from the returned permission map;
- checks a request sequence, explicit-signout state and auth-token continuity before accepting a delayed callback; and
- starts the existing refresh flow only after successful bootstrap.

No client-supplied database ID is accepted. The UI invokes `apiGetBootstrapData()` without a Project_ID; the service is intentionally CENTRAL-only.

## 4. Decision and boundaries

**No conversion is needed.** The endpoint already reads its required CENTRAL tables through typed context readers and does not mix PROJECT-owned business tables into bootstrap. Do not force a PROJECT resolver into this service: PROJECT selection belongs to later project-scoped requests after the authenticated shell is initialized.

The older `buildAuthenticatedUserContext_()` helper elsewhere in Security.gs contains legacy generic readers, but the current bootstrap authentication path examined here uses `getCurrentUserContextUncached_()` and `getPmsCentralAuthenticatedUserContext_()`. Do not globally rewrite that helper as part of this endpoint audit; audit its callers separately before any change.

## 5. Verification and next action

- Static source and UI inspection only; no tests were run for this audit.
- No source, UI, permission, schema or test files were changed.
- No Apps Script runtime, browser, Script Properties, Sheets/Drive, migration, merge, deployment, trigger or cutover operation occurred.

**Next:** continue one endpoint at a time. Audit the remaining bounded read services and their actual callers; keep the Executive Dashboard, Team Workload and Alert Thresholds portfolio aggregations deferred pending accepted cross-Project employee identity and source provenance contracts. Treat operational Script Properties diagnostics separately from CENTRAL/PROJECT table reads.
