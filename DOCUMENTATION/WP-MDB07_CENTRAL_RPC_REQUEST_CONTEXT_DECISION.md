# WP-MDB07-06A — CENTRAL RPC Request-Context Implementation

**Status:** Implemented and compatibility verified — 21/21 authorization tests  
**Date:** 2026-12-26  
**Branch:** `pms-multidb/project-isolated-databases`  
**Source:** `SOURCE_CODE/Security.gs`  
**Regression:** `tests/multi_database_authorization.test.js`

## 1. Purpose and scope

This increment changes only the authenticated non-login dashboard RPC request identity path. The existing `apiDispatch` method allowlist, login/logout exceptions, endpoint-specific page/module/action authorization methods and domain storage readers are retained.

The target of 06A is one server-created CENTRAL principal and one private CENTRAL request context per authenticated dispatcher execution. Login/logout lifecycle changes are not part of this increment.

## 2. Implementation

### Request context

Added a private `PMS_CENTRAL_REQUEST_CONTEXT_` holder and private in-process brand. The stored context:
- contains the branded CENTRAL database context and branded authenticated-user context;
- is frozen and has non-enumerable fields;
- is not serialized or returned to the browser;
- is created only after `resolveCentralDatabaseContext_()` and `getPmsCentralAuthenticatedUserContext_()` succeed;
- is cleared at dispatcher entry and in dispatcher `finally`, on both success and failure.

### Legacy-compatible public user view

The existing `getCurrentUserContext_()` interface remains, but its uncached path now resolves the authenticated user through CENTRAL. It returns a JSON-safe compatibility view with the existing user/role/email/page-access/permissions/assignment fields. It does not return a Spreadsheet handle, database ID or bearer token.

The existing wrappers and endpoint-level permission functions can continue consuming the legacy-compatible view while the request principal remains private. Within the same RPC execution the auth view/cache reuses the same central principal rather than repeating authentication.

### Token and cache lifecycle

The dispatcher and current-user resolver now use explicit `globalThis.AUTH_CALL_TOKEN_` and `globalThis.AUTH_CONTEXT_CACHE_` state for the request:
- dispatcher entry sets token and clears cache/context;
- the current-user resolver hashes the token for its request-cache key and resolves the central principal;
- nested endpoint/wrapper checks reuse the same principal;
- dispatcher `finally` clears token, auth cache and private CENTRAL request context.

No plaintext bearer token is included in the compatibility view.

### Fail-closed behavior

The current-user resolver returns an unauthenticated compatibility view if central config, session, user, permission or assignment resolution fails. It uses a generic authentication failure message for unknown dependency errors and specific compatibility messages for known inactive/expired/untrusted account conditions. The endpoint is not invoked when the dispatcher pre-authentication result is unauthenticated.

## 3. Unchanged boundaries

- `PMS_API_ALLOWLIST_` and the three explicit login/logout exceptions are unchanged.
- `assertPageAccess_`, `assertPermission_`, `assertCompositeSourcePermissions_` and endpoint-specific project authorization checks are not removed or weakened.
- `apiLoginWithPassword`, `apiLoginWithGoogleCredential` and `apiLogout` are unchanged and still use the legacy auth storage/bootstrap path. Their CENTRAL migration and removal of `ensureHybridAuthTables_()` runtime schema repair are deferred to MDB07-06B.
- The three converted project read endpoints still perform their own explicit CENTRAL authentication/resolver calls. Removing those duplicate lookups by consuming the dispatcher context is deferred to MDB07-06D.
- No generic `getMasterSpreadsheet_()` or `getTableRecords_()` behavior was globally changed.
- No domain table ownership, schema, header, enum, API response contract or UI caller was changed.

## 4. Regression coverage added

Six new tests were appended to `tests/multi_database_authorization.test.js` (current suite total: 19):
- dispatcher-mediated central user context with non-enumerable private context and JSON-safe public compatibility view;
- duplicate Token_Hash session rejection before endpoint execution;
- fail-closed assignment-source outage before endpoint execution;
- single central authentication/context reused within one dispatcher request;
- dispatcher cleanup of token/cache/context after successful endpoint completion;
- dispatcher cleanup after endpoint exception.

These tests are executed through a compatibility harness which mocks Apps Script services and the Node VM. The exact current-branch authorization suite now passes 21/21 in the isolated shared-global compatibility harness. The suite includes the dispatcher/current-user/context lifecycle tests and the later request-context reuse integration case.

## 5. Remaining MDB07-06 sequence

- **06A:** Implemented and compatibility verified — 21/21 authorization suite tests.
- **06B:** Implemented and compatibility verified — see `WP-MDB07_CENTRAL_AUTH_LIFECYCLE_DECISION.md` and the lifecycle/storage/User Admin suites.
- **06C:** inventory each closed-allowlist method's page/module/action/composite/Admin authorization and direct-call behavior.
- **06D:** Implemented and compatibility verified — all four context-bound read services reuse the dispatcher-created request context.

These are separate bounded increments. Do not combine them into a single global refactor or change generic domain storage helpers.

## 6. Verification boundary

Native Node runner, Apps Script runtime, browser, live Script Properties/Sheets/Drive, GitHub Actions and production deployment were not used in this increment. No live operations, migration, merge, deployment or cutover occurred.


## 7. 06A/06D verification refresh — 2026-12-26

The current 15-suite selected MDB07 regression set passes **118/118** in the shared-global V8 compatibility harness. The authorization suite is 21/21 and the request-context reuse suite is 6/6. The three read-only pilots were expanded to four context-bound services, including Project Register, which all reuse the same request principal.

This supersedes the earlier 19-case / verification-pending statements in this decision record. This remains mock/compatibility evidence only; native Node, deployed Apps Script, browser, live Google resources and GitHub Actions remain untested.
