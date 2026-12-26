# WP-MDB07-03 — Trusted Configuration and Typed Context Decision

**Status:** Implemented as source primitives; mock regression verified  
**Date:** 2026-12-26  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source:** `SOURCE_CODE/MultiDatabaseContext.gs`  
**Tests:** `tests/multi_database_context.test.js`

## 1. Central configuration

The central database is selected only by the trusted Apps Script Script Property:

`PMS_CENTRAL_SPREADSHEET_ID`

The value must be a nonblank URL-safe Google Spreadsheet ID matching `^[A-Za-z0-9_-]{20,}$`. Missing, malformed or inaccessible configuration fails closed. The resolver calls `SpreadsheetApp.openById(configuredId)`, verifies the returned ID, and never falls back to `getActiveSpreadsheet()`.

The central configuration contract identifier is `PMS_CENTRAL_CONFIG_V1`. No Script Property has been written or changed; runtime provisioning of the property remains a separately gated operational task.

## 2. Read-only role verification

The context module verifies the exact role manifest physically before returning a context:
- Exact role tab membership and canonical order.
- Exact header count and ordered header values for every tab.
- No missing/extra tab and no extra/missing/reordered header.
- The validator only reads; it does not create, repair, initialize or mutate any spreadsheet.

This is stricter than a best-effort read: a role mismatch blocks context creation.

## 3. Frozen, server-only context object

The factories create immutable contexts for `CENTRAL` and `PROJECT`. All fields, including the Spreadsheet handle, are non-enumerable and non-writable; the object is frozen and carries a private in-process brand object. A plain caller-created object, JSON round-trip or wrong-role context is rejected by `assertPmsDatabaseContext_`.

Context is an internal routing object, never an API response or cache value. Do not persist it globally or reuse a Spreadsheet handle across executions.

CENTRAL context carries the configured database ID, Spreadsheet handle, V9 role/contract/hash, configuration version and resolution time. PROJECT context additionally carries Project_ID, Project_Database_ID, Spreadsheet_ID, registry state, verification status/time and provisioning Operation_ID.

## 4. PROJECT context factory gate

`createPmsProjectDatabaseContext_` is private server-side code and accepts only a descriptor produced by a future resolver. It defensively requires:
- A branded CENTRAL context.
- Server-side authorization evidence for the same Project_ID and named action.
- Registry `Lifecycle_State=ACTIVE`, `Verification_Status=VERIFIED`, `Last_Operation_Status=SUCCEEDED`, a valid verification timestamp, and complete database/file/provisioning identities.
- CENTRAL registry schema family/version/hash matching PROJECT V2.
- Local `Project_Database_Metadata` identity/schema fields matching that binding.
- A terminal `PROVISIONING_SUCCEEDED` journal entry matching Operation_ID, Project_ID, Project_Database_ID and Spreadsheet_ID.
- Exact physical PROJECT V2 tab/header manifest and Spreadsheet_ID match.

**Important operation identity rule:** `Provisioning_Operation_ID` identifies the original successful provisioning evidence. `Last_Operation_ID` is a separate latest-operation pointer and may legitimately advance after provisioning; it is not required to equal the provisioning ID. The current `Last_Operation_Status` must still be SUCCEEDED.

This factory is a defensive context constructor, not proof that authorization happened before the PROJECT workbook was opened. The forthcoming `resolveProjectDatabaseContext_` implementation must authenticate/authorize and read CENTRAL registry/journal records **before** calling `SpreadsheetApp.openById`. The factory is private and must not be allowlisted as a browser RPC.

## 5. Explicit limitations / next gate

- The central resolver is implemented; the project registry resolver and central-only authentication/assignment data access are not yet implemented.
- The current legacy `Database.gs` helpers still use active-workbook storage; no generic CRUD/domain endpoint has been switched to these contexts in this increment.
- The PROJECT factory receives the workbook handle from its trusted caller; it does not itself decide when the handle may be opened.
- Verification timestamp parsing is checked, but no universal age/TTL is invented. Freshness must be established by a fresh CENTRAL registry read against the exact binding/manifest under the later resolver.
- No actual Script Property, workbook, tab, row, Drive object or permission has been read or changed.

## 6. Verification

Ten checked-in regression cases executed against the actual source and test file in an isolated V8 compatibility harness with mocked Node, SpreadsheetApp and PropertiesService APIs. All ten passed. This is mock/compatibility evidence only: native Node runner and Apps Script runtime were not executed; GitHub Actions were not triggered.


## 8. Authorization-evidence hardening addendum — 2026-12-26

The PROJECT context factory now requires a privately branded authorization-evidence object created by `createPmsProjectAuthorizationEvidence_()`; plain object input or JSON-reconstructed evidence is rejected. The factory also requires a nonblank `Last_Operation_ID` while keeping it distinct from `Provisioning_Operation_ID`. The latter remains the anchor for terminal provisioning evidence. This does not replace the forthcoming resolver's permission-before-registry and registry-before-open sequence.
