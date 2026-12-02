# PMS-VRY Preliminary Source Audit

**Repository:** PMS-VRY, main branch  
**Reviewed source files:** Security.gs, Database.gs, Code.gs, index.html, Presentation.html, ClientDeck.html (targeted source review; not exhaustive)  
**Audit status:** Preliminary source audit; current Phase 1 validation scope and residual risks are recorded below. This is not a live-runtime or production security certification.

## Current disposition (2026-12-02)
**Status:** Source-level remediation and regression coverage are substantially complete. Latest confirmed full regression run **#46815078139 passed 135 tests, 0 failures** on source/test commit `51b1efaa680677d1fd065924b3adff39d38c3fdc` ([run link](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46815078139)); the current PR head adds documentation-only updates after this tested source/test commit. The suite includes a sink-specific test for the active Presentation.html print output and a test that verifies database-import Administrator authorization before Drive/Sheets access and again inside the mutation lock. Live Apps Script runtime/concurrency, browser XSS, and live backup/restore are waived by the user's zero-cost/no-live-testing decision; they remain unverified residual risks, not passed tests. Final consolidated source/diff review and branch ancestry reconciliation remain open.
PR #102 remains an open draft stacked on PR #100; PR #101 is closed unmerged as superseded. No merge or production deployment has occurred. Live runtime, browser, and restore testing are waived by the user's current decision and remain explicit unverified residual risks. Final consolidated diff review and acceptance documentation remain open.
## Summary
The code has useful foundations: a server-side role permission ceiling, project assignment checks, API allowlisting, direct API auth wrappers, hashed bearer-session storage, 8-hour sessions, trusted-admin allowlist, and script locks around several database writes. The app also appears to have many project-controls modules already. The priority is to validate security boundaries and integrity of multi-step operations, then improve controls and workflow capabilities rather than rebuild.

## Findings and recommended priority

### P1 — High (source remediation implemented; runtime acceptance pending): ID allocation is not atomic with insertion
**Evidence:** generateNextId_ in Database.gs scans current table records and computes max+1. API handlers commonly call this separately from insertRecord_, whose script lock protects the append but not the earlier ID calculation. Concurrent requests can allocate the same ID before either append occurs.
**Impact:** Duplicate record identifiers, overwrite/update ambiguity, failed links or corrupted audit/reference relationships.
**Remediation in PR #102:** Added `insertRecordWithGeneratedId_` and `insertRecordWithProvidedId_`, both of which hold the shared ScriptLock across ID collision checks, header mapping, append, and cache invalidation. Migrated all 19 generated-ID call sites in `Code.gs` and `Security.gs`; a static inventory test prevents active legacy allocator call sites. Caller-supplied project IDs are checked for duplicates inside the same critical section. **Still open:** real concurrent-create tests in an isolated Apps Script project and spreadsheet.
**Severity:** High (integrity risk; practical exposure depends on concurrent usage).

### P1 — High: Password credential hashing uses a custom PBKDF2-HMAC-SHA256 implementation
**Evidence:** `hashPassword_` performs 120,000 HMAC-SHA256 iterations using the password as the HMAC key and the salt plus block index as the input.
**Validation added in PR #102:** `tests/password-hash-vectors.test.js` checks 1- and 2-iteration known-answer vectors and compares the configured 120,000-iteration output with Node's `crypto.pbkdf2Sync`. GitHub Actions run #46682184941 passed **95 tests, 0 failed**. This confirms the algorithmic byte/XOR/base64 behavior in the Node harness.
**Impact:** The implementation remains custom code and needs validation in the actual Apps Script runtime. Brute-force resistance also depends on password policy and throttling.
**Remaining work:** Measure the 120,000-iteration runtime cost in Apps Script; verify compatibility with Apps Script byte-array semantics; review password policy, salt entropy, account-level abuse controls, lockout recovery, and password-reset/session-revocation behavior. Do not treat the Node harness as a live runtime benchmark.
**Severity:** High until live runtime/performance and broader authentication controls are accepted.

### P1 — High: Login throttling may be bypassable / lacks global controls
**Original finding:** Failed_Attempts was read from a cached record and updated separately, so simultaneous failures could lose increments and undercount lockouts.

**Remediated in PR #102:** `updatePasswordLoginState_` now reads, checks, increments, locks, and resets password failure state under a script lock using the credential sheet row. It applies the five-failure/15-minute policy atomically and invalidates the credential cache after writes. A mocked-runtime regression test verifies increment, threshold lock, blocked further increments, reset, and lock release.

**Additional remediation in PR #102:** credential usernames and user emails are checked for duplicates inside the atomic insert lock. User creation now compensates failures across Users, Auth_Credentials, Project_Assignments, and the trusted-admin Script Property while retaining the shared lock; pre-existing legacy email-based assignments are restored rather than deleted. Regression coverage is included in the latest 104-test passing run. Google ID-token claims now safely parse and validate audience, authorized party, subject, issuer, email verification, expiry, and issued-at bounds. **Still open:** global throttling across accounts, IP-independent controls unavailable in Apps Script, admin recovery flow, lockout auditing, unknown-user timing, and live concurrent-runtime verification.
**Severity:** High residual risk until broader controls and runtime validation are complete.


### P1 — High: Google token validation and network error handling needs hardening
**Evidence:** Google sign-in validates token via tokeninfo endpoint, checks audience, issuer, email_verified and expiry. It uses UrlFetchApp.fetch with muteHttpExceptions, then JSON.parse after 200. Need verify timeout/error behavior, claim validation (including subject), and token handling/redirect URI context.
**Impact:** Authentication failures, edge-case acceptance risks or unhandled exceptions if response is malformed.
**Recommendation:** Add strict JSON/error handling and verify standard claims; validate sub and nonce if applicable to the client flow, use Google-supported verification approach, add timeout where available, audit invalid auth attempts without logging tokens.
**Severity:** High review priority; no confirmed token-validation bypass in this targeted inspection.

### P1 — High: Direct API guard coverage and public endpoints require complete inventory
**Evidence:** Dispatcher allowlist and wrapper install exist. Public deck endpoints are explicitly handled in doGet; comments say they remain outside dashboard private API. A complete inventory is needed to confirm every exported callable API is guarded and every public endpoint has narrowly scoped, expiring token access.
**Impact:** Unauthorized read/write exposure if an exported API or public endpoint is unguarded.
**Recommendation:** Compare all global API functions with allowlist and guard installation; classify public functions; test unauthenticated calls, role restrictions, project assignment restrictions, and token expiry/revocation.
**Severity:** High review priority; not a confirmed bypass.

### P2 — Medium: Script lock is used for row writes, but not all mutations use shared helpers
**Evidence:** Database helpers lock writes and batch contiguous cell updates. Some project-control delete paths directly call sheet.deleteRow without visible shared lock or cache invalidation; further direct-write inventory is needed.
**Impact:** Concurrent edits, stale cached records, audit and mutation inconsistency.
**Recommendation:** Centralize all mutating operations through lock-protected DB helpers, ensure cache invalidation, and include audit logging in the mutation transaction pattern (Apps Script/Sheets cannot provide true multi-sheet transactions).
**Severity:** Medium.

