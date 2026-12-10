## Superseding reporting checkpoint — Archive visibility and scope — 2026-12-10

**Exact source/test head:** `07ff6a21f3b0fd1d90446014a8bedafd56f4ceac`

| Read surface | Required invariant |
|---|---|
| Portfolio | `includeArchived` is normalized; archived records are included only for privileged project roles; default scope excludes archived flags and archived project status. |
| Project Register | Explicit privileged-role authorization is required to include archived projects; default filtering also checks archived project status. |
| Executive dashboard / PMO digest | Archived projects are excluded from the default executive portfolio scope. |
| WBS/schedule reference reads | Archive flags use the shared Boolean/TRUE/YES/1 normalizer, not a literal-TRUE-only comparison. |
| Project WBS/schedule endpoint | An archived project status is rejected even when its archive flag is inconsistent. |

Project Controls **881/881** ([#48505114602](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114602)); Project Health **248/248** ([#48505114703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114703)); PMO Snapshot Insert Integrity **239/239** ([#48505114769](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114769)); **1,368 passed / 0 failed**. Handover package succeeded ([#48505114578](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114578)).

Source-level Node/VM/mock/static validation only; deployed Apps Script and live Sheets behavior remain unverified.

---

## Superseding transaction checkpoint — Governance approver eligibility — 2026-12-10

**Exact source/test head:** `0f77831659c1bd28abb74ce7a8575cc5d0c0c9da`

| Validation boundary | Required invariant |
|---|---|
| User identity | Exactly one active PMS user may match the normalized approver/owner email. |
| Project assignment | Exactly one assignment may match that user and project. |
| Assignment lifecycle | The matching row must have `Assignment_Status = Active` and explicitly true `Is_Active`; blank is not treated as active. |
| Ambiguous records | Duplicate active users or assignments fail closed before a Governance workflow can rely on that identity. |

Project Controls **880/880** ([#48503960198](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960198)); Project Health **247/247** ([#48503960279](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960279)); PMO Snapshot Insert Integrity **239/239** ([#48503960234](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960234)); **1,366 passed / 0 failed**. Handover package succeeded ([#48503960334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960334)).

Source-level Node/VM/mock/static validation only; live Apps Script and Sheets behavior remains unverified.

---

## Superseding transaction checkpoint — EVM cost-baseline governance — 2026-12-10

**Exact source/test head:** `7d5a570715fa15eb80810ca1255f88cd005c5f78`

| Transaction boundary | Regression contract |
|---|---|
| Cost-baseline draft creation | A supplied Change Request must be project-owned, Approved, and explicitly mark `cost.affected = true` with a non-empty impact summary. |
| Cost-baseline approval | The cost-impact and approval checks are repeated at approval time; a stale draft cannot rely solely on its creation-time validation. |
| Change Request reuse | One approved Change Request cannot authorize more than one approved EVM cost-baseline revision. The baseline currently being approved is excluded from the duplicate-use check. |

Project Controls: **879/879** ([#48503333356](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333356)); PMO Snapshot Insert Integrity: **239/239** ([#48503333334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333334)); Project Health unchanged at **247/247** ([#48499365897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365897)); handover package succeeded ([#48503333335](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333335)). Combined: **1,365 passed / 0 failed**; the unchanged Health suite was not rerun for this source slice.

Source-level Node/VM/mock/static checks only; no live Apps Script/Sheets acceptance is claimed.

---

# Phase 4 — Transaction and Rollback Regression Coverage Matrix

**Review date:** 2026-12-09  
**Verified application/schema/test head:** `19b57aa692e732d5f7ae55d9386b71de32ba4b38`  
**Latest aligned CI:** 1,300 passed / 0 failed across Project Controls (821), PMO Snapshot Integrity (236), and Project Health (243).

This matrix consolidates the existing source-level Node/VM/mock regression coverage. It is an index of tested contracts, not proof of live Google Sheets transaction behavior.

**Current checkpoint (2026-12-10):** latest source/test head `635a8baa738e93a5c25f39b8b4859bad3bbba06e`. Exact source/test CI: Project Controls 860/860, Project Health 247/247, PMO Snapshot Insert Integrity 239/239 — **1,342 passed / 0 failed**. Handover package succeeded. This is source-level Node/VM/mock/static validation, not live Apps Script/Sheets acceptance.

Historical entries below are retained as a chronological audit trail. Any earlier mention of Sub-WBS compatibility readers, Sub-WBS foreign-key validation, or older CI totals is superseded by the 2026-12-09 Main-WBS-only retirement checkpoint and exact-head validation recorded above. The canonical schema version is `2026-12-09-source-first-3`; no active runtime source file contains the retired Sub-WBS identifiers. The TEST source-sync workflow also has a fail-closed `USER_DEPLOYING` manifest preflight.

## Superseding hierarchy retirement coverage

The retired Sub-WBS tier is absent from the source and fresh schema. Regression coverage now verifies that Activities require a direct, project-owned Main WBS; progress rolls Activity → Main WBS → Project; Gantt and presentation scopes use Main WBS directly; and no Sub-WBS table, API, selector, archive type, or foreign-key header is part of the active contract. The schema manifest is approved for guarded separate fresh initialization only; live database mutation remains unauthorized.

## 1. Covered transaction families

| Transaction family | Regression file | Verified scenarios |
|---|---|---|
| Project creation | `tests/project-create-transaction.test.js` | Success across project/creator-assignment/audit writes; audit failure compensation; partial assignment write with generated-ID recovery. |
| Activity and dependency synchronization | `tests/activity-transaction-compensation.test.js` | Activity write inside compensation boundary; best-effort attempt of every compensation step; audit-failure dependency restoration one row at a time. |
| Change Set apply/rollback | `tests/change-set-apps-script.test.js` | Lock/project/revision/journal checks; allowlisted domains; baseline provenance; fingerprint replay; partial create/update/delete compensation; before-image registration; duplicate/foreign journal rejection; uncertain final journal write; compare-before-restore; unknown/malformed journal-state refusal. |
| EVM Actual Cost and evidence | `tests/evm-apps-script-api.test.js` | Partial create/update writes; partial audit persistence; before-image restoration; incomplete rollback reporting; helper wiring across create/review endpoints; baseline/source ownership and evidence revalidation. |
| WBS archive/delete/restore/re-parent | `tests/change-set-apps-script.test.js`, `tests/execution-project-state.test.js`, and hierarchy suites | Main WBS and Activity reference preflight; direct Activity-to-Main-WBS parent validation; progress roll-up compensation; restore ancestry; archived parent rejection; CPM/quality/EVM/Unified Action references; child-node re-parent protection. Sub-WBS archive/delete paths and foreign-key checks are retired. |
| Database reset/import safety | `tests/phase3-database-reset.test.js` | Required tab coverage; auxiliary sheet inclusion; populated source/target mismatch refusal; backup-before-clear ordering; Phase 3 records included in reset scope. |
| Authentication and privileged mutations | `tests/api-auth-coverage.test.js` | Allowlist synchronization; privileged Administrator checks; lock-held authorization refresh; admin invariants; backup/template/reset/import authorization; project/WBS/activity/progress lock coverage. |

## 2. Important verified failure semantics

- A primary write that mutates storage and then throws is included in compensation, not assumed to have failed before persistence.
- A generated ID assigned before a partial insert failure is recovered so the partial row can be removed.
- Compensation continues attempting independent restore/delete/recalculation steps after an earlier compensation step fails.
- Audit failure is treated as part of the transaction boundary; newly written audit rows are removed only when they can be identified as new to the failed operation.
- Change Set rollback does not blindly overwrite a row that changed after the original transaction. Identity, ownership, Change_Set_ID, and expected revision are checked.
- Uncertain final Change Set journal writes do not trigger an automatic rollback after all business operations and audit writes have succeeded.
- Unknown, malformed, duplicate, or identity-mismatched journal states remain blocked pending Administrator reconciliation.

## 3. Consolidation status

The existing tests are distributed across the owning module suites rather than one monolithic test file. This is intentional: transaction fixtures remain close to the module and adapter whose behavior they exercise. This document provides the cross-module index and prevents the same coverage from being repeatedly treated as absent.

No new source-level test failure was found in the latest exact-code-head workflows. The three workflows reported:

- Project Controls: 651 passed / 0 failed.
- Project Health: 219 passed / 0 failed.
- PMO Snapshot Integrity: 192 passed / 0 failed.
- Total: 1,062 passed / 0 failed.

## 4. Remaining test gaps and explicit exclusions

1. The broader cross-module audit may identify additional transaction paths requiring tests; this matrix must be extended when that happens.
2. The protected Administrator Change Set reconciliation endpoint is implemented at source level and its source-level tests pass. Both apply and reconciliation fail closed when the Change Set Journal lacks required schema columns; this is verified by a dedicated schema-preflight test. Live Apps Script authorization, ScriptLock scheduling, Google Sheets partial-write behavior, and disposable-spreadsheet rehearsal remain unverified.
3. Older Prepared/Rollback_Failed journal entries created before `Before_Images_Hash` and `CHANGE_SET_PREPARED` audit attestation was introduced cannot be automatically reconciled by this endpoint. They remain fail-closed and require separate evidence-based repair.
4. Node/VM mocks do not reproduce Apps Script ScriptLock scheduling, Google Sheets partial-write behavior, spreadsheet quotas, or external writers. Live/disposable-sheet failure injection and lock-contention tests remain unverified and are excluded by the current constraint.
5. Browser acceptance, real Google account identity/role behavior, and production deployment are not covered by these tests.

## 5. Release interpretation

**Regression consolidation is complete for the currently identified transaction families and their existing tests.** It does not close the broader cross-module audit or exact-head verification of the new Administrator reconciliation endpoint. Re-run all three required workflows after any subsequent application-code change and update this matrix with the exact new code head and results.


## Exact-head verification — 2026-12-06

- Latest PR head: `0f01ab7eade18aaabf7bf4dffb77bfecb13d8cc9` (documentation/test-only commits after application-code head `c4fbd4c6adddf10211f8d8c595e01fa1d81e79e7`).
- Project Controls Tests: **648 passed / 0 failed**, run [#3408](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651338596).
- Project Health Tests: **219 passed / 0 failed**, run [#2455](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651338586).
- PMO Snapshot Insert Integrity Tests: **192 passed / 0 failed**, run [#4087](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651338659).
- Total: **1,059 passed / 0 failed**.
- The tested application-code commit is unchanged by the documentation/test-only commits at the PR head. This is source-level Node/VM/mock CI only; it does not verify deployed Apps Script or live Sheets behavior.


## Exact-head verification — 2026-12-06 (schema preflight included)

- Application-code commit: `0eed4eaa85b8046a2af6ea5073f8068f69b3e91d`; test-only PR head: `d0754f1f2df17bd9563af65876cf0662bd28952f`.
- Project Controls Tests: **651 passed / 0 failed**, run [#3417](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773955).
- Project Health Tests: **219 passed / 0 failed**, run [#2460](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773951).
- PMO Snapshot Insert Integrity Tests: **192 passed / 0 failed**, run [#4095](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773971).
- Total: **1,062 passed / 0 failed**.
- Later PR commits are test/documentation-only. These are source-level Node/VM/mock checks, not deployed Apps Script or live Sheets tests.


## 6. Final source-level disposition — 2026-12-06

The current transaction regression inventory and exact-head CI are complete for the reviewed Phase 4 source scope: Project Controls 651/651, Project Health 219/219, PMO Snapshot Integrity 192/192 (**1,062 passed / 0 failed**). The Administrator reconciliation endpoint is included in API inventory and endpoint-level VM tests. The broader source-level lifecycle audit is closed for the reviewed delete/archive/restore/re-parent API inventory. Historical Change Set journal entries without preparation attestation remain intentionally unreconciled by the new endpoint. Live Apps Script/Sheets behavior and production acceptance remain unverified.


## Archived-project mutation follow-up — 2026-12-06

Added source-boundary regression coverage for the Team Workload, Procurement, and Financial Monitoring save/delete endpoints. Each endpoint must perform project-scoped authorization, call the shared active-project guard, and only then read the target record. This closes the identified archived-project write/delete gap for these six endpoints.

Exact test-head `2bc3689908545eb267b28b8127adc7e228b1bfd6` CI:
- Project Controls: **654/654** — [run #3445](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658067975)
- Project Health: **221/221** — [run #2487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658068000)
- PMO Snapshot Integrity: **192/192** — [run #4123](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658068014)
- Total: **1,067 passed / 0 failed**.

These checks remain Node/VM/source-boundary tests. They do not prove deployed Apps Script, real-user authorization, Google Sheets partial-write behavior, or browser acceptance. The wider audit of project-scoped Governance, EVM, and registry mutation paths remains open.


## Registry and WBS deletion archived-project follow-up — 2026-12-06

Added source-boundary regression coverage for generic Project Control Registry create/update and delete, plus dedicated WBS deletion. All three must authorize, reject archived/missing projects through the shared active-project guard, and only then read the target record.

Exact test-head `512918a00d585d057ab2eb8fa99daa1648339368` CI:
- Project Controls: **655/655** — [run #3450](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466395)
- Project Health: **221/221** — [run #2488](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466437)
- PMO Snapshot Integrity: **192/192** — [run #4128](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466396)
- Total: **1,068 passed / 0 failed**.

Governance transition endpoints are not blanket-blocked pending a lifecycle-policy decision about legitimate close-out actions after archival. Runtime and live Sheets behavior remain unverified.


## User-create rollback and bulk-update cache regression — 2026-12-06

- Added a VM failure-injection test for a user row that is appended and then throws before `insertRecordWithGeneratedId_` returns. The catch path now recovers the generated ID from the mutated record and compensates the partial profile/related state.
- Added a regression assertion that `batchUpdateRecordsById_` invalidates the table cache after successful changed-column writes and before returning.
- Latest test head: `6fad8aa19497c0c732cd865dca193501b78f7bbf`.
- Project Controls: **656/656** — [run #3461](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114995).
- Project Health: **221/221** — [run #2499](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114972).
- PMO Snapshot Integrity: **193/193** — [run #4139](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114999).
- Total: **1,070 passed / 0 failed**.

These are Node/VM/source-level checks only. Actual Sheets partial-write and cache behavior remain unverified.


## Project Controls registry WBS-reference regression — 2026-12-06

Added a VM regression that exercises WBS-bearing records in Milestones, Deliverables, Permits, Risks, Issues, Repository Links, and Approvals. The generic save API now validates any supplied Main/Sub or Related_Main/Related_Sub WBS references through the shared same-project/active/parent-consistency validator before persistence.

Exact test head `9bb6503407ba3c195c0a9e970f37c7a99b0da87a` CI:
- Project Controls: **657/657** — [run #3467](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521814)
- Project Health: **222/222** — [run #2505](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521706)
- PMO Snapshot Integrity: **193/193** — [run #4145](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521791)
- Total: **1,072 passed / 0 failed**.

These remain Node/VM/source-level tests, not deployed Apps Script or live Sheets validation.


## WBS registry archive/delete regression — 2026-12-06

WBS archive and delete preflights now include all registry WBS foreign keys: Main WBS references from Permits, Issues, Repository Links, and Approvals; Sub WBS references from Permits, Issues, and Approvals. Added a source regression check across the archive helper, dedicated Sub WBS delete endpoint, and Change Set Main WBS delete preflight.

Exact test head `460f9fc7f2ac46943f51abfff9b6a2c0c08dc2ed` CI:
- Project Controls: **658/658** — [run #3475](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923715)
- Project Health: **222/222** — [run #2511](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923724)
- PMO Snapshot Integrity: **193/193** — [run #4152](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923680)
- Total: **1,073 passed / 0 failed**.

These remain source-level Node checks; live Apps Script and Google Sheets behavior are unverified.


## Change Set reconciliation uncertain-write regression — 2026-12-06

Added failure-path coverage for a decision audit that persists before the journal write fails; a retry now reuses the exact audit event rather than duplicating it. Added partial journal-write coverage proving the endpoint compares every intended reconciliation field and fails closed if only part of the journal update persisted. Conflicting prior decision audits are rejected.

Exact test head `d9f9bbc144b2412ef69569feddd5ee0813ff9cf7` CI:
- Project Controls: **658/658** — [run #3487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839288)
- Project Health: **222/222** — [run #2518](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839256)
- PMO Snapshot Integrity: **193/193** — [run #4163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839233)
- Total: **1,073 passed / 0 failed**.

These remain source-level VM tests; live Apps Script/Sheets failure injection remains unverified.


### Idempotent reconciliation must retain its decision audit — 2026-12-06

The final-state idempotent path now verifies that a matching `CHANGE_SET_RECONCILIATION` audit exists for the same trusted Administrator, recorded prior status, disposition, evidence hash, and operation count. A final journal row without its matching decision audit is refused. Regression coverage includes missing-audit refusal.

Exact CI head `61ca93a948c166f6c410447bd867e5fc0251b375` (includes regression test commit `fda38bfef0403ce8ef5f7acaf218c97766a2320b`) CI: Project Controls **658/658** ([run #3495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192325)), Project Health **222/222** ([run #2523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192313)), PMO Snapshot Integrity **193/193** ([run #4169](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192322)); **1,073 passed / 0 failed**.


## Database reset/import idempotency invalidation regression — 2026-12-06

Start Fresh and database import now mark completed idempotency responses `RESET_INVALIDATED`, clear stored response JSON, preserve unresolved `IN_PROGRESS`/`INDETERMINATE` rows, and restore the ledger snapshot if reset/import rollback is needed. Import deliberately excludes the source spreadsheet's API_Request_Ledger; it preserves and invalidates only the target instance's ledger. A reset-invalidated key cannot replay the old success; it becomes reusable only after its original 90-day retention expiry. The helper preflights missing/duplicate Request_ID values before any updates.

Exact test head `d28b9461ecbc245e9decc9fa08db46a459e86fcb` CI:
- Project Controls: **662/662** — [run #3523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795590)
- Project Health: **224/224** — [run #2548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795561)
- PMO Snapshot Integrity: **193/193** — [run #4197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795559)
- Total: **1,079 passed / 0 failed**.

These remain Node/VM/source-level checks; no live or disposable-sheet reset/import was executed.


## WBS lifecycle and governance close-out regression — 2026-12-06

- WBS archive and restore both require an active owning project before target reads.
- Sub WBS archive and delete preflights now include `Repository_Links.Related_Sub_WBS_ID`, preventing dangling repository references.
- Existing governance close-out exceptions are preserved: meeting transitions, transmittal acknowledgement, document review decisions, final Change Request/approval decisions, and Unified Action completion/cancellation are not blanket-blocked after archival. New governance work remains blocked.
- Exact test head: `e31c8c245bbd8c9681c092656ac97d64430d05e9`.
- Project Controls: **664/664** — [run #3556](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582670).
- Project Health: **224/224** — [run #2569](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582699).
- PMO Snapshot Integrity: **193/193** — [run #4224](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582689).
- Total: **1,081 passed / 0 failed**.

These are source/VM/mock checks only. Deployed Apps Script and live Sheets behavior remain unverified.


## Portfolio/PMO reporting coverage regression — 2026-12-06

- Portfolio budget and actual totals now require complete valid financial rows for every visible project; missing project-level coverage returns unavailable rather than a partial portfolio sum.
- Portfolio, executive, and threshold reporting share one case-insensitive active workload status rule: Completed, Cancelled, Released, and Inactive are excluded.
- Empty Team_Workload data now yields `no_records` and unavailable over-allocation totals rather than a misleading zero-overload result in executive and threshold digests.
- Exact test head: `6da1f431f0da17267bd19124878fe74d51541c33`.
- Project Controls: **669/669** — [run #3579](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193237).
- Project Health: **228/228** — [run #2591](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193201).
- PMO Snapshot Integrity: **193/193** — [run #4247](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193135).
- Total: **1,090 passed / 0 failed**.

Checks remain Node/VM/mock/source-level only; deployed Apps Script and live Sheets behavior are unverified.


## EVM archived execution-node flag regression — 2026-12-06

- EVM evidence references now use the shared truthy-sheet-flag parser for Activity, Sub-Activity, Task, and parent Activity archive states. This closes the gap where YES/1 archive values were not treated like TRUE.
- Regression coverage verifies archived Activity=YES, Sub-Activity=1, and Task=YES references are rejected.
- Exact test head: `33c45cb46626ff3ea29446b7c357d50f489406b3`.
- Project Controls: **669/669** — [run #3587](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512868).
- Project Health: **228/228** — [run #2597](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512874).
- PMO Snapshot Integrity: **193/193** — [run #4254](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512880).
- Total: **1,090 passed / 0 failed**.

Source/VM-level checks only; deployed Apps Script and live Sheets behavior remain unverified.


## Quality acceptance progress-compensation failure injection — 2026-12-06

Added direct behavioral tests for rollbackExecutionMutationAndRecalculate_ as used by apiRecordQualityAcceptance:

- Successful compensation removes the newly created Quality Acceptance record and only the matching new audit event, preserves pre-existing audit history, then attempts project progress recalculation.
- If deletion of the new acceptance record fails, the helper still attempts audit cleanup and progress recalculation, then reports incomplete automatic rollback rather than hiding the failure.

Exact PR test head 402a7e4e4de6afba8fac23c062a39ed375a4f8d5:
- Project Controls 671/671 — [run #3596](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977451)
- Project Health 228/228 — [run #2603](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977368)
- PMO Snapshot Integrity 193/193 — [run #4263](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977445)
- Total 1,092 passed / 0 failed.

Node/VM source-level evidence only; Apps Script/Sheets runtime failure injection remains unverified.


## Database import/reset snapshot restoration behavior — 2026-12-06

Added behavioral coverage for restoreDatabaseSheetSnapshot_:
- Restores the pre-operation values and formulas after replacement data exists, and invalidates the restored table cache.
- Re-expands a target sheet that became shorter than the original snapshot before writing the original rows back.

Latest exact test head f7081db1657fa2140e8220af559c43b516c3c169:
- Project Controls **673/673** — [run #3599](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723163)
- Project Health **228/228** — [run #2605](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723154)
- PMO Snapshot Integrity **193/193** — [run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723151)
- Total **1,094 passed / 0 failed**.

The behavioral tests exercise the snapshot restoration helper in a Node VM harness. They do not constitute a real Google Sheets import/reset/restore test.



## Project baseline lifecycle guard — 2026-12-06

- `apiCreateProjectBaseline` now rejects missing or archived projects through `assertExecutionProjectActive_` before snapshot capture or baseline insertion.
- VM behavioral coverage injects both rejection cases and asserts that no baseline write or snapshot capture occurs.
- Exact PR test head `8c532f1b4c1f998e49658d07e5f91fe8d93e908e`:
  - Project Controls **674/674** — [run #3606](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940386).
  - Project Health **228/228** — [run #2610](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940270).
  - PMO Snapshot Integrity **193/193** — [run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940334).
  - Total **1,095 passed / 0 failed**.
- Node/VM source-level evidence only; real Apps Script and Google Sheets behavior remains unverified.



## Project calendar assignment lifecycle guard — 2026-12-06

- `assignProjectCalendarToProject_` now calls `assertExecutionProjectActive_` under ScriptLock before it creates a new project-calendar assignment. Missing and archived projects fail closed; active-project compare-and-set assignment history remains unchanged.
- Added a VM regression test for archived-project rejection and updated the existing active-project assignment fixture to supply the new guard.
- Application-code head `30eeed60ad92f0d4edb043ea9ce107154532c689`; latest test head `ca6782a0f1de1f199badc8cb1317605b0bdb7b53`.
- Project Controls **675/675** — [run #3614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258040).
- Project Health **228/228** — [run #2614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668204105).
- PMO Snapshot Integrity **193/193** — [run #4281](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258055).
- Total **1,096 passed / 0 failed**.
- Node/VM source-level checks only; Apps Script/Sheets runtime remains unverified.



## Execution-record archive lifecycle guard — 2026-12-07

- `apiArchiveExecutionRecord` now checks the owning project is active before target lookup for both archive and restore operations.
- Added a VM behavioral regression asserting archived-project rejection occurs before target lookup and before any write.
- Application-code head `629a353f62817ad9a556ccee353fa882db286c0a`; test head `d6656a28cc675caf7490dc9de8e5ed2cf69e1548`.
- Project Controls **676/676** — [run #3625](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469136).
- Project Health **228/228** — [run #2622](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469182).
- PMO Snapshot Integrity **193/193** — [run #4292](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469125).
- Total **1,097 passed / 0 failed**.
- Node/VM source-level evidence only; Apps Script/Sheets runtime remains unverified.



## Permanent user deletion governed-reference coverage — 2026-12-07

- Confirmed deletion is blocked for Task assignees, Unified Action owners, Quality Action owners, and pending Change Approval assignees; User_ID and normalized email matches are covered.
- Added behavioral tests for these four governed-reference families, completed-approval non-blocking behavior, and no-reference success.
- Latest test head `6ae2a243e269cd4c664ad231cfe362bea2df34fb`; application source unchanged from `629a353f62817ad9a556ccee353fa882db286c0a`.
- Project Controls **677/677** — [run #3629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673376).
- Project Health **228/228** — [run #2626](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673357).
- PMO Snapshot Integrity **194/194** — [run #4296](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673333).
- Total **1,099 passed / 0 failed**.
- Node/VM source-level checks only; live identity and Sheets behavior remains unverified.


## Shared save/audit helper partial-write coverage — 2026-12-07

Added direct behavioral regression coverage for saveRecordAndAuditUnderLock_:
- A generated-ID business-row append that partially persists before throwing is compensated using the ID assigned to the mutable record before the Sheets write.
- An audit-row append that partially persists before throwing removes only the new matching audit entry and the associated newly created business row; pre-existing audit history is preserved.

Latest PR head 188dbe89b853186ccbb33372da9cad2532904ecb. All three source-level workflows passed: Project Controls https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318159, Project Health https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318115, and PMO Snapshot Insert Integrity https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723314246. No deployed Apps Script or live Google Sheets test is claimed.

## Database reset/import lifecycle classification — 2026-12-07

Added exhaustive regression coverage ensuring every configured DB_CONFIG table is assigned exactly one Start Fresh lifecycle category: reset, preserved, or immutable. Current explicit policy preserves identity/authentication/permissions/settings/audit history and the target-instance API request ledger; the immutable organization-level Project_Calendars catalog is retained while project-specific calendar assignments are cleared.

The database import path intentionally excludes source API_Request_Ledger rows, checks populated-table coverage and exact header order, snapshots target data/formulas, creates a pre-import backup, and restores target tables plus the target ledger on failure. Backup/template creation has compensating cleanup for newly created Drive files and corresponding audit rows.

Latest commit 1ef0b90c60df965ca29b0e18c5c4b6e3498df173 passed all three CI workflows; Project Controls ran 687 tests (687 passed, 0 failed). Node/VM/mock evidence only; deployed Apps Script and live Sheets failure behavior remains unverified.

## EVM reference identity coverage — 2026-12-07

Added EVM regression cases proving duplicate project record IDs fail closed and generic WBS references reject collisions between Main WBS and legacy Sub WBS. The production resolver now requires exactly one match rather than accepting the first matching row. Final passing workflow totals are recorded in the audit log.


## 2026-12-07 continuation — Change Set WBS reference uniqueness

The Change Set project-reference validator previously called the shared first-match lookup for Main WBS and legacy Sub WBS foreign keys. Duplicate IDs in either referenced table could therefore be accepted without surfacing the ambiguity. The validator now scans the complete referenced table and requires exactly one match before checking project ownership and archive state. Missing references still fail, foreign-project references still fail, and archived references remain blocked.

Added regression cases for duplicate Main WBS IDs and duplicate legacy Sub WBS IDs. This correction is limited to the Change Set WBS foreign-key validation path; the wider cross-module reference audit remains open. CI was triggered on the exact branch head `18274cf2030395bb7e06ff489d6489fa8273c8eb` and results are pending. Validation is Node/VM/mock only; no live Sheets data was changed.


### Exact-head validation — Change Set WBS reference uniqueness

- Tested source/test commit: `64e8fd8c0b45069e436e1bcb4e13b6209a830d85`.
- Project Controls: **688 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47745757013.
- Project Health: **233 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47745756995.
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47745757043.
- Total: **1,115 passed / 0 failed**. An initial run exposed two test-fixture issues after the helper changed from first-match lookup to full-table reads; the fixtures were corrected and the exact final source/test head passed all three workflows.
- Node/VM/mock/static validation only. No deployed Apps Script execution, live Google Sheets mutation, migration, or deployment occurred.


## 2026-12-07 continuation — Change Set identity uniqueness and journal reconciliation

The Change Set adapter and Administrator reconciliation endpoint now use a shared full-table unique-identity lookup for Project, Change Request, and Baseline records. A duplicate identifier is rejected rather than silently resolving to the first matching row. This closes the ambiguity path in project authorization, approved request lookup, and source/target baseline provenance. Regression coverage verifies duplicate Project, Change Request, and Baseline IDs are rejected while a unique row resolves and a missing row remains a normal not-found result.

Exact application/test head: `efac8d7df3fbb2702de10ad1885c1ba2bf31d76b`.
- Project Controls: **690 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749058267
- Project Health: **233 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749058264
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749058330
- Total: **1,117 passed / 0 failed**.

Earlier intermediate CI attempts exposed test harness extraction/fixture issues; these were corrected, and the exact final source/test head above passed all three workflows. This is Node/VM/mock/static validation only. No deployed Apps Script, live Sheets, migration, or deployment validation is claimed.


### Change Set reconciliation audit conflict protection — 2026-12-07

The reconciliation decision-audit lookup now requires every existing audit row for the same transaction to match the expected Administrator, prior status, disposition, evidence hash, and affected-operation count. It no longer accepts one matching audit row while silently ignoring another conflicting decision for that transaction. A regression test covers both an exact retry and an exact-plus-conflicting audit pair.

Exact application/test head: `277207e218f2d1b4869b801d9c77226aeab8615f`.
- Project Controls: **691 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749210804
- Project Health: **233 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749210675
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47749210716
- Total: **1,118 passed / 0 failed**.

This is Node/VM/mock/static validation only; live Apps Script/Sheets reconciliation remains untested.


## 2026-12-07 continuation — authentication identity and session/audit integrity

The hybrid authentication source review found several first-match lookups where legacy duplicate identities could cause the application to select an arbitrary credential, user, or session row.

### Corrections

- Password login now requires exactly one normalized Username match both before hashing and after the fresh locked re-read. It also requires exactly one matching Credential_ID and exactly one linked User_ID before updating failed-login state or creating a session.
- Google login now requires exactly one normalized email match and exactly one matching User_ID while holding the shared mutation lock. Ambiguous account rows fail closed.
- The password-login state updater rejects missing or duplicate Credential_ID rows before changing failed-attempt, lockout, or timestamp fields.
- Session resolution rejects duplicate Token_Hash matches and missing/duplicate Session_ID values rather than selecting the first row.
- Password and Google login now persist the authentication session and its LOGIN audit event through the shared compensating save/audit helper while the same ScriptLock remains held.
- The shared helper now accepts optional audit-target and audit-payload overrides. This preserves the existing authentication audit contract (User_ID as Record_ID, with the original Auth_Method payload) while still identifying the generated Session_ID for rollback.
- If the audit append fails after a session row is inserted, the helper removes only the newly created session and any newly appended matching audit event. Existing audit history is retained. If compensation itself fails, the helper reports incomplete rollback rather than implying success.

### Regression coverage

Added source-level contract tests for duplicate username, Credential_ID, User_ID, Token_Hash, and Session_ID handling; both login paths' use of the shared compensating helper; and preservation of the audit target and authentication-method payload. Updated the generated-ID test contract to verify that authentication sessions use the shared transaction helper.

### Exact-head CI evidence

Latest tested source/test head: `7ee5cbca3e50084e5a5b00b78f033c227e6b5015`.

- Project Controls: **694 passed / 0 failed** — [run #47750113676](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750113676).
- Project Health: **233 passed / 0 failed** — [run #47750113714](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750113714).
- PMO Snapshot Insert Integrity: **197 passed / 0 failed** — [run #47750111815](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750111815).
- Total: **1,124 passed / 0 failed**.

These are Node/VM/mock/static checks. No deployed Apps Script or live Google Sheets authentication, audit, or rollback behavior is claimed. No production deployment or live database modification occurred.

### Remaining scope

This closes only the reviewed authentication identity/session-audit slice. Continue the remaining endpoint/reference-family review, including user/credential lifecycle consistency, session-revocation compensation, residual transaction/cache paths, and final source-level release-gate reconciliation. Phase 4 remains open and PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — duplicate-ID rejection in shared database row operations

A wider database utility review found that several shared row helpers still selected or mutated the first matching row when a requested primary-key value existed more than once. This could bypass the duplicate-identity protections already added to Change Sets, project-owned references, and authentication.

### Corrections

- `findRecordRowById_` now returns a row only when exactly one requested identity exists; duplicate IDs throw an explicit integrity error.
- `updateRecordById_` scans for all matching rows and rejects missing or duplicate matches before any write.
- `deleteRecordById_` rejects missing or duplicate matches before deleting or compacting rows.
- `deleteRecordsByIds_` preflights every requested ID and rejects any duplicate match before the first deletion.
- `batchUpdateRecordsById_` rejects duplicate IDs in the update request and duplicate table matches for any requested ID before the first write. Unrelated rows are not rewritten, and cache invalidation remains after successful writes only.

The helpers retain their existing lock ownership behavior, row snapshots, contiguous-column writes, and cache invalidation behavior. The change applies to callers across modules because these are shared database primitives.

### Regression coverage and exact-head CI

Added regression assertions in `tests/database-bulk-cache-invalidation.test.js` to verify duplicate checks occur before row writes/deletes.

Latest exact source/test head: `26df611c99913a38b74da23b4c9091eb80bb414c`.

- Project Controls: **694 passed / 0 failed** — [run #47750333762](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750333762).
- Project Health: **233 passed / 0 failed** — [run #47750333713](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750333713).
- PMO Snapshot Insert Integrity: **198 passed / 0 failed** — [run #47750328453](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750328453).
- Total: **1,125 passed / 0 failed**.

These are Node/VM/mock/static tests. They do not establish live Google Sheets behavior, deployed Apps Script runtime acceptance, or production data integrity. No deployment, migration, or live database modification occurred.

### Remaining scope

Continue the user/credential lifecycle review, session-revocation compensation checks, remaining transaction/cache paths, and final source-level release-gate reconciliation. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — user/credential lifecycle and audit rollback

The user-account lifecycle review found additional first-match credential lookups and rollback paths where a partially appended audit event could survive a compensated account mutation.

### Corrections

- Password credential creation now rejects a second credential for the same User_ID, in addition to duplicate usernames.
- Password login requires exactly one credential row for the linked User_ID.
- Administrator password reset and user-profile update reject multiple credentials linked to the same user; credential primary-key uniqueness is checked before mutation.
- Session revocation now preflights every target session ID against the complete Auth_Sessions table before the first revocation write. Administrator reset, update, delete, and deactivation paths run the session identity check before their first mutation.
- A reusable `assertUniqueRecordIdsForMutation_` preflight checks nonblank requested IDs, duplicate IDs in the snapshot, and exactly one corresponding row in the source table before multi-sheet user lifecycle mutations.
- Administrator user update preflights the credential and project-assignment snapshots before changing the user profile, credential, sessions, trusted-admin allowlist, or assignments.
- Administrator user deletion preflights credential, session, and project-assignment IDs before writing the deletion audit event or deleting any records.
- `apiCreateUser` and `apiUpdateUser` now capture prior audit IDs and remove only newly appended matching audit rows if the audit write fails after the multi-sheet mutation. Existing audit history is preserved, and rollback failures remain explicit.

### Regression coverage and exact-head CI

Added regression checks for one-credential-per-user enforcement, unique session revocation preflight, multi-sheet ID preflight, and compensation of partial CREATE_USER / UPDATE_USER audit writes.

Latest exact source/test head: `bc1d98f30f27814a67b601facbaf259122000762`.

- Project Controls: **696 passed / 0 failed** — [run #47750731639](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750731639).
- Project Health: **233 passed / 0 failed** — [run #47750731610](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750731610).
- PMO Snapshot Insert Integrity: **201 passed / 0 failed** — [run #47750731635](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47750731635).
- Total: **1,130 passed / 0 failed**.

These are Node/VM/mock/static checks. No deployed Apps Script or live Google Sheets identity, credential, session-revocation, or rollback acceptance is claimed. No production deployment, migration, or live database modification occurred.

### Remaining scope

Continue auditing the remaining multi-module transaction paths and audit/cache side effects, then reconcile the final source-level release gate. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — schedule dependency and permission-policy transaction integrity

The next cross-module review covered Activity saves, execution-hierarchy dependency edits, and the Management read-only permission policy.

### Corrections

- Activity updates now preflight active dependency IDs and reject duplicate active predecessor relationships before writing the Activity row.
- Activity create audit identity snapshots are captured only after the generated Activity_ID is known; update snapshots remain captured before the first write. This prevents rollback from mistaking earlier audit history for a newly appended event when a generated ID is involved.
- Activity audit-write failure still compensates the Activity, dependency rows, derived progress roll-up, and only newly appended matching audit rows.
- Execution-hierarchy dependency updates now preflight all managed Dependency_ID values before the first update and reject multiple active records for the same predecessor/successor pair. Historical inactive dependency rows remain permitted.
- `applyManagementViewAllPagesPolicy_` now plans all row changes before writing, rejects duplicate Management permission identities and duplicate Permission_ID values, snapshots each updated row, and compensates both updates and newly inserted permission rows if a later write fails. Rollback failures are reported explicitly.

### Regression coverage and exact-head CI

Added coverage for Activity dependency identity preflight, generated Activity audit-ID timing, execution dependency duplicate-pair checks, the shared preflight helper in runtime harnesses, and Management permission policy rollback.

Latest exact source/test head: `30bcd3affb8579f83cb2fc90eb29570d0e102ca4`.

- Project Controls: **701 passed / 0 failed** — [run #47751435017](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751435017).
- Project Health: **233 passed / 0 failed** — [run #47751435024](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751435024).
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47751431324](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751431324).
- Total: **1,137 passed / 0 failed**.

These are Node/VM/mock/static checks, not live Apps Script acceptance. No deployment, migration, or live Google Sheets modification occurred.

### Remaining scope

Continue the broader audit of remaining cross-module writes and derived-record rollback paths, then complete final source-level release-gate reconciliation. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — Progress Log partial-insert rollback

A focused review of the progress reporting transaction found that a failed generated-ID insert could leave a partially inserted Progress Log behind: the insert helper mutates the record's `Log_ID` before writing, but a thrown write prevents the return-value assignment that the old rollback path relied on.

### Corrections

- The Progress Log catch path now recovers `Log_ID` from the mutated record object when the generated-ID insert throws after assigning the ID, then attempts to delete that partially inserted row.
- Update audit IDs are snapshotted before the first write. Create audit IDs are snapshotted only after the generated `Log_ID` is known and before the audit append.
- Audit cleanup is gated on successful prior-audit snapshot capture, so a snapshot-read failure does not trigger speculative deletion of historical audit rows.
- The existing project progress recalculation engine was inspected: it already snapshots and compensates Project, Main WBS, Activity, Sub-Activity, and Task progress/derived inputs when recalculation fails. The Progress Log transaction therefore relies on the engine's own rollback for derived progress and restores the linked Activity and Progress Log in its outer compensation path.
- Added `tests/progress-log-transaction-compensation.test.js` and wired it into the Project Controls workflow so the partial-insert and audit-identity checks actually execute in CI.

### Regression coverage and CI evidence

- Project Controls: **703 passed / 0 failed** — [run #47751731108](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751731108), workflow head `17033a3c83e8788eb84b12511ae6ca24ee2043dd`.
- Project Health: **233 passed / 0 failed** — [run #47751655318](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751655318), source/test head `bcc2600400ea60b89b8c05f49ba5b5a9b103960a`.
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47751655240](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751655240), source/test head `bcc2600400ea60b89b8c05f49ba5b5a9b103960a`.
- Combined: **1,139 passed / 0 failed**. The only difference between the Project Controls workflow head and the other two validated heads is the workflow configuration that adds the new Progress Log test file; application source and test content are the same.

These are Node/VM/mock/static checks. No live Apps Script/Google Sheets partial-write or rollback acceptance is claimed. No deployment, migration, or live database modification occurred.

### Remaining scope

Continue the remaining cross-module write/rollback review and final source-level release-gate reconciliation. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — Project Baseline partial-insert compensation

A second generated-ID create path had the same failure window as Progress Log creation. Baseline creation previously assigned the returned Baseline_ID only after the insert helper completed, and the audit snapshot read was outside the rollback boundary.

### Corrections

- `apiCreateProjectBaseline` now recovers `Baseline_ID` from the mutated record object when the generated-ID insert throws after assigning the ID.
- The baseline row is compensated if insertion partially persists, if the subsequent audit snapshot read fails, or if the audit append fails.
- Prior audit IDs are captured after the generated Baseline_ID is known. Audit cleanup is attempted only when the snapshot was captured and the audit append was attempted, preserving historical audit entries.
- Rollback failures remain explicit and are not reported as successful compensation.
- Added `tests/baseline-transaction-compensation.test.js` and wired it into the Project Controls workflow alongside the Progress Log compensation tests.

### Exact-head CI evidence

At workflow head `7669dd421584875d4772e587ebe21e76d78817fd`, all three required workflows passed:

- Project Controls: **705 passed / 0 failed** — [run #47751909966](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751909966).
- Project Health: **233 passed / 0 failed** — [run #47751910045](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751910045).
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47751910095](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47751910095).
- Total: **1,141 passed / 0 failed**.

These are Node/VM/mock/static checks. No live Apps Script/Google Sheets partial-write or rollback acceptance is claimed. No deployment, migration, or live database modification occurred.

### Remaining scope

Continue the remaining cross-module write/rollback review and final source-level release-gate reconciliation. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — Change Set target and reconciliation decision uniqueness

The remaining Change Set lifecycle review found two additional ambiguity cases: a single plan could schedule multiple operations against the same domain record, and reconciliation could ignore malformed or cross-project audit rows sharing the same Change_Set_ID.

### Corrections

- Both the Apps Script validator and the structured Change Set contract now reject duplicate `(domain, recordId)` targets within one Change Set. A record can be changed only once per plan, avoiding stale-revision sequences that would otherwise fail during application and require rollback.
- Operation-ID uniqueness now uses Set-based identity checks rather than an object-key lookup.
- Reconciliation decision verification now evaluates every reconciliation audit candidate for the Change_Set_ID. Malformed JSON, mismatched project/change-request identity, or any conflicting decision fails closed.
- Exactly one matching reconciliation decision audit is accepted. Multiple identical matching entries are also rejected and require Administrator review rather than being treated as an idempotent success.
- Added regression coverage for duplicate domain targets, duplicate identical decisions, malformed audit evidence, and cross-project audit evidence.

### Exact-head CI evidence

At tested head `8fa4dc74a6c106a4ad36d7abca6397b67dcab20d`, all three workflows passed:

- Project Controls: **707 passed / 0 failed** — [run #47752333774](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333774).
- Project Health: **233 passed / 0 failed** — [run #47752333760](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333760).
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47752333696](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333696).
- Total: **1,143 passed / 0 failed**.

These are Node/VM/mock/static checks. No live Apps Script/Google Sheets reconciliation or Change Set acceptance is claimed. No deployment, migration, or live database modification occurred.

### Remaining scope

Continue the final cross-module transaction review, recover legacy schema evidence where possible, and complete source-level release-gate reconciliation. Phase 4 remains open; PR #108 remains Draft/Open/Unmerged.


## Current Phase 4 continuation summary — 2026-12-07

This is the current checkpoint and supersedes earlier remaining-work and test-count statements where they differ.

### Source-level transaction/integrity work completed in this continuation

- Duplicate identity rejection was added to shared database row lookup, update, delete, bulk delete, and batch update helpers.
- Authentication now rejects ambiguous usernames, credential IDs, User_IDs, email identities, Token_Hash values, and Session_ID values. Session/audit creation uses the compensating save helper.
- User/credential lifecycle operations preflight credential, session, and assignment identities before multi-sheet mutations. CREATE_USER and UPDATE_USER audit appends now have targeted compensation.
- Management permission policy updates now preflight and compensate multi-row updates/inserts.
- Activity and execution dependency workflows preflight duplicate active dependency identities; Activity create audit snapshots are captured after Activity_ID generation.
- Progress Log and Project Baseline creation recover generated IDs from their record objects after partial insert failures and compensate the inserted row. Their audit cleanup is limited to newly appended entries after a successful prior-audit snapshot.
- Project progress recalculation was inspected and already has internal snapshots/compensation for Project, Main WBS, Activity, Sub-Activity, and Task derived progress.
- Change Set validation rejects duplicate domain-record targets; reconciliation fails closed on duplicate, malformed, cross-project, cross-request, or conflicting decision audit evidence. Exactly one matching decision audit is required.

### Latest exact-head CI

At tested source/test head `8fa4dc74a6c106a4ad36d7abca6397b67dcab20d`:
- Project Controls: **707 passed / 0 failed** — [run #47752333774](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333774).
- Project Health: **233 passed / 0 failed** — [run #47752333760](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333760).
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47752333696](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47752333696).
- Total: **1,143 passed / 0 failed**.

The current PR head is a documentation-only continuation after this tested source/test head. All evidence remains Node/VM/mock/static CI; no live Apps Script/Sheets runtime or recovery acceptance is claimed.

### Legacy schema evidence — targeted history search

- The original repository import tree at `80d887c56da5e2333b60d50bc61a4f0aa7095e0b` contains eight tracked entries: source text files, `PMS_Source Code.zip`, and HTML; it contains no spreadsheet/database workbook.
- The fresh Phase 1–3 initialization branch tree at `4d4a7181706a20e5a9e87466cb9bb61217614504` contains 118 entries, including `Database.gs`, the fresh initialization specification, and migration runbook, but no XLSX/CSV/ODS/SQLite/database workbook artifact.
- Targeted `main`, Phase 2 staging, and Phase 3 scheduling branch trees likewise contain no workbook or authoritative schema export.
- The manifest is now `SOURCE_SCHEMA_APPROVED` with 47 source-derived required ordered-header tables, zero optional compatibility tabs, and zero required header gaps. `Sub_WBS` is fully retired rather than optional. Approval permits guarded creation of a separate fresh database only; `liveDatabaseMutationAuthorized=false`.
- This is a Phase 5 fresh-database dependency, not a reason to invent schema evidence or mutate a live database during Phase 4.

### Current disposition

- PR #108 remains **Draft / Open / Unmerged** and mergeable.
- Phase 4 remains open for the remaining endpoint-by-endpoint transaction/cache audit and final source-level release-gate reconciliation.
- No merge, deployment, clasp synchronization, migration, live database modification, or paid service was used.
- Deployed Apps Script/Google Sheets behavior, real identity propagation, browser acceptance, and disposable-sheet migration/restore rehearsal remain explicitly unverified.


## 2026-12-07 continuation — Quality Acceptance and digest-trigger rollback boundaries

### Quality Acceptance audit-before-image correction

The downstream progress-recalculation rollback path previously passed an empty prior-audit-ID set after a successful Quality Acceptance save. If an Acceptance_ID had historical audit rows from legacy ID reuse, compensation could remove those older audit rows along with the new one.

- The shared `saveRecordAndAuditUnderLock_` helper now optionally returns its exact captured `priorAuditIds` through a caller-supplied transaction metadata object.
- `apiRecordQualityAcceptance` passes this metadata object and supplies the captured IDs to downstream progress compensation.
- This avoids an additional full Audit_Logs read and preserves pre-existing audit history.
- Regression coverage verifies the helper's metadata output, Quality Acceptance wiring, and the existing rollback behavior.
- A test harness was updated to provide the newly required audit-table reader.

### Scheduled PMO digest trigger recovery correction

The digest configuration workflow previously deleted existing installable triggers before creating replacements. If saved trigger configuration was missing or malformed and a later step failed, the catch path could not reconstruct the original schedule and could leave the digest trigger disabled.

- Before changing the Script Property or any trigger, the workflow now validates the persisted schedule whenever existing digest triggers are present.
- If the saved configuration is missing, disabled/inconsistent, has an unsupported frequency, or has an invalid hour, the operation fails closed and preserves the existing triggers and property.
- Added `tests/digest-trigger-transaction.test.js` and included it in the Project Controls workflow.

### Exact-head CI evidence

At tested application/test head `07d58476d1cd896ca75b3642c26eba8a313012e1`, all three required workflows passed:

- Project Controls: **710 passed / 0 failed** — [run #47769474251](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769474251).
- Project Health: **233 passed / 0 failed** — [run #47769474254](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769474254).
- PMO Snapshot Insert Integrity: **203 passed / 0 failed** — [run #47769474303](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769474303).
- **Total: 1,146 passed / 0 failed.**

These remain source-level Node/VM/mock/static checks. No deployed Apps Script trigger mutation, live spreadsheet operation, deployment, migration, or live database modification was performed.

### Remaining Phase 4 scope

Continue the endpoint-by-endpoint transaction/cache review and final source-level release-gate reconciliation. The reviewed Governance single-record transitions and EVM audited persistence paths are covered by the shared/ EVM compensation helpers; broader source review is not yet closed. PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — post-write response construction and rollback boundary

The cross-module side-effect review identified two create/update endpoints that could persist their record and audit successfully, then fail while constructing the response returned to the caller. Because the readback occurred after the compensation catch block, the caller could receive an error even though the mutation remained committed.

### Corrections

- `apiCapturePmoSnapshot` now performs `apiGetSnapshotsAndTemplatesData` inside the record/audit transaction try block. A response-readback failure now enters the existing compensation path, removing the newly created snapshot and its new audit evidence while preserving prior audit rows.
- `apiUpsertEscalationItem` now performs `apiGetEscalationsData` inside the record/audit transaction try block. A readback failure now restores the previous escalation state (or removes a newly created escalation) and cleans only the new audit entry.
- Added a runtime mock that injects a PMO snapshot response-readback failure and verifies record/audit compensation and lock release.
- Added a source-level regression test confirming escalation response construction remains inside the compensation boundary.

### Exact-head CI evidence

At tested application/test head `e273d85cd7e0ba02d0d3d7ff06d760d439ff5be3`, all three required workflows passed:

- Project Controls: **711 passed / 0 failed** — [run #47769746615](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769746615).
- Project Health: **233 passed / 0 failed** — [run #47769746604](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769746604).
- PMO Snapshot Insert Integrity: **204 passed / 0 failed** — [run #47769746617](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47769746617).
- **Total: 1,148 passed / 0 failed.**

This is source-level Node/VM/mock/static evidence only. No live Apps Script or Sheets readback failure was injected, and no production/live database change or deployment was performed.

### Remaining Phase 4 scope

Continue the remaining endpoint-by-endpoint cross-module transaction/cache audit and final source-level release-gate reconciliation. These corrections do not close Phase 4 or authorize merging PR #108.


## 2026-12-07 continuation — EVM ledger and period-control uniqueness

The EVM calculation and period-approval review found that a calculation could select the first matching approved period-control row, and that duplicate source-ledger IDs could be counted as separate EV/AC evidence rows.

### Corrections

- Added `evmAssertUniqueLedgerIdentities_` to reject blank or duplicate EVM record IDs.
- EVM period approval now validates all matching-period Actual Cost and Earned Value Evidence identities before changing the control to Approved. Rejected source rows are included in identity validation even though they are excluded from EV/AC totals.
- EVM period calculation validates EVM Control, Actual Cost, and Earned Value Evidence IDs before aggregation.
- Cumulative period calculation now requires exactly one non-rejected control for each baseline period/status date. Multiple controls fail closed for Administrator review; missing or mismatched controls also fail.
- Rejected historical controls remain excluded from the active-control count, allowing a replacement control after a prior rejection.

### Regression evidence

Added tests for blank/duplicate EVM source identities, duplicate period-control ambiguity, and pre-approval identity checks.

At tested application/test head `8a94330af94883a989fd611bf12e0b51feb1f48d`:
- Project Controls: **714 passed / 0 failed** — [run #47770331883](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47770331883).
- Project Health: **233 passed / 0 failed** — [run #47770331923](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47770331923).
- PMO Snapshot Insert Integrity: **204 passed / 0 failed** — [run #47770331971](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47770331971).
- **Total: 1,151 passed / 0 failed.**

These are source-level Node/VM/mock/static checks. No EVM calculation or approval was executed against a live spreadsheet. No deployment, migration, or live database modification occurred.

### Remaining Phase 4 scope

Continue the broader endpoint-by-endpoint transaction/cache review and final source-level release-gate reconciliation. PR #108 remains Draft/Open/Unmerged.


## 2026-12-07 continuation — strict persisted digest-trigger schedule validation

The scheduled digest trigger recovery review found a coercion edge case in the saved-hour validation. JavaScript converts JSON `null` and an empty string to numeric zero, so a corrupted persisted schedule could incorrectly pass the existing range/integer checks and be reconstructed at midnight during compensation.

- Persisted `hourOfDay` must now be an actual JSON number as well as an integer from 0 through 23. Null, blank, numeric-string, and missing values fail closed before the saved property or existing triggers are changed.
- Added regression coverage for null, blank, string, and missing persisted hours while asserting the existing trigger and saved configuration remain untouched.
- Exact tested source/test head: `e75f93f1a913ac4984916b8e8b35a06968aaf278`.
- Project Controls Tests: **passed** — [run #47772046332](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772046332).
- Project Health Tests: **passed** — [run #47772046305](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772046305).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47772046426](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772046426).

All three source-level workflows completed successfully. This does not constitute live Apps Script trigger recovery testing. No live trigger, spreadsheet, deployment, migration, or production data was modified. Phase 4 remains open.


## 2026-12-07 continuation — database import source consistency

- Database import now records the source spreadsheet's Drive last-modified timestamp immediately before capturing the multi-tab import plan and rechecks it after the plan is built.
- If the source timestamp changes during plan capture, the importer aborts before creating the target backup or changing target data, avoiding a mixed-version import assembled from tabs read across a detected source edit.
- Added a regression assertion that the source-version recheck occurs after plan capture and before backup/target writes.
- Exact tested source/test head: `1d2766cadaad731247d47d46e95c21e1de623068` (application change: `e2da0dbdc0efb5a8625b68cba6a9d4cd08b628fc`).
- Project Controls Tests: **passed** — [run #47772827455](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772827455).
- Project Health Tests: **passed** — [run #47772827367](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772827367).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47772827433](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47772827433).

All three source-level workflows completed successfully. The timestamp check is a best-effort concurrent-edit detector, not a source-side lock or an atomic cross-sheet snapshot; edits after the recheck remain outside the script lock's control. No live spreadsheet import, deployment, migration, or production data change was performed. Phase 4 remains open.


## 2026-12-07 continuation — failed database restore cache invalidation

- `restoreDatabaseSheetSnapshot_` now attempts table-cache invalidation in a `finally` block, including when clearing values, restoring values, expanding rows, or reapplying formulas throws.
- This closes the path where a partial failed restore of a cacheable table (notably `System_Settings` or `Role_Permissions` during import compensation) could leave stale cached records available after the rollback had already reported an error.
- Added failure-injection regression coverage: a simulated snapshot `setValues` failure must still invoke cache invalidation for the restored table.
- Exact tested source/test head: `9004a6bafab5ab0749bb3edec0cfaf8aceb6976b` (application change: `4883db472fc40240462d5ff2dfb91f978f95a032`).
- Project Controls Tests: **passed** — [run #47773006254](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47773006254).
- Project Health Tests: **passed** — [run #47773006140](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47773006140).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47773006106](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47773006106).

All three source-level workflows completed successfully. The failure injection uses Node/VM mocks and does not prove live Google Sheets cache or service-failure behavior. No live spreadsheet, deployment, migration, or production data was modified. Phase 4 remains open.


## 2026-12-07 continuation — multi-session revocation compensation

- `findValidAuthSession_` now retains the resolved sheet row index for controlled rollback.
- `revokeUserAuthSessions_` continues to preflight all target session identities, then snapshots each active session row before the first revocation write.
- If any revocation write throws (including a write that may have partially persisted), the helper restores every attempted row in reverse order, invalidates the Auth_Sessions table cache, and reports explicitly if rollback itself was incomplete.
- Added source-level regression assertions for row snapshot capture, attempted-write tracking, compensation, and cache invalidation.
- Exact tested source/test head: `4da2703f7ee826eb9d562f17f2ebaa82f76f3901` (Security implementation commit: `544dc079825c55b09458e2fa240f7651d9ef0f25`).
- Project Controls Tests: **passed** — [run #47776632726](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47776632726).
- Project Health Tests: **passed** — [run #47776632715](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47776632715).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47776632768](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47776632768).

All three source-level workflows completed successfully. These tests validate source contracts and do not simulate live Sheets partial-write failures. Rollback itself may fail under an actual service outage; the helper surfaces that as an incomplete rollback instead of silently claiming success. No live authentication sessions, spreadsheet data, deployment, or migration were modified. Phase 4 remains open.


## 2026-12-07 continuation — deletion audit rollback cache consistency

- `apiAdminDeleteUser` now invalidates the Audit_Logs table cache before searching for a deletion audit row to compensate after an audit append throws.
- This covers the partial-persist case: the audit append may reach Sheets before the write call reports failure, while the pre-append cache still contains the earlier table state.
- Added a regression assertion requiring cache invalidation to occur inside failed-audit cleanup and before the compensating audit-table read.
- Application change: `6e401af685a62d29e6613a6a6bd1c48d4decc155`; exact tested source/test head: `74a36ea576fe5bf9d8a808d00f874724b2791d4f`.
- Project Controls Tests: **passed** — [run #47778440334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778440334).
- Project Health Tests: **passed** — [run #47778440686](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778440686).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47778440179](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778440179).

All three source-level workflows passed. The regression is a source-contract check; it does not simulate a live Google Sheets append that persists and then throws. No live data, deployment, or migration was changed. Phase 4 remains open.


## 2026-12-07 continuation — user activation/deactivation audit rollback cache consistency

- `apiToggleUserStatus` now invalidates the Audit_Logs cache before reading rows to compensate a failed activation/deactivation audit append.
- This aligns status-change rollback with the user create/update/reset/delete audit cleanup paths and avoids missing an audit row that persisted before the append call threw.
- Extended `tests/api-auth-coverage.test.js` to assert that invalidation occurs before the compensating audit read.
- Application change: `71bfa5215374f223a2a66f0f9bb1e3afd2153f72`; exact tested source/test head: `345ceaec1ce5a7a66620c2bdbf24d3aaafcc6a40`.
- Project Controls Tests: **passed** — [run #47778602704](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778602704).
- Project Health Tests: **passed** — [run #47778602832](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778602832).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47778602711](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778602711).

All three source-level workflows passed. This regression uses source-contract assertions rather than live Sheets failure injection. No live data, deployment, or migration was changed. Phase 4 remains open.


## 2026-12-07 continuation — audit compensation attempt guards

- `apiToggleUserStatus` and `apiAdminResetPassword` now track whether their audit append was actually attempted and skip audit cleanup when an earlier mutation failed before the audit step.
- This prevents rollback from searching for and potentially deleting an unrelated matching audit row when no audit append was initiated. Both paths still invalidate the audit cache before searching after a potentially partial append.
- Added regression assertions for the attempted-write flags, guard ordering, and cache-refresh ordering.
- Application change: `acb827bf3743f2502d00f3971fb4fdb0da914b63`; exact tested source/test head: `cd0c7cf500f5ee0a4c46713e4cb039cf31027a0d`.
- Project Controls Tests: **passed** — [run #47778782118](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778782118).
- Project Health Tests: **passed** — [run #47778782040](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778782040).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47778781914](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47778781914).

All three source-level workflows passed. These assertions do not replace live Sheets failure-injection acceptance. No live data, deployment, or migration was changed. Phase 4 remains open.


## 2026-12-07 continuation — single-record multi-range update compensation

- Review of `updateRecordById_` found that non-adjacent changed columns are written in separate Sheets calls. If a later call persisted and then threw, earlier and current ranges could remain partially applied.
- The helper now records each attempted range before writing, restores attempted ranges in reverse order using the captured before-values, invalidates the table cache after failure, and reports when compensation is incomplete. Untouched columns and formulas are not rewritten.
- Added a Node VM regression test with a mocked sheet where the second range write persists and then throws; the test verifies both ranges are restored in reverse order.
- Application commit: `c09fa368b503eac033ecc7bb5b8ec458da0de4b2`; exact source/test revision: `4f9f055ec9c641660367e4c3927d69036c3582e3`.
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47781403765](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781403765).
- Project Controls Tests: pending at last check — [run #47781403758](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781403758). Do not treat this item as fully CI-cleared until this workflow completes.

The regression is a mocked Node test, not a live Google Sheets acceptance test. No live data, deployment, or migration was changed.


## 2026-12-07 continuation — bulk multi-record update compensation

- The same partial-write exposure existed in `batchUpdateRecordsById_`: an earlier row or range could remain changed if a later write failed after persisting.
- The helper now prebuilds all targeted row/range writes, tracks each attempted write before calling Sheets, compensates every attempted range in reverse order using the original values, invalidates cache, and surfaces incomplete compensation explicitly.
- Added a second Node VM failure-injection test: the second row write persists and then throws; both the throwing row and the earlier row are verified restored.
- Application commit: `a990e83e50a9b2fca2deb345fd05b72b37f4bed6`; test revision: `6134e32f6260098fa351a996e7fe60f75872d665`.
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47781635773](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781635773).
- Project Controls Tests: **pending** at last check — [run #47781635785](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781635785).

Both single-record and bulk-update compensation tests are mocked Node tests, not live Google Sheets acceptance tests. No live data, deployment, or migration was changed.


## 2026-12-07 continuation — generated and caller-supplied ID append compensation

- Both `insertRecordWithGeneratedId_` and `insertRecordWithProvidedId_` could leave a newly appended row behind if the Sheets append persisted and then threw before the helper returned.
- Both helpers now mark the append attempt before the call, re-scan the target ID column after failure, remove the row only when exactly one matching generated/caller-supplied ID is found, invalidate the table cache, and surface ambiguous or failed compensation explicitly.
- Added runtime-style Node mock tests for both generated and caller-supplied IDs where the append persists and then throws; the tests verify cleanup and lock release.
- Generated-ID helper commit: `c1130bafd0a36118da5c2779d61e3bb2e0bddc53`; caller-ID helper commit: `91b6faea2aaf5734cfb032708db6120ba986b23b`; exact test revision: `640e17815ec6123ea725904471c0913442af2558`.
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47781925354](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781925354).
- Project Controls Tests: **pending** at last check — [run #47781925495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47781925495).

These are mocked Node tests, not live Google Sheets acceptance tests. No live data, deployment, or migration was changed.


## 2026-12-07 continuation — deletion and bulk-append compensation

- `deleteRecordsByIds_` now snapshots each targeted row's values and formulas before deletion, tracks attempted contiguous row groups, restores missing rows in original order after a partial/persist-then-throw failure, invalidates cache, and reports ambiguous or incomplete compensation rather than overwriting a changed record.
- `deleteRecordById_` now compensates a persisted single-row deletion failure and restores formulas. The prior post-delete blank-row compaction was removed from this helper because it introduced additional destructive writes outside the record deletion's recovery boundary; blank rows do not affect logical record removal.
- `insertRecords_` now verifies an attempted bulk append against the exact intended row values and removes the appended block if the append persisted before throwing. It refuses cleanup if the observed range is partial or differs from the intended rows.
- Added mocked Node failure-injection tests for bulk row-group deletion, single-row deletion, formula restoration, and bulk append compensation.
- Latest tested source revision: `d465790d110afd13311ee8bd6e5810f4ac9df10a`.
- Project Controls Tests: **passed** — [run #47782921460](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47782921460).
- Project Health Tests: **passed** — [run #47782921539](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47782921539).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47782921473](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47782921473).

These are mocked Node tests and source-level CI checks, not live Google Sheets acceptance. Row values and formulas are restored in the test harness; spreadsheet formatting, protections, and external/manual edits are not certified by these tests. No live data, deployment, or migration was changed.


## 2026-12-07 continuation — multi-row Administrator deletion rollback

- The `apiAdminDeleteUser` rollback helper previously stopped restoring a table's remaining snapshots when one row restoration failed. This could leave later independent sessions or project assignments unrestored even though they were already captured before deletion.
- Restoration now attempts each snapshot independently, invalidates cache and re-reads current identity before each attempt, rejects duplicate current identities, and aggregates row-level failures after all snapshots have been attempted.
- Added a source-contract regression test asserting independent row-level failure boundaries, fresh reads, duplicate protection, and aggregate reporting.
- Latest tested revision: `bb4c75a5bad83bc698be428d2b82ed3b6298289b`.
- Project Controls Tests: **passed** — [run #47783522264](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47783522264).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47783522250](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47783522250).

The restoration test is source-contract coverage; it does not simulate the full multi-sheet Apps Script runtime. No live data, deployment, or migration was changed.


## 2026-12-07 continuation — Administrator session rollback completeness

- `apiUpdateUser` rollback now attempts every captured authentication session and every original project assignment independently. Newly created assignment cleanup has its own failure boundary and no longer prevents attempts to restore original assignment snapshots.
- `apiAdminResetPassword` rollback now isolates cleanup of each newly created session and restoration of each prior session, re-reads current identities after cache invalidation, rejects duplicate session IDs, and aggregates errors after all attempts.
- `apiToggleUserStatus` rollback now uses the same independent cleanup/restoration pattern for authentication sessions, avoiding stop-on-first-error behavior.
- Added source-contract regression coverage for user-update, password-reset, and activation/deactivation rollback loops.
- Latest tested revision: `e29d01249878d6c440fda500514a449d4b4a3687`.
- Project Controls Tests: **passed** — [run #47784273409](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784273409).
- Project Health Tests: **passed** — [run #47784273392](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784273392).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47784273469](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784273469).

These checks are Node/source-contract tests; they do not constitute live Apps Script or Google Sheets acceptance. No production data, deployment, or migration was changed.


## 2026-12-07 continuation — WBS and Change Set delete compensation identity checks

- `rollbackDeletedWbsRecordAndRecalculate_` no longer treats any same-ID row as proof that a deleted WBS record has been restored. If the row exists, its captured before-image fields are compared; a changed replacement is left untouched and reported for Administrator reconciliation. If absent, the original snapshot is reinserted.
- The Change Set adapter's immediate delete compensation now applies the same same-ID replacement check before deciding restoration is already complete. A mismatched replacement is not overwritten or accepted as restored.
- Added regression assertions for both paths.
- Latest tested revision: `0a16c9c073e31545069088c3c65af7090078fa5c`.
- Project Controls Tests: **passed** — [run #47784790224](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784790224).
- Project Health Tests: **passed** — [run #47784790223](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784790223).
- PMO Snapshot Insert Integrity Tests: **passed** — [run #47784790308](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47784790308).

These are source-contract and Node CI checks, not live Apps Script or Google Sheets acceptance. No production data, deployment, or migration was changed.


## 2026-12-07 — WBS/execution rollback identity gate

- Regression coverage now verifies that rollback refreshes the target table, restores an existing record only when its current row matches the transaction after-image, preserves already-restored before-images, and refuses to overwrite a changed same-ID replacement.
- Create compensation deletes a generated record only when the current row matches the expected created after-image. Quality Acceptance, WBS archive/restore, and Activity/Sub-Activity/Task progress rollback callers now supply the required after-image.
- Exact tested source/test head: `846c56bb9e4773f4f3349530ee964c6efe9900c2`.
- Project Controls **718/718**, Project Health **233/233**, PMO Snapshot Integrity **215/215**; **1,166 passed / 0 failed** across the three PR workflows.
- Node/VM/mock/static validation only; deployed Apps Script and live Sheets failure-injection remain unverified.


## 2026-12-07 — shared batch-update compensation guard

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| `batchUpdateRecordsById_` | A later range write fails after an earlier range was written, and an intervening edit changes one attempted range before compensation | Restore only ranges still equal to this transaction's expected output; skip already-restored ranges; preserve third-party values and report incomplete rollback | `tests/database-bulk-cache-invalidation.test.js`; Project Controls run #47786960905 | Implemented; 718 tests passed |

Project Health run #47786960865: 233 passed. PMO Snapshot Integrity run #47786960923: 216 passed. Total: 1,167 passed / 0 failed on source/test head `341eda76cfe6cc2c48fafb2e6d14aa676a47095e`.

**Open follow-up:** outer multi-table rollback in `recalculateProjectProgressEngine_` still needs per-table/per-record expected-after-image guards. This shared-helper correction does not close that separate recovery boundary.


## 2026-12-07 — progress-engine compare-before-restore

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| `recalculateProjectProgressEngine_` | A multi-table progress write fails while another edit may have changed a progress field | Restore only fields still at the captured before-image or this recalculation's expected after-image; preserve unexpected values and unrelated fields; fail closed for missing/duplicate IDs | `tests/database-bulk-cache-invalidation.test.js`, `tests/progress-rollup-engine.test.js`, `tests/execution-hierarchy-progress.test.js`; Project Controls run #47788075686 | Implemented; 718 tests passed |

Project Health run #47788075624: 233 passed. PMO Snapshot Insert Integrity run #47788075511: 218 passed. Total: 1,169 passed / 0 failed on source/test head `30f972008e5d915b6e00a341bddb89ced8359fce`.


## 2026-12-07 — Change Set after-image rollback guard

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Change Set create/update compensation | A business write partially persists, then a same-ID record is externally changed before compensation | Compare current record with exact transaction after-image; delete/restore only on a match; preserve unexpected replacements and require Administrator review | `tests/change-set-apps-script.test.js`; Project Controls run #47788793052 | Implemented; 719 tests passed |

Project Health run #47788792873: 233 passed. PMO Snapshot Insert Integrity run #47788792856: 218 passed. Total: 1,170 passed / 0 failed on source/test head `9a64835346ec888d721415810ebb4b075484c64a`.


## 2026-12-07 — Change Set journal CAS and single-row compensation guard

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Change Set journal | Prepared/Committed/Rolled_Back transition encounters a concurrent or partial journal change | Compare against exact expected prior image; preserve uncertain state and require Administrator reconciliation rather than overwrite | `tests/change-set-apps-script.test.js`; Project Controls run #47789389858 | Implemented; 720 tests passed |
| `updateRecordById_` | A write persists and throws after an intervening edit changes the same cells | Restore only exact transaction output; preserve third-party values; report incomplete rollback | `tests/database-bulk-cache-invalidation.test.js`; Project Controls run #47789389858 | Implemented; 720 tests passed |

Project Health run #47789389885: 233 passed. PMO Snapshot Insert Integrity run #47789389879: 219 passed. Total: 1,172 passed / 0 failed on source/test head `562b95c91ba8a0bf56feceeb4a26dd2f4f2b51ce`.


## 2026-12-07 — Change Set audit provenance and uniqueness

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Prepared before-image audit | A valid attestation exists alongside malformed, conflicting, or duplicate Prepared audit rows | Require exactly one complete matching envelope; block ambiguity without altering immutable history | `tests/change-set-apps-script.test.js`; Project Controls run #47807161748 | Implemented; 722 tests passed |
| Apply-attempt audit | A valid apply audit could previously mask an additional malformed or conflicting row during committed-state verification | Fresh-read Audit_Logs; require exactly one matching project/request/actor/affected-operation envelope | `tests/change-set-apps-script.test.js`; Project Controls run #47807161748 | Implemented; 722 tests passed |

Project Health run #47807161819: 233 passed. PMO Snapshot Integrity run #47807161688: 219 passed. Total: 1,174 passed / 0 failed on source/test head `e282aef71a0c16cc10d26f73ad87b4ab7eff1416`.


## 2026-12-07 — generated-ID append compensation compare-before-delete

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| `insertRecordWithGeneratedId_` | Append persists then throws; same-ID row is changed before compensation | Delete only when the complete persisted row equals the exact attempted row; preserve changed row and surface incomplete rollback | `tests/atomic-generated-id-insert.test.js`; Project Controls run #47808046147 | Implemented; 722 tests passed |
| `insertRecordWithProvidedId_` | Caller-ID append persists then throws; row changes before compensation | Apply the same full-row comparison; preserve unexpected row; set `rollbackFailed` so outer transactions cannot claim clean rollback | `tests/atomic-generated-id-insert.test.js`; PMO Snapshot Integrity run #47808046124 | Implemented; 221 tests passed |

Project Health run #47808046079: 233 passed. Total: 1,176 passed / 0 failed on source/test head `65b0d9d386edbf766a271e84f18fae2b195c6509`.


## 2026-12-07 — Change Set audit append readback gate

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Change Set `writeAudit` adapter | Audit append returns but the row is absent, duplicated, malformed, or does not match the event envelope | Force fresh readback and require exactly one exact actor/action/module/transaction/event match before continuing | `tests/change-set-apps-script.test.js`; Project Controls run #47808330432 | Implemented; 723 tests passed |

Project Health run #47808330371: 233 passed. PMO Snapshot Integrity run #47808330539: 221 passed. Total: 1,177 passed / 0 failed on source/test head `95f3d8c50a65e564e0013777e7cb2964f57f83f5`.


## 2026-12-07 — Administrator reconciliation audit readback and retry

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Administrator reconciliation | Decision audit append is missing, duplicated, mismatched, or persists while the append response throws | Require fresh exact audit readback before journal update; leave journal unchanged on missing readback; retry reuses an exact persisted audit instead of duplicating it | `tests/change-set-apps-script.test.js`; Project Controls run #47808635346 | Implemented; 723 tests passed |

Project Health run #47808635367: 233 passed. PMO Snapshot Integrity run #47808635360: 221 passed. Total: 1,177 passed / 0 failed on source/test head `1700805a188cbf97491d2489282ae06484880d97`.


## 2026-12-07 — Change Set journal post-write readback

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Change Set journal transition | A journal write returns but the durable row is missing, duplicated, or does not match the requested after-image | Invalidate cache and require exactly one exact journal after-image before treating the transition as successful | `tests/change-set-apps-script.test.js`; Project Controls run #47808914914 | Implemented; 724 tests passed |

Project Health run #47808914913: 233 passed. PMO Snapshot Integrity run #47808915006: 221 passed. Total: 1,178 passed / 0 failed on source/test head `d7502f2b9ffc2ff1b0eb322dc35694707213ac1d`.


## 2026-12-07 — retry-compatible Change Set audit provenance

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Prepared/apply audit history | A Change Set is retried after a fully compensated `Rolled_Back` attempt, leaving prior immutable audit rows | Bind each new append readback to its returned `Audit_ID`; during reconciliation require at least one exact envelope and reject any malformed/conflicting candidate, while permitting multiple identical retry events | `tests/change-set-apps-script.test.js`; Project Controls run #47809600260 | Implemented; 722 tests passed |

Project Health run #47809600436: 233 passed. PMO Snapshot Integrity run #47809600399: 221 passed. Total: 1,176 passed / 0 failed on source/test head `95861dbd3124ea1fbd300017016d25587da2286c`.


## 2026-12-07 — full Administrator reconciliation journal after-image

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Administrator reconciliation journal | A journal write changes requested disposition fields but an unrelated field is changed or corrupted before readback | Compare the complete expected after-image; do not report success if any untouched non-empty field differs | `tests/change-set-apps-script.test.js`; Project Controls run #47809895131 | Implemented; 722 tests passed |

Project Health run #47809895030: 233 passed. PMO Snapshot Integrity run #47809895038: 221 passed. Total: 1,176 passed / 0 failed on source/test head `eb999266b19b57906dcfd6a2d5190b178c8c8c4e`.


## 2026-12-07 — retry-aware Change Set audit and journal readback

| Area | Failure mode | Expected recovery behavior | Regression evidence | Status |
|---|---|---|---|---|
| Audit append readback | Prior attempt history shares a Change_Set_ID with the current retry | Return generated Audit_ID and verify the newly appended row by ID; keep prior history immutable | `tests/change-set-apps-script.test.js`; Project Controls run #47810539959 | Implemented |
| Prepared/apply reconciliation audit | Repeated exact audit events from a fully compensated retry, or malformed/conflicting history | Permit multiple identical complete attempt envelopes; reject malformed/conflicting candidates | `tests/change-set-apps-script.test.js`; Project Controls run #47810539959 | Implemented |
| Administrator reconciliation journal | Unchanged journal fields differ after the intended status update | Compare the full expected after-image before reporting success | `tests/change-set-apps-script.test.js`; Project Controls run #47810539959 | Implemented |

Project Health run #47810539878: 233 passed. PMO Snapshot Integrity run #47810539882: 221 passed. Total: 1,176 passed / 0 failed on source/test head `1c0494bcd2c744b8957e1b99d8896bf5a18b183a`.

| Administrator reconciliation decision audit | Event Actor_ID matches but audit row User_Email differs | Reject the decision as conflicting immutable history; do not advance the journal | `tests/change-set-apps-script.test.js`; Project Controls run #47811216718 | Implemented |

Exact tested source/test head: `0abbeb6b5512673d10214e4bf62708b03598ffb2`. Project Controls: 722/722; Project Health: 233/233; PMO Snapshot Insert Integrity: 221/221. Total: 1,176 passed / 0 failed. These are Node/VM/mock/static checks only.

| Administrator committed-state verification | Unrelated field changes after the captured before-image | Reconstruct full after-image from before-image, approved patch and transaction envelope; reject any unexpected field difference | `tests/change-set-apps-script.test.js`; Project Controls run #47811979981 | Implemented |

Exact tested source/test head: `367965e716f1e983f74303550b8c6aec859a16d4`. Project Controls: 722/722; Project Health: 233/233; PMO Snapshot Insert Integrity: 221/221. Total: 1,176 passed / 0 failed. Node/VM/mock/static checks only.


## 2026-12-07 continuation — Change Set approval ownership integrity

- **Source correction:** Change Set approval verification now examines every approval row sharing the Change_Request_ID and fails closed if any row has a foreign or inconsistent Project_ID. Both approved execution and Administrator reconciliation use the same ownership-checked helper.
- **Regression/CI:** exact tested source/test head `034643d95acea039df08993ccccf7fd4e603782a`; Project Controls **723/723**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,177 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438173) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438185) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438169).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets approval workflow, deployment, migration, or live database modification is claimed. Phase 4 remains open.


## 2026-12-07 continuation — Change Set before-image identity verification

- **Source correction:** Administrator reconciliation now verifies that every update/delete before-image carries the exact operation primary ID and the journal's project ownership in both the record's Project_ID and domain-specific owner field. This prevents committed after-image reconstruction from masking a corrupted or mismatched before-image.
- **Regression/CI:** exact tested source/test head `79402dfb52b0de9db3403488985e0ac29903b519`; Project Controls **724/724**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,178 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722458) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722515) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722547).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets reconciliation, deployment, migration, or live database modification is claimed. Phase 4 remains open.

## 2026-12-07 — Change Set delete confirmation and uncertain response

| Scenario | Expected behavior | Regression evidence |
|---|---|---|
| Delete helper returns and target is absent on fresh read | Confirm delete and allow the transaction to continue | Adapter runtime test |
| Delete helper returns but target remains | Treat delete as unconfirmed; attempt safe compensation and surface failure | No-op delete test |
| Delete persists but helper response throws | Fresh-read absence, restore captured before-image, and report the original failure | Uncertain-response test |
| Multiple same-ID rows appear during recovery | Refuse ambiguous automatic restoration | Duplicate-count guard |
| Same-ID replacement differs from captured before-image | Preserve replacement and require Administrator reconciliation | Existing replacement-protection test |

Tested source/test head: e6193798ea327615dd2c4c87632b23e263eeb164. CI: Project Controls **725/725**, Project Health **233/233**, PMO Snapshot Integrity **221/221**; **1,179 passed / 0 failed**. Runs: [47815947053](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947053), [47815947007](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947007), [47815947080](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947080).

Scope remains source-level Node/VM/mock validation; no deployed Apps Script or live Sheets acceptance is claimed.

## 2026-12-07 — Change Set audit-row metadata integrity

| Persisted audit field | Required value | Regression evidence |
|---|---|---|
| Audit_ID | Exact generated ID returned by writer | Existing exact-ID readback test |
| Action | Requested Change Set audit action | Mismatched Action runtime case |
| Module_Name | Change_Management | Mismatched Module runtime case |
| Record_ID | Change_Set_ID | Mismatched Record ID runtime case |
| User_Email | Authenticated actor | Mismatched actor runtime case |
| Updated_Value | Exact canonical event envelope | Existing mismatch and valid-envelope cases |

Exact tested source/test head: 7e9361cfba07ee8e98d235426bfef9ab9f8480f2. CI: Project Controls **726/726**, Project Health **233/233**, PMO Snapshot Integrity **221/221**; **1,180 passed / 0 failed**. Runs: [47816726949](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726949), [47816726900](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726900), [47816726998](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726998).

Scope remains source-level Node/VM/mock validation; no live Apps Script or live Sheets acceptance is claimed.

## 2026-12-07 — Administrator-confirmed rollback retry

| Prior journal state | Retry behavior | Regression evidence |
|---|---|---|
| Rolled_Back with empty rollback-error list and non-empty failure evidence | Retry is permitted only with the same request fingerprint | Executor retry test |
| Prior reconciliation metadata exists | Clear old outcome, evidence hash, previous status, reconciled actor and timestamp in the new Prepared image | Field-by-field assertions |
| Retry starts from an existing journal | Preserve original Created_At; advance Updated_At | Timestamp preservation assertion |
| New Prepared journal is written | Exact compare-and-set/readback can proceed without stale extra fields | Adapter journal-write assertion |

Exact tested source/test head: 7cff18a071d12279d05c3c8ff39ad48ee3c69e48. CI: Project Controls **727/727**, Project Health **233/233**, PMO Snapshot Integrity **221/221**; **1,181 passed / 0 failed**. Runs: [47817438378](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438378), [47817438323](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438323), [47817438765](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438765).

Scope remains source-level Node/VM/mock validation; no deployed Apps Script or live Sheets acceptance is claimed.

## 2026-12-07 — PMO digest financial coverage matrix

| Accessible portfolio condition | Threshold digest financial status | Expected coverage note |
|---|---|---|
| No Financial Monitoring rows anywhere | no_records | No records available |
| Some projects have rows; at least one accessible project has none | incomplete | Names the number of projects without records |
| Every accessible project has rows and all amounts are valid | available | Complete for all accessible projects |
| Any financial row has missing, invalid, or out-of-range amounts | incomplete | Reports unavailable row count |

The digest's no-exception wording is suppressed whenever financial coverage is incomplete. Exact tested source/test head: 1cdb970b48a8b8c0af027ba31624f2aaad149022. CI: Project Controls **728/728**, Project Health **234/234**, PMO Snapshot Integrity **221/221**; **1,183 passed / 0 failed**. Runs: [47818566591](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566591), [47818566845](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566845), [47818566606](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566606).

Scope remains source-level Node/VM/mock validation; no live Apps Script or live Sheets acceptance is claimed.

## 2026-12-07 — progress recalculation rollback identity matrix

| Rollback state | Required behavior | Regression evidence |
|---|---|---|
| One unique row remains under the expected Project_ID | Restore only fields still matching the recalculation after-image | Existing progress snapshot compensation test |
| Same primary ID now belongs to another project | Refuse compensation before any write | Foreign-owner replacement test |
| Primary ID is missing or duplicated | Refuse ambiguous compensation before any write | Duplicate/missing identity guard |
| Cached table contents may be stale | Invalidate cache before reading rollback targets | Fresh-read assertion |
| Simple progress-method snapshots | Retain full Project and Main WBS before-images including Project_ID | Snapshot contract test |

Exact tested source/test head: 70f4676027e13ab49cf593dd6d99a72dcc0b92a4. CI: Project Controls **729/729**, Project Health **234/234**, PMO Snapshot Integrity **221/221**; **1,184 passed / 0 failed**. Runs: [47820040222](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040222), [47820040205](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040205), [47820040021](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040021).

Scope remains source-level Node/VM/mock validation; no live Apps Script or live Sheets rollback test is claimed.

## 2026-12-07 — scheduled digest trigger audit rollback matrix

| Failure point | Required compensation | Regression evidence |
|---|---|---|
| Audit cache is stale before trigger mutation | Invalidate and capture all prior matching Audit_ID values before writes | Stale-cache setup |
| Audit append persists then throws | Restore prior Script Property and trigger schedule; remove only the newly appended audit ID | Persist-then-throw test |
| Older audit rows exist for the same action/module/record | Preserve every ID in the fresh before-image | Prior audit preservation assertion |

Exact tested source/test head: 3701a9d83a6e96e838b23da5bce9e5eb125901de. CI: Project Controls **730/730**, Project Health **234/234**, PMO Snapshot Integrity **221/221**; **1,185 passed / 0 failed**. Runs: [47820622653](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622653), [47820622657](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622657), [47820622658](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622658).

Scope remains source-level Node/VM/mock validation; no live Apps Script trigger, PropertiesService, or email dispatch was performed.

## 2026-12-07 — Administrator user-update rollback matrix

| Transaction concern | Required behavior | Regression evidence |
|---|---|---|
| User, credential, assignment, session, and audit before-images | Invalidate each table before snapshot reads | Snapshot-order test |
| Newly created assignment cleanup | Reject missing IDs, delete by known IDs, then fresh-read and confirm absence | Cleanup readback contract |
| Cleanup fails or leaves created rows | Record rollback error but still attempt every original assignment restoration | Ordering/independent restoration test |
| Same-ID session exists during restoration | Require current User_ID to match target user | Session ownership guard |
| Same-ID assignment exists during restoration | Require target-user association and original Project_ID | Assignment ownership guard |
| Duplicate session or assignment ID | Refuse ambiguous restoration | Existing duplicate-ID checks |

Exact tested source/test head: 77b7d77ed9f6ce14a16e50fe9609e9000ae88068. CI: Project Controls **733/733**, Project Health **234/234**, PMO Snapshot Integrity **221/221**; **1,188 passed / 0 failed**. Runs: [47821884439](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884439), [47821884117](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884117), [47821884136](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884136).

Scope remains source-level Node/VM/mock validation; no live Apps Script or live Sheets rollback acceptance is claimed.

## 2026-12-07 — duplicate Project_ID reporting matrix

| Reporting endpoint | Required behavior | Regression evidence |
|---|---|---|
| Portfolio KPI aggregation | Reject duplicate visible Project_ID rows before calculating KPIs | Shared helper + endpoint contract |
| Executive dashboard portfolio rows | Reject duplicate visible Project_ID rows before project/portfolio roll-up | Shared helper + endpoint contract |
| PMO threshold digest | Reject duplicate visible Project_ID rows before project scoping and alert roll-up | Shared helper + endpoint contract |
| Access boundary | Validate only rows visible to the caller | Endpoint placement after access filtering |

Exact tested source/test head: 8049d464da0ff6f3add917b40c86d653be61f733. CI: Project Controls **734/734**, Project Health **235/235**, PMO Snapshot Integrity **221/221**; **1,190 passed / 0 failed**. Runs: [47832803491](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803491), [47832803575](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803575), [47832803527](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803527).

Scope remains source-level Node/VM/mock validation; no live Sheets corruption scenario or production report run was performed.


## 2026-12-08 — financial record identity regression matrix

| Reporting endpoint | Required behavior | Regression evidence |
|---|---|---|
| Portfolio KPI aggregation | Reject missing or duplicate visible Financial_ID rows before calculating portfolio budget/actual totals | Direct shared-helper tests + endpoint contract |
| Executive dashboard | Reject missing or duplicate visible Financial_ID rows before per-project financial roll-up | Direct shared-helper tests + endpoint contract |
| PMO threshold digest | Reject missing or duplicate visible Financial_ID rows before financial alert generation | Direct shared-helper tests + endpoint contract |
| Access boundary | Validate only visible project rows and only when financial view permission is granted | Endpoint placement after project scoping and permission gate |

Exact tested source/test head: 5850078652e0fb3db1a41b2a039832bf3c7131d0. CI: Project Controls **735/735**, Project Health **236/236**, PMO Snapshot Integrity **221/221**; **1,192 passed / 0 failed**. Runs: [47864339180](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339180), [47864339210](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339210), [47864338943](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864338943).

Scope remains source-level Node/VM/mock/static validation; no live Sheets duplicate-ID corruption scenario or production report run was performed.


## 2026-12-08 — project-level procurement/financial identity matrix

| Endpoint | Required behavior | Regression evidence |
|---|---|---|
| Procurement and financial project view — Procurement_Logistics | Reject missing or duplicate Procurement_ID values before returning rows or calculating procurement value/counts | Direct helper tests + endpoint contract |
| Procurement and financial project view — Financial_Monitoring | Reject missing or duplicate Financial_ID values before returning rows or calculating financial totals | Existing financial helper tests + endpoint contract |
| Access boundary | Validate only requested-project records after both module view permission checks | Endpoint placement after permission checks and Project_ID filtering |

Exact tested source/test head: 765bf00e207dfb085be2ce3b410d8dccb5e1b162. CI: Project Controls **736/736**, Project Health **237/237**, PMO Snapshot Integrity **221/221**; **1,194 passed / 0 failed**. Runs: [47865554597](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554597), [47865554553](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554553), [47865554583](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554583).

Scope remains source-level Node/VM/mock/static validation; no live Sheets duplicate-ID corruption scenario or production report run was performed.


## 2026-12-08 — EVM post-submission period-closure matrix

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| EVM Actual Cost review | Reject a Submitted Actual Cost record if its exact project, approved baseline ID/revision, and control period already have an Approved period-control record | Direct helper fixture + review-endpoint contract |
| EVM Earned Value evidence review | Apply the same post-submission closure check before approval | Direct helper fixture + review-endpoint contract |
| Scope isolation | A closure for another project, baseline revision, or control period must not block the current transaction | Direct helper assertions |

Exact tested source/test head: a295d3c213d5abc008914a5bb55915a66807c175. CI: Project Controls **737/737**, Project Health **237/237**, PMO Snapshot Insert Integrity **221/221**; **1,195 passed / 0 failed**. Runs: [47868456628](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868456628), [47868455875](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455875), [47868455814](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455814).

Scope remains source-level Node/VM/mock/static validation. No live period close or EVM approval was performed.


## 2026-12-08 — EVM Financial Monitoring source-link matrix

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| EVM period-control approval | Validate active Financial_ID links across the exact project/baseline revision before approving period completeness | Direct helper tests + approval-endpoint contract |
| EVM period calculation | Revalidate source-link uniqueness, existence, project ownership, and Cost_Category before using Actual Cost totals | Direct helper tests + calculation-endpoint contract |
| Duplicate provenance | Reject repeated active Source_Financial_ID values even when records fall in different control periods | Cross-period duplicate fixture |
| Historical rejected records | Exclude Rejected rows from active source-link uniqueness so a corrected replacement transaction can be linked | Rejected-row fixture |

Exact tested source/test head: ae2de743a6f4320b7074fab0fad1d01cb6e0f4c0. CI: Project Controls **738/738**, Project Health **237/237**, PMO Snapshot Insert Integrity **221/221**; **1,196 passed / 0 failed**. Runs: [47888552703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552703), [47888552536](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552536), [47888552635](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552635).

Scope remains source-level Node/VM/mock/static validation. No live Financial Monitoring or EVM ledger reconciliation was performed.



## 2026-12-08 — Additional import and client-deck regression coverage

| Area | Regression guard | Result | Boundary |
|---|---|---|---|
| Database import | Formula-like imported strings are prefixed as literal text; typed values remain unchanged; sanitization precedes import-plan writes | Passed | VM/source-level only; no live Sheets formula interpretation |
| Client presentation IDs | Existing IDs are read, collision suffixes allocated, and insertion performed inside one ScriptLock sequence | Passed | Source-contract test; no live concurrent Apps Script execution |

Exact PR #108 head tested: b6af923689bf17726e212c14935676d2a16648a6. Project Controls 750/750, Project Health 237/237, PMO Snapshot Insert Integrity 222/222; 1,209 passed / 0 failed.



## 2026-12-08 — reporting/export identity consistency

| Export path | Required behavior | Regression evidence |
|---|---|---|
| Project module report export | After permission and Project_ID filtering, reject missing/duplicate Procurement_ID and Financial_ID before output projection | Endpoint source-contract test + shared helper tests |
| Procurement CSV | Reject missing/duplicate visible Procurement_ID before CSV serialization | Missing/duplicate fixture + endpoint guard test |
| Financial CSV | Reject missing/duplicate visible Financial_ID before CSV serialization | Missing/duplicate fixture + endpoint guard test |
| Portfolio project CSV | Reject duplicate visible Project_ID before CSV serialization | Duplicate-project fixture + endpoint guard test |

Exact tested application/test head: 07a485511df827de6f445400d338aa6432cedb28. Project Controls **754/754**, Project Health **237/237**, PMO Snapshot Insert Integrity **222/222** — **1,213 passed / 0 failed**. Runs: [48024058168](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058168), [48024058180](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058180), [48024058434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058434).

Scope remains source-level Node/VM/mock/static validation; no live Sheets corruption scenario or production CSV export was performed.


## 2026-12-08 continuation — database import parsing and rollback boundary

- `apiImportDatabaseFromGoogleSheet` accepts both a standard raw spreadsheet ID and a full Google Sheets URL; VM regression coverage verifies the extracted ID reaches `SpreadsheetApp.openById`.
- `restoreDatabaseSheetSnapshot_` restores the captured values/formulas and invalidates cache, but now reports an incomplete rollback when the sheet contains populated columns beyond the captured snapshot width. Those uncaptured columns are preserved for manual review rather than silently left behind while reporting success.
- Regression coverage verifies the original captured columns are restored, an uncaptured concurrent value is not overwritten, the helper throws a controlled manual-review error, and cache invalidation still runs.
- Exact source/test head: `bb0ef6918e6565c4a0489d80269c8f36eeae254e`. Project Controls **772/772**, Project Health **242/242**, PMO Snapshot Integrity **226/226** — **1,240 passed / 0 failed**. Documentation follow-up head `9f41a1323804af373001b9ac12fee820d5473c6b` also passed all three workflows.
- Node/VM/mock evidence only. No live Google Sheets import, concurrent editing, rollback, or deployed Apps Script acceptance was performed.


## 2026-12-08 continuation — final physical row deletion compensation

- Single-record and bulk deletion now restore a deleted final physical row by inserting after the remaining final row; ordinary interior rows continue to restore before their original row number.
- Added persist-then-throw failure-injection tests for both deletion helpers, with a mock sheet whose physical row count shrinks when the last row is deleted.
- This covers a boundary not exercised by the earlier deletion rollback tests, which used spare physical rows.
- Exact source/test head: `1a958e2c03e5574ab47310d6555f827405000242`. Project Controls **772/772** ([#48064669701](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669701)), Project Health **242/242** ([#48064669853](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669853)), PMO Snapshot Integrity **228/228** ([#48064669758](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669758)); **1,242 passed / 0 failed**.
- Node/VM evidence only; no live Sheets row deletion was executed.


## 2026-12-08 — Shared update primary-key immutability

| Helper path | Required behavior | Regression evidence |
|---|---|---|
| `updateRecordById_` | Reject an update payload that changes the row's own `idColumn` before any sheet write | Direct VM mutation-rejection test; asserts zero writes |
| `updateRecordById_` compatibility | Permit the unchanged primary-key value alongside ordinary field updates | Direct VM positive-path test |

Source commit: `9f45e8b6553ccc14f3fa810fff406115686d2c4d`; exact source/test head: `1d61f01f1dbe41963a8771e686be00297258e427`. Project Controls **772/772**, Project Health **242/242**, PMO Snapshot Insert Integrity **230/230**; **1,244 passed / 0 failed**. Runs: [48066592816](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592816), [48066592788](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592788), [48066593001](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066593001).

Scope remains Node/VM/mock/static validation; no live Sheets mutation was performed.


## 2026-12-08 — Bulk update primary-key immutability

| Helper path | Required behavior | Regression evidence |
|---|---|---|
| `batchUpdateRecordsById_` preflight | Reject a changed primary-key value for any requested item before writing any row, including when earlier items are valid | Multi-item VM test asserts the complete table remains unchanged and zero writes occur |
| `batchUpdateRecordsById_` compatibility | Permit an unchanged primary-key value alongside ordinary field updates | Direct VM positive-path test |

Source commit: `43b8d9edc5ff1d8b304b373d852db3fca7f02310`; exact source/test head: `2ab5ff468b61b7b5e44a0911286d587743fff826`. Project Controls **772/772**, Project Health **242/242**, PMO Snapshot Insert Integrity **232/232**; **1,246 passed / 0 failed**. Runs: [48067165374](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165374), [48067165144](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165144), [48067165160](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165160).

Scope remains Node/VM/mock/static validation; no live Sheets mutation was performed.


## 2026-12-08 — Single-record update cache invalidation

| Helper path | Required behavior | Regression evidence |
|---|---|---|
| `updateRecordById_` successful write | Invalidate the affected table cache exactly once after the write; return the before/after record images | Direct VM test verifies persisted value, returned before/after values, and exactly one invalidation |
| `updateRecordById_` persist-then-throw | Compensate attempted writes and invalidate cache after compensation | Existing failure-injection regression verifies restored cells and one invalidation |

Exact source/test head: `f767bf2ed703154a9a29eaf7739dbfd2d349fd54`. Project Controls **772/772**, Project Health **242/242**, PMO Snapshot Insert Integrity **233/233**; **1,247 passed / 0 failed**. Runs: [48069456536](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456536), [48069456393](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456393), [48069456358](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456358).

Scope remains Node/VM/mock/static validation; live Apps Script cache behavior is not claimed.


## 2026-12-08 — Session revocation compare-before-restore

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| `revokeUserAuthSessions_` compensation | Re-read unique session identity, verify owner and all non-revocation fields, accept only the original or transaction-written revocation timestamp, and restore only `Revoked_At` | Auth lifecycle assertions require the shared before-image guard and timestamp guard, prohibit whole-row snapshot writes, and existing helper tests reject changed ownership or session fields |

Exact source/test head: `84fa8d614fb1229d30c3d79b9a9b0447004529d0`. Project Controls **772/772**, Project Health **242/242**, PMO Snapshot Insert Integrity **233/233**; **1,247 passed / 0 failed**. Runs: [48070142188](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142188), [48070142173](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142173), [48070142317](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142317).

Scope remains Node/VM/mock/static validation; deployed Apps Script and live spreadsheet behavior remain unverified.


## 2026-12-08 — User-update session rollback validation result

- Exact tested source/test head: `f4a0933a38e391f9c41f175b7d005169900b8675`.
- Project Controls: **772 passed / 0 failed** — [run #48072972174](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48072972174).
- Project Health: **242 passed / 0 failed** — [run #48072972088](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48072972088).
- PMO Snapshot Insert Integrity: **233 passed / 0 failed** — [run #48072972170](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48072972170).
- **Total: 1,247 passed / 0 failed.** All three workflows completed successfully on the exact source/test head above. Subsequent documentation commits do not change application or test behavior.
- **Boundary:** Node/VM/mock/static validation only. No live Apps Script session rollback acceptance, deployment, migration, or production data modification is claimed.


## 2026-12-08 — Password-reset and deactivation session rollback validation

- **Correction:** `apiAdminResetPassword()` and `apiToggleUserStatus()` now pass one exact transaction revocation timestamp to `revokeUserAuthSessions_()`. Their outer compensation runs only when revocation was attempted, re-reads each session, requires a unique same-owner record matching the complete non-revocation before-image, and accepts only the original or exact transaction-written `Revoked_At`. It restores only `Revoked_At`; missing, duplicate, changed, or unexpectedly timestamped sessions fail closed rather than being recreated.
- **Concurrent-session handling:** both workflows retain independent cleanup attempts for sessions created during the credential-reset/deactivation window. A cleanup failure is recorded without preventing the original session restoration attempts.
- **Exact tested source/test head:** `aae86925b6d3d992a0f88e59c0529743cc51d4df`.
- Project Controls: **773 passed / 0 failed** — [run #48073906307](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48073906307).
- Project Health: **242 passed / 0 failed** — [run #48073906399](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48073906399).
- PMO Snapshot Insert Integrity: **233 passed / 0 failed** — [run #48073906401](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48073906401).
- **Total: 1,248 passed / 0 failed.** All three workflows passed on the exact source/test head above. Subsequent documentation commits do not change application or test behavior.
- **Boundary:** Node/VM/mock/static validation only. No live Apps Script session mutation, deployment, migration, or production data modification is claimed.


## 2026-12-08 — Password-reset credential rollback compare-before-restore

- **Finding:** after a password reset write succeeded, a later session or audit failure caused the outer rollback to rewrite the entire captured credential row. That could overwrite an intervening manual change to an unrelated credential field.
- **Correction:** reset now retains the exact intended credential patch. Compensation re-reads a unique `Credential_ID`, verifies it still belongs to the target user, compares every non-reset field to the original before-image, and permits each reset field only to be either its original value or the exact intended reset value. It restores only reset fields that actually changed; unexpected edits, replacement identities, or ambiguous rows fail closed.
- **Regression coverage:** tests require before-image and intended-after-image checks, identity/ownership validation, field-only restoration, and prohibit whole-row credential snapshot writes.
- **Exact tested source/test head:** `c5da0c5e1eb58d815c5417020dad95aa26ce7ae3`.
- Project Controls: **774 passed / 0 failed** — [run #48074535526](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074535526).
- Project Health: **242 passed / 0 failed** — [run #48074535333](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074535333).
- PMO Snapshot Insert Integrity: **233 passed / 0 failed** — [run #48074535548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074535548).
- **Total: 1,249 passed / 0 failed.** All three workflows passed on the exact source/test head above. Subsequent documentation commits do not change application or test behavior.
- **Boundary:** Node/VM/mock/static validation only. No live Apps Script credential reset, deployment, migration, or production data modification is claimed.


## 2026-12-08 — User-update credential rollback compare-before-restore

- **Finding:** when promoting a password-enabled user to Administrator, `apiUpdateUser()` disabled the existing credential and later restored the entire captured credential row if a subsequent step failed. This could overwrite an intervening edit to an unrelated credential field.
- **Correction:** the update now records the exact `Is_Active` / `Updated_At` patch. Compensation re-reads a unique credential identity, verifies ownership and all non-patch fields against the original before-image, accepts only original or exact transaction-written values for the changed fields, and restores only fields actually changed. Unexpected edits or replacement identities fail closed. If the credential was not disabled by this operation, rollback does not rewrite it.
- **Regression coverage:** tests require the exact patch, identity/ownership and before-image guards, field-only restoration, and no full-row stale credential restore.
- **Exact tested source/test head:** `bdc88e1f06bb3560bf76da8dfb11c07cad45104c`.
- Project Controls: **775 passed / 0 failed** — [run #48074901545](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074901545).
- Project Health: **242 passed / 0 failed** — [run #48074901220](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074901220).
- PMO Snapshot Insert Integrity: **233 passed / 0 failed** — [run #48074901265](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48074901265).
- **Total: 1,250 passed / 0 failed.** All three workflows passed on the exact source/test head above. Subsequent documentation commits do not change application or test behavior.
- **Boundary:** Node/VM/mock/static validation only. No live Apps Script credential update, deployment, migration, or production data modification is claimed.


## 2026-12-08 — Administrator account lifecycle after-image regression matrix

| Area | Regression guard | Result | Boundary |
|---|---|---|---|
| User profile update rollback | Re-read unique User_ID; no-op if already at before-image; restore only when current row exactly matches the transaction after-image | Passed | Node/source contract; no live Sheets concurrency |
| Project assignment update rollback | Capture persisted after-images; validate non-transaction fields and exact intended assignment values; verify created IDs globally; restore/delete only exact after-images | Passed | Node/source contract; no live Sheets assignment failure injection |
| User activation/deactivation | Compare current profile to before-image and restore only Is_Active / Updated_At when values remain original or transaction-written | Passed | Node/source contract; no live Apps Script identity acceptance |
| User creation profile rollback | Verify exact created-row after-image; for persist-then-throw insertion, verify all cells against generated insert payload before deletion | Passed | VM failure injection; no live Sheets append |
| Password credential creation rollback | Expose generated credential record before append; delete only one unique credential matching the exact generated insert image; verify deletion readback | Passed | VM failure injection; no live credential sheet acceptance |

Exact tested source/test head: `e1d713ef8ba8ae9f381e053261237bfce75740de`. Project Controls **776/776**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,253 passed / 0 failed**. Runs: [48084325036](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084325036), [48084324960](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084324960), [48084324980](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084324980).

The checks are source/VM/mock/static evidence only. Live Apps Script/Sheets rollback, deployed authentication, and real concurrent manual-edit behavior remain unverified.


## 2026-12-08 — Phase 4 source handover package evidence

| Deliverable | Evidence | Status |
|---|---|---|
| Cross-module audit log | `PHASE4_CROSS_MODULE_AUDIT_LOG.md` | Assembled |
| Transaction regression matrix | This document | Assembled |
| Source release-gate review | `PHASE4_SOURCE_RELEASE_GATE_REVIEW.md` | Assembled; live acceptance limitations retained |
| Handover index | `PHASE4_HANDOVER_INDEX.md` | Added |
| Reproducible source package | `.github/workflows/build-phase4-handover.yml`; run [#48085264877](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48085264877) | Build passed |
| Exact source/test validation | `e1d713ef8ba8ae9f381e053261237bfce75740de` | 1,253 passed / 0 failed |

The package is a source handover, not a deployment package. No live Apps Script/Sheets, production deployment, migration, or production data operation is claimed. Phase 5 implementation remains unstarted.

## 2026-12-08 — EVM compare-before-restore regression

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| EVM update/audit compensation | Re-read unique record; restore only fields still equal to the exact transaction after-image; preserve unrelated concurrent edits; fail closed on unexpected transaction-field changes | Added VM tests for unrelated-field preservation and refusal to overwrite an unexpected transaction-field value |

Exact tested PR head: `98ddea54f7c519000cc4d592ac30cea77628bb85`. Project Controls **778/778**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,255 passed / 0 failed**. Runs: [48088511678](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511678), [48088511525](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511525), [48088511532](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511532).

Scope remains Node/VM/mock/static validation; deployed Apps Script and live Sheets failure/concurrency behavior remain unverified.

## 2026-12-08 — Shared save/audit compensation regression

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| Shared save/update compensation | Restore only fields still equal to the transaction after-image; preserve unrelated edits; fail closed on unexpected changed fields | Added tests for concurrent unrelated-field preservation and refusing an unexpected transaction-field overwrite |
| Shared create/audit compensation | Delete only a unique created row that still matches the exact insert payload | Added test proving a changed same-ID row is retained and incomplete rollback is surfaced |

Exact tested PR head: `5a8156ce88453fb139e139c0414f3bede75c32eb`. Project Controls **778/778**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,255 passed / 0 failed**. Runs: [48089712255](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712255), [48089712196](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712196), [48089712011](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712011).

Scope remains Node/VM/mock/static validation; live Apps Script and Google Sheets concurrency behavior remain unverified.

## 2026-12-08 — Project Baseline creation rollback regression

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| Baseline create/audit compensation | Capture the persisted generated-ID row after insertion; re-read unique identity; delete only if every persisted field still equals the captured after-image; verify deletion readback | Added regression assertions for exact after-image comparison, fail-closed changed-row handling, and post-delete absence verification |

Exact tested PR head: 27eaf27025224b8c731236a00e7856b5c7a1241e. Project Controls **779/779**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,256 passed / 0 failed**. Runs: [48092375847](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375847), [48092375991](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375991), [48092375554](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375554). Handover archive build: [48092375685](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375685).

Scope remains Node/VM/mock/static validation; live Apps Script and Google Sheets rollback/concurrency behavior remain unverified.
## 2026-12-08 — Progress Log create rollback regression

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| Progress Log create/audit/progress compensation | Capture the persisted generated-ID row; re-read unique identity; delete only when every persisted field equals the captured after-image; verify deletion readback | Added regression assertions for after-image capture, exact comparison, changed-row refusal, and post-delete absence verification |

Exact tested PR head: 3be8bc955470d98a9ac41366d7c7ac565290116c. Project Controls **780/780**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,257 passed / 0 failed**. Runs: [48093040994](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040994), [48093040983](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040983), [48093040936](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040936). Handover archive build: [48093040978](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040978).

Scope remains Node/VM/mock/static validation; live Apps Script and Google Sheets rollback/concurrency behavior remain unverified.
## 2026-12-08 — Progress Log update and linked Activity rollback regression

| Workflow | Required behavior | Regression evidence |
|---|---|---|
| Progress Log update rollback | Re-read unique Log_ID; verify Project_ID; restore only fields still equal to the exact intended after-image; preserve unrelated edits; refuse unexpected transaction-field changes | VM test covers preservation of unrelated manual fields and refusal to overwrite an unexpected Notes edit |
| Linked Activity rollback | Re-read unique Activity_ID; verify project ownership; restore only fields still equal to the transaction after-image | VM test covers unrelated-field preservation and fail-closed unexpected field changes |
| Progress Log create rollback | Delete only a unique row matching the captured full after-image and verify deletion readback | Regression assertions cover exact persisted-row comparison and post-delete absence |

Exact tested PR head: 1dca0eea954cf7c7556f46f5614d10d1f3499bf8. Project Controls **784/784**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,261 passed / 0 failed**. Runs: [48094000999](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094000999), [48094001083](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001083), [48094001205](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001205). Handover archive build: [48094001029](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001029).

Scope remains Node/VM/mock/static validation; live Apps Script and Google Sheets concurrency/rollback behavior remain unverified.

## 2026-12-09 — Users & Permissions integration stabilization

- **Password-only user listing:** `apiGetUsersList()` previously rejected every Users row with a blank Email, despite the hybrid-authentication contract allowing non-Administrator username/password accounts. Email uniqueness validation now permits a blank email only when that exact User_ID has an active password credential; non-credentialed blank-email rows remain rejected, and nonblank normalized emails remain unique.
- **Password-only user editing:** the edit form no longer makes Google email mandatory. The server still enforces the rule that a blank email is allowed only for a non-Administrator with an active password credential. User_ID matching trims incidental whitespace.
- **Status rendering:** both user-list renderers now parse Boolean false, textual FALSE, TRUE/YES/1 consistently; a Boolean false is no longer replaced by the default-active state.
- **Mutation response verification:** create, delete, and activation/deactivation UI handlers now refresh the user list and verify the expected User_ID/state before presenting success. A reported deletion that still appears in fresh readback is surfaced as a deployment/database consistency error, not a success message.
- **Regression coverage:** added UI checks for email-optional password-only editing and Boolean/text status values; expanded email validation tests for active-credential-only blank-email support. The existing user-admin transaction suite now includes these cases.
- **Exact tested PR head:** 4a4ec675a073e18f2b22455321fcb46fcbc1c332.
- Project Controls: **787 passed / 0 failed** — [run #48232718774](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48232718774).
- Project Health: **242 passed / 0 failed** — [run #48232718850](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48232718850).
- PMO Snapshot Insert Integrity: **237 passed / 0 failed** — [run #48232718822](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48232718822).
- **Total: 1,266 passed / 0 failed.** The Phase 4 source handover package rebuilt successfully — [run #48232718880](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48232718880).
- **Boundary:** Node/VM/mock/static validation only. No live Apps Script/Sheets acceptance, test deployment, clasp synchronization, merge, migration, or production data modification occurred. The discrepancy between prior browser success messages and unchanged Sheets still requires verification against the exact deployed test script and spreadsheet.


## 2026-12-09 — source-schema approval and guarded first-Administrator bootstrap

- Removed the retired `Sub_WBS` compatibility tab entirely. The canonical manifest now contains only the 47 required fresh-initialization tables; the runtime projection and JSON remain aligned.
- Source/header validation covers all 45 `DB_CONFIG.TABS` entries, three auxiliary tables, 47 required ordered header arrays, all 18 formerly unresolved source-contract tables, and every declared `Database.gs` migration header list.
- Approved the source-derived schema as `SOURCE_SCHEMA_APPROVED` / `authoritativeForFreshInitialization=true`. This approval is limited to guarded creation of a separate fresh spreadsheet. `liveDatabaseMutationAuthorized=false`; it does not authorize binding, repointing, migrating, or changing an existing/production database.
- Added `FreshDatabaseAdminBootstrap.gs`: owner-only editor entry point, explicit fresh spreadsheet ID, Drive-owner and fresh-name verification, exact identity/audit/auth header checks, empty Users/auth/audit stores, seeded role-permission matrix validation, initial active Administrator rows, readback, audit evidence, allowlist merge, one-time property cleanup, and exact-after-image rollback.
- Added six bootstrap regression cases covering non-authoritative manifest rejection, owner identity, successful bootstrap, partial allowlist-write compensation, wrong target rejection, and property-cleanup rollback. Corrected an email-regex escaping defect discovered by the first CI run; the subsequent PR run passed.
- Exact tested source/test head: `8423c70f973e18be85a8650ab856c6edc8c7894f`.
- Project Controls: **816 passed / 0 failed** — [run #48298389798](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389798).
- Project Health: **243 passed / 0 failed** — [run #48298389821](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389821).
- PMO Snapshot Insert Integrity: **237 passed / 0 failed** — [run #48298390291](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298390291).
- **Total: 1,296 passed / 0 failed.** Phase 4 source handover package succeeded — [run #48298389770](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298389770).
- Follow-up documentation commits record the source-schema approval and deployment boundaries. No Apps Script source was synchronized to Google; no spreadsheet was created, modified, or repointed; no WebApp deployment or live runtime acceptance was performed.

**Next gate:** validate the approved initializer and bootstrap in an isolated TEST Apps Script/Google Sheet, then prove the WebApp's execution identity and explicit database binding before publishing a TEST WebApp version. Production remains untouched.


## 2026-12-09 follow-up — approved source schema and first Administrator bootstrap

This supersedes earlier PR-body statements that 18 required legacy headers remain unresolved or that the schema must remain non-authoritative pending historical workbook recovery.

- The owner confirmed that Apps Script source and persisted-data contracts are authoritative, and Google Sheets must adapt. The canonical manifest now has **47 required ordered-header tables** and no optional compatibility tabs. All 18 formerly unresolved table contracts have source-derived definitions; there are zero required header gaps.
- Canonical JSON and `DatabaseSchemaManifest.gs` now share version `2026-12-09-source-first-3` and exact table/optional/seed-policy parity. Automated tests verify all 45 DB_CONFIG entries, 3 auxiliary tables, all 18 source contracts, and every declared migration header list.
- Manifest status is `SOURCE_SCHEMA_APPROVED`, `authoritativeForFreshInitialization=true`; `liveDatabaseMutationAuthorized=false`. Approval permits only guarded creation of a separate fresh spreadsheet. It does not authorize binding, repointing, migration, or changes to an existing/production database.
- Added `FreshDatabaseAdminBootstrap.gs`, a manual owner-only editor operation that targets an explicit guarded fresh-database ID, verifies ownership and empty authentication stores, creates/readbacks initial Administrator rows, audits the operation, updates the trusted email allowlist, and compensates exact partial writes. It does not create password credentials or change the database binding.
- Six dedicated bootstrap tests pass, including owner checks, manifest fail-closed behavior, successful creation, partial allowlist rollback, wrong-target rejection, and one-time property cleanup rollback. An initial email-regex escaping failure was corrected before the latest passing run.
- Latest tested PR source/test head: `53671a871abaa982d9b57c7bbfc87a1adaf6475c`. Project Controls **816/816** — [PR run #48298867012](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298867012); PMO Snapshot Integrity **237/237** — [PR run #48298868491](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298868491). Project Health **247/247** passed on the immediately preceding source head `8423c70f973e18be85a8650ab856c6edc8c7894f`; no Health source or test files changed afterward. The latest handover package succeeded — [run #48298860269](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48298860269).
- No Apps Script source synchronization, Google Sheets creation/modification, WebApp deployment, database binding change, production mutation, or paid service occurred. TEST runtime identity and browser acceptance remain outstanding.

**Next gate:** run the approved fresh initializer and first-Administrator bootstrap only in an isolated TEST project/spreadsheet, then verify owner-executed WebApp database binding and deploy a TEST WebApp version. Production remains untouched.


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
- Project Health: **247/247 passed** — [run #48485078746](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078746).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48485078719](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078719).
- **Total: 1,336 passed / 0 failed.** Handover package build succeeded — [run #48485078681](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48485078681); artifact SHA-256: `9c9c4cd5ce4b10356756f950dc806709511de5b9f6a3b8855baffcd8869aa1c4`.
- These remain source-level Node/VM/mock/static checks. No TEST source synchronization, database mutation, TEST WebApp deployment, LIVE change, production mutation, merge, or paid service occurred.


## 2026-12-10 — preserve assignment lifecycle history during user profile edits

- Corrected `apiUpdateUser()` so email/role synchronization updates only assignments that satisfy the canonical operational-access policy `isProjectAssignmentActive_()`.
- Completed, revoked, removed, and unknown lifecycle rows are no longer rewritten when a user profile changes. Active and legacy-blank active rows remain synchronized; requested project changes continue through `syncUserProjectAssignments_()`, which creates a new active assignment rather than reviving a terminal row.
- Added a regression test that checks the operational-assignment guard and confirms historical lifecycle states are excluded from profile synchronization.
- Exact tested source/test head: `916e6c6c3edcfd756cae2c770745cde19c93c47c`.
- Project Controls: **855/855 passed** — [run #48487013403](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013403).
- Project Health: **247/247 passed** — [run #48487013352](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013352).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487013386](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013386).
- **Total: 1,337 passed / 0 failed.** Handover package build succeeded — [run #48487013359](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487013359); artifact SHA-256: `c1fb44b9ab409f68e5fb857f3efe0e4a5fa23927393821e04594defb9e34bac4`.
- These remain source-level Node/VM/mock/static validations. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — unified assignment authorization and protected deletion history

- Extended the canonical `isProjectAssignmentActive_()` rule into `Security.gs` authentication-context construction. User administration, project-assignment synchronization, and authenticated project scope now share one fail-closed rule: only Active (or legacy-blank) lifecycle state with an enabled `Is_Active` flag grants project scope. Unknown lifecycle values no longer become active merely because they are not on a denylist.
- Hard deletion now refuses accounts with any Project_Assignments history. The account must be deactivated instead, preserving assignment lifecycle records and their attribution. Existing governed-work and pending-approval deletion guards remain in force. The UI confirmation text now explains this boundary.
- Regression coverage includes the canonical authentication-scope policy and the hard-delete assignment-history guard.
- Exact tested source/test head: `5c96f767dd4de38ac6e9e4b5ed0ec1b7ad654aac`.
- Project Controls: **857/857 passed** — [run #48487713158](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713158).
- Project Health: **247/247 passed** — [run #48487713044](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713044).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48487713047](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713047).
- **Total: 1,339 passed / 0 failed.** Handover package build succeeded — [run #48487713052](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48487713052); artifact SHA-256: `16c0dbfc94645381dca799549fe1fc0f9077dba66c8509cdbea2162fd14bff67`.
- These are source-level Node/VM/mock/static validations only. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — credential and session persistence verification

- Password credential creation now invalidates the credential-table cache and verifies the exact inserted `Credential_ID`, username, user link, active flag, password salt/hash, and metadata before the user-creation transaction can commit. Username uniqueness remains enforced inside the atomic generated-ID insertion callback.
- Administrator password reset now verifies the persisted credential after-image (all original fields plus the reset patch) before revoking sessions or writing the success audit event. Mismatches enter the existing compensation path; no password material is included in error text.
- Shared `revokeUserAuthSessions_()` now re-reads each targeted session under the mutation lock and verifies the exact `Revoked_At` transaction timestamp and unchanged session identity fields. A mismatch enters the same rollback path, so user deactivation, role/email changes, and password resets cannot report success on an unverified session revocation.
- Regression tests cover credential insert read-back, reset after-image verification, and session revocation after-image verification.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48488468314](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468314).
- Project Health: **247/247 passed** — [run #48488386275](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488386275).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48488476223](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488476223).
- **Total: 1,342 passed / 0 failed.** Handover package build succeeded — [run #48488468310](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48488468310); artifact SHA-256: `309c653815dcb6ab70828dc8f58e21611f10e97a332eb69d2f9218954e2dde7c`.
- All validations remain source-level Node/VM/mock/static checks. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared save/audit persisted after-image verification

- `saveRecordAndAuditUnderLock_()` now re-reads the created or updated business record while the transaction lock is held and verifies the persisted identity and every field in the intended write image before appending the success audit event.
- A missing, ambiguous, or mismatched after-image fails the transaction before the audit append. Existing compare-before-restore compensation runs; if the row no longer matches the transaction-owned after-image, the helper refuses speculative deletion/restoration and surfaces incomplete compensation for Administrator review.
- Checkbox-like fields are compared semantically, and Date values in `findRecordRowById_()` are formatted using the spreadsheet timezone so persisted read-back comparisons do not depend on the Apps Script project timezone.
- Added regression coverage for successful create read-back and for refusing to overwrite a mismatched created row.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48489514872](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514872).
- Project Health: **247/247 passed** — [run #48489514849](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514849).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48489514888](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514888).
- **Total: 1,342 passed / 0 failed.** Handover package succeeded — [run #48489514884](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489514884); artifact SHA-256: `628b02e9478e6b500003f662d7f90c85ad4d4035ba2508a2593a7aa3631357d8`.
- These remain source-level Node/VM/mock/static validations only. No TEST source synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — shared delete after-image and compare-before-restore protection

- `deleteRecordWithAuditRollbackUnderLock_()` now verifies that the target row is absent after deletion and before writing the success audit. A no-op or incomplete delete can no longer be reported as successful.
- On rollback, an existing same-ID row is treated as already restored only when every captured field matches the before-image. A same-ID replacement with different content is preserved and reported for Administrator reconciliation rather than overwritten.
- If the target is absent, the helper restores the captured row and verifies the restored after-image. Checkbox-like fields are compared semantically and Date values use the spreadsheet timezone.
- Added regression tests for a delete operation that leaves the row in place and for a same-ID replacement that must not be overwritten during compensation.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **860/860 passed** — [run #48489819408](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819408).
- Project Health: **247/247 passed** — [run #48489819528](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819528).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48489819550](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489819550).
- **Total: 1,342 passed / 0 failed.** Handover package succeeded — [run #48489810487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48489810487); artifact SHA-256: `aaaad1630f8e020636e8968c2c919078074f011c8f0b6f081f6c4b031ca05c51`.
- These remain source-level Node/VM/mock/static validations only. No TEST synchronization, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — EVM create/update after-image and safe compensation

- EVM create persistence now re-reads the generated-ID row and verifies every intended field before audit append. On failure, it deletes only when the current row still matches the exact transaction insert image; a same-ID replacement or changed row is preserved for Administrator reconciliation.
- EVM update persistence now verifies every patched field before audit append. Its compensation compares each transaction-owned field against before/after images, restores only fields still matching the transaction after-image, and verifies the restored before-image. Unrelated edits remain preserved.
- Added regression coverage for EVM create after-image mismatch, safe refusal to delete a changed same-ID row, and EVM update after-image mismatch before audit.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48490253971](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490253971).
- Project Health: **247/247 passed** — [run #48490254051](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490254051).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48490253946](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490253946).
- **Total: 1,344 passed / 0 failed.** Handover package succeeded — [run #48490254024](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490254024); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — Change Set domain write and rollback read-back

- The Apps Script Change Set adapter now verifies persisted create and update after-images before returning success to the coordinator. A no-op, missing, ambiguous, or mismatched row fails the operation before the commit journal can advance.
- Immediate create compensation deletes only a partial row that matches the intended create image and verifies that the row is absent afterward.
- Change Set delete compensation now verifies the restored before-image. The shared rollback restore path verifies the restored snapshot after update or insert, preserving the existing same-ID replacement protection.
- Added regression coverage for create/update after-image checks and restored before-image verification. Existing delete read-back and same-ID replacement tests were retained.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48490683011](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490683011).
- Project Health: **247/247 passed** — [run #48490682967](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490682967).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48490682944](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490682944).
- **Total: 1,354 passed / 0 failed.** Handover package succeeded — [run #48490683060](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48490683060); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — durable idempotency reservation and completion verification

- `dispatchIdempotentMutationV2_()` now re-reads and verifies the full `IN_PROGRESS` ledger reservation before dispatching the business mutation. A missing, ambiguous, or mismatched reservation stops before business execution.
- The `COMPLETED` state and serialized replay response are re-read and verified before the gateway returns success. A completion call that throws after persisting the exact expected after-image is treated as durable success.
- A no-op or mismatched completion write is converted to a verified `INDETERMINATE` state, clearing any unsafe replay response. The recovery path only changes a ledger row whose immutable request identity still matches the reservation; it refuses speculative repair if the row identity/status has changed.
- Regression coverage includes no-op reservation, no-op completion, completion persisted-then-thrown, and corrupted completed-response after-image.
- Exact tested source/test head: `635a8baa738e93a5c25f39b8b4859bad3bbba06e`.
- Project Controls: **868/868 passed** — [run #48491240081](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240081).
- Project Health: **247/247 passed** — [run #48491240000](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240000).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48491240197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491240197).
- **Total: 1,354 passed / 0 failed.** Handover package succeeded — [run #48491239897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48491239897); artifact SHA-256: `69cb90df75bd7f6427423160a3d964265b573c28b8e74ed52760fcf9e155aece`.
- These remain source-level Node/VM/mock/static validations only. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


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


## 2026-12-10 — Project_Assignments checkbox write semantics

- User deactivation now writes the Project_Assignments `Is_Active` checkbox as Boolean `false`, rather than the text string `'FALSE'`. This aligns the mutation with Google Sheets checkbox cell values.
- Added `isExplicitFalseSheetFlag_()` so the deactivation after-image must read back as an explicit unchecked value (`false`, `FALSE`, `NO`, or `0`); blank/missing cells no longer count as proof that the checkbox was updated.
- Rollback compare-before-restore uses the same explicit-false predicate for the transaction after-image. Existing before-image semantics and preservation of terminal assignment history remain unchanged.
- Added a regression test covering Boolean/text unchecked values and rejecting blank/missing values.
- Exact tested source/test head: `c9904db607057ab4451e88aca7c7fb035a4a6ea1`.
- Project Controls: **877/877 passed** — [run #48499365963](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365963).
- Project Health: **247/247 passed** — [run #48499365897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365897).
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48499365901](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365901).
- **Total: 1,363 passed / 0 failed.** Handover package build succeeded — [run #48499365841](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365841).
- These remain source-level Node/VM/mock/static checks. No TEST source sync, Google Sheets mutation, WebApp deployment, LIVE change, merge, or paid service occurred.


## 2026-12-10 — user-status persist-then-throw compensation

- `apiToggleUserStatus()` now records the user-row mutation attempt and captures the intended `Updated_At` timestamp before calling `updateRecordById_()`.
- The user-profile rollback gate no longer depends on `result` being returned. If a Sheets update persists and then throws, rollback still re-reads the user and restores only `Is_Active` / `Updated_At` when they match the captured transaction after-image. A pre-write failure remains a safe no-op; unrelated profile edits remain protected by the before-image guard.
- Added a regression test for the persist-then-throw path and updated the cross-suite assertion to the new attempt-flag contract.
- Exact current source/test branch head: `6b94d317598ece5fb87ec18bd86398b313a9bbdc`.
- Project Controls: **878/878 passed** — [run #48499717487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499717487).
- Project Health: **247/247 passed** — [run #48499365897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365897); no Health source/test files changed after that run.
- PMO Snapshot Insert Integrity: **239/239 passed** — [run #48499837566](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499837566).
- **Total: 1,364 passed / 0 failed.** Handover package build succeeded — [run #48499717438](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499717438).
- These are source-level Node/VM/mock/static checks only. No TEST source sync, Google Sheets mutation, WebApp deployment, LIVE change, merge, or paid service occurred.
