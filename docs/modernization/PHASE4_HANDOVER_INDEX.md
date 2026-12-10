# PMS-VRY Phase 4 Handover Index

**Repository:** [vryburanfh-prog/PMS-VRY](https://github.com/vryburanfh-prog/PMS-VRY)  
**Consolidation PR:** [#108 — Phase 4 integration and workflow improvements](https://github.com/vryburanfh-prog/PMS-VRY/pull/108)  
**PR state:** Draft / Open / Unmerged  
**Application/schema/test validation head:** `19b57aa692e732d5f7ae55d9386b71de32ba4b38`  
**Canonical schema version:** `2026-12-09-source-first-3` — 47 required source-derived tables, zero optional compatibility tabs, zero required header gaps.  
**Handover package workflow:** [Build Phase 4 Source Handover Package](https://github.com/vryburanfh-prog/PMS-VRY/actions/workflows/build-phase4-handover.yml).

## Handover contents

The downloadable `PMS-VRY-Phase4-Source-Handover.zip` contains:

- `appsscript/`: repository-root Apps Script `.gs` source and HTML application templates.
- `src/`: supporting calculation, adapter, dashboard, and contract modules.
- `tests/`: regression suites and test fixtures.
- `docs/`: modernization roadmap, Phase 4 cross-module audit log, transaction regression matrix, source release-gate review, Change Set and idempotency runbooks, source-derived database schema manifest, fresh database initialization specification, and TEST environment workflow.
- `.github/`: CI workflows and supporting repository scripts.

## Automated validation evidence

The exact application/schema/test head `e1526e7778e65b5e6d79624eb7cb4e4dd8864190` passed all three free GitHub Actions workflows:

| Workflow | Result |
|---|---:|
| Project Controls | 821 / 821 |
| Project Health | 243 / 243 |
| PMO Snapshot Insert Integrity | 236 / 236 |
| **Total** | **1,300 passed / 0 failed** |

The handover package build succeeded on the exact current application/schema/test head: [run #48311714225](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48311714225).

## Schema and hierarchy disposition

- Active hierarchy: **Project → Main WBS → Activity → Sub-Activity → Task**.
- The retired Sub-WBS tab, API, form fields, foreign-key headers, archive path, and legacy parent fallback are absent from active runtime source.
- The manifest has 47 required ordered-header tables (44 `DB_CONFIG.TABS` plus 3 auxiliary tables), zero optional compatibility tabs, and zero `Sub_WBS_ID` / `Related_Sub_WBS_ID` fields.
- Schema status is `SOURCE_SCHEMA_APPROVED` and `authoritativeForFreshInitialization=true`, but approval permits guarded creation of a separate fresh spreadsheet only. `liveDatabaseMutationAuthorized=false`.
- The source-sync workflow checks the existing TEST project's `appsscript.json` and refuses to push unless `webapp.executeAs = USER_ACCESSING`. It preserves the existing manifest and does not publish a WebApp deployment.

## Important limitations

- These are Node, VM, mock, and static checks. They do not prove live Apps Script runtime behavior, real Google identity/authorization, deployed browser behavior, Google Sheets concurrency, or actual backup/import/restore behavior.
- The handover ZIP is a source archive, not a ready-to-deploy clasp project. The repository has no `appsscript.json` or `.clasp.json`; no Script ID, spreadsheet ID, OAuth credential, repository secret, Script Property value, or deployment credential is included.
- The isolated `PMS-VRY-INTEGRATION-TEST` Apps Script project and spreadsheet remain separate from production. No source sync, spreadsheet initialization, database binding, TEST WebApp deployment, or live acceptance has been performed.
- No unresolved legacy header gaps remain in the source-derived schema. Phase 5 implementation has not started.

## Phase boundary and disposition

Phase 4 source-level retirement, schema reconciliation, regression coverage, and handover documentation are assembled. PR #108 remains Draft/Open/Unmerged. No production deployment, clasp synchronization, migration, live spreadsheet modification, or production data change was performed.

Live runtime and deployment acceptance remain separate release gates and are explicitly unverified. Production remains untouched.

## Artifact retention

The GitHub Actions artifact is retained for 30 days from its build. Download and store a permanent copy in your secure project records if required.


## 2026-12-10 — user deactivation and assignment consistency

- Corrected `apiToggleUserStatus()` so deactivation updates the user profile and every related active or internally inconsistent `Project_Assignments` row under the same script lock. Assignment status is set to `Inactive`, `Is_Active` to `FALSE`, and `Last_Updated` to the transaction timestamp.
- Added exact, case-sensitive header preflight for the source-defined `Users.Is_Active` and `Project_Assignments` fields. A mismatch such as `Is_active` now fails clearly before mutation instead of being silently ignored by the generic update helper.
- Added fresh read-back verification for the Users row and each changed assignment. Transaction compensation restores only the fields owned by this operation and refuses to overwrite unrelated concurrent changes.
- Reactivation restores the user account only; historical project assignments remain inactive and require explicit reassignment. This avoids reviving assignments that may have been intentionally revoked.
- The Users administration table now has regression coverage requiring visible `Active` and `Inactive` badge text.
- Exact tested source/test head: `4a503d7eb550e198d9c61e5fa032c432eff837a5`.
- Project Controls: **850 passed / 0 failed** — [PR run #5058](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129595).
- Project Health: **243 passed / 0 failed** — [PR run #3629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129439).
- PMO Snapshot Insert Integrity: **239 passed / 0 failed** — [PR run #5643](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129529).
- **Total: 1,332 passed / 0 failed.** Phase 4 handover package build succeeded — [PR run #691](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48482129458).
- These are source-level Node/VM/mock/static checks, not deployed Apps Script or live Google Sheets acceptance. No TEST source sync, Script Property change, database initialization/binding, WebApp deployment, production mutation, or paid service occurred.


## 2026-12-10 — canonical project-assignment access and lifecycle separation

This checkpoint supersedes the earlier blanket statement that every related assignment's `Assignment_Status` is set to `Inactive` during user deactivation.

- Added the canonical `isProjectAssignmentActive_()` policy across project-assignment reads and synchronization paths: access requires an `Active` lifecycle state and an enabled `Is_Active` flag. Blank lifecycle status remains compatible only for legacy rows; terminal and unknown states fail closed.
- User deactivation disables operational `Is_Active` flags on active or inconsistent related assignments. It transitions `Assignment_Status` to `Inactive` only when the prior state is `Active` or blank. `Completed`, `Revoked`, `Removed`, and unknown lifecycle values are preserved rather than rewritten.
- The transaction verifies each row against its own intended after-image and compensates only transaction-owned fields. Checkbox values are compared semantically, while rollback restores the exact original stored value and preserves unrelated changes.
- User reactivation still does not revive historical project assignments; explicit reassignment is required.
- Exact tested source/test head: `0d773b663fb88c54d870ae4c4bbfa5641c539d46`.
- Project Controls: **854/854 passed** — [run #48485078663](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078663).
- Project Health: **243/243 passed** — [run #48485078746](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078746).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48485078719](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078719).
- **Total: 1,336 passed / 0 failed.** Handover package build succeeded — [run #48485078681](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078681); artifact SHA-256: `9c9c4cd5ce4b10356756f950dc806709511de5b9f6a3b8855baffcd8869aa1c4`.
- These remain source-level Node/VM/mock/static checks. No TEST source synchronization, database mutation, TEST WebApp deployment, LIVE change, production mutation, merge, or paid service occurred.


## 2026-12-10 — preserve assignment lifecycle history during user profile edits

- Corrected `apiUpdateUser()` so email/role synchronization updates only assignments that satisfy the canonical operational-access policy `isProjectAssignmentActive_()`.
- Completed, revoked, removed, and unknown lifecycle rows are no longer rewritten when a user profile changes. Active and legacy-blank active rows remain synchronized; requested project changes continue through `syncUserProjectAssignments_()`, which creates a new active assignment rather than reviving a terminal row.
- Added a regression test that checks the operational-assignment guard and confirms historical lifecycle states are excluded from profile synchronization.
- Exact tested source/test head: `916e6c6c3edcfd756cae2c770745cde19c93c47c`.
- Project Controls: **855/855 passed** — [run #48487013403](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013403).
- Project Health: **243/243 passed** — [run #48487013352](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013352).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487013386](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013386).
- **Total: 1,337 passed / 0 failed.** Handover package build succeeded — [run #48487013359](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013359); artifact SHA-256: `c1fb44b9ab409f68e5fb857f3efe0e4a5fa23927393821e04594defb9e34bac4`.
- These remain source-level Node/VM/mock/static validations. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — unified assignment authorization and protected deletion history

- Extended the canonical `isProjectAssignmentActive_()` rule into `Security.gs` authentication-context construction. User administration, project-assignment synchronization, and authenticated project scope now share one fail-closed rule: only Active (or legacy-blank) lifecycle state with an enabled `Is_Active` flag grants project scope. Unknown lifecycle values no longer become active merely because they are not on a denylist.
- Hard deletion now refuses accounts with any Project_Assignments history. The account must be deactivated instead, preserving assignment lifecycle records and their attribution. Existing governed-work and pending-approval deletion guards remain in force. The UI confirmation text now explains this boundary.
- Regression coverage includes the canonical authentication-scope policy and the hard-delete assignment-history guard.
- Exact tested source/test head: `5c96f767dd4de38ac6e9e4b5ed0ec1b7ad654aac`.
- Project Controls: **857/857 passed** — [run #48487713158](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713158).
- Project Health: **243/243 passed** — [run #48487713044](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713044).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487713047](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713047).
- **Total: 1,339 passed / 0 failed.** Handover package build succeeded — [run #48487713052](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713052); artifact SHA-256: `16c0dbfc94645381dca799549fe1fc0f9077dba66c8509cdbea2162fd14bff67`.
- These are source-level Node/VM/mock/static validations only. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — credential and session persistence verification

- Password credential creation now invalidates the credential-table cache and verifies the exact inserted `Credential_ID`, username, user link, active flag, password salt/hash, and metadata before the user-creation transaction can commit. Username uniqueness remains enforced inside the atomic generated-ID insertion callback.
- Administrator password reset now verifies the persisted credential after-image (all original fields plus the reset patch) before revoking sessions or writing the success audit event. Mismatches enter the existing compensation path; no password material is included in error text.
- Shared `revokeUserAuthSessions_()` now re-reads each targeted session under the mutation lock and verifies the exact `Revoked_At` transaction timestamp and unchanged session identity fields. A mismatch enters the same rollback path, so user deactivation, role/email changes, and password resets cannot report success on an unverified session revocation.
- Regression tests cover credential insert read-back, reset after-image verification, and session revocation after-image verification.
- Exact tested source/test head: `9f92fe7d702759c5fbf6e0d557eb0b92844aedd2`.
- Project Controls: **860/860 passed** — [run #48488468314](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468314).
- Project Health: **243/243 passed** — [run #48488386275](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488386275).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48488476223](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488476223).
- **Total: 1,342 passed / 0 failed.** Handover package build succeeded — [run #48488468310](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468310); artifact SHA-256: `309c653815dcb6ab70828dc8f58e21611f10e97a332eb69d2f9218954e2dde7c`.
- All validations remain source-level Node/VM/mock/static checks. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — assignment lifecycle integrity and WBS regression gate

- `syncUserProjectAssignments_()` now fails closed before any assignment write if a user's active `Project_Assignments` history contains multiple active rows for the same project, or an active row has a missing project/assignment identity. It also blocks duplicate active `Assignment_ID` values. The helper no longer silently chooses one row while leaving another active.
- This preserves the lifecycle model: `Users.Is_Active` controls the user's overall account, while `Project_Assignments.Assignment_Status` and `Project_Assignments.Is_Active` govern project-specific access and retain inactive history. Reactivating a user does not silently revive prior project assignments; explicit reassignment is required.
- Added regression coverage proving duplicate active assignment preflight runs before writes.
- Updated an outdated WBS rollback test assertion to match the existing complete before-image comparison, rather than an obsolete literal field comparison.
- Exact tested source/test head: `28fd6ce9b6a173a3253e42c3187d0d7daec02951`.
- Project Controls: **873/873 passed** — [run #48495124820](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124820).
- Project Health: **247/247 passed** — [run #48495124889](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124889).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48495124903](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124903).
- **Total: 1,359 passed / 0 failed.** Handover package build succeeded — [run #48495124927](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48495124927); artifact SHA-256: `8f41db3f2c49a965aed0b1ff64ef5d12a5fd113900fe88e3c1c84862712f84d2`.
- Validation is source-level Node/VM/mock/static CI only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — Progress Log save/review after-image verification and compensation

- Added `progressPersistedFieldsMatch_()` to verify persisted Progress Log and linked Activity fields while normalizing spreadsheet checkbox, numeric and Date read-back representations.
- Progress Log create and update now verify their intended field after-images before appending success audit entries. Schedule-linked Activity progress is verified before project progress roll-up.
- Progress Log review now verifies the persisted decision and linked Activity patch before continuing. On failure it restores only fields still matching the transaction-owned after-image, preserves unrelated concurrent edits, removes only audit rows created by the failed attempt, and recalculates hierarchy progress after Activity restoration.
- Added regression coverage for review/save after-image verification, compare-before-restore behavior, and checkbox/numeric/date normalization. Updated the older review-compensation test to assert safe compare-before-restore behavior instead of the removed unconditional overwrite.
- Exact tested source/test head: `16350148b2a9ea57273fb837238bb5a0ff54d31a`.
- Project Controls: **876/876 passed** — [run #48496023723](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023723).
- Project Health: **247/247 passed** — [run #48496023761](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023761).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48496023851](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023851).
- **Total: 1,362 passed / 0 failed.** Handover package build succeeded — [run #48496023771](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496023771); artifact SHA-256: `dcd7f0508b769791140b80f3c9c704be5a42e3b81876073701bb834d14499d23`.
- These are source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared save compensation read-back verification

- The shared `saveRecordAndAuditUnderLock_()` compensation path now verifies the restored update before-image after applying a rollback patch. A helper that returns without persisting the restoration is reported as incomplete rollback.
- For failed creates, the helper now invalidates the table cache and verifies that the generated-ID row is durably absent after compensating deletion. A no-op or partial delete can no longer be treated as successful compensation.
- Added regression tests for a non-persisting update restoration and a no-op create compensation delete.
- Exact tested source/test head: `618bd340edb14f0fb1ad35ff5e719767236b055d`.
- Project Controls: **876/876 passed** — [run #48496345778](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345778).
- Project Health: **247/247 passed** — [run #48496345363](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345363).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48496345360](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345360).
- **Total: 1,362 passed / 0 failed.** Handover package build succeeded — [run #48496345505](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48496345505); artifact SHA-256: `291f7455e4b8dbb15250401e1b888ccebd754db2a2f6b97a8a99b9610312b499`.
- Validation remains source-level Node/VM/mock/static CI only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.
