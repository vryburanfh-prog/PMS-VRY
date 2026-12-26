# WP-MDB07 — CENTRAL Bootstrap Display-Data Read Ownership

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source:** `SOURCE_CODE/Code.gs` — `apiGetBootstrapData()`  
**Regression:** `tests/multi_database_bootstrap_central_read_service.test.js`

## 1. Purpose

Complete the read-ownership boundary for the authenticated bootstrap payload. The current-user principal already comes from the trusted CENTRAL request context, but three CENTRAL-owned display-data tables had still been read through legacy generic table helpers.

This bounded increment converts only the reads inside `apiGetBootstrapData()`. It does not redirect any generic table/cache helper, convert other endpoints, modify the browser caller or change the response contract.

## 2. CENTRAL-owned tables

The accepted CENTRAL V2 role manifest includes:
- `System_Settings`
- `Users`
- `Project_Assignments`
- `Auth_Credentials`

The endpoint now obtains the existing request-scoped CENTRAL context once:

`globalThis.getOrCreatePmsCentralRequestContext_().centralContext`

It then reads:
- `System_Settings` through `getPmsContextTableRecords_(centralAuthContext, DB_CONFIG.TABS.SYSTEM_SETTINGS)`;
- and, only when `ctx.permissions.Users_Admin.view` is true, `Users`, `Project_Assignments` and `Auth_Credentials` through the same context reader.

This preserves the dispatcher-created principal and avoids a second CENTRAL spreadsheet open/authentication read inside a normal authenticated RPC invocation.

## 3. Preserved behavior

The endpoint retains:
- the current unauthenticated response shape and early return;
- the `enable_financial_module` client-visible setting allowlist (no full System_Settings serialization);
- the authenticated context, role, global-viewer and assigned-project scope fields;
- conditional User Admin bootstrap data only when `Users_Admin.view` is true;
- the existing assignment active-status/active-flag filtering and User_ID grouping;
- password-login availability derived from active CENTRAL Auth_Credentials;
- the existing redacted user object fields, omitting password hashes, salts, tokens and unrelated internal properties;
- the response keys `success`, `context`, `scope`, `settings` and `users`.

No UI caller, schema/header, role permission or authentication lifecycle was changed in this increment.

## 4. Failure behavior

All four owned-table reads use the explicit CENTRAL context reader. A missing/unavailable/incompatible CENTRAL table propagates the error and does not fall back to `getTableRecords_`, `getCachedTableRecords_` or the active spreadsheet. This is fail-closed storage selection, not a successful empty-list substitution.

The `Users`, `Project_Assignments` and `Auth_Credentials` reads are not issued when the authenticated principal lacks `Users_Admin.view`.

## 5. Regression evidence

Five tests pass in `tests/multi_database_bootstrap_central_read_service.test.js`:
1. One request context is reused and every CENTRAL-owned table is read through it.
2. Without `Users_Admin.view`, the endpoint reads only System_Settings and returns an empty users list.
3. An unauthenticated request returns before creating/reading a CENTRAL context.
4. A CENTRAL assignment-table outage propagates and does not fall back.
5. Source inspection confirms all four CENTRAL table constants are read through the explicit context reader and no generic readers remain in this endpoint.

The existing response shape and privacy filtering are asserted by the behavioral test.

## 6. Remaining boundary

This conversion does not mean all bootstrap or application data is globally multi-database complete. The bootstrap method intentionally reads only CENTRAL-owned display/auth tables. Project-domain data remains in its project-owned context paths. Other unconverted endpoints continue to use their current explicit/legacy storage methods until individually audited.

The import-preview public alias identified by the 06C allowlist inventory remains a separate compatibility decision. No generic reader was redirected.

## 7. Verification limits

The focused suite passed 5/5 in the isolated shared-global compatibility harness with mocked Node/Apps Script services. This is not native Node test-runner, deployed Apps Script or browser evidence. No live Script Property, Sheet, Drive file, user, credential, permission, trigger, email, snapshot, migration, merge, deployment or cutover operation occurred.
