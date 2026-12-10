## Superseding checkpoint — Portfolio and archive visibility — 2026-12-10

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow`  
**Exact source/test head:** `07ff6a21f3b0fd1d90446014a8bedafd56f4ceac`  
**Disposition:** Portfolio, Project Register, executive dashboard, PMO digest, and WBS-reference archive visibility are source-level regression-green. PR remains Draft/Open/Unmerged.

| Validation | Result |
|---|---:|
| Project Controls | 881/881 passed — [run #48505114602](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114602) |
| Project Health | 248/248 passed — [run #48505114703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114703) |
| PMO Snapshot Insert Integrity | 239/239 passed — [run #48505114769](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114769) |
| **Total** | **1,368 passed / 0 failed** |
| Phase 4 handover package | Successful — [run #48505114578](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114578) |

The archive correction normalizes Boolean/TRUE/YES/1 flags, explicitly restricts archived Project Register reads, excludes archived projects from default executive/digest scope, and aligns WBS-reference lists across the reviewed modules.

All checks are Node/VM/mock/static CI. They do not verify deployed Apps Script behavior, real identity/authorization, browser acceptance, or live Sheets operations. No TEST source synchronization, database mutation, WebApp deployment, LIVE change, merge, or paid service occurred. The remaining Phase 4 reporting audit and final release-gate reconciliation are still open.

---

## Superseding checkpoint — Governance approver eligibility — 2026-12-10

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow`  
**Exact source/test head:** `0f77831659c1bd28abb74ce7a8575cc5d0c0c9da`  
**Disposition:** Governance approver/owner identity and assignment guard is source-level regression-green. PR remains Draft/Open/Unmerged.

