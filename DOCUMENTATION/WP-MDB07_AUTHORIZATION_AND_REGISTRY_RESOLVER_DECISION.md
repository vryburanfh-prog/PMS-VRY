# WP-MDB07-04 — CENTRAL Authorization and PROJECT Registry Resolver

**Status:** Source implementation added; checked-in regression suite authored; execution evidence pending  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Sources:** `SOURCE_CODE/MultiDatabaseAuthorization.gs`, `SOURCE_CODE/MultiDatabaseContext.gs`  
**Tests:** `tests/multi_database_authorization.test.js`, `tests/multi_database_context.test.js`

## 1. Scope

MDB07-04 implements the next boundary after pure manifests, canonical Event_Hash, and typed context factories. It adds CENTRAL-only authentication/assignment/permission reads and a private PROJECT resolver. It does not convert legacy API handlers or generic CRUD, and it does not initialize, provision, migrate or repair any spreadsheet.

## 2. CENTRAL authentication contract

`getPmsCentralAuthenticatedUserContext_(centralContext, options)` requires a branded CENTRAL context and reads only:
- `Auth_Sessions` for a bearer-token session;
- `Users` for the central user record;
- `Role_Permissions` for configured module/action policy;
- `Project_Assignments` for canonical active project membership.

Bearer tokens are SHA-256 hashed using the same Base64-web-safe representation as the existing authentication subsystem. The plaintext bearer token is not returned or stored in the resulting context. Session lookup must produce exactly one matching row; revoked, expired, unknown or duplicate sessions fail closed. User identity must match the session. Password sessions cannot authenticate an Administrator. Google Administrator identity requires the existing trusted-admin list.

If no token is supplied to this private server function, it may use `Session.getActiveUser().getEmail()`; it does not use the effective deployment identity as the acting user. The browser must not be able to supply a trusted principal.

An unavailable CENTRAL Users, Sessions, permissions or assignment table is not treated as an empty table. In particular, an assignment-store outage returns `CENTRAL_ASSIGNMENT_SOURCE_UNAVAILABLE`, not an authenticated user with no assignments.

## 3. Assignment and module policy

- The current canonical assignment rule is preserved: a matching User_ID or normalized User_Email plus an active assignment permits the project.
- When `Assignment_Status` is populated it is authoritative; only `Active` permits access. Legacy `Is_Active` is consulted only when the canonical status field is blank.
- Non-Administrators must hold the requested module/action permission and an active assignment to the requested Project_ID.
- The existing trusted Administrator global-access policy may bypass ordinary module/assignment membership checks, but it **never bypasses** the PROJECT registry, manifest, metadata or provisioning-journal gate.
- No client-supplied Spreadsheet_ID, database ID, role, principal or authorization scope is accepted.

## 4. Resolver ordering — mandatory security boundary

`resolveProjectDatabaseContext_(centralContext, authenticatedUserContext, projectId, moduleName, action)` performs the following sequence:

1. Validate the branded CENTRAL context and branded authenticated-user context.
2. Validate the requested Project_ID, module and action.
3. Enforce module/action permission and (for non-Administrators) canonical active assignment.
4. Read CENTRAL Projects, Project_Database_Registry and Database_Operation_Journal only.
5. Require exactly one CENTRAL Projects record and exactly one registry record for the Project_ID.
6. Require global uniqueness of the registry Project_Database_ID and Spreadsheet_ID bindings.
7. Require `Lifecycle_State=ACTIVE`, `Verification_Status=VERIFIED`, `Last_Operation_Status=SUCCEEDED`, a valid Last_Verified_At, and the accepted V9/PROJECT V2 contract/hash.
8. Require a valid append-only provisioning-operation journal chain: one Request_Key and Request_Fingerprint across the operation, unique positive Step_Sequence values, a prior `REGISTRY_ACTIVATED` record, and one final `PROVISIONING_SUCCEEDED` record matching the Project_ID, Project_Database_ID and Spreadsheet_ID.
9. Only then call `SpreadsheetApp.openById()` using the Spreadsheet_ID read from the unique CENTRAL registry row.
10. Verify the returned file ID, exact PROJECT V2 tab/header manifest and exactly one `Project_Database_Metadata` row.
11. Construct a frozen PROJECT context using private-branded authorization evidence.

**No PROJECT open occurs** for missing/invalid authentication, permission denial, assignment denial, missing/duplicate CENTRAL Project/registry, binding collision, non-ACTIVE or unverified registry state, failed/unknown latest operation, invalid timestamp, incompatible manifest, or missing/conflicting provisioning journal evidence.

The resolver ignores any extra caller argument resembling a database ID; it has no parameter for client-selected storage identity.

## 5. Journal, freshness and operation identity

- `Provisioning_Operation_ID` anchors the original successful provisioning evidence.
- `Last_Operation_ID` is a separate latest-operation pointer and may advance after provisioning; these values are not required to remain equal.
- The registry's latest operation status must be SUCCEEDED for the project to be resolved.
- The terminal provisioning evidence is matched against the original provisioning operation, not an arbitrary latest project-operation row.
- No arbitrary age/TTL is imposed on Last_Verified_At. Instead, each resolution freshly reads CENTRAL binding/journal and physically re-verifies local role schema and metadata before returning a PROJECT context. A future monitoring cadence/age threshold requires an evidence-based decision; it is not invented here.

## 6. Context reader and side-effect boundary

