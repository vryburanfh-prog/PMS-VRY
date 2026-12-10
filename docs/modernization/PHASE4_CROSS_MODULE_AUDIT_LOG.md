## Superseding checkpoint — Portfolio and archive visibility reconciliation — 2026-12-10

**Exact source/test head:** `07ff6a21f3b0fd1d90446014a8bedafd56f4ceac`

The reporting audit found inconsistent archive handling: some portfolio, executive, and WBS-related read paths excluded only the literal string `TRUE`, while the shared flag normalizer also recognizes Boolean `true`, `YES`, and `1`. The Project Register's optional archived-record path also lacked an explicit privileged-role check.

**Correction:**
- Portfolio `includeArchived` is normalized as a sheet flag and remains restricted to privileged project roles. Default portfolio visibility excludes either an archived flag or `Project_Status = Archived`.
- Project Register now applies the same privileged-role gate when archived records are requested and excludes archived flag/status values by default.
- Executive dashboard excludes archived projects by default; the Unified PMO Digest inherits that same accessible active-portfolio scope through its executive data source.
- Project WBS/schedule, Gantt, Project Controls registry, Progress/Weekly Reports, Team Workload, and Procurement/Financial WBS-reference reads now use the shared archive-flag normalizer rather than comparing only to literal `TRUE`.
- The project-level WBS/schedule read guard also rejects `Project_Status = Archived`, even if the archive flag is inconsistent.

Regression coverage verifies normalized archive filtering, explicit Project Register privilege checks, executive dashboard exclusion, and normalized WBS-reference reads.