### P2 — Medium: Audit logging may fail after data mutation
**Evidence:** Some handlers mutate records then call writeAuditLog_ separately. writeAuditLog_ generates an ID and inserts audit record. If audit insert fails after business write, change may occur without an audit entry.
**Impact:** Incomplete accountability and recovery trail.
**Recommendation:** Make audit failure behavior explicit; log mutation/audit status, retain immutable before/after snapshots, consider a pending-audit/repair mechanism and alert. Avoid claiming transaction semantics.

### P2 — Medium: Input validation and field allowlists need a broad audit
**Evidence:** Registry save handler copies payload into cleanRecord and assigns ID/Project_ID, with limited generic validation. Some values have custom validation, but no complete field allowlist is visible in this targeted sample.
**Impact:** Unexpected fields, malformed values, sheet/formula injection, invalid cross-record references.
**Recommendation:** Add module-specific schema validation, allowed fields, date/enum/numeric validation, safe URL handling, formula-injection defenses for imports/exports, and relationship/project ownership validation.

### P2 — Medium: Cached table data and cache invalidation consistency
**Evidence:** Script cache used for table records, with helper invalidation in some CRUD helpers. Need inventory of direct writes and cross-table dependent caches.
**Impact:** Stale data in UI, permission/config updates delayed or inconsistent.
**Recommendation:** Centralize mutations, invalidate affected caches, and use short TTL for permission/configuration caches or bypass caches for security-sensitive decisions.

### P2 — Medium: UI rendering uses innerHTML extensively
**Evidence:** index.html dynamically builds module HTML with innerHTML. Targeted review identified raw sheet-backed fields in Project Controls Registry, WBS/Schedule, Project Register/Portfolio, Progress Logs, Weekly Reports and their printable exports, Team Workload, Procurement, Financials, Governance Audit Logs, and portfolio roll-up views.

**Remediated in PR #102:** dynamic text in those reviewed tables/cards/exports is escaped; project register edit payloads are passed through a safe JS argument helper; registry links are restricted to HTTP(S), escaped, and rendered with `noopener noreferrer`. Tests assert the escape points and parse inline JavaScript after replacing the Apps Script template directive.

**Still open:** full taint tracing across the remaining innerHTML paths, especially other modules and export surfaces, plus browser-based XSS verification.
**Impact:** XSS remains possible in any unreviewed rendering path.
**Severity:** Medium residual risk.


### P2 — Medium: Google Sheets is the current datastore and needs scale controls
**Evidence:** Database helpers read full table ranges; getTableRecords_ materializes all rows and columns. The project data is spreadsheet-backed.
**Impact:** Latency, Apps Script quotas, concurrency limits and execution time as data/users grow.
**Recommendation:** Instrument execution duration and row counts, batch reads/writes, paginate or filter server-side, monitor cache hit rate and sheet growth; define a migration threshold based on measured metrics.

## Strengths already present
- Role normalization and server-side permission ceiling.
- Trusted Administrator email allowlist.
- Project-assignment checks on permission assertions.
- API allowlist and auth wrappers around listed private APIs.
- Bearer token digests stored in Auth_Sessions; session expiration and revocation.
- Password account login restricted from Administrator role.
- Script locks around several write helpers.
- Audit logging helpers and cache invalidation helper.
- Frontend helper escapeHtmlSafe_ appears frequently in module rendering; full coverage still needs review.

## Next audit work (Phase 1)
1. Inventory every api* and exported/global function; compare allowlist/guards and inspect public token endpoints.
2. Review project-ownership checks and payload handling for every write API, especially imports, backups, template/fresh-database operations, financial/procurement/workload, approvals, and audit/admin endpoints.
3. Trace frontend values into HTML/attributes/URLs/inline JS, including Presentation.html.
4. Review backup/restore and import/export for destructive behavior, permissions, validation, formula handling, and audit.
5. Build test matrix: unauthenticated, each role, unassigned project, assigned project, cross-project record ID, invalid payload, concurrent create/update, deleted/archived record, expired/revoked session.
6. Confirm backup restore on a non-production copy before any remediation deployment.

## Additional targeted review notes (API inventory and transfer/public endpoints)

- The API inventory includes project WBS, schedule, progress, reports, workload, procurement, financials, portfolio, PMO digest, escalation, snapshots, database transfer, and presentation endpoints. Most inspected project APIs include server-side permission assertions; continue checking every endpoint and permission mapping.
- Destructive database reset and import functions include Administrator/transfer checks, lock use, and pre-operation full-spreadsheet backups. These controls are positive, but restore tests, backup access/retention, and import formula/data validation remain to be verified.
- Public client deck access is intentionally token-based. Published deck retrieval validates token shape and publication status but no expiry field was visible in this inspected function. Review token entropy, revocation/archiving, sharing scope, sensitive fields in deck JSON, and whether expiry is needed for the business use case.
- Direct deletion paths in several module APIs appear to delete sheet rows and then audit separately. Confirm they are protected by shared locking and cache invalidation; centralize where they are not.
- API inventory scanning found no obvious missing assertion in the sampled WBS depth compatibility endpoint (it calls the privileged WBS assertion), nor in the project-module report endpoint (it asserts module view permission and filters by project).

This update remains a targeted static review; it does not substitute for execution-based testing, full taint analysis, or a security assessment of deployment settings and Apps Script scopes.


## Phase 1 remediation status update (2026-11-28)

### PMO snapshot insertion integrity — PR #100
- **Change under review:** snapshot ID allocation and sheet append are serialized under a script lock; lock release is in a `finally` block.
- **Collision prevention:** the code locates the `Snapshot_ID` column by header, reads existing IDs while holding the lock, and retries generated six-digit suffixes when a collision is detected.
- **Regression coverage:** static source tests plus a Node mocked-runtime test exercise header-column mapping, collision retry, lock-before-append, release-before-audit ordering.
- **CI:** latest branch commit `5ead126d78cac52c18ec970cdaa99a15765f07c1` passed both push and PR checks. This is a mocked runtime, not execution inside Google Apps Script.
- **Status:** open PR; not merged or deployed. Real Apps Script concurrency/runtime validation remains pending.
- **Known limitation:** the business-data append and subsequent audit-log insert are not atomic across sheets. An audit failure can occur after the snapshot row has been written; this remains a tracked reliability issue.

The remediation is narrowly scoped and does not establish that other table IDs are protected from concurrent allocation. The broader ID-generation finding remains open until creation handlers are inventoried and tested.


### Bulk insert cache invalidation — remediated in PR #100
- The initial observation was that `insertRecords_` did not invalidate cacheable-table caches after bulk writes.
- Call-site inventory found the current bulk helper use is for `Project_Assignments`, which is not in the cacheable-table list; no current cacheable-table caller was identified.
- **Remediation:** `insertRecords_` now calls `invalidateTableCache_(tabName)` after the successful bulk write, preventing stale cache if future bulk callers use a cacheable table.
- Added a regression test in the PR workflow. This is a preventive fix; the initial observation was not confirmed as a current user-impacting defect.