`getPmsContextTableRecords_(context, tableName)` is an explicit-context, read-only table reader. It checks role ownership and exact ordered headers before returning rows. It does not call `getActiveSpreadsheet()`, create/repair tabs, write values, cache user/project records or mutate the central registry/journal.

The PROJECT resolver's pre-open reads use CENTRAL context only. A PROJECT table is read only after the resolver has opened and physically verified the exact registry-bound workbook.

## 7. Residual boundaries

- The new resolver is private infrastructure and is not added to the browser API allowlist.
- Legacy `getCurrentUserContext_()`, API wrappers, generic `Database.gs` helpers and domain endpoints still use their existing single-workbook access path. They have not been converted in this increment.
- This does not prove that current production API handlers use the new resolver. The first read-only endpoint conversion is a later MDB07 increment and must wire the same central-first ordering.
- Apps Script deployment identity, Script Property availability, Drive ACL behavior, cross-workbook runtime and actual spreadsheet access have not been tested.
- No live Script Property, spreadsheet, row, Drive file or permission was read or changed.

## 8. Regression test specification

`tests/multi_database_authorization.test.js` covers:
- CENTRAL bearer authentication and canonical assignment status;
- assignment-store outage as a fail-closed dependency error;
- permission-before-registry and assignment-before-registry/open;
- duplicate Project_ID registry;
- duplicate Project_Database_ID / Spreadsheet_ID bindings;
- missing CENTRAL Projects record;
- SUSPENDED, unverified, non-successful and incompatible bindings;
- missing/conflicting provisioning journal evidence;
- Administrator membership policy while retaining lifecycle enforcement;
- successful open of only the exact registry-selected Spreadsheet_ID;
- local metadata mismatch after the single authorized project open.

Native Node runner and Apps Script runtime execution are not claimed here. GitHub Actions were not triggered. The test file must be executed at a known exact head before MDB07-04 is marked complete.

## 9. Final source-hardening addendum — 2026-12-26

The resolver implementation and fixtures were refined to preserve the existing application's canonical identity behavior and avoid false-positive activation:

- Session bearer hashing delegates to the existing `hashToken_()` helper; the resolver does not create a subtly different Base64-web-safe token representation.
- Assignment matching uses `User_ID` whenever the assignment row contains one. Email comparison is only a legacy fallback when the assignment row has a blank User_ID. A conflicting populated User_ID cannot inherit another user's email assignment.
- The existing `Assignment_Status` remains authoritative; legacy `Is_Active` is used only when Assignment_Status is blank.
- A registry binding must be globally unique by Project_ID, Project_Database_ID, Spreadsheet_ID and Provisioning_Operation_ID.
- The CENTRAL Projects table must contain exactly one matching Project_ID before the project registry is resolved.
- Every provisioning journal step must carry a consistent nonblank Operation_Type, Request_Key and Request_Fingerprint. Any populated project/database/file identity must match the binding. A prior REGISTRY_ACTIVATED step must identify the same database/file, followed by exactly one final PROVISIONING_SUCCEEDED step with a completion timestamp.
- Multiple append-only REGISTRY_ACTIVATED entries are tolerated for controlled activation retries; the latest activation before the terminal success is selected. No destructive cleanup or blind retry is implied.

The current checked-in test file has been updated to reflect these requirements. The final hardened test suite still needs a complete, reviewable execution record at the exact current HEAD before MDB07-04 is considered complete.


## 10. Exact-branch resolver verification and first consumer — 2026-12-26

The final resolver regression suite passed 13/13 and the context suite passed 11/11 in the isolated compatibility harness. Manifest passed 7/7 and Event_Hash passed 9/9. This supersedes the earlier Section 8 pending-test statement. These are mock/compatibility results only, not native Node or Apps Script runtime evidence.

The first read-only consumer, `apiGetProjectEmployeeDirectory(projectId)`, now uses the CENTRAL auth context and PROJECT registry resolver and reads `Team_Workload` only through the returned PROJECT context. See `WP-MDB07_READ_ONLY_ENDPOINT_PILOT_DECISION.md`. The existing global RPC and direct-call authentication wrapper still performs its legacy pre-check; replacing that global gateway is not part of this endpoint pilot.


## 11. CENTRAL-derived page gate and request-scoped context reuse — 2026-12-26

Added `assertPmsPageAccess_(authenticatedUserContext, pageName)`. It first asserts the private branded/frozen authenticated-user context, then requires the requested page key to be explicitly `true` in the CENTRAL-derived page policy. A caller-created or JSON-rebuilt user context cannot pass this gate.

Added `getOrCreatePmsCentralRequestContext_()`. It reuses the verified private request context already established by `apiDispatch` or the direct-call authentication guard. If no valid context is present, it resolves trusted CENTRAL, authenticates the current request bearer token, calls the existing private request-context setter, and verifies the context can be read back. It fails closed when creation is incomplete.

The four converted read services now use this helper, so endpoint-level project authorization/resolution uses the same CENTRAL/principal context already authenticated at the RPC boundary. This avoids duplicate CENTRAL workbook opens and authentication reads within the same request. The fallback is for trusted internal calls that do not arrive through the normal RPC/direct guard; it does not accept a client-supplied Spreadsheet_ID or database ID.

Tests: all 21 authorization/current-user/API-dispatch tests pass. The helper suite passes 6/6, including reuse, fallback, bearer-token propagation, CENTRAL/auth failure ordering and fail-closed context verification. The integration test proves apiDispatch and a context-bound endpoint see the exact same context object, only one CENTRAL spreadsheet open occurs, and dispatcher cleanup still clears context/token/cache.