**Validation:** Project Controls **881/881 passed** ([run #48505114602](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114602)); Project Health **248/248 passed** ([run #48505114703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114703)); PMO Snapshot Insert Integrity **239/239 passed** ([run #48505114769](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114769)); **total 1,368 passed / 0 failed**. Handover package build succeeded ([run #48505114578](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48505114578)).

These remain Node/VM/mock/static checks only. No TEST source sync, Sheets mutation, WebApp deployment, LIVE change, merge, or paid service occurred. Phase 4 remains open for the remaining reporting and cross-module audit and final release gate.

---

## Superseding checkpoint — Governance approver identity and assignment validation — 2026-12-10

**Exact source/test head:** `0f77831659c1bd28abb74ce7a8575cc5d0c0c9da`

The Governance eligibility helper previously selected the first active user matching an email and accepted any assignment with a non-terminal status; a blank `Is_Active` value was treated as active. That was weaker than the current project-assignment access model.

**Correction:** `assertGovernanceProjectUser_()` now fails closed unless:
- Exactly one active PMS user matches the normalized email.
- Exactly one assignment matches that user and project.
- The assignment has `Assignment_Status = Active` and an explicitly true `Is_Active` value.
- Duplicate active users or duplicate active assignments are rejected rather than silently accepted.

The regression suite covers blank assignment flags, duplicate active assignments, duplicate active user emails, and the valid single-assignment case. Existing quality-owner and approval-stage flows continue to use this common guard.

**Validation:** Project Controls **880/880 passed** ([run #48503960198](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960198)); Project Health **247/247 passed** ([run #48503960279](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960279)); PMO Snapshot Insert Integrity **239/239 passed** ([run #48503960234](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960234)); **total 1,366 passed / 0 failed**. Handover package build succeeded ([run #48503960334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503960334)).

These remain Node/VM/mock/static checks only. No TEST source sync, Sheets mutation, WebApp deployment, LIVE change, merge, or paid service occurred. Phase 4's wider audit and release gate remain open.

---

## Superseding checkpoint — EVM cost-baseline governance linkage — 2026-12-10

**Exact source/test head:** `7d5a570715fa15eb80810ca1255f88cd005c5f78`

The EVM source audit found that a revised cost baseline checked only whether its linked Change Request was Approved. It did not require the request's impact assessment to explicitly identify a cost impact, and it did not prevent the same approved request from authorizing another approved EVM cost-baseline revision.

**Correction:** `evmAssertApprovedCostChangeRequest_()` now:
- Requires a unique project-owned, already-approved Change Request.
- Parses `Impact_Assessment_JSON` and requires `cost.affected === true` plus a non-empty cost-impact summary.
- Rejects reuse when another approved EVM cost baseline already references the same Change Request.
- Runs both when a cost baseline is created and again when it is approved, so a stale draft cannot bypass the current linkage rule.

Regression coverage exercises approved/pending status, cost impact true/false, one-time use, and exclusion of the baseline currently being approved.

**Validation:** Project Controls **879/879 passed** ([run #48503333356](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333356)); PMO Snapshot Insert Integrity **239/239 passed** ([run #48503333334](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333334)); Project Health remains **247/247 passed** on the latest applicable unchanged workflow ([run #48499365897](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48499365897)); handover package build succeeded ([run #48503333335](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48503333335)). Combined evidence: **1,365 passed / 0 failed** across the three suites; Health was not rerun because this checkpoint did not change Health source/tests.

This remains Node/VM/mock/static validation. No TEST source sync, spreadsheet mutation, WebApp deployment, LIVE change, merge, or paid service occurred. The wider Phase 4 audit and final release gate remain open.

---

# Phase 4 — Cross-Module Integration Audit Log

## Current Phase 4 checkpoint — 2026-12-10

**PR:** [#108](https://github.com/vryburanfh-prog/PMS-VRY/pull/108) — `pms-modernization/phase4-integration-workflow` (Draft/Open/Unmerged)  
**Latest source/test head:** `635a8baa738e93a5c25f39b8b4859bad3bbba06e`  
**Latest documentation head:** `90503a37744aa5d339d7c6ffc07e33ec49388305`

- User & Permissions source audit now covers canonical assignment access, preservation of terminal assignment history, profile-edit synchronization, protected hard deletion, password credential insert/reset read-back, and session revocation read-back.
- Exact source/test-head CI: Project Controls **860/860**, Project Health **247/247**, PMO Snapshot Insert Integrity **239/239** — **1,342 passed / 0 failed**. Handover package build succeeded.
- The broader Phase 4 cross-module endpoint/reference/rollback audit remains open. The next source-only review continues through Change Set, EVM, Governance/Quality, reporting, and database-transfer transaction boundaries.
- These results are Node/VM/mock/static evidence only. No TEST source sync, Google Sheets mutation, WebApp deployment, LIVE change, merge, or paid service occurred. Apps Script runtime, real identity, browser, and spreadsheet migration/restore acceptance remain separate unverified gates.

---

## Scope and verification boundary

This log records source-level findings and regression coverage on the Phase 4 branch. It is not a runtime acceptance report. No production deployment, live database mutation, or disposable-spreadsheet rehearsal was performed.

## Transaction and rollback safeguards

- Change Set journal lookup and writes reject duplicate Change_Set_ID rows and project/change-request ownership mismatches.
- The execution path verifies that an existing journal row is bound to the same Project_ID and Change_Request_ID before replay.
- Change Set target reads reject duplicate domain record IDs rather than silently selecting the first matching row.
- Before-image restoration validates that the snapshot's domain record ID and project owner match the requested rollback target. If a target row already exists, duplicate IDs are rejected and its current project owner must match before restoration can update it.
- The regression suite asserts these snapshot identity and ownership checks.
- Uncertain final commit-journal writes remain intentionally non-compensating: after business operations and audit have been written, the code does not guess whether the final journal write persisted. Such cases remain blocked for Administrator reconciliation.
- The read-only journal reconciliation procedure is documented in PHASE4_CHANGE_SET_JOURNAL_RECONCILIATION_RUNBOOK.md. No automated repair endpoint or live recovery rehearsal is claimed.

## Authorization and reporting consistency

- Project overview, Gantt, progress/weekly report, schedule-risk, cross-module, executive dashboard, financial fallback, and portfolio export checks use explicit Boolean permission/global-viewer flags where reviewed.
- Governance reads now require explicit Boolean module view permission; Administrator approval/delegation/skip exceptions require isAdmin === true.
- Financial/procurement permission fallback and portfolio CSV export now require an explicit Boolean global-viewer flag.
- Regression coverage was added for truthy non-Boolean global-viewer and Administrator flags in reporting and governance paths.
- The executive dashboard's latest-progress selection was previously corrected to use the newest dated progress log and the persisted Reported_Progress_Pct field, with legacy fallbacks.
- These checks are source-level contracts; actual Google account identity, permission propagation, and UI behavior remain unverified.

## Superseding hierarchy retirement checkpoint — 2026-12-09

The legacy Sub-WBS level has been fully removed from the active Phase 4 source contract:

- `DB_CONFIG.TABS` contains 44 canonical tabs; the `Sub_WBS` tab is not configured.
- The canonical JSON and Apps Script runtime schema manifests contain 47 required source-defined tables, 3 auxiliary tables, zero optional compatibility tabs, and no `Sub_WBS_ID` or `Related_Sub_WBS_ID` header fields.
- Activity parent resolution, progress roll-up, Gantt, project overview, workload, progress logs, archive/delete, Change Set, governance, EVM, diagnostics, risk/deadline monitoring, client presentations, and both HTML entry points use Main WBS directly.
- The retired `apiSaveSubWbs` endpoint and legacy compatibility aliases are removed. No fallback or data migration through a Sub-WBS parent remains.
- Added an exhaustive regression assertion scanning every active Apps Script and HTML runtime entry point for retired Sub-WBS identifiers.
- The canonical schema version is `2026-12-09-source-first-3`. The schema is approved only for guarded creation of a separate fresh database. `liveDatabaseMutationAuthorized=false`; no existing database has been modified or rebound.

This checkpoint supersedes earlier compatibility-only references in this audit log. It remains a source-level result; Google Apps Script TEST synchronization, execution identity, database binding, and deployed WebApp runtime behavior have not yet been validated.

**Latest aligned validation:** Project Controls 821/0 ([#48311713992](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48311713992)), PMO Snapshot Integrity 236/0 ([#48311713991](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48311713991)), Project Health 243/0 ([#48311713984](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48311713984)); handover package succeeded ([#48311714225](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48311714225)). **All 1,300 automated tests passed.** The exact tested source/test head is `19b57aa692e732d5f7ae55d9386b71de32ba4b38`. Project Controls includes the exhaustive runtime-source retirement regression, TEST execution-mode preflight, owner-bound WebApp session-token/audit attribution checks, and fail-closed database-binding resolver tests.


## Reference and archive consistency

- Main WBS archive/delete protections include Deliverables and Milestones; Activity parent validation requires a direct, project-owned `Main_WBS_ID`.
- Execution-node archive checks retain historical progress, quality, acceptance, EVM, Unified Action, and schedule-dependency references; restore paths validate project and parent ancestry.
- Generic Change Set deletion continues to block Main WBS and Activity deletion in favor of the dedicated workflow, preserving project progress recalculation and compensation.
- The audit is still open for additional cross-module reference families and all transaction side effects. No blanket claim of complete referential-integrity coverage is made.

## Legacy schema evidence

- The original repository import commit contains Database.gs.txt and InitialSetup.gs.txt. The former defines legacy tab names but does not provide complete ordered header inventories; the latter is an Administrator bootstrap only.
- The earlier fresh-phase1-3-database-initialization branch contains the same legacy Database.gs tab configuration and a fresh-install specification, but no authoritative full header manifest.
- The historical repository tree includes the previously removed PMS_Source Code.zip artifact, but it is not restored to the active branch. The current source-accessible evidence does not establish exact ordered headers for the 18 required tables.
- PHASE1_5_DATABASE_SCHEMA_MANIFEST.json therefore remains DRAFT_INCOMPLETE. Do not infer missing headers from current record properties or additive migration fields.

## Current CI evidence

At commit bdf92380fdc5e50f6031cb8e0f7052839536685f, the latest push and pull-request workflow jobs completed successfully:
- Project Controls: 634 passed, 0 failed.
- Project Health: 216 passed, 0 failed.
- PMO Snapshot Integrity: 190 passed, 0 failed.
- Total: 1,040 passed, 0 failed.

## Outstanding release limitations

1. Continue auditing all remaining cross-module references, side effects, and rollback compensation.
2. Design and test controlled Administrator reconciliation for uncertain Change Set journal states.
3. Recover authoritative ordered headers for the 18 required legacy tables or formally retain the schema evidence gap.
4. Real Apps Script runtime, real identity/role authorization, browser acceptance, and disposable Google Sheets migration/restore rehearsal remain unverified and are excluded from this source-only work.

## Rollback compare-before-restore guard

- Change Set rollback now carries the originating Change_Set_ID and operation type into the adapter restore path.
- An existing row is treated as already restored only when its complete stored record matches the before-image. A delete rollback will not overwrite a replacement row that appeared after deletion.
- An update rollback restores an existing row only when its Change_Set_ID still identifies the transaction being reversed and its Record_Revision is exactly the expected post-update revision. A changed or foreign replacement row is blocked for Administrator reconciliation instead of being overwritten.
- Missing rows are still restored from the validated before-image, preserving compensation for a partially persisted delete.
- Added regression coverage for the compare-before-restore contract. Exact-head CI is pending; no runtime or live-sheet recovery test is claimed.

## Exact-head validation after rollback guard

At code head `67757cb23b68c7bf164a200c4fd81e2712e1ee0a`, all three required source-level workflows passed:
- Project Controls: 635 passed, 0 failed.
- Project Health: 216 passed, 0 failed.
- PMO Snapshot Integrity: 190 passed, 0 failed.
- Total: 1,041 passed, 0 failed.

The first validation attempt exposed two stale source-test selectors after the adapter restore signature changed; those selectors were updated and the exact-head rerun passed. The final PR head may include a later documentation-only commit; code tested above is unchanged by that documentation update.

## Financial KPI field parity correction

- The Project Register portfolio API previously aggregated `Approved_Budget` and `Actual_Expenditure` from Financial_Monitoring, while the dedicated Financial Monitoring save API and UI persist `Budget_Amount` and `Actual_Spend`.
- Portfolio financial KPI aggregation now uses `Budget_Amount` and `Actual_Spend`, matching the actual record contract. Nullable aggregation remains in place so empty or incomplete financial coverage is not converted to zero.
- Regression coverage checks parity between the portfolio aggregation and Financial Monitoring write fields, and the related executive portfolio contract assertion was updated.
- Exact-head validation at `fa9e1cfbb307260b58a791828fb7d9302286e6e4`: Project Controls 636/636, Project Health 217/217, PMO Snapshot Integrity 190/190; total 1,043 passed, 0 failed.

## Portfolio currency comparability guard

- Executive dashboard, executive report text, PMO digest, and Project Register portfolio financial KPIs now require every visible project to declare the same non-empty currency before presenting a summed portfolio financial total.
- Mixed or missing project currencies cause portfolio-level budget, committed, actual, and variance totals to remain unavailable rather than summing unlike currencies without an exchange-rate policy. Per-project financial values remain visible in their own project context.
- The executive dashboard labels the portfolio currency; the PMO digest states when currency is mixed or missing.
- Added regression coverage for mixed-currency totals and updated source-level test harnesses to include the shared currency helper.
- Exact-head validation at `c5e20e7dd2d316a52038e5f0dcdad02061ecb6c0`: Project Controls 638/638, Project Health 219/219, PMO Snapshot Integrity 191/191; total 1,048 passed, 0 failed.


## 2026-12-06 continuation — WBS lifecycle and legacy-schema evidence disposition

### Cross-module reference audit slice

Reviewed the current branch implementations of `assertExecutionReparentSafe_`, `apiSaveSubActivity`, `apiSaveTask`, `assertWbsArchiveReferenceSafe_`, `apiSetWbsRecordArchived`, `apiDeleteWbsRecord`, and `changeSetValidateDeleteSafety_`, together with the current record writers for Quality Inspections/NCRs, Weekly Reports, Procurement, and Financial Monitoring.

- Re-parenting of Sub-Activities and Tasks re-resolves the proposed parent/ancestry under the mutation lock and blocks when child, progress, quality, EVM, or Unified Action references still depend on the old node.
- WBS restore validates active project state and re-resolves parent ancestry before restoring a descendant.
- Main WBS and Activity deletion use the dedicated WBS workflow and its progress recalculation/compensation boundary; generic Change Set deletion is blocked for those domains.
- Current Weekly Report and Procurement writers persist Main_WBS_ID (not Sub_WBS_ID). Current Quality Inspection and NCR writers persist WBS_ID and Activity_ID; the archive checks cover those fields and ownership. No new confirmed reference mismatch was found in this reviewed slice.
- Existing regression suites include WBS delete preflight, archive/restore ancestry, legacy Sub WBS references, quality/EVM/CPM references, and execution re-parent protection.

This closes only the reviewed slice. The broader audit remains open for the remaining registry, project/user lifecycle, import/reset, and cross-module restore/rollback paths. No live Sheets operation was performed.

### Historical schema search — disposition

The historical source search was extended to the original upload commit `80d887c56da5e2333b60d50bc61a4f0aa7095e0b` and branch `pms-modernization/fresh-phase1-3-database-initialization`.

- The original upload tree contains source files (`Database.gs.txt`, `Code.gs.txt`, `Security.gs.txt`, `InitialSetup.gs.txt`, and HTML files) plus the historical source ZIP, but no spreadsheet/database workbook.
- The historical `Database.gs.txt` defines tab names and record access helpers; it does not supply the 18 missing authoritative ordered header rows.
- The later fresh-initialization branch exposes 29 source-defined header arrays/record shapes, but still leaves the same 18 required legacy headers unresolved.
- The Library QA audit of the uploaded source package also records that no database file was included in the uploaded ZIP.

Accordingly, the 18-table header gap cannot be resolved from the currently available repository history or source-package evidence. Keep the manifest `DRAFT_INCOMPLETE`; do not infer headers. The fresh-database specification explicitly defers final schema inventory and initializer acceptance until Phase 5 schema work is complete and stable. This is therefore a Phase 5 fresh-database gate, not a reason to hold otherwise-complete Phase 4 source integration work open. If a verified historical database workbook or approved schema export becomes available, reconcile it then.

The 18 unresolved required tables remain enumerated in `PHASE1_5_DATABASE_SCHEMA_MANIFEST.json`; `SUB_WBS` remains retired/optional and is not a fresh-initialization blocker.

### Current exact-head validation reference

The code head `c5e20e7dd2d316a52038e5f0dcdad02061ecb6c0` remains the latest verified code state: Project Controls 638/638, Project Health 219/219, and PMO Snapshot Integrity 191/191 (1,048 passed / 0 failed). The PR head `84b4852c68b23350ff013de4ee2eb0dc191f0f68` is two documentation-only commits ahead of that code head; no source code changed in those commits. The PR remains open, draft, and unmerged.


## 2026-12-06 continuation — authorization and EVM transaction boundary

### Shared authorization boundary

Reviewed `buildAuthenticatedUserContext_`, `assertPermission_`, and `installApiAuthenticationGuards_` with the API authentication and V2 dispatch regression suites.

- Authenticated context derives the role from the normalized user role, computes `isAdmin` as a Boolean, and derives project assignments from active assignment records.
- `assertPermission_` validates authentication and action names, rejects writes to archived projects before the Administrator shortcut, requires explicit module permission for non-Administrators, and enforces project assignment when a project scope is supplied.
- The legacy API authentication wrapper is installed for the declared allowlist, with the documented login exception; the V2 gateway has its own dispatch validation and envelope checks. The public client-deck reader remains a separate token/published-state boundary.
- Existing auth coverage tests assert allowlist synchronization, privileged Administrator checks, lock-held authorization refresh for high-impact mutations, public deck token validation, and database-transfer authorization.

No new source-level authorization bypass was confirmed in this slice. Actual identity provider claims, Google account behavior, and deployed role propagation remain unverified.

### EVM Actual Cost transaction boundary

Reviewed `apiCreateEvmActualCost` and `apiReviewEvmActualCost`:

- Both execute under ScriptLock and revalidate project permission/assignment through the shared EVM project guard.
- Submission requires the current approved baseline, an in-period cost date, matching currency, approved evidence documents, and an owned Financial Monitoring source with matching cost category; duplicate source links for the same baseline revision are rejected.
- Review revalidates current baseline revision, submitter/approver separation, source Financial Monitoring ownership/category, and approved evidence before applying the decision.
- Create/review persistence uses the shared compensating write-and-audit helpers. The EVM regression suite includes partial-row, partial-audit, before-image, rollback-failure, and helper-wiring cases.

This remains Node/VM/mock source-level evidence. No live Apps Script or Sheets failure injection was performed.


## 2026-12-06 — Administrator Change Set reconciliation implementation

The source now includes `apiReconcileChangeSetJournal(projectId, changeSetId, expectedStatus, expectedFingerprint, disposition, evidence)`.

- API inventory, authentication allowlist, and V2 request schema include the new endpoint.
- It acquires ScriptLock, refreshes authenticated context, requires `ctx.isAdmin === true`, verifies active project, unique journal identity, unique Change Request transaction binding, approved request/baseline provenance, expected prior status, and request fingerprint.
- The endpoint independently verifies the full operation list and current post-state or before-image state. It never creates, updates, deletes, or restores business records; it changes only journal disposition and reconciliation metadata after verification.
- The journal now records `Before_Images_Hash`; execution writes a matching `CHANGE_SET_PREPARED` audit attestation before the first business write. Reconciliation requires both and recomputes the original Change Set request fingerprint from the journal operations and approved request provenance.
- The initial Prepared journal write and prepared-audit write are inside the compensation boundary. An uncertain final commit journal write continues to avoid automatic rollback.
- Regression coverage now includes trusted-admin/API registration, snapshot comparison, committed update verification, restored before-image verification, mismatched-field refusal, before-image audit attestation, duplicate operation refusal, and initial journal-write ordering.

**Important compatibility limitation:** Prepared/Rollback_Failed journal rows created before `Before_Images_Hash` and the `CHANGE_SET_PREPARED` audit attestation existed cannot pass automated reconciliation. They remain blocked for separate evidence-based repair; the endpoint does not manufacture missing historical proof. The new endpoint is source-level only until exact-head CI completes and remains unverified in deployed Apps Script/Sheets.


## 2026-12-06 — Reconciliation endpoint CI verification

The controlled Administrator reconciliation endpoint and its journal before-image attestation are now implemented at source level. The first CI run exposed five test/manifest issues (API count, isolated VM helper fixtures, prepared-audit fixture, and journal manifest metadata); those were corrected. The exact current PR head has all three required workflows passing: Project Controls 648/648, Project Health 219/219, and PMO Snapshot Integrity 192/192, for **1,059 passed / 0 failed**. The application-code head tested is `c4fbd4c6adddf10211f8d8c595e01fa1d81e79e7`; later PR commits are tests/documentation/manifest updates only.

The source-level implementation does not automatically reconcile historical Prepared/Rollback_Failed rows lacking the new before-image hash and preparation audit attestation. Those remain blocked for separate evidence-based repair. Live Apps Script and Google Sheets behavior remain unverified.


## 2026-12-06 — Journal schema preflight and final reconciliation test pass

A source review found that `updateRecordById_` intentionally writes only columns already present in the sheet header. The Change Set adapter now calls `changeSetAssertJournalSchema_` while holding the transaction lock before applying a Change Set, and the Administrator reconciliation endpoint calls the same preflight before reading/updating its journal. It requires all base journal columns plus `Before_Images_Hash` and the reconciliation metadata columns. Missing columns produce an explicit error; no schema is created or modified by these API paths. The approved schema migration remains a separate precondition.

Dedicated regression coverage now exercises the schema helper with complete and incomplete header sets, verifies the adapter invokes the preflight under lock, and runs the Administrator reconciliation endpoint in a VM harness for committed disposition, idempotent repeat, rolled-back disposition, non-Administrator refusal, and missing-attestation refusal.

Latest source-level CI at code commit `0eed4eaa85b8046a2af6ea5073f8068f69b3e91d` and test head `d0754f1f2df17bd9563af65876cf0662bd28952f`: Project Controls **651/651**, Project Health **219/219**, PMO Snapshot Integrity **192/192** — **1,062 passed / 0 failed**. Deployed Apps Script, live identity, browser, and disposable spreadsheet behavior remain unverified.


## 2026-12-06 — Cross-module deletion, restoration and re-parenting audit disposition

The remaining source-level lifecycle sweep reviewed every top-level delete API declared in `Code.gs` (`apiAdminDeleteUser`, `apiDeleteWbsRecord`, `apiDeleteProjectControlRecord`, `apiDeleteWeeklyReport`, `apiDeleteTeamWorkloadAssignment`, `apiDeleteProcurementItem`, and `apiDeleteFinancialItem`); no top-level delete API is declared in `Governance.gs` or `EVM.gs`. The sweep also rechecked project archive/restore and execution-node archive/restore/re-parenting.

- **Users:** permanent deletion is lock-held and requires no remaining Task, Unified Action, or Quality Action owner references and no pending assigned Change Approval. Credentials, sessions, project assignments, trusted-admin allowlist state, and audit IDs are captured before destructive writes; compensation attempts restore all affected state.
- **WBS and execution hierarchy:** Main WBS, legacy Sub WBS, Activity, Sub-Activity, and Task archive/delete paths check child ancestry, progress, weekly reporting, deliverables, milestones, financial/procurement/workload, risk, quality, EVM, CPM dependencies, and Unified Action references as applicable. Restore re-resolves active parent ancestry and rejects stale stored ancestry. Progress recalculation failure triggers record/audit compensation.
- **Governed registries and documents:** registry deletion preflights Change Approval, EVM baseline, Quality dependencies, document evidence/revisions, and Unified Action source links. Weekly Report deletion preserves Unified Action links. Financial Monitoring deletion preserves non-rejected EVM Actual Cost source links. Procurement and Team Workload records have no additional persistent cross-module foreign-key consumers in the current source; their dedicated deletes remain project-scoped and audited.
- **Project lifecycle:** archive/restore is a single project-row status mutation with audit, not a cascade delete. Archived-project guards make project records read-only; restore reactivates the project without rewriting child records or foreign keys.
- **Import/reset:** source review confirms backup-before-write and compensation across the planned tables; actual Google Sheets partial-write behavior remains unverified.

No new confirmed cross-module deletion, restoration, or re-parenting defect was found in this source-level sweep. Existing regression suites cover the critical WBS, execution, user-deletion, document, registry, and transaction rollback guards. **Source-level lifecycle audit item is closed for the reviewed API inventory.** Live Apps Script/Sheets behavior remains outside the verification boundary.


## 2026-12-06 — Archived-project write-boundary follow-up

A follow-up cross-module check compared the documented archived-project read-only invariant against the dedicated Team Workload, Procurement, and Financial Monitoring mutation endpoints. It found that the three save APIs and three delete APIs performed permission and record-ownership checks but did not consistently reject an archived project. This allowed authorized users to continue creating, updating, or deleting those records after project archival, despite the Phase 4 lifecycle contract.

**Correction:** all six endpoints now call the shared `assertExecutionProjectActive_(pid)` guard after project-scoped permission authorization and before reading the supplied target record or performing a mutation. The guard rejects both `Is_Archived` and `Project_Status = Archived`, and fails closed when the project is missing. The lock remains held across the guard, target read, mutation, and audit path.

A regression test now verifies the ordering for all six APIs: authorization → active-project check → target-record read. This is a source-boundary test; the helper's missing/archived-state behavior is covered by the existing VM test.

**Commits:** application changes `18503464068fcb4ee9b151e0e1f2542816e92e17` and `b84aa3159978399fe7d10bb9c122cc7409ea4fec`; regression test `2bc3689908545eb267b28b8127adc7e228b1bfd6`.

**Exact test-head CI (`2bc3689908545eb267b28b8127adc7e228b1bfd6`):**
- Project Controls: **654 passed / 0 failed** — [run #3445](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658067975)
- Project Health: **221 passed / 0 failed** — [run #2487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658068000)
- PMO Snapshot Insert Integrity: **192 passed / 0 failed** — [run #4123](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658068014)
- Total: **1,067 passed / 0 failed**.

This closes the identified archived-project mutation gap for these six endpoints only. It does not establish that every project-scoped Governance/EVM/registry mutation is covered; those families remain part of the wider source audit. No live Sheets data was modified, no Apps Script deployment was performed, and no paid service was used.


## 2026-12-06 — Registry and WBS delete archived-project guard follow-up

A further comparison against the archived-project read-only lifecycle contract found three additional uncovered mutation boundaries: generic Project Control Registry create/update, generic Project Control Registry delete, and dedicated WBS deletion. These endpoints authorized the project operation and checked record ownership/references, but could still proceed when the owning project itself was archived.

**Correction:** `apiSaveProjectControlRecord`, `apiDeleteProjectControlRecord`, and `apiDeleteWbsRecord` now invoke `assertExecutionProjectActive_` after authorization and before reading the target record. This protects the registry families routed through the generic endpoints (including Risks, Issues, Milestones, Deliverables, Permits, and Repository records) and prevents WBS deletion from bypassing project archival. Dedicated WBS Main-record save already rejects archived projects; the retired Sub WBS save endpoint remains blocked by design.

A regression test verifies authorization → active-project guard → target-record read for all three endpoints.

**Application commit:** `85cd070626cbf8709461e153ea60ae9b0ccec0a3`; **test head:** `512918a00d585d057ab2eb8fa99daa1648339368`.

**Exact test-head CI:**
- Project Controls: **655 passed / 0 failed** — [run #3450](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466395)
- Project Health: **221 passed / 0 failed** — [run #2488](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466437)
- PMO Snapshot Insert Integrity: **192 passed / 0 failed** — [run #4128](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47658466396)
- Total: **1,068 passed / 0 failed**.

This closes the identified gaps at these three generic/dedicated API boundaries. Governance workflow transitions and other specialized endpoints still require an explicit lifecycle-policy review; no blanket guard was added where closing or resolving an existing governance item may be a legitimate post-archive action. No live spreadsheet data, production deployment, or paid service was used.


## 2026-12-06 — User-create partial-write recovery and bulk-update cache integrity

Two additional transaction-side-effect defects were confirmed and corrected.

### User creation: recover generated identity before compensation
`insertRecordWithGeneratedId_` assigns the generated ID onto the mutable record object before calling `setValues`. `apiCreateUser` previously copied that ID into `createdUserId` only after the helper returned. If the sheet append threw after partially persisting the row, the catch block could therefore skip all compensating cleanup because `createdUserId` remained empty.

The user record is now kept in outer function scope, and the catch block recovers its already-assigned `User_ID` before entering the rollback path. Existing compensation then attempts to remove any partial project assignments, credentials, user profile, and newly added trusted-Administrator allowlist entry. A VM regression simulates a Users append that persists the row and then throws; it verifies the user row is removed and ScriptLock is released.

### Bulk update: invalidate stale table cache
`batchUpdateRecordsById_` wrote one or more changed-column ranges but did not invalidate the table cache. Its callers include project-assignment synchronization and hierarchy lifecycle updates, so subsequent cached reads could observe stale data after a successful bulk update.

The helper now invalidates the table cache after at least one successful row update and before returning. A regression assertion verifies that invalidation follows the write and precedes the return.

**Application commits:** user partial-write recovery `121ee0fb496a9c6cec057aec74937db2213037f5`; bulk cache invalidation `b0e413bb55905b16f22e17253a5b60d13b77fb29`. **Latest test head:** `6fad8aa19497c0c732cd865dca193501b78f7bbf`.

**Exact test-head CI:**
- Project Controls: **656 passed / 0 failed** — [run #3461](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114995)
- Project Health: **221 passed / 0 failed** — [run #2499](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114972)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4139](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659114999)
- Total: **1,070 passed / 0 failed**.

These remain Node/VM/source-level tests. They do not simulate actual Google Sheets partial-write semantics or deployed Apps Script cache behavior. No live data or production deployment was used.


## 2026-12-06 — Project Controls registry WBS foreign-key validation

A form-to-API comparison found that the shared Project Controls Registry exposes Main/Sub WBS references for Milestones and Deliverables, Related Main/Sub WBS references for Permits, Risks, Issues, and Approvals, and a Related Main WBS reference for Repository Links. The generic save API previously validated WBS ownership/active state only for Risks, allowing the other registry forms to submit dangling, cross-project, archived, or parent-mismatched WBS references despite the server returning project WBS options.

**Correction:** `apiSaveProjectControlRecord` now detects any supplied `Main_WBS_ID`, `Sub_WBS_ID`, `Related_Main_WBS_ID`, or `Related_Sub_WBS_ID` field and runs the shared project-reference validator before persistence. Risk rating calculation remains Risk-specific. The shared validator enforces existence, same-project ownership, active WBS state, and Sub-to-Main parent consistency for both WBS field pairs.

A VM regression exercises all seven registry families (Milestones, Deliverables, Permits, Risks, Issues, Repository, and Approvals) and verifies that each WBS-bearing payload passes through the server-side validator before the save.

**Application commit:** `a2ba905e1c45e397a1accdbc34f0945890df6df4`; **test head:** `9bb6503407ba3c195c0a9e970f37c7a99b0da87a`.

**Exact test-head CI:**
- Project Controls: **657 passed / 0 failed** — [run #3467](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521814)
- Project Health: **222 passed / 0 failed** — [run #2505](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521706)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4145](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659521791)
- Total: **1,072 passed / 0 failed**.

This closes the identified WBS reference-validation gap in the seven generic registry families. Validation is still source/VM-level; deployed Apps Script and live Sheets behavior remain unverified. No live data or production deployment was used.


## 2026-12-06 — WBS archive/delete coverage aligned with registry foreign keys

After the generic registry save fix, the WBS lifecycle preflights were compared against the same registry field inventory. A second gap was confirmed: Main WBS archive/delete and Sub WBS archive/delete checks did not include all of the registry WBS foreign keys. Permits, Issues, Repository Links, and Approvals could therefore retain references while a WBS node was archived or deleted.

**Correction:**
- Main WBS archive reference checks now include `Permits.Related_Main_WBS_ID`, `Issues.Related_Main_WBS_ID`, `Repository_Links.Related_Main_WBS_ID`, and `Approvals.Related_Main_WBS_ID`.
- Sub WBS archive checks now include `Permits.Related_Sub_WBS_ID`, `Issues.Related_Sub_WBS_ID`, and `Approvals.Related_Sub_WBS_ID`.
- Dedicated Sub WBS deletion checks now include those same three Sub WBS references.
- Change Set Main WBS delete preflight now includes the four Main WBS registry reference families.

The existing preflight behavior is preserved: matching records with missing or inconsistent project ownership fail closed, and any valid dependent reference blocks archive/delete until it is removed or reassigned through the relevant workflow.

A source regression test checks the archive helper, dedicated Sub WBS delete endpoint, and Change Set Main WBS delete preflight against the complete registry reference list.

**Application commits:** `1952e10375d1902aa96949418325ffb146e68cd5` (Code.gs) and `34227765e0f60dfd9fe09c164ae11c06d2a1627c` (ChangeSet.gs). **Test head:** `460f9fc7f2ac46943f51abfff9b6a2c0c08dc2ed`.

**Exact test-head CI:**
- Project Controls: **658 passed / 0 failed** — [run #3475](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923715)
- Project Health: **222 passed / 0 failed** — [run #2511](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923724)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4152](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47659923680)
- Total: **1,073 passed / 0 failed**.

These are source/Node test results only. No live spreadsheet data or production deployment was changed.


## 2026-12-06 — Change Set reconciliation retry and journal-write verification hardening

A focused failure-path review of `apiReconcileChangeSetJournal` found two remaining journal-integrity risks:

1. The endpoint wrote the `CHANGE_SET_RECONCILIATION` audit event before updating the journal. If the audit append persisted but the journal write then failed, a retry could append a duplicate decision audit.
2. The uncertain-write and post-write rereads verified only `Status`, `Reconciliation_Evidence_Hash`, and `Reconciled_By`. A partial Sheets write could leave other reconciliation metadata incomplete while still satisfying those three checks.

**Correction:** a new decision-audit lookup invalidates the Audit_Logs cache, searches for an existing event for the same Change Set transaction, and reuses an exact match on actor, prior status, disposition, and evidence hash. A conflicting prior decision blocks reconciliation. Journal rereads now explicitly invalidate the journal cache and compare every field in the intended reconciliation update, not only the three headline fields.

Regression coverage now simulates (a) an audit row persisting before a journal write throws, then confirms the retry reuses the same audit; and (b) a partially written journal update, confirming the endpoint refuses to report success and blocks a subsequent ordinary retry for controlled Administrator review.

**Application commit:** `13b90d3bbeb6129ed049f6d1f04cf47a5b0356d4`; **test head:** `d9f9bbc144b2412ef69569feddd5ee0813ff9cf7`.

**Exact test-head CI:**
- Project Controls: **658 passed / 0 failed** — [run #3487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839288)
- Project Health: **222 passed / 0 failed** — [run #2518](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839256)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47660839233)
- Total: **1,073 passed / 0 failed**.

This improves source-level retry and journal integrity. It does not simulate deployed Sheets partial-write semantics, lock contention, or real Administrator identity. No live database or production deployment was changed.


### Reconciliation audit evidence required on idempotent retry — 2026-12-06

A final consistency pass added one more requirement: a journal that already shows a final reconciled state must also have the matching `CHANGE_SET_RECONCILIATION` audit event. The idempotent path now rechecks that audit using the recorded prior journal status, trusted Administrator identity, disposition, evidence hash, and affected-operation count. A final-looking journal with no matching audit is blocked for controlled review instead of being accepted as complete.

The failure-injection suite now also covers the missing-decision-audit case. The first attempt/retry and partial-journal-write scenarios remain covered.

**Application commit:** `61ca93a948c166f6c410447bd867e5fc0251b375`; **regression test commit:** `fda38bfef0403ce8ef5f7acaf218c97766a2320b`; **exact CI head:** `61ca93a948c166f6c410447bd867e5fc0251b375`.

**Exact test-head CI:** Project Controls **658/658** ([run #3495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192325)), Project Health **222/222** ([run #2523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192313)), and PMO Snapshot Integrity **193/193** ([run #4169](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47661192322)); **1,073 passed / 0 failed**.


## 2026-12-06 — Database reset/import invalidates stale idempotency replay responses

The destructive transfer audit found that Start Fresh and database import preserved `API_Request_Ledger` rows with `COMPLETED` responses. Since the V2 gateway replays a matching completed response without re-reading the affected business record, a pre-reset/pre-import success could be returned after the underlying project dataset had been cleared or replaced.

**Correction:**
- Added `RESET_INVALIDATED` as a fail-closed ledger state. It clears `Response_JSON`, records why the previous success response is no longer replayable, and returns `IDEMPOTENCY_RESET_INVALIDATED` for the same key until its original 90-day expiry.
- Expired `RESET_INVALIDATED` rows may be reused under the existing bounded-retention policy; unresolved `IN_PROGRESS` and `INDETERMINATE` rows are deliberately preserved and are never converted into replayable outcomes.
- Start Fresh now validates and snapshots the ledger before creating the backup/clearing operational tabs, invalidates completed replay responses after the reset, reports the number invalidated, and restores the ledger snapshot if reset rollback is required.
- Database import deliberately excludes the source spreadsheet's API_Request_Ledger from the import plan. It snapshots and preserves the target instance's ledger, invalidates only its completed replay responses, and restores that target snapshot if import rollback is required.
- The invalidation helper preflights all Request_ID values for missing/duplicate identities before making the first ledger update.

Regression tests cover completed-only invalidation, preservation of unresolved states, duplicate Request_ID refusal, stale replay blocking, expiry reuse, and reset/import rollback boundaries. The runbook documents the new state.

**Application commits:** `81ba041432212b6c773d86bbeed5bcf32056a777` (ledger state/invalidation), `cffbed6f95e6645dd420773bdcdc9db217ff2102` (Start Fresh snapshot/rollback), `6523d5a98347343501f88b115e902be7706c22f1` (initial import invalidation), `bfd4ad1967d62601d9e479c0f276ea26d605cfca` (ledger identity preflight), and `98bfc802420bf31d1564ac4849939befc5ca1501` (preserve target ledger; exclude source ledger). **Latest test head:** `d28b9461ecbc245e9decc9fa08db46a459e86fcb`.

**Exact test-head CI:**
- Project Controls: **662 passed / 0 failed** — [run #3523](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795590)
- Project Health: **224 passed / 0 failed** — [run #2548](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795561)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4197](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47662795559)
- Total: **1,079 passed / 0 failed**.

This is source-level/VM validation only. No reset or import was executed against a live or disposable spreadsheet, and no production data was changed.


## 2026-12-06 — WBS lifecycle and governance close-out policy reconciliation

A deeper WBS lifecycle review found two additional integrity gaps and one important policy boundary.

### WBS archive must be blocked for an archived parent project
`apiSetWbsRecordArchived` previously checked project state only when restoring a WBS node. It could still archive a Main WBS, legacy Sub WBS, or Activity after the owning project had been archived. The endpoint now applies `assertExecutionProjectActive_` immediately after project-scoped authorization for both archive and restore, before target-record reads. This keeps the archived-project read-only invariant consistent across the entire WBS lifecycle API.

### Repository Link foreign keys must block Sub WBS archive and deletion
The Sub WBS archive-reference preflight and dedicated Sub WBS delete preflight omitted `Repository_Links.Related_Sub_WBS_ID`. A Repository Link could therefore retain a dangling reference after its Sub WBS was archived or deleted. Both preflights now include the Repository table and `Related_Sub_WBS_ID`, matching the already-protected Main WBS reference. Regression coverage asserts both archive and delete reference lists contain this foreign-key family.

### Governance close-out is an explicit exception, not a blanket write ban
The first guard pass briefly added active-project checks to meeting transition, transmittal acknowledgement, document rejection, and document approval. The existing `governance-project-state.test.js` policy explicitly preserves controlled close-out of existing governance records after archival, just as final Change Request decisions, final approval stages, and Unified Action completion/cancellation remain allowed. Those four new guards were removed. New governance work remains blocked by the existing create/save guards; the intentional close-out operations remain available. This preserves the established lifecycle contract rather than applying a blanket rule.

**Relevant commits:** governance policy reconciliation `0e51794e1d0dd2aeebc0f2043878db72b3a95df1`; WBS archive guard `73080a1c85a74b1b31f7703a961733bb87309fd5`; Repository Link Sub WBS reference protection `417e59b12541704fb10c2223f61496c8edcb3adf`; test-policy reconciliation `e31c8c245bbd8c9681c092656ac97d64430d05e9`.

**Exact test-head CI (`e31c8c245bbd8c9681c092656ac97d64430d05e9`):**
- Project Controls: **664 passed / 0 failed** — [run #3556](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582670)
- Project Health: **224 passed / 0 failed** — [run #2569](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582699)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4224](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47663582689)
- Total: **1,081 passed / 0 failed**.

The test head includes the application changes above and the corrected regression tests. These remain Node/VM/mock/source-level checks, not deployed Apps Script or live Sheets acceptance. No live data or production deployment was used.


## 2026-12-06 — Portfolio and PMO workload/financial coverage consistency

A final reporting cross-check found three related cases where aggregate displays could imply more complete data than the source supported.

### Portfolio financial totals now require every visible project's coverage
`apiGetPortfolioData` previously summed all visible Financial Monitoring rows once the project currencies matched. If one visible project had no financial rows while another did, the portfolio total could present a partial sum as a complete portfolio total. It now groups financial rows by project and requires every visible project to have complete, valid `Budget_Amount` and `Actual_Spend` coverage before exposing either total. Missing project rows or invalid/missing amounts yield `null`, matching the Executive Dashboard's fail-closed per-project roll-up behavior.

### Workload status is consistent across portfolio, executive, and threshold reporting
Portfolio utilization previously excluded only `Completed` assignments, while the Executive Dashboard and threshold digest also excluded `Cancelled`, `Released`, and `Inactive` assignments. A shared `isActiveTeamWorkloadAssignment_` helper now applies the same case-insensitive status rule across all three APIs.

### No workload records are not reported as zero overload
The Executive Dashboard and threshold digest previously treated an empty Team_Workload table as complete coverage and could report zero overallocated people. Both now report workload coverage as `no_records`, return unavailable (`null`) over-allocation totals/lists, and explicitly disclose the absence of workload records. When historical records exist but all assignments are completed/cancelled/released/inactive, a zero active over-allocation result remains valid.

**Application commits:** portfolio/executive active workload alignment `7dc5a7fadc0fc18e4bfe7cca73fa439826e088b0`; complete portfolio financial coverage `57a7902449a9bd42e3daf10a4335c59776681cc2`; executive no-record workload state `3eca5c16bcc48aca5ea1956219d09e65bfe9bb5c`; threshold digest alignment `1d453fd0145425e2b258f2228a0ff4dd5d825a94`. **Latest tested source head:** `6da1f431f0da17267bd19124878fe74d51541c33`.

**Exact test-head CI:**
- Project Controls: **669 passed / 0 failed** — [run #3579](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193237)
- Project Health: **228 passed / 0 failed** — [run #2591](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193201)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4247](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664193135)
- Total: **1,090 passed / 0 failed**.

These remain Node/VM/mock/source-level checks. No live Sheets data or deployed Apps Script was changed or tested.


## 2026-12-06 — EVM archived execution-node flag normalization

The EVM evidence-reference validator already rejected archived Activities, Sub-Activities, Tasks, and Main/legacy Sub WBS records, but its Activity/Sub-Activity/Task checks recognized only the literal `TRUE` flag. The shared project/WBS helpers accept the spreadsheet's supported truthy representations (`TRUE`, `YES`, and `1`), so an archived execution node represented as `YES` or `1` could otherwise pass the EVM reference preflight.

**Correction:** `evmValidateEvidenceReferences_` now uses `isTruthySheetFlag_` consistently for Activity, Sub-Activity, Task, and parent Activity archive flags. Existing Main WBS and explicit WBS reference checks remain unchanged. Regression coverage now exercises `YES` and `1` values for Activity, Sub-Activity, and Task references, in addition to the existing boolean/TRUE cases.

**Application commit:** `0b05b0e8b342b0fbd5d753e44f828316802f165d`; **test head:** `33c45cb46626ff3ea29446b7c357d50f489406b3`.

**Exact test-head CI:**
- Project Controls: **669 passed / 0 failed** — [run #3587](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512868)
- Project Health: **228 passed / 0 failed** — [run #2597](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512874)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4254](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47664512880)
- Total: **1,090 passed / 0 failed**.

These are Node/VM/source-level checks only. They do not substitute for deployed Apps Script or live Sheets validation.


## Governance and EVM transaction-path review — 2026-12-06

A source-level pass reviewed the specialized Governance transitions and EVM lifecycle endpoints against their lock, persistence, audit, and compensation helpers.

- Governance create/update/transition paths reviewed in this pass use the shared saveRecordAndAuditUnderLock_ transaction helper for the individual governed record and its audit event.
- Quality acceptance is the notable multi-step Governance path: it persists the acceptance record and audit, recalculates the project progress hierarchy, and invokes rollbackExecutionMutationAndRecalculate_ if recalculation fails.
- EVM baseline, earned-value evidence, actual-cost, period-control, and snapshot persistence paths use evmPersistNewRecordAndAuditUnderLock_ / evmPersistUpdateAndAuditUnderLock_. The helpers compensate the record and remove only audit rows created by the failed attempt. Existing EVM tests inject partial record writes, partial audit writes, and update failures.
- The quality-acceptance compensation helper previously had source-contract coverage but lacked direct behavioral failure-injection coverage. Two tests were added: one verifies deletion of only the new acceptance row/audit while preserving pre-existing audit history and recalculating progress; the other verifies audit cleanup and progress recalculation are still attempted when record deletion itself fails, with the incomplete rollback surfaced as an error.
- Reporting review cross-checked portfolio financial completeness/currency, workload active-status and empty-source handling, executive latest-progress selection, alert-threshold coverage states, and unified PMO digest propagation. No additional inconsistency was identified in this reviewed slice.

Exact test head: 402a7e4e4de6afba8fac23c062a39ed375a4f8d5.
- Project Controls: **671 passed / 0 failed** — [PR run #3596](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977451)
- Project Health: **228 passed / 0 failed** — [PR run #2603](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977368)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [PR run #4263](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47665977445)
- Total: **1,092 passed / 0 failed**.

These remain Node/VM/mock/static tests. No deployed Apps Script, real Google Sheets, browser, or disposable-spreadsheet test is claimed. The wider Phase 4 audit and final release-gate reconciliation remain open.


## Database transfer, reset, and execution hierarchy follow-up — 2026-12-06

Reviewed the database import coverage gate, per-tab import plan, pre-import backup boundary, target API-request-ledger snapshot, completed-idempotency replay invalidation, failed-import compensation, and snapshot restore helper. The existing implementation checks populated source/target tab coverage and exact header order before backup or mutation; snapshots target values and formulas; restores every planned tab and the target ledger on failure; removes only newly created import audit rows; and reports incomplete compensation distinctly. Start Fresh coverage was also cross-checked against its existing snapshot/backup/ledger regression suite.

Reviewed Change Set adapter create/update/delete compensation, revision and project ownership checks, reverse-order rollback, Prepared/Committed/Rolled_Back/Rollback_Failed journal transitions, and Administrator reconciliation verification. Reviewed execution parent resolution and re-parent guards across Progress, Quality, EVM, and Unified Action references, plus archive/restore ancestry and active dependency preflights. No additional defect was identified in this reviewed slice.

Added two behavioral tests for restoreDatabaseSheetSnapshot_: restoring a prior value/formula snapshot while invalidating the table cache, and expanding a shortened sheet before restoring the prior row count. These complement existing static import/reset ordering and rollback-contract tests.

Latest exact test head: f7081db1657fa2140e8220af559c43b516c3c169.
- Project Controls: **673 passed / 0 failed** — [PR run #3599](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723163)
- Project Health: **228 passed / 0 failed** — [PR run #2605](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723154)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [PR run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47666723151)
- Total: **1,094 passed / 0 failed**.

All three PR workflows and both push workflows completed successfully. Evidence remains Node/VM/mock/static only; no live Apps Script, Sheets, identity, browser, or migration/restore acceptance is claimed. Phase 4 remains open pending the remaining source audit and final release-gate reconciliation.



## 2026-12-06 continuation — Project baseline lifecycle guard

A lifecycle cross-check found that `apiCreateProjectBaseline` checked project-scoped approval permission and unapplied approved change requests but did not explicitly verify that the target project existed and was not archived. Unlike other project-scoped mutation endpoints, it could therefore proceed toward baseline snapshot capture for a missing or archived project, subject only to the caller's permission implementation.

**Correction:** the endpoint now calls `assertExecutionProjectActive_(pid)` under the existing ScriptLock before calculating a revision, capturing a snapshot, or inserting a baseline. This rejects missing and archived projects while preserving baseline creation for active projects.

Added a VM behavioral regression test that injects both missing-project and archived-project failures and verifies that neither snapshot capture nor baseline insertion is attempted.

Exact test head: `8c532f1b4c1f998e49658d07e5f91fe8d93e908e`.
- Project Controls: **674 passed / 0 failed** — [PR run #3606](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940386)
- Project Health: **228 passed / 0 failed** — [PR run #2610](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940270)
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [PR run #4273](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47667940334)
- Total: **1,095 passed / 0 failed**.

All three PR workflows passed; the Project Controls push workflow also passed. The PMO Snapshot push workflow passed. These are Node/VM/mock/static tests only, not deployed Apps Script or live Sheets acceptance. The broader Phase 4 endpoint/reference audit and final release-gate reconciliation remain open.



## 2026-12-06 continuation — Project calendar assignment lifecycle guard

The project-calendar assignment adapter already refreshed permission and assignment scope under ScriptLock and validated the immutable calendar catalog and compare-and-set assignment revision. It checked only that the project record existed, however, and did not reject an archived project.

**Correction:** `assignProjectCalendarToProject_` now invokes `assertExecutionProjectActive_(projectId)` under the lock before validating or writing a calendar assignment. The existing compare-and-set behavior and assignment history are unchanged. Added a regression case for archived-project rejection; the existing active-project compare-and-set fixture was updated to provide the active-project guard.

Application-code head: `30eeed60ad92f0d4edb043ea9ce107154532c689`. Latest test head: `ca6782a0f1de1f199badc8cb1317605b0bdb7b53`.
- Project Controls: **675 passed / 0 failed** — [run #3614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258040).
- Project Health: **228 passed / 0 failed** — [run #2614](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668204105); this run includes the same application-code head, with only a subsequent test-fixture correction after it.
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4281](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47668258055).
- Total across the three suites: **1,096 passed / 0 failed**.

These are Node/VM/mock/static checks. No deployed Apps Script, real Google Sheets, or live identity/authorization test is claimed. Phase 4 remains open for further endpoint/reference review and final release-gate reconciliation.



## 2026-12-07 continuation — Execution-record archive lifecycle guard

The cross-module lifecycle audit found that `apiArchiveExecutionRecord` enforced the active-project guard only in its restore branch. Its archive branch could therefore proceed to reference preflights and archive writes while the owning project was already archived, contrary to the project-wide read-only lifecycle rule.

**Correction:** the endpoint now calls `assertExecutionProjectActive_(projectIdValue)` immediately after project-scoped authorization and before target lookup. Both archive and restore operations now reject missing or archived projects consistently. The existing restore-branch check remains as a defensive revalidation before ancestry resolution.

Added a behavioral VM test that injects an archived-project rejection and verifies no execution-record lookup or write occurs. The existing reference-ownership failure-injection harness now supplies the active-project guard.

Application-code head: `629a353f62817ad9a556ccee353fa882db286c0a`. Latest test head: `d6656a28cc675caf7490dc9de8e5ed2cf69e1548`.
- Project Controls: **676 passed / 0 failed** — [run #3625](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469136).
- Project Health: **228 passed / 0 failed** — [run #2622](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469182).
- PMO Snapshot Insert Integrity: **193 passed / 0 failed** — [run #4292](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715469125).
- Total: **1,097 passed / 0 failed**.

These are Node/VM/mock/static checks, not deployed Apps Script or live Sheets acceptance. Broader Phase 4 audit and final release-gate reconciliation remain open.



## 2026-12-07 continuation — Permanent user deletion reference coverage

The account-deletion source review confirmed that permanent deletion is blocked while the target user remains referenced as a Task assignee, Unified Action owner, Quality Action owner, or assignee of a pending Change Approval. Reference matching supports both stable User_ID and normalized email where the schema permits. Project assignments, credentials, and sessions are separately snapshotted and compensated on failure; audit history is retained.

Added behavioral VM tests for User_ID and email reference matches, pending approval rejection, completed approval non-blocking behavior, and the no-reference success path.

Latest test head: `6ae2a243e269cd4c664ad231cfe362bea2df34fb` (application source unchanged from `629a353f62817ad9a556ccee353fa882db286c0a`).
- Project Controls: **677 passed / 0 failed** — [run #3629](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673376).
- Project Health: **228 passed / 0 failed** — [run #2626](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673357).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #4296](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47715673333).
- Total: **1,099 passed / 0 failed**.

Source-level evidence only. No live identity provider, Apps Script, or Google Sheets account deletion was exercised.


## 2026-12-07 continuation — Durable idempotency project-scope correction

The API V2 idempotency audit compared every endpoint in the explicit mutation allowlist against its actual Apps Script function signature. It found that several project-first mutations were not included in the explicit project-scope map: project update/archive, execution-dependency save, project-calendar assignment, and project-baseline creation. PMO digest-trigger configuration, escalation upsert, and snapshot capture also receive the active project as their second argument, which was not previously used for scope derivation.

**Correction:** added these endpoint contracts to the project-scope resolver. The project-first mapping now uses the actual first Project_ID argument; the three PMO operations use their second activeProjectId argument. Added regression tests for all affected endpoint groups. This preserves actor + endpoint + project + intent-key isolation and avoids treating those operations as project-unscoped ledger entries.

Exact tested PR head: `c5288672860864f43cc11752361dd88a5184f2f5` (application-code commit: `c521e40a667a1eb02cb3f0b3f9b4aa72abffbebf`). All three source-level CI workflows passed:
- Project Controls: **679 passed / 0 failed** — [run #47722067341](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722067341).
- Project Health: **230 passed / 0 failed** — [run #47722067279](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722067279).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #47722067284](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47722067284).
- Total: **1,103 passed / 0 failed**.

These remain Node/VM/mock/static tests. No Apps Script runtime, live Google Sheets, or production data behavior is claimed. The wider Phase 4 cross-module and final release-gate audit remains open.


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


## 2026-12-07 continuation — Governance save/audit partial-write compensation

Reviewed the Governance and Quality write endpoints in Governance.gs. The write endpoints acquire the shared ScriptLock, refresh module permission and project assignment under lock, and persist through saveRecordAndAuditUnderLock_. The document transmittal receipt and final review/meeting close-out transitions intentionally remain available as governance close-out actions after project archival; ordinary new governance work is guarded by the active-project check. Quality acceptance remains the specialized cross-module path: it writes the acceptance/audit record, recalculates hierarchy progress, and compensates the acceptance and audit record if recalculation fails.

Added two direct behavioral tests for the shared save/audit helper:
- Generated-ID record append partially persists and then throws: the helper uses the ID already placed on the mutable record to remove the partial business row, and does not touch pre-existing audit history.
- Audit append partially persists and then throws: the helper removes the newly created business row and only the newly created matching audit entry, preserving older audit history.

Latest PR head 188dbe89b853186ccbb33372da9cad2532904ecb; application source unchanged. All three source-level workflows passed:
- Project Controls — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318159
- Project Health — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723318115
- PMO Snapshot Insert Integrity — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47723314246

These remain Node/VM/mock/static tests. They do not replace Apps Script runtime or live Sheets failure-injection testing.

## 2026-12-07 continuation — database reset/import/backup lifecycle audit

Reviewed the current database transfer paths (apiStartFreshDatabase, apiCreateDatabaseBackupCopy, apiCreateDatabaseTemplateCopy, assertDatabaseImportCoverage_, apiImportDatabaseFromGoogleSheet) and snapshot compensation (restoreDatabaseSheetSnapshot_).

Findings:
- Start Fresh validates its target tabs and captures values/formulas before creating the backup and clearing operational rows. Its reset plan includes all project-scoped operational DB_CONFIG tables and the Phase 1.8/1.9/client-presentation auxiliary sheets when present.
- Explicitly preserved: Users, Auth_Credentials, Auth_Sessions, Role_Permissions, System_Settings, Audit_Logs, and the target-instance API_Request_Ledger. Completed idempotency replay responses are invalidated selectively after reset/import; in-flight/non-completed entries are not intentionally discarded.
- Project_Calendars is organization-level immutable catalog data and is intentionally not reset; Project_Calendar_Assignments is project-scoped and is reset.
- Import excludes the source API_Request_Ledger to avoid overwriting target-instance idempotency history; it validates populated-table coverage and ordered header equality, snapshots target rows/formulas, creates a full spreadsheet backup before replacement, and attempts restoration of each target table and the target ledger on failure.
- Backup-copy and header-template creation attempt to trash the newly created file and remove only their own audit entry if the operation fails after file creation.
- No direct destructive restore-in-place endpoint was found in the reviewed transfer API set. The existing import-from-Sheets operation can be used as a controlled restore/import path by an Administrator; it preserves the target's idempotency ledger rather than cloning the backup's ledger.

Added a regression test that exhaustively classifies every DB_CONFIG table as reset, preserved, or immutable, preventing silent omissions when new tables are added. The first test attempt exposed a matcher defect in the new test itself; it was corrected, and the latest commit passed all three CI workflows. The Project Controls run executed 687 tests: 687 passed, 0 failed.

Latest tested source/test commit: 1ef0b90c60df965ca29b0e18c5c4b6e3498df173.
- Project Health — run #47725638022 (passed)
- PMO Snapshot Insert Integrity — run #47725638000 (passed)
- Project Controls — run #47725638074 (passed)

This is source-level Node/VM/mock validation. It does not prove live Drive copy permissions, Google Sheets partial-write behavior, or restore success in the deployed Apps Script runtime. No live database was changed.


## 2026-12-07 continuation — API authorization boundary review

Reviewed the API inventory and authorization paths across Code.gs, Security.gs, Governance.gs, EVM.gs, ChangeSet.gs, Database.gs, and the project-calendar adapter/tests.

Coverage confirmed in the current source:
- The private API inventory is derived from API functions across the five gateway modules and compared against `PMS_API_ALLOWLIST_`; the only intentional exceptions are the tokenized published client-deck endpoint, login/logout entry points, and the two dispatch gateways.
- The authentication wrapper is installed for every allowlisted private API. The current PMO Snapshot Integrity workflow explicitly runs `tests/api-auth-coverage.test.js`.
- Bootstrap data requires an authenticated user context and redacts the Users payload to non-sensitive fields; user rows are only included when the caller has Users_Admin view permission.
- Project reference-name reads independently verify authentication and project assignment, then read only module reference sheets the caller may view.
- Portfolio controls summary delegates project scoping to the authorized portfolio-data endpoint and only reads each module when the returned permission context allows that module.
- EVM create/review/approval/calculation endpoints use the shared Financials project permission resolver, refresh authorization inside the ScriptLock, and persist through compensating write/audit helpers. EVM read data is filtered to the authorized project.
- Calendar version creation and assignment reauthorize under ScriptLock. Assignment also refreshes project assignment, rejects archived projects, validates immutable calendar hashes and assignment history, and appends a versioned assignment record.
- Change Set apply uses the project approval resolver and the transaction executor; journal reconciliation independently requires a trusted Administrator, a project-scoped approval permission, locked journal verification, and immutable operation/audit evidence.
- Legacy WBS save endpoints either use the privileged WBS role/project checks under lock or are explicitly retired; the compatibility hierarchy-depth endpoint is read-only and does not persist the requested depth.

No authorization defect was confirmed in these reviewed paths. This is a source-level call-path review, not proof of deployed Apps Script runtime behavior. The audit still needs the remaining cross-module endpoint/reference families and a final release-gate reconciliation.

Latest PR head: `e74c89aed0f00e96686d35be6f57ebcd97648650`. The three workflows at this exact head passed:
- Project Controls — [run #47725765468](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47725765468)
- Project Health — [run #47725765487](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47725765487)
- PMO Snapshot Insert Integrity — [run #47725765516](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47725765516); this run includes `tests/api-auth-coverage.test.js`.

No live Apps Script deployment, live Sheets mutation, migration, or paid service was used.


## 2026-12-07 continuation — project archive/restore status preservation

The project archive endpoint wrote `Project_Status = Archived` as expected, but restore unconditionally changed the project to `Active`. That discarded valid pre-archive lifecycle states such as `Planning`, `On Hold`, `Delayed`, or `Completed`.

**Correction:** added `getProjectStatusBeforeArchive_`, which scans the project's `ARCHIVE_PROJECT` audit history from newest to oldest and restores the most recent valid operational status recorded in `Previous_Value`. This uses the existing audit schema and requires no new spreadsheet columns or migration. For legacy archived projects with no usable archive audit evidence, restore retains the prior fallback behavior of `Active`.

Added endpoint-level VM regression coverage for Planning, On Hold, Delayed, and Completed restoration, malformed/non-operational audit snapshots, legacy fallback, and ScriptLock release.

Latest tested head: `89b4afa816ad3deb973dc3ba53fe15e54b180a95`.
- Project Controls: **687 passed / 0 failed** — [run #47739285292](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47739285292).
- Project Health: **233 passed / 0 failed** — [run #47739285340](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47739285340).
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — [run #47739285222](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47739285222).

This is source-level Node/VM/mock validation. No live Apps Script deployment, live Sheets mutation, or migration occurred. Phase 4 remains open for the remaining cross-module transaction/reference audit and final release-gate reconciliation.

## 2026-12-07 continuation — EVM reference uniqueness and WBS identity

The EVM reference resolver previously used first-match lookups for project-owned Activity, Sub-Activity, Task, and other referenced records. Since the shared `findRecordRowById_` helper returns the first match, duplicate IDs could be silently accepted. The generic EVM WBS resolver also preferred Main WBS over legacy Sub WBS when the same ID existed in both tables.

**Correction:** `evmFindOwnedRecord_` now requires exactly one matching row in the target table and fails closed on duplicate IDs. Generic EVM WBS references now require exactly one match across Main WBS and the optional legacy Sub WBS table; cross-table collisions are rejected as ambiguous rather than silently choosing one.

Added VM regression tests for duplicate IDs within a referenced table and collisions across Main WBS/legacy Sub WBS. Existing EVM tests were adapted to provide table-row fixtures for the stricter resolver.

Latest tested commit: `c280d3a3cdbafa48cdd1a136976bf07838666b66` is superseded by test-harness corrections; final validation is recorded below once all workflows pass.


Final EVM reference-uniqueness validation:
- Tested application/test commit: `c280d3a3cdbafa48cdd1a136976bf07838666b66`.
- Project Controls: **688 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47743962009.
- Project Health: **233 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47743962072.
- PMO Snapshot Insert Integrity: **194 passed / 0 failed** — https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47743961996.
- The subsequent commits update only Phase 4 documentation; no application source changed after the tested commit.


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


## 2026-12-07 continuation — WBS and execution rollback identity verification

- The shared `rollbackExecutionMutationAndRecalculate_` path now refreshes the affected table before inspecting a target and compares the current row against the captured before-image or the exact after-image produced by the failed transaction.
- Existing rows are restored only when the current row matches that transaction's after-image; already-restored rows are left untouched. Newly created rows are deleted only when they still match the captured transaction output. Changed same-ID replacements are left untouched and reported for Administrator reconciliation.
- The guard now covers WBS archive/restore, Activity/Sub-Activity/Task progress rollback, and Quality Acceptance progress rollback. Regression harnesses were updated to supply and verify transaction after-images.
- Exact tested source/test head: `846c56bb9e4773f4f3349530ee964c6efe9900c2`.
- Project Controls: **718 passed / 0 failed** — [run #47785991893](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991893).
- Project Health: **233 passed / 0 failed** — [run #47785991940](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991940).
- PMO Snapshot Insert Integrity: **215 passed / 0 failed** — [run #47785991906](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47785991906).
- **Total: 1,166 passed / 0 failed.**
- These are source-level Node/VM/mock/static checks only. No live Apps Script/Sheets acceptance, deployment, migration, or live database modification occurred.

Phase 4 remains open for the remaining cross-module transaction/cache audit and final source-level release-gate reconciliation.


## 2026-12-07 continuation — guarded bulk-write compensation

- The progress-engine audit identified that the shared `batchUpdateRecordsById_` compensation path restored attempted cell ranges without checking whether an intervening edit had changed those cells after the write.
- Compensation now rereads each attempted range. It restores only when the current cells exactly match the transaction's intended values, skips cells already at the before-image, and refuses to overwrite a third-party/intervening value. Refusal is surfaced as incomplete automatic rollback for controlled Administrator reconciliation.
- Added a failure-injection regression proving a concurrent/intervening cell edit is preserved while unaffected attempted writes are still compensated.
- Exact source/test head: `341eda76cfe6cc2c48fafb2e6d14aa676a47095e`.
- Project Controls: **718 passed / 0 failed** — [run #47786960905](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47786960905).
- Project Health: **233 passed / 0 failed** — [run #47786960865](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47786960865).
- PMO Snapshot Insert Integrity: **216 passed / 0 failed** — [run #47786960923](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47786960923).
- **Total: 1,167 passed / 0 failed.** These are Node/VM/mock/static checks only.
- Remaining limitation: the outer `recalculateProjectProgressEngine_` catch still restores multi-table snapshots by ID without exact full-row after-image verification. The new guard protects compensation inside the shared batch-write helper; it does not yet close that outer transaction recovery gap.
- No live Apps Script/Sheets testing, deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — progress-engine guarded compensation

- Updated `recalculateProjectProgressEngine_` to maintain an expected-after-image ledger for each progress field written during input initialization and hierarchy roll-up (Activities, Sub-Activities, Tasks, Main WBS, and Project).
- Outer recovery now rereads each target by unique ID and restores only fields that still equal either the captured before-image (already restored/no-op) or this recalculation's expected after-image. Unexpected intervening values, missing rows, and duplicate IDs fail closed and are surfaced as incomplete rollback rather than overwritten.
- Compensation writes only fields owned by the progress transaction; it no longer replays whole snapshot rows and therefore avoids rewriting unrelated fields/formulas during recovery.
- Added regressions for same-field intervening edits and preserving unrelated fields; updated progress-engine harnesses to load the guarded restoration helper.
- Exact source/test head: `30f972008e5d915b6e00a341bddb89ced8359fce`.
- Project Controls: **718 passed / 0 failed** — [run #47788075686](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788075686).
- Project Health: **233 passed / 0 failed** — [run #47788075624](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788075624).
- PMO Snapshot Insert Integrity: **218 passed / 0 failed** — [run #47788075511](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788075511).
- **Total: 1,169 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets acceptance was performed.
- This closes the identified outer progress-engine snapshot overwrite gap at source level. Further audit remains for Change Set before-image/recovery consistency and other independent transaction paths.
- No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set after-image compensation

- Change Set adapter updates now capture the full expected after-image (before-image plus normalized transaction patch). If a write throws, immediate compensation rereads the target and restores only when it still matches the before-image or the exact expected after-image; unexpected same-ID edits are preserved and compensation fails closed.
- Successful create/update operations return their expected after-image to the transaction coordinator. Reverse-order rollback now requires that after-image before deleting a created row or restoring an updated row. Create cleanup is idempotent when an earlier local compensation already removed the partial row.
- Partial create compensation also refuses to delete a changed same-ID replacement that no longer matches the transaction's inserted output.
- Added source-contract regressions for expected-after-image validation and updated prior Change Set rollback assertions.
- Exact tested source/test head: `9a64835346ec888d721415810ebb4b075484c64a`.
- Project Controls: **719 passed / 0 failed** — [run #47788793052](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788793052).
- Project Health: **233 passed / 0 failed** — [run #47788792873](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788792873).
- PMO Snapshot Insert Integrity: **218 passed / 0 failed** — [run #47788792856](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47788792856).
- **Total: 1,170 passed / 0 failed.** These are Node/VM/mock/static checks only.
- Remaining Change Set review: verify transaction journal/audit partial-write boundaries and reconciliation provenance as one complete end-to-end state machine; no live Change Set transaction was executed.
- No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set journal CAS and shared row compensation

- Change Set journal transitions now use compare-and-set against the exact expected prior journal image. Initial Prepared writes require the prior row (or absence); Committed and rollback transitions require the Prepared image. If the initial write itself throws, recovery rereads and updates only an exact Prepared image, preserves an unchanged prior/absent state, and refuses to overwrite an uncertain partial journal.
- The shared `updateRecordById_` helper now rereads every attempted cell range during compensation. It restores only ranges still equal to the transaction output, skips ranges already at their before-image, and preserves any intervening edit while reporting incomplete rollback. This also protects Change Set journal writes that use the shared helper.
- Added regression coverage for single-record compensation with an intervening same-field edit and Change Set journal CAS transition contracts.
- Exact tested source/test head: `562b95c91ba8a0bf56feceeb4a26dd2f4f2b51ce`.
- Project Controls: **720 passed / 0 failed** — [run #47789389858](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47789389858).
- Project Health: **233 passed / 0 failed** — [run #47789389885](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47789389885).
- PMO Snapshot Insert Integrity: **219 passed / 0 failed** — [run #47789389879](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47789389879).
- **Total: 1,172 passed / 0 failed.** Node/VM/mock/static checks only.
- Remaining review: Change Set audit append/response uncertainty and complete reconciliation state transitions still require source-level review; no live Change Set transaction was executed.
- No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set audit append and reconciliation provenance

- Prepared before-image attestation and apply-attempt audit verification now force a fresh Audit_Logs read and require exactly one candidate for the Change_Set_ID. Every candidate must have a parseable, complete envelope matching project, Change Request, actor, before-image hash (Prepared), and affected operation list. Malformed, contradictory, cross-project, or duplicate entries block reconciliation; immutable audit history is never deleted or rewritten.
- This closes the prior `some()`-match weakness where one valid row could mask additional malformed or conflicting rows. Committed-state reconciliation now relies on the same strict uniqueness rule for its apply-attempt audit.
- Regression coverage added in `tests/change-set-apps-script.test.js` for malformed/duplicate Prepared entries and malformed/duplicate/cross-project apply audit entries.
- Exact tested source/test head: `e282aef71a0c16cc10d26f73ad87b4ab7eff1416`.
- Project Controls: **722 passed / 0 failed** — [run #47807161748](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47807161748).
- Project Health: **233 passed / 0 failed** — [run #47807161819](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47807161819).
- PMO Snapshot Insert Integrity: **219 passed / 0 failed** — [run #47807161688](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47807161688).
- **Total: 1,174 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets transaction was executed.
- Remaining work: continue checking audit writer response uncertainty and the complete Prepared → apply → Committed/Rolled_Back/Rollback_Failed/reconciliation state machine. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — generated-ID audit append compensation

- Shared `insertRecordWithGeneratedId_` and `insertRecordWithProvidedId_` compensation now reread the persisted row and compare every cell against the exact attempted row before deleting it after a failed append. A same-ID row whose contents changed is preserved; ambiguous or changed rows produce an explicit incomplete-rollback error.
- Both helpers now set `rollbackFailed = true` on incomplete compensation. The Change Set transaction coordinator consumes that signal and records `Rollback_Failed` rather than incorrectly claiming a clean `Rolled_Back` outcome when an audit append could not be safely compensated.
- Regression coverage: `tests/atomic-generated-id-insert.test.js` verifies exact-row cleanup, preservation of changed generated/caller-ID rows, and propagation of the incomplete-rollback flag.
- Exact tested source/test head: `65b0d9d386edbf766a271e84f18fae2b195c6509`.
- Project Controls: **722 passed / 0 failed** — [run #47808046147](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808046147).
- Project Health: **233 passed / 0 failed** — [run #47808046079](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808046079).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47808046124](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808046124).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets transaction was executed.
- Remaining work: finish the broader Change Set state-machine and cross-module response-readback review. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set audit append readback

- The Change Set adapter now treats a successful audit-writer return as provisional until a fresh Audit_Logs read confirms exactly one row for the expected action/module/Change_Set_ID, the authenticated actor, and the exact canonical event envelope. Missing, duplicate, malformed, or mismatched readback blocks the transaction before business writes (Prepared audit) or before the Committed journal transition (apply audit).
- This closes the append-response boundary: a transaction cannot proceed to its next stage solely because the append call returned without an exception. Reconciliation continues to require unique immutable Prepared/apply audit evidence.
- Regression coverage added for successful exact readback, missing readback, mismatched envelope, and duplicate audit rows in `tests/change-set-apps-script.test.js`.
- Exact tested source/test head: `95f3d8c50a65e564e0013777e7cb2964f57f83f5`.
- Project Controls: **723 passed / 0 failed** — [run #47808330432](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808330432).
- Project Health: **233 passed / 0 failed** — [run #47808330371](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808330371).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47808330539](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808330539).
- **Total: 1,177 passed / 0 failed.** Node/VM/mock/static validation only; live Apps Script/Sheets behavior remains untested.
- Remaining work: complete the full Change Set state-transition audit and remaining cross-module transaction/release-gate checks. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Administrator reconciliation audit readback

- Administrator reconciliation now verifies its decision audit immediately after the append and before updating the Change Set journal. The check forces a fresh audit-table read and requires exactly one complete matching decision envelope. Missing readback leaves the journal unchanged; duplicate/conflicting rows remain blocking.
- If an audit append persists but its response throws, the journal remains in its prior state. A retry detects and reuses the exact existing audit event rather than appending a duplicate, then proceeds with the journal transition. This preserves immutable decision history and makes the append/journal boundary recoverable.
- Added regression coverage for missing append readback and persist-then-throw retry reuse in `tests/change-set-apps-script.test.js`.
- Exact tested source/test head: `1700805a188cbf97491d2489282ae06484880d97`.
- Project Controls: **723 passed / 0 failed** — [run #47808635346](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808635346).
- Project Health: **233 passed / 0 failed** — [run #47808635367](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808635367).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47808635360](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808635360).
- **Total: 1,177 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets reconciliation was executed.
- Remaining work: finish review of all Change Set states, uncertain commit handling, and cross-module transaction paths. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set journal transition readback

- `writeJournal` now performs compare-and-set against the expected prior image, writes the requested journal state, invalidates the journal cache, and rereads the exact Change_Set_ID. It requires one matching row whose full expected after-image is present before returning success.
- Missing, duplicate, or mismatched readback throws an uncertainty error. The transaction coordinator therefore does not treat an unconfirmed Committed/Rolled_Back transition as complete; existing uncertain-commit handling keeps business operations blocked for Administrator reconciliation.
- Regression coverage verifies successful exact readback and failure on missing or duplicate post-write rows in `tests/change-set-apps-script.test.js`.
- Exact tested source/test head: `d7502f2b9ffc2ff1b0eb322dc35694707213ac1d`.
- Project Controls: **724 passed / 0 failed** — [run #47808914914](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808914914).
- Project Health: **233 passed / 0 failed** — [run #47808914913](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808914913).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47808915006](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47808915006).
- **Total: 1,178 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets transaction was executed.
- Remaining work: continue auditing the complete Change Set state machine and remaining cross-module write/rollback paths. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — retry-compatible audit history and Audit_ID readback

- The audit writer now returns the generated `Audit_ID`. Change Set append readback verifies the new row by that exact ID, so previous audit entries for a fully compensated retry do not make the current append ambiguous.
- Prepared and apply-attempt reconciliation now requires at least one complete matching envelope and rejects every malformed, cross-project, or conflicting candidate. Multiple identical complete entries are accepted as separate fully compensated attempts using the same Change_Set_ID; immutable audit history is retained. Reconciliation-decision audits remain unique and idempotent.
- This preserves the retry behavior for a journal already marked `Rolled_Back` while still preventing a valid row from masking malformed or contradictory audit history.
- Exact tested source/test head: `95861dbd3124ea1fbd300017016d25587da2286c`.
- Project Controls: **722 passed / 0 failed** — [run #47809600260](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809600260).
- Project Health: **233 passed / 0 failed** — [run #47809600436](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809600436).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47809600399](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809600399).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; live Apps Script/Sheets acceptance remains unperformed.
- Remaining work: continue the full Change Set state-machine audit and remaining cross-module transaction checks. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — full reconciliation journal after-image verification

- Administrator reconciliation now constructs the complete expected journal after-image from the previously read journal plus the requested disposition fields. Both the persist-then-throw readback path and the normal post-write verification compare the full snapshot, not merely the fields being updated.
- An unexpected change to an otherwise untouched journal field prevents the endpoint from reporting reconciliation success. The unexpected value remains visible for controlled review; it is not silently overwritten or accepted as part of the expected state.
- Regression coverage includes an intervening unrelated journal-field change during reconciliation readback.
- Exact tested source/test head: `eb999266b19b57906dcfd6a2d5190b178c8c8c4e`.
- Project Controls: **722 passed / 0 failed** — [run #47809895131](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809895131).
- Project Health: **233 passed / 0 failed** — [run #47809895030](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809895030).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47809895038](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47809895038).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets reconciliation was executed.
- Remaining work: complete review of Change Set transition states and remaining cross-module transaction paths. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — audit identity, retry history, and full journal verification

- `writeAuditLog_` now returns the generated `Audit_ID` without imposing a global cleanup policy on all callers. The Change Set adapter uses that exact ID for its own fresh append readback, preventing previous audit rows from another compensated attempt from making the new append ambiguous.
- Prepared/apply reconciliation requires at least one exact audit envelope and rejects any malformed or conflicting candidate. Multiple identical complete entries are permitted as separate fully compensated retries; the reconciliation decision event remains unique.
- Administrator reconciliation verifies the complete expected journal after-image, including unchanged fields, both on normal readback and after a persist-then-throw journal response.
- Exact tested source/test head: `1c0494bcd2c744b8957e1b99d8896bf5a18b183a`.
- Project Controls: **722 passed / 0 failed** — [run #47810539959](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47810539959).
- Project Health: **233 passed / 0 failed** — [run #47810539878](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47810539878).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47810539882](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47810539882).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets acceptance was performed.
- Remaining work: complete the broader Change Set state-transition and cross-module transaction review. No deployment, migration, or live database modification occurred.

## 2026-12-07 continuation — Change Set reconciliation audit actor provenance

- **Finding closed:** the reconciliation decision-audit verifier now checks the audit row's `User_Email` against the authenticated Administrator recorded in the decision event's `Actor_ID`. Event-body actor identity alone is insufficient; a mismatched row-level actor is treated as conflicting immutable history and blocks reconciliation.
- **Regression:** `tests/change-set-apps-script.test.js` now covers row-level actor mismatch in addition to exact, duplicate, malformed, and cross-project decision audit records.
- **Exact tested source/test head:** `0abbeb6b5512673d10214e4bf62708b03598ffb2`.
- Project Controls: **722 passed / 0 failed** — [run #47811216718](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216718).
- Project Health: **233 passed / 0 failed** — [run #47811216545](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216545).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47811216552](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811216552).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets acceptance was performed.
- **Remaining:** full Change Set state-transition audit and wider cross-module transaction review. No deployment, migration, or live database modification occurred.

## 2026-12-07 continuation — Complete Change Set committed after-image verification

- **Finding closed:** Administrator `CONFIRM_COMMITTED` verification previously checked transaction provenance and explicitly patched fields but did not compare untouched fields with the captured before-image. It now reconstructs the expected full row from the before-image, approved patch, and transaction envelope, then compares the complete row. A changed unrelated field blocks reconciliation. The adapter-generated `Updated_At` is required and bound to the observed timestamp because the Prepared journal does not separately capture that generated value.
- **Regression:** the committed-update test proves a normal reconstructed after-image passes, while a changed unrelated `Remarks` value and a mismatched approved field both fail.
- **Exact tested source/test head:** `367965e716f1e983f74303550b8c6aec859a16d4`.
- Project Controls: **722 passed / 0 failed** — [run #47811979981](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979981).
- Project Health: **233 passed / 0 failed** — [run #47811979920](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979920).
- PMO Snapshot Insert Integrity: **221 passed / 0 failed** — [run #47811979822](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47811979822).
- **Total: 1,176 passed / 0 failed.** Node/VM/mock/static validation only; no live Apps Script/Sheets acceptance was performed.
- **Remaining:** continue the broader Change Set status-transition review and cross-module transaction audit. No deployment, migration, or live database modification occurred.


## 2026-12-07 continuation — Change Set approval ownership integrity

- **Source correction:** Change Set approval verification now examines every approval row sharing the Change_Request_ID and fails closed if any row has a foreign or inconsistent Project_ID. Both approved execution and Administrator reconciliation use the same ownership-checked helper.
- **Regression/CI:** exact tested source/test head `034643d95acea039df08993ccccf7fd4e603782a`; Project Controls **723/723**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,177 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438173) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438185) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814438169).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets approval workflow, deployment, migration, or live database modification is claimed. Phase 4 remains open.


## 2026-12-07 continuation — Change Set before-image identity verification

- **Source correction:** Administrator reconciliation now verifies that every update/delete before-image carries the exact operation primary ID and the journal's project ownership in both the record's Project_ID and domain-specific owner field. This prevents committed after-image reconstruction from masking a corrupted or mismatched before-image.
- **Regression/CI:** exact tested source/test head `79402dfb52b0de9db3403488985e0ac29903b519`; Project Controls **724/724**, Project Health **233/233**, PMO Snapshot Insert Integrity **221/221**. **Total: 1,178 passed / 0 failed.** [Project Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722458) · [Project Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722515) · [PMO Snapshot Integrity](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47814722547).
- **Release-gate status:** source-level Node/VM/mock/static checks only. No live Apps Script/Sheets reconciliation, deployment, migration, or live database modification is claimed. Phase 4 remains open.

## 2026-12-07 continuation — Change Set delete-state readback

- **Finding:** the Change Set adapter previously accepted a normal deleteRecordById_ return without independently verifying that the target row was absent. This left a no-op or uncertain delete response insufficiently distinguished from a confirmed deletion.
- **Correction:** after deletion, the adapter invalidates the table cache and freshly reads all rows matching the target primary ID. The transaction continues only when there are zero matches. If the delete throws or readback finds a remaining row, compensation performs another cache-invalidated read, rejects duplicate identities, restores the captured row only when absent, and refuses to overwrite a changed same-ID replacement.
- **Regression coverage:** added runtime adapter tests for confirmed deletion, a no-op delete, and a delete that persists before its response throws. Updated the prior compensation assertion to require the fresh read path.
- **Exact tested source/test head:** e6193798ea327615dd2c4c87632b23e263eeb164.
- **CI:** Project Controls **725/725**, Project Health **233/233**, PMO Snapshot Integrity **221/221** — **1,179 passed / 0 failed**. [Project Controls run #47815947053](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947053) · [Project Health run #47815947007](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947007) · [PMO Snapshot Integrity run #47815947080](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47815947080).
- **Disposition:** this closes the source-level Change Set delete confirmation gap only. It does not establish live Apps Script/Google Sheets acceptance. No deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — Change Set audit-row metadata binding

- **Finding:** append readback verified the generated Audit_ID, actor email, and serialized event, but did not verify the persisted row's top-level Action, Module_Name, or Record_ID. Those columns are used by subsequent reconciliation searches.
- **Correction:** Change Set audit append now requires the exact expected Action, Change_Management module, Change_Set_ID record key, authenticated User_Email, and canonical event envelope before the transaction may continue.
- **Regression coverage:** runtime adapter tests exercise the valid row and mismatched Action, Module_Name, Record_ID, and User_Email cases. The existing mismatched-event assertion was updated to the stronger failure contract.
- **Exact tested source/test head:** 7e9361cfba07ee8e98d235426bfef9ab9f8480f2.
- **CI:** Project Controls **726/726**, Project Health **233/233**, PMO Snapshot Integrity **221/221** — **1,180 passed / 0 failed**. [Project Controls run #47816726949](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726949) · [Project Health run #47816726900](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726900) · [PMO Snapshot Integrity run #47816726998](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47816726998).
- **Disposition:** this closes the source-level audit-row metadata verification gap only. Live Apps Script/Sheets acceptance remains unverified; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — retry after Administrator-confirmed rollback

- **Finding:** the executor permits a fully evidenced Rolled_Back Change Set to be retried. When that state came from Administrator reconciliation, its non-empty reconciliation metadata remained on the journal row. The next Prepared after-image omitted those fields, so strict journal readback could reject the otherwise permitted retry.
- **Correction:** a new Prepared attempt explicitly clears the previous reconciliation outcome, evidence hash, prior status, reconciled actor, and reconciliation timestamp. It preserves the original journal Created_At timestamp while advancing Updated_At.
- **Regression coverage:** an adapter-level executor test starts from an Administrator-confirmed Rolled_Back journal, verifies that all prior decision fields are cleared before Prepared is written, confirms the retry reaches Committed, and verifies the original Created_At is retained.
- **Exact tested source/test head:** 7cff18a071d12279d05c3c8ff39ad48ee3c69e48.
- **CI:** Project Controls **727/727**, Project Health **233/233**, PMO Snapshot Integrity **221/221** — **1,181 passed / 0 failed**. [Project Controls run #47817438378](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438378) · [Project Health run #47817438323](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438323) · [PMO Snapshot Integrity run #47817438765](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47817438765).
- **Disposition:** the source-level safe retry path is now covered for reconciliation metadata reset and journal timestamp preservation. Live Apps Script/Sheets acceptance remains unverified; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — PMO digest financial coverage consistency

- **Finding:** the threshold digest previously marked financial coverage available whenever at least one financial row existed and no individual row had invalid amounts. It did not detect accessible projects with no Financial Monitoring rows, so it could disagree with the executive dashboard's portfolio-wide totals, which correctly become unavailable when any project is incomplete.
- **Correction:** the threshold digest now builds a set of projects with financial rows, counts accessible projects without records, and reports financial coverage as available only when every accessible project has records and every financial row has valid amounts. Partial coverage is labeled incomplete; zero rows remains no_records. The digest's no-alert statement now also treats incomplete financial coverage as a data limitation.
- **Regression coverage:** added behavioral endpoint tests for partial coverage (one of two projects missing records), complete coverage, and no records, plus contract checks for the coverage note and incomplete-source wording.
- **Exact tested source/test head:** 1cdb970b48a8b8c0af027ba31624f2aaad149022.
- **CI:** Project Controls **728/728**, Project Health **234/234**, PMO Snapshot Integrity **221/221** — **1,183 passed / 0 failed**. [Project Controls run #47818566591](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566591) · [Project Health run #47818566845](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566845) · [PMO Snapshot Integrity run #47818566606](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47818566606).
- **Disposition:** this closes the identified source-level mismatch between threshold digest financial coverage and complete accessible-project coverage. Live Apps Script/Sheets data behavior remains unverified; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — progress rollback ownership and identity guard

- **Finding:** progress recalculation compensation re-read records by primary ID but did not independently prove that the current row remained uniquely identified and owned by the project being recalculated. A duplicate or same-ID row whose Project_ID changed could therefore be considered for progress-field restoration.
- **Correction:** rollback now invalidates each affected table cache, reads the current table rows, requires exactly one matching primary ID, and verifies both the before-image and current row belong to the expected Project_ID before writing any compensation. Non-hierarchical progress snapshots now retain full project and Main WBS rows so ownership evidence is present. The project ID is held outside the try block so it remains available to the catch/rollback path.
- **Regression coverage:** added tests for normal compensation, foreign-owned same-ID replacement, duplicate IDs, fresh-read/cache invalidation, and full ownership-bearing snapshots. Existing partial-write rollback tests continue to verify prior progress restoration.
- **Exact tested source/test head:** 70f4676027e13ab49cf593dd6d99a72dcc0b92a4.
- **CI:** Project Controls **729/729**, Project Health **234/234**, PMO Snapshot Integrity **221/221** — **1,184 passed / 0 failed**. [Project Controls run #47820040222](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040222) · [Project Health run #47820040205](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040205) · [PMO Snapshot Integrity run #47820040021](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820040021).
- **Disposition:** the progress-engine rollback identity/ownership gap is closed at source level. This does not claim full live Sheets transaction acceptance; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — scheduled digest trigger audit before-image

- **Finding:** digest-trigger configuration rollback identified failed audit appends by comparing against a prior Audit_ID snapshot, but the snapshot was taken without first invalidating the audit-table cache. A stale cache could omit older matching audit rows; after a later failure, cleanup could misclassify and delete those pre-existing rows as new entries.
- **Correction:** the trigger-configuration transaction now invalidates Audit_Logs before capturing the prior audit IDs. The existing catch path still invalidates again before identifying and removing only newly appended IDs.
- **Regression coverage:** added a failure-injection test where the initial cache omits a pre-existing audit row, the new audit append persists and then throws, and rollback must restore the original property/trigger while preserving the old audit row and removing only the new failed entry.
- **Exact tested source/test head:** 3701a9d83a6e96e838b23da5bce9e5eb125901de.
- **CI:** Project Controls **730/730**, Project Health **234/234**, PMO Snapshot Integrity **221/221** — **1,185 passed / 0 failed**. [Project Controls run #47820622653](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622653) · [Project Health run #47820622657](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622657) · [PMO Snapshot Integrity run #47820622658](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47820622658).
- **Disposition:** the scheduled digest configuration rollback audit-baseline gap is closed at source level. Live Apps Script Properties/TriggerService/MailApp acceptance remains unverified; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — Administrator user-update rollback identity

- **Finding:** the user-update transaction's rollback snapshots for the target user, credentials, assignments, sessions, and prior audit IDs were read without first invalidating their respective table caches. In addition, assignment cleanup could return without removing rows and still be treated as complete, and same-ID session/assignment rows were restored without checking current ownership.
- **Correction:** the transaction now invalidates each mutated table before capturing its before-image. Created assignment cleanup rejects missing IDs, invalidates and verifies that every newly created Assignment_ID is absent, and records cleanup failure while continuing the independent original-assignment restoration loop. Session restoration requires the current Session_ID to remain owned by the target user; assignment restoration requires the current Assignment_ID to remain associated with the target user and original project.
- **Regression coverage:** added a dedicated user-admin transaction test file and included it in the Project Controls workflow. Tests assert fresh snapshot ordering, cleanup readback, independent original restoration after cleanup failure, and same-ID ownership guards.
- **Exact tested source/test head:** 77b7d77ed9f6ce14a16e50fe9609e9000ae88068.
- **CI:** Project Controls **733/733**, Project Health **234/234**, PMO Snapshot Integrity **221/221** — **1,188 passed / 0 failed**. [Project Controls run #47821884439](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884439) · [Project Health run #47821884117](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884117) · [PMO Snapshot Integrity run #47821884136](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47821884136).
- **Disposition:** this closes the identified user-update rollback cache, cleanup-confirmation, and ownership gaps at source level. Live Apps Script/Sheets behavior remains unverified; no deployment, migration, production data change, or paid service was used.

## 2026-12-07 continuation — duplicate project identity in reporting roll-ups

- **Finding:** portfolio, executive dashboard, and PMO threshold digest reporting built their visible-project collections without rejecting duplicate Project_ID rows. If the Projects table contained duplicate identities, portfolio totals and project-level reporting could double-count or otherwise diverge between endpoints.
- **Correction:** added shared `assertUniqueProjectIdsForRollup_` validation. It is applied after access scoping in `apiGetPortfolioData`, `apiGetExecutiveDashboardData`, and `apiGetAlertThresholdsData`; duplicate IDs within the caller's visible project set now stop reporting rather than produce ambiguous aggregates. Unauthorized projects are not included in the duplicate check.
- **Regression coverage:** added direct helper tests for unique and duplicate identities and endpoint contract assertions for all three reporting paths. Updated isolated Apps Script VM harnesses to include the shared helper dependency.
- **Exact tested source/test head:** 8049d464da0ff6f3add917b40c86d653be61f733.
- **CI:** Project Controls **734/734**, Project Health **235/235**, PMO Snapshot Integrity **221/221** — **1,190 passed / 0 failed**. [Project Controls run #47832803491](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803491) · [Project Health run #47832803575](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803575) · [PMO Snapshot Integrity run #47832803527](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47832803527).
- **Disposition:** duplicate visible project identities now fail closed across the three reporting endpoints at source level. Live Sheets data integrity and deployed Apps Script behavior remain unverified; no deployment, migration, production data change, or paid service was used.


## 2026-12-08 — financial record identity in reporting roll-ups

- **Finding:** portfolio, executive dashboard, and PMO threshold digest paths grouped or iterated visible Financial_Monitoring rows without verifying Financial_ID uniqueness. Duplicate identities could be counted twice, inflating budget/actual totals or generating duplicate threshold alerts; blank IDs also made source-row identity ambiguous.
- **Correction:** added assertUniqueFinancialIdsForRollup_. It rejects missing or duplicate IDs after project access scoping in apiGetPortfolioData, apiGetExecutiveDashboardData, and apiGetAlertThresholdsData. When financial permission is absent, the financial table is not read or validated.
- **Regression coverage:** direct helper tests cover valid unique IDs, duplicate IDs, and missing IDs; endpoint contract assertions cover all three reporting paths. Isolated portfolio/executive and PMO digest VM harnesses were updated for the new shared dependency.
- **Exact tested source/test head:** 5850078652e0fb3db1a41b2a039832bf3c7131d0.
- **CI:** Project Controls **735/735**, Project Health **236/236**, PMO Snapshot Integrity **221/221** — **1,192 passed / 0 failed**. [Project Controls run #47864339180](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339180) · [Project Health run #47864339210](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864339210) · [PMO Snapshot Integrity run #47864338943](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47864338943).
- **Disposition:** ambiguous visible financial row identities now stop these reporting roll-ups at source level. Live Sheets corruption scenarios and deployed Apps Script behavior remain unverified; no deployment, migration, production data change, or paid service was used.


## 2026-12-08 — project-level procurement and financial source identity

- **Finding:** apiGetProcurementFinancialData scoped Procurement_Logistics and Financial_Monitoring rows to the requested project but did not reject missing or duplicate Procurement_ID / Financial_ID values before returning row collections and calculating procurement and financial totals. Duplicate procurement identities could inflate shipment counts and procurement value; duplicate financial identities could inflate project financial totals.
- **Correction:** added assertUniqueProcurementIdsForRollup_ and applied it to the requested project's procurement rows. Reused assertUniqueFinancialIdsForRollup_ for the same project's financial rows. Both checks execute after the endpoint's module view permission checks and project filtering.
- **Regression coverage:** direct helper tests cover unique, duplicate, and missing Procurement_ID values; endpoint contract assertions verify both guards. Existing procurement endpoint VM harness now stubs the shared guards so it continues testing arithmetic and unavailable-value behavior independently.
- **Exact tested source/test head:** 765bf00e207dfb085be2ce3b410d8dccb5e1b162.
- **CI:** Project Controls **736/736**, Project Health **237/237**, PMO Snapshot Integrity **221/221** — **1,194 passed / 0 failed**. [Project Controls run #47865554597](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554597) · [Project Health run #47865554553](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554553) · [PMO Snapshot Integrity run #47865554583](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47865554583).
- **Disposition:** project-level procurement and financial reporting now fails closed on ambiguous visible source-row identities. Live Sheets corruption scenarios and deployed Apps Script behavior remain unverified; no deployment, migration, production data change, or paid service was used.


## 2026-12-08 — EVM period closure revalidation at review

- **Finding:** EVM Actual Cost and Earned Value records were checked for an open period at submission, but their review endpoints did not recheck period closure. A Submitted transaction could therefore be approved after an independent period-control reconciliation had already been approved, changing the governed ledger after close.
- **Correction:** added evmAssertPeriodOpenForReview_ to verify the exact Project_ID, Cost_Baseline_ID, Baseline_Revision, and Control_Period against approved period controls. Both Actual Cost review and Earned Value evidence review now fail closed when that period is already Approved/closed. Rejected or submitted controls do not close the period; other projects and baseline revisions do not block review.
- **Regression coverage:** helper tests verify closure is scoped to the exact project/baseline revision/period, and endpoint contract tests verify both review workflows call the guard.
- **Exact tested source/test head:** a295d3c213d5abc008914a5bb55915a66807c175.
- **CI:** Project Controls **737/737**, Project Health **237/237**, PMO Snapshot Insert Integrity **221/221** — **1,195 passed / 0 failed**. [Project Controls run #47868456628](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868456628) · [Project Health run #47868455875](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455875) · [PMO Snapshot Integrity run #47868455814](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47868455814).
- **Disposition:** late approvals after period closure are blocked for both EVM cost and earned-value submissions. Live Apps Script/Sheets behavior remains unverified; no deployment, migration, production data change, or paid service was used.


## 2026-12-08 — EVM Financial Monitoring source-link reconciliation

- **Finding:** EVM Actual Cost creation prevents reusing a Financial_ID within one baseline revision, and Financial Monitoring edits/deletes already protect active references. However, period-control approval and EVM calculation previously validated Actual_Cost_ID uniqueness without independently rechecking the Financial_ID source links. Imported or manually altered ledger rows could therefore contain duplicate active source links, a missing/foreign Financial Monitoring source, or a category mismatch and still be included in reconciled Actual Cost totals.
- **Correction:** added evmAssertFinancialSourceLinks_. Period-control approval and EVM calculation now inspect all non-rejected Actual Cost records for the exact project and approved baseline revision, reject repeated Source_Financial_ID values, resolve each source through a unique project-owned Financial_ID lookup, and require its Cost_Category to match. Rejected rows remain historical and do not reserve an active source link. The existing Financial Monitoring category-change and delete protections remain in place.
- **Regression coverage:** direct helper tests cover valid distinct sources, duplicate links across periods, rejected historical rows, foreign-project source ownership, category mismatch, and inconsistent ledger ownership. Endpoint contract tests verify both period approval and calculation invoke the guard.
- **Exact tested source/test head:** ae2de743a6f4320b7074fab0fad1d01cb6e0f4c0.
- **CI:** Project Controls **738/738**, Project Health **237/237**, PMO Snapshot Insert Integrity **221/221** — **1,196 passed / 0 failed**. [Project Controls run #47888552703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552703) · [Project Health run #47888552536](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552536) · [PMO Snapshot Integrity run #47888552635](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47888552635).
- **Disposition:** EVM approval and calculation now independently fail closed on ambiguous or inconsistent active Financial Monitoring source provenance. Live Apps Script/Sheets behavior remains unverified; no deployment, migration, production data change, or paid service was used.



## 2026-12-08 — Carry-forward security review: database import and client-deck identity

- Holistic branch review found the old Phase 1 formula-injection remediation (PR #5) was not present in main or the Phase 4 branch. Database import read source values and passed them to Sheets setValues without treating formula-like strings as literal text.
- Added sanitizeImportedSheetRows_ to preserve numbers, booleans, dates, nulls, and ordinary text while prefixing imported strings whose first non-whitespace character is =, +, -, or @. The import plan now stores only sanitized rows before any destination write.
- Added two regressions to tests/phase3-database-reset.test.js: typed-value preservation/formula-like text sanitization, and verification that sanitization occurs between source read and import-plan construction.
- The old client-deck ID PR (#26) proposed a UUID suffix. Current Phase 4 source already provides uniqueness differently: while holding the deck ScriptLock it reads existing IDs, allocates a deterministic suffix when the timestamp ID collides, and inserts through insertRecordWithProvidedId_. Added a regression for this locked sequence and wired tests/client-deck-public-route.test.js into Project Controls CI.
- Exact tested head b6af923689bf17726e212c14935676d2a16648a6: Project Controls 750/750; Project Health 237/237; PMO Snapshot Insert Integrity 222/222; total 1,209 passed / 0 failed. Runs: [Controls](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910334), [Health](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910776), [Snapshot](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48022910378).
- Validation is Node/VM/static source-level evidence. Google Sheets formula interpretation, live database import/rollback, and deployed Apps Script behavior remain unverified. PR #108 remains draft and unmerged.



## 2026-12-08 — project, procurement, and financial CSV export identity

- **Finding:** portfolio and project-level dashboards already rejected missing/duplicate visible Project_ID, Procurement_ID, and Financial_ID values in their roll-ups, but the separate CSV export paths could still serialize duplicate source identities.
- **Correction:** apiGetProjectModuleReportData now applies the existing Procurement_ID and Financial_ID guards after permission checks and project filtering, before projecting report fields. apiExportScopedDatasetCsv applies the same guards to Procurement and Financial CSV exports, and rejects duplicate visible Project_ID values before portfolio CSV serialization.
- **Regression coverage:** tests/phase3-scoped-exports.test.js now verifies guard ordering after authorization/project scoping, missing/duplicate Procurement_ID and Financial_ID rejection in CSV exports, and duplicate Project_ID rejection in portfolio CSV export. The file is already part of Project Controls CI.
- **Exact tested application/test head:** 07a485511df827de6f445400d338aa6432cedb28.
- **CI:** Project Controls **754/754**, Project Health **237/237**, PMO Snapshot Insert Integrity **222/222** — **1,213 passed / 0 failed**. [Controls #48024058168](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058168) · [Health #48024058180](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058180) · [Snapshot #48024058434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48024058434).
- **Disposition:** all reviewed financial/procurement/portfolio dashboard, project view, and CSV export paths now apply the same visible-record identity rules. Live Sheets corruption cases and deployed Apps Script behavior remain unverified; no deployment, migration, production data change, or paid service was used.


## 2026-12-08 — Project Register visible identity validation

- **Finding:** the Project Register applied user-assignment and archive filters but returned visible project rows without rejecting duplicate `Project_ID` values. This was inconsistent with portfolio, reporting, and CSV paths that already fail closed on ambiguous project identities.
- **Correction:** `apiGetProjectRegisterData` now applies `assertUniqueProjectIdsForRollup_` after access scoping and archive filtering, before returning the register collection. The validation therefore covers exactly the rows the caller is authorized to see and does not expose or validate unrelated projects for a restricted user.
- **Regression coverage:** added an endpoint contract test asserting that authorization/archive filtering precedes identity validation and that the validation precedes the response. Existing Project Controls, Project Health, and PMO Snapshot Integrity workflows all completed successfully for source/test head `a9e4b2e67db1e0b521fe79c9e058b06f1f05145b`.
- **Disposition:** duplicate visible Project_ID values now fail closed in the Project Register. This is Node/VM/source-level validation only; live Sheets corruption scenarios and deployed Apps Script behavior remain unverified. No deployment, migration, production data change, or paid service was used.


## 2026-12-08 — Project calendar assignment global identity validation

- **Finding:** project calendar assignment history validation previously received a project-filtered subset. A duplicate `Calendar_Assignment_ID` shared by records belonging to different projects could therefore remain invisible to a project-specific history lookup.
- **Correction:** both assignment-history validation callers now pass the complete assignment table. The validator rejects blank or globally duplicated assignment IDs before applying the requested project filter; it then retains the project-specific checks for valid project identity, sequential assignment versions, and the supersedes chain.
- **Regression coverage:** added a cross-project duplicate-ID case proving that two projects sharing one `Calendar_Assignment_ID` are rejected.
- **Exact source/test head:** `92de21dc9ff513e3d66cad3855cafde586b11d04`.
- **CI:** Project Health, Project Controls, and PMO Snapshot Insert Integrity all completed successfully on this exact head. [Health #48055536288](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48055536288) · [Controls #48055536351](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48055536351) · [Snapshot #48055536293](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48055536293).
- **Disposition:** cross-project calendar assignment identity ambiguity now fails closed at source level. Validation is limited to repository Node/VM/mock CI; no live Sheets corruption test, deployed Apps Script runtime test, migration, or production data modification was performed.


## 2026-12-08 — User status mutation input validation

- **Finding:** `apiToggleUserStatus` previously relied on JavaScript truthiness for `setActive`. A non-Boolean value such as the string `"false"` is truthy and could be interpreted as an activation request instead of a deactivation request.
- **Correction:** the API now requires `setActive` to be an actual Boolean before acquiring the mutation lock or performing authorization/mutation work. Invalid strings, numbers, and null values fail closed.
- **Regression coverage:** added a VM-level test proving malformed values are rejected before lock acquisition.
- **Exact source/test head:** `89df90fd7e4e2c4ab620a5eca96a7716e002caa4`.
- **CI:** Project Health, Project Controls, and PMO Snapshot Insert Integrity all completed successfully on this exact head. [Health #48056435791](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056435791) · [Controls #48056435800](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056435800) · [Snapshot #48056435894](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056435894).
- **Disposition:** malformed user-status mutation values now fail before the account lifecycle transaction begins. This is Node/VM/source-level validation only; deployed Apps Script and live account/session behavior remain unverified.


## 2026-12-08 — Fresh session identity preflight for account lifecycle mutations

- **Finding:** `assertUserAuthSessionIdentitiesUnique_` validated global Session_ID uniqueness using `getTableRecords_` without first invalidating the shared Auth_Sessions cache. A stale cached snapshot could therefore hide a duplicate or missing identity introduced outside the normal mutation helpers before a destructive account operation.
- **Correction:** the shared identity preflight now invalidates the Auth_Sessions table cache after ensuring the hybrid auth table exists and before reading the complete session table. This refresh applies to every caller, including reset, deactivation, deletion, and session revocation.
- **Regression coverage:** extended the authentication lifecycle test to require cache invalidation before the global session identity read.
- **Exact source/test head:** `034e215e0a922f6b415423da830ddcb9ec98b9b7`.
- **CI:** all three workflows passed on this exact head: Project Health [#48056688248](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056688248), Project Controls [#48056688351](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056688351), and PMO Snapshot Insert Integrity [#48056687838](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056687838).
- **Disposition:** account lifecycle session-identity preflight now reads refreshed table data before deciding whether mutation is safe. This remains source-level CI evidence; live Sheets edits/cache behavior and deployed Apps Script execution were not exercised.


## 2026-12-08 — User deletion rollback compare-before-restore guard

- **Finding:** the Administrator user-deletion rollback helper restored a snapshot by updating any current row with the same primary ID. If a same-ID replacement row appeared after a partial deletion, rollback could overwrite that changed row with the old before-image.
- **Correction:** when a same-ID row still exists, rollback now compares its complete record fields against the captured before-image (excluding the physical `_rowIndex`, which may change as other rows are deleted). An unchanged original row is left untouched; a changed same-ID row blocks restoration and is reported for controlled review. Missing rows are still restored from the snapshot.
- **Regression coverage:** added a contract test requiring compare-before-restore and proving the existing-row branch does not call `updateRecordById_`.
- **Exact source/test head:** `5429ea96c92dbb3a58716326e65f7fb35224c98f`.
- **CI:** all three workflows passed on this exact head: Project Health [#48056897962](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056897962), Project Controls [#48056890016](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056890016), and PMO Snapshot Insert Integrity [#48056890015](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48056890015).
- **Disposition:** user-deletion rollback no longer overwrites a changed same-ID row. This is Node/VM/source-level evidence; no live Sheets rollback injection or deployed Apps Script test was performed.


## 2026-12-08 — Account lifecycle snapshots use the refreshed session inventory

- **Finding:** the user-deletion and deactivation paths captured `Auth_Sessions` snapshots before calling the shared identity validator. After that validator was hardened to invalidate the cache, those callers still retained their earlier potentially stale snapshots for rollback.
- **Correction:** both paths now take their rollback session snapshots directly from the array returned by `assertUserAuthSessionIdentitiesUnique_`, so uniqueness validation and the before-image use the same refreshed table read. Activation does not take an unnecessary session snapshot.
- **Regression coverage:** added endpoint-level contract assertions that deletion and deactivation use the identity helper's returned rows and do not separately read a potentially stale session snapshot first.
- **Exact source/test head:** `ba68706d34581ec9d8689901eb473b848625748e`.
- **CI:** all three workflows passed on this exact head: Project Health [#48057249665](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057249665), Project Controls [#48057249627](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057249627), and PMO Snapshot Insert Integrity [#48057249647](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057249647).
- **Disposition:** deletion/deactivation rollback snapshots and global session-identity validation now share one refreshed inventory. This is Node/VM/source-level evidence; no live Sheets cache or deployed Apps Script behavior was tested.


## 2026-12-08 — Session rollback compare-before-restore guard

- **Finding:** password-reset and user-deactivation rollback paths located prior sessions by Session_ID and restored the captured row without verifying that the existing row still represented the original session. A same-ID replacement or changed session could therefore be overwritten during compensation.
- **Correction:** added `assertAuthSessionRollbackMatchesBeforeImage_`. Before restoring an existing session, it verifies that the row still belongs to the target user and that every field except `Revoked_At` and the physical `_rowIndex` matches the before-image. Only the revocation field is allowed to differ; duplicate, foreign-owner, or otherwise changed rows fail closed. Missing rows are still restored from the snapshot.
- **Regression coverage:** added VM checks for normal revocation, changed owner, changed token hash, and wiring in both reset and deactivation rollback paths.
- **Exact source/test head:** `2d560d4fb6c67b7b149015d4cf33913895d755ff`.
- **CI:** all three workflows passed on this exact head: Project Health [#48057444968](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057444968), Project Controls [#48057434571](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057434571), and PMO Snapshot Insert Integrity [#48057444903](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48057444903).
- **Disposition:** reset/deactivation compensation no longer overwrites a changed same-ID session. This remains Node/VM/source-level validation; live Sheets failure injection and deployed Apps Script behavior remain unverified.


## 2026-12-08 — Full idempotency ledger identity preflight for database reset/import

- **Finding:** normal idempotent API dispatch rejects any missing or duplicate `Request_ID` and `Scope_Key` anywhere in the durable request ledger. The reset/import invalidation helper previously checked duplicate Request_ID values but allowed missing Request_ID values on unresolved rows and did not check Scope_Key identity at all. This allowed database replacement to proceed under weaker ledger-integrity rules than normal dispatch.
- **Correction:** `invalidateCompletedIdempotencyReplays_` now validates every ledger data row before changing any completed response: Request_ID and Scope_Key must both be nonblank and globally unique. The preflight uses null-prototype maps and completes before the first ledger update. Corruption therefore blocks reset/import and lets the surrounding database transaction attempt its established rollback path.
- **Regression coverage:** added cases for duplicate Scope_Key values across distinct rows, missing Request_ID on an unresolved row, and missing Scope_Key on an unresolved row. Each case verifies that no completed response was invalidated before the full preflight failed.
- **Source commit:** `afae761f10639c35ce53bb5da4f31a6d86190c14`; **source/test head:** `45225039f63db2550cab29f2a2a60042ca9f2013`.
- **CI:** all three workflows passed on the exact source/test head: Project Health [#48058027834](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48058027834), Project Controls [#48058027428](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48058027428), and PMO Snapshot Insert Integrity [#48058027153](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48058027153).
- **Disposition:** reset/import now applies the same global ledger identity requirements as the API gateway before invalidating successful replay responses. This is repository CI/Node VM evidence; no live Sheets corruption or deployed Apps Script reset/import test was performed.


## 2026-12-08 — Google Sheets database import identifier parsing

- **Finding:** `apiImportDatabaseFromGoogleSheet` used an over-escaped character class (`[-\\\\w]`) when extracting a spreadsheet ID. In JavaScript this matched only hyphens, literal backslashes, and the letter `w`, rather than the normal word-character set. Ordinary spreadsheet IDs and URLs therefore failed validation before `SpreadsheetApp.openById` could be called.
- **Correction:** changed the matcher to `/[-\\w]{25,}/`, which accepts the standard alphanumeric/underscore/hyphen ID characters in either a raw ID or a Google Sheets URL.
- **Regression coverage:** added a VM test that exercises the actual importer with a representative 44-character spreadsheet ID and a full `docs.google.com/spreadsheets/d/.../edit` URL, and verifies that both pass the extracted ID to `openById`.
- **Source commit:** `9db0f87873f746c7e6adb9432acabd7930f04f7c`; **source/test head:** `b053528e9c7ca8da244c4d59c85122c0c9b28fd0`.
- **CI:** all three workflows passed on the branch containing the exact source/test head: Project Controls **771 passed / 0 failed** ([#48063042482](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063042482)), Project Health **242 passed / 0 failed** ([#48063036542](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063036542)), and PMO Snapshot Insert Integrity **226 passed / 0 failed** ([#48063036703](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063036703)).
- **Disposition:** valid spreadsheet IDs and URLs now reach the source-open step. This is repository source/VM validation; no live Google Sheets import or deployed Apps Script execution was performed.


## 2026-12-08 — Database rollback detects uncaptured concurrent columns

- **Finding:** `restoreDatabaseSheetSnapshot_` restored and invalidated only the captured column range. If a sheet gained populated columns after the snapshot was taken, those columns were correctly left untouched but the helper returned normally, allowing reset/import rollback to be reported as complete despite uncaptured data remaining.
- **Correction:** the helper now records the current populated column boundary before restoration, restores the captured values/formulas, and then throws a controlled error if populated columns extend beyond the snapshot width. The extra columns are preserved rather than destructively cleared; callers therefore report automatic rollback as incomplete and retain the pre-operation backup for manual review. Cache invalidation remains in the `finally` path.
- **Regression coverage:** added a VM failure-path test with a concurrent value in an uncaptured third column. It verifies captured columns are restored, the extra value is preserved, the helper reports manual review, and cache invalidation still runs.
- **Source commit:** `3c79ea84ccddc59f1dcd157cd347641af30981fa`; **source/test head:** `bb0ef6918e6565c4a0489d80269c8f36eeae254e`.
- **CI:** all three workflows passed on source/test head `bb0ef6918e6565c4a0489d80269c8f36eeae254e` and the documentation follow-up head `9f41a1323804af373001b9ac12fee820d5473c6b`: Project Controls **772 passed / 0 failed** ([#48063783649](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063783649)), Project Health **242 passed / 0 failed** ([#48063783486](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063783486)), and PMO Snapshot Insert Integrity **226 passed / 0 failed** ([#48063783800](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48063783800)).
- **Disposition:** rollback no longer silently reports success when data exists outside the captured snapshot width. This is repository VM evidence; no live Sheets concurrency or deployed Apps Script rollback was exercised.


## 2026-12-08 — Final-row deletion rollback positioning

- **Finding:** single-row and bulk deletion compensation used `Math.min(originalRow, sheet.getMaxRows())` and always inserted before that position. When a failed deletion had removed the sheet's final physical row, `getMaxRows()` had decreased; the calculation selected the new final row rather than the original position after it, potentially restoring the record one row too early.
- **Correction:** both deletion helpers now use `insertRowsAfter(currentMaxRows, 1)` when the original row number is beyond the remaining grid; otherwise they retain `insertRowsBefore(originalRow, 1)`. The restored range is then populated at the correct original row number.
- **Regression coverage:** added persist-then-throw failure injection for both single and bulk deletion of the final physical row. Tests verify the record returns to the bottom of the sheet and that compensation uses the after-last-row insertion path.
- **Source commit:** `9c82436af902ec87c9143f889398d843efa9bc20`; **source/test head:** `1a958e2c03e5574ab47310d6555f827405000242`.
- **CI:** all three workflows passed on exact source/test head `1a958e2c03e5574ab47310d6555f827405000242`: Project Controls **772 passed / 0 failed** ([#48064669701](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669701)), Project Health **242 passed / 0 failed** ([#48064669853](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669853)), and PMO Snapshot Insert Integrity **228 passed / 0 failed** ([#48064669758](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48064669758)).
- **Disposition:** final-row deletion compensation now preserves original row ordering in both shared deletion helpers. Node/VM failure-injection evidence only; no live Sheets deletion or deployed Apps Script behavior was exercised.


## 2026-12-08 — Shared record update primary-key immutability

- **Finding:** the shared `updateRecordById_` helper uniquely located the target row and protected compensation against overwriting intervening edits, but it still accepted an update payload that changed the row's own `idColumn`. This left a direct shared-helper path that could mutate a primary key despite the Phase 1 identity-immutability requirement.
- **Correction:** the helper now rejects a supplied primary-key value when its trimmed string identity differs from the requested `recordId`. Passing the unchanged key remains supported for compatibility. The guard runs before the first sheet write.
- **Regression coverage:** added direct VM tests proving a changed key is rejected without any write and an unchanged key can accompany an ordinary field update.
- **Source commit:** `9f45e8b6553ccc14f3fa810fff406115686d2c4d`; **source/test head:** `1d61f01f1dbe41963a8771e686be00297258e427`.
- **CI:** Project Controls **772/772** ([#48066592816](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592816)), Project Health **242/242** ([#48066592788](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066592788)), and PMO Snapshot Insert Integrity **230/230** ([#48066593001](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48066593001)); **total 1,244 passed / 0 failed**.
- **Disposition:** shared single-record updates now enforce the same immutable-primary-key rule as the project identity design. Node/VM/CI evidence only; live Sheets mutation behavior remains unverified. No deployment, migration, or production data change occurred.


## 2026-12-08 — Bulk record update primary-key immutability

- **Finding:** after the single-record shared update guard was added, the corresponding bulk helper `batchUpdateRecordsById_` still accepted a patch that changed an item's own `idColumn`. This could mutate a primary key through the bulk path even though the same operation was rejected by the single-record path.
- **Correction:** bulk update now validates every requested row's primary-key value during request preflight. A changed identity is rejected before any row write; an unchanged key remains compatible with ordinary updates.
- **Regression coverage:** added a multi-row VM fixture proving a changed key in a later item prevents writes to earlier valid items, plus a positive test for unchanged-key compatibility.
- **Source commit:** `43b8d9edc5ff1d8b304b373d852db3fca7f02310`; **source/test head:** `2ab5ff468b61b7b5e44a0911286d587743fff826`.
- **CI:** Project Controls **772/772** ([#48067165374](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165374)), Project Health **242/242** ([#48067165144](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165144)), and PMO Snapshot Insert Integrity **232/232** ([#48067165160](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48067165160)); **total 1,246 passed / 0 failed**.
- **Disposition:** both shared single and bulk record updates now enforce primary-key immutability. Node/VM/CI evidence only; live Sheets mutation behavior remains unverified. No deployment, migration, or production data change occurred.


## 2026-12-08 — Single-record update cache invalidation regression

- **Review focus:** shared `updateRecordById_` already invalidated the affected table cache after successful writes and after attempted-write compensation, but the regression suite did not directly assert the successful single-record path.
- **Coverage added:** a direct VM test now performs a successful single-record update, verifies the before/after return values, and asserts the affected table cache is invalidated exactly once.
- **No application-source change:** the existing helper behavior passed this added regression test.
- **Exact source/test head:** `f767bf2ed703154a9a29eaf7739dbfd2d349fd54`.
- **CI:** Project Controls **772/772** ([#48069456536](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456536)), Project Health **242/242** ([#48069456393](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456393)), and PMO Snapshot Insert Integrity **233/233** ([#48069456358](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48069456358)); **total 1,247 passed / 0 failed**.
- **Disposition:** successful single-record update cache invalidation now has direct behavioral regression evidence; the existing failure-compensation test continues to verify invalidation after a persist-then-throw write. Node/VM/CI evidence only; no live Sheets cache/runtime behavior, deployment, migration, or production data modification is claimed.


## 2026-12-08 — Session-revocation rollback before-image protection

- **Finding:** `revokeUserAuthSessions_` restored complete session-row snapshots after a partial failure. Although the mutation lock was held, an external/manual edit could occur outside the Apps Script lock; unconditional whole-row restoration could overwrite that edit.
- **Correction:** compensation now re-reads the user's sessions with cache invalidation and global Session_ID uniqueness checks, verifies ownership and all non-revocation fields against the original before-image using `assertAuthSessionRollbackMatchesBeforeImage_`, verifies the current `Revoked_At` is either unchanged or exactly the timestamp written by this transaction, and restores only `Revoked_At` through the shared ID-based update helper. Ambiguous, missing, or interveningly modified sessions fail closed and are reported as incomplete rollback.
- **Regression coverage:** auth lifecycle tests now require the before-image guard, expected revocation timestamp check, field-only restoration, and explicitly prohibit whole-row snapshot writes. Existing unit coverage validates that ownership or any other session-field change causes the shared before-image guard to reject restoration.
- **Exact source/test head:** `84fa8d614fb1229d30c3d79b9a9b0447004529d0`.
- **CI:** Project Controls **772/772** ([#48070142188](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142188)), Project Health **242/242** ([#48070142173](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142173)), and PMO Snapshot Insert Integrity **233/233** ([#48070142317](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48070142317)); **total 1,247 passed / 0 failed**.
- **Disposition:** session revocation compensation now follows compare-before-restore and only reverts the field owned by the transaction. Node/VM/mock/static evidence only; no live Apps Script session revocation, deployment, migration, or production data modification is claimed.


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


## 2026-12-08 — Administrator account lifecycle rollback after-image audit

- **Finding:** the remaining user-administration rollback paths still contained whole-row profile/assignment restores and broad credential cleanup. Those operations could overwrite an intervening manual edit or remove a credential/assignment that was not created by the failed transaction.
- **User profile correction:** `apiUpdateUser()` now captures the exact user after-image returned by the shared update helper. Rollback re-reads a unique `User_ID`, treats an already-restored before-image as a no-op, and restores the before-image only when the current row still exactly matches the transaction after-image. Missing, ambiguous, or changed rows fail closed.
- **Assignment correction:** user create/update capture persisted assignment after-images, validate non-transaction fields against the original before-image, and accept only original or exact intended transaction values for assignment fields. Rollback verifies created assignment identities globally, deletes only exact transaction-created rows, restores original rows only from their exact after-images, and does not recreate rows that disappeared outside the transaction.
- **Status correction:** `apiToggleUserStatus()` now re-reads a unique user, verifies non-status fields against the before-image, and restores only `Is_Active` / `Updated_At` when those fields still contain either the original or exact intended transaction values.
- **Creation recovery:** user creation captures the inserted user after-image and verifies it before deletion. If the generated-ID insert persists and then throws before readback, compensation verifies every sheet field against the exact insert payload. Password credential creation exposes its generated record image before append; rollback deletes only the unique credential whose full row matches that insert image and verifies deletion readback.
- **Regression coverage:** expanded user-admin transaction and generated-ID transaction tests; added a VM failure-injection test proving the generated credential ID remains available when its append persists and then throws.
- **Exact tested source/test head:** `e1d713ef8ba8ae9f381e053261237bfce75740de`.
- **CI:** Project Controls **776/776** ([#48084325036](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084325036)), Project Health **242/242** ([#48084324960](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084324960)), PMO Snapshot Insert Integrity **235/235** ([#48084324980](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48084324980)); **total 1,253 passed / 0 failed**.
- **Boundary:** Node/VM/mock/static validation only. Live Apps Script/Sheets identity, session, credential, and assignment rollback behavior remains unverified. No deployment, migration, or production data modification occurred.


## 2026-12-08 — Phase 4 source-level handover checkpoint

- The reviewed Phase 4 cross-module transaction, rollback, identity, reporting, EVM, database-transfer, idempotency, and Administrator account-lifecycle audit evidence is consolidated in this log and the transaction regression matrix.
- Added `docs/modernization/PHASE4_HANDOVER_INDEX.md` as the handover entry point and `.github/workflows/build-phase4-handover.yml` as the reproducible zero-cost source-package builder.
- The Phase 4 source handover archive was successfully assembled by GitHub Actions run [#48085264877](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48085264877); the artifact is retained for 30 days.
- The package includes source, tests, fixtures, modernization documentation, and CI workflow definitions. It excludes project IDs, spreadsheet IDs, secrets, credentials, `appsscript.json`, and `.clasp.json`.
- Exact application/test validation head remains `e1d713ef8ba8ae9f381e053261237bfce75740de`: Project Controls 776/776, Project Health 242/242, PMO Snapshot Insert Integrity 235/235 — **1,253 passed / 0 failed**.
- **Disposition:** the pending Phase 4 source-level audit and handover artifacts carried by PR #108 are assembled. Live Apps Script/Sheets, real identity, browser, and production deployment acceptance remain unverified. PR #108 remains Draft/Open/Unmerged; Phase 5 implementation has not started. The 18 authoritative legacy-header gaps remain a Phase 5 fresh-database evidence dependency.

## 2026-12-08 — EVM update rollback compare-before-restore

- **Finding:** the shared EVM update-and-audit helper restored a complete stale record snapshot when an approval/review update or its audit append failed. That could overwrite unrelated concurrent edits or a newer value in a field changed by the transaction.
- **Correction:** compensation now re-reads the unique record identity, compares every transaction-owned field against its captured before-image and exact intended after-image, and restores only fields still holding the intended transaction value. Already-restored fields are no-ops; missing, ambiguous, replaced, or unexpectedly changed records fail closed. Unrelated fields are never replayed from the stale snapshot.
- **Regression coverage:** added tests proving unrelated concurrent edits survive rollback and unexpected edits to transaction-owned fields are preserved while incomplete rollback is surfaced.
- **Exact tested PR head:** `98ddea54f7c519000cc4d592ac30cea77628bb85`.
- Project Controls: **778 passed / 0 failed** — [run #48088511678](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511678).
- Project Health: **242 passed / 0 failed** — [run #48088511525](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511525).
- PMO Snapshot Insert Integrity: **235 passed / 0 failed** — [run #48088511532](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088511532).
- **Total: 1,255 passed / 0 failed.** The Phase 4 source handover package also rebuilt successfully on this exact head — [run #48088501163](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48088501163).
- **Boundary:** Node/VM/mock/static validation only. Live Apps Script/Sheets rollback behavior remains unverified; no deployment, migration, or production data modification occurred.

## 2026-12-08 — Shared save/audit rollback compare-before-restore

- **Finding:** the shared `saveRecordAndAuditUnderLock_` helper used by Governance and other modules restored a full stale row on update/audit failure and deleted a newly created row by ID alone. That could overwrite an unrelated concurrent edit or delete a same-ID row that no longer matched the transaction's insert.
- **Correction:** update compensation now re-reads the unique record, restores only fields in the transaction patch when they still equal the exact intended after-image, and refuses unexpected changes. Create compensation now re-reads the unique generated identity, verifies the persisted row against the exact insert payload, and deletes only that matching row. Missing, ambiguous, replaced, or changed rows fail closed.
- **Regression coverage:** added shared-helper tests for unrelated-field preservation, refusing unexpected transaction-field changes, and refusing to delete a changed create row. Updated Governance harnesses to provide fresh identity readback.
- **Exact tested PR head:** `5a8156ce88453fb139e139c0414f3bede75c32eb`.
- Project Controls: **778 passed / 0 failed** — [run #48089712255](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712255).
- Project Health: **242 passed / 0 failed** — [run #48089712196](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712196).
- PMO Snapshot Insert Integrity: **235 passed / 0 failed** — [run #48089712011](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712011).
- **Total: 1,255 passed / 0 failed.** Refreshed handover package built successfully on the same head — [run #48089712049](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48089712049).
- **Boundary:** Node/VM/mock/static validation only. Live Apps Script/Sheets concurrency and compensation remain unverified; no deployment, migration, or production data modification occurred.

## 2026-12-08 — Project Baseline create rollback after-image verification

- **Finding:** apiCreateProjectBaseline() compensated a failed baseline/audit transaction by deleting the generated Baseline_ID without verifying that the persisted row still matched the row created by that transaction. A changed same-ID row could therefore be deleted during rollback.
- **Correction:** after successful generated-ID insertion, the workflow now reads back and captures the unique persisted baseline after-image. Compensation performs a fresh unique-ID read, refuses deletion when no after-image was captured or any persisted field differs, deletes only the unchanged transaction-created row, invalidates the cache, and verifies that the ID is absent after deletion. An already-absent row is treated as no further cleanup required; ambiguous identities fail closed through the unique-read helper.
- **Regression coverage:** tests/baseline-transaction-compensation.test.js now checks after-image capture, exact field comparison, refusal on changed rows, and deletion readback verification.
- **Exact tested PR head:** 27eaf27025224b8c731236a00e7856b5c7a1241e.
- Project Controls: **779 passed / 0 failed** — [run #48092375847](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375847).
- Project Health: **242 passed / 0 failed** — [run #48092375991](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375991).
- PMO Snapshot Insert Integrity: **235 passed / 0 failed** — [run #48092375554](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375554).
- **Total: 1,256 passed / 0 failed.** The Phase 4 source handover package also rebuilt successfully — [run #48092375685](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48092375685).
- **Boundary:** Node/VM/mock/static validation only. Live Apps Script/Sheets rollback and concurrent manual-edit behavior remain unverified; no deployment, migration, or production data modification occurred.
## 2026-12-08 — Progress Log create rollback after-image verification

- **Finding:** apiSaveProgressLog() compensated a failed create/audit/progress-roll-up transaction by deleting the generated Log_ID without checking whether the persisted row still matched the record created by that transaction.
- **Correction:** after generated-ID insertion, the workflow reads back and captures the unique persisted Progress Log after-image. Compensation re-reads the row, refuses deletion when no after-image was captured or any field changed, deletes only the unchanged transaction-created row, invalidates the table cache, and verifies that the row is absent.
- **Regression coverage:** tests/progress-log-transaction-compensation.test.js now checks after-image capture, exact field comparison, changed-row refusal, and deletion readback.
- **Exact tested PR head:** 3be8bc955470d98a9ac41366d7c7ac565290116c.
- Project Controls: **780 passed / 0 failed** — [run #48093040994](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040994).
- Project Health: **242 passed / 0 failed** — [run #48093040983](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040983).
- PMO Snapshot Insert Integrity: **235 passed / 0 failed** — [run #48093040936](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040936).
- **Total: 1,257 passed / 0 failed.** The Phase 4 source handover package rebuilt successfully — [run #48093040978](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48093040978).
- **Boundary:** Node/VM/mock/static validation only. Progress Log rollback under live Apps Script/Sheets concurrency remains unverified; no deployment, migration, or production data modification occurred.
## 2026-12-08 — Progress Log and linked Activity compare-before-restore

- **Finding:** Progress Log update rollback previously rewrote the entire stale Progress Log before-image after a later audit or progress-roll-up failure. Its linked Activity rollback also restored its captured fields without checking whether those fields still contained the exact values written by the failed transaction.
- **Correction:** added restoreProgressLogIfUnchanged_(), which re-reads the unique Log_ID, verifies project ownership, and restores only fields that still equal the transaction's intended after-image; fields already at the before-image are no-ops and unexpected changes fail closed. Added restoreProgressLogActivityIfUnchanged_() with the same identity/ownership and compare-before-restore contract for the exact Activity patch applied by the Progress Log transaction. Unrelated fields are not replayed from stale snapshots.
- **Regression coverage:** VM tests prove unrelated edits survive both rollback paths and unexpected changes to transaction-owned fields are preserved while rollback refuses to overwrite them. Existing tests also cover Progress Log create after-image deletion protection.
- **Correction during validation:** an initial Project Controls run caught that the Progress Log update path had not yet been wired to its new helper. The call site was corrected, and the final exact-head run below passed.
- **Exact tested PR head:** 1dca0eea954cf7c7556f46f5614d10d1f3499bf8.
- Project Controls: **784 passed / 0 failed** — [run #48094000999](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094000999).
- Project Health: **242 passed / 0 failed** — [run #48094001083](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001083).
- PMO Snapshot Insert Integrity: **235 passed / 0 failed** — [run #48094001205](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001205).
- **Total: 1,261 passed / 0 failed.** The Phase 4 source handover package rebuilt successfully — [run #48094001029](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/48094001029).
- **Boundary:** Node/VM/mock/static validation only. Live Apps Script/Sheets concurrency and rollback behavior remain unverified; no deployment, migration, or production data modification occurred.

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
