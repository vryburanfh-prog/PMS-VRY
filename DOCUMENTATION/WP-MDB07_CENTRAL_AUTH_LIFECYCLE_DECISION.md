# WP-MDB07-06B — CENTRAL Authentication and Session Lifecycle

**Status:** Approved implementation scope for controlled source/mock work  
**Date:** 2026-12-26  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** MDB07-06A CENTRAL dispatcher request principal / MDB07-06D pilot context reuse  
**Source targets:** `SOURCE_CODE/MultiDatabaseAuthorization.gs`, `SOURCE_CODE/Security.gs`, narrowly scoped auth-table callers in `SOURCE_CODE/Code.gs`

## 1. Objective

Make authentication lifecycle data access CENTRAL-authoritative without redirecting generic table helpers or changing project-domain storage ownership.

## 2. Included scope

1. Password login reads CENTRAL `Auth_Credentials` and `Users`; successful session issuance and failed-attempt/lockout updates write CENTRAL.
2. Google credential login preserves the current Google issuer, audience, email verification and expiry checks; user lookup and session issuance use CENTRAL.
3. Logout finds the bearer session in CENTRAL, requires a unique token-hash match, and revokes the matching central row. Missing, expired or already revoked sessions retain idempotent success behavior; duplicate matches fail closed.
4. Login audit rows are written to CENTRAL `Audit_Logs` with existing field meanings and redaction. The central manifest's accepted extension columns remain blank unless otherwise supplied.
5. Authentication-table write helpers are restricted to CENTRAL-owned `Auth_Credentials`, `Auth_Sessions` and `Audit_Logs`; they validate exact V2 role-manifest header order and never create sheets or add headers.
6. Direct User Admin code paths are changed only for the authentication tables they touch: password credential duplicate/read/update/create, session revoke/delete, and `Has_Password_Login` lookup. They use the explicit CENTRAL context and dedicated helpers rather than generic active-workbook CRUD.
7. Remove `ensureHybridAuthTables_()` from ordinary login and the included User Admin code paths. Missing/incompatible central auth schema fails closed and must be handled by a separately authorized preflight/initializer.

## 3. Preserved contracts

- Existing API allowlist, login/logout exceptions, dispatcher behavior and return shapes.
- Existing PBKDF2 password hashing parameters and encoding.
- Existing bearer token generation and `hashToken_()` wire/hash format.
- Password login remains ineligible for Administrator accounts.
- Google issuer/audience/email_verified/expiry and trusted Administrator rules remain unchanged.
- Existing eight-hour session duration and lockout policy remain unchanged.
- Existing Audit_Logs legacy fields and redaction behavior remain unchanged; V2-only columns are written as blank.
- Request-scoped CENTRAL context reuse remains authoritative for authenticated User Admin calls; login and logout, which are explicit unauthenticated dispatcher exceptions, resolve CENTRAL directly.

## 4. Explicit exclusions

- Do not change `getMasterSpreadsheet_()`, `getTableRecords_()`, `insertRecord_()`, `updateRecordById_()` or other generic database helpers globally.
- Do not migrate all Users/Admin profile and Project_Assignments CRUD, role-permission administration, or every User Admin audit event in this increment. Those functions still require a separate endpoint/storage-ownership review; this increment redirects only the Auth_Credentials/Auth_Sessions operations they perform.
- Do not change Google OAuth token verification service, session duration, password hash format, credential policy, schemas, headers, IDs, or add a new person/identity registry.
- Do not perform live schema repair, central initialization, migration, permissions changes, Script Property updates, deployment or cutover.

## 5. Storage/write contract

Every helper receives a branded CENTRAL context; it must not accept a client-provided spreadsheet ID. Before read/write, the helper confirms that the table is owned by the CENTRAL V2 manifest and that physical ordered headers exactly match the manifest. Writes run under the script lock, recheck uniqueness of the target identity, write only approved columns and fail on missing/duplicate records. Session/Credential/Audit IDs are allocated while holding the same lock as the append.

Authentication audit uses a dedicated CENTRAL writer and the existing recursive redaction helper. It must not silently route through the legacy `writeAuditLog_()` active-workbook writer.

When login creates a session but the required audit append fails, the code attempts to revoke the just-created session before failing the login response. The raw bearer token must never appear in audit rows, logs or error messages.

## 6. Required tests

- CENTRAL-only read/write: no active workbook or generic table helper calls.
- Missing table/header mismatch fails without sheet creation/header mutation.
- Password success, incorrect password/failure counter, lockout, ineligible Administrator and duplicate username/credential handling.
- Google token invalid/expired/wrong audience/unverified email and successful CENTRAL user/session/audit path.
- Session create/revoke, unique Token_Hash enforcement, duplicate hash fail-closed, expired/revoked/missing logout idempotence.
- Audit redaction and audit-failure session compensation.
- Credential creation and all-session revocation use CENTRAL; User Admin auth-table direct reads/writes use explicit central helpers.
- Existing dispatcher/request-context, four read-service, page-access and all current MDB07 suites remain passing.

## 7. Verification boundary

All implementation validation is source/mock-only using a shared-global Apps Script compatibility harness. Native Node, deployed Apps Script runtime, browser, live Script Properties/Sheets/Drive, GitHub Actions and production deployment remain separate unperformed gates.


## 8. Implementation and compatibility verification checkpoint — 2026-12-26

The CENTRAL auth lifecycle and write-boundary source changes are now present in `Security.gs` and `MultiDatabaseAuthorization.gs`. The password/Google login and logout paths use CENTRAL identity/session storage and the CENTRAL auth write helpers; session issuance is audited centrally with compensation on audit append failure. The User Admin auth credential/session paths in `Code.gs` use the explicit CENTRAL helpers. Runtime ensure/repair of authentication tabs is not used by the ordinary login path.

Latest registered test results:
- `multi_database_central_auth_lifecycle.test.js`: 10/10
- `multi_database_central_auth_storage.test.js`: 8/8
- `multi_database_central_auth_user_admin_paths.test.js`: 4/4

The complete current MDB07 selected regression set passes 118/118 across 15 suites in the isolated shared-global V8 compatibility harness. This supersedes the earlier "approved implementation scope" / not-yet-implemented framing as a source/mock status statement; it does not certify native or live runtime behavior.

Native Node, deployed Apps Script, browser, Script Properties/Sheets/Drive, GitHub Actions and production deployment remain separate unperformed gates. No live auth session, user, permission, credential or spreadsheet operation was run.
