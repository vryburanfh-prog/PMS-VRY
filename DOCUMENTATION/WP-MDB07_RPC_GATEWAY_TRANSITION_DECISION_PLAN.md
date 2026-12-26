# WP-MDB07 — RPC Gateway CENTRAL Request-Context Transition Plan

**Status:** Proposed design plan — source implementation not started  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Audit:** `DOCUMENTATION/WP-MDB07_GLOBAL_RPC_GATEWAY_TRANSITION_AUDIT.md`

## 1. Objective

Make the authenticated dashboard RPC path CENTRAL-authoritative using the accepted Script Property `PMS_CENTRAL_SPREADSHEET_ID` and the existing MDB07 typed context/resolver functions. Preserve the current browser dispatcher, method allowlist, role/page/module/action policies, login methods, response serialization and direct-call protection. Do not change project-domain storage routing as a side effect of changing authentication.

This is a security-boundary change affecting every allowlisted API method. It is deliberately separate from further endpoint conversions.

## 2. Proposed request context

For every authenticated dashboard RPC invocation:
1. `apiDispatch` validates the existing closed `PMS_API_ALLOWLIST_` plus the explicit login/logout exceptions. Unknown/recursive methods remain rejected.
2. It sets the request bearer token in the existing server-only `AUTH_CALL_TOKEN_` variable and clears the prior request cache.
3. It resolves the CENTRAL context using `resolveCentralDatabaseContext_()` from the trusted Script Property.
4. It authenticates exactly one CENTRAL session/user and resolves role permissions, page access and canonical assignments using `getPmsCentralAuthenticatedUserContext_()`.
5. It stores the CENTRAL context and branded principal in one private execution-local request context. No browser parameter can set the principal, workbook, role, registry binding or authorization scope.
6. Existing wrapper, `getCurrentUserContext_()`, `assertPageAccess_()`, `assertPermission_()` and administrator helpers reuse this context instead of reading the active workbook or repeating authentication.
7. The selected endpoint applies its own page/module/action/project authorization as today. Multi-database endpoints resolve the PROJECT context only after those CENTRAL gates.
8. Dispatcher `finally` clears the bearer token, request principal, CENTRAL context and cache on both success and failure.

Do not serialize the request context or Spreadsheet handle into a response, browser argument, cache entry or persistent store.

## 3. Direct-call behavior

The dashboard's current `PMS_SERVER_RUN` Proxy uses `apiDispatch(methodName, args, token)`; preserve that path. Direct invocation of a guarded endpoint must not bypass authentication or accept a client-created context.

Proposed behavior:
- If a valid private request context was created by `apiDispatch`, direct nested calls during that same execution reuse it.
- If a guarded function is directly invoked outside the dispatcher, use the trusted active Google identity only through CENTRAL (no SpreadsheetApp active-workbook lookup); fail closed when identity is unavailable.
- Never treat a serialized principal, request-supplied email/role or caller-supplied Spreadsheet_ID as trusted.
- The special public login/logout entrypoints remain explicit exceptions with narrowly defined behavior.

The exact treatment of internal server-to-server direct calls must be verified against all current call sites before implementation.

## 4. Compatibility contracts to preserve

- Closed `PMS_API_ALLOWLIST_`; no new public methods.
- Explicit `apiLoginWithPassword`, `apiLoginWithGoogleCredential` and `apiLogout` dispatcher exceptions.
- Password login remains non-Administrator; trusted Google Administrator policy remains unchanged.
- Google credential verification retains existing issuer, audience, email_verified and expiry checks.
- Existing `hashToken_()` token hash format remains unchanged.
- Role/module permission ceilings and configured Role_Permissions reductions remain unchanged.
- Existing `getRolePageAccess_()` page visibility and per-endpoint `assertPageAccess_`, `assertPermission_`, `assertCompositeSourcePermissions_`, and administrator rules are preserved.
- Assignment policy is canonical: populated User_ID takes precedence; normalized email is fallback only if User_ID is blank; Assignment_Status is authoritative and Is_Active is legacy fallback only when status is blank.
- Assignment/permission source failure is a dependency failure, not a successful authenticated context with an empty list.
- Session Token_Hash lookup must return exactly one record. Missing, duplicate, revoked or expired session fails closed.
- Existing API response shapes and endpoint-specific storage paths remain unchanged in this gateway increment.

## 5. Login and logout separation