### Direct project-record deletion — remediation in PR #100
- Targeted source inventory identified five API deletion paths using `sheet.deleteRow(existing._rowIndex)` after a prior table read: registry records, weekly reports, team workload, procurement, and financial records.
- This pattern could act on a stale row index if concurrent operations shift rows between the read and delete, and it bypassed the shared locking/cache invalidation helper.
- **Remediation:** all five paths now call `deleteRecordsByIds_`, which locates rows by ID under a script lock and invalidates applicable caches. A regression test asserts these APIs use the shared helper instead of row-index deletion.
- Audit log writes remain after the deletion and are not part of a cross-sheet transaction; that limitation remains.

### General ID allocation — confirmed and remediated in PR #102
- Source inventory identified 14 `generateNextId_` call sites in `Code.gs` across 13 API/function paths.
- The unlocked allocator was replaced at every active call site by `insertRecordWithGeneratedId_`, which holds the script lock while reading IDs, allocating, header-mapping, appending, and invalidating cache. Caller-supplied project IDs use `insertRecordWithProvidedId_`, which performs duplicate checking and append under one lock.
- **Status:** all 14 inventoried call sites are migrated on PR #102. A static test gate asserts that no active `generateNextId_` calls remain in `Code.gs`. Consolidated Node CI passed on commit `5ff95f3d61c0e86bd70e9937a9e65bbbeb7e641b`; the subsequent creator-assignment placeholder correction is also covered by the successful CI run.
- **Still pending:** live Apps Script concurrent-create/runtime validation in an isolated non-production spreadsheet. Multi-table operations and audit writes are not transactional.




## Presentation.html hardening follow-up (2026-12-01)

- **Remediation committed to PR #102 branch:** manager/client filter values and labels are HTML-escaped; registry loading/error keys and WBS option values/labels are escaped; registry badge and cell text uses escaped values; registry links are restricted to HTTP(S) and escaped before insertion.
- Added `tests/presentation-html-hardening.test.js` and included `Presentation.html` in workflow path triggers and the test command.
- **Validation status:** CI run #649 passed for an earlier remediation commit, before the follow-up workspace placeholder escaping/test. Latest-head CI validation is pending. Browser/runtime validation remains outstanding; the static findings are not evidence of a demonstrated exploit.


### Additional Presentation sink review (2026-12-01)

Further context-sensitive review found additional dynamic values in Presentation.html that were not limited to the earlier registry paths: permission module names, portfolio client/manager/status cells, client-deck error/history/preview fields and URLs, and daily/weekly report print output. These were hardened using the existing escape helper; deck share links are restricted to HTTP(S). Regression tests were expanded to assert the added escaping paths.

**Validation:** latest commits include these changes and tests; latest-head CI result is not yet confirmed. Treat static source findings as potential injection paths; no exploit was demonstrated. Full remaining sink audit and browser/runtime validation remain open.


### CI regression-test correction (2026-12-01)

The first workflow run including the expanded Presentation tests failed because one assertion used an invalid JavaScript regular expression (46 of the 47 test files/subtests reported successful; the new test file failed to parse). The regex assertion was replaced with a direct source-string check. The corrected commit is awaiting a fresh workflow run. This is a test harness syntax failure, not an application runtime failure.


### Latest Presentation regression suite CI validation (2026-12-01)

- Run #658 failed on an invalid regex syntax in the new test file; the assertion was corrected.
- Run #660 failed on brittle source-pattern assertions; the tests were rewritten to use stable string checks.
- **Run #661 completed successfully** on commit `e9fa7cd19014534e05cf34602e80872c12087bc2`. The expanded security regression tests are CI-validated. This does not complete the full audit or replace Apps Script/browser runtime testing.


### Additional renderer hardening round (2026-12-01)

Follow-up review of remaining dynamic HTML sinks found raw data fields in WBS tree IDs, baseline approval/remarks fields, project-register health/location, team-workload assignments and resource-rollup labels. These were escaped with the shared helper, including attribute contexts for workload scope. Regression checks were expanded. CI validation for this additional round is pending.


### Additional renderer hardening CI result

Workflow run #665 completed successfully for the follow-up WBS, baseline, project-register, and workload renderer hardening and regression assertions. Remaining source audit and runtime/browser acceptance work is still open.


### Project register and print view follow-up (2026-12-01)

Additional unescaped values were found in the Project Register table and the print view for daily/weekly reports. The register Client/Status/Health cells now escape values, and its edit payload is passed through the safe argument helper and parsed by the edit handler. Print view project header, client/PM, and weekly report text fields are escaped. Added regression assertions. CI validation pending.


### Project register / print view CI validation

Workflow run #669 completed successfully on the Project Register and report print-view hardening with expanded regression assertions. The remaining source audit and runtime/browser acceptance items remain open.


### Daily progress log renderer follow-up (2026-12-01)

The daily progress log table renderer was further hardened: date, scope label, quantity, reported progress, submitter, approval status, and notes are escaped before insertion into HTML. Regression assertions were added for these output expressions. CI status for this commit is not yet available; the source review and real Apps Script/browser runtime checks remain incomplete.


### Weekly report and workload option renderer follow-up (2026-12-01)

Further review found raw dynamic values in weekly report card headings/period/progress/remarks and workload Sub-WBS options, plus a project-manager value in the weekly-report form input attribute. These were escaped with the shared helper and regression assertions added. CI for this follow-up is pending at the time of this note; full source audit and runtime/browser validation remain incomplete.


### Admin user inline action argument follow-up (2026-12-01)

The two Presentation.html user-management renderers previously embedded User_ID values into inline handlers using JSON.stringify or manually escaped apostrophes. Those renderers now use the shared safeJsArg_ helper for toggle/status/edit arguments, with regression assertions added. CI validation for this change is pending.


### Registry filter and heading escaping follow-up (2026-12-01)

The controls-registry renderer contained unescaped status-filter option values/text from record status fields, and column headings were inserted without escaping. Both are now escaped; regression assertions were added. CI validation pending.


### Executive audit and cross-work item payload follow-up (2026-12-01)

The executive dashboard audit table previously rendered timestamp, actor, action, entity, and summary values without escaping. These now use the shared HTML escaping helper. The Cross-Module Work "Escalate" inline handler previously serialized an object directly into a single-quoted HTML attribute; it now passes a safely encoded JSON string and parses it in the handler. Regression assertions added. CI validation pending.


### Registry schema label/argument follow-up (2026-12-01)

Escaped schema-provided registry field labels, registry keys and search placeholders, and registry singular labels. The module reload inline-handler argument now uses safeJsArg_ rather than single-quoted interpolation. Regression tests added; CI pending.


### Authorization regression coverage expansion (2026-12-01)

