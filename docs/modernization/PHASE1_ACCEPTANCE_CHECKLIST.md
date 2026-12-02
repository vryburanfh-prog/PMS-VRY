# Phase 1 Acceptance Checklist

**Phase:** Stabilization, audit, security, data integrity  
**Status:** Source-level remediation and regression coverage are substantially complete. Latest confirmed full regression run **#46815078139 passed 135 tests, 0 failures** on source/test commit `51b1efaa680677d1fd065924b3adff39d38c3fdc` ([run link](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46815078139)); the current PR head adds documentation-only updates after this tested source/test commit. Live Apps Script runtime/concurrency, browser XSS, and live backup/restore are waived by the user's zero-cost/no-live-testing decision; they remain unverified residual risks, not passed tests. Final consolidated source/diff review and branch ancestry reconciliation remain open.
**Current branch:** `pms-modernization/phase1-atomic-id-inventory`  
**Stack:** PR #100 (open, based on `main`) → PR #102 (open draft, consolidated Phase 1 remediation). PR #101 was closed unmerged as superseded by PR #102 on 2026-12-01. No PR has been merged and nothing has been deployed.

## Implemented and CI-validated

- [x] Snapshot insertion lock, header-aware collision scan, locked ID-based deletion, and bulk cache invalidation (PR #100).
- [x] PMO snapshot authorization, sheet initialization, metric capture, collision scan, and append now run in one lock-protected critical section; runtime mock asserts the lock begins before metric capture.
- [x] Atomic generated-ID insert helper and caller-supplied-ID insert helper.
- [x] All 19 generated-ID call sites across `Code.gs` and `Security.gs` migrated; static gate prevents legacy allocator call sites.
- [x] Baseline revision allocation and live source-table snapshot capture occur under the insertion lock.
- [x] Password login failure counters and lockout state update under ScriptLock.
- [x] User email and credential username uniqueness checks execute under the insertion lock.
- [x] User creation compensates partial cross-sheet writes: assignments, credentials, user profile, and newly-added trusted-admin allowlist entry are cleaned up under the same ScriptLock; pre-existing legacy email assignments are restored on failure. CI run #46688188878 passed 104 tests, 0 failed. Live Apps Script failure-injection validation remains pending.
- [x] Google ID-token claims are safely parsed and validated (audience, authorized party, subject, issuer, verified email, expiry, issued-at bounds).
- [x] Password hashing matches PBKDF2-HMAC-SHA256 known-answer vectors at 1 and 2 iterations and matches Node `crypto.pbkdf2Sync` at the configured 120,000 iterations; CI run #46682184941 passed 95 tests, 0 failed. Live Apps Script performance/compatibility validation remains pending.
- [x] Removed hardcoded administrator email addresses from `InitialSetup.gs`; bootstrap now reads a one-time `PM_INITIAL_ADMIN_EMAILS` Script Property, refuses to overwrite an existing allowlist, and deletes the bootstrap property only after a successful save. Added setup documentation and five regression tests; CI run #46683294908 passed 100 tests, 0 failed.
- [x] CSV formula-prefix defense has regression tests and preserves numeric negative values.
- [x] Targeted XSS hardening across registry, WBS/schedule, project/portfolio, dashboard summaries, progress logs, weekly reports/print exports, workload, procurement, financials, governance audit, portfolio roll-up, client-deck history/preview, and inline action payloads in both `Presentation.html` and `index.html`. Full source/taint audit and browser validation remain open.
- [x] Inline script syntax regression test parses the non-empty inline JavaScript blocks in both HTML templates after Apps Script template substitution; included in successful consolidated CI run #46688188878 (104 tests, 0 failures).

## Still open / acceptance work

- [x] Remediate identified `Presentation.html` and `index.html` registry/filter/WBS/workspace, client-deck, report-print, and additional dynamic HTML sinks; add regression coverage. Latest complete suite #46688188878 passed 104 tests, 0 failed. A full taint audit and browser/runtime verification remain separate acceptance requirements.
- [x] Live Apps Script runtime, concurrency, browser XSS, and backup/restore tests explicitly waived for this cycle by user decision to avoid additional cost; these are **not passed** and remain unverified residual risks.
- [ ] Source-level review of consolidated PR #102 completed and findings addressed.
- [x] Reconcile the latest confirmed 127-test CI evidence in the acceptance documentation; final consolidated source review remains open.
- [x] Enforce the last-active-trusted-Administrator invariant across deletion, deactivation, and role/sign-in-email changes; all three operations re-authorize and re-read under the shared ScriptLock. User creation and administrator password reset were also serialized with fresh authorization to close stale-privilege races. Regression coverage and server/HTML syntax checks passed in CI run #46669787317. Live Apps Script concurrency validation remains pending.
- [x] Make generated-ID and caller-provided-ID insert helpers lock-aware when called inside an existing critical section, so nested audit writes reuse rather than reacquire/release the caller's ScriptLock; regression coverage passed in CI run #46668575131.
- [ ] Review consolidated PR diff and resolve any findings.
- [ ] PR #100 merged into main after review.
- [ ] PR #102 rebased/stack base updated and merged only after PR #100 and Phase 1 acceptance.
- [ ] No production deployment until acceptance and review.

### Source syntax follow-up (2026-12-01)

Direct inspection of the current PR source found two literal `\\n` sequences in `Presentation.html` that would break JavaScript parsing in the `startEditProject` and controls-registry renderer functions. Corrected in commit `ca9cc4cfa9900af8ee99a2bcdce0010dcd9ffe3c`. CI run #46667538510 includes the inline JavaScript parser for both templates and completed successfully. Browser/runtime validation remains a separate requirement.

## Runtime test guide

See `PHASE1_RUNTIME_TEST_PLAN.md` for the isolated runtime test matrix and evidence requirements.


### Live Apps Script runtime testing access constraint (2026-12-01)

ChatGPT's available Google Drive integration is disabled by administrator policy (`DISABLED_BY_ADMIN` / `NOT_AVAILABLE`), and no direct Apps Script execution/deployment connector is available in this session. Therefore, the live spreadsheet/script cannot be opened or modified from this session and production/live concurrency tests cannot be run here. Continue with source review, mock/runtime harness tests, and CI; isolated live Apps Script validation remains a hard Phase 1 acceptance blocker until authorized connector access is available. Do not run destructive tests against the live database.


### Trusted Administrator invariant and nested-lock follow-up (2026-12-01)

The invariant is now enforced for all identified user mutations that can remove a trusted active Administrator: deletion, deactivation, and role/sign-in-email changes. Each operation re-authorizes after acquiring the shared ScriptLock and re-reads the target before the count/check and mutation. Atomic generated-ID and provided-ID helpers now reuse an already-held script lock and release it only when they acquired it. Regression suite passed in GitHub Actions run #46667538510. Live Apps Script concurrency validation remains a hard acceptance blocker.


### Final user-administration serialization follow-up (2026-12-01)

User creation and administrator password reset now also acquire the shared ScriptLock and perform authorization checks inside the critical section. This prevents a request authorized before a concurrent role/deactivation change from continuing with stale privileges. The source syntax suite now parses Code.gs, Database.gs, and Security.gs in addition to both HTML templates. Latest consolidated CI run #46669787317 passed. Live Apps Script runtime and browser testing remain open.


### Database transfer and backup serialization follow-up (2026-12-01)

The backup-copy, template-copy, start-fresh, and Google Sheets import operations now acquire the shared ScriptLock and perform their database-transfer administrator authorization check inside the critical section. This prevents stale-privilege execution and prevents backups/template reads from overlapping destructive import/reset operations. Regression checks and server-source syntax parsing passed in GitHub Actions run #46669248647. Live runtime/rollback rehearsal remains open.


### PR stack reconciliation status (updated 2026-12-01)

PR #101 and PR #102 were originally sibling drafts against the same PR #100 base. After source, test, and documentation reconciliation, PR #101 was closed unmerged as superseded by PR #102. PR #102 is now the sole consolidated Phase 1 remediation PR. Function-by-function comparison confirmed that PR #102 contains the relevant PR #101 mutation protections, including escalation upserts, activity/dependency rollback, progress-log/review serialization, client-deck and digest-trigger serialization, Phase 18/19 initialization, trusted-admin/auth-table locking, and the backup/restore runbook. PR #102 uses broader shared-lock wrappers in several paths and has corresponding regression coverage in `tests/api-auth-coverage.test.js` and `tests/atomic-generated-id-insert.test.js`.

The older PR #101 test file was not retained because it asserted stale helper signatures; relevant scenarios were adapted into current-branch tests. PR #101 was closed unmerged with a superseded-by-PR-#102 explanation. Do not merge or reopen the old sibling change set; continue review in PR #102 only. PR-stack disposition is complete, while final consolidated diff review and runtime acceptance gates remain open. Latest CI on PR #102 head `442e7f3b` passed in run #46679048721.


### Mutation-scope reconciliation from sibling PR #101 (2026-12-01)

The current Phase 1 branch now serializes project creation (including creator assignment), Main/Sub WBS create/update, activity/dependency synchronization, progress-log create/update, and progress-log review/approval under the shared ScriptLock. Project creation rolls back the project row if creator-assignment insertion fails. Authentication table initialization and trusted-Administrator allowlist set/add/remove operations are also lock-aware. Regression coverage was added for these changes.

Code.gs, Database.gs, Security.gs, and tests/api-auth-coverage.test.js passed JavaScript syntax parsing. GitHub Actions run #46672478641 was queued; CI validation is pending. Live Apps Script concurrency validation remains outstanding.

Activity/dependency failure recovery and direct-write hardening from PR #101 were reconciled into PR #102 and covered by the current mutation regression suite. PR #101 has since been closed as superseded; PR #102 is the single review path.


### Client-deck and scheduled-digest concurrency follow-up (2026-12-01)

Client presentation sheet initialization and deck ID collision checking/insertion are now lock-protected. Scheduled PMO digest configuration now re-authorizes inside the shared lock that updates trigger configuration and replaces triggers. Regression tests were added. Run #46673060895 exposed a faulty trusted-admin removal test assertion; the test was corrected in commit 4ec834400a5f14accd9c833c2d6d57c07446e334. The corrected code/test commit 4ec834400a5f14accd9c833c2d6d57c07446e334 passed GitHub Actions run #46673196686: 85 passed, 0 failed.


### Activity recovery and Phase 18/19 initialization follow-up (2026-12-01)

Activity/dependency synchronization now rolls back partial changes on failure, and audit logging occurs only after dependency synchronization succeeds. Phase 18/19 sheet initialization is lock-aware. Client deck sheet initialization, ID collision scan, and insert now share one critical section. Digest trigger updates refresh administrator authorization inside their lock.

Latest consolidated CI: run #46674394863 — **87 passed, 0 failed**. Live Apps Script concurrency, browser XSS validation, and backup/restore rehearsal remain pending.


### Escalation integrity and backup/restore runbook

Escalation upserts now serialize authorization, duplicate-ID checks, project-ownership validation, and writes; ambiguous IDs and cross-project reassignment are rejected. Added the Phase 1 Backup and Restore Runbook, including a non-production restore rehearsal procedure. The rehearsal has not yet been executed.

Latest consolidated CI run #46675339021: **88 passed, 0 failed**. Live Apps Script concurrency, browser XSS validation, and backup/restore rehearsal remain pending.


### Password-login race closure

Password login now re-reads the credential and user under the shared lock, verifies the current password hash and eligibility, updates lockout state, and inserts the session before releasing the lock. This prevents stale credentials from creating sessions after a concurrent password reset/deactivation.

Latest consolidated CI run #46675943722: **89 passed, 0 failed**. Live Apps Script concurrency, browser XSS checks, and backup/restore rehearsal remain outstanding.


### Remaining write-path and Google OAuth concurrency follow-up

Added shared-lock coverage for project, WBS, progress rollup, Gantt, controls, weekly report, workload, procurement, financial, permission seeding/policy, and auth-session revocation writes. Google OAuth now re-reads user status and trusted-Administrator eligibility under lock and creates the session before releasing it.

Latest consolidated CI run #46676786229: **90 passed, 0 failed**. Live Apps Script concurrency/runtime, browser XSS, and backup/restore rehearsal remain pending.


### PMO snapshot consistency-window correction (2026-12-01)

A comparison with the sibling PR #101 runtime harness revealed that PR #102 originally acquired the snapshot lock only for ID allocation and append, while metric capture happened before the lock. This could archive metrics assembled across concurrent writes. The handler now refreshes authorization, initializes the Phase 19 sheet, captures metrics, checks the Snapshot_ID column, and appends the snapshot under the same ScriptLock. The runtime mock explicitly asserts lock acquisition precedes metric capture and release follows append.

Latest consolidated CI run #46678453467 passed **92 tests, 0 failed**. Live Apps Script concurrency validation remains required.


### Consolidated PR disposition and current CI (2026-12-01)

PR #101 was closed unmerged as superseded after reviewing both source trees, lock coverage, regression tests, and documentation. PR #102 remains the sole consolidated remediation PR, stacked on PR #100. The source commit `442e7f3b3f307e6059ed4c5d0b70b697d2c6d726` passed the `pmo-snapshot-integrity` job in run #46679048721. Subsequent documentation-only commits `557550e3e501fd706b34c15adc8a409b0513168c` and `7f9dc44d6f8b245a16df3bf34d1504d565fccc5f` updated the acceptance checklist and roadmap without changing tested source. Current PR #102 head: `7f9dc44d6f8b245a16df3bf34d1504d565fccc5f`. This confirms mocked/static CI only. Real Apps Script runtime/concurrency validation, browser-based XSS verification, backup/restore rehearsal, and final full-diff review remain required. No PR merge or production deployment has occurred.


### Progress KPI HTML sink follow-up (2026-12-01)

A further static taint scan found that the Project Planned / Actual Progress KPI in both `index.html` and `Presentation.html` interpolated sheet-backed progress fields without numeric coercion. Both values are now converted with `Number(...) || 0` before insertion into HTML. Added a regression assertion to `tests/presentation-html-hardening.test.js`. The updated source and test passed `pmo-snapshot-integrity` in run #46681293942 on source commit `9c89b7dabf5a82515f2c20a3e74e71c71cdcb37d`. This is static/mocked CI, not browser verification.


### Password KDF verification follow-up (2026-12-01)

Added `tests/password-hash-vectors.test.js` and included it in the Phase 1 CI workflow. It verifies the `hashPassword_` implementation against standard PBKDF2-HMAC-SHA256 known-answer vectors (1 and 2 iterations) and compares the configured 120,000-iteration result with Node's `crypto.pbkdf2Sync`. GitHub Actions run #46682184941 passed **95 tests, 0 failed**. This validates the algorithmic implementation in the Node harness; live Apps Script runtime timing/compatibility and abuse-resistance review remain open.


### Trusted Administrator bootstrap source hygiene (2026-12-01)

The repository is public and the previous `InitialSetup.gs` contained literal administrator email addresses. The current file now reads the initial list from the one-time `PM_INITIAL_ADMIN_EMAILS` Script Property, validates the entries, refuses to overwrite an existing allowlist, and deletes the temporary property only after successful persistence. Added `docs/modernization/ADMIN_BOOTSTRAP.md` and `tests/initial-setup-security.test.js`. GitHub Actions run #46683294908 passed **100 tests, 0 failed**. The previous literals remain in historical Git commits; no history rewrite was performed.


### Public-source email hygiene follow-up (2026-12-01)

A repository-wide text-source scan found hardcoded email literals in the trusted-admin warning and UI example placeholders in addition to the initial setup file. These are now removed or replaced with generic example.com placeholders in `Database.gs`, `index.html`, and `Presentation.html`. Added `tests/public-source-email-hygiene.test.js` to enforce this rule. GitHub Actions run #46684065393 passed **102 tests, 0 failed** on source commit `7f6740c65813348ac33c0c31c11b31a2fa5b7dc1`. Historical Git commits still retain previous literals. The root `PMS_Source Code.zip` archive was removed from `main` in commit `a6c78e65812a4622f0399defc78489d8dd6eaefa` and is absent from both active Phase 1 branches. Its historical Git blob may remain reachable; the archive payload was not extracted or scanned before deletion, and no history rewrite has been performed.



### CI trigger integrity follow-up (2026-12-01)

The Phase 1 workflow path filters were consolidated so pull requests and pushes to `pms-modernization/**` both trigger the full regression suite when any primary Apps Script source, either served HTML template, any test file, or the workflow itself changes. This also removes duplicate path entries and closes gaps where changes to `InitialSetup.gs`, `WbsDiagnostic.gs`, or newly added security tests could otherwise fail to trigger CI. The workflow-only commit `20d239ee992fbc3b0f1fe3ac9b0ace8b760cc6c3` triggered GitHub Actions run [#46685318094](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46685318094), which passed. This validates workflow execution, not live Apps Script behavior.

**Current acceptance status remains unchanged:** PR #102 is open/draft and stacked on PR #100; neither has been merged. Full consolidated diff review, isolated live Apps Script runtime/concurrency testing, browser-based XSS verification, backup/restore rehearsal, and a decision on whether to rewrite Git history to remove historical email literals and the deleted archive blob remain outstanding. No production deployment.



### Source archive removal follow-up (2026-12-02)

At the user's request, `PMS_Source Code.zip` was deleted from `main` in commit `a6c78e65812a4622f0399defc78489d8dd6eaefa`. A subsequent check found the path absent from both PR #100's base branch and PR #102's head branch. The ZIP payload was not extracted or scanned before deletion. Deleting the current-tree file does not erase its historical Git blob; no history rewrite has been performed.


### Final-review follow-up — user creation compensation (2026-12-02)

Reviewing the cross-sheet `apiCreateUser` flow identified a partial-write risk: the Users row could remain if a subsequent credential, trusted-admin property, or project-assignment operation failed. The API now attempts compensating cleanup of newly-created assignments, credentials (if present), user row, and newly-added trusted-admin email while still holding the same ScriptLock. Cleanup steps are isolated so one cleanup failure does not prevent attempts at the others; incomplete rollback is surfaced as an explicit error. A regression assertion was added to the atomic ID test suite.

The updated branch passed CI [run #46687104696](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46687104696). This is not a live Apps Script rollback test. The runtime, concurrency, browser XSS, and backup/restore acceptance gates remain open.


### Latest regression result — user creation rollback (2026-12-02)

The user-create compensation now snapshots any pre-existing legacy Project_Assignments rows matched by email and restores those exact rows if a later create step fails. Newly-created assignments and credentials are cleaned up separately, the user profile is removed, and only a newly-added trusted-Administrator allowlist entry is removed. Each cleanup attempt is isolated and incomplete rollback is surfaced explicitly.

The complete suite passed in [run #46688188878](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46688188878): **104 tests passed, 0 failed** on PR head `5d16260ca77322d9d284f2b9609a1fac960cfbe4`. This pass covers the Node/mock/static suite only. Live Apps Script failure-injection, real concurrency, browser XSS, and backup/restore acceptance remain outstanding.


### User-directed testing scope and user-update rollback (2026-12-02)

The user elected to proceed without live Apps Script, Google Sheets, browser, or restore testing to avoid additional cost and manual test-environment work. Phase 1 evidence is limited to source review and automated Node/mock/static regression checks. The latest suite passed **105 tests, 0 failed** in [run #46695372163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46695372163). These tests do not establish Apps Script runtime compatibility, actual ScriptLock behavior under concurrent execution, real spreadsheet integration, browser XSS resistance, real backup/restore behavior, or Apps Script PBKDF2 performance. These are waived for this phase and remain unverified residual risks; do not describe them as passed.

A further source review found that apiUpdateUser() could leave partial state if a later credential, session, trusted-admin allowlist, assignment, or audit step failed. It now snapshots the user profile, credential, sessions, related project assignments (including legacy rows matching old or new email), and trusted-admin allowlist before the first mutation. On failure it attempts independent restoration under the same ScriptLock, removes newly-created assignment rows, restores pre-existing rows, and explicitly reports incomplete rollback. Regression assertions were added. Commits: 3d199823b4797a68141646d6f8e1d3dd5c3d2db7 and e9eec835108f6f3cf876d7036af8367daac74dae.


### Administrator deletion rollback and source archive branch cleanup (2026-12-02)

A source review found that apiAdminDeleteUser() could partially delete sessions, credentials, project assignments, and the user profile if a later deletion or trusted-admin allowlist update failed. It now snapshots the profile, credentials, sessions, related assignments, trusted-admin allowlist, and matching pre-existing DELETE_USER audit IDs before the first destructive write. On failure it restores missing/changed records under the same ScriptLock, restores the allowlist, removes any failed deletion audit entry created by the attempt, and reports incomplete rollback. Regression assertions were added. GitHub Actions run [#46696350148](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46696350148) passed **106 tests, 0 failed**. This is source-level regression coverage, not live Apps Script failure injection.

The obsolete PMS_Source Code.zip file was also removed from the PR #100 base branch (commit 2b99ee18699836bba9c27ebc2fe406d515b66a81) and the PR #102 head branch (commit 38d603efdc7aca44801c8eb474c95fe68f86a4c2), in addition to its earlier removal from main. The ZIP contents were not extracted or scanned before deletion; its historical Git object may remain.

### Progress roll-up and progress-log compensation (2026-12-02)

The project progress engine now snapshots the existing Project, Main WBS, and Sub WBS progress fields it recalculates. If a later batch or project write fails, it independently restores those fields under the same ScriptLock and surfaces incomplete rollback. Snapshots are limited to recalculated columns so unrelated fields and formulas are not overwritten. The progress-log create/update and review APIs now compensate the log/approval record, linked activity fields, and newly-written audit entry if schedule application or roll-up fails. Added source-regression assertions. GitHub Actions run [#46698350502](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46698350502) passed **109 tests, 0 failed**. This remains Node/mock/static evidence, not live Apps Script failure injection.


### User activation/deactivation compensation (2026-12-02)

apiToggleUserStatus() now snapshots the user record, authentication sessions, trusted-Administrator allowlist, and prior matching audit IDs before mutation. If activation/deactivation, session revocation, or audit write fails, it independently attempts to restore the user, sessions, allowlist, and remove the failed operation's new audit entry, while surfacing incomplete rollback. Regression assertions added. GitHub Actions run [#46766043671](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46766043671) passed **110 tests, 0 failures**. This is source/mock/static coverage, not live Apps Script failure injection.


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

CSV export audit events now occur only after CSV conversion succeeds. Digest email dispatch now returns an explicit audit warning if sending succeeded but audit logging failed, avoiding a thrown error that could prompt the caller to resend and duplicate email. Regression assertions added. GitHub Actions run [#46771653478](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46771653478) passed **126 tests, 0 failures**. Source/mock/static only.


### PR base ancestry review finding (2026-12-02)

PR #102 reports base SHA `5684738cf29cd87bc65dd1aaf100348a90f5c374`, while the target base branch currently points to `2b99ee18699836bba9c27ebc2fe406d515b66a81`. The compare operation reports diverged history (head 473 commits ahead, 1 behind) although the PR file list is 25 files and GitHub reports `mergeable=true`, `mergeable_state=clean`. This discrepancy is not resolved; PR remains draft and unmerged. The archive deletion is present in both branch trees but still appears in the PR changed-file list due the stale base metadata. Resolve/refresh the PR base ancestry before considering merge.


### Latest-head regression confirmation (2026-12-02)

GitHub Actions run [#46775560786](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46775560786) completed successfully on PR head `276bf708ef07cd669e6aecf8d3b01ea798ff6f94`. The job log confirms **127 tests, 127 passed, 0 failed** across the complete 11-file Phase 1 regression command. This is Node/mock/static validation only and does not replace the explicitly waived live Apps Script, browser, or restore tests.

### Security migration recovery boundary (2026-12-02)

`runPMSecurityMigration_()` creates a full spreadsheet copy before schema/data changes and performs a required-sheet preflight, but its catch handler explicitly does not attempt automatic rollback. A failure after the first schema or data mutation may leave the working spreadsheet partially migrated. The backup is a manual recovery point, not a transaction. The migration backup covers the spreadsheet file; Script Properties, Apps Script source/deployments, and installable triggers must be managed separately. Do not run this migration against production until the backup is opened/verified and an operator-approved recovery plan is in place. Live restore behavior remains unverified.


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


## Final integration checkpoint — 2026-12-02

- [x] PR #103 merged: Phase 1 base synchronized with main's obsolete archive deletion.
- [x] PR #100 merged into `main`: PMO snapshot insert-integrity foundation.
- [x] PR #102 synchronized to `main` using normal merge commits; no history rewrite.
- [x] PR #102 merged into `main` at `3a7698ee1cd9cb24d9db92596bee8ad5042c7e1f`.
- [x] Final consolidated GitHub Actions run [#46825491103](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/46825491103): **135 passed, 0 failed** on the final PR head.
- [x] Obsolete `PMS_Source Code.zip` removed from the integrated tree.
- [x] Public client-deck route and data-minimization regression coverage included.

### Acceptance limits — not passed / not performed

- [ ] Live Apps Script execution and concurrency checks — waived; no live test performed.
- [ ] Live Google Sheets/Drive integration and import/backup/restore rehearsal — waived; no live test performed.
- [ ] Browser-based XSS and public share-link verification — not performed.
- [ ] Installable trigger and production deployment verification — not performed.
- [ ] Deployment bundle with project manifest and clasp project link — blocked: repository does not contain `appsscript.json`, `.clasp.json`, or deployment workflow. Project ID, execution identity, and web-app access policy are not available in the repository and were not guessed.

**Status:** Phase 1 source remediation and GitHub integration are complete. Production deployment and live runtime acceptance are not certified by the automated tests and remain separate handover gates. No production system was changed.