Login/logout are a separate, narrowly scoped part of the gateway transition because they create/revoke session state:
- `apiLoginWithPassword` reads CENTRAL Users/Auth_Credentials, verifies the stored password hash using the existing PBKDF2/password hash contract, updates failure/lock state centrally, and creates a CENTRAL Auth_Sessions row.
- `apiLoginWithGoogleCredential` preserves Google token verification and resolves the user from CENTRAL Users, then creates a CENTRAL session.
- `apiLogout` finds exactly one CENTRAL session for the bearer token and updates its Revoked_At value centrally.
- Authentication audit entries are written to CENTRAL Audit_Logs using the existing audit semantics.
- Do not call `ensureHybridAuthTables_()` at login. It can create missing authentication sheets or append headers during an ordinary authentication request. Required auth schema must be present and validated; missing/incompatible schema fails closed and is handled only through a separately authorized initializer/preflight.
- Do not use the legacy generic active-workbook table helpers for authentication/session/identity reads or writes.

The login lifecycle write operations need dedicated unit/mock tests and explicit compensation/error semantics. Do not combine them with arbitrary domain CRUD migration.

## 6. Avoid unsafe global storage rerouting

Do **not** simply change `getMasterSpreadsheet_()` to open CENTRAL or redirect generic `getTableRecords_()` globally. Many existing unconverted handlers still read project-owned WBS/schedule/financial/procurement/workload data through legacy helpers; a global redirect would cause those handlers to read the wrong workbook without making them project-isolated.

Authentication routing and domain storage routing are distinct:
- Gateway establishes who the caller is and their central authorization context.
- Each project-domain service continues to resolve and read its own authorized PROJECT database through the context/repository layer.
- Unconverted endpoints must remain explicitly identified as transitional and cannot be described as multi-database complete.

## 7. Implementation sequence proposal

| Sequence | Bounded increment | Scope |
|---|---|---|
| MDB07-06A | Authenticated RPC request context | Centralize non-login dispatcher authentication, request context cache and wrappers; preserve endpoint authorization checks. |
| MDB07-06B | Login/logout CENTRAL lifecycle | Move password/Google login, session creation/revocation and related audit writes to CENTRAL; remove ensure-on-login schema repair. |
| MDB07-06C | Allowlist authorization inventory and integration tests | Prove each allowlisted method has a page/module/action/admin authorization path; preserve composite checks and direct-call guards. |
| MDB07-06D | Convert the three existing pilots to reuse the dispatcher-created principal/context | Remove duplicate central auth reads while keeping per-project resolver and table scope unchanged. |

These are proposed sub-increments, not started or authorized by this design record. Do not implement them in one large refactor.

## 8. Required regression gates

### Dispatcher and request context
- Valid/invalid bearer token and exact unique Token_Hash match.
- Expired, revoked, missing and duplicate token session.
- CENTRAL configuration missing, malformed, unavailable or schema-incompatible.
- Duplicate/inactive CENTRAL Users; Role_Permissions unavailable; Project_Assignments unavailable.
- Request-context identity matches the central session; no caller principal override.
- Context is reused by wrapper and endpoint authorization helpers within the request.
- Context/token/cache cleared on both success and thrown exceptions.
- Unknown/recursive methods are rejected; allowlist and special login/logout exceptions are unchanged.
- No `getActiveSpreadsheet()` or `getMasterSpreadsheet_()` call on the authenticated dashboard request path.
- No PROJECT open until central authentication, endpoint module/action permission, assignment and unique registry/journal checks pass.

### Authorization compatibility
- Per-method page access, module/action checks, composite-source permissions and Administrator exceptions remain effective.
- Email-only legacy assignments work only when User_ID is blank.
- Conflicting populated User_ID cannot inherit another user's email assignment.
- Assignment source outage cannot become an authenticated context with empty assignments.
- No dashboard endpoint is implicitly granted scope by being present in the allowlist.

### Login/logout lifecycle
- Password and Google login preserve current security rules and error responses.
- Password lockout/failed-attempt updates remain CENTRAL.
- Google issuer/audience/email/expiry checks remain exact.
- Session creation and revocation occur only in CENTRAL.
- No schema create/header append or repair occurs during login.
- No token/password/credential appears in result, audit, logs or serialized response.

### Integration
- Run all 64 current MDB07 compatibility cases unchanged.
- Add dispatcher-level tests for at least one converted endpoint and one legacy endpoint.
- Verify the three current pilots reuse the same request principal and still isolate two PROJECT databases with colliding local IDs.
- Native Node and Apps Script runtime/browser evidence remain separate gates after mock verification.

## 9. Current disposition

**Audit and design plan complete; gateway source implementation NOT STARTED.** The existing three read-only pilots remain the only converted project-domain endpoints. The 64/64 result remains compatibility/mock evidence, not native runtime proof.

No source, test, schema, workflow or deployment file was modified by this design plan. No live Script Property, spreadsheet, Drive file, permission, trigger, email, snapshot, migration, merge, deployment or cutover action occurred.
