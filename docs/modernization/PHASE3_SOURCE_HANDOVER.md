# Phase 3 Source Handover and Release Hold

**Checkpoint date:** 2026-12-05  
**Pull request:** #105 — Phase 3 scheduling, progress standards and API architecture foundation  
**Branch:** pms-modernization/phase3-scheduling-progress-api-foundation  
**Status:** Draft / open / unmerged  
**Deployment status:** Not deployed to production; no live spreadsheet data has been changed.

## 1. What this handover covers

This document records the source-level work that can be handed over for review and the conditions that still prevent Phase 3 from being called release-complete. It is not a production deployment authorization.

The current Phase 3 source includes:
- Main WBS → Activity → Sub-Activity → Task hierarchy, with Activity-only execution supported when no Sub-Activities or Tasks are needed
- Weighted progress roll-up, including accepted-quantity leaf execution
- Scheduling, dependencies, baselines, EVM and governed change-set workflows
- Project-scoped ownership and archived-ancestor validation
- Re-parent preflight for Activity, Sub-Activity and Task nodes where governed references retain prior ancestry
- Compensating rollback for shared save/delete transactions, EVM transactions, change sets, execution-child saves, dependencies and progress recalculation
- Versioned API request validation and 89 endpoint-specific response schemas
- Scoped CSV export and source-level parity checks across the main and presentation clients

## 2. Latest source verification

