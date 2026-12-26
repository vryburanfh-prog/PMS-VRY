# WP-MDB07-07E — User Administration CENTRAL Read Service

**Status:** Implemented — source / compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetUsersList()`  
**UI callers:** User Administration list refresh and User edit-load paths in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_users_admin_central_read_service.test.js`

## 1. Audit conclusion and bounded scope

The endpoint is a CENTRAL-only User Administration read. All three source tables belong to the accepted CENTRAL V2 role manifest: `Auth_Credentials`, `Project_Assignments` and `Users`. It does not require a PROJECT database resolver or open any PROJECT workbook.

The endpoint already obtained a request-scoped CENTRAL context for Auth_Credentials. The bounded correction reuses that exact context for the remaining Project_Assignments and Users reads.

## 2. Authorization and data minimization

The existing `Users_Admin.view` permission check remains first and must pass before CENTRAL context/table reads. The response continues to expose only the existing explicit user fields; password hashes, secrets, tokens and other unlisted source columns are not returned.

Password-login availability is still derived from active CENTRAL Auth_Credentials rows. Active project assignments are grouped by User_ID, duplicate Project_ID values are removed, inactive assignments are excluded, and the existing response envelope and actor field remain unchanged.

## 3. Storage and compatibility

- `Auth_Credentials`, `Project_Assignments` and `Users` all use `getPmsContextTableRecords_(centralAuthContext, ...)`.
- No generic table/cache reader, active-workbook fallback or PROJECT resolver remains in this endpoint.
- Existing UI list-refresh and edit-load callers remain unchanged.
- No new user fields, permissions, roles, assignment rules, schema or API contract were introduced.

## 4. Regression evidence

Seven focused Node test cases were added. They cover:
1. All three tables read through the same CENTRAL context in the expected order.
2. Users_Admin.view denial before context creation or table reads.
3. Active assignment grouping by User_ID and Project_ID deduplication.
4. Password-login status from active CENTRAL credentials only.
5. Explicit safe-field projection and omission of secret fields.
6. CENTRAL read failure propagation without legacy fallback.
7. Extra caller arguments cannot select storage.

At source/test checkpoint `9fa7a119de42e6500c33d96a21193b6a91d73e75`, the committed endpoint source passed **7/7 deterministic behavior checks** in an isolated V8 compatibility harness with mocked CENTRAL context/table readers. This is not a native Node test-runner result. The checked-in Node test file was not run by Node because the environment could not resolve `github.com` for checkout. No GitHub Actions run is claimed.

## 5. Operational boundary

No native Node, Apps Script runtime, browser, live Script Property, Google Sheets/Drive, permission, migration, trigger, email, merge, deployment or cutover operation was performed. The prior selected 129/129 MDB07 baseline was not rerun cumulatively with this increment.

No schema, manifest, permission model, persisted record or live database changed.

**Disposition:** MDB07-07E is complete at source / isolated compatibility level. WP-MDB07 remains In Progress. Continue with a separate static audit before selecting another endpoint; do not batch-convert services.