Added static regression assertions that high-impact administrator endpoints retain explicit administrator checks (user update/reset/delete and database backup/template/import/fresh-reset operations), and that the public published-deck token endpoint continues to validate 32-character hex tokens and published status, failing closed for invalid/archived tokens. These are source-level guard checks only; they do not replace live Apps Script identity/authorization tests. CI pending.


### CI verification for expanded authorization tests (2026-12-01)

The authorization coverage expansion was validated by GitHub Actions run 46658035703 on commit 080c39ffb7636ebdf109a79cfdd103ff7ecb3001; result: success. The checklist access constraint remains: live Apps Script testing cannot be performed from this session because the Google Drive integration is disabled by administrator policy.


### P1 — High: Concurrent deletion could remove the final trusted Administrators

**Finding confirmed in PR #102 source review (2026-12-01):** `apiAdminDeleteUser` counted active trusted Administrator accounts before acquiring the script lock. Two concurrent requests could both observe two active trusted Administrators, pass the last-admin check, then each delete one account.

**Remediation committed in PR #102:** The handler now acquires the script lock before re-reading the target user, counting active trusted Administrators, writing the audit record, and deleting the user and related access records. The existing deletion helpers detect the already-held script lock and do not reacquire it. A regression test asserts that the last-admin check and user deletion remain inside the same critical section and that the lock is released in `finally`.

**Validation status:** Source-level regression added. GitHub Actions result for the latest head must be confirmed; Apps Script concurrency validation remains outstanding. This is a remediation of the identified race, not proof of live-runtime correctness.


