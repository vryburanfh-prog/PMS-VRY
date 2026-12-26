# WP-MDB07 — Global RPC Authentication Gateway Transition Audit

**Status:** Static audit complete — implementation not started  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Reviewed:** `SOURCE_CODE/Security.gs`, `SOURCE_CODE/Database.gs`, `SOURCE_CODE/Code.gs`, `SOURCE_CODE/index.html`

## 1. Executive finding

The existing dashboard uses one browser-to-server RPC gateway, but its authentication path is still based on the legacy single-workbook database resolver. The three new read-only service pilots perform an additional explicit CENTRAL authentication and PROJECT registry-resolution step inside their endpoint bodies. This is a temporary transition arrangement, not a completed central-auth gateway migration.

The global gateway must be migrated before describing the entire dashboard authentication plane as CENTRAL-authoritative. The audit did not change any gateway source.

## 2. Observed request path

### Dashboard path

`SOURCE_CODE/index.html` defines `PMS_SERVER_RUN` as a Proxy. For each `api*` method call it reads `pmo_auth_token` from sessionStorage and invokes:

`google.script.run.apiDispatch(methodName, args, token)`

The password login path also calls `apiDispatch('apiLoginWithPassword', args, '')`. Google credential sign-in uses the dedicated `apiLoginWithGoogleCredential` method through the dispatcher.

### Dispatcher path

`apiDispatch(functionName, args, token)`:
1. checks `PMS_API_ALLOWLIST_`, with explicit exceptions for password login, Google credential login and logout;
2. rejects recursive dispatch;
3. assigns the supplied bearer token to `AUTH_CALL_TOKEN_` and clears `AUTH_CONTEXT_CACHE_`;
4. for non-login/logout methods, calls legacy `getCurrentUserContext_()` and only checks `authenticated`;
5. resolves the global function by name, invokes it with the array arguments and serializes the result;
6. clears the token and authentication cache in a `finally` block.

`installApiAuthenticationGuards_()` wraps the methods in `PMS_API_ALLOWLIST_` (except Google credential login). The wrapper calls `getCurrentUserContext_()` again before calling the original endpoint. During a dispatcher request this normally reuses the legacy request cache. The wrapper is an authentication guard, not a uniform module/action/project authorization descriptor.

### Legacy authentication storage path

`getCurrentUserContext_()` caches `getCurrentUserContextUncached_()` by bearer token or active Google identity. For a bearer session:
- `findValidAuthSession_()` reads `Auth_Sessions` through `getMasterSpreadsheet_()`;
- `getMasterSpreadsheet_()` currently returns `SpreadsheetApp.getActiveSpreadsheet()`;
- the user lookup reads `Users` through the generic table reader;
- `buildAuthenticatedUserContext_()` reads `Role_Permissions` and `Project_Assignments` through legacy table helpers.

This is inconsistent with the accepted multi-database control-plane rule that CENTRAL is resolved from trusted Script Property `PMS_CENTRAL_SPREADSHEET_ID`, not inferred from the active workbook.

## 3. Findings and risks

| ID | Finding | Risk / required disposition |
|---|---|---|
| GW-01 | The global dispatcher pre-authenticates using the active-workbook legacy path before a converted endpoint's explicit CENTRAL resolver runs. | A missing, wrong or non-central active workbook can cause false denial, mismatched principal context or an inconsistent two-source authorization decision. Global authentication is not yet CENTRAL-authoritative. |
| GW-02 | The API wrapper repeats `getCurrentUserContext_()` for allowlisted endpoints. | It uses the same legacy cache within the dispatcher request, but converted endpoints independently resolve CENTRAL auth again. Avoid divergent principal/cache lifetimes and redundant auth reads during the transition. |
| GW-03 | Legacy `findValidAuthSession_()` scans token hashes and returns the first match; it does not require exactly one matching session row. | Duplicate token-hash records are not rejected by the legacy gateway. The MDB07 CENTRAL resolver correctly requires exactly one session match. |
| GW-04 | `buildAuthenticatedUserContext_()` catches Project_Assignments read failures, logs them, and still returns an authenticated context with an empty assignment list. | Authorization dependency outage is not consistently represented as a hard failure. The MDB07 resolver fails closed when CENTRAL assignment data is unavailable. |
| GW-05 | Legacy assignment matching accepts matching email OR matching User_ID. | A row with a populated conflicting User_ID can still match by email. The MDB07 resolver's canonical rule uses User_ID whenever populated and email only when User_ID is blank. |
| GW-06 | `apiLoginWithPassword` and `apiLoginWithGoogleCredential` call `ensureHybridAuthTables_()`. | Login can create missing auth tabs or add missing headers at runtime. This is a schema mutation/bootstrap side effect inside an authentication entry point and must be separated from read/auth verification. |
| GW-07 | Login and session operations use legacy generic database helpers and active-workbook resolution. | Auth credentials, sessions and audit records are not yet guaranteed to use the Script-Property-selected CENTRAL workbook. |
| GW-08 | `PMS_API_ALLOWLIST_` is a method allowlist; `apiDispatch` only checks authenticated state. | It does not itself define a per-method page/module/action/project scope. Existing endpoint-specific authorization calls remain essential. The transition must not silently remove or bypass them. |
| GW-09 | Direct-call wrappers authenticate using `getCurrentUserContext_()` without a browser bearer argument. | Their intended behavior under anonymous/deployer execution must be explicitly defined. Do not weaken or bypass the wrapper merely to make direct calls work. |
| GW-10 | The new context resolver is called inside the three converted read endpoints, after legacy pre-authentication. | This proves the endpoint's data-read boundary but not global gateway centralization. It creates duplicate auth work and must be consolidated under one trusted request context in the gateway design. |