| Validation | Result |
|---|---:|
| Project Controls | 880/880 passed — [run #48503960198](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960198) |
| Project Health | 247/247 passed — [run #48503960279](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960279) |
| PMO Snapshot Insert Integrity | 239/239 passed — [run #48503960234](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960234) |
| **Total** | **1,366 passed / 0 failed** |
| Phase 4 handover package | Successful — [run #48503960334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960334) |

Governance user eligibility now requires one unambiguous active PMS identity and one explicitly active project assignment. Blank `Is_Active` values and duplicate active identity/assignment rows no longer qualify. The same guard protects approval-stage assignees and quality-action owners.

All results are Node/VM/mock/static CI, not deployed Apps Script behavior, real Google identity/authorization, browser acceptance, or live Sheets operations. No TEST source synchronization, database mutation, WebApp deployment, LIVE change, merge, or paid service occurred. The broader Phase 4 audit and final release-gate reconciliation remain open.

---

## Superseding checkpoint — EVM cost-baseline governance — 2026-12-10

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow`  
**Exact source/test head:** `7d5a570715fa15eb80810ca1255f88cd005c5f78`  
**Disposition:** EVM cost-baseline governance guard added and source-level regression-green. PR remains Draft/Open/Unmerged.

| Validation | Result |
|---|---:|
| Project Controls | 879/879 passed — [run #48503333356](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333356) |
| Project Health | 247/247 passed; unchanged suite, last applicable successful run [#48499365897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365897) |
| PMO Snapshot Insert Integrity | 239/239 passed — [run #48503333334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333334) |
| **Combined** | **1,365 passed / 0 failed** |
| Phase 4 handover package | Successful — [run #48503333335](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333335) |

The EVM baseline workflow now requires an approved project-owned Change Request whose impact assessment explicitly declares cost impact. The same approved request cannot be reused for another approved EVM cost-baseline revision. The check runs at both draft creation and approval.

The combined total includes the unchanged Project Health result; Health was not rerun because this change did not touch its source or tests. All checks are Node/VM/mock/static and do not verify deployed Apps Script behavior, real identity/authorization, browser acceptance, or live Sheets operations. No TEST source synchronization, database mutation, WebApp deployment, LIVE change, merge, or paid service occurred. The wider Phase 4 audit and final release-gate reconciliation remain open.

---

# Current Phase 4 Release-Gate Checkpoint — 2026-12-10

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow`  
**Latest source/test head:** `635a8baa738e93a5c25f39b8b4859bad3bbba06e`  
**Disposition:** Source-level User & Permissions integration fixes are regression-green. PR remains Draft/Open/Unmerged; TEST synchronization and deployment have not been performed.

| Validation | Result |
|---|---:|
| Project Controls | 860/860 passed |
| Project Health | 247/247 passed |
| PMO Snapshot Insert Integrity | 239/239 passed |
| **Total** | **1,342 passed / 0 failed** |
| Phase 4 handover package | Successful |

User & Permissions fixes include canonical fail-closed project-assignment access, preservation of terminal assignment history, active-only profile synchronization, hard-delete protection where assignment history exists, credential insert/reset read-back, and session-revocation read-back. The broader cross-module source audit and final release-gate reconciliation remain open.

All checks are Node/VM/mock/static. They do not verify deployed Apps Script behavior, real Google identity/authorization, browser acceptance, or live Sheets operations. No TEST source synchronization, database mutation, WebApp deployment, LIVE change, merge, or paid service occurred.

---

# Superseding authentication/deployment checkpoint — 2026-12-10

**PR:** #108 — `pms-modernization/phase4-integration-workflow`  
**Verified source/test head:** `a3a6500aca66e1d612ad5a32a7c3b88c5414ccc2`  
**Disposition:** Original `USER_ACCESSING` deployment model restored in source and TEST source-sync preflight; PR remains Draft/Open/Unmerged.

| Validation | Result | Run |
|---|---:|---|
| Project Controls | 833 passed / 0 failed | [#48348614524](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48348614524) |
| Project Health | 243 passed / 0 failed | [#48348614500](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48348614500) |
| PMO Snapshot Insert Integrity | 236 passed / 0 failed | [#48348614617](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48348614617) |
| **Total** | **1,312 passed / 0 failed** | |
| Phase 4 source handover package | Success | [#48348614548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48348614548) |

Changes in this checkpoint:
- Removed Google One Tap initialization/prompt code. The explicit Google Identity Services sign-in button remains, as does username/password login.
- Corrected the custom Retry Google sign-in button: it clears the stale PMS session and returns the user to the explicit Google sign-in button; it no longer merely calls `apiGetSessionContext()` and treats an existing session check as a new Google sign-in.
- Restored database resolution for `USER_ACCESSING`: the configured `PM_DATABASE_SPREADSHEET_ID` is opened using the accessing user's Apps Script authorization. `PM_DATABASE_BINDING_OWNER_EMAIL` is not a visitor-access gate; owner-only setup, audit, and first-Administrator functions keep their own checks.
- Changed the TEST source-sync preflight to require `webapp.executeAs = USER_ACCESSING`; it does not rewrite the manifest or deploy the WebApp.
- Added regression tests for accessing-user database resolution, explicit Google sign-in without One Tap, and the restored TEST deployment mode.

**Important authorization boundary:** `USER_ACCESSING` means each Google account accessing the WebApp must authorize the Apps Script scopes needed by the project and have Editor access to the configured spreadsheet. This source change does not itself resolve the reported Google `403: access_denied`; the OAuth consent/test-user/policy configuration and the exact scope authorization still need to be checked. Sharing the database as “Anyone with the link — Editor” allows link holders to edit the spreadsheet directly, outside PMS role permissions; individual access grants are safer.

These results are Node/VM/mock/static CI only. No TEST source synchronization, Script Property change, TEST WebApp deployment, database initialization/binding, live runtime test, or production change has occurred. The actual TEST manifest remains owner-controlled and must be checked before any source push.

---

# Phase 4 — Source-Level Security and Release-Gate Review

## Superseding checkpoint — 2026-12-09

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow`  
**Verified application/schema/test head:** `12ff854fa618f2c5cc04fcd8f8c128cf4207f281`  
**Disposition:** Source schema approved for guarded separate fresh initialization; TEST source synchronization, deployment and live runtime acceptance remain pending.

| Validation | Result | Run |
|---|---:|---|
| Project Controls | 829 passed / 0 failed | [#48315173954](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48315173954) |
| Project Health | 243 passed / 0 failed | [#48315173912](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48315173912) |
| PMO Snapshot Integrity | 236 passed / 0 failed | [#48315174031](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48315174031) |
| **Total** | **1,302 passed / 0 failed** | |
| Source handover package | Success | [#48315173958](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48315173958) |

The Sub-WBS hierarchy and all Sub-WBS foreign-key fields have been removed from active Apps Script source, API allowlists/contracts, both HTML entry points, project controls, Gantt/progress/workload/reporting, archive/delete logic, Change Set, Governance, EVM, diagnostics, and the canonical/runtime schema manifests. The schema contains 47 required tables (44 DB_CONFIG tabs plus 3 auxiliary tabs), zero optional compatibility tabs, and zero retired Sub-WBS headers.

The approval flag authorizes only guarded creation of a separate fresh database. `liveDatabaseMutationAuthorized=false`; no Google Sheet has been initialized, rebound, reset, or modified, and no Apps Script source sync or WebApp deployment has been performed. The TEST source-sync workflow now requires the existing TEST manifest to declare `webapp.executeAs = USER_ACCESSING` and fails closed otherwise. The accessing-user database authorization, application-user session identity, and first-Administrator bootstrap have source-level regression coverage. The bootstrap now verifies the complete 47-tab inventory and exact ordered headers, and requires every non-Role_Permissions table to be header-only before creating any administrator. A separate owner-only read-only audit reports tab inventory, ordered-header hashes, and row counts without exposing records or changing the target. These controls still require isolated TEST runtime validation. Historical review evidence below is retained as a record of earlier checkpoints and is superseded where it conflicts with this section.


**Review date:** 2026-12-06  
**Pull request:** #108 — `pms-modernization/phase4-integration-workflow`  
**Latest verified application-code commit:** `0eed4eaa85b8046a2af6ea5073f8068f69b3e91d`  
**Current PR head at this review:** documentation-only follow-up commits after the code commit  
**Disposition:** Source-level review in progress; not a production release approval.

## 1. Review boundary

This review covers repository source, Node/VM/mock/static regression evidence, and GitHub Actions results. It does not claim deployed Apps Script runtime behavior, real Google account identity, browser acceptance, or live/disposable Google Sheets migration and restore behavior. No production deployment, live database mutation, paid API, or paid service was used.

## 2. Exact-code-head automated evidence

At application-code commit `c5e20e7dd2d316a52038e5f0dcdad02061ecb6c0`, the three required workflows completed successfully:

| Workflow | Result | Run |
|---|---:|---|
| Project Controls Tests | 651 passed / 0 failed | [#47651773955](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773955) |
| Project Health Tests | 219 passed / 0 failed | [#47651773951](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773951) |
| PMO Snapshot Insert Integrity Tests | 192 passed / 0 failed | [#47651773971](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47651773971) |
| **Total** | **1,062 passed / 0 failed** | |

The later PR commits in this review period changed documentation only. The tested application-code commit is unchanged.

## 3. Source-level security review

| Control area | Source-level disposition | Evidence / limitation |
|---|---|---|
| Authentication context | Reviewed | Authenticated context normalizes role and Boolean Administrator/global-viewer flags; real identity-provider claims remain unverified. |
| Module authorization | Reviewed | `assertPermission_` validates authentication/action, rejects writes to archived projects before the Administrator shortcut, checks explicit module permissions, and enforces project assignment for non-Administrators. |
| API authentication allowlist | Covered by tests | Allowlist synchronization, intentional public/login exceptions, and wrapper installation are covered by `tests/api-auth-coverage.test.js`. |
| V2 request/response validation | Covered by tests | Top-level/nested argument schemas, legacy delegation, error envelopes, response identities, and reserved metadata are covered by `tests/api-contract-dispatch.test.js` and related schema suites. |
| Privileged Administrator operations | Covered by tests | Last-Administrator deletion/deactivation/role-change invariants and lock-held authorization refresh have regression coverage. |
| Public client deck | Covered by tests | Token format and published-state checks are covered; deployed/public browser behavior remains unverified. |
| Project and record scope | Reviewed in part | Authorization-before-target-read and archived-project protections are present across reviewed operational, governance, WBS, and EVM paths. The full endpoint-by-endpoint audit remains open. |
| HTML/XSS and output encoding | CI-covered | Existing HTML/security regression checks run in the source workflows; this document does not claim browser execution or a fresh exhaustive manual taint review. |
| EVM source provenance | Reviewed | Actual Cost submission/review revalidates baseline revision, financial source ownership/category, approved evidence, and submitter/approver separation. |
| Change Set journal safety | Reviewed | Duplicate/identity/fingerprint checks, fail-closed uncertain states, reverse-order compensation, and compare-before-restore protections are present. Controlled Administrator reconciliation endpoint is not yet implemented. |

No new confirmed authorization bypass was identified in the reviewed authorization and EVM slices. This is not a blanket certification of every endpoint or deployed identity behavior.

## 4. Transaction and reference-integrity review

Reviewed during the current audit continuation:

- Execution-node re-parenting and ancestry validation.
- Main WBS, legacy Sub WBS, and Activity archive/restore/delete paths.
- Cross-module references from progress, weekly reports, deliverables, milestones, financial monitoring, procurement, workload, risks, quality, EVM, CPM dependencies, and Unified Actions.
- Quality Inspection/NCR, Weekly Report, Procurement, and Financial Monitoring record writers against the corresponding WBS reference guards.
- Change Set delete preflight and compare-before-restore behavior.
- EVM Actual Cost create/review compensation and audit boundaries.

No new confirmed defect was found in the reviewed WBS lifecycle slice. Existing regression suites cover the principal WBS archive/restore/delete and execution re-parent safeguards. The broader audit of registry, project/user lifecycle, import/reset, and remaining cross-module restore/rollback paths is still in progress.

## 5. Change Set reconciliation

The current adapter safely blocks uncertain, malformed, duplicate, or identity-mismatched journal states and avoids blind before-image overwrite. The reconciliation runbook now specifies:

- Trusted-Administrator-only review.
- Lock-held re-read and compare-and-set against expected status and request fingerprint.
- Evidence-based confirmation of fully committed or fully rolled-back business state.
- Refusal to change the journal when state is mixed or indeterminate.
- Audit evidence and a proposed protected endpoint contract that changes journal disposition only, never business records.

**Remaining gate:** implement and regression-test the protected reconciliation endpoint and additive journal metadata. The design is documented; implementation and runtime recovery are not claimed complete.

## 6. Legacy schema disposition

The manifest has 18 unresolved required fresh-initialization header gaps; the nineteenth partial definition, `Sub_WBS`, is retired/optional. Historical repository source and the fresh-initialization branch do not provide the missing ordered header rows, and the source-package QA audit records that no database workbook was included.

Do not infer headers. Keep `PHASE1_5_DATABASE_SCHEMA_MANIFEST.json` as `DRAFT_INCOMPLETE`. The fresh-database specification defers final schema inventory and initializer acceptance until Phase 5 schema work is complete and stable. This is a Phase 5 fresh-database gate, not a Phase 4 source-integration release blocker.

## 7. Remaining Phase 4 source gates

1. Finish the broader cross-module deletion, restoration, re-parenting, and transaction-side-effect audit.
2. Verify the new controlled Administrator reconciliation endpoint through exact-head CI and continue the wider cross-module audit.
3. Consolidate regression coverage for any additional failure paths identified by the remaining audit.
4. Complete the final exact-head CI verification after the last application-code change.

## 8. Explicitly unverified / excluded

- Deployed Apps Script runtime and Google Sheets service behavior.
- Real Google account identity, role propagation, and authorization.
- Browser acceptance of dashboards, Gantt, reports, exports, and public client decks.
- Disposable spreadsheet migration, rollback, and restore rehearsal.
- Production deployment and production release approval.

These activities remain excluded under the current user constraint. They must be shown as unverified, not passed.

## 9. Current release decision

**Phase 4 is not yet closed. PR #108 remains draft, open, and unmerged.** The source-level security review has found no new confirmed defect in the slices reviewed, and the latest verified code head has 1,048 passing automated checks. The remaining source gates above must be closed before declaring Phase 4 source work complete. The Administrator reconciliation endpoint is now implemented at source level, including immutable before-image attestation, journal-only dispositions, and a fail-closed schema preflight on both apply and recovery. Exact-head source-level CI is verified at the application-code commit; deployed runtime behavior is not verified. Historical journal rows created before before-image attestation remain ineligible for automated reconciliation. No merge or production deployment is authorized by this report.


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


## 10. Final source-level gate disposition — 2026-12-06

- Cross-module deletion/restoration/re-parenting sweep: closed for the reviewed API inventory; no new confirmed defect found. See the dated audit-log disposition.
- Controlled Change Set Administrator reconciliation: implemented and regression-tested for newly attested journal entries. Historical journal rows without `Before_Images_Hash` and the preparation audit remain fail-closed and require separate evidence-based repair.
- Transaction regression consolidation: complete for currently identified scenarios; exact-head CI is 1,062/1,062 passed.
- Legacy 18-table header recovery: deferred to Phase 5 because no authoritative historical workbook/schema artifact is present. No headers were guessed.
- Deployment precondition: the approved schema migration must add the new Change Set Journal columns before using apply/reconciliation on a database that has not yet been migrated. The new APIs preflight and refuse if columns are missing; they do not mutate schema or create backups themselves.

**Source-level Phase 4 work is complete for the reviewed scope.** PR #108 remains draft/open/unmerged pending repository review. Live Apps Script runtime, real Google identity, browser acceptance, disposable-sheet migration/restore, and production deployment remain explicitly unverified/excluded; this is not a production release approval.


## 11. Latest continuation — 2026-12-06

The earlier gate sections above are historical checkpoints; the following is the current source-level disposition and supersedes older implementation/test-count statements where they differ.

### Newly completed source-level corrections
- Archived-project mutation guards were added to Team Workload, Procurement, Financial Monitoring, generic Project Control Registry save/delete, and dedicated WBS deletion paths. The guard runs after project authorization and before target-record reads.
- Project Controls registry save now validates every supplied WBS reference for Milestones, Deliverables, Permits, Risks, Issues, Repository Links, and Approvals. WBS archive/delete preflights now include the corresponding Main/Sub WBS references from those registry families.
- User creation now recovers a generated User_ID from the mutable record object when a sheet append partially persists and throws, allowing the existing compensation path to remove the partial profile and related state.
- `batchUpdateRecordsById_` now invalidates the table cache after successful bulk updates.
- Change Set Administrator reconciliation now reuses an exact prior decision audit after an uncertain journal write, rejects conflicting or missing decision-audit evidence, invalidates caches before uncertain rereads, and verifies every reconciliation journal field before reporting success. Partial journal states remain fail-closed for controlled Administrator review.

### Latest exact source/test CI
The latest application-code commit is `61ca93a948c166f6c410447bd867e5fc0251b375`; the reconciliation regression-test commit is `fda38bfef0403ce8ef5f7acaf218c97766a2320b`. Documentation-only commits follow these code/test commits.
- Project Controls: **658 passed / 0 failed** — [run #3495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192325)
- Project Health: **222 passed / 0 failed** — [run #2523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192313)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4169](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192322)
- Total: **1,073 passed / 0 failed**.

### Remaining source-level work
- Continue the endpoint-by-endpoint review of specialized Governance transitions, EVM lifecycle operations, import/reset, and any remaining multi-record rollback/cache paths. Do not apply blanket archived-project guards where legitimate close-out transitions may need a separately defined policy.
- Continue dashboard, portfolio, and PMO digest consistency review after the already completed financial currency/nullable-total and progress-availability corrections.
- Complete a final exact-head release-gate reconciliation after the remaining source review. Keep the Phase 5 manifest incomplete: 18 required ordered legacy header gaps still lack authoritative source evidence.

### Release decision and excluded verification
**Phase 4 remains in progress at source level; PR #108 remains open, draft, and unmerged.** No merge, clasp synchronization, deployment, migration, or live spreadsheet modification was performed. The user-excluded checks—deployed Apps Script/Sheets runtime, real Google identity/role authorization, browser acceptance, and disposable-spreadsheet migration/restore—remain explicitly unverified and are not represented as passed. All work and CI used the existing zero-cost repository workflow.


### Latest continuation — database transfer/idempotency boundary — 2026-12-06

The import/reset source audit found and corrected a stale-response hazard in the durable idempotency ledger:
- Start Fresh retains the target ledger but converts prior `COMPLETED` rows to `RESET_INVALIDATED`, clears replay JSON, and preserves `IN_PROGRESS`/`INDETERMINATE` rows unchanged.
- Database import does not import the source spreadsheet's API_Request_Ledger. It snapshots and preserves the target instance ledger, invalidates its completed replay responses after the business-data import, and restores the snapshot if rollback is required.
- `RESET_INVALIDATED` keys fail closed until their original 90-day expiry; expired entries may then be reused/cleaned under the existing bounded retention rules.
- Missing/duplicate Request_ID identities are preflighted before the first invalidation write.

Exact test head `d28b9461ecbc245e9decc9fa08db46a459e86fcb` passed all required workflows:
- Project Controls: **662 passed / 0 failed** — [run #3523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795590)
- Project Health: **224 passed / 0 failed** — [run #2548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795561)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795559)
- Total: **1,079 passed / 0 failed**.

No Start Fresh or import was executed. These remain Node/VM/source-level tests, not live or disposable Sheets rehearsal. Phase 4 remains open at source level; the wider Governance/EVM/import-reset and reporting review plus final release-gate reconciliation continue. Phase 5 still has 18 required ordered header gaps. PR #108 remains draft/open/unmerged; no live data, production deployment, or paid service was used.


## 12. Latest source-level continuation — 2026-12-06

This section supersedes earlier remaining-work and exact-head statements where they differ.

### Additional lifecycle and foreign-key corrections
- WBS archive and restore now both require an active owning project before target-record reads. The guard is applied to the complete WBS archive endpoint, not only restoration.
- Sub WBS archive and deletion reference preflights now include `Repository_Links.Related_Sub_WBS_ID`, preventing a dangling repository reference.
- Existing Governance policy exceptions are preserved: controlled close-out of existing meetings, document transmittals/revisions, final Change Request approvals, and Unified Action completion/cancellation remain permitted after project archival. New governance work remains blocked. No blanket guard was added to those close-out transitions.

### Additional reporting consistency corrections
- Portfolio budget and actual totals require complete valid financial rows for every visible project; partial totals are unavailable when any visible project has missing/incomplete financial coverage.
- Portfolio, Executive Dashboard, and threshold digest now share one case-insensitive active workload status rule; Completed, Cancelled, Released, and Inactive assignments are excluded consistently.
- Empty Team_Workload data is reported as `no_records`, with unavailable over-allocation counts/lists, rather than implying zero overallocated people. Threshold digest text also discloses no workload records.

### Import/reset source review
- Start Fresh and Google Sheets import build their target snapshots before destructive writes, create a Drive backup before clearing/replacing target data, and restore the planned sheets plus target idempotency ledger on caught failures.
- Import coverage rejects populated source/target tabs missing on the opposite side and requires matching ordered headers for tabs included in the plan. The source ledger is not imported; the target ledger is preserved and completed replay responses are invalidated.
- Added regression coverage for the import plan snapshot/backup/write/rollback ordering. Neither Start Fresh nor import was executed; live/disposable spreadsheet rehearsal remains excluded.

### Exact tested source head
Application/test head: `6da1f431f0da17267bd19124878fe74d51541c33`. Subsequent commits update audit documentation and PR metadata only.
- Project Controls: **669 passed / 0 failed** — [run #3579](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193237)
- Project Health: **228 passed / 0 failed** — [run #2591](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193201)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4247](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193135)
- Total: **1,090 passed / 0 failed**.

### Current disposition
**Phase 4 remains in progress at source level.** The archived-project, registry/WBS foreign-key, transaction compensation/cache, import/reset/idempotency, and current reporting slices described above have been reviewed and regression-tested. Remaining work is the final wider endpoint-by-endpoint review of specialized Governance/EVM interactions, residual rollback/cache paths, and final dashboard/portfolio/digest consistency reconciliation. The fresh-database manifest remains `DRAFT_INCOMPLETE` with 18 unresolved required ordered legacy headers; no headers were inferred. PR #108 remains open, draft, and unmerged. No merge, clasp sync, deployment, migration, live database modification, or paid service was used.

The excluded validations remain unverified: deployed Apps Script and real Sheets service behavior, real Google account identity/role authorization, browser acceptance, and disposable-spreadsheet migration/restore rehearsal.


## 13. EVM archive-flag normalization — 2026-12-06

The EVM evidence-reference validator now uses the shared `isTruthySheetFlag_` helper for Activity, Sub-Activity, Task, and parent Activity archive flags. This closes the source-level mismatch where EVM rejected literal `TRUE` but could accept `YES`/`1`, unlike the shared project and WBS lifecycle guards. Regression coverage verifies those alternate truthy values are rejected.

Exact test head `33c45cb46626ff3ea29446b7c357d50f489406b3` passed:
- Project Controls: **669 passed / 0 failed** — [run #3587](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512868)
- Project Health: **228 passed / 0 failed** — [run #2597](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512874)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4254](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512880)
- Total: **1,090 passed / 0 failed**.

This is source/VM-level evidence only. Deployed Apps Script and live Sheets behavior remain unverified; Phase 4 remains open pending the wider source audit and final release-gate reconciliation.


## 14. Governance/EVM and quality-acceptance compensation follow-up — 2026-12-06

A source-level review covered the specialized Governance transition paths and EVM baseline/evidence/actual-cost/period lifecycle operations. Their reviewed record-plus-audit persistence uses the shared compensation helpers. Existing EVM regression coverage includes partial record-write, partial audit-write, and update failure injection.

The multi-step Quality Acceptance path now has direct behavioral coverage for its progress-compensation helper, including preservation of prior audit history and continued cleanup/recalculation attempts when one rollback step fails.

Reporting review cross-checked portfolio financial coverage/currency, workload status and no-record semantics, executive latest-progress selection, threshold digest coverage notes, and unified PMO digest propagation. No new mismatch was identified in this reviewed slice.

Latest exact PR test head: 402a7e4e4de6afba8fac23c062a39ed375a4f8d5 (test-only commits after application-code head 33c45cb46626ff3ea29446b7c357d50f489406b3).
- Project Controls: **671 passed / 0 failed** — [run #3596](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977451)
- Project Health: **228 passed / 0 failed** — [run #2603](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977368)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4263](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977445)
- Total: **1,092 passed / 0 failed**.

This remains source-level validation. The wider Phase 4 endpoint/reference audit and final exact-head release-gate reconciliation are still pending. The 18 required legacy header gaps remain unresolved; the fresh-database manifest remains DRAFT_INCOMPLETE. PR #108 remains draft/open/unmerged. Live Apps Script/Sheets, real identity, browser, disposable-sheet migration/restore, merge, and deployment remain excluded.


## 15. Database transfer/reset and execution hierarchy follow-up — 2026-12-06

Reviewed database import coverage and ordering, target sheet value/formula snapshots, pre-import backup, idempotency-ledger preservation/invalidation, rollback across planned tabs, audit cleanup, and Start Fresh regression contracts. Added two VM behavioral tests for snapshot restore values/formulas/cache invalidation and sheet row expansion.

Also reviewed Change Set adapter compensation and journal-state controls, Administrator reconciliation verification, execution re-parent reference guards, and archive/restore ancestry and dependency preflights. No additional source-level defect was identified in this reviewed slice.

Latest exact test head f7081db1657fa2140e8220af559c43b516c3c169:
- Project Controls **673 passed / 0 failed** — [run #3599](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723163)
- Project Health **228 passed / 0 failed** — [run #2605](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723154)
- PMO Snapshot Integrity **193 passed / 0 failed** — [run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723151)
- Total **1,094 passed / 0 failed**.

All three PR workflows passed. This is still source-level validation only. Phase 4 is not closed: remaining endpoint/reference-family review and final release-gate reconciliation are open; 18 legacy header definitions remain unrecovered and the fresh-database manifest remains DRAFT_INCOMPLETE. PR #108 remains draft/open/unmerged; no production deployment or live database change was made.



## 16. Project baseline lifecycle guard — 2026-12-06

The source audit identified that `apiCreateProjectBaseline` lacked an explicit active-project preflight. It now calls `assertExecutionProjectActive_` while holding the existing ScriptLock and before snapshot or insert work. A VM regression test verifies missing and archived projects fail without snapshot or baseline side effects.

Exact PR test head `8c532f1b4c1f998e49658d07e5f91fe8d93e908e` passed:
- Project Controls: **674/674** — [run #3606](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940386).
- Project Health: **228/228** — [run #2610](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940270).
- PMO Snapshot Insert Integrity: **193/193** — [run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940334).
- Total: **1,095 passed / 0 failed**.

All are source-level CI checks. The broader endpoint/reference audit and final release-gate reconciliation remain open. The 18 legacy header gaps remain a Phase 5 dependency; PR #108 remains draft/open/unmerged. No live database or production deployment was touched.



## 17. Project calendar assignment lifecycle guard — 2026-12-06

A source review found that project calendar assignment validated project existence but not active lifecycle state. The adapter now invokes `assertExecutionProjectActive_` under ScriptLock before creating an assignment. The archived-project regression case and active compare-and-set fixture both pass in the Node VM harness.

Application-code head `30eeed60ad92f0d4edb043ea9ce107154532c689`; test head `ca6782a0f1de1f199badc8cb1317605b0bdb7b53`.
- Project Controls **675/675** — [run #3614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258040).
- Project Health **228/228** — [run #2614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668204105).
- PMO Snapshot Insert Integrity **193/193** — [run #4281](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258055).
- Total **1,096 passed / 0 failed**.

The broader endpoint/reference audit and final release gate remain open. The 18 unresolved legacy header gaps remain a Phase 5 dependency. PR #108 remains draft/open/unmerged; no live database or production deployment was touched.



## 18. Execution-record archive lifecycle guard — 2026-12-07

The endpoint previously applied the active-project guard only during restoration, allowing archive requests to reach reference checks and writes for an already archived project. The guard now executes immediately after authorization and before target lookup, so both archive and restore reject missing or archived projects. VM coverage confirms rejection occurs before lookup or write.

Application-code head `629a353f62817ad9a556ccee353fa882db286c0a`; test head `d6656a28cc675caf7490dc9de8e5ed2cf69e1548`.
- Project Controls **676/676** — [run #3625](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469136).
- Project Health **228/228** — [run #2622](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469182).
- PMO Snapshot Integrity **193/193** — [run #4292](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469125).
- Total **1,097 passed / 0 failed**.

The broader endpoint/reference audit and final release gate remain open. The 18 unresolved legacy header gaps remain a Phase 5 dependency. PR #108 remains draft/open/unmerged; no live database or production deployment was touched.



## 19. Permanent user deletion reference coverage — 2026-12-07

Reviewed `assertUserDeletionHasNoGovernedReferences_` and the `apiAdminDeleteUser` compensation path. The guard blocks deletion while Tasks, Unified Actions, Quality Actions, or pending Change Approvals retain assignee/owner references. Behavioral VM tests now cover ID/email matching and pending versus completed approvals.

Latest test head `6ae2a243e269cd4c664ad231cfe362bea2df34fb`; application source unchanged from `629a353f62817ad9a556ccee353fa882db286c0a`.
- Project Controls **677/677** — [run #3629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673376).
- Project Health **228/228** — [run #2626](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673357).
- PMO Snapshot Integrity **194/194** — [run #4296](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673333).
- Total **1,099 passed / 0 failed**.

Phase 4 endpoint/reference review and final release gate remain open. The 18 unresolved legacy header gaps remain a Phase 5 dependency. PR #108 remains draft/open/unmerged; no live database or production deployment was touched.


## 2026-12-07 continuation — Idempotency scope and ledger uniqueness hardening

The complete idempotent-mutation allowlist was compared with endpoint signatures. The project-scope resolver now covers project update/archive, execution-dependency save, calendar assignment, baseline creation, and PMO operations that receive activeProjectId as a fallback argument. Where a PMO payload itself names the target Project_ID/projectId, that payload ownership is preferred over the fallback active project so the ledger scope matches the server mutation target.

A second integrity review found that the gateway detected duplicate Scope_Key rows only when the duplicate matched the current request. It now preflights the entire ledger for missing/duplicate Request_ID and Scope_Key values before pruning, reservation, or business mutation. Regression tests cover duplicate identities in unrelated project scopes and payload-versus-fallback project ownership precedence.

Exact tested PR head: `f52db4760ad91f779fdf077473c26e5709d21ac6`. All three source-level CI workflows passed:
- Project Controls: **682 passed / 0 failed** — [run #47722356939](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722356939).
- Project Health: **233 passed / 0 failed** — [run #47722357045](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722357045).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #47722357082](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722357082).
- Total: **1,109 passed / 0 failed**.

These are Node/VM/mock/static checks only. No live Apps Script or Google Sheets behavior is claimed. Phase 4 remains open for the wider cross-module source audit and final release-gate reconciliation.


## 2026-12-07 continuation — Project status lifecycle integrity

The project-register create/update path allowed a caller to set `Project_Status = Archived` directly, even though the dedicated archive/restore API is responsible for synchronizing `Project_Status` and `Is_Archived`. This could leave the two lifecycle fields inconsistent and bypass the controlled archive transition.

**Correction:** added a shared project-status normalizer to both project creation and update. It accepts only the UI-supported operational values (`Planning`, `Active`, `On Hold`, `Delayed`, `Completed`) and rejects `Archived`; archive and restore remain exclusively controlled by `apiArchiveProject`. Regression coverage verifies allowed values and the rejected archive bypass. The project-creation transaction harness was updated to load the shared helper; after that fixture correction, all workflows passed.

Exact tested PR head: `d81fbc279ccc05e37844569dd8c3cdb733b1a9d2`.
- Project Controls: **683 passed / 0 failed** — [run #47722648545](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722648545).
- Project Health: **233 passed / 0 failed** — [run #47722648589](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722648589).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #47722648524](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722648524).
- Total: **1,110 passed / 0 failed**.

Source-level Node/VM/mock/static evidence only. Deployed Apps Script and real Google Sheets behavior remain unverified. Phase 4 remains open pending the remaining cross-module source audit and final release-gate reconciliation.


## 2026-12-07 verification update — Project creation archive-status failure case

Added an endpoint-level behavioral regression test to the project-creation transaction harness. It verifies that a create request with `Project_Status = Archived` is rejected before any project, creator-assignment, or audit row is written, and that the ScriptLock is released. The harness now loads the shared status normalizer alongside `apiCreateProject`.

Latest exact test head: `6184db70f447313f9f51fce781050f408d3413b2` (application-code behavior unchanged from `d81fbc279ccc05e37844569dd8c3cdb733b1a9d2`). All three PR workflows passed:
- Project Controls: **684 passed / 0 failed** — [run #47722841112](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722841112).
- Project Health: **233 passed / 0 failed** — [run #47722840956](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722840956).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #47722841088](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722841088).
- Total: **1,111 passed / 0 failed**.

Source-level Node/VM/mock/static evidence only; no deployed Apps Script or live Sheets test is claimed.


## 2026-12-07 verification update — shared save/audit partial-write compensation

Added two behavioral tests to tests/governance-apps-script.test.js for the shared saveRecordAndAuditUnderLock_ helper. They cover partial persistence followed by an exception during (1) generated-ID business-row insertion and (2) audit-row insertion, asserting that only the new business/audit rows are removed and pre-existing audit history remains intact.

Latest PR head 188dbe89b853186ccbb33372da9cad2532904ecb; application source unchanged. All three PR workflows passed:
- Project Controls — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318159
- Project Health — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318115
- PMO Snapshot Insert Integrity — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723314246

This is source-level Node/VM/mock validation only. Apps Script and live Sheets runtime failure behavior remains unverified. Phase 4 remains open pending the remaining endpoint/reference-family audit and final release-gate reconciliation.

## 2026-12-07 database transfer lifecycle review

Reviewed Start Fresh, backup-copy, header-template, import-coverage, import, and snapshot-restore paths. The current reset policy covers every configured database table exactly once as reset/preserved/immutable; Project_Calendars remains immutable catalog data, project calendar assignments reset with project data, and identity/authentication/permissions/settings/audit history plus target API idempotency history are preserved. Import excludes source API request history, validates coverage and ordered headers, snapshots target rows/formulas, backs up before replacement, and attempts rollback of the target tables and target ledger. No standalone in-place restore endpoint was found; administrator import is the controlled import/restore path.

Added exhaustive table-lifecycle classification regression coverage. Latest tested commit 1ef0b90c60df965ca29b0e18c5c4b6e3498df173 passed Project Controls, Project Health, and PMO Snapshot Integrity workflows. Project Controls: 687 passed, 0 failed.

Release limitation: this evidence is source-level Node/VM/mock validation only. It does not establish successful live Apps Script execution, Drive backup permissions, or real Google Sheets rollback under partial failures. No deployment, migration, or live database modification occurred.

## 2026-12-07 EVM reference uniqueness correction

EVM project-owned reference resolution now rejects duplicate IDs within a table, and generic WBS references reject an ID that resolves in both Main WBS and legacy Sub WBS. Added VM regression tests for both collision classes. This closes a source-level ambiguity in financial/earned-value evidence linkage; live spreadsheet duplicate-data behavior remains unverified and must be checked before production release.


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
- The manifest remains `DRAFT_INCOMPLETE`: 18 required legacy ordered-header gaps remain, with `Sub_WBS` separately classified as retired/optional compatibility. Do not infer missing headers or initialize a fresh database from this draft.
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


## 2026-12-07 — WBS/execution rollback identity release-gate update

The shared execution rollback now verifies the current row against the exact transaction after-image before restoring an existing record. It refreshes cached data first, treats an already-restored before-image as complete, and refuses to overwrite changed same-ID replacements. Created execution rows are removed only when they still match the captured transaction output. WBS archive/restore, Activity/Sub-Activity/Task progress rollback, and Quality Acceptance compensation use this contract.

Regression evidence on exact tested source/test head `846c56bb9e4773f4f3349530ee964c6efe9900c2`:
- Project Controls: **718 passed / 0 failed** — [run #47785991893](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991893).
- Project Health: **233 passed / 0 failed** — [run #47785991940](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991940).
- PMO Snapshot Insert Integrity: **215 passed / 0 failed** — [run #47785991906](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991906).
- **Total: 1,166 passed / 0 failed.**

**Disposition remains unchanged:** this is source-level Node/VM/mock/static evidence. Phase 4 is not closed; PR #108 remains Draft/Open/Unmerged. No deployment, migration, or live database operation is authorized by these checks. The 18 unrecovered authoritative legacy-header definitions remain a Phase 5 fresh-database dependency.


## 2026-12-07 continuation — shared batch compensation

- **Source correction:** bulk batch rollback now verifies the current attempted cell range equals the transaction's expected output before restoring its before-image. If it already equals the before-image, no write is needed. Any other state is preserved and reported as an incomplete rollback.
- **Regression/CI:** exact source/test head `341eda76cfe6cc2c48fafb2e6d14aa676a47095e`; Project Controls 718/718, Project Health 233/233, PMO Snapshot Insert Integrity 216/216. Total 1,167 passed, 0 failed.
- **Release-gate status:** this is Node/VM/mock/static validation only. The outer progress-engine multi-table snapshot rollback remains an open source-level issue pending expected-after-image protection. No live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — progress-engine recovery guard

- **Source correction:** progress recalculation now records expected after-images before each progress write. Its outer compensation rereads unique target records and performs field-level compare-before-restore. A same-field intervening change is not overwritten; missing/duplicate rows or unexpected values leave automatic recovery incomplete and require controlled review. Only transaction-owned progress/input fields are restored.
- **Regression/CI:** exact source/test head `30f972008e5d915b6e00a341bddb89ced8359fce`; Project Controls 718/718, Project Health 233/233, PMO Snapshot Insert Integrity 218/218. Total 1,169 passed, 0 failed.
- **Release-gate status:** source-level Node/VM/mock/static checks passed. Live Apps Script/Sheets acceptance remains unavailable/not performed. Change Set before-image/recovery consistency remains open. No deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Change Set after-image guard

- **Source correction:** Change Set create/update rollback now verifies the exact transaction after-image before deleting or restoring a record. Unexpected same-ID replacement edits are preserved and surfaced as incomplete rollback for Administrator reconciliation. Successful operations carry their expected after-image into reverse-order compensation.
- **Regression/CI:** exact source/test head `9a64835346ec888d721415810ebb4b075484c64a`; Project Controls 719/719, Project Health 233/233, PMO Snapshot Insert Integrity 218/218. Total 1,170 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static validation only. Remaining Change Set journal/audit state-machine review is open. No live Change Set execution, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — journal state compare-and-set

- **Source correction:** Change Set journal writes now compare the current journal with an exact expected before-image for each state transition. An uncertain initial Prepared write is reread; only an exact intended Prepared image may be transitioned to Rolled_Back. An unchanged prior or absent journal is preserved; unexpected partial state is not overwritten.
- **Shared helper correction:** `updateRecordById_` compensation now verifies attempted cell ranges against expected after-images before restoration and preserves intervening edits. This applies to Change Set journal updates and other single-record transactions.
- **Regression/CI:** exact source/test head `562b95c91ba8a0bf56feceeb4a26dd2f4f2b51ce`; Project Controls 720/720, Project Health 233/233, PMO Snapshot Insert Integrity 219/219. Total 1,172 passed, 0 failed.
- **Release-gate status:** source-level Node/VM/mock/static checks only. Remaining audit append/response uncertainty and reconciliation state transitions remain open. No live transaction, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — strict Change Set audit provenance

- **Source correction:** Prepared and apply-attempt audit verification now invalidates the audit cache and requires exactly one parseable, complete envelope for the Change Set. Duplicate, malformed, conflicting, or cross-project audit entries block reconciliation/commit verification. Audit rows remain immutable; no cleanup or rewriting is performed.
- **Regression/CI:** exact source/test head `e282aef71a0c16cc10d26f73ad87b4ab7eff1416`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 219/219. Total 1,174 passed, 0 failed.
- **Release-gate status:** source-level Node/VM/mock/static checks only. Full Change Set audit/response state-machine review remains open, and live Apps Script/Sheets acceptance has not been performed. No deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — insert compensation ownership and rollback status

- **Source correction:** generated-ID and caller-ID append compensation now compare the full persisted row with the exact attempted row before deleting. Changed or ambiguous same-ID rows are preserved for controlled review.
- **Transaction signal:** incomplete insert compensation now sets `rollbackFailed = true`, allowing the Change Set coordinator to record `Rollback_Failed` rather than `Rolled_Back` when cleanup is not confirmed.
- **Regression/CI:** exact source/test head `65b0d9d386edbf766a271e84f18fae2b195c6509`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static checks only. Full cross-module transaction review remains open; live Apps Script/Sheets acceptance has not been performed. No deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Change Set audit append response verification

- **Source correction:** the Change Set audit adapter now performs a fresh Audit_Logs read after each append and requires exactly one exact event envelope for the expected action, module, Change Set, and authenticated actor before proceeding. Missing, duplicate, or mismatched readback blocks the transaction.
- **Regression/CI:** exact source/test head `95f3d8c50a65e564e0013777e7cb2964f57f83f5`; Project Controls 723/723, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,177 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static checks only. Full state-machine and cross-module review remains open; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Administrator reconciliation audit durability

- **Source correction:** the reconciliation endpoint now performs fresh exact decision-audit readback before changing the journal. If the append is absent or ambiguous, the journal remains unchanged. If the append persisted but the response failed, retry reuses the exact event and avoids a duplicate.
- **Regression/CI:** exact source/test head `1700805a188cbf97491d2489282ae06484880d97`; Project Controls 723/723, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,177 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static validation only. The full Change Set state-machine review remains open; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Change Set journal durability verification

- **Source correction:** Change Set journal writes now use compare-and-set and then perform a fresh exact after-image readback. Missing, duplicate, or mismatched journal rows are reported as uncertain; the transaction is not treated as committed or rolled back without confirmation.
- **Regression/CI:** exact source/test head `d7502f2b9ffc2ff1b0eb322dc35694707213ac1d`; Project Controls 724/724, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,178 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static checks only. Full state-machine and cross-module audit remains open; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — retry-safe audit provenance

- **Source correction:** `writeAuditLog_` now returns its generated Audit_ID; Change Set append readback verifies the exact newly created row by ID. Prepared/apply reconciliation permits multiple identical audit envelopes from separate compensated retries, but rejects any malformed, foreign, or conflicting candidate. Reconciliation-decision audits remain unique.
- **Regression/CI:** exact source/test head `95861dbd3124ea1fbd300017016d25587da2286c`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static checks only. The full Change Set state-machine and cross-module review remains open; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — full reconciliation journal verification

- **Source correction:** Administrator reconciliation now verifies the full journal after-image, including fields that the disposition update was not intended to change. Missing, duplicate, partial, or externally altered journal state cannot be reported as a successful reconciliation.
- **Regression/CI:** exact source/test head `eb999266b19b57906dcfd6a2d5190b178c8c8c4e`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed.
- **Release-gate status:** Node/VM/mock/static checks only. Phase 4 remains open pending the remaining state-machine and cross-module audit; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Change Set audit and journal retry safety

- **Source correction:** Change Set audit append readback is bound to the generated Audit_ID. Retry-compatible Prepared/apply audit history permits repeated identical complete envelopes but still rejects malformed or conflicting evidence. Administrator reconciliation compares the full journal after-image.
- **Regression/CI:** exact source/test head `1c0494bcd2c744b8957e1b99d8896bf5a18b183a`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed.
- **Release-gate status:** source-level Node/VM/mock/static checks only. The Phase 4 cross-module and full state-machine audit remains open; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.

## 2026-12-07 continuation — Reconciliation decision audit actor binding

- **Source correction:** `changeSetReconciliationDecisionAuditExists_()` now requires the immutable audit row's `User_Email` to match the authenticated Administrator in the event's `Actor_ID`. A forged or inconsistent row-level actor cannot be accepted merely because the serialized event claims the correct actor.
- **Regression/CI:** tested source/test head `0abbeb6b5512673d10214e4bf62708b03598ffb2`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed. [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216718) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216545) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216552).
- **Release-gate status:** source-level Node/VM/mock/static checks only. Phase 4 remains open pending the remaining Change Set state-machine and cross-module audit; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.

## 2026-12-07 continuation — Full Change Set committed after-image verification

- **Source correction:** reconciliation now reconstructs the full committed row from the captured before-image, approved patch and transaction-owned fields, and rejects unexpected differences in fields outside the approved patch. `Updated_At` must be present and is bound to the observed value because it is generated inside the adapter and is not stored separately in the Prepared journal.
- **Regression/CI:** exact tested source/test head `367965e716f1e983f74303550b8c6aec859a16d4`; Project Controls 722/722, Project Health 233/233, PMO Snapshot Insert Integrity 221/221. Total 1,176 passed, 0 failed. [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979981) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979920) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979822).
- **Release-gate status:** source-level Node/VM/mock/static checks only. Phase 4 remains open pending the remaining Change Set state-machine and cross-module audit; no live Apps Script/Sheets acceptance, deployment, migration, or live database change is claimed.


## 2026-12-07 continuation — Change Set approval ownership integrity

- **Source correction:** Change Set approval verification now examines every approval row sharing the Change_Request_ID and fails closed if any row has a foreign or inconsistent Project_ID. Both approved execution and Administrator reconciliation use the same ownership-checked helper.
- **Regression/CI:** exact tested source/test head `034643d95acea039df08993ccccf7fd4e603782a`; Project Controls **723/723**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,177 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438173) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438185) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438169).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets approval workflow, deployment, migration, or live database modification is claimed. Phase 4 remains open.


## 2026-12-07 continuation — Change Set before-image identity verification

- **Source correction:** Administrator reconciliation now verifies that every update/delete before-image carries the exact operation primary ID and the journal's project ownership in both the record's Project_ID and domain-specific owner field. This prevents committed after-image reconstruction from masking a corrupted or mismatched before-image.
- **Regression/CI:** exact tested source/test head `79402dfb52b0de9db3403488985e0ac29903b519`; Project Controls **724/724**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,178 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722458) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722515) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722547).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets reconciliation, deployment, migration, or live database modification is claimed. Phase 4 remains open.

## 2026-12-07 — Change Set delete-state release-gate evidence

- [x] Normal Change Set delete now invalidates the relevant table cache and confirms zero rows remain for the target primary ID before the transaction proceeds.
- [x] Uncertain delete responses are re-read from fresh table data; the exact before-image is restored only when the target is absent.
- [x] Duplicate IDs and changed same-ID replacements remain fail-closed during recovery.
- [x] Runtime regression tests cover confirmed deletion, no-op deletion, and persisted-delete/failed-response compensation.
- [x] All three free GitHub Actions workflows passed on exact source/test head e6193798ea327615dd2c4c87632b23e263eeb164: Project Controls 725/725; Project Health 233/233; PMO Snapshot Integrity 221/221; total **1,179/1,179**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947053) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947007) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947080).

**Limit:** this is source-level evidence only. Live Apps Script execution, real Google Sheets write/readback behavior, and browser acceptance remain unverified. This correction does not close Phase 4 or authorize merge/deployment. No migration or production data modification occurred.

## 2026-12-07 — Change Set audit-row metadata release-gate evidence

- [x] Change Set audit append readback binds the generated Audit_ID to the exact top-level Action, Module_Name, Record_ID, User_Email, and serialized event.
- [x] Regression cases reject mismatched action, module, Change_Set_ID record key, and actor metadata.
- [x] All three free GitHub Actions workflows passed on exact source/test head 7e9361cfba07ee8e98d235426bfef9ab9f8480f2: Project Controls 726/726; Project Health 233/233; PMO Snapshot Integrity 221/221; total **1,180/1,180**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726949) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726900) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726998).

**Limit:** source-level validation only. Live Apps Script/Sheets audit persistence, deployment, and browser acceptance remain unverified. Phase 4 remains open and no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — Safe Change Set retry release-gate evidence

- [x] Retrying a verified Rolled_Back journal clears all prior Administrator reconciliation decision metadata before writing the new Prepared state.
- [x] The original journal Created_At value is preserved across retries; Updated_At advances for the new attempt.
- [x] Regression coverage confirms an Administrator-confirmed rollback can be retried with the same fingerprint and reach Committed without stale reconciliation fields.
- [x] All three free GitHub Actions workflows passed on exact source/test head 7cff18a071d12279d05c3c8ff39ad48ee3c69e48: Project Controls 727/727; Project Health 233/233; PMO Snapshot Integrity 221/221; total **1,181/1,181**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438378) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438323) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438765).

**Limit:** source-level evidence only. Live Apps Script/Sheets journal persistence, deployment, and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — PMO digest financial coverage release-gate evidence

- [x] Threshold digest identifies accessible projects without Financial Monitoring rows instead of treating any non-empty partial row set as complete.
- [x] Financial status distinguishes restricted, no_records, incomplete, and available for complete accessible-project coverage.
- [x] Digest text reports missing project coverage and does not claim no threshold exceptions when financial sources are incomplete.
- [x] Regression tests cover partial (one of two projects), complete, and zero-record cases.
- [x] All three free GitHub Actions workflows passed on exact source/test head 1cdb970b48a8b8c0af027ba31624f2aaad149022: Project Controls 728/728; Project Health 234/234; PMO Snapshot Integrity 221/221; total **1,183/1,183**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566591) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566845) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566606).

**Limit:** source-level validation only. Live Apps Script/Sheets reporting, deployment, and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — progress rollback ownership release-gate evidence

- [x] Progress compensation invalidates table cache and re-reads each target before attempting restoration.
- [x] Rollback requires exactly one matching primary ID and confirms both the captured before-image and current row belong to the recalculated Project_ID.
- [x] Duplicate or foreign-owned same-ID rows block compensation without writes.
- [x] Simple progress snapshots retain full ownership-bearing rows; catch-path project identity remains in scope for rollback.
- [x] All three free GitHub Actions workflows passed on exact source/test head 70f4676027e13ab49cf593dd6d99a72dcc0b92a4: Project Controls 729/729; Project Health 234/234; PMO Snapshot Integrity 221/221; total **1,184/1,184**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040222) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040205) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040021).

**Limit:** source-level validation only. Live Apps Script/Sheets rollback behavior and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — scheduled digest trigger audit rollback evidence

- [x] The trigger configuration flow invalidates Audit_Logs before capturing the prior audit-ID before-image.
- [x] Persist-then-throw audit failure restores the previous Script Property and trigger schedule while preserving prior audit history.
- [x] Only audit rows absent from the fresh before-image are considered failed-transaction entries for cleanup.
- [x] All three free GitHub Actions workflows passed on exact source/test head 3701a9d83a6e96e838b23da5bce9e5eb125901de: Project Controls 730/730; Project Health 234/234; PMO Snapshot Integrity 221/221; total **1,185/1,185**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622653) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622657) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622658).

**Limit:** source-level evidence only. Real Apps Script PropertiesService, ScriptApp trigger restoration, and MailApp behavior remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — Administrator user-update rollback release-gate evidence

- [x] User, credential, assignment, session, and audit before-images are refreshed before the first write.
- [x] Created assignment cleanup is verified by fresh readback; missing IDs and surviving created rows are treated as rollback failures.
- [x] Original assignment restoration is attempted even if created-row cleanup fails.
- [x] Session and assignment restoration reject same-ID rows that have changed user/project ownership.
- [x] Dedicated regression tests run in the free Project Controls workflow.
- [x] All three workflows passed on exact source/test head 77b7d77ed9f6ce14a16e50fe9609e9000ae88068: Project Controls 733/733; Project Health 234/234; PMO Snapshot Integrity 221/221; total **1,188/1,188**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884439) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884117) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884136).

**Limit:** source-level evidence only. Live Apps Script session/assignment writes, trigger execution, and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.

## 2026-12-07 — duplicate project identity reporting release-gate evidence

- [x] Portfolio reporting validates unique visible Project_ID values before filtering/aggregating project rows.
- [x] Executive dashboard validates unique visible Project_ID values before deriving per-project and portfolio totals.
- [x] PMO threshold digest validates unique visible Project_ID values before building project maps and financial/workload alerts.
- [x] Validation is scoped to caller-visible projects and does not inspect unauthorized project identities.
- [x] All three free GitHub Actions workflows passed on exact source/test head 8049d464da0ff6f3add917b40c86d653be61f733: Project Controls 734/734; Project Health 235/235; PMO Snapshot Integrity 221/221; total **1,190/1,190**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803491) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803575) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803527).

**Limit:** source-level evidence only. Live Sheets duplicate-identity detection and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification is authorized.


## 2026-12-08 — financial identity reporting release-gate evidence

- [x] Portfolio reporting rejects visible Financial_Monitoring rows with missing or duplicate Financial_ID values before financial aggregation.
- [x] Executive dashboard rejects visible Financial_Monitoring rows with missing or duplicate Financial_ID values before financial aggregation.
- [x] PMO threshold digest rejects visible Financial_Monitoring rows with missing or duplicate Financial_ID values before financial alert generation.
- [x] Checks are applied only after caller project scoping and only when Financial_Monitoring view permission is granted.
- [x] All three free GitHub Actions workflows passed on exact source/test head 5850078652e0fb3db1a41b2a039832bf3c7131d0: Project Controls 735/735; Project Health 236/236; PMO Snapshot Integrity 221/221; total **1,192/1,192**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339180) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339210) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864338943).

**Limit:** source-level evidence only. Live Sheets duplicate-ID detection and deployed Apps Script/browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification was performed.


## 2026-12-08 — project-level procurement/financial identity release-gate evidence

- [x] Procurement and financial project view rejects visible Procurement_Logistics rows with missing or duplicate Procurement_ID values.
- [x] Procurement and financial project view rejects visible Financial_Monitoring rows with missing or duplicate Financial_ID values.
- [x] Checks run after both module view permissions are validated and after records are scoped to the requested Project_ID.
- [x] All three free GitHub Actions workflows passed on exact source/test head 765bf00e207dfb085be2ce3b410d8dccb5e1b162: Project Controls 736/736; Project Health 237/237; PMO Snapshot Integrity 221/221; total **1,194/1,194**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554597) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554553) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554583).

**Limit:** source-level evidence only. Live Sheets duplicate-ID detection and deployed Apps Script/browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification was performed.


## 2026-12-08 — EVM post-submission period-closure release-gate evidence

- [x] Actual Cost review rechecks whether the exact project/baseline revision/control period has already been approved/closed.
- [x] Earned Value evidence review applies the same closure recheck.
- [x] Closure matching is isolated by Project_ID, Cost_Baseline_ID, Baseline_Revision, and Control_Period; unrelated projects/revisions do not block review.
- [x] All three free GitHub Actions workflows passed on exact source/test head a295d3c213d5abc008914a5bb55915a66807c175: Project Controls 737/737; Project Health 237/237; PMO Snapshot Insert Integrity 221/221; total **1,195/1,195**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868456628) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455875) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455814).

**Limit:** source-level evidence only. Live EVM period close/review, deployed Apps Script, Sheets, and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification was performed.


## 2026-12-08 — EVM Financial Monitoring source-link release-gate evidence

- [x] Period-control approval validates active Financial_ID source links across the full project/baseline revision before approval.
- [x] EVM calculation revalidates each active source Financial_ID for uniqueness, existence, project ownership, and Cost_Category consistency before including Actual Cost totals.
- [x] Duplicate source links across control periods are rejected; rejected historical transactions do not reserve the active source link.
- [x] All three free GitHub Actions workflows passed on exact source/test head ae2de743a6f4320b7074fab0fad1d01cb6e0f4c0: Project Controls 738/738; Project Health 237/237; PMO Snapshot Insert Integrity 221/221; total **1,196/1,196**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552703) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552536) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552635).

**Limit:** source-level evidence only. Live EVM/Financial Monitoring reconciliation, deployed Apps Script, Sheets, and browser acceptance remain unverified. Phase 4 remains open; no merge, deployment, migration, or production data modification was performed.



## 2026-12-08 — Source release-gate additions

- [x] Database import formula-injection remediation carried forward: formula-like strings beginning with =, +, -, or @ (including leading whitespace) are converted to literal text before destination setValues; typed numbers, booleans, dates, and nulls are preserved.
- [x] Regression coverage verifies the sanitizer's value handling and its placement before the import plan is written.
- [x] Client-deck ID collision handling verified: existing IDs are checked and a deterministic suffix is allocated while the shared ScriptLock remains held through insertRecordWithProvidedId_.
- [x] Client-deck route and ID regression tests are now included in Project Controls CI.
- [x] Exact PR #108 head b6af923689bf17726e212c14935676d2a16648a6 passed Project Controls 750/750, Project Health 237/237, and PMO Snapshot Insert Integrity 222/222; total 1,209 passed / 0 failed.
- [ ] Live Google Sheets formula interpretation/import/rollback, Apps Script concurrency, browser, and deployed-runtime acceptance remain unverified and are not represented as passed.



## 2026-12-08 — reporting/export identity release-gate evidence

- [x] Project module report exports validate visible Procurement_ID and Financial_ID identities after permission checks and Project_ID scoping.
- [x] Procurement CSV export rejects missing or duplicate visible Procurement_ID values before serialization.
- [x] Financial CSV export rejects missing or duplicate visible Financial_ID values before serialization.
- [x] Portfolio project CSV export rejects duplicate visible Project_ID values before serialization.
- [x] Project Controls 754/754, Project Health 237/237, and PMO Snapshot Insert Integrity 222/222 passed on exact source/test head 07a485511df827de6f445400d338aa6432cedb28; total **1,213/1,213**. [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058168) · [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058180) · [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058434).
- [ ] Live Sheets duplicate/corrupt identity scenarios, deployed Apps Script behavior, browser acceptance, and disposable-sheet migration/restore remain unverified.


## 2026-12-08 — Database import and recovery safeguards

- [x] Corrected Google Sheets ID extraction in `apiImportDatabaseFromGoogleSheet`; standard raw IDs and full Sheets URLs now reach `openById`.
- [x] Added VM regression coverage for both supported input forms.
- [x] Snapshot rollback now detects populated columns outside the captured width after restoring the captured range, preserves those uncaptured columns, and reports rollback as incomplete for manual review instead of silently claiming full recovery.
- [x] Added failure-path coverage for uncaptured concurrent columns and cache invalidation.
- [x] Project Controls **772 passed / 0 failed**, Project Health **242 passed / 0 failed**, PMO Snapshot Insert Integrity **226 passed / 0 failed** on source/test head `bb0ef6918e6565c4a0489d80269c8f36eeae254e`; all three also passed on documentation follow-up head `9f41a1323804af373001b9ac12fee820d5473c6b`.
- **Boundary:** source/VM validation only. Live Apps Script, Google Sheets concurrent-edit behavior, and real import/reset rollback remain unverified.


## 2026-12-08 — Final physical row deletion recovery

- [x] Single-row deletion compensation now appends after the remaining grid when the deleted row was the final physical row.
- [x] Bulk deletion compensation uses the same correct end-of-grid insertion rule.
- [x] Added persist-then-throw VM tests for both paths; the tests assert original row ordering is restored.
- **Boundary:** Node/VM failure-injection only; live Sheets row deletion and deployed Apps Script behavior remain unverified. CI passed on source/test head `1a958e2c03e5574ab47310d6555f827405000242`: Project Controls **772/772** ([#48064669701](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669701)), Project Health **242/242** ([#48064669853](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669853)), and PMO Snapshot Integrity **228/228** ([#48064669758](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669758)); **1,242 passed / 0 failed**.


## 2026-12-08 — Shared update primary-key immutability

- [x] Shared `updateRecordById_` rejects attempts to change the target row's primary-key column before any write.
- [x] Passing the same primary-key value remains supported; ordinary field updates still succeed.
- [x] Direct VM regression tests cover both the rejection and compatibility paths.
- [x] All three workflows passed on exact source/test head `1d61f01f1dbe41963a8771e686be00297258e427`: Project Controls **772/772** ([#48066592816](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592816)), Project Health **242/242** ([#48066592788](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592788)), and PMO Snapshot Insert Integrity **230/230** ([#48066593001](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066593001)); total **1,244/1,244**.
- **Boundary:** source/VM validation only. Live Sheets identity mutation and deployed Apps Script behavior remain unverified; no deployment, migration, or production data modification was performed.


## 2026-12-08 — Shared single and bulk update primary-key immutability

- [x] `updateRecordById_` rejects a changed primary key before any sheet write.
- [x] `batchUpdateRecordsById_` preflights all requested rows and rejects a changed primary key before the first bulk write.
- [x] Both helpers continue to allow the unchanged primary-key value alongside ordinary field updates.
- [x] Regression tests verify single-record rejection, bulk all-or-nothing preflight, and both unchanged-key compatibility paths.
- [x] All three workflows passed on exact source/test head `2ab5ff468b61b7b5e44a0911286d587743fff826`: Project Controls **772/772** ([#48067165374](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165374)), Project Health **242/242** ([#48067165144](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165144)), and PMO Snapshot Insert Integrity **232/232** ([#48067165160](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165160)); total **1,246/1,246**.
- **Boundary:** source/VM validation only. Live Sheets identity mutation and deployed Apps Script behavior remain unverified; no deployment, migration, or production data modification was performed.


## 2026-12-08 — Single-record update cache invalidation

- [x] Successful `updateRecordById_` writes invalidate the affected table cache exactly once; direct VM test verifies the updated cell and before/after return images.
- [x] Persist-then-throw update compensation continues to restore attempted cells and invalidate the cache; covered by existing failure-injection test.
- [x] All three workflows passed on exact source/test head `f767bf2ed703154a9a29eaf7739dbfd2d349fd54`: Project Controls **772/772** ([#48069456536](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456536)), Project Health **242/242** ([#48069456393](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456393)), and PMO Snapshot Insert Integrity **233/233** ([#48069456358](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456358)); total **1,247/1,247**.
- **Boundary:** source/VM validation only. Live Apps Script cache behavior remains unverified; no deployment, migration, or production data modification occurred.


## 2026-12-08 — Session revocation rollback before-image protection

- [x] Session rollback re-reads current records and rechecks global Session_ID uniqueness before compensation.
- [x] Compensation verifies session ownership and non-revocation fields against the captured before-image.
- [x] Compensation restores only `Revoked_At`, and only when its current value is unchanged or equals the transaction's exact revocation timestamp; it no longer rewrites a stale whole-row snapshot.
- [x] All three workflows passed on exact source/test head `84fa8d614fb1229d30c3d79b9a9b0447004529d0`: Project Controls **772/772** ([#48070142188](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142188)), Project Health **242/242** ([#48070142173](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142173)), and PMO Snapshot Insert Integrity **233/233** ([#48070142317](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142317)); total **1,247/1,247**.
- **Boundary:** source/VM/mock/static validation only. Live Apps Script behavior remains unverified; no deployment, migration, or production data modification occurred.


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


## 2026-12-08 — Administrator account lifecycle rollback release-gate evidence

- [x] User-profile update rollback verifies a unique target identity and restores the before-image only when the current row exactly matches the transaction after-image.
- [x] User project-assignment rollback validates non-transaction fields against the before-image, allows only original or intended transaction values, verifies created assignment identities globally, and avoids recreating missing rows.
- [x] User activation/deactivation rollback restores only the transaction-owned status fields after a before-image and expected-value check.
- [x] User creation rollback verifies the created profile before deletion and safely handles generated-ID append persist-then-throw using the exact insert payload.
- [x] Password credential creation exposes its generated insert image before append; compensation removes only the exact transaction-created credential and verifies readback.
- [x] All three free GitHub Actions workflows passed on exact source/test head `e1d713ef8ba8ae9f381e053261237bfce75740de`: Project Controls **776/776**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,253 passed / 0 failed**.
- [ ] Live Apps Script/Sheets account lifecycle rollback, real manual-edit concurrency, browser acceptance, and deployed-runtime acceptance remain unverified and are not represented as passed.

**Disposition:** the reviewed source-level Administrator account lifecycle rollback gaps are closed. Phase 4 remains open pending final source-level reconciliation and handover packaging; no merge, deployment, migration, or production data modification is claimed.


## 2026-12-08 — Phase 4 source-level handover checkpoint

- [x] Cross-module transaction and rollback findings carried by PR #108 are consolidated in the audit log and regression matrix.
- [x] Administrator account lifecycle after-image protections and the latest three-workflow regression evidence are recorded.
- [x] Added a handover index at `PHASE4_HANDOVER_INDEX.md`.
- [x] Added a reproducible zero-cost source-package workflow at `.github/workflows/build-phase4-handover.yml`; GitHub Actions build [#48085264877](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48085264877) succeeded and produced the Phase 4 handover archive.
- [x] Exact application/test head `e1d713ef8ba8ae9f381e053261237bfce75740de` passed Project Controls 776/776, Project Health 242/242, and PMO Snapshot Insert Integrity 235/235 — **1,253 passed / 0 failed**.
- [ ] Live Apps Script/Sheets behavior, actual concurrent edits, real Google identity, browser acceptance, and production deployment/migration/restore acceptance remain unverified.

**Disposition:** pending Phase 4 source-level audit and handover artifacts are assembled. This does not mean live deployment acceptance has passed. PR #108 remains Draft/Open/Unmerged, no production data was modified, and Phase 5 implementation has not started. The 18 authoritative legacy-header gaps remain a separate Phase 5 fresh-database evidence dependency.

## 2026-12-08 — Latest EVM transaction release-gate reconciliation

The shared EVM update/audit compensation path was corrected after review found it replayed a stale full-row snapshot after a later audit failure. It now performs a fresh unique-ID read, accepts only the before-image or exact transaction after-image for each changed field, and restores only transaction-owned fields. Unexpected changes fail closed; unrelated fields are not overwritten. Two regression tests cover preservation of an unrelated concurrent edit and refusal to overwrite an unexpected change to a transaction-owned field.

Exact tested PR head: `98ddea54f7c519000cc4d592ac30cea77628bb85`.

| Workflow | Result | Run |
|---|---:|---|
| Project Controls Tests | 778 passed / 0 failed | [#48088511678](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511678) |
| Project Health Tests | 242 passed / 0 failed | [#48088511525](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511525) |
| PMO Snapshot Insert Integrity | 235 passed / 0 failed | [#48088511532](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511532) |
| **Total** | **1,255 passed / 0 failed** | |

The source handover package was rebuilt successfully on the same head: [run #48088501163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088501163). Its artifact is retained for 30 days.

**Disposition:** this closes the identified EVM update/audit stale-snapshot compensation gap at source level. The wider Phase 4 endpoint/cache/release-gate reconciliation remains in progress. Live Apps Script/Sheets behavior, real identity, browser acceptance, and disposable-sheet migration/restore remain unverified and excluded. No merge, deployment, migration, or production data modification is claimed.

## 2026-12-08 — Shared save/audit transaction release-gate correction

The shared `saveRecordAndAuditUnderLock_` helper was found to have the same stale-snapshot weakness previously corrected in the EVM helper. The shared helper now performs fresh unique-identity readback for both create and update compensation. Updates restore only transaction-owned fields still matching their intended after-image; creates are deleted only if the persisted row still matches the exact insert payload. Unexpected edits, missing rows, and ambiguous identities fail closed. Governance regression harnesses were updated for the new readback contract.

Exact tested PR head: `5a8156ce88453fb139e139c0414f3bede75c32eb`.

| Workflow | Result | Run |
|---|---:|---|
| Project Controls Tests | 778 passed / 0 failed | [#48089712255](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712255) |
| Project Health Tests | 242 passed / 0 failed | [#48089712196](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712196) |
| PMO Snapshot Insert Integrity | 235 passed / 0 failed | [#48089712011](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712011) |
| **Total** | **1,255 passed / 0 failed** | |

The refreshed source handover archive was built on the same head: [run #48089712049](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712049).

**Disposition:** the identified stale-snapshot behavior in the shared save/audit helper is closed at source level for the tested paths. The wider endpoint/cache and final release-gate reconciliation remains open. Live Apps Script/Sheets, real identity, browser acceptance, and disposable-sheet migration/restore remain unverified and excluded. No merge, deployment, migration, or production data modification is claimed.

## 2026-12-08 — Project Baseline rollback release-gate correction

- [x] apiCreateProjectBaseline() captures the persisted baseline after-image after generated-ID insertion.
- [x] Rollback re-reads the unique Baseline_ID and compares all persisted fields against the captured after-image before deletion.
- [x] Changed rows are retained and incomplete rollback is surfaced; successful deletion is verified by fresh readback.
- [x] Exact tested head 27eaf27025224b8c731236a00e7856b5c7a1241e: Project Controls **779/779**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,256 passed / 0 failed**.
- [ ] Live Apps Script/Sheets manual-edit concurrency and deployed rollback acceptance remain unverified.

**Disposition:** the identified baseline create/audit compensation gap is closed at source level for the tested path. Phase 4 remains open pending remaining endpoint/cache review and final release-gate reconciliation. No merge, deployment, migration, or production data modification is claimed.
## 2026-12-08 — Progress Log create rollback release-gate correction

- [x] apiSaveProgressLog() captures the persisted Progress Log after-image after generated-ID insertion.
- [x] Rollback re-reads the unique Log_ID and compares every persisted field against the captured after-image before deletion.
- [x] Changed rows are retained and incomplete rollback is surfaced; successful deletion is verified by fresh readback.
- [x] Exact tested head 3be8bc955470d98a9ac41366d7c7ac565290116c: Project Controls **780/780**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,257 passed / 0 failed**.
- [ ] Live Apps Script/Sheets manual-edit concurrency and deployed rollback acceptance remain unverified.

**Disposition:** the identified Progress Log create/audit compensation gap is closed at source level for the tested path. Phase 4 remains open pending remaining endpoint/cache review and final release-gate reconciliation. No merge, deployment, migration, or production data modification is claimed.
## 2026-12-08 — Progress Log transaction rollback release-gate correction

- [x] Progress Log creation rollback captures and verifies the exact persisted generated-ID row before deletion.
- [x] Progress Log update rollback restores only fields still equal to the intended transaction after-image after fresh unique-ID and project-ownership checks.
- [x] Linked Activity rollback uses the same compare-before-restore rule for the exact transaction patch.
- [x] Regression tests verify unrelated edits survive and unexpected transaction-field edits are not overwritten.
- [x] Exact tested head 1dca0eea954cf7c7556f46f5614d10d1f3499bf8: Project Controls **784/784**, Project Health **242/242**, PMO Snapshot Insert Integrity **235/235** — **1,261 passed / 0 failed**.
- [ ] Live Apps Script/Sheets manual-edit concurrency and deployed rollback acceptance remain unverified.

**Disposition:** the reviewed Progress Log create/update and linked Activity compensation paths are closed at source level for the tested scenarios. Phase 4 remains open pending remaining endpoint/cache review and final release-gate reconciliation. No merge, deployment, migration, or production data modification is claimed.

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

- Corrected canonical manifest structure so the 47 required fresh-initialization tables are separate from the optional retired `Sub_WBS` compatibility tab. The runtime projection already used this split; canonical JSON and runtime are now aligned.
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

- The owner confirmed that Apps Script source and persisted-data contracts are authoritative, and Google Sheets must adapt. The canonical manifest now has **47 required ordered-header tables** plus one optional retired `Sub_WBS` compatibility tab. All 18 formerly unresolved table contracts have source-derived definitions; there are zero required header gaps.
- Canonical JSON and `DatabaseSchemaManifest.gs` now share version `2026-12-09-source-first-2` and exact table/optional/seed-policy parity. Automated tests verify all 45 DB_CONFIG entries, 3 auxiliary tables, all 18 source contracts, and every declared migration header list.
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