**CI follow-up (2026-12-01):** The first regression-test run exposed an over-escaped newline assertion in the new test (not an application-code failure). The assertion was corrected. GitHub Actions run [#46661087415](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46661087415) completed successfully on code/test commit `4f61d466ec0f918df44c619bf34fce589edf9265`. This validates the Node/mock regression suite only; it does not replace Apps Script live concurrency testing.


### Consolidated HTML sink hardening and syntax validation (2026-12-01)

Follow-up source inspection found additional unescaped sheet/API-backed values in the project overview dashboard, WBS/schedule weights and duration fields, baseline revision display, progress-log print output, workload allocation, procurement/financial tables, portfolio roll-up, and client-deck history/preview. These were escaped before HTML insertion in both Presentation.html and index.html. Client-deck share links are now restricted to HTTP(S) before insertion; error text and WBS option values/labels are escaped.

Inline action payloads for escalation promotion/edit/resolve, cross-module escalation, and administrator user actions were changed to use the shared safe JavaScript argument serializer. Corresponding handlers parse serialized JSON strings defensively. This replaces direct JSON serialization or manual apostrophe escaping in the reviewed handlers.

Direct source inspection also found two literal newline escape sequences in Presentation.html that interrupted JavaScript statements. Those were corrected. A new tests/html-inline-script-syntax.test.js extracts the non-empty inline script blocks from both HTML templates, substitutes the Apps Script template expression, and compiles each block with Node's JavaScript parser.

**Validation:** GitHub Actions run [#46664513703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46664513703) completed successfully. The run includes the expanded HTML hardening regression tests and the new inline-script syntax test. This is source-level and parser validation only; it does not replace browser-based XSS testing, a live Apps Script runtime test, or the remaining full taint-tracing review. No merge or production deployment was performed.


### Trusted Administrator invariant expansion and nested-lock correction (2026-12-01)

A follow-up backend review found that protecting only user deletion was insufficient: deactivation through apiToggleUserStatus and role/sign-in-email changes through apiUpdateUser could also remove the final active trusted Administrator. These three user-mutation paths now acquire the same ScriptLock, refresh the caller's authorization after lock acquisition, re-read the target record inside the critical section, and prevent removing the final active trusted Administrator. Deletion only applies the last-admin restriction when the target itself is an active trusted Administrator.

The new role/status checks are covered by regression assertions in tests/api-auth-coverage.test.js. The shared-lock design also exposed a nested audit-write concern: writeAuditLog_ uses insertRecordWithGeneratedId_, which previously attempted to acquire a lock unconditionally. Both atomic insert helpers (generated-ID and caller-provided-ID) now check lock ownership, acquire only when needed, and release only locks they own. tests/atomic-generated-id-insert.test.js now covers nested lock reuse and lock ownership.

**Validation:** GitHub Actions run [#46667538510](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46667538510) completed successfully. It ran the consolidated Node/mock regression suite, including administrator invariant coverage, atomic insert lock-ownership tests, HTML hardening tests, and inline-script parsing for both templates. No merge or production deployment was performed. Live Apps Script concurrency and browser validation remain outstanding.


### Final user-administration serialization and server syntax checks (2026-12-01)

Extended the same shared-lock and fresh-authorization pattern to user creation and administrator password reset. The complete user-administration set reviewed in this pass is now serialized: create, update/role/email change, deactivate/reactivate, reset password, and delete. The atomic insert helpers' lock-ownership behavior allows nested credential and audit inserts to execute without reacquiring or releasing the caller's lock.

The syntax regression suite was extended to parse Code.gs, Database.gs, and Security.gs as JavaScript in addition to the inline scripts in Presentation.html and index.html.

**Validation:** GitHub Actions run [#46668575131](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46668575131) completed successfully. It includes the expanded user-administration authorization/locking assertions, nested atomic-insert lock tests, HTML sink tests, and server/HTML syntax checks. Live Apps Script concurrency, browser XSS testing, backup/restore, and remaining full taint review remain outstanding. No merge or deployment.


### Database backup/import/reset serialization (2026-12-01)

The high-impact database transfer operations were reviewed for stale authorization and overlap with destructive changes. The backup-copy, template-copy, start-fresh, and Google Sheets import handlers now acquire the shared ScriptLock and execute the database-transfer administrator authorization check after lock acquisition. The destructive reset/import handlers revalidate inside their existing critical sections; backup/template creation now serialize with those operations so they cannot read/copy a partially-mutated database.

Regression assertions for all four paths were added to tests/api-auth-coverage.test.js. GitHub Actions run [#46669248647](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46669248647) completed successfully, including server-source syntax validation. This does not replace a live backup/restore/rollback rehearsal or Apps Script runtime testing.


### PR stack overlap review (updated 2026-12-01)

Open draft PRs #101 and #102 still target the same PR #100 base and remain sibling branches with overlapping Code.gs, Database.gs, and Security.gs changes. The previously identified PR #101 lock-protected mutation paths and related integrity behaviors have now been ported onto the newer PR #102 branch, including escalation upserts, activity/dependency rollback, progress-log/review serialization, client-deck and digest-trigger serialization, Phase 18/19 schema initialization, trusted-admin/auth-table locking, and the backup/restore runbook. A function-level comparison found no remaining missing ScriptLock coverage among functions that PR #101 had explicitly locked.

The older PR #101 test file was not carried forward because it asserted stale helper signatures and implementation names; its relevant scenarios were adapted into current-branch regression tests. **Disposition:** do not merge #101 and #102 independently. PR #101 was closed unmerged as superseded by PR #102 on 2026-12-01. PR #102 is the sole consolidated remediation PR, stacked on PR #100. Neither PR #100 nor PR #102 has been merged. The latest source/security regression run [#46684065393](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46684065393) passed 102 tests with 0 failures; a subsequent CI-workflow-only change passed [#46685318094](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46685318094). A final full diff review and Phase 1 runtime acceptance remain required before merge.


### Mutation-scope reconciliation from sibling PR #101 (2026-12-01)

Repository comparison confirmed PR #101 and PR #102 diverged from the same PR #100 base. Rather than merge the sibling branches independently, selected missing lock protections from PR #101 were ported onto the current PR #102 branch and adapted to its newer atomic-ID helpers.

The following Code.gs mutation paths now acquire the shared ScriptLock around their full read/validate/write sequence and release only a lock they own: project creation (including creator assignment), Main WBS create/update, Sub WBS create/update, activity/dependency synchronization, progress-log create/update, and progress-log review/approval. Project creation now removes the inserted project row if creator-assignment insertion fails. The existing reentrant insert helpers allow generated-ID and audit writes to reuse the caller's lock.

The following Security.gs helpers now use lock-aware critical sections: authentication credential/session table initialization and trusted-Administrator allowlist set/add/remove. Password login-state increments continue to use the dedicated locked update helper in this branch.

**Validation:** Code.gs, Database.gs, Security.gs, and tests/api-auth-coverage.test.js passed JavaScript syntax parsing in the connector runtime. Regression assertions were added for the mutation lock scopes, project rollback, and trusted-admin/auth-table lock ownership. GitHub Actions run [#46672478641](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46672478641) was queued at the time of this update; CI result is pending. This is not live Apps Script concurrency validation.

**Remaining reconciliation:** PR #101 also contains activity/dependency failure-recovery logic and additional direct-write hardening paths that still require a function-by-function comparison against the newer PR #102 implementation. Do not merge sibling PRs independently.


### Client-deck and scheduled-digest concurrency follow-up (2026-12-01)

Ported the missing critical-section protections identified in sibling PR #101. Client presentation sheet initialization is now lock-aware; deck publication scans existing Deck_ID values, allocates a timestamp-based ID with a collision suffix, and inserts the complete record under one shared lock using the provided-ID atomic helper. This avoids same-second deck ID collisions and append races. Scheduled PMO digest configuration now refreshes administrator permission inside a shared lock that serializes Script Properties updates and trigger replacement.

Regression assertions cover both paths. The consolidated CI run #46673060895 failed only on a faulty source-order assertion in the new trusted-admin removal test (the nested read is evaluated before the outer setter even though its text appears later). The assertion was corrected in commit 4ec834400a5f14accd9c833c2d6d57c07446e334; the corrected commit 4ec834400a5f14accd9c833c2d6d57c07446e334 passed GitHub Actions run #46673196686 with 85 tests passed and 0 failed. JavaScript syntax parsing of Code.gs, Database.gs, Security.gs, and tests/api-auth-coverage.test.js also passed.


### Activity recovery and remaining Phase 1 lock reconciliation (2026-12-01)

Ported the activity/dependency failure-recovery behavior from sibling PR #101 into the newer PR #102 implementation. Activity create/update and dependency synchronization now retain prior activity/dependency state; on dependency synchronization failure, the handler removes a newly created dependency, restores the previous activity and dependency rows for updates, or deletes the newly created activity. Audit logging occurs only after dependency synchronization succeeds. The activity mutation lock is lock-aware and reuses an outer caller lock when present.

Also made Phase 18 and Phase 19 sheet initialization lock-aware. Client-deck initialization now occurs inside the deck publication critical section, followed by a header-based Deck_ID collision scan and atomic provided-ID insertion. Digest trigger configuration uses fresh administrator authorization under its trigger/property lock.

**Validation:** GitHub Actions run #46674394863 passed **87 tests, 0 failed**. This is the latest consolidated Node/mock regression run; it is not live Apps Script concurrency validation. Browser XSS testing and backup/restore rehearsal remain open.


### Escalation integrity and backup/restore documentation reconciliation (2026-12-01)

Ported the remaining escalation upsert hardening from sibling PR #101: the handler now refreshes authorization and performs duplicate-ID detection, existing-record lookup, project-ownership validation, and update/insert under one lock. It rejects ambiguous duplicate Escalation_ID rows and cross-project ownership changes, uses atomic provided-ID insertion for new records, and retains the previous record for audit.

Added the Phase 1 Backup and Restore Runbook to this branch. It documents manual backup verification, non-production configured-tab restore rehearsal, auxiliary/custom-tab reconciliation, and partial-import recovery limitations. Restore rehearsal remains unexecuted.

**Validation:** GitHub Actions run #46675339021 passed **88 tests, 0 failed**. The imported sibling-branch test file was not retained because it asserted outdated helper signatures and lock variable names; its still-relevant coverage was adapted into current-branch regression assertions. No merge or deployment.


### Password-login race closure and full sibling-lock reconciliation (2026-12-01)

Password login now computes the candidate hash from the initial credential snapshot, then acquires the shared ScriptLock, invalidates credential/user caches, re-reads the credential and user, compares the candidate against the current stored hash, updates failed-attempt/lockout state, and creates the hashed session before releasing the lock. This closes the stale-hash/session race where a password reset or account deactivation could otherwise interleave between initial verification and session creation. The audit write occurs after successful session creation.

A function-level comparison against sibling PR #101 now finds no remaining missing ScriptLock coverage among the functions that PR #101 had locked in Code.gs, Security.gs, and Database.gs. The runbook is present on this branch. Remaining work is final direct-write/taint review, live Apps Script concurrency, browser XSS validation, and non-production restore rehearsal.

**Validation:** GitHub Actions run #46675943722 passed **89 tests, 0 failed**.


### Remaining direct-write and authentication serialization pass (2026-12-01)

Extended lock coverage to remaining write paths identified by the static direct-write scan: project update/archive, WBS archive/delete, weighted-progress recalculation, quick Gantt activity updates, project-control registry updates, weekly reports, workload assignments, procurement, and financial records. The shared project progress rollup engine is now lock-aware. Permission seeding and management-view policy updates, logout/session revocation, and Phase 18/19 initialization are also serialized using lock-ownership checks so nested calls reuse the caller's lock.

Google OAuth token verification remains outside the lock to avoid holding the script lock during the network request. After token claims are verified, the user record is re-read under the lock, active status and trusted-Administrator eligibility are checked again, and the session is inserted before releasing the lock.

**Validation:** GitHub Actions run #46676786229 passed **90 tests, 0 failed**. A function-level direct-write scan across Code.gs, Security.gs, and Database.gs found no remaining write-containing functions without a lock or a lock-owning atomic helper (excluding helper-only atomic inserts). This static scan does not prove runtime isolation. Live Apps Script concurrency, browser XSS, and restore rehearsal remain outstanding.


### PMO snapshot consistency window (2026-12-01)

The snapshot capture critical section now includes fresh authorization, Phase 19 sheet initialization, metric aggregation, Snapshot_ID collision scanning, and row insertion. This closes the gap where metric capture previously occurred before the ID/append lock and could combine values from concurrent mutations. The runtime mock verifies lock acquisition before metrics and release after append. GitHub Actions run #46678453467 passed 92 tests, 0 failed. Live Apps Script concurrency validation remains outstanding.


## Additional HTML taint-scan follow-up (2026-12-01)

A follow-up scan of both served templates found that the Project Planned / Actual Progress KPI interpolated project-record fields directly into an HTML string. Although the fields are intended to be numeric, imported or manually edited sheet values should not be trusted as markup. `index.html` and `Presentation.html` now coerce both values using `Number(...) || 0` before interpolation. A regression test was added to `tests/presentation-html-hardening.test.js`; GitHub Actions run #46681293942 passed on source commit `9c89b7dabf5a82515f2c20a3e74e71c71cdcb37d`. Browser-based XSS verification and a complete taint-tracing audit remain open.


## Trusted Administrator bootstrap source-hygiene finding (2026-12-01)

The public repository's previous `InitialSetup.gs` contained literal trusted-administrator email addresses. The current file has been changed to read a one-time `PM_INITIAL_ADMIN_EMAILS` Script Property, validate the values, refuse to overwrite a non-empty trusted allowlist, and delete the temporary property only after the trusted-admin setter succeeds. The setup procedure is documented in `docs/modernization/ADMIN_BOOTSTRAP.md`; `tests/initial-setup-security.test.js` checks the no-literal rule, safe initialization, no-overwrite behavior, and failure retention. CI run #46683294908 passed **100 tests, 0 failed**. **Residual privacy note:** the old literals remain in prior Git history; a coordinated history rewrite would be needed to purge them from all reachable commits. No history rewrite was performed.


## Public-source email hygiene follow-up (2026-12-01)

The source scan found additional hardcoded email literals in the trusted-admin readiness warning and UI example placeholders. Current source now uses the property-based bootstrap warning and generic example.com placeholders; the new `tests/public-source-email-hygiene.test.js` checks all primary application text-source files for non-placeholder email literals. CI run #46684065393 passed **102 tests, 0 failed** on source commit `7f6740c65813348ac33c0c31c11b31a2fa5b7dc1`. Historical Git commits still contain previous literals. The root `PMS_Source Code.zip` archive was removed from `main` in commit `a6c78e65812a4622f0399defc78489d8dd6eaefa` and is absent from both active Phase 1 branches. Its historical Git blob may remain reachable in repository history; no history rewrite has been performed. The archive's compressed payloads were not extracted or scanned before deletion, so their historical contents remain unverified.


## Additional final-review finding — partial user creation rollback (2026-12-02)

The final review traced `apiCreateUser` across the Users, Auth_Credentials, Project_Assignments, and Script Properties stores. The original implementation could leave a partially-created account if a later credential or assignment operation failed after the user row had been appended. The create flow now compensates on failure while retaining the same ScriptLock: it independently attempts cleanup of newly-created assignments, credentials (when the optional auth table exists), the user row, and a newly-added trusted-Administrator allowlist entry. Cleanup failures are logged and surfaced explicitly rather than silently masking an incomplete rollback.

Regression coverage was added to `tests/atomic-generated-id-insert.test.js`. The updated branch triggered [CI run #46687104696](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46687104696), which passed. This is source/static regression validation only; Apps Script failure-injection and real multi-sheet rollback behavior still require the isolated live runtime rehearsal.


### Latest regression result — user creation rollback (2026-12-02)

The initial run after adding the new rollback assertion failed because the test's function-boundary matcher was over-escaped; the source rollback change was not the cause. The matcher was corrected, and the compensation was strengthened to snapshot legacy email-based project assignments and restore those original rows if user creation fails, deleting only assignments created for the failed account. The latest complete Phase 1 regression workflow [#46688188878](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46688188878) completed successfully: **104 tests passed, 0 failed**. The tested PR head is `5d16260ca77322d9d284f2b9609a1fac960cfbe4`. This remains Node/mock/static validation; live Apps Script and browser verification are not covered.


## User-directed testing scope and user-update rollback (2026-12-02)

The user elected to proceed without live Apps Script, Google Sheets, browser, or restore testing to avoid additional cost and manual test-environment work. Phase 1 validation is therefore limited to source review and automated Node/mock/static regression checks. Run [#46695372163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46695372163) passed **105 tests, 0 failed**. This does not establish Google Apps Script runtime compatibility, actual ScriptLock behavior under concurrent execution, real spreadsheet integration, browser XSS resistance, production backup/restore behavior, or Apps Script PBKDF2 performance. Carry these as explicit residual risks; do not describe Phase 1 as fully runtime-verified.

apiUpdateUser() now snapshots the user profile, existing password credential, authentication sessions, affected project assignments (including legacy rows matching old or new email), and trusted-Administrator allowlist before the first mutation. On failure it attempts independent restoration under the same ScriptLock, removes assignment rows introduced by the failed operation, restores pre-existing rows, and reports incomplete rollback. Regression assertions passed in the 105-test run. This is source-level coverage, not live failure injection.


### Administrator deletion rollback and archive cleanup (2026-12-02)

apiAdminDeleteUser() now snapshots the user profile, credentials, sessions, related project assignments, trusted-Administrator allowlist, and prior matching DELETE_USER audit IDs before destructive writes. If any later deletion or allowlist update fails, it attempts to restore all related records under the same ScriptLock, restore the allowlist, remove any audit entry created by the failed deletion attempt, and surface incomplete rollback. Regression assertions passed in run [#46696350148](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46696350148): **106 tests, 0 failed**. This remains Node/mock/static evidence, not live failure injection.

The obsolete PMS_Source Code.zip was removed from main, PR #100's base branch, and PR #102's head branch. Branch cleanup commits are 2b99ee18699836bba9c27ebc2fe406d515b66a81 and 38d603efdc7aca44801c8eb474c95fe68f86a4c2. The ZIP payload was not extracted or scanned before deletion, and historical Git objects may remain.

### Progress roll-up and progress-log rollback (2026-12-02)

The progress recalculation engine now snapshots only the progress fields it changes in Project, Main WBS, and Sub WBS, and restores them if a later roll-up write fails. apiSaveProgressLog() and apiReviewProgressLog() now compensate their log/approval record, linked activity fields, and new audit entries when schedule synchronization or roll-up fails. Regression assertions passed in run [#46698350502](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46698350502): **109 tests, 0 failed**. This does not constitute live Apps Script failure-injection validation.


### User activation/deactivation rollback (2026-12-02)

apiToggleUserStatus() now compensates partial writes to user active status, authentication sessions, trusted-Administrator allowlist, and the operation audit entry. Regression assertions passed in run [#46766043671](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46766043671): **110 tests, 0 failed**. Live Apps Script failure injection remains waived and unverified.


### Project-scoped delete/audit transaction hardening (2026-12-02)

Final source review found several delete APIs that deleted records then wrote audit logs without holding the shared ScriptLock or compensating if the audit write failed. The six WBS/control/report/workload/procurement/financial delete APIs now re-authenticate and re-read records while locked and use a shared rollback helper to restore deleted rows and remove newly-created failed audit entries. The WBS delete guardrails for child records/dependencies and its legacy response fields were preserved. Regression tests updated. GitHub Actions run [#46766643454](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46766643454) passed **111 tests, 0 failures**. Source/mock/static tests only; live failure injection waived.


### Project/report/workload/procurement/financial save transaction hardening (2026-12-02)

The shared save/audit compensation helper now handles create/update and audit failures for Weekly Reports, Team Workload, Procurement, and Financials. Project update now uses the same helper for its update/audit sequence. It restores the previous row on update failure, deletes a newly created row on create failure, removes newly-created audit entries, and surfaces incomplete rollback. Regression assertions added. GitHub Actions push run [#46767663922](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46767663922) passed **114 tests, 0 failures**. Node/mock/static evidence only; live Apps Script failure injection remains waived.


### Project-control, archive, and Main/Sub WBS save rollback (2026-12-02)

The shared save/audit compensation helper now also covers Project Controls registry create/update, Project archive/restore, and Main/Sub WBS create/update. The helper restores prior records or removes new rows and failed audit events on write failure. GitHub Actions run [#46768389936](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46768389936) passed **115 tests, 0 failures**. Source/mock/static only; live failure injection remains waived.


### Activity dependency/audit rollback (2026-12-02)

The activity create/update path already compensated dependency synchronization failures; it now also compensates if the audit write fails after schedule/dependency changes. It restores the activity and prior dependency rows, removes a newly created dependency and failed audit entries, and reports incomplete rollback. Regression assertions added. GitHub Actions run [#46768723075](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46768723075) passed **116 tests, 0 failures**. Source/mock/static only.


### Digest trigger configuration rollback (2026-12-02)

Digest trigger configuration now snapshots Script Properties and existing trigger count, performs configuration and audit under the shared ScriptLock, and compensates property/trigger/audit changes if any step fails. Regression assertion added. GitHub Actions run [#46769037166](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769037166) passed **117 tests, 0 failures**. Source/mock/static only; Apps Script trigger restoration behavior not live-verified.


### Database backup/template copy rollback (2026-12-02)

Backup creation now trashes a newly created backup copy and removes its newly-written audit entry if later audit processing fails. Database template creation trashes the partial template if sheet-copy creation fails. Regression assertions added. GitHub Actions push run [#46769334171](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769334171) passed **118 tests, 0 failures**. Source/mock/static only; actual Google Drive/App Script rollback behavior is not live-tested.


### Password reset and WBS archive/restore rollback (2026-12-02)

Administrator password reset now snapshots credentials and sessions and restores them/removes the failed audit event if later steps fail. WBS archive/restore now uses the shared save/audit rollback helper. Regression assertions added. GitHub Actions push run [#46769648761](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46769648761) passed **120 tests, 0 failures**. Source/mock/static only.


### PMO snapshot and multi-tab database transfer rollback (2026-12-02)

PMO snapshot capture now appends and audits under the shared lock and compensates the snapshot/audit on failure. Start-fresh and database-import now capture per-tab data/formula snapshots before destructive writes, restore the original tabs if an operation or audit fails, and retain the pre-operation backup if rollback fails. Regression assertions added. GitHub Actions run [#46770823158](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46770823158) passed **124 tests, 0 failures**. This is source/mock/static evidence; live Apps Script/Sheets/Drive restoration is unverified.


### Weighted progress rollback (2026-12-02)

Weighted progress recalculation now snapshots the project and Main/Sub WBS progress fields, serializes recalculation and audit, and compensates the snapshots plus failed audit if later steps fail. Regression assertions added. GitHub Actions run [#46771118693](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46771118693) passed **125 tests, 0 failures**. Node/mock/static only.


### Export audit timing and digest-send audit failure behavior (2026-12-02)

CSV export audit events now occur only after CSV conversion succeeds. Digest email dispatch now returns an explicit audit warning if sending succeeded but audit logging failed, avoiding a thrown error that could prompt the caller to resend and duplicate email. Regression assertions added. GitHub Actions run [#46772978664](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46772978664) passed **127 tests, 0 failures**. The subsequent latest-head run [#46773107106](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46773107106) also passed **127 tests, 0 failures** on PR head `416ddac5fc8f941241f6a22afe828dc7c1b9f234`. Source/mock/static only.


### PR base ancestry review finding (2026-12-02)

PR #102 reports base SHA `5684738cf29cd87bc65dd1aaf100348a90f5c374`, while the target base branch currently points to `2b99ee18699836bba9c27ebc2fe406d515b66a81`. The compare operation reports diverged history (head 473 commits ahead, 1 behind) although the PR file list is 25 files and GitHub reports `mergeable=true`, `mergeable_state=clean`. This discrepancy is not resolved; PR remains draft and unmerged. The archive deletion is present in both branch trees but still appears in the PR changed-file list due the stale base metadata. Resolve/refresh the PR base ancestry before considering merge.


## Latest-head validation and migration recovery boundary (2026-12-02)

GitHub Actions run [#46775560786](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46775560786) passed on PR head `276bf708ef07cd669e6aecf8d3b01ea798ff6f94`; its job log confirms 127 tests passed and 0 failed across the complete 11-file Phase 1 regression command. This remains Node/mock/static evidence, not live Apps Script, browser, or Google Drive validation.

`runPMSecurityMigration_()` creates a full spreadsheet copy before applying schema and data changes, but explicitly does not automatically roll back on failure. A failure after mutations begin can leave a partially migrated spreadsheet. The backup is a recovery point, not a transactional rollback. It is a spreadsheet copy and does not capture Script Properties, Apps Script source/deployments, or installable triggers. Treat this as a deployment prerequisite: verify the backup copy, confirm property/trigger configuration separately, and have an operator-approved recovery plan before running migration on production. Actual restore remains unverified.


## Branch ancestry reconciliation finding (2026-12-02)

A fresh compare of `pms-modernization/phase-1-snapshot-integrity-fix` against `main` confirms the divergence is one commit on `main` versus 37 commits on the Phase 1 base branch, from common ancestor `a3ba188fbec49787fae4a9747562d7ca3001cdc7`. The single `main`-side commit is `a6c78e65812a4622f0399defc78489d8dd6eaefa` (`chore: remove obsolete PMS source archive`), which removes `PMS_Source Code.zip`. The Phase 1 base branch has not incorporated this main-side deletion. PR #102's head remains stacked on the Phase 1 base branch and GitHub currently reports the PR as open/draft/mergeable, but the compare still reports diverged history (492 ahead, 1 behind). The difference is now attributable to the obsolete source archive deletion rather than an unexplained application-code conflict. Do not force-push or rebase. A normal merge of current `main` into the Phase 1 base branch (or an equivalent reviewed update) is the safe reconciliation candidate; confirm the resulting tree and PR diff before merge decisions. No branch history was rewritten in this review.


### Final HTML output-sink correction and latest CI (2026-12-02)

The final served-template review confirmed that `Presentation.html` is actively served by `doGet()` for the client-presentation route. Its weekly-report print view interpolated sheet-backed `Project.Client` and `Project.Project_Manager` values into `document.write()` without HTML escaping. Both values are now passed through `escapeHtmlSafe_()`, and a sink-specific regression test asserts the exact print block contains escaped values and no raw interpolation. This also corrects a gap in the prior broad test, which found the escaping expressions elsewhere in the template but did not bind them to this output sink.

GitHub Actions run [#46791505362](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46791505362) passed the complete 11-file Phase 1 regression suite: **128 tests passed, 0 failed**, on head `386a22202460e62fca48ecf1f9c5c74546fed108`. This is automated Node/mock/static evidence only; browser-based XSS validation remains waived and unverified.

**Archive ancestry correction:** the earlier note that `PMS_Source Code.zip` was absent from both the PR #102 base branch and head was incorrect. Current comparison shows `main` has one commit beyond common ancestor `a3ba188fbec49787fae4a9747562d7ca3001cdc7`, and that commit `a6c78e65812a4622f0399defc78489d8dd6eaefa` deletes the archive. The Phase 1 base branch still contains it; PR #102's head deletes it, so the archive deletion appears in the PR diff. This is the one-file main/base ancestry discrepancy, not an application-source conflict. No merge, rebase, or force-push was performed.


### Import authorization and final regression update (2026-12-02)

The source review found that `apiImportDatabaseFromGoogleSheet()` opened a caller-supplied spreadsheet before checking Administrator privilege. Although the later mutation path already reauthorized inside ScriptLock, the pre-lock Drive/Sheets access was unnecessarily reachable by any authenticated user. The handler now calls `assertDatabaseTransferAdmin_()` before `SpreadsheetApp.openById()` and retains the second authorization check after acquiring the lock. A regression test verifies both ordering requirements. The initial test run exposed an old assertion that only considered the first authorization call; that assertion now uses the last occurrence to verify the locked reauthorization as well.

GitHub Actions run [#46791865845](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46791865845) passed the complete 11-file suite: **129 tests passed, 0 failed**, on source/test commit `13c27d0554631829fb4f56acc62996cb6286052e`. This remains Node/mock/static evidence; no live Google Drive or Sheets access was performed.


### Deployment packaging inspection (2026-12-02)

The Phase 1 branch root currently contains the Apps Script source/templates, tests, documentation, and one Node regression workflow. It does not contain an `appsscript.json` manifest, a `.clasp.json` project link, or an Apps Script deployment workflow. The source tree can be packaged for review, but a self-contained/reproducible deployment bundle cannot be finalized from repository contents alone without confirming the target Apps Script project identity and deployment settings. Do not invent a Script ID, web-app access policy, execution identity, or manifest settings. This is a packaging/configuration gate, separate from the 129/129 source regression result. No deployment was attempted.


### Public client-deck token lifecycle review (2026-12-02)

The public deck endpoint accepts a 32-hex-character Share_Token (generated from a UUID), returns only a deck whose status is `PUBLISHED` (or blank/default PUBLISHED), and rejects invalid/missing tokens. The token functions as a bearer link and has no expiry field or in-app revocation API in the current source. The endpoint does honor `Status = ARCHIVED`, so an operator can revoke a link by changing the corresponding Client_Presentations row, but this is currently a manual sheet operation rather than a governed UI action. Treat published deck URLs as public to anyone possessing the link; do not include confidential information unless publication is intended. Add an audited archive/revoke action and expiry policy in a later hardening pass if business requirements need controlled revocation. No source change was made for this observation.


### Published client-deck route correction (2026-12-02)

The generated share URL used `?page=deck&token=...`, but the prior `doGet()` branch loaded the general `Presentation.html` PMO workspace and did not consume the token. Neither existing HTML template implemented the public viewer, so the generated share link did not display the stored deck. The route now validates the token with `apiGetPublishedClientDeckByToken()`, loads a dedicated `ClientDeck.html` viewer, and passes only the validated response as JSON in an HTML-contextually escaped textarea. The viewer renders deck title, summary, slide titles, takeaways, metrics, bullets, and presenter notes exclusively with DOM `textContent`; it does not interpolate untrusted deck data into `innerHTML`. Added `tests/client-deck-public-route.test.js` and included it in the Phase 1 workflow. GitHub Actions run [#46814472916](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46814472916) passed **133 tests, 0 failures** on commit `65f2f6f31ceaf7177f5560510b2ef1162f291e4e`. This is static/Node regression evidence; a live deployed web-app share-link test remains unperformed.


### Safe ancestry reconciliation proposal (2026-12-02)

Opened [PR #103](https://github.com/vryburanfh-prog/PMS-VRY/pull/103) from `main` into `pms-modernization/phase-1-snapshot-integrity-fix`. GitHub confirms it is mergeable and changes only `PMS_Source Code.zip` (the obsolete archive deletion already present on `main`). This is a normal merge proposal; it does not rewrite history or modify application source. It remains open and unmerged. After it is reviewed/merged, re-check PR #102's base SHA and changed-file list. PR #100 and PR #102 remain open; neither has been merged.


## Final Phase 1 integration status — 2026-12-02

This section supersedes earlier status statements in this report that PRs #100/#102/#103 remained open or that ancestry reconciliation was pending.

The Phase 1 integration is merged into `main`. PR #103 synchronized the obsolete archive deletion; PR #100 integrated the PMO snapshot-integrity foundation; PR #102 was synchronized directly to `main` with normal two-parent merge commits (no force push or history rewrite) and merged. Final PR #102 merge commit: `3a7698ee1cd9cb24d9db92596bee8ad5042c7e1f`.

The final consolidated CI run on PR head `64cc6b37247bb8899e41a651757fe2c36f9a5bec` passed **135 tests, 135 passed, 0 failed**. Run [#46825491103](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46825491103). This validates the Node/mock/static regression suite only; it does not establish live Apps Script runtime, browser, Sheets/Drive, installable trigger, or backup/restore behavior.

The obsolete `PMS_Source Code.zip` is removed from the integrated tree. The source includes the dedicated `ClientDeck.html` viewer and its regression tests. Public client-deck URLs remain bearer links without expiry; changing the corresponding row's Status to `ARCHIVED` blocks access. Do not publish confidential content through these links.

### Deployment handover limitation

The integrated repository tree does not contain `appsscript.json`, `.clasp.json`, or an Apps Script deployment workflow. The Apps Script project/script ID, deployment execution identity, and web-app access policy are therefore not established in source control. No deployment was attempted, and no production spreadsheet or Apps Script project was modified. A deployment-ready package still requires those project-specific settings and a verified backup/recovery plan; these values must not be inferred from the code.

**Disposition:** Phase 1 source-code remediation and GitHub integration are complete. Production deployment and live runtime acceptance remain explicitly unverified.