The current PR head after response-contract expansion is `177c094dcf93de10abdade08cd2b0262686beaf9`. It adds 25 read-response contracts to the prior registry, bringing the total from 64 to 89. Exact-head CI: Project Controls 518 passed / 0 failed (run #47452010522); Project Health 175 passed / 0 failed (run #47452010550); PMO Snapshot Integrity 187 passed / 0 failed (run #47452010592). Total: 880 passed / 0 failed.


The latest code checkpoint before the documentation-only handover update is:
- Code/test commit: 708c5d2ab9129275c38b6bc0ba93131fea4466e9
- Project Controls: 516 passed, 0 failed
- Project Health: 175 passed, 0 failed
- PMO Snapshot Integrity: 187 passed, 0 failed
- Total: 878 passed, 0 failed

These are automated repository tests. They do not prove deployed Apps Script behavior, actual Google account permissions, browser acceptance against the deployed app, or migration correctness against a live spreadsheet.

## 3. Release gates still open

Do not remove the Draft/release hold while any of these remain unresolved:
1. Durable idempotency for ordinary legacy mutations. V2 request IDs remain correlation identifiers; they are not universal idempotency keys.
2. Complete cross-module reference and side-effect matrix for all archive, delete, restore and re-parent paths.
3. Exhaustive failure-injection coverage for every individual business transaction. Shared primitives and major transaction families have coverage, but not every endpoint has been independently fault-injected.
4. Remaining meaningful endpoint response schemas beyond the current 64.
5. Full dashboard, Gantt, progress, EVM, report and export parity across both clients.

## 4. Acceptance that must be performed outside this source-only workflow

The following are explicitly **not verified** here:
- Apps Script deployment and execution in the target Google account
- Real-user identity, role and project-assignment checks in the deployed web app
- Browser acceptance of dashboard, Gantt, presentation/deck, reports and CSV exports
- Migration rehearsal against a disposable copy of the actual Google Sheets database
- Restore/recovery rehearsal using a real backup copy

Because live testing is not available in this workflow, these checks are skipped rather than represented as passed.

## 5. Safe handover sequence after source gates close

1. Keep PR #105 unmerged until the source release gates above are closed and the PR head has fresh green CI.
2. Create and verify a separate backup copy of the target Google Sheets database. Do not use the production spreadsheet as a test fixture.
3. Use a disposable spreadsheet copy with the same tab names and headers for migration rehearsal. Verify required headers and optional legacy tabs against the schema migration runbook.
4. Deploy a test version of the Apps Script web app against the disposable spreadsheet and verify execution identity, authorization, hierarchy saves, progress roll-up, dependency changes, EVM, reports and exports.
5. Record the test deployment URL/version, spreadsheet copy identifier in the operator's secure records, test account roles, test results, and any migration warnings. Do not put credentials or secret IDs in this repository.
6. Rehearse the documented restore procedure against the disposable spreadsheet and verify that the backup is usable.
7. Only after those checks pass should the PMO owner authorize production deployment and a controlled production migration.

## 6. Cost and safety constraints

- Continue using the existing free GitHub Actions workflows; do not enable paid runners, paid integrations or spending-limit increases.
- Do not commit source credentials, OAuth tokens, spreadsheet IDs that are intended to remain private, or user data.
- Do not deploy or mutate production data as part of source-only verification.
- Treat missing or inconsistent project ownership, archived ancestry, and uncertain transaction journals as fail-closed conditions requiring reconciliation.

## 7. Related documents

- [Phase 3 Roadmap](ROADMAP.md)
- [Phase 3 API Inventory](PHASE3_API_INVENTORY.md)
- [Phase 3 Schema Migration Runbook](PHASE3_SCHEMA_MIGRATION_RUNBOOK.md)
- [Phase 3 Change Set Contract](PHASE3_CHANGE_SET_CONTRACT.md)


## 8. Latest source-only continuation — 2026-12-05

The response registry has been expanded from 96 to **100 endpoint-specific contracts**. New contracts cover authenticated session context, weighted-progress recalculation summary, the public client-deck response container, and the Start Fresh backup/reset result. The PMO digest email response allows an empty auditWarning string while still validating its type when present. Regression coverage includes valid and malformed response payloads.

The latest code/test head for this continuation is 25f56be3a51f43c3d1e2c3a7c955b11f26bc703b; a follow-up documentation commit records the final scope boundary. Exact-head CI must be refreshed after documentation updates.

### Runtime acceptance items explicitly excluded by the user
These are not Phase 3 tasks and will not be used to block source-level completion:
- Real Google account identity and role authorization acceptance
- Deployed Apps Script runtime behavior
- Browser acceptance of dashboards, Gantt, reports and exports
- Disposable Google Sheets migration and restore rehearsal

They remain **unverified**, not passed. The Phase 3 source closeout will rely on code review, deterministic Node/mock/static regression suites, repository-level consistency checks and free GitHub Actions. No live deployment, live spreadsheet mutation, paid service, paid runner or spending-limit adjustment is authorized.

### Remaining source-level gates
1. Safe durable idempotency for eligible legacy mutation flows; V2 requestId remains correlation-only. Do not add payload-hash deduplication or per-attempt UUIDs as a substitute.
2. Broader cross-module foreign-key/reference and side-effect coverage for archive/delete/restore/re-parent flows beyond the currently protected families.
3. Additional endpoint-specific failure-injection tests for uncovered mutation families, beyond shared audit, EVM, change-set, execution, dependency and progress compensation.
4. Both-client parity and static regression coverage for dashboard, Gantt, progress, EVM, reports and exports.
5. Fresh all-green CI on the final PR head and consistent roadmap/inventory/handover/PR metadata.


## 9. WBS archive safeguards — 2026-12-05

Main WBS and Activity archive APIs now fail closed when governed cross-module records still reference the node. The new preflight checks Progress Updates, Financial Monitoring, Team Workload, Risks, Quality, EVM, CPM dependencies and Unified Actions as applicable, and rejects matching records with missing/inconsistent project ownership. Active child execution records remain a separate parent-archive blocker. The helper is covered by VM tests for financial references, ownership mismatch, active dependencies and an unreferenced node.

Exact-head source verification at 8327957efdcbe0491cdd5be067d3d921a943f34d: Project Controls 521 passed, Project Health 175 passed, PMO Snapshot Integrity 188 passed; 884 total, zero failures. This is Node/mock/static evidence only.


## 10. Final repository checkpoint for this continuation — 2026-12-05

Current PR head: 601c23c6aefbf6dd3f217fb33cb700723a667815. Latest source/test implementation head: 8327957efdcbe0491cdd5be067d3d921a943f34d. All three PR workflows passed on the current exact PR head:
- Project Controls: 521 passed / 0 failed (run #47453745991)
- Project Health: 175 passed / 0 failed (run #47453746064)
- PMO Snapshot Integrity: 188 passed / 0 failed (run #47453746048)
- Total: 884 passed / 0 failed

The V2 response registry contains 100 endpoint-specific contracts. The seven remaining API declarations without richer response schemas are retired/disabled or success-only administrative/delete endpoints; their success/error outcome is still subject to the common V2 envelope. The user's four runtime exclusions remain out of scope and unverified. The remaining work is source-level idempotency design, broader cross-module reference coverage, additional mutation failure-injection and any remaining static client-parity gaps. Phase 3 is not marked complete while those source-level gates remain open.


## 11. Additional Unified Action source-reference protection — 2026-12-05

Issue deletion through the Project Controls registry now checks for Unified Actions whose source module is Issues. Weekly Report deletion checks for Unified Actions whose source module is Weekly_Reports. Both paths block deletion while the governed action remains linked; Issue deletion uses the shared change-set delete preflight. Tests cover the Issue preflight behavior and Weekly Report API wiring.

Exact-head CI on 41166d4d01fc6c6a025e32fd8a6a895eb264ce36 passed Project Controls 523, Project Health 175 and PMO Snapshot Integrity 188 (886 total, zero failures).


## 12. Exact PR-head verification refresh — 2026-12-05

The current PR documentation head `22effd58e26d4a038c80a1025f5fa6cef2bf70a9` has now completed all three existing free GitHub Actions workflows successfully:
- Project Controls Tests — run #47454385399: passed.
- Project Health Tests — run #47454385357: passed.
- PMO Snapshot Insert Integrity Tests — run #47454385486: passed.

The latest source/test implementation checkpoint remains `41166d4d01fc6c6a025e32fd8a6a895eb264ce36`, with 523 Project Controls, 175 Project Health and 188 PMO Snapshot Integrity tests passing (886 total). The documentation-only PR head is now also green across all three workflows. The response registry has 100 endpoint-specific contracts across 107 application API declarations.

This verification refresh closes the stale exact-head CI item only. It does not close the remaining source-level gates: durable client-intent idempotency for eligible legacy mutations, a complete cross-module reference/side-effect matrix, additional mutation-family failure injection, and any outstanding client parity gaps. These must not be reported as complete without implementation and regression evidence. The four user-excluded runtime acceptance activities remain unverified and out of scope. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation occurred.


## 13. Mutation rollback and failure-injection expansion — 2026-12-05

Added explicit compensation-failure tests to `tests/save-record-audit-transaction.test.js` and `tests/evm-apps-script-api.test.js`.

Covered failure paths:
- Shared save/update helper: primary update mutates then throws; restoring the before-image also throws; helper must surface “automatic rollback was incomplete”.
- Shared delete helper: deletion partially removes a row then throws; reinsertion also throws; helper must surface incomplete rollback.
- EVM create helper: a partially persisted record cannot be removed; helper must surface incomplete rollback.
- EVM update helper: a partial update throws and the before-image restoration also fails; helper must surface incomplete rollback.
- Existing change-set transaction tests cover reverse-order compensation across multiple operations, partial writes for update/create/delete, rollback-failed journaling, and blocking replay of Prepared or Rollback_Failed transactions.
- Existing governance tests verify write endpoints acquire the ScriptLock before refreshing permissions and project assignments.

Exact PR head `a20bb6daea4462c16eb2c1b171f2114c13b8ba74` passed all three free GitHub Actions workflows:
- Project Controls: 528 passed / 0 failed
- Project Health: 175 passed / 0 failed
- PMO Snapshot Integrity: 188 passed / 0 failed
- Total: 891 passed / 0 failed

This closes source-level item 2 for the mutation families and compensation paths listed above. These are Node/mock/static tests; they do not prove deployed Google Sheets contention behavior. Real Google-account concurrency/runtime checks remain explicitly excluded and unverified. PR #105 remains Draft/open/unmerged, with no production deployment or live spreadsheet data mutation.


## 14. Fingerprint-bound idempotency for approved change sets — 2026-12-05

The approved change-set transaction now enforces the same durable replay invariant in the Node transaction engine as the Apps Script adapter:
- A canonical JSON representation of the validated change-set request is SHA-256 fingerprinted.
- The fingerprint is persisted in the transaction journal before domain writes begin.
- A retry using the same stable `changeSetId` and identical canonical request returns the committed replay result without repeating domain writes or audit.
- Reusing that transaction ID with a different request, or encountering a committed legacy journal without a verifiable fingerprint, is rejected before any new mutation.
- Regression tests cover exact replay, changed-payload key reuse, missing-fingerprint journal rejection, and no duplicate domain/audit writes.

**Boundary:** This closes the idempotency parity gap for the approved change-set workflow, where `changeSetId` is a caller-stable transaction key and the journal already exists. It does **not** make ordinary legacy CRUD endpoints idempotent. The V2 gateway's `requestId` remains a per-call correlation identifier (the gateway generates one when none is supplied), and the existing clients do not yet send a stable per-user-intent key that can be safely replayed. No payload-hash deduplication or per-attempt UUID is introduced. Extending this to ordinary legacy mutations requires a separately designed client key contract plus a durable receipt/result ledger and endpoint-specific recovery semantics; until then, those legacy calls must not be advertised as safe to retry after an ambiguous timeout.

The implementation is source-level only. It does not claim Apps Script runtime/Sheets atomicity beyond the existing ScriptLock/journal/compensation model. Real deployed runtime acceptance remains excluded by the user's instruction.


## 15. Idempotency implementation verification — 2026-12-05

Source/test checkpoint: `5a79354b8ff97243aa3803cc6d9f3585f7bce28e`.

The Node change-set transaction engine now computes the SHA-256 fingerprint from the canonical validated change-set, persists it in the journal, and compares it against any existing journal before status-specific replay/recovery handling. This matches the Apps Script adapter's fail-closed fingerprint check for Committed, Prepared, Rollback_Failed and other existing journal states. Exact same-request Committed replay returns without additional domain writes or audit; changed or unverifiable reuse is rejected. A matching Prepared transaction remains blocked for Administrator reconciliation.

Exact source/test checkpoint CI:
- Project Controls: **532 passed / 0 failed** — run #47475311267.
- Project Health: **175 passed / 0 failed** — run #47475311255.
- PMO Snapshot Integrity: **188 passed / 0 failed** — run #47475311384.
- Total: **895 passed / 0 failed**.

This is the completion evidence for the approved change-set idempotency parity work only. Ordinary legacy CRUD endpoints remain non-idempotent on ambiguous retries because no stable per-intent client key and durable result-receipt contract are currently provided. This limitation is explicit and must not be described as completed universal mutation idempotency.


## 16. Archived-target and Weekly Report reference protection — 2026-12-05

The cross-module source audit found a missing Main WBS reference in the archive/delete preflight: Weekly Reports preserve historical Main WBS links and must prevent the referenced WBS from being archived or deleted. The audit also found that several write APIs validated project ownership but did not reject archived hierarchy targets.

Implemented safeguards:
- Added Weekly Reports to Main WBS archive and generic/dedicated delete reference preflight. A matching report with missing or inconsistent project ownership fails closed.
- Extended the shared WBS foreign-key validator to reject archived Main WBS and legacy Sub WBS records. This applies to generic change sets and the Team Workload, Procurement and Financial Monitoring save paths that use the shared validator.
- Added archived-ancestor checks to Activity save, Progress Log save/review and Weekly Report save paths. These paths now reject archived Main WBS, Activity or legacy Sub WBS targets before writing or applying progress side effects.
- Added VM regression tests for archived reference rejection, Weekly Report archive protection, and missing-owner ambiguity.

Exact source/test commit: `570be021e38aad24f4bb6bee9c4f0fef1f5dc0d3`.
- Project Controls: **535 passed / 0 failed** — run [#47476066737](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066737).
- Project Health: **175 passed / 0 failed** — run [#47476066734](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066734).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476066814](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476066814).
- Total: **898 passed / 0 failed**.

**Boundary:** This closes the newly identified Weekly Report/archived-target gaps only. The broader cross-module foreign-key/side-effect matrix remains open for the other reference families and transaction paths. It is not appropriate to mark the entire Phase 3 reference gate complete yet. The four user-excluded runtime activities remain unverified, not passed.


## 17. Risk registry WBS reference validation — 2026-12-05

The Project Controls Risk registry save endpoint now validates Related Main WBS and Related Sub WBS references through the shared project-reference validator before writing. The validator checks existence, same-project ownership, active (not archived) state, and Sub-to-Main ancestry consistency. This closes the generic Risk create/update path that previously relied on delete-time Unified Action protection but did not independently validate WBS references.

Regression coverage confirms the validator is invoked before the audited persistence helper.

Exact source/test head: `49d011ac67324a897feebc3745541223ec9ade62`.
- Project Controls: **536 passed / 0 failed** — run [#47476300215](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476300215).
- Project Health: **175 passed / 0 failed** — run [#47476299969](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476299969).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476299967](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476299967).
- Total: **899 passed / 0 failed**.

The broader cross-module reference/side-effect matrix remains in progress. This is not a claim that every source-linked module has been exhaustively covered.


## 18. Unified Action source-delete coverage expansion — 2026-12-05

The Unified Action source validator defines the supported source-module families. The generic Project Controls delete API now maps the source record's database table and ID column to that module and blocks deletion if a Unified Action still references it. This extends the existing explicit Risk and Issue checks to Change Management, Approvals, Document Control, Quality Management records, WBS Schedule Activities, Weekly Reports and Meetings. A regression test exercises the mapping and confirms the generic delete endpoint uses it before deletion.

Exact source/test head: `9a9b9bb47a9ddf1bc1a64e483bd2595aef52325c`.
- Project Controls: **537 passed / 0 failed** — run [#47476566687](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566687).
- Project Health: **175 passed / 0 failed** — run [#47476566669](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566669).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47476566665](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47476566665).
- Total: **900 passed / 0 failed**.

This closes the generic-delete safeguard for known Unified Action source modules only. The broader cross-module reference matrix remains open for other foreign-key families, archive/restore semantics and transaction side effects.


## 19. Quality and Earned Value archived-reference parity — 2026-12-05

Added fail-closed active-reference validation to quality and EVM paths:
- `assertGovernanceWbsReference_` now rejects archived Main/Sub WBS references and checks that legacy Sub WBS references resolve to exactly one same-project, active Main WBS parent.
- Quality Inspection and NCR create paths validate Activity ownership and active Activity/Main WBS ancestry.
- EVM evidence validation rejects archived execution Main WBS, archived explicit Main/Sub WBS references, and legacy Sub WBS records with missing, cross-project or archived parent Main WBS.
- Unified Action source resolution rejects archived source records before creating a new action.
- Added regression coverage in `tests/governance-apps-script.test.js` and `tests/evm-apps-script-api.test.js`.

Exact source/test head: `105330f0b0807dceed047c9dc763afdaf2776713`.
- Project Controls: **539 passed / 0 failed** — run [#47477551837](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551837).
- Project Health: **175 passed / 0 failed** — run [#47477551924](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551924).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47477551882](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477551882).
- Total: **902 passed / 0 failed**.

The broader item 4 cross-module audit remains in progress. The listed test evidence is Node/mock/static only and does not verify deployed Apps Script or live Google Sheets behavior.


## 20. Activity and Main WBS archive-state write-path parity — 2026-12-05

Additional archive-state bypasses were closed:
- `apiSaveActivity` rejects ordinary updates to archived Activities; archived predecessors cannot be selected for a new or updated dependency.
- `apiSaveMainWbs` now requires an existing, active project and rejects updates to an archived Main WBS. This prevents its normal record payload (`Is_Archived: FALSE`) from bypassing the dedicated restore workflow or restoring a WBS under an archived project.
- Dedicated archive/restore APIs remain the only supported way to change the archive state.

Regression test added in `tests/change-set-apps-script.test.js`.

Exact source/test head: `4ad90e08d8cd1fd046e37d228d3c05c746ccea54`.
- Project Controls: **540 passed / 0 failed** — run [#47477918750](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918750).
- Project Health: **175 passed / 0 failed** — run [#47477918757](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918757).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47477918740](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47477918740).
- Total: **903 passed / 0 failed**.

**Remaining boundary:** Item 4 is not yet complete. The audit still needs to finish the broader source-reference inventory and check all remaining module mutation/restore/transaction side effects. No deployed or live-data behavior is implied by these Node/mock/static tests.


## 21. Archived-project mutation boundary — 2026-12-05

The shared `assertPermission_` gate now makes archived projects read-only for all project-module mutations (create, edit, approve, delete, import and export), before the Administrator shortcut. Project view remains allowed. The Projects module is exempt so an authorized user can restore an archived project. This prevents privileged callers from bypassing archive status by invoking a different child-module API.

Regression coverage in `tests/governance-role-permissions.test.js` verifies that an Administrator is blocked from mutating an archived project's Quality/WBS modules, can still view the project and can still invoke the Projects edit permission needed for restoration.

Exact source/test head: `761abd181eada2c56bf7410bee3eb3e161645bfd`.
- Project Controls: **541 passed / 0 failed** — run [#47478124886](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124886).
- Project Health: **175 passed / 0 failed** — run [#47478124901](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124901).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47478124884](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47478124884).
- Total: **904 passed / 0 failed**.

**Boundary:** This is source-level permission enforcement. It is not deployed runtime verification. Continue the remaining item 4 foreign-key/reference inventory and module-specific archive/restore and transaction side-effect audit.


## 12. Cross-module reference audit continuation — 2026-12-05

The source-only audit has expanded to account ownership, document evidence, change-control history, quality dependencies and historical CPM links.

Additional safeguards now present on the Phase 3 branch:
- Matching foreign-key rows with explicit foreign Project_ID values fail closed in the shared project-reference delete preflight; missing ownership remains blocking.
- Activity physical deletion is blocked while any CPM dependency row remains, including inactive historical dependencies. Archive remains the retention path.
- Permanent user deletion is blocked while Tasks, Unified Actions, Quality Actions or pending Change Approval stages still refer to the account by user ID/email.
- Document Register deletion is blocked while governed evidence or document supersedes references remain, including Change Requests, Unified Actions, Quality, and EVM evidence/actual-cost/period-control records. Malformed evidence metadata fails closed.
- Generic registry deletion protects Change Request approval/baseline/journal links and Quality Inspection/NCR/Acceptance dependencies. Change Approval stages are treated as controlled governance history and cannot be permanently deleted through the generic registry endpoint.

Regression tests were added for these safeguards. On source/test head f4f9d8a7a58908dfe06ec7366746fd3748e951e, all three free GitHub Actions workflows passed: Project Controls 544, Project Health 175 and PMO Snapshot Integrity 188 (907 passed, 0 failed). This is Node/mock/static evidence only.

**Item 4 remains open.** The foreign-key/reference matrix and transaction side-effect audit still needs the remaining module families and restore/re-parent paths reviewed. These safeguards do not imply exhaustive coverage or live runtime acceptance. The four runtime activities explicitly excluded by the user remain unverified and outside this source-only closeout.


## 13. Delete, transaction and database-transfer audit expansion — 2026-12-05

The cross-module audit added the following source protections:
- Same-ID Unified Action, EVM Actual Cost and CPM dependency references with missing or foreign Project_ID values now fail closed.
- Main WBS and Activity deletion recalculate project progress. Failed roll-ups restore the deleted record, remove only the new delete audit row and recalculate the prior roll-up.
- Generic Change Set and Project Controls delete paths cannot bypass the dedicated WBS/execution hierarchy archive/delete workflows.
- Approved document revisions, submitted/in-review/decided Change Requests, accepted Quality Inspections, all Change Approval stages and Quality Acceptance progress evidence are protected from generic permanent deletion.
- Start Fresh includes Sub-Activities and Tasks.
- Database import validates project-data tab coverage before creating a backup or writing. Populated source/target project-data tabs missing on the other spreadsheet now cause a fail-closed error rather than a partial import that could leave stale child rows or omit data.

Exact PR #105 head fae1dc251f5c4efd1d380c97d5cf40bb3346d5e2 passed all three PR workflows: Project Controls 547, Project Health 175 and PMO Snapshot Integrity 188 (910 passed, 0 failed). Runs: [Project Controls #47482188305](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188305), [Project Health #47482188391](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188391), [PMO Snapshot Integrity #47482188396](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47482188396).

Item 4 remains open pending the remaining module/reference families and transaction side-effect review. These are source-level Node/mock/static tests only. Live Google identity/role authorization, deployed Apps Script runtime, browser acceptance and disposable Google Sheets migration/restore rehearsal remain unverified and excluded. No production deployment or live spreadsheet mutation was performed.

## 22. Final source-only continuation checkpoint — 2026-12-05

Implementation and regression coverage added after the previous handover checkpoint:
- `6531a4a93e760b4a5409f4b6d1fa561d5f3699b6`: restore-time Sub-Activity/Task ancestry validation and canonicalization from the resolved parent.
- `83430d679b94a47d13ab66a61662516a4887437c`: regression coverage for restore ancestry mismatch and legacy ancestry repair.
- `c7d9cdeeccd851fb763496b50f70c160d1ede87a`: prevent ordinary saves from implicitly restoring archived Sub-Activities and Tasks.
- `4ea326726a4c3dd26a8d030f47f93c911e223130`: capture Activity audit identities before Activity/dependency mutation begins.
- `6f51bfdd7ee614daea5ee800254452aa05b17ae1`: align Presentation Gantt calendar controls, earned-weight calculations and table columns with the main client.
- `9b54d3fbf15817c740b40d83bc3f7668a38b2c97`: parity and regression test updates.

Latest implementation/test head: `9b54d3fbf15817c740b40d83bc3f7668a38b2c97`.

Exact PR-head free CI:
- Project Controls: **551 passed / 0 failed** — run [#47485935770](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935770).
- Project Health: **175 passed / 0 failed** — run [#47485935725](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935725).
- PMO Snapshot Integrity: **188 passed / 0 failed** — run [#47485935731](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47485935731).
- Total: **914 passed / 0 failed**.

The four user-approved runtime activities remain unverified and excluded: real Google identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance and disposable Sheets migration/restore rehearsal. No production deployment or live spreadsheet mutation occurred.

**Unresolved source-level design gate — durable idempotency:** ordinary legacy mutations do not yet have a stable caller-supplied per-intent idempotency key plus durable replay ledger. V2 requestId is correlation-only. Payload-hash deduplication and newly generated per-retry keys are unsafe and were not introduced. This is not a passed item and must not be represented as complete without a stable client intent-key contract and corresponding transactional ledger implementation.

## 23. Consolidated closeout checkpoint — 2026-12-05

Ordered source work completed on the supported source-reference families, hierarchy restore/re-parent paths, transaction side effects, rollback/failure-injection coverage and main/Presentation Gantt parity. A final regression also verifies that Start Fresh clears project calendar assignments while retaining organization-level calendar definitions, and that database import validates tab coverage before backup or writes.

Final implementation/test head: `199918cf4c02f0140c757ceb2ab6e34de22c43d3`.
Exact PR-head CI:
- Project Controls: **551 passed / 0 failed** — run [#47486145907](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145907).
- Project Health: **175 passed / 0 failed** — run [#47486145919](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145919).
- PMO Snapshot Integrity: **189 passed / 0 failed** — run [#47486145911](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486145911).
- Total: **915 passed / 0 failed**.

**Release status:** Phase 3 is not yet declared source-level complete. Durable idempotency for eligible legacy mutations remains an explicit source-level design gate. V2 requestId is correlation-only; a stable caller-supplied per-intent key and durable replay ledger are required before this can be closed safely. Do not substitute payload-hash deduplication or a new key per retry.

Runtime exclusions remain unverified: real Google identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance and disposable Sheets migration/restore rehearsal. No production deployment or live spreadsheet mutation was performed.


## 24. Phase 3 source-level closeout and Phase 4 idempotency handoff — 2026-12-05

**Phase 3 source-level status: COMPLETE within the approved source-only scope.** The user explicitly approved moving the durable idempotency gate to Phase 4. This is a deferral with an explicit requirement, not an implementation claim or a passed Phase 3 control.

Phase 3 source closeout covers the supported cross-module reference/side-effect families, execution restore and re-parent safety, rollback/failure-injection coverage for the reviewed transaction primitives and workflows, the endpoint response-contract inventory, database-transfer safeguards, and main/Presentation Gantt parity. The final PR-head CI verification is recorded in the final verification section added after this commit.

**Phase 4 required design/implementation:** ordinary eligible legacy mutations need a stable caller-supplied per-intent idempotency key and a durable replay ledger coupled atomically to the mutation boundary. Define key namespace/scope (including user, project, endpoint and intent), payload conflict semantics, in-progress/completed/failed states, replayed response behavior, retention/expiry, authorization on replay, lock/concurrency behavior, rollback after partial persistence, and compatibility for legacy clients that do not yet send keys. V2 `requestId` is correlation-only and is not an idempotency key. Do not deduplicate by payload hash and do not create a new key for each retry. Phase 4 acceptance should include deterministic tests for same-key replay, concurrent duplicate submissions, conflicting payloads under one key, partial-write/crash recovery, ledger cleanup/retention and legacy compatibility.

The four runtime activities remain explicitly unverified and excluded from this source-only closeout: real Google identity/role acceptance, deployed Apps Script runtime behavior, browser acceptance, and disposable Google Sheets migration/restore rehearsal. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation occurred.


### Exact-head closeout verification — documentation checkpoint 0120cc97d3bb2c870dc6fef30de5c30a11c1abff — 2026-12-05

All three free GitHub Actions workflows passed on this exact documentation checkpoint:
- Project Controls: **551 passed / 0 failed** — run [#47486571239](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571239).
- Project Health: **175 passed / 0 failed** — run [#47486571240](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571240).
- PMO Snapshot Integrity: **189 passed / 0 failed** — run [#47486571245](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47486571245).
- Total: **915 passed / 0 failed**.

This checkpoint verifies the Phase 3 source-only closeout documentation and the Phase 4 durable-idempotency carry-forward. The user-excluded runtime activities remain unverified and out of scope. PR #105 remains Draft/open/unmerged; no production deployment or live spreadsheet mutation.


### Integration browser probe — authentication boundary — 2026-12-05

A read-only Playwright smoke probe was added under `.github/scripts/integration-browser-smoke.cjs` and `.github/workflows/phase3-integration-browser-smoke.yml`. It targets only the published PMS-VRY integration Google Site and the integration Apps Script web-app URL supplied for testing. The endpoint is supplied through the `GAS_TEST_WEB_APP_URL` Actions secret; the workflow never prints its value. The workflow uses a GitHub-hosted Ubuntu 24.04 runner and pinned Playwright/Chromium, with a seven-day report artifact.

Run [#47493153948](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47493153948) successfully installed the browser and executed both navigation probes. Both targets returned a Google sign-in/access gate in the unauthenticated runner, so neither application UI was accepted or validated. The run is a **blocked/negative access-boundary result**, not a browser acceptance pass and not evidence that either application is broken. No login automation, access-control bypass, form submission, application mutation or deployment was attempted. The short-lived report is attached to that run's artifact.

This result confirms that authenticated browser acceptance still requires a legitimate Google session and remains among the four explicitly excluded runtime activities. The source-level Phase 3 closeout and its three required CI workflows are separate from this probe. No production deployment, live spreadsheet mutation, paid service, paid runner or billing change occurred.
