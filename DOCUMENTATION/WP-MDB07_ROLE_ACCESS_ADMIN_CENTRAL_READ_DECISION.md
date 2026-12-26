# WP-MDB07-07F — Role Access Administration CENTRAL Read Service

**Status:** Implemented — source / compatibility verified  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Endpoint:** `SOURCE_CODE/Code.gs` — `apiGetRoleAccessAdminData(projectId)`  
**UI caller:** Role Access administration UI in `SOURCE_CODE/index.html`  
**Regression:** `tests/multi_database_role_access_admin_central_read_service.test.js`

## 1. Audit conclusion and bounded scope

The endpoint is a CENTRAL-only read. `resolvePhase12TabName_('roles')` resolves to `Role_Permissions`, and `resolvePhase12TabName_('users')` resolves to `Users`. Both tables are in the accepted CENTRAL V2 manifest. The endpoint does not need a PROJECT database resolver or open any PROJECT workbook.

## 2. Authorization and response behavior

The existing `Projects.view` permission check remains first. Only after that check succeeds does the endpoint obtain the request-scoped CENTRAL context and read Role_Permissions and Users.

The existing Administrator/global-viewer determination is unchanged. Non-Administrators continue to receive empty `rolePermissions` and `userAssignments` arrays. Administrator user rows continue to remove fields whose names contain password, secret, token or hash. Current user/role metadata and response keys are unchanged. The optional Project_ID continues to be passed only to the existing permission scope; it cannot select storage.

## 3. Storage ownership

Both source tables now use `getPmsContextTableRecords_(centralContext, ...)`. The endpoint no longer calls `safePhase12Rows_()`, `getTableRecords_()`, `getCachedTableRecords_()`, `getMasterSpreadsheet_()` or `SpreadsheetApp.openById()`. CENTRAL read errors propagate; no active-workbook fallback is retained.

## 4. Regression evidence

Six focused Node test cases were added. They cover same-context CENTRAL reads, non-Administrator response restrictions, sensitive-field redaction, permission denial before context/read, read failure propagation and the optional Project_ID not acting as a storage selector.

At source/test checkpoint `bb698f483a6defddeab5887cefca3ce63dfa5c44`, the committed endpoint source passed **6/6 deterministic behavior checks** in an isolated V8 compatibility harness with mocked CENTRAL context/table readers. This is not a native Node test-runner result. The checked-in Node test file was not executed by Node because the environment could not resolve `github.com` for checkout. No GitHub Actions run is claimed.

## 5. Operational boundary

No native Node, Apps Script runtime, browser, live Script Property, Google Sheets/Drive, permission, migration, trigger, email, merge, deployment or cutover operation was performed. The prior selected 129/129 MDB07 baseline was not rerun cumulatively with this increment.

No schema, manifest, permission policy, persisted record or live database changed.

**Disposition:** MDB07-07F is complete at source / isolated compatibility level. WP-MDB07 remains In Progress.