## 4. Login, logout and side-effect distinctions

The current exceptions are:
- `apiLoginWithPassword`: explicitly allowed by `apiDispatch`, not in the ordinary allowlist; not wrapped by `installApiAuthenticationGuards_()`. It checks credentials, updates failed-attempt/lock state, issues a bearer session and writes audit.
- `apiLoginWithGoogleCredential`: present in the allowlist but explicitly bypasses the private API auth wrapper and dispatcher pre-auth; it verifies a Google ID token and issues a bearer session.
- `apiLogout`: explicit dispatcher exception but not an ordinary allowlist method. It uses the current bearer token to revoke the matching session.

These are authentication lifecycle operations, not ordinary read endpoints. Their CENTRAL ownership and writes must be designed explicitly. `ensureHybridAuthTables_()` currently creates missing tabs/adds headers; that behavior must not be silently carried into routine login. Required auth schema must be established by a separately controlled initializer/preflight, with login failing clearly when required structure is missing/incompatible.

## 5. Target transition design (decision proposal, not implementation)

1. **Trusted CENTRAL context:** the dispatcher resolves CENTRAL only through `PMS_CENTRAL_SPREADSHEET_ID`. No active spreadsheet fallback is allowed in the dashboard authentication path.
2. **One request principal:** the dispatcher validates the bearer session, user, role permissions, page access and active assignments using CENTRAL data and the established MDB07 resolver helpers. Store a private, non-serializable request context for the duration of that one invocation only.
3. **Fail closed:** missing/duplicate/expired/revoked session, missing/duplicate/inactive user, invalid trusted Administrator identity, unavailable Users/Role_Permissions/Project_Assignments or invalid CENTRAL schema must stop dispatch before the endpoint runs. No assignment read failure is converted to an empty successful context.
4. **Preserve allowlist and lifecycle exceptions:** keep a closed API allowlist. Login and logout remain explicit narrowly scoped exceptions. Password/Google login read CENTRAL identities and write only the central session/audit records; logout revokes centrally.
5. **Preserve endpoint authorization:** do not treat the allowlist or "authenticated" flag as module/page/project permission. Keep or standardize endpoint-specific page and module/action checks, and retain the resolver's permission/assignment-before-registry/registry-before-PROJECT-open sequence.
6. **Share the exact request context:** converted endpoints should consume the server-created request principal and CENTRAL context rather than independently authenticating the same token a second time. Do not expose that context to browser arguments or JSON responses.
7. **Guard direct calls:** define a fail-closed direct-call policy. The browser dashboard uses the bearer-bearing dispatcher; direct endpoint invocation must not accept a client-created principal or database ID.
8. **Typed operation binding:** before implementation, inventory each allowlisted endpoint's page/module/action and Project_ID argument extraction. A method with composite permissions must retain all component permission gates. No bulk endpoint conversion or allowlist broadening.
9. **No storage-wide reroute as a shortcut:** do not simply change generic `getMasterSpreadsheet_()` or `getTableRecords_()` to CENTRAL, because unconverted project-owned data would then be silently read from the wrong database. Authentication/storage routing must be separated from domain table routing.
10. **No runtime schema repair at login:** replace `ensureHybridAuthTables_()` in login with a fail-closed schema preflight/read or a separately authorized bootstrap process.

## 6. Implementation gates and verification plan

Before gateway source changes:
- freeze an API inventory of allowlisted methods, their endpoint-level authorization calls, Project_ID extraction and owned storage domains;
- specify the exact dispatcher request-context lifecycle and token/session uniqueness behavior;
- map direct-call compatibility and the Google OAuth/password/logout exceptions;
- confirm how the existing API wrappers consume a trusted central request context without retaining legacy active-workbook fallback;
- write regression tests for auth-before-endpoint, page/module/action/assignment gates, duplicate sessions, unavailable CENTRAL tables, context cleanup on success/failure, login/logout behavior and zero PROJECT opens on denial.

After an independently approved implementation increment, test a small allowlisted read endpoint through the actual dispatcher test seam before migrating all endpoint handlers. Native Node and Apps Script runtime verification remain separate required evidence categories.

## 7. Scope and disposition

**Audit disposition:** Static review complete; source implementation NOT STARTED. No source, tests, manifest, schema, workflow or runtime files were modified by this audit.

The three existing read-only pilot endpoints remain verified at source/mock level. The global gateway must not be called migrated until the authentication path, request context, permission checks, login lifecycle and no-active-workbook behavior are implemented and regression tested.

No live Script Property, Spreadsheet, Drive file, permission, trigger, email, snapshot, migration, merge, deployment or cutover action occurred.
