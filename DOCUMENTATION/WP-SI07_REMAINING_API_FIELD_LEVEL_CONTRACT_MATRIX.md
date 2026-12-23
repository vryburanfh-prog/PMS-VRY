# Gantt Progress Management API Addendum — 2026-12-22

**Disposition:** User-approved bounded post-WP-SI07 source correction. This addendum records the additional Gantt progress control/API contract; it does not reinstate WP-SI08 or WP-FIN01, change the frozen schema-v7 contract, or authorize deployment/live operations.

- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **Current tested source/test head at addendum:** `34743b518cf54c51556302285333c64e102a4796`; current branch tip is `cd999486d676e66ee8b0fb54f1a0f04b61d6000a` (documentation-only; source/test blobs unchanged). PR #109 remains Draft/Open/Unmerged; `main` untouched.
- **API inventory:** 76 direct private API invocation expressions across 72 distinct dashboard methods. The new `apiUpdateChildlessModuleProgress` method has a server definition, a private dispatcher allowlist entry, and an inventory row in the matrix below. API Dispatcher Contract Regression passed **209/209** on the exact source/test head `34743b518cf54c51556302285333c64e102a4796`. The full associated CI set passed **16/16 workflow runs**, including WBS Leaf **114/114**, WBS Consumer Parity **150/150**, WP-SI01 **317/317**, and WP-SI02 **182/182**, with zero failures or skips.
- **Signature:** `apiUpdateChildlessModuleProgress(projectId, mainWbsId, updates)`.
- **Authorization and serialization:** The endpoint uses `withWbsExecutionMutationLock_` and `assertPrivilegedWbsRole_(projectId, 'edit')`, which enforces authenticated project assignment, privileged WBS role and `WBS_Structure.edit`.
- **Eligibility:** The target Module must exist in the requested active Project, be non-archived and have no active child Activities and no validated direct Tasks. The server revalidates the active hierarchy under the mutation lock; client eligibility is not trusted.
- **Accepted measurement:** Legacy-compatible and `MANUAL_PERCENT` only. Quantity, binary milestone, Level of Effort and unknown methods reject direct progress assignment. `Actual_Progress` is required and must be finite in [0,100]; optional `Planned_Progress` is also bounded to [0,100]. Manual non-zero progress requires supporting remarks/evidence notes.
- **Persistence/audit/roll-up:** Updates the existing Module progress fields and update metadata, writes a dedicated audit entry, and recalculates Project progress. Write, audit and roll-up uncertainty are surfaced; the endpoint does not silently retry or claim atomicity.
- **Response:** `{ success: true, module, rollupSummary }` on confirmed completion.
- **UI consumers:** The Gantt progress drawer dispatches Module updates to this endpoint, leaf Activity updates to `apiUpdateLeafActivityProgress`, and Task progress updates to `apiQuickUpdateGanttActivity`. Parent records with active child work and measurement-controlled records remain read-only. Individual Activity-row progress controls are removed; Task schedule bar editing remains.
- **Calculation alignment:** Both manual-weight and technical-weight persisted roll-ups preserve childless Module progress. The Gantt progress summary uses that same effective Module progress for Module-local and Project totals. Modules with active child Activities/direct Tasks remain child-derived.
- **Focused evidence:** WBS Leaf Regression 114/114, WBS Consumer Parity and WP-SI01 Consolidated Source Regression passed at `1c868966f711b882bb0b42ff26f6b2877a60da30`; API Dispatcher 209/209 and WP-SI02 Source Integrity 182/182 passed at `e37c3903aebcefe0f4acfd861dd80efea66c9778`. Latest exact-head run at `34743b5` is pending at this checkpoint.
- **Boundary:** No schema change, deployment, merge, paid service, live Apps Script/Google Sheets mutation or production acceptance. Browser, keyboard, mobile and live runtime validation remain with the user at the final validation stage.

---

# WP-SI07 authoritative continuation checkpoint — 2026-12-21 (F107 / B16.3)

**Status:** WP-SI07 remains ACTIVE, moving through final consolidation. Do not restart broad audits or create isolated findings without a demonstrable material defect.

- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; continue on this single branch.
- **Latest tested source/test head:** `ca3b80961155422a08fae626bd01d4133c938f7d`. Source correction commit `0472505eb23fb74fd680ab88e243e3cf058110c2`; focused test commit `ca3b80961155422a08fae626bd01d4133c938f7d`.
- **F107:** Gantt/Baselines loader now protects against stale Project responses, out-of-order overlapping requests and mismatched `res.project.Project_ID`; stale success/failure callbacks cannot alter the active workspace. CLOSED at source/mock level.
- **F107 exact-head CI:** 6/6 associated workflows succeeded, zero failures/skips: API Dispatcher 201/201; Progress Log Lifecycle 22/22; Weekly Report Contract 21/21; Project Controls Registry Recovery 9/9; Weekly Report Mutation Recovery 11/11.
- **B16.3 API inventory parity:** 71/71 distinct private API names invoked by `index.html` have server definitions, private allowlist entries and dedicated contract-matrix rows. The `apiDispatch` common RPC wrapper is not a 72nd business API. The three additional allowlist entries are documented import/authentication/depth compatibility routes. This closes name/definition/allowlist/matrix-row parity only; it is not a blanket certification of every nested field or runtime outcome.
- **Contract reconciliation:** the Gantt response envelope/computed fields are now recorded; active Module/Activity/Task payloads and mutation responses are reconciled in Section 19; Progress Log and Weekly Report active payloads/responses are reconciled in Section 20. Earlier generic "exact fields remain open" statements are narrowed by the B16.3 entry.
- **Known constraints:** schema v7 remains frozen at 30 tabs / 462 ordered headers. No schema change without evidence and owner approval. F27/F28 and financial/currency/EVM policy limitations remain explicit residuals; WP-SI08 and WP-FIN01 remain removed.
- **Remaining exit work:** only finish the semantic schema/header crosswalk for dynamic/compatibility adapters, inspect mutation lifecycle rows not already covered by F14–F21/F65–F107, and reconcile any genuinely unverified conditional failure/uncertain-outcome paths. Do not repeat already closed API name parity, F65–F83 read contracts, or F88–F106 mutation/session corrections.
- **Exit rule:** group related material corrections; focused tests for a demonstrated defect; relevant exact-head CI once. If a path is already reconciled, record accepted design and move on. Close WP-SI07 at source level only when remaining gates and residual risks are explicit.
- **Operational boundary:** PR #109 remains Draft/Open/Unmerged; `main` untouched. No merge, deployment, paid service, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. User-led live testing follows source-level closure.

---

## WP-SI07 consolidated continuation checkpoint — 2026-12-21

**Authoritative status:** WP-SI07 remains ACTIVE pending the bounded source-level exit assessment. This checkpoint supersedes earlier continuation notes below it where they describe F103 or earlier as the latest state.

- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; retain this single branch.
- **PR:** #109 remains Draft / Open / Unmerged. `main` remains untouched. No merge, deployment, paid service, or production operation is authorized.
- **Latest tested application source/test head:** `f90e58c2d0fad4066baa4626ce98da58aa72ffea`. Exact-head CI: 6/6 associated push/PR workflows succeeded; API Dispatcher 199/199, Progress Log Lifecycle 22/22, Project Controls Registry Recovery 9/9, Weekly Report Contract 21/21, Weekly Report Mutation Recovery 11/11. F106 source commit `b6fe2b6fa9a21713f54dab13d11c53384aaecc1c` also passed 16/16 triggered source-regression workflows. Later commits recorded documentation only; source/test blobs were verified unchanged at the branch tip `81b1bb18c03cb72458e4c7d90f3a589d3f4f505e`.
- **F104–F106:** closed at source/mock level. F104 protects User Administration list/editor reads from out-of-order responses; F105 protects session refresh against stale requests/token generations and logout; F106 invalidates bootstrap success/failure callbacks after logout, token changes or newer bootstrap.
- **B16.2:** 73 private API invocation expressions across 71 distinct dashboard methods; 71/71 have server definitions and allowlist entries. The three additional allowlist entries are documented compatibility/authentication routes. Presentation's token-scoped public deck API is separate. Schema v7 remains 30 tabs / 462 ordered headers. Literal reference screening found only the existing F27 zero-reference candidate and 33 low-occurrence headers; low counts do not prove non-use. No schema change is proposed.
- **Consolidation rule:** do not create another micro-finding or rerun broad overlapping CI merely to generate activity. Make a source change only for a demonstrable correctness, security, integrity, or contract defect. Group any related corrections, add focused regressions, and run the relevant exact-head suite once.
- **Remaining source-level gate:** reconcile the documented 71-method inventory against nested response properties and conditional failure paths where UI behavior depends on them; finish mutation persistence/audit/idempotency/uncertain-outcome checks; classify each item as verified, accepted design, residual limitation, or live-validation-only. If a method has no material nested consumer or no unresolved contract ambiguity, record that disposition instead of inventing work.
- **Known residual limitations:** F27/F28 schema questions and financial/currency/EVM policy questions remain unresolved and are not grounds for changing frozen schema v7 in this work package. WP-SI08 and WP-FIN01 remain removed.
- **Operational boundary:** Apps Script runtime, browser/accessibility/responsiveness, live Google Sheets/Drive, real identity/role behavior, concurrent users, triggers/email, backup/restore and operator acceptance remain for the user's final live validation. Source/mock CI is not operational acceptance.
- **Exit decision:** WP-SI07 may be closed at source level only after the above source gate is reconciled and residual risks are explicit. Then hand over to the user for live validation. Do not merge or deploy.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F103 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F103 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `81075b2bdbcb05330f34b1cb0c128124f7b50026`; API Dispatcher **191/191**, Progress Log Lifecycle **22/22**, Project Controls Registry Mutation Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; 6/6 associated exact-head workflows succeeded.
- **F101:** Project Controls Registry recovery regression aligned to captured Project/registry context; 7/7 exact-head workflows passed, including WP-SI02 Source Integrity 181/181.
- **F102:** Project Register save and Project archive/restore callbacks preserve switched workspaces and unsaved forms; 6/6 exact-head workflows passed.
- **F103:** User edit/create callbacks preserve a different active editor or newer Add User draft after delayed responses; 6/6 exact-head workflows passed. No backend/API/schema/data change.
- **Next:** complete remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (F102 complete)

- **Status:** WP-SI07 ACTIVE / IN PROGRESS. Findings F65–F102 are closed at source/mock level; formal WP-SI07 exit remains pending.
- **Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 Draft / Open / Unmerged; `main` untouched; no additional branch.
- **Latest exact tested source/test head:** `75361a811444870c760031543be84775896fa20c`; API Dispatcher **189/189**, Progress Log Lifecycle **22/22**, Project Controls Registry Mutation Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; 6/6 associated exact-head workflows succeeded.
- **F101:** Project Controls Registry recovery regression aligned with the captured `requestedProjectId` / `requestedRegistryKey` contract; 7/7 exact-head workflows passed, including WP-SI02 Source Integrity 181/181.
- **F102:** Project Register save and Project archive/restore callbacks capture the initiating workspace and do not reset or refresh a switched workspace; late restore-status failures do not trigger a second prompt. No backend/API/schema/data change.
- **Next:** complete remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review, and consolidated WP-SI07 source-level exit assessment.
- **Hard limits:** no feature additions; schema v7 frozen (30 tabs / 462 ordered headers); no paid services, new branches, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before user's final validation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (after F87)

- **Status:** Active; F65–F87 are closed at source/mock level. Formal WP-SI07 exit remains pending.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged.
- **Latest exact tested source/test head:** `5fdd5de464e2b55465ac398497bbf5b1ed9fd437`; API Dispatcher 158/158, 0 failed/skipped; 6/6 associated push/PR workflows succeeded.
- **F84:** weighted progress recalculation is bound to its initiating Project; stale callbacks cannot update another Project's Gantt view.
- **F85:** snapshot capture validates returned read-model scope and current workspace; pending idempotency keys are bound to their originating scope and cannot be reused in another scope while unresolved.
- **F86:** Escalations read and mutation responses echo/validate the active Project scope; save/resolve callbacks reject stale workspaces before rendering.
- **F87:** Module, Activity and Task saves preserve the new Project's unsaved form and do not show old baseline messaging or refresh the new workspace after a delayed prior-Project response.
- **Next:** continue non-digest mutation lifecycle request/response, persistence/audit, failure/uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk. Complete consolidated source-level exit review after all gaps are closed.
- **Controls:** no feature additions; schema v7 remains frozen; no paid services, new branch, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (after F86)

- **Status:** Active; F65–F86 are closed at source/mock level. Formal WP-SI07 exit remains pending.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged.
- **Latest exact tested source/test head:** `980b31ef81e8f877e7d646145db5ae44f723b7bc`; API Dispatcher 157/157, 0 failed/skipped; 6/6 associated push/PR workflows succeeded.
- **F84:** weighted progress recalculation is bound to its initiating Project; stale callbacks cannot update another Project's Gantt view.
- **F85:** snapshot capture validates returned read-model scope and current workspace; pending idempotency keys are bound to their originating scope and cannot be reused in another scope while unresolved.
- **F86:** Escalations read and mutation responses echo/validate the active Project scope; save/resolve callbacks reject stale workspaces before rendering.
- **Next:** continue non-digest mutation lifecycle request/response, persistence/audit, failure/uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk. Complete consolidated source-level exit review after all gaps are closed.
- **Controls:** no feature additions; schema v7 remains frozen; no paid services, new branch, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (after F85)

- **Status:** Active; F65–F85 are closed at source/mock level. Formal WP-SI07 exit remains pending.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged.
- **Latest exact tested source/test head:** `02f698324ed5cd8a62bc9bd000a0e54944b8a067`; API Dispatcher 154/154, 0 failed/skipped; 6/6 associated push/PR workflows succeeded.
- **F84:** weighted progress recalculation is bound to its initiating Project; stale callbacks cannot update another Project's Gantt view.
- **F85:** snapshot capture validates returned read-model scope and current workspace; pending idempotency keys are bound to their originating Project/portfolio scope and cannot be reused in another scope while unresolved.
- **Next:** continue non-digest mutation lifecycle request/response, persistence/audit, failure/uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk. Complete consolidated source-level exit review after all gaps are closed.
- **Controls:** no feature additions; schema v7 remains frozen; no paid services, new branch, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21 (after F84)

- **Status:** Active; F65–F84 are closed at source/mock level. WP-SI07 is not formally closed.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`; PR #109 Draft/open/unmerged.
- **Latest exact tested source/test head:** `9f513fea607dc17a2adc0a71f44dfb9c411e2d66`; API Dispatcher 151/151, 0 failed/skipped; 6/6 associated push/PR workflows succeeded.
- **Latest correction:** F84 binds weighted recalculation to the initiating Project, validates the existing server summary identity and numeric range, and rejects stale workspace callbacks before rendering.
- **Next:** continue remaining non-digest mutation lifecycle request/response, persistence/audit, failure/uncertain outcome, idempotency/retry and exact schema-v7 header crosswalk. Then complete consolidated source-level exit review.
- **Controls:** no feature additions; schema v7 remains frozen; no paid services, new branch, merge, deployment, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. F27/F28 and financial/currency/EVM policy limitations remain unresolved. WP-SI08 and WP-FIN01 remain removed.

---

## WP-SI07 current continuation checkpoint — 2026-12-21

- **Status:** Active; findings F65–F83 closed at source/mock level. WP-SI07 is not yet formally closed.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 remains Draft/open/unmerged. No additional development branch was created.
- **Latest application/test checkpoint:** F83 exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`; API Dispatcher 148/148, 0 failed/skipped; 7/7 associated workflows succeeded, including WP-SI02 Source Integrity.
- **Latest closed scope:** dashboard/report read contracts, Project register/snapshot/cross-module work, Client Presentation, System Readiness, Project Controls Registry, Procurement/Financial, Progress/Weekly Reports, Team Workload, Digest Trigger Status/configuration, Digest preview/ledger/manual dispatch identity.
- **Next work:** continue the remaining mutation request/response and uncertain-outcome crosswalk outside the digest family. For each endpoint, reconcile UI payload fields to backend validation, permission and Project scope; backend result to UI success/failure state; idempotency/request identity; and rollback/reconciliation behavior. Then perform the complete source-level exit-gate review and update the matrix/handoff.
- **Hard limits:** no feature additions; no schema/database changes without evidence and approval; no paid services; no merge/deployment; no live Apps Script, Google Sheets, Drive, identity, browser or email testing before the user's final validation. Do not close WP-SI07 until the source exit gate is complete. These CI results are source/mock verification only.

> **WP-SI07-F70 — Snapshot archive response, Project-scope isolation and idempotency-key preservation (2026-12-21):** The snapshot archive loader now requires explicit success, exact echoed Project scope, typed current metrics, and valid snapshot rows (including legacy blank-scope/numeric cells). It ignores late responses after the selected Project changes and displays an explicit incomplete/scope warning. Crucially, a read-only archive refresh no longer clears a pending snapshot idempotency key; only a confirmed capture mutation retires that key, preserving safe retry/replay behavior after an uncertain write. Backend snapshot calculations, permissions, API payload and schema v7 are unchanged.
>
> Source commit `16feb3e91ad6da2f565fad4587ac4ca47b1bbcd0`; regression commit `be28a70c72f5c1351eb8be338a672a60fc71a562`. Exact test-head CI: six successful workflows — push API Dispatcher `50717168776`, push Progress Log Lifecycle `50717168770`; pull_request Weekly Report Contract `50717174897`, Progress Log Lifecycle `50717174850`, Project Controls Registry Mutation Recovery `50717175135`, Weekly Report Mutation Recovery `50717174865`. API Dispatcher log confirms **120/120 passed, 0 failed, 0 skipped**, including both F70 tests. F70 is closed at source level only; no live Apps Script/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F69 — Project Register response contract and archive-filter consistency (2026-12-21):** The Project Register loader now validates explicit success, exact archive-filter echo, unique Project identities, nullable computed progress, progress-quality state and required display fields. The archive checkbox refreshes both Portfolio and Project Register when the Register view is active. If a Register request is already in flight, a pending refresh is retained in shared application state; after the earlier request completes, the latest archive filter is re-read and fetched. Stale/malformed responses are not rendered. Backend calculations, permissions, API payload and schema are unchanged.
>
> Source commit `715378cba2861822e4b0ffbb03d54c567c483272`; final regression commit `e7f7f128226ababb1c0b93718a3c78541d291690`. Exact test-head CI: six successful workflows — push API Dispatcher `50716811765`, push Progress Log Lifecycle `50716811792`; pull_request Progress Log Lifecycle `50716817568`, Weekly Report Contract `50716817597`, Project Controls Registry Mutation Recovery `50716817573`, Weekly Report Mutation Recovery `50716817530`. API Dispatcher job log confirms **118/118 passed, 0 failed, 0 skipped**, including both F69 tests. F69 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F68 — Portfolio response contract and refresh-order protection (2026-12-21):** The Portfolio loader now validates explicit success, unique typed Project rows, nullable planned/actual progress, quality/unavailable state, typed filter options, and KPI/count consistency before replacing current dashboard data. A monotonically increasing request sequence ensures that an older refresh cannot overwrite a newer request. Malformed/current failures clear stale Portfolio data and show an explicit unavailable state. Backend calculations, permission rules, response payload, schema and stored data are unchanged.
>
> Source commit `2de0f2b42b214536f1ff1f071eae9419d542fbbb`; final regression commit `127115608a5f8cd7f198b913aca350e0ff3ec60a`. The first test attempt exposed a test-only cross-VM deep-equality assertion; it was corrected to assert the filter value directly, with no product-code change. Final exact test-head CI: six successful workflows — push API Dispatcher `50716381033`, push Progress Log Lifecycle `50716381024`; pull_request Project Controls Registry `50716387028`, Progress Log Lifecycle `50716387078`, Weekly Report Contract `50716387031`, Weekly Report Mutation Recovery `50716387021`. API Dispatcher job log confirms **116/116 passed, 0 failed, 0 skipped**, including both F68 tests. F68 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F67 — Escalations response contract and Project-workspace race protection (2026-12-21):** The Escalations loader now requires `success === true`, validates escalation identities/scope/link counts, candidate projection types and count consistency (total/open/critical-high/suggested), and ignores late success/failure callbacks after the selected Project changes. Malformed current responses display an explicit warning rather than rendering unverified records. The backend lock, permissions, portfolio/Project scope rules, candidate generation and schema remain unchanged.
>
> Source commit `f159823b750d48e5d29b83509b94e6a4c1c5b049`; regression commit `542a62a07b4f99bead61918f1f301eabcc3b7206`. Exact test-head CI: six successful workflows — push API Dispatcher `50716079892`, push Progress Log Lifecycle `50716079860`; pull_request Progress Log Lifecycle `50716082534`, Weekly Report Mutation Recovery `50716082550`, Weekly Report Contract `50716082571`, Project Controls Registry Mutation Recovery `50716082609`. API Dispatcher job log confirms the focused WP-SI07 suite **114/114 passed, 0 failed, 0 skipped**, including both F67 tests. F67 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.
> **WP-SI07-F66 — Executive Dashboard response contract and workspace-scope isolation (2026-12-21):** The Executive Dashboard loader now requires an explicit successful response and validates the complete typed envelope: unique project rows and nullable financial/progress values, overallocated-person records, audit-log records, report text, module-visibility flags, and summary counts/totals with cross-field count consistency. The returned `activeProjectId` must match the requested Project, or the backend's first visible Project when the request is portfolio-wide. The loader captures the requested Project before dispatch, ignores late success/failure callbacks after the selected Project changes, clears stale cached data before loading, and shows a clear warning for malformed or mismatched responses. Backend calculations, permissions, API payload, schema v7 and data remain unchanged.
>
> Source commit `d9b2989b60ce6fa6cca4770c58c706c14e9098e0`; focused regression commit `b350909966042a598916ccff5017243d42126ab6`. Exact test-head CI: six successful workflows — push API Dispatcher `50715889106`, push Progress Log Lifecycle `50715889056`; pull_request Project Controls Registry `50715893668`, Weekly Report Mutation Recovery `50715893766`, Progress Log Lifecycle `50715893658`, Weekly Report Contract `50715893693`. API Dispatcher log confirms the focused WP-SI07 suite **112/112 passed, 0 failed, 0 skipped**, including both F66 tests. F66 is closed at source level only. No live Apps Script/browser/Sheets/Drive/identity/production acceptance is implied.
> **LATEST SOURCE / CI REVALIDATION — 2026-12-20:** The final F32 source refinement is commit `eccf4dc84b4389e88c5533055ea6a18ea9b8f02a`. All 17 push-triggered workflows for that exact source commit completed successfully (**17/17 success, 0 failed**). WP-SI01 consolidated regression run `50644999034` passed **299/299 tests**; API Dispatcher Contract Regression also passed. This revalidation includes the authentication-table preparation stage tracking and moves it after target validation in update/delete flows. Static JavaScript parsing again passed for `Code.gs`, `index.html` (template expression substituted for parsing only), and the focused test file. No live Apps Script/browser/Sheets/identity/production validation was performed.
>
> **AUTHORITATIVE WP-SI07 UPDATE — 2026-12-20:** Owner approved SI07-F32. It is now IMPLEMENTED in `Code.gs`, `index.html`, and `tests/user_admin_mutation_integrity.test.js`. All five user-administration mutation families (create, update, activate/deactivate, delete, password reset) track ordered write stages under the existing script lock. A failure before any write is returned as `outcome: rejected`; a failure after writes begin returns `success:false`, `partialFailure:true`, `outcome:'uncertain'`, target User_ID, completed stages, failed stage and whether the existing Audit_Logs partial-failure entry was written. No new sheet/header/schema was added.
>
> The UI now refreshes the user list and directs the operator to inspect Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs before retrying an uncertain operation. Password-reset failures explicitly warn not to share the temporary password until a later verified reset. Delete records intent and completion as separate audit actions. **This is not atomicity or guaranteed rollback:** automatic compensation was not added because cross-tab operations and credential/session side effects are not proven safely reversible. Partial outcomes are journaled where possible and require deliberate inspection/reconciliation; if audit writing also fails, the response marks `journaled:false`.
>
> **Verification:** all 6 `.gs` files, the templated inline script in `index.html` (after substituting its Apps Script template expression for syntax-only parsing), and `Presentation.html` passed static JavaScript parsing. The focused user-admin test file has 14 tests. Latest WP-SI01 consolidated regression: **299/299 passed, 0 failed** (workflow run 50644569690); latest test commit `4161dda9d27b42e9ce2de3859d4bb3c7f8392e80` had **5/5 triggered workflows successful**. API Dispatcher Contract Regression also passed on the unchanged application-source version. These are source/mock CI checks only, not Apps Script runtime, browser, live Sheets/Drive, identity or production acceptance.
>
> WP-SI07 remains ACTIVE / IN PROGRESS for the remaining nested API response/schema-field crosswalk and source-level exit review. After source-level closure, hand over to the user for live validation. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy questions remain unresolved limitations.

> **AUTHORITATIVE CONTINUATION CHECKPOINT — 2026-12-20 (supersedes older checkpoint values below):** Repository `vryburanfh-prog/PMS-VRY`; only development branch `pms-modernization/workspace-actions-and-compact-forms`; branch HEAD at checkpoint `07106cef4798624ee949c0fe358067182aa43ff2`; `main` remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7` (2,733 commits ahead / 0 behind); PR #109 remains Draft / open / unmerged. The exact application-source and focused-test blobs on this documentation head are byte-identical to tested source/test commit `bda0903bb1b2b6b35346213b53838af1db79454a`. That source/test commit completed **15/15 push-triggered GitHub Actions workflows successfully**. Source/test checkpoint only; this is not Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance.
>
> **API inventory revalidated against all eight current .gs/.html source files:** 75 direct private API invocation expressions across 71 distinct dashboard API methods; all 71 have server definitions and are in `PMS_API_ALLOWLIST_`. The three additional allowlist entries without dashboard callers are `apiImportDatabaseFromGoogleSheet` (approved compatibility alias), `apiSaveProjectWbsDepth` (fixed-depth compatibility endpoint), and `apiLoginWithGoogleCredential` (separate authentication route). The dispatcher itself is not counted as a private business API. No frontend-to-server definition or allowlist gap was found.
>
> **Programme owner direction remains binding:** WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap; older mentions are historical audit records only and must not be treated as deferred, planned, or restartable work. F27/F28 and the financial/currency/EVM policy questions formerly associated with F02/F03 remain unresolved limitations; removing WP-FIN01 does not resolve them. Complete nested response/schema-field reconciliation and the WP-SI07 source-level exit review. After source-level closure, hand over to the user for live testing and validation. Do not perform live Sheets/Drive, deployment, browser, identity, or production acceptance.
>
> **Controls:** zero-cost only; no branch creation, merge, deployment, paid service, main modification, live data mutation, destructive test, or operational acceptance. Preserve schema v7 (30 tabs / 462 ordered headers), IDs, current API contracts and the approved Project → Module → Activity → Task hierarchy unless a separately evidenced and owner-approved correction is required.

# WP-SI07 — Remaining API Field-Level Contract Matrix

**Status:** IN PROGRESS — tranche A read contracts and tranche B1/B2 mutation/API inventory reviewed; exact response-field and final UI-to-schema reconciliation remain open  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 — Draft / Open / Unmerged  
**Source baseline reviewed:** application source at `065ed6cdb043b1cfd42467b1aa90f03b3d58edb0`; later commits in this matrix tranche are documentation-only  
**Scope:** Source-only review. No runtime, browser, live spreadsheet, or production behavior is inferred.

## 1. Owner decision — dormant API lifecycle (approved 2026-12-20)

The programme owner approved retaining both unreferenced allowlisted APIs as guarded, non-UI compatibility endpoints:

- `apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId)`: retain as a compatibility alias to `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)`; do not add a separate import workflow or frontend invocation.
- `apiSaveProjectWbsDepth(projectId, depth)`: retain as a guarded fixed-depth compatibility response; do not expose in the frontend or treat it as a supported variable-depth configuration.

Neither endpoint is to be removed or formally deprecated in this work package. Any future removal/deprecation requires a separate owner decision and compatibility impact review.

## 2. Contract interpretation rules

- “Required” below means the source explicitly rejects an absent/blank value or requires it for a valid lookup. “Optional” means source supplies a default or permits an empty value.
- Permission checks are server-side and remain authoritative; client visibility is not an authorization boundary.
- Read APIs listed here do not imply that all underlying source columns are mandatory. The canonical required/ordered headers remain governed by the schema contract and source-specific validators.
- Error behavior is reported only where directly visible in the reviewed method. Many methods throw errors through shared permission, table-read, or validation helpers; exact serialized client envelopes must be verified in the dispatcher/frontend path.
- Date values read from Sheets may be normalized by shared helpers. No API-specific date format is asserted unless the method itself validates or formats it.

## 3. Read-only and reporting API matrix — tranche A

| API | Request contract | Permission / scope | Source tables / data domains | Response contract evidenced in source |
|---|---|---|---|---|
| `apiGetProjectReferenceNames(projectId)` | Required nonblank project ID (trimmed). | Authenticated user; project assignment; composite `WBS_Schedule` and `Team_Workload` source permissions. | Projects, Module, Activity, Task, Team_Workload. | `{success:true, projectId, project, mainWbs, subWbs, activities, employees}`. Five lookup maps retain their existing keys/labels; archived WBS rows excluded. UI verifies success, exact requested/current Project identity and map shapes before caching. |
| `apiGetProjectEmployeeDirectory(projectId)` | Required nonblank project ID. | `Team_Workload.view` for project. | Team_Workload. | `{success, employees[]}`; employee entries expose `name`, `employeeId`, `position`. Excludes Cancelled, Released, Inactive assignments; deduplicates by case-insensitive name. |
| `apiGetProjectModuleReportData(projectId,moduleKey)` | Project ID and module key required by lookup/permission path. Module key must match supported report module map; unsupported key throws. | Per-module view permission; Project Progress additionally requires `WBS_Schedule.view`. | Progress, Milestones, Deliverables, Permits, Risks, Issues, Repository, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics, Financial_Monitoring; Projects lookup. | `{success, project:{id,name}, module, generatedAt, currentProgress, records[]}`. Team Workload is scoped by `Assigned_Project_ID`; other listed domains use `Project_ID`. F72 export consumer validates exact Project/module identity, metadata/record types and Project Progress nullable-quality semantics before printing. |
| `apiGetProcurementFinancialData(projectId)` | Required Project ID. | Both `Procurement_Logistics.view` and `Financial_Monitoring.view`; shared Phase 10 lock. | Procurement_Logistics, Financial_Monitoring, Module. | `{success, projectId, procurementItems[], financialItems[], mainWbs[], summary, schemaCompatibility, schemaDiagnostics, permissions}`. F76 validates exact Project scope, record ownership, summary/committed availability, schema metadata/diagnostics and permission booleans before rendering; stale callbacks are ignored. |
| `apiGetSystemReadinessStatus(activeProjectId)` | Optional Project ID; blank means global management context. | Privileged management role plus `Projects.view`; supplied Project ID is assignment-scoped. | Read-only spreadsheet metadata, canonical schema-v8 manifest/validator, sheet inventory and first-row headers; current-user-visible project triggers. | `{success, spreadsheetName, spreadsheetId, userEmail, role, isGlobalViewer, assignedProjectsCount, totalSheetsInWorkbook, schemaVersion, totalSchemaTabs, schemaValid, missingCriticalTabs, missingRequiredTabNames[], missingOptionalTabs, missingOptionalTabNames[], headerIssueTabs, headerMismatchDetails[], duplicateHeaderDetails[], blankHeaderDetails[], extraWorkbookTabs, extraWorkbookTabNames[], activeProjectTriggers:number|null, triggerCheckAvailable, tabChecks[]}`. Each tab check includes key, tabName, label, critical, present, headersMatch. WP-CR03 validates count/name/schema/header cross-field consistency; trigger count is null when unavailable and is limited to the current user's visible triggers. Stale Project/request callbacks are ignored. See `WP-CR03_FRONTEND_BACKEND_API_CONTRACT_RECONCILIATION.md`. |
| `apiGetPresentationScopeOptions(projectId)` | Required project ID. | Privileged management role, `Projects.view`, `Client_Presentation_Export.view`, composite WBS_Schedule / Permits / Milestones / Deliverables / Risks. | Projects, Module, Activity, Task, Permits, Milestones, Risks; Client_Presentations sheet is ensured by source. | `{success, projectId, mainWbs[], subWbs[], progressSummary, counts, decks[]}`; WBS options include IDs, parent IDs where applicable, names, status, actual/planned progress and assigned project weight. F73 adds the Project scope echo and validates the complete typed response and stale-request sequence in the Client Deck UI. Progress availability is explicit. |
| `apiGetUsersList()` | No payload. | `Users_Admin.view`. | Users, Auth_Credentials, Project_Assignments. | `{success, users[], actor}`; user projection includes User_ID, Email, Full_Name, Role_Name, Position, Department, Department_Or_Team, Assigned_Project_IDs, Has_Password_Login, Is_Active, Created_At, Updated_At. Password/credential material is not returned. |
| `apiGetProjectOverviewData(projectId)` | Project ID required by permission and record lookup. | `Projects.view` plus composite WBS_Schedule, Deliverables, Risks, Issues, Milestones, Weekly_Reports. | Projects, Module, Activity, Task, Deliverables, Risks, Issues, Milestones, Weekly_Reports and progress projection inputs. | `{success, project, mainWbs[], subWbs[], activities[], orphanTaskCount, orphanTaskIds[], orphanTasks[], deliverables:{total,pending,statuses}, milestoneSummary:{total,achieved,delayed,ongoing}, risks:{open,statuses}, issues:{open,statuses}, deliverableRecords[], riskRecords[], issueRecords[], currentReportingWeek, weeklyNarratives[]}`. F65 validates the typed envelope and exact returned Project_ID, and ignores stale callbacks after Project changes. |
| `apiGetPortfolioData(filters)` | Optional object; `includeArchived` defaults false. | `Portfolio.view`; composite WBS_Schedule, Milestones, Risks, Issues, Deliverables, Permits, Approvals, Team_Workload. Archived inclusion is restricted to privileged project roles. Financial/procurement content is conditional on corresponding view permission. | Projects, Project_Assignments (admin path), Milestones, Risks, Issues, Deliverables, Permits, Approvals, Team_Workload, conditional Financial_Monitoring and Procurement_Logistics. | `{success, projects[], filterOptions:{managers[],clients[]}, kpis}`. Project rows carry effective planned/actual progress, roll-up basis and VALID/DEGRADED/UNAVAILABLE quality with reason; KPI fields include project/status/ahead-behind/unavailable counts, average progress, delayed milestones, critical risks, open issues and pending deliverables. F68 UI validates row identity/typing, filter arrays and KPI consistency; latest-request sequence rejects stale refreshes. |
| `apiGetProjectRegisterData(filters)` | Optional object; `includeArchived` interpreted as a sheet flag and defaults false. | Project Register page access; non-admin rows restricted to assigned project IDs; WBS projection attempted only with WBS view permission. | Projects, Module, Activity, Task. | `{success, projects[], includeArchived}`. Each Project row includes server-computed effective planned/actual progress (nullable), `Progress_Data_Quality` (`VALID`, `DEGRADED`, `UNAVAILABLE`, `PERMISSION_DENIED`), unavailable reason, normalized progress method and roll-up basis. F69 validates the filter echo and row types; active Register archive-filter changes queue/reissue the latest request rather than rendering a stale response. |
| `apiGetExecutiveDashboardData(activeProjectId)` | Optional project ID; blank means accessible portfolio. | `Projects.view` plus composite Team_Workload, Progress, Weekly_Reports, WBS_Schedule; financial/procurement aggregates conditional on those permissions. | Projects, Module, Activity, Task, Team_Workload, Progress_Updates, Weekly_Reports, conditional Financial_Monitoring and Procurement_Logistics. | `{success, activeProjectId, projectRows[], overallocatedPeople[], auditLogs[], reportText, moduleVisibility, summary}`. Project rows expose identity/name/status, permission-gated nullable budget/committed/actual/variance/burn/procurement values, progress log/report counts, nullable planned/actual progress, quality/unavailable reason, roll-up basis and overallocated-resource count. Overallocated people expose name, total percentage and Project IDs. Audit rows are Administrator-only. Summary contains visible-project, financial, over-allocation and audit counts/totals. F66 UI requires explicit success, typed envelope, unique project IDs, count consistency and requested/portfolio active-scope match; stale callbacks are ignored. |
| `apiGetRoleAccessAdminData(projectId)` | Optional project ID; blank means global context. | `Projects.view`; administrative detail returned only when phase-specific admin context is true. | Roles, Users (sensitive password/secret/token/hash keys stripped). | `{success, isAdmin, currentUser, currentRole, rolePermissions, userAssignments}`; non-admin receives empty rolePermissions and userAssignments. |
| `apiGetAlertThresholdsData(activeProjectId,options)` | Optional project ID; optional `maxAllocPct` default 100, minimum effective value 1; optional `budgetWarnPct` default 85, minimum effective value 1. Values are numeric-coerced. | Privileged management role; `Projects.view`; composite Team_Workload, Financial_Monitoring, Procurement_Logistics. | Projects, Team_Workload, Financial_Monitoring, Procurement_Logistics. | `{success, activeProjectId, thresholds:{maxAllocPct,budgetWarnPct}, alerts[], counts}`; counts include total/high/medium and operational availability/count indicators. UI validates explicit success, exact active Project identity, typed thresholds/alerts/counts and digest; stale Project responses are ignored. |
| `apiGetScheduleRiskData(activeProjectId,options)` | Optional project ID; optional `lookaheadDays`, numeric-coerced and clamped to 1–90, default 7. | Privileged management role; `Projects.view`; composite WBS_Schedule, Milestones, Deliverables, Permits. | Projects, Activity, Task, Milestones, Deliverables, Permits. | `{success, activeProjectId, lookaheadDays, items[], counts:{total,overdue,dueSoon}, digestText}`. Date window is based on script timezone and formatted local calendar date. UI validates explicit success, exact Project and lookahead identity, typed items/counts and digest; stale-scope responses are ignored. |
| `apiGetCrossModuleWorkData(activeProjectId,options)` | Optional project ID; optional `lookaheadDays`, numeric-coerced and clamped to 1–90, default 7. | Privileged management role; `Projects.view`; composite WBS_Schedule, Milestones, Deliverables, Permits. | Projects, Activity, Task, Milestones, Deliverables, Permits. | `{success, activeProjectId, lookaheadDays, items[], counts:{total,overdue,dueSoon,done}}`. Item projections normalize source-specific dates, owners, progress and status fields. F71 UI validates exact Project/lookahead scope, typed item projections and count reconciliation; overlapping/stale callbacks are rejected. |
| `apiGetSnapshotsAndTemplatesData(activeProjectId)` | Optional project ID; blank means portfolio view constrained to caller visibility. | Privileged management role; `Projects.view`; current metrics helper enforces downstream source permissions. | Projects, PMO_Snapshots plus Executive Dashboard, alert, schedule-risk and escalation source domains used by current metric calculation. | `{success, activeProjectId, current:{totalBudget,totalCommitted,totalActual,budgetVariance,openEscalations,overdueItems,highAlerts}, snapshots[]}`; snapshots filtered by caller visibility and limited to latest 30. F70 validates exact scope/current metrics/snapshot rows, ignores stale Project callbacks, and preserves pending idempotency keys across GET refreshes. Legacy blank-scope snapshots remain compatible. |
| `apiGetEscalationsData(activeProjectId)` | Optional project ID; blank means permitted portfolio scope. | Lock-protected read wrapper; inner reader applies escalation scope/role permissions. | Escalations, Escalation_Project_Links, Projects (for scope/link validation and projection), plus alert/schedule-risk sources for candidates. | `{success, escalations[], candidates[], counts:{total,open,criticalOrHigh,suggested}}`. Escalation rows expose normalized `Scope_Type`, `Linked_Project_IDs`, `Linked_Project_Count`, and portfolio `Can_Manage`; candidates expose Project scope, source, severity, title and notes. Candidate list is capped at 15 while `counts.suggested` is the full candidate count. F67 UI validates identity/scope/link/count consistency and ignores stale Project callbacks. |
| `apiGetGanttAndBaselines(projectId)` | Required project ID. | `Gantt_Chart.view`; project existence check. | Projects, Module, Activity, Task, Baselines and progress projection inputs. | Returns `{success, project, mainWbs[], subWbs[], activities[], progressIntegrity:{orphanTaskCount,orphanTasks[]}, orphanTaskCount, orphanTaskIds[], orphanTasks[], dependencies[], dependencyIntegrity:{issueCount,conflictCount,diagnostics[],readOnly}, baselines[], canEdit, canManageControls, canApprove}`. Project includes normalized progress method/roll-up basis, nullable overall planned/actual progress, quality and unavailable reason; Module/Activity rows include effective weight basis, nullable/effective progress and assigned Project weight; Task rows include normalized predecessor/type/lag and dependency-integrity fields. F107 adds current-request and exact Project-response validation before state replacement. |
| `apiGetProjectWbsAndSchedule(projectId)` | Required project ID. | `WBS_Schedule.view`; project existence check. | Projects, Module, Activity, Task, Schedule_Dependencies, progress projection inputs. | WBS/schedule projection, dependencies, `dependencyIntegrity:{issueCount,conflictCount,diagnostics,readOnly:true}`, orphan-chain diagnostics, `wbsHierarchyDepth:2`, and capability flags. |
| `apiGetProgressAndWeeklyReports(projectId)` | Required project ID. | `Progress.view`; composite WBS_Schedule. Weekly Reports returned only if caller also has Weekly_Reports.view. Team Member progress logs are restricted to own submitter identity. | Progress_Updates, Weekly_Reports (conditional), Module, Activity, Task for reference/progress projections. | Progress logs plus WBS measurement projections; `mainWbs[]` and `subWbs[]` include measurement method plus effective actual/planned percentages; `allActivities[]` includes effective actual/planned percentages and orphan status. `permissions` includes `wbsStructureEdit`, `wbsScheduleEdit`, and `wbsPrivileged` alongside Progress/Weekly capabilities; weeklyReports may be empty when not authorized. Log records omit internal `_rowIndex`; sorted newest-first. F77 validates Project-bound log/report IDs, progress availability, hierarchy/task projections and permission consistency before state replacement; stale requests are ignored. |

## 4. Shared validation and failure contract observations

- Project identifiers are generally converted to trimmed strings before lookup. A blank ID is explicitly rejected by methods that require a single-project scope; portfolio-capable methods accept blank to mean the caller's permitted portfolio.
- `includeArchived` is a boolean-like sheet flag, not an unrestricted truthy string. Archived data access is role-restricted.
- `lookaheadDays` is clamped to 1–90; alert thresholds are numeric-coerced and have a minimum effective value of 1.
- Read methods use server-side permission helpers and composite-source permission checks. A view permission on one module does not automatically grant access to its joined source domains.
- Methods may throw on authentication, permission, missing project, invalid module key, or unavailable schema. The exact public dispatcher failure serialization is shared infrastructure and is not normalized by every method individually.
- These read APIs do not mutate business rows. Some setup/readiness methods may inspect metadata or ensure a presentation-support sheet; that distinction must be retained in operational acceptance.

## 5. Remaining field-level work — updated after F65–F83

This matrix is still not a WP-SI07 closure declaration. F65–F83 have closed additional high-use read/report and digest response contracts at source/mock level, but the complete 71-method nested request/response and mutation lifecycle crosswalk remains open.

1. Finish nested response and consumer-property evidence for every remaining private API method in Section 8 that is not already covered by an explicit finding/closure. The recently closed tranche includes Project Overview, Executive Dashboard, Escalations, Portfolio, Project Register, Snapshot Archive, Cross-Module Work, Project Module Reports, Client Presentation scope options, System Readiness, Project Controls Registry reads, Procurement/Financial reads, Progress/Weekly Reports, Team Workload, Digest Trigger Status/configuration, Unified Digest preview, Dispatch Ledger reads and manual digest dispatch identity. WBS/Schedule and Gantt/Baselines consumer parity remains closed in B39.
2. Complete the remaining mutation request/response lifecycle crosswalk: exact form payload, server allowlist/normalization, permission and Project ownership, storage/header mapping, returned mutation identity, refresh outcome, uncertain/partial-write classification, retry/idempotency and audit behavior. Earlier B1/B2/B4–B11 sections are historical/partial source checkpoints; use the current branch source, not those checkpoints alone.
3. Reconcile every API read/write field against the exact ordered schema-v7 headers. Classify canonical persisted, optional, server-derived, legacy alias, compatibility-only and non-persisted fields. Preserve the evidence/approval rule for any schema change.
4. Complete conditional success/failure handling and error-callback review for each API family. Apps Script exceptions use the failure callback; do not invent a universal JSON error envelope.
5. Add focused tests only for demonstrated source gaps. No feature additions, schema expansion or policy changes merely to make the matrix appear complete.

## 6. Validation boundary and work-package status

All statements above are based on source inspection and source/mock CI on the development branch. They are not evidence of Apps Script runtime behavior, live Google Sheets headers/data, browser rendering, real identity/role enforcement, concurrent users, triggers, email delivery, Drive restore, or production acceptance.

WP-SI07 remains **IN PROGRESS** after F65–F83. Those findings close specific source/mock contracts, not the complete work package. Remaining exit gates are the full 71-method nested request/response inventory, remaining mutation lifecycle and uncertain-outcome crosswalk, exact ordered schema-v7 mapping, conditional failure-callback reconciliation, exact-head regression reconciliation and final residual-risk disposition. WP-SI08 and WP-FIN01 are retired and are not active or deferred replacement work packages. F27/F28 and financial/currency/EVM policy matters remain explicit out-of-scope residual limitations; do not reopen them as replacement work packages. No merge, deployment, live spreadsheet/Drive operation or paid service is authorized by this document.


## 7. Mutation API contract matrix — tranche B1 (source-verified subset)

**Review checkpoint:** `Code.gs` blob `a56d05a590bde9d94fbb217e6f223a7a4801dcac` on the active branch. This tranche records only request keys, validation, scope and persistence behavior directly confirmed in the inspected function bodies. It is not the complete field-to-header reconciliation.

| API / operation | Request fields and validation evidenced | Authorization / scope | Persistence and response behavior evidenced |
|---|---|---|---|
| `apiCreateUser(userPayload)` | Object payload. Required: `fullName`, supported `roleName`, and either valid `email` or complete password-login pair `username` + `initialPassword`. Username 3–64 chars using lowercase letters/digits/dot/underscore/hyphen; temporary password minimum 12 chars. Email max 254, full name max 150, role max 80. Optional: `department`, `position`, `assignedProjectIds[]`. Password login is prohibited for Administrator. | `Users_Admin.create`; only Administrator may create another Administrator. | Validates project IDs before first user write; checks duplicate email/username. Creates Users row and, when requested, credential/assignment records. Wrapper uses the shared bounded mutation lock. |
| `apiUpdateUser(userId,payload)` | Required `userId`; payload supports `email`, `fullName`, `roleName`, `department`, `position`, `assignedProjectIds[]`; omitted values preserve existing values. Email syntax and supported role validated; full name required; assignment IDs must exist. | Administrator only. | Updates Users fields and related active credential state where role changes require it. Self-change restrictions protect the signed-in Administrator's role/email. Wrapper uses shared mutation lock. |
| `apiCreateProject(payload)` | Required `Project_Name`. Optional/normalized fields evidenced: `Project_ID`, `Client`, `Project_Description`, `Project_Category`, `Project_Manager`, `Project_Team`, `Project_Location`, `Contract_Value`, `Approved_Budget`, `Currency`, contract/actual/forecast date fields, `Progress_Method`, `Rollup_Weight_Basis`, `WBS_Hierarchy_Depth`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Project_Status`, `Project_Health`, `Priority`, `Remarks`. Progress overrides are rejected; progress method/rollup basis are validated. Hierarchy depth is clamped to 1–3 in this creation path. | `Projects.create`; non-default progress method/rollup policy additionally requires `WBS_Schedule.edit`. | Generates Project_ID if absent; rejects duplicate ID; creates initial assignment for actor. Full write/rollback and returned object require continuation of the function body before declaring a complete contract. |
| `apiUpdateProject(projectId,updates,reason)` | Required project ID. Only allowlisted fields accepted: project name/client/description/category/manager/team/location, contract value/budget/currency, contract/actual/forecast dates, progress method, rollup basis, status/health/priority/remarks. Other keys are discarded. Project progress overrides are rejected. | `Projects.edit`; changing progress method or rollup basis additionally requires `WBS_Schedule.approve`. | Re-reads project; normalizes progress policy and removes unchanged policy fields from patch; attempts partial-failure audit if Project row write throws. Wrapper/remaining transaction stages need full trace before complete outcome classification. |
| `apiSaveMainWbs(payload)` / `apiSaveMainWbsLocked_(payload)` | Required `Project_ID` and nonblank `Module_Name`; optional existing `Main_WBS_ID`; code uses `WBS_Code` or ID fallback, sequence, description, module description, dates, durations, weight and progress-related fields. Date pairs and non-negative durations are validated; progress inputs are validated. Duplicate active Module code within project is rejected. | Privileged WBS role; existing record must belong to the supplied project. Changing WBS weight additionally requires `WBS_Schedule.approve`. | Preserves fields not exposed by current edit form; generates MOD ID for create. Wrapper uses shared mutation lock. The active Module form payload and response `{success,mainWbs,rollSummary,baselineCapture}` are reconciled in Section 19; non-form fields are server-preserved/derived and are not client-writable. |
| `apiSaveSubWbs(payload)` / `apiSaveSubWbsLocked_(payload)` | Requires object payload and project/activity identity; optional existing `Sub_WBS_ID`, optional parent `Parent_Main_WBS_ID`, sequence, descriptions, dates/durations, weight and progress inputs. Reparenting and weight changes are detected; schedule date pairs/durations and progress inputs are validated in the continuation of the method. | Privileged WBS role; existing row ownership checked. Reparent and weight changes require `WBS_Schedule.approve`. | Preserves execution state across parent changes and uses shared mutation lock. The active Activity form payload, conditional leaf-only progress fields and response `{success,subWbs,rollSummary,reparentedTaskCount,baselineCapture}` are reconciled in Section 19; hidden/legacy fields remain server-managed. |
| `apiSaveActivity(payload)` / `apiSaveActivityLocked_(payload)` | Requires `Project_ID`, nonblank `Activity_Name` and a Module parent (`Main_WBS_ID`). Optional Activity parent `Sub_WBS_ID` must belong to the same project and selected Module. Schedule dates/durations and progress input are validated. | Privileged WBS role; parent records are checked for project ownership; archived parent Module/Activity cannot receive a Task. | This endpoint persists Task-level schedule records in the existing Activities table. The source naming/schema mapping remains legacy internally; UI terminology is Task. The active Task form payload and response `{success,activity,rollSummary,baselineCapture}` are reconciled in Section 19; nested `Dependency_Relation` is normalized into the Dependencies table, not stored as a nested Activities field. |
| `apiCreateProjectBaseline(projectId,baselineName,remarks)` | Required project ID. Optional baseline name defaults to revision label; remarks optional. Captures project progress policy, project schedule, Module/Activity/Task rows and active dependencies in a versioned JSON snapshot. | `WBS_Schedule.approve`; project must exist. | Revision number is max existing revision + 1; creates Baseline_ID; writes baseline then audit. Tracks insert/audit stages and emits partial-failure audit on error. No blind retry. |
| `apiSaveProgressLog(projectId,payload,applyToSchedule)` | Required project ID. Source confirms `Log_ID`, `Log_Date`, `Quantity_Accomplished`, `Reported_Progress_Pct`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID` inputs. Log date defaults to script-local current date; reported percent is clamped 0–100. Activity-only logs are permitted only when selected Activity has no active Tasks. Reviewed logs are immutable; correction requires a new log. | `Progress.create` or `Progress.edit`; Team Member editing is restricted to own submitted logs. All callers are subject to project and WBS-parent ownership checks. | Save forces Submitted governance; schedule application is not performed at save. Wrapper uses shared mutation lock. The active Progress Log payload and `{success,log,rollupSummary}` response are reconciled in Section 20; schedule application remains a separate review operation. |
| `apiReviewProgressLog(projectId,logId,decision,applyToSchedule)` | Required project ID and Log_ID; decision exactly `Approved` or `Rejected`. Only Submitted logs can be reviewed. An applied log cannot be rejected. | `Progress.approve`; log must belong to project. | Writes review state and primary audit with partial-failure journaling. Approved logs may be applied to execution only when explicitly requested; application failure is audited separately. |
| `apiSaveWeeklyReport(projectId,payload)` | Required project ID, `Reporting_Week`, and `Reporting_Period`; reporting period validated. Optional `Report_ID`, `Corrects_Report_ID`, `Main_WBS_ID` and normalized report fields. A correction must reference an existing Voided report in same project; self-correction rejected. Approved and Voided reports are immutable. | `Weekly_Reports.create/edit` plus `WBS_Schedule.view`; referenced WBS parent must belong to project. | Uses normalized Weekly Report record, retention headers, current WBS progress projection and shared script-lock boundary. Partial-failure stages are journaled; The active Weekly Report payload and `{success,report}` response are reconciled in Section 20; normalized, server-derived, retention and lifecycle fields remain server-managed. |
| `apiVoidWeeklyReport(projectId,reportId,reason)` | Required project ID, Report_ID and nonblank reason; reason max 2,000 chars. Draft cannot be voided (delete instead); already Voided rejected. | `Weekly_Reports.delete`; report must belong to project. | Sets Voided status, timestamp, actor and reason; retains record; audits mutation and journals partial failure. |

### Tranche B1 exclusions and next checks

- This is a verified subset, not a claim that all mutation endpoints or all request fields are complete.
- Internal legacy table identifiers (`Main_WBS`, `Sub_WBS`, `Activities`) are recorded only where needed to explain current source mapping. The approved user-facing hierarchy remains Project → Module → Activity → Task.
- Exact canonical ordered headers must be cross-checked against `DatabaseSchema.gs` / schema contract before publishing a field-to-header map. Do not infer that every accepted payload property is a persisted column.
- Continue with API wrapper/lock tracing, complete save-field allowlists and response shapes, then Team Workload, Project Controls, Procurement/Finance, Digest/Triggers, Snapshots/Escalations, Presentation and Database Transfer.
- No source behavior or schema was changed in this tranche; no new tests were justified by documentation-only observations.

---

## Tranche B2 source baseline and integration note

**Source baseline:** branch head 065ed6cdb043b1cfd42467b1aa90f03b3d58edb0; matrix content was created from the current active branch source and then expanded with exact Project Controls, Progress Log, Weekly Report, digest-trigger and presentation contracts below. This tranche supersedes the earlier B1 statement that those mutation families had not yet been reviewed. B1 remains as a historical checkpoint; B2 is the broader current source inventory.

The matrix covers 71 distinct private frontend API methods and 75 direct frontend API call expressions, plus five dispatcher call expressions recorded in the separate dispatcher inventory. The two unreferenced methods are the owner-approved compatibility endpoints in Section 1. All 71 methods have matching server definitions and are present in the dispatcher allowlist; the Google credential login route is separately dispatched as an authentication route.
## 8. Tranche B2 — complete frontend API inventory

| Domain | Method | Signature | UI calls | Source |
|---|---|---|---:|---|
| Project and portfolio | `apiGetProjectRegisterData` | `apiGetProjectRegisterData(filters)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetProjectOverviewData` | `apiGetProjectOverviewData(projectId)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetPortfolioData` | `apiGetPortfolioData(filters)` | 1 | `Code.gs` |
| Project and portfolio | `apiCreateProject` | `apiCreateProject(payload)` | 1 | `Code.gs` |
| Project and portfolio | `apiUpdateProject` | `apiUpdateProject(projectId, updates, reason)` | 1 | `Code.gs` |
| Project and portfolio | `apiArchiveProject` | `apiArchiveProject(projectId, archiveFlag, reason, restoreStatus)` | 1 | `Code.gs` |
| Project and portfolio | `apiGetExecutiveDashboardData` | `apiGetExecutiveDashboardData(activeProjectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiGetProjectWbsAndSchedule` | `apiGetProjectWbsAndSchedule(projectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSetWbsRecordArchived` | `apiSetWbsRecordArchived(recordType, recordId, projectId, archiveFlag, reason)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiDeleteWbsRecord` | `apiDeleteWbsRecord(recordType, recordId, projectId, reason)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveMainWbs` | `apiSaveMainWbs(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveSubWbs` | `apiSaveSubWbs(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiSaveActivity` | `apiSaveActivity(payload)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiGetGanttAndBaselines` | `apiGetGanttAndBaselines(projectId)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiCreateProjectBaseline` | `apiCreateProjectBaseline(projectId, baselineName, remarks)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiRecalculateWeightedProgress` | `apiRecalculateWeightedProgress(projectId, newProgressMethod)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiUpdateLeafActivityProgress` | `apiUpdateLeafActivityProgress(projectId, subWbsId, updates)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiUpdateChildlessModuleProgress` | `apiUpdateChildlessModuleProgress(projectId, mainWbsId, updates)` | 1 | `Code.gs` |
| WBS, scheduling and progress | `apiQuickUpdateGanttActivity` | `apiQuickUpdateGanttActivity(activityId, updates)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProjectControlRegistry` | `apiGetProjectControlRegistry(projectId, registryKey)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveProjectControlRecord` | `apiSaveProjectControlRecord(projectId, registryKey, payload)` | 1 | `Code.gs` |
| Project controls and reports | `apiDeleteProjectControlRecord` | `apiDeleteProjectControlRecord(projectId, registryKey, recordId)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProgressAndWeeklyReports` | `apiGetProgressAndWeeklyReports(projectId)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveProgressLog` | `apiSaveProgressLog(projectId, payload, applyToSchedule)` | 1 | `Code.gs` |
| Project controls and reports | `apiReviewProgressLog` | `apiReviewProgressLog(projectId, logId, decision, applyToSchedule)` | 1 | `Code.gs` |
| Project controls and reports | `apiSaveWeeklyReport` | `apiSaveWeeklyReport(projectId, payload)` | 1 | `Code.gs` |
| Project controls and reports | `apiDeleteWeeklyReport` | `apiDeleteWeeklyReport(projectId, reportId)` | 1 | `Code.gs` |
| Project controls and reports | `apiVoidWeeklyReport` | `apiVoidWeeklyReport(projectId, reportId, reason)` | 1 | `Code.gs` |
| Project controls and reports | `apiGetProjectModuleReportData` | `apiGetProjectModuleReportData(projectId, moduleKey)` | 1 | `Code.gs` |
| Project controls and reports | `apiExportScopedDatasetCsv` | `apiExportScopedDatasetCsv(datasetKey, projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetProjectEmployeeDirectory` | `apiGetProjectEmployeeDirectory(projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetTeamWorkloadData` | `apiGetTeamWorkloadData(projectId)` | 1 | `Code.gs` |
| People and administration | `apiSaveTeamWorkloadAssignment` | `apiSaveTeamWorkloadAssignment(projectId, payload)` | 1 | `Code.gs` |
| People and administration | `apiDeleteTeamWorkloadAssignment` | `apiDeleteTeamWorkloadAssignment(projectId, assignmentId)` | 1 | `Code.gs` |
| People and administration | `apiGetRoleAccessAdminData` | `apiGetRoleAccessAdminData(projectId)` | 1 | `Code.gs` |
| People and administration | `apiGetUsersList` | `apiGetUsersList()` | 2 | `Code.gs` |
| People and administration | `apiToggleUserStatus` | `apiToggleUserStatus(userId, setActive, reason)` | 2 | `Code.gs` |
| People and administration | `apiAdminResetPassword` | `apiAdminResetPassword(userId, newPassword)` | 1 | `Code.gs` |
| People and administration | `apiUpdateUser` | `apiUpdateUser(userId, payload)` | 1 | `Code.gs` |
| People and administration | `apiCreateUser` | `apiCreateUser(userPayload)` | 1 | `Code.gs` |
| People and administration | `apiAdminDeleteUser` | `apiAdminDeleteUser(userId, confirmationText)` | 1 | `Code.gs` |
| Finance and procurement | `apiGetProcurementFinancialData` | `apiGetProcurementFinancialData(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiExportPhase10ReconciliationReport` | `apiExportPhase10ReconciliationReport(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiGetProjectReferenceNames` | `apiGetProjectReferenceNames(projectId)` | 1 | `Code.gs` |
| Finance and procurement | `apiSaveProcurementItem` | `apiSaveProcurementItem(projectId, payload)` | 1 | `Code.gs` |
| Finance and procurement | `apiDeleteProcurementItem` | `apiDeleteProcurementItem(projectId, procurementId)` | 1 | `Code.gs` |
| Finance and procurement | `apiSaveFinancialItem` | `apiSaveFinancialItem(projectId, payload)` | 1 | `Code.gs` |
| Finance and procurement | `apiDeleteFinancialItem` | `apiDeleteFinancialItem(projectId, financialId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetAlertThresholdsData` | `apiGetAlertThresholdsData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetScheduleRiskData` | `apiGetScheduleRiskData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiBuildUnifiedPmoDigest` | `apiBuildUnifiedPmoDigest(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetPmoDigestDispatchLedger` | `apiGetPmoDigestDispatchLedger(activeProjectId,limit)` | 1 | `DigestDispatchLedger.gs` |
| PMO, digest and escalation | `apiReconcilePmoDigestDispatch` | `apiReconcilePmoDigestDispatch(requestKey,resolution,reason,evidenceReference)` | 1 | `DigestDispatchLedger.gs` |
| PMO, digest and escalation | `apiDispatchPmoDigestEmail` | `apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId, digestOptions, requestKey)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetDigestTriggerStatus` | `apiGetDigestTriggerStatus(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiSaveDigestTriggerConfig` | `apiSaveDigestTriggerConfig(payload, activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetEscalationsData` | `apiGetEscalationsData(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiUpsertEscalationItem` | `apiUpsertEscalationItem(payload, activeProjectId)` | 2 | `Code.gs` |
| PMO, digest and escalation | `apiGetSnapshotsAndTemplatesData` | `apiGetSnapshotsAndTemplatesData(activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiCapturePmoSnapshot` | `apiCapturePmoSnapshot(payload, activeProjectId)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetCrossModuleWorkData` | `apiGetCrossModuleWorkData(activeProjectId, options)` | 1 | `Code.gs` |
| PMO, digest and escalation | `apiGetSystemReadinessStatus` | `apiGetSystemReadinessStatus(activeProjectId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetSessionContext` | `apiGetSessionContext()` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetBootstrapData` | `apiGetBootstrapData()` | 2 | `Code.gs` |
| Database, presentation and session | `apiCreateDatabaseBackupCopy` | `apiCreateDatabaseBackupCopy()` | 1 | `Code.gs` |
| Database, presentation and session | `apiCreateDatabaseTemplateCopy` | `apiCreateDatabaseTemplateCopy()` | 1 | `Code.gs` |
| Database, presentation and session | `apiRestoreDatabaseFromGoogleSheet` | `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiPreviewDatabaseRestoreFromGoogleSheet` | `apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiMigrateDatabaseSchemaV7` | `apiMigrateDatabaseSchemaV7(confirmationText)` | 1 | `Code.gs` |
| Database, presentation and session | `apiStartFreshDatabase` | `apiStartFreshDatabase(confirmationText)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGetPresentationScopeOptions` | `apiGetPresentationScopeOptions(projectId)` | 1 | `Code.gs` |
| Database, presentation and session | `apiGenerateClientPresentation` | `apiGenerateClientPresentation(config)` | 1 | `Code.gs` |

## 9. Field-level mutation contracts

### Project / portfolio

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiCreateProject(payload)` | Fields: `Project_ID`, `Project_Name`, `Client`, `Project_Manager`, `Project_Category`, `Project_Description`, `Project_Location`, `Contract_Start_Date`, `Contract_Completion_Date`, `Actual_Start_Date`, `Actual_Completion_Date`, `Forecast_Completion_Date`, `Contract_Value`, `Approved_Budget`, `Currency`, `Priority`, `Project_Status`, `Project_Health`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Progress_Method`, `Rollup_Weight_Basis`, `WBS_Hierarchy_Depth`, `Project_Team`, `Remarks`. Direct progress overrides are rejected; progress method and roll-up basis are validated. | `Projects:create`; non-default progress method/roll-up additionally requires `WBS_Schedule:edit`; `Projects`, `Project_Assignments`. |
| `apiUpdateProject(projectId, updates, reason)` | Partial project updates + audit reason; server controls progress overrides and allowed project fields. | Project edit; `Projects`; ownership check. |
| `apiArchiveProject(projectId, archiveFlag, reason, restoreStatus)` | Explicit archive boolean, reason; restore status applies only to restore path. | Project lifecycle permission; `Projects` + audit. |
| `apiGetProjectRegisterData(filters)` / `apiGetPortfolioData(filters)` | Read filters include `includeArchived`; portfolio filters: `client`, `health`, `manager`, `priority`, `projectId`, `search`, `status`. | Portfolio/WBS view and assignment filtering; Projects plus portfolio source tabs. |

### WBS / schedule / progress

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveMainWbs(payload)` | Required `Project_ID`, nonblank `Module_Name`; update ID `Main_WBS_ID`; dates validated as pairs, duration nonnegative, progress bounded; weight change requires approval. | Privileged WBS create/edit; `Main_WBS`; existing hidden fields preserved. |
| `apiSaveSubWbs(payload)` | Required object and `Project_ID`; parent `Parent_Main_WBS_ID`; Activity identity/name; date/progress/execution checks; reparent and weight changes require approval. | Privileged WBS create/edit; `Sub_WBS`; record Project ownership. |
| `apiSaveActivity(payload)` | Task identity `Activity_ID`, `Project_ID`, required `Activity_Name`, required Module parent `Main_WBS_ID`, optional Activity parent `Sub_WBS_ID`; schedule dates/duration; dependency relation `Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`; progress/weight fields. Cross-Project Task move rejected; archived Task must be restored before editing; ambiguous legacy dependency changes rejected. | Schedule activity create/edit; `Activities`, `Schedule_Dependencies`; execution lock. |
| `apiSetWbsRecordArchived(...)` / `apiDeleteWbsRecord(...)` | Exact `recordType`, `recordId`, `projectId`, reason; archive intent for archive call. | Server validates type, permission and Project ownership; typed identity-bound result; WBS tables and dependent lifecycle records. |
| `apiCreateProjectBaseline(projectId, baselineName, remarks)` | Project ID, baseline name, optional remarks. | Baseline governance; `Baselines`. |
| `apiUpdateLeafActivityProgress(..., updates)` | `Actual_Progress`, `Status`, `Remarks`; percentage 0–100 and execution-mode constraints. | Progress/schedule edit; Activity/WBS records. |

### Project controls / Progress Logs / Weekly Reports

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveProjectControlRecord(projectId, registryKey, payload)` | Object payload; keys must belong to `getProjectControlFieldContract_(cfg)`; registry ID and Project ID are server-owned; WBS links validated. | Registry-specific create/edit; configured registry tab; shared mutation lock. |
| `apiDeleteProjectControlRecord(projectId, registryKey, recordId)` | Exact Project, registry and record identity. | Registry delete permission; typed `DELETED` result must match entity/record/Project. |
| `apiSaveProgressLog(projectId, payload, applyToSchedule)` | `Log_ID` on update; `Log_Date` defaults server-side; quantity, unit, measured progress and narrative validated; approved/rejected logs immutable; team members may edit only their own submitted logs. | Progress create/edit; `Progress_Updates`; optional explicit schedule application. |
| `apiReviewProgressLog(projectId, logId, decision, applyToSchedule)` | Exact log ID; decision enum; apply flag. | Reviewer authority; self-approval prohibited; cancellation/no-op must not mutate. |
| `apiSaveWeeklyReport(projectId, payload)` | `Report_ID` on update; period/content; `Corrects_Report_ID` must identify a voided report in same Project and cannot self-reference. | Weekly Reports create/edit + WBS view; `Weekly_Reports`; correction lifecycle lock. |
| `apiDeleteWeeklyReport(...)` / `apiVoidWeeklyReport(projectId, reportId, reason)` | Exact Project/report; void requires reason. | Delete/void governance; `Weekly_Reports`; void is retained state, not delete. |

### People / workload / finance / procurement

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiSaveTeamWorkloadAssignment(projectId, payload)` | Required `Employee_Name`; optional identity/role/team/scope fields, `Main_WBS_ID`, `Sub_WBS_ID`, allocation percentage, dates/status/remarks. Numeric allocation validated; Project ID server-owned. | Team Workload create/edit; `Team_Workload`; shared execution lock. |
| `apiSaveProcurementItem(projectId, payload)` | `Procurement_ID` on update; `Item_Description`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, `Expected_Delivery_Date`, `Delivery_Status`, `Main_WBS_ID`, `Remarks`; numeric/date/reference validation. | Procurement create/edit; `Procurement`; Phase-10 lock. |
| `apiSaveFinancialItem(projectId, payload)` | `Financial_ID` on update; `Line_Item_Description`, `Cost_Category`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Financial_Status`, `Main_WBS_ID`, `Remarks`; numeric/balance validation. | Financial create/edit; `Financial_Monitoring`; Phase-10 lock. |
| `apiDeleteProcurementItem(...)` / `apiDeleteFinancialItem(...)` | Project + exact item ID. | Procurement/Financial delete permissions and record ownership. |

### PMO / digest / snapshots / escalations

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiBuildUnifiedPmoDigest(activeProjectId, options)` | Project scope + bounded digest options; server assembles preview. | Project view; scope-filtered cross-module reads. F80 echoes `activeProjectId` and validates digest text, counts and normalized options before UI rendering; stale callbacks are ignored. |
| `apiDispatchPmoDigestEmail(recipientEmail, subjectLine, digestBody, activeProjectId, digestOptions, requestKey)` | Recipient, subject, options and stable request key; UI supplies empty body to request server-side generation. | F83 echoes request key and Project on fresh/duplicate outcomes; UI validates dispatch identity/status before releasing the browser key. Dispatch authorization; `PMO_Digest_Dispatches`; duplicate suppression and uncertain-outcome reconciliation. |
| `apiGetPmoDigestDispatchLedger(activeProjectId, limit)` / `apiReconcilePmoDigestDispatch(requestKey, resolution, reason, evidenceReference)` | Project scope + bounded limit; reconciliation requires exact key, allowed resolution, reason and evidence. | F81 adds active Project context echo and validates bounded unique ledger rows/statuses while preserving recipient-fingerprint redaction; reconcile remains exact-key Project edit/admin governance against the durable ledger. |
| `apiSaveDigestTriggerConfig(payload, activeProjectId)` | Config payload schedule/recipient/enabled fields; server normalizer validates. | F82 validates the returned status against submitted values and trigger counts; uncertain/mismatched results require status reload before retry. Project digest administration; trigger config/status source. |
| `apiUpsertEscalationItem(payload, activeProjectId)` | Required `Title`; `Scope_Type` = `PROJECT` or `PORTFOLIO`; project scope needs `Project_ID`; portfolio scope uses normalized `Linked_Project_IDs`; severity/owner/status/dates/notes validated. | Project edit or privileged portfolio authority; `Escalations` + `Escalation_Project_Links`; lock. |
| `apiCapturePmoSnapshot(payload, activeProjectId)` | Project scope; optional exact `Idempotency_Key` max 200 characters; replay of same key returns prior record; same key with different scope conflicts. | Privileged management + Project edit; `PMO_Snapshots`, deterministic SHA-256 Snapshot_ID, `Request_Key`. |

### Database / presentation / user administration

| API | Payload and validation | Permission / data mapping |
|---|---|---|
| `apiPreviewDatabaseRestoreFromGoogleSheet(sourceSpreadsheetId)` / `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)` | Source spreadsheet ID; schema/header/data preflight; backup-first restore. | Administrator-only; source/destination tabs and restore journal. |
| `apiMigrateDatabaseSchemaV7(confirmationText)` | Exact phrase `MIGRATE SCHEMA V7`; only recognized v6 header layouts. | Administrator-only; complete backup verified before first mutation; journal distinguishes NOT_APPLIED / PARTIAL_UNKNOWN / COMPLETE. |
| `apiStartFreshDatabase(confirmationText)` | Exact phrase `START FRESH`; destructive reset confirmation. | Administrator-only; backup-first; preserves protected identity/system data. |
| `apiGenerateClientPresentation(config)` | Project, selected focus/modules/WBS IDs, audience and presentation options; server validates selected identities and export scope. | Project edit + presentation export; `Client_Presentations`. |
| `apiCreateUser(userPayload)` / `apiUpdateUser(userId, payload)` | User identity, display name, role, auth mode and assignments; exact fields/uniqueness validated by server. | Users_Admin create/edit; `Users`, `Auth_Credentials`, `Project_Assignments`; last-Administrator protection. |
| `apiToggleUserStatus(userId, setActive, reason)` / `apiAdminResetPassword(userId, newPassword)` / `apiAdminDeleteUser(userId, confirmationText)` | User ID; explicit boolean/reason; password policy; exact delete confirmation. | Administrator-only; session revocation, auth/user tabs and audit. |

## 10. Cross-cutting rules

| Area | Contract |
|---|---|
| Identity / scope | Server resolves record identity and Project ownership; browser Project ID is never authorization. |
| Dates / duration | Valid date pairs, nonnegative durations; server timestamps are authoritative. |
| Progress | Percentages 0–100; progress method and roll-up basis are server-validated. |
| Numeric values | Workload, procurement and finance values must be finite and within server constraints; F02/F03 currency/EVM policy remains an explicit out-of-scope residual limitation (WP-FIN01 is retired). |
| Enums | Scope, decision, status, dependency and progress-method values must match supported server enums. |
| Mutation response | Require typed success and matching record/entity/Project identity where the UI contract specifies it. |
| Error handling | Validation/permission exceptions are failures; preserve user input and do not refresh as if successful. |
| Concurrency | Mutations use workflow-specific shared locks; digest/restore/migration uncertain states must not be blindly retried. |
| Audit | Admin, approval, delete/archive, reconciliation, restore and migration operations are audited where implemented. |

## 11. Remaining exactness checks before WP-SI07 exit

Completed source crosswalks include Project Controls registry fields/requiredness (Section 17); Procurement/Financial form and storage mapping (Section 18); Project Register and Module/Activity/Task forms (Section 19); Progress Log and Weekly Report (Section 20); digest/snapshot/escalation/presentation/database-transfer workflows (Sections 21 and 24); and the F65–F83 response/consumer closures recorded at the end of this matrix. The approved F14–F21 remediation tranche is implemented and source/mock verified; it is not awaiting owner disposition.

Remaining source-level exit work:
1. Capture exact top-level and nested response properties for every remaining private API method in the 71-method dashboard inventory not already covered by explicit closures F65–F83 or earlier verified findings. Each must have method-specific success/failure and nested-property evidence; do not invent a universal JSON error envelope where Apps Script exceptions use the failure callback.
2. Reconcile all API read/write field references against exact ordered schema-v7 headers, including dynamic registry and Phase-10 alias adapters, import/restore compatibility and ancillary tabs. Explicitly classify server-derived, canonical persisted, legacy-only, optional, compatibility-only and non-persisted fields.
3. Complete the remaining mutation lifecycle crosswalk: exact request fields, server validation, scope/permission, storage write, audit, response identity, refresh, uncertain/partial outcome, idempotency and retry behavior.
4. Reconcile conditional failure callbacks and uncertain outcomes across every remaining API family. Add focused regressions only where a current-source gap is demonstrated.

No live spreadsheet changes are authorized by this document.

## 12. Dormant compatibility endpoints and residual limits

- Retain `apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId)` as a non-UI alias to canonical restore; no separate import implementation.
- Retain `apiSaveProjectWbsDepth(projectId, depth)` as a guarded fixed-depth compatibility endpoint returning `depth: 2, fixed: true`; do not reintroduce configurable depth in the active UI.
- The programme owner approved retention of both guarded, non-UI compatibility endpoints on 2026-12-20. Neither is to be removed or formally deprecated in WP-SI07; future removal requires a separate owner decision.
- Apps Script runtime, browser accessibility/responsiveness, live Sheets, actual identity/role enforcement, concurrent multi-user behavior, Drive backup/restore, email delivery, triggers, export/print rendering and operator acceptance remain unverified.

## 6. Exact Project Controls registry contracts

All registry payloads are allowlisted against the ordered header contract for their schema tab. The API generates the record ID and Project ID; those two values are not caller-authoritative. Existing fields omitted from an update are preserved. The server-enforced required fields and dynamic registry source tabs are:

| UI registry key | Schema tab | Generated ID | Explicitly required fields |
|---|---|---|---|
| Milestones | `Milestones` | `Milestone_ID` | `Milestone_Name` |
| Deliverables | `Deliverables` | `Deliverable_ID` | `Deliverable_Description` |
| Permits | `Permits` | `Permit_ID` | `Permit_Name`, `Government_Agency` |
| Risks | `Risks` | `Risk_ID` | `Risk_Description`, `Probability`, `Impact_Level` |
| Issues | `Issues` | `Issue_ID` | `Issue_Subject` |
| Repository | `Repository_Links` | `Repository_ID` | `Repository_Name`, `Repository_URL` |
| Approvals | `Approvals` | `Approval_ID` | `Approval_Description` |

Additional enforced value contracts:

- Enumerated fields: `Milestone_Status` = Pending / In Progress / Completed / Delayed / Missed; `Approval_Status` = Not Submitted / Under Internal Review / Submitted to Client / Approved / Approved with Comments / Rejected / Pending Submission / Submitted / Under Review / Approved with Conditions; `General_Status` = Not Started / In Progress / Submitted / Approved / Delayed / Closed; `Permit_Status` = Not Started / Preparing Docs / Submitted / Under Review / Approved / Issued / Expired / Rejected; `Current_Status` = Open / Mitigating / Monitoring / Escalated / Closed; `Issue_Status` = Open / In Progress / Escalated / Resolved / Closed; `Priority` = Low / Medium / High / Critical.
- Repository metadata: `Cloud_Storage_Provider` = Google Drive / SharePoint / OneDrive / Dropbox / Box / Other; `Access_Classification` = Internal Team / Client Shared / Confidential / Restricted / Public / Reference.
- Approval category: Design / Technical; Budget / Change Order; Schedule Baseline; Procurement / Award; Contractual; Other.
- Risk probability and impact are integers 1–5 when supplied. Risk rating is calculated server-side from these values; the client must not authoritatively set `Risk_Rating`.
- Date fields, when supplied, must be real calendar dates in `YYYY-MM-DD`: Baseline_Date, Forecast_Date, Actual_Date, Internal_Submission_Date, Client_Submission_Date, Actual_Submission_Date, Submission_Date, Expected_Approval_Date, Actual_Approval_Date, Validity_Start_Date, Expiration_Date, Target_Resolution_Date, Due_Date, Resolution_Date and Required_Approval_Date.
- Repository URLs must be valid HTTP or HTTPS URLs.
- WBS references must be active and belong to the same Project; Activity reference requires its parent Module; selected Activity must belong to that Module.

## 7. Exact Progress Log and Weekly Report contracts

### Progress Logs

Server-created record fields are: `Log_ID`, `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Log_Date`, `Quantity_Accomplished`, `Reported_Progress_Pct`, `Submitted_By`, `Submitted_By_Email`, `Approval_Status`, `Approved_By`, `Notes`, `Evidence_Reference`.

- Required scope: Project ID; at least a valid execution target consistent with the active hierarchy and measurement method.
- `Log_Date` defaults to the current script-timezone date when omitted.
- Quantity method requires a finite nonnegative cumulative `Quantity_Accomplished`, validated against the target's quantity baseline.
- Manual percentage and milestone methods require an explicit numeric `Reported_Progress_Pct` and supporting evidence (Evidence_Reference or Notes); method-specific validation applies.
- Task selection must match its actual Module/Activity parent; Activity-only logs are accepted only when that Activity has no active Tasks.
- A correction is a new log referencing `Correction_Of_Log_ID`, only for an Approved/Rejected original, with the same execution scope. Approved/Rejected logs are immutable.
- All new submissions are saved as `Submitted`; review and schedule application are separate permission-checked actions.

### Weekly Reports

Required: `Reporting_Week` and `Reporting_Period`; period consistency is validated. `Report_ID` identifies an update. Optional/source fields include `Main_WBS_ID`, `Ongoing_Activities`, `Accomplishments`, `Pending_Activities`, `Issues_Encountered`, `Mitigation_Measures`, `Next_Steps`, `Responsible_Team_Lead`, `Snapshot_Source`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Project_Status`, `Management_Attention_Required` and `Remarks`.

- Snapshot source is normalized; system-WBS snapshots derive progress from the authoritative WBS projection, while user-attested snapshots require finite 0–100 planned and actual percentages.
- A correction report may reference only a previously Voided report in the same Project and cannot self-reference.
- Submitted/Approved/Voided lifecycle rules prevent editing finalized reports; Approved reports require a correction, Voided reports remain historical, and only Draft reports may be permanently deleted.

## 8. Exact digest trigger and presentation option contracts

### Scheduled digest trigger configuration

Payload keys: `enabled` (boolean), `frequency` (`DAILY` or fallback `WEEKLY`), `hourOfDay` (integer 0–23, default 8), `recipients` (comma/semicolon/whitespace-separated email list, maximum 50 valid addresses), and `projectId` (optional explicit Project scope). Enabling requires at least one valid recipient. Only Administrators may configure scheduled triggers. Replacement trigger is created and its UID verified before config commit and stale-trigger cleanup; audit failure is surfaced as a saved-but-audit-failed state.

### Client presentation configuration

Payload keys: `projectId` (required), `focusScope` (OVERALL / WBS / PERMITTING / MILESTONES_DELIVERABLES / CUSTOM), `wbsIds` (array capped at 200, each ID must belong to the Project), `customModules` (WBS / PERMITS / MILESTONES / DELIVERABLES / RISKS), `audienceTone` (default Executive Steering Committee), `customPrompt` (maximum 4,000 characters) and `deckTitle` (maximum 200 characters). Server requires privileged management role, Project edit, Client Presentation Export permission, and view permissions for every source module required by the selected focus scope. Issues are included with the Risks source module. Unknown custom modules are filtered, not treated as new data sources.


## 13. Complex read-model response contracts — tranche B3

The following response envelopes were re-read from the complete server return blocks, not inferred from UI labels.

| API | Top-level response fields | Important nested contract / behavior |
|---|---|---|
| `apiGetProjectRegisterData(filters)` | `success`, `projects`, `includeArchived` | Each Project row is returned with the register's server-computed progress projection when WBS permission permits; per-project projection errors are contained at row mapping. |
| `apiGetPortfolioData(filters)` | `success`, `context`, `projects`, `assignments`, `filterOptions`, `kpis`, `moduleVisibility` | KPI keys: total/active/completed/on-hold/delayed projects, ahead/behind, average progress, delayed milestones, critical risks, open issues, pending deliverables, pending permits/approvals, average resource utilization, procurement totals/delays and budget/actual spend. Financial and procurement KPIs are null when not authorized; visibility flags explicitly expose source access. Assignments are returned only to Administrators. |
| `apiGetProjectOverviewData(projectId)` | `success`, `project`, `mainWbs`, `subWbs`, `activities`, `orphanTaskCount`, `orphanTaskIds`, `orphanTasks`, `deliverables`, `milestoneSummary`, `risks`, `issues`, `deliverableRecords`, `riskRecords`, `issueRecords`, `currentReportingWeek`, `weeklyNarratives` | Project includes identity/status/health, progress method/roll-up basis, overall planned/actual progress, quality/unavailable reason, key dates, description and remarks. Module/Activity/Task rows expose identity, parent, weight, measurement method, assigned/earned project weight, planned/actual progress and status. Orphan Task rows include ID/name/parent IDs/reason. Narrative rows include reporting snapshot, week, lead, accomplishment, ongoing, concern, attention and next-step fields. |
| `apiGetGanttAndBaselines(projectId)` | `success`, `project`, `mainWbs`, `subWbs`, `activities`, `progressIntegrity`, `orphanTaskCount`, `orphanTaskIds`, `orphanTasks`, `dependencies`, `dependencyIntegrity`, `baselines`, `canEdit`, `canManageControls`, `canApprove` | Project includes normalized progress policy and explicit progress data quality/unavailable reason. Module/Activity/Task rows expose effective progress, assigned/earned project weights, measurement basis, quantity and duration values. Dependency integrity includes issue/conflict counts, diagnostics and `readOnly:true`. Orphan Task diagnostics are explicit. |
| `apiGetEscalationsData(activeProjectId)` | `success`, `escalations`, `candidates`, `counts` | Escalations are lock-protected and scoped by Project or Portfolio authority. Candidate list is capped at 15. Counts include total, open, critical/high and suggested. Portfolio linkage data is normalized; no missing historical project links are fabricated. |
| `apiGetExecutiveDashboardData(activeProjectId)` | `success`, `activeProjectId`, `projectRows`, `overallocatedPeople`, `auditLogs`, `reportText`, `moduleVisibility`, `summary` | Visibility flags indicate workload/progress/weekly reports and conditional financial/committed/procurement access. Summary includes visible project count, budget/committed/actual/variance, committed availability/reason, overallocated count and audit event count. Financial totals are null when permission is absent. |

## 14. Dispatcher and browser failure contract — tranche B3

- The browser adapter `PMS_SERVER_RUN` routes all private dashboard calls to `apiDispatch(methodName, args, sessionToken)`. It snapshots and clears the registered success/failure callbacks for each call, then invokes `google.script.run`.
- The dispatcher checks the method against `PMS_API_ALLOWLIST_` (with explicit login/logout exceptions), establishes the authenticated request context, resolves the global server function and invokes it with the supplied argument array. The auth token/context cache is cleared in a `finally` block.
- Every allowlisted private API is wrapped by `installApiAuthenticationGuards_` so direct browser-console invocation also requires an authenticated context. Public tokenized deck endpoints remain outside this private dashboard namespace.
- There is **no common JSON error envelope** returned by the dispatcher for private API failures. Server exceptions propagate through the Apps Script failure handler as an error object; the adapter forwards that object to the caller's failure callback, or logs it when none is registered.
- Successful methods retain method-specific result shapes. Some mutations return `{success:true,...}`; read APIs often return explicit success plus read-model properties; callers must not assume a universal response schema.
- Therefore the UI contract is: handle server exceptions via failure handlers; validate method-specific success status/identity for mutations; do not infer success from an RPC completing or from a nonempty object alone. A universal error-envelope refactor would be a separate compatibility change and is not introduced by this audit.

## 15. B3 disposition and remaining exit work

B3 closes the exact top-level response-field inventory for the six complex read models listed above and records the actual dispatcher/failure behavior. The following remain open for the final WP-SI07 exit recommendation:

1. Cross-check every frontend form's actual submitted field set against the complete canonical ordered header arrays and source validators, especially WBS/Task, Finance/Procurement and each Project Controls registry. Accepted API fields are not automatically persisted schema columns.
2. Complete method-specific response property checks for the remaining mutation and read methods where UI consumers depend on nested fields, including presentation generation, digest dispatch, snapshot capture, restore and user lifecycle.
3. Reconcile the exact-head regression set and confirm no failing or skipped critical source tests.
4. Retain F02/F03 as explicit WP-FIN01 dependencies; do not invent currency policy inside WP-SI07.

No application source/schema behavior changed in B3. The dispatcher contract is documented as currently implemented; no universal error-envelope change or feature addition is proposed.


## 16. Exact source/test checkpoint equivalence — 2026-12-20

The active branch source and regression-test file blobs were compared with the API Dispatcher regression checkpoint `f1c738157751a5a1c94a05c791e98c8866b2795e`. The following files are byte-identical at both refs:

- Application source: `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `DigestDispatchLedger.gs`, `ProgressMeasurement.gs`, `Security.gs`, `index.html`.
- Focused tests: `tests/api_dispatch_contract.test.js`, `tests/pmo_snapshot_idempotency.test.js`, `tests/pmo_digest_dispatch_ledger.test.js`, `tests/wp_si07_frontend_api_alignment.test.js`, `tests/project_controls_server_validation.test.js`, `tests/team_workload_server_validation.test.js`.

Therefore documentation-only commits after the tested source checkpoint do not invalidate those source/mock test results. At documentation head `fa006435fcbb3bf227a169b158bb92b9122f21a4`, the exact-head push/pull-request suites completed successfully:

| Workflow | Run | Tests |
|---|---:|---:|
| Progress Log Lifecycle Governance (push) | 50628919513 | 8 passed / 0 failed |
| Progress Log Lifecycle Governance (pull request) | 50628923866 | 8 passed / 0 failed |
| Weekly Report Mutation Recovery (pull request) | 50628923994 | 11 passed / 0 failed |
| Weekly Report Contract (pull request) | 50628923914 | 21 passed / 0 failed |

API Dispatcher Contract Regression run `50622653847` passed 46/46 on `f1c738157751a5a1c94a05c791e98c8866b2795e`. This is source/mock verification only; it does not establish live Apps Script, browser, Google Sheets, identity, Drive, email or trigger acceptance.


## 17. Project Controls UI form-to-schema crosswalk — tranche B4

The current `REGISTRY_SCHEMAS` in `index.html` was compared field-by-field with `PMS_DATABASE_SCHEMA_HEADERS_` in `DatabaseSchema.gs` and the server registry configuration/validator in `Code.gs`.

| Registry | UI form fields | Required fields in UI and server | Schema result |
|---|---:|---|---|
| Milestones | 10 | `Milestone_Name` | All UI fields map to ordered schema headers; no unexplained non-ID header omitted. |
| Deliverables | 12 | `Deliverable_Description` | All UI fields map to ordered schema headers; no unexplained non-ID header omitted. |
| Permits | 15 | `Permit_Name`, `Government_Agency` | All UI fields map to ordered schema headers; no unexplained non-ID header omitted. |
| Risks | 13 | `Risk_Description`, `Probability`, `Impact_Level` | All UI fields map to ordered schema headers. `Risk_Rating` is intentionally not a user input; server derives it from Probability × Impact. |
| Issues | 13 | `Issue_Subject` | All UI fields map to ordered schema headers; no unexplained non-ID header omitted. |
| Repository | 8 | `Repository_Name`, `Repository_URL` | UI maps to `Repository_Links`; all UI fields map to schema headers. |
| Approvals | 13 | `Approval_Description` | All UI fields map to ordered schema headers; no unexplained non-ID header omitted. |

**Crosswalk result:** 7/7 registry forms have zero UI fields absent from the canonical schema headers. The only non-ID schema field not exposed as an editable form field is `Risks.Risk_Rating`, which is calculated by the server. UI-required fields match the server's `requiredByRegistry` rules for all seven registries. No unnecessary form-required fields or server/UI requiredness mismatch was found in these registries.

**WBS reference controls:** Registry UI exposes optional Module and Activity selectors; server validates the selected Module and Activity are active and belong to the same Project, and the Activity belongs to the selected Module. The Repository registry exposes only a Module selector, matching its configured scope. System ID and Project ID are server-generated/controlled, not user-editable fields.

**Disposition:** Project Controls registry form-to-schema reconciliation is complete at source level. This does not establish browser rendering, interactive validation behavior or live spreadsheet header conformance.


## 18. Procurement / Financial form-to-API / storage crosswalk — tranche B5

The current Project Finance & Procurement forms in `index.html` were traced through their submit handlers, server mutation methods and the dynamic Phase 10 physical-header mapper.

| Form | Exact submitted payload fields | Required in UI/server | Server mapping and response |
|---|---|---|---|
| Procurement | `Procurement_ID`, `PO_Or_Reference`, `Item_Description`, `Main_WBS_ID`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, `Expected_Delivery_Date`, `Delivery_Status`, `Remarks`; Project ID is a separate argument. | `Item_Description` is required in both HTML and server. ID is generated for create; Project ID is required and server-owned. | Canonical API record is mapped through `getPhase10StorageContract_('procurement')` and `buildPhase10PhysicalRecord_`; aliases include `PO_Or_Reference` ↔ `Purchase_Order_Number` and `Vendor_Or_Carrier` ↔ `Supplier_Or_Vendor`. Returns `{success:true,item:record}`; UI verifies identity and Project. |
| Financial | `Financial_ID`, `Cost_Category`, `Line_Item_Description`, `Main_WBS_ID`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, `Financial_Status`, `Remarks`; Project ID is a separate argument. | `Cost_Category` is required in both HTML and server. ID is generated for create; Project ID is required and server-owned. | Canonical record is mapped through `getPhase10StorageContract_('financials')` and `buildPhase10PhysicalRecord_`; aliases include `Financial_ID` ↔ `Financial_Record_ID`, `Cost_Category` ↔ `Budget_Category`, `Budget_Amount` ↔ `Approved_Budget`, `Committed_Amount` ↔ `Committed_Cost`, `Actual_Spend` ↔ `Actual_Expenditure`. Returns `{success:true,item:record}`; UI verifies identity and Project. |

Shared Phase 10 behavior:

- Quantity, unit cost and explicit total cost are coerced to finite nonnegative values by the current server implementation; blank total is calculated as Quantity × Unit Cost (two decimal places). Financial Budget, Committed and Actual values are similarly coerced to nonnegative numbers.
- The physical storage contract checks supported identity columns and duplicate headers. Conflicting canonical/legacy alias values block mutation. Unsupported nonblank canonical fields fail closed rather than being silently discarded. Untouched legacy-only columns are omitted from update patches and therefore preserved.
- Write compatibility is evaluated against the actual available headers at runtime; this is not a claim that the live spreadsheet currently has a particular header set.
- The UI uses numeric inputs with min=0 and status selects. However, the current server methods do not enforce the UI's Delivery_Status / Financial_Status option lists as server-side enums; server stores the submitted string (with Pending / On Track defaults). The numeric coercion also converts nonnumeric values to zero rather than rejecting malformed values. This is a source-level client/server validation asymmetry, not a proven live exploit or data defect.

**Disposition of the asymmetry:** record as a candidate hardening item for the WP-SI07 exit review. Before adding server enum rejection, inspect existing/legacy status values and define a compatibility policy; before changing numeric coercion to strict rejection, confirm whether blank values intentionally mean zero. No behavior was changed in this tranche, and no live spreadsheet values were inspected. This is not to be silently converted into a schema migration or feature addition.


## 19. Project register and WBS form-to-API crosswalk — tranche B6

The current Project Register and WBS editor submit handlers were traced to their server mutation APIs. User-facing hierarchy remains Project → Module → Activity → Task; legacy storage names are noted only as implementation mappings.

| UI form / API | Submitted fields | Server-required / derived behavior | Contract alignment |
|---|---|---|---|
| Project Register create/update → `apiCreateProject(payload)` / `apiUpdateProject(projectId,updates,reason)` | `Project_ID`, `Project_Name`, `Client`, `Project_Category`, `Project_Manager`, `Project_Team`, `Project_Location`, `Currency`, `Contract_Value`, `Approved_Budget`, contract/actual/forecast dates, `Project_Status`, `Project_Health`, `Priority`, `Project_Description`, `Remarks`, plus `Progress_Method` when selected and `Rollup_Weight_Basis`. | `Project_Name` is required for create; ID is generated if absent. Progress method/roll-up are validated; policy changes require additional WBS permission and trigger a governed baseline capture. Progress override fields are not accepted as user-authored project inputs. | UI submits only supported project inputs; backend supplies defaults and protects computed progress. UI checks returned Project identity before refresh. |
| Module editor → `apiSaveMainWbs(payload)` | `Project_ID`, `Main_WBS_ID`, `Module_Name`, `Responsible_Team_Lead`, `WBS_Weight`, `Baseline_Start_Date`, `Baseline_Finish_Date`, `Status`, `Remarks`. | Required `Project_ID` and nonblank `Module_Name`; ID generated for create. Weight changes require WBS approval. Server validates date pairs, duration/progress fields when supplied and preserves unexposed existing fields. | UI sends a valid subset; no unsupported field found in the submitted payload. |
| Activity editor → `apiSaveSubWbs(payload)` | `Project_ID`, `Sub_WBS_ID`, `Parent_Main_WBS_ID`, `Task_Name`, `Responsible_Person`, `WBS_Weight`, `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure`, baseline dates, `Dependency_Type`, `Lag_Or_Lead`; when no active Tasks exist it additionally sends `Planned_Progress`, `Status`, actual dates, `Remarks`, and legacy `Actual_Progress` only when no measurement method is selected. | Project ID and Activity payload required; parent Module ownership, active status, date/duration/progress rules validated. Weight changes and reparenting require WBS approval. For Task-bearing Activities, parent progress/status fields are deliberately omitted from the UI payload because they are calculated. | Conditional payload correctly distinguishes leaf Activity from Task-bearing Activity and avoids sending stale parent progress. |
| Task editor → `apiSaveActivity(payload)` | `Project_ID`, `Activity_ID`, `Main_WBS_ID`, optional `Sub_WBS_ID`, `Activity_Name`, `Responsible_Person`, `Activity_Weight`, `Progress_Measurement_Method`, `Actual_Quantity`, `Target_Quantity`, `Unit_Of_Measure`, baseline and forecast date pairs, nested `Dependency_Relation` containing `Predecessor_ID`, `Dependency_Type`, `Lag_Or_Lead_Days`, plus `Status` and `Is_Critical`. | Required Project ID, nonblank Activity_Name and active Module parent; optional Activity parent must belong to the selected Module and Project. Cross-Project Task migration is rejected; dependency normalization rejects ambiguous legacy state; weight changes require approval. | Nested dependency request is normalized to Schedule_Dependencies; Task is persisted in the legacy Activities storage tab. UI checks returned Task identity and Project. |

**Crosswalk findings:**

- The UI does not send the server-computed project progress as a direct editable input.
- Task-bearing Activity form deliberately omits its own progress/status/date/remarks inputs; server-side execution mode is authoritative and protects the parent roll-up.
- Task dependency fields are nested in `Dependency_Relation`, while the server normalizes them to the dedicated dependency record. The legacy Activity/Task relation fields are not treated as a substitute for the normalized dependency table.
- Project, Module, Activity and Task save handlers use method-specific typed identity checks before treating a successful RPC as a confirmed mutation.
- UI forms expose only a subset of the full schema; server-generated IDs, audit fields, calculated fields, hidden legacy fields and optional columns remain server-managed/preserved. A full canonical header list is not equivalent to the form's writable field list.

**Disposition:** Project Register and WBS form-to-API request reconciliation is complete at source level for the active UI payloads. Full form-to-schema checks for other domains and selected mutation response consumers remain open. No application behavior changed in this tranche.


## 20. Progress Log and Weekly Report UI-to-API crosswalk — tranche B7

| UI form / API | Submitted fields | Server contract and response handling | Alignment result |
|---|---|---|---|
| Daily Progress Log → `apiSaveProgressLog(projectId,payload)` | `Log_ID`, `Log_Date`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_ID`, `Quantity_Accomplished`, `Reported_Progress_Pct`, `Approval_Status:'Submitted'`, `Notes`, `Evidence_Reference`, `Correction_Of_Log_ID`. Project ID is a separate argument. | Server derives submitter identity and forces Submitted state; log date defaults to script-local date. Quantity/manual/milestone measurement method decides which measure/evidence fields are required. WBS/Task ownership and parent relationships validated. Reviewed logs are immutable; corrections are new records. Returns `{success:true,log,rollupSummary:null}`; UI confirms Log_ID and Project before refresh. | UI submits the method-dependent fields and does not apply progress at save. Client-supplied Approval_Status is not authoritative; server overwrites it. |
| Progress Log review → `apiReviewProgressLog(projectId,logId,decision,applyToSchedule)` | Project ID, Log_ID, decision; UI passes `applyToSchedule=true` only for Approved. | Server requires Progress.approve; only Submitted logs reviewable; self-review prohibited. Approval and schedule application are separate persisted stages with audit/partial failure handling. | UI confirmation cancellation is a true no-op for both approve/reject. Success must return `success:true` and the same Log_ID; on failure/uncertain outcome UI refreshes source-of-truth list and warns not to retry blindly. |
| Weekly Report → `apiSaveWeeklyReport(projectId,payload)` | `Report_ID`, `Corrects_Report_ID`, `Reporting_Week`, `Reporting_Period`, `Main_WBS_ID`, `Responsible_Team_Lead`, `Snapshot_Source`, `Overall_Planned_Progress`, `Overall_Actual_Progress`, `Accomplishments`, `Ongoing_Activities`, `Pending_Activities`, `Issues_Encountered`, `Mitigation_Measures`, `Next_Steps`, `Management_Attention_Required`, `Remarks`. Project ID is a separate argument. | Required Project ID, Reporting Week and Reporting Period. Correction must reference a previously Voided report in same Project. System-WBS progress is derived; User-Attested requires planned/actual percentages in range. Submitted/Approved/Voided lifecycle rules enforced. Returns `{success:true,report}`; UI confirms Report_ID and Project. | UI fields map to canonical Weekly_Reports contract; no unrecognized form payload property was identified. |
| Weekly Report retention → delete/void APIs | Draft delete: Project ID + Report_ID. Void: Project ID + Report_ID + nonblank reason. | Only Draft reports may be permanently deleted; Submitted/Approved/legacy reports are retained/voided with reason. Approved and Voided reports cannot be edited. | UI distinguishes Draft deletion from void flow and refreshes after the server response. |

**Disposition:** Progress Log and Weekly Report form-to-API contracts are source-reconciled. The server remains authoritative for submitter identity, approval status, measurement method, snapshot source and lifecycle. Browser-level form validation and Apps Script runtime behavior remain unverified.


## 21. PMO digest, snapshots, escalation, presentation and database-transfer UI contracts — tranche B8

| Workflow | UI request contract | UI success / failure handling | Server persistence contract |
|---|---|---|---|
| Manual PMO digest email | Recipient, subject, bounded digest options, selected Project/portfolio scope, stable Request_Key stored in sessionStorage; digest body intentionally blank so server generates authoritative content. | Requires `success:true`, nonblank `dispatchId`, and explicit SENT / ALREADY_SENT / RECONCILED_NOT_SENT status. UNKNOWN/other status is not retried. Failure retains the same request key and warns to reconcile first. | Durable `PMO_Digest_Dispatches` ledger; idempotent reservation, duplicate suppression and uncertain delivery reconciliation. |
| PMO snapshot capture | `Project_ID`, `Label`, `Notes`, generated `Idempotency_Key` max 200 chars; key is retained after a failed call and cleared only after a confirmed snapshots response. | Requires `success:true` and a snapshots array. On failure, the same key remains for safe retry; same-key/same-scope server replay returns the prior snapshot list; same-key/different-scope conflicts. | `PMO_Snapshots`; exact raw request key, SHA-256 snapshot ID, append + audit, rollback/unknown outcome safeguards. |
| Escalation create/update | `Escalation_ID`, `Scope_Type`, `Project_ID` (blank for portfolio), `Linked_Project_IDs[]`, `Source_Type`, `Severity`, `Status`, required `Title`, `Owner_Email`, `Notes`. | Requires `success:true` and an escalations array; server refreshes the scoped list after save. Failure leaves the form data available and instructs inspection before retry. | `Escalations` + normalized `Escalation_Project_Links`; immutable scope type after creation; project/portfolio authorization; parent/link/audit recovery. A refresh failure after persistence is explicitly `SAVED_AUDITED_REFRESH_FAILED` and must not be retried. |
| Client Presentation | `projectId`, `focusScope`, `wbsIds[]`, `customModules[]`, `audienceTone`, `deckTitle`, `customPrompt`. | Requires `success:true`, nonblank `deckId`, deck with slides array and HTTPS `shareUrl`; UI renders title/slides and link only after complete confirmation. | Creates Client Presentation deck and tokenized share URL after scope/role/source permission checks. |
| Database restore | Source Spreadsheet ID; UI first calls preview, displays required tabs/schema and warnings, then requires explicit confirmation before restore. | Preview failure means no mutation. Restore result distinguishes `success:false, uncertain:false` (no destination mutation) from `uncertain:true` (partial restore; DO NOT RETRY). On success displays operation ID, tab counts, header count, preserved workbook-only tabs and backup URL. | Full backup verified before sequential tab replacement; journaled per-tab outcome; no automatic rollback/retry after uncertain partial state. |
| Schema-v7 migration | Exact confirmation phrase `MIGRATE SCHEMA V7`; explicit action only in Database Transfer UI. | UI shows completion or instructs inspection of journal/backup; does not offer blind retry on failure. | Administrator-only, v6 header preflight, verified full backup, persistent operation journal, then schema changes. |
| Start Fresh | Exact phrase `START FRESH` plus final confirmation. | Displays reset outcome, row count, affected tabs, optional tabs absent and backup URL. | Administrator-only, full backup first, clears only approved operational tabs and preserves protected identity/system/audit data. |

**Response-contract observation:** the original snapshot and escalation UI callers validated only refreshed list envelopes, which did not prove the exact mutation identity. This gap was closed in tranche B9 with additive mutation metadata and identity-bound frontend validation.

**Remaining verification:** browser-level rendering and real Apps Script persistence remain unverified. Source-level identity checks now require exact mutation metadata and matching refreshed records for newly captured snapshots and escalation mutations.


## 22. Identity-bound snapshot and escalation mutation responses — tranche B9 (2026-12-20)

The B8 review identified that snapshot and escalation APIs returned refreshed collections but did not include a direct mutation identity. Their UI callbacks therefore could accept a successful collection envelope without proving which record had just been written. This was a remaining F05 positive-success/identity confirmation gap.

### Server response additions (backward-compatible)

- `apiCapturePmoSnapshot` still returns the existing `success`, `activeProjectId`, `current` and `snapshots` properties, and now adds:
  - `mutation.success`
  - `mutation.status`: `CAPTURED` or `ALREADY_CAPTURED`
  - `mutation.snapshotId`
  - `mutation.requestKey` (exact raw key)
  - `mutation.projectId` (explicit Project ID or `PORTFOLIO`)
- `apiUpsertEscalationItem` still returns the refreshed escalation collection and now adds:
  - `mutation.success`
  - `mutation.status`: `CREATED` or `UPDATED`
  - `mutation.escalationId`
  - `mutation.scopeType`
  - `mutation.projectId`
  - `mutation.linkedProjectIds[]`

### Frontend confirmation changes

- Snapshot UI now requires the mutation metadata to match the exact pending Request_Key and Project/Portfolio scope. For a new `CAPTURED` result, the refreshed collection must contain the matching Snapshot_ID, Request_Key and scope before the UI clears the pending key. A valid `ALREADY_CAPTURED` replay may be accepted even if its older snapshot is outside the latest-30 display window.
- Escalation save and resolve UI now require the mutation ID, scope, Project ID, expected status and linked-project set to match a record in the refreshed collection before rendering the result.
- Existing response properties remain unchanged; metadata is additive. No live database action was performed.

### Focused tests

- API Dispatcher Contract Regression: **51/51 passed**, push run 50630124483, exact tested source/test head `fd28927658728e2475eb066c72e0e0ae59c51fba`.
- Progress Log Lifecycle Governance: **8/8 passed**, push run 50630124491 and pull-request run 50630129079.
- Weekly Report Contract: **21/21 passed**, pull-request run 50630129035.
- Weekly Report Mutation Recovery: **11/11 passed**, pull-request run 50630129050.

The identity-bound mutation response change is source/mock tested. Browser interaction, Apps Script runtime, live Sheets, real portfolio visibility and multi-user concurrency remain operational residual risks.


## 23. Remaining mutation response hardening — tranche B10 (2026-12-20)

The final mutation-response sweep found several callbacks still accepted generic `success:true` without proving the target identity and Project scope. These are now corrected additively:

| Workflow | Server response | Frontend confirmation |
|---|---|---|
| Team Workload save | Existing `assignment` record includes `Assignment_ID` and `Assigned_Project_ID`. | UI now requires nonblank/matching Assignment_ID and exact Assigned_Project_ID matching the active Project. |
| Procurement delete | `success:true`, `status:'DELETED'`, `entityType:'Procurement'`, `recordId`, `projectId`. | UI checks every field before refreshing the Procurement list. |
| Financial delete | `success:true`, `status:'DELETED'`, `entityType:'Financial_Monitoring'`, `recordId`, `projectId`. | UI checks every field before refreshing the Financial list. |
| Draft Weekly Report delete | `success:true`, `status:'DELETED'`, `reportId`, `projectId`. | UI checks report identity and Project before refreshing. |
| Weekly Report void | `success:true`, `status:'VOIDED'`, `reportId`, `projectId`, `report.Report_Status:'Voided'`. | UI checks report identity, Project and persisted lifecycle state before refreshing. |
| Administrator password reset | `success:true`, `userId`. | UI requires exact User_ID match before telling the Administrator the reset succeeded or that the temporary password may be shared. |

The response additions do not alter database schema or business lifecycle rules. The older unreferenced legacy user-table handler remains dormant; the active user management UI uses the identity-checked handlers.

### Exact source/mock verification

- API Dispatcher Contract Regression: **53/53 passed**, run 50630764325 at source/test head `15d8efbd63f869459ffb28efb2757d0b552a5923`.
- WP-SI01 Consolidated Source Regression: **294/294 passed**, run 50630783611 at `fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f`, including `tests/user_admin_mutation_integrity.test.js`.
- Progress Log Lifecycle Governance: **8/8 passed**, runs 50630783562 (push) and 50630787465 (pull request).
- Weekly Report Mutation Recovery: **11/11 passed**, run 50630787477.
- Weekly Report Contract: **21/21 passed**, run 50630787481.
- All listed workflows completed successfully. Code.gs and index.html at `fcfae2e24383e8ad2a600acd1c64ab4c993a7a9f` are identical to the tested application-source blobs at `1bf9cdb7fc412a9c29a51721853cb4e4f097c30f`; the frontend API alignment test is identical to the tested file at `15d8efbd63f869459ffb28efb2757d0b552a5923`.

**Disposition:** The identified F05 identity-confirmation gaps for these active UI mutation paths are source-remediated and covered by the focused source/mock suites. Browser acceptance, live Apps Script behavior, live user accounts and multi-user runtime remain unverified.


## 24. Digest trigger and Client Presentation form-to-API crosswalk — tranche B11

### Scheduled digest configuration

The schedule modal submits exactly:

- `enabled` from the enable checkbox (boolean);
- `frequency` from DAILY/WEEKLY select (default WEEKLY);
- `hourOfDay` as a numeric hour (default 8);
- `projectId` from explicit scope selector (blank means portfolio);
- `recipients` from the recipient text area.

Server contract enforces Administrator authority, whole-hour 0–23, at most 50 valid email addresses, and at least one recipient when enabled. It creates/verifies the replacement trigger before committing the configuration, then cleans up older triggers. The UI requires `success:true`, a returned `config` object and finite `activeTriggerCount` before rendering the new schedule. Trigger creation/cleanup/audit partial states are explicit server errors; no real trigger was installed or run during this source review.

### Client Presentation

The current form submits:

- `projectId` from the selected Project;
- `focusScope` from the scope selector;
- `wbsIds[]` from the selected WBS scope (bounded to 200 by server);
- `customModules[]` from checked module toggles;
- `audienceTone` (default Executive Steering Committee);
- `deckTitle` (max 200 characters);
- `customPrompt` (max 4,000 characters).

The UI accepts a published deck only when the response has `success:true`, nonblank `deckId`, a `deck.slides[]` array and HTTPS `shareUrl`. The server enforces privileged management role, Project edit, Client Presentation Export and source-module view permissions for selected scope. Unknown custom modules are filtered; WBS IDs must belong to the Project. The server returns `deckId`, `shareToken`, `shareUrl` and full `deck` payload. The public tokenized deck route is intentionally separate from the private dashboard API dispatcher.

**Disposition:** Digest schedule and Client Presentation request/response contracts are source-reconciled. Actual Apps Script trigger lifecycle, mail dispatch, AI/deck generation, Drive publishing and browser rendering remain unverified. No trigger, email or presentation was created during this audit.

## 25. B12 — Digest trigger state and Client Presentation boundary findings (2026-12-20)

The current B11 request/response crosswalk was rechecked against the exact UI and server implementations. Three additional source-level mismatches were found:

| Finding | Exact source behavior | Contract gap | Required correction / test |
|---|---|---|---|
| SI07-F14 | apiSaveDigestTriggerConfig returns cleanupWarning after old-trigger deletion failure; renderDigestScheduleContent_ ignores it. apiGetDigestTriggerStatus counts all matching handler triggers, while runScheduledPmoDigestTrigger_ ignores stale UIDs. | Admin UI can hide incomplete cleanup and count stale inert triggers as active. | Expose configured trigger count and stale count separately; render cleanup warning on save and refresh; test cleanup failure, status refresh and stale-trigger no-dispatch. |
| SI07-F15 | UI uses Number(hourInput.value ?? 8); blank string becomes 0. Server defaults only absent/null/empty-string values to 8 and accepts 0. | Clearing the hour field silently means midnight rather than documented default 08:00. | Preserve blank/default 8 while keeping explicit 0 valid; test blank, 0, 8 and invalid bounds. |
| SI07-F16 | UI collects every checked WBS ID; server silently applies .slice(0, 200). | A deck can be published successfully with only the first 200 selected WBS records, without informing the user. | Enforce 200 in UI and reject >200 server-side; test 200/201 boundary and exact fact-packet scope. |

These findings do not invalidate the B11 field inventory; they identify edge cases in state reporting, default normalization and selection completeness. No source or test changes are authorized by this audit entry alone. F14–F16 await owner disposition. Browser/runtime/trigger/email/AI/Drive acceptance remains reserved for the final operational stage.
## 26. B13 — API inventory, response-key index and failure-callback sweep (2026-12-20)

### API method and allowlist parity

- Current dashboard scan: **75 direct private API invocation expressions**, covering **71 distinct private API methods**.
- All 71 methods have server definitions across Code.gs, DigestDispatchLedger.gs and Security.gs and all 71 are in PMS_API_ALLOWLIST_.
- Three additional allowlist entries are not called through the dashboard method syntax: apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth (owner-approved dormant compatibility endpoints), plus apiLoginWithGoogleCredential (separate Google credential login route).

### Additional top-level read-response keys transcribed

| API | Top-level response keys observed in current source |
|---|---|
| apiGetBootstrapData | success, context, scope, settings, users |
| apiGetSessionContext | success, context OR success, error (failure branch) |
| apiGetProjectReferenceNames | project, mainWbs, subWbs, activities, employees |
| apiGetProjectEmployeeDirectory | success, employees |
| apiGetProjectModuleReportData | success, project, module, generatedAt, currentProgress, records |
| apiGetSystemReadinessStatus | success, spreadsheetName, spreadsheetId, userEmail, role, isGlobalViewer, assignedProjectsCount, totalSheetsInWorkbook, schemaVersion, totalSchemaTabs, schemaValid, missingCriticalTabs, missingRequiredTabNames, missingOptionalTabs, missingOptionalTabNames, headerIssueTabs, headerMismatchDetails, duplicateHeaderDetails, blankHeaderDetails, extraWorkbookTabs, extraWorkbookTabNames, activeProjectTriggers (nullable), triggerCheckAvailable, tabChecks |
| apiGetProjectControlRegistry | success, registryKey, idCol, records, mainWbs, subWbs, permissions |
| apiGetTeamWorkloadData | success, projectId, assignments, resourceRollup, mainWbs, subWbs, permissions | F78 validates Project-only assignment rows and reconciles employee rollups against assignment detail using backend status exclusions and incremental rounding; stale callbacks are rejected. |
| apiGetProcurementFinancialData | success, projectId, procurementItems, financialItems, mainWbs, summary, schemaCompatibility, schemaDiagnostics, permissions |
| apiExportPhase10ReconciliationReport | success, projectId, rowCount, truncated, maxExamplesPerIssueType, includesCellValues, csvContent |
| apiGetProgressAndWeeklyReports | success, project, logs, weeklyReports, mainWbs, subWbs, activities, allActivities, wbsHierarchyDepth, permissions |
| apiGetEscalationsData | success, escalations[], candidates[], counts:{total,open,criticalOrHigh,suggested} | UI validates explicit success, unique Escalation_ID, PROJECT/PORTFOLIO scope, normalized linked Project counts, candidate source/severity and summary consistency; late callbacks after Project change are ignored. |
| apiGetSnapshotsAndTemplatesData | success, activeProjectId, current, snapshots |
| apiGetPmoDigestDispatchLedger | success, records, ledgerInitialized (records may be empty when the ledger tab is absent) |
| apiReconcilePmoDigestDispatch | success, status, dispatchId |
| apiCreateDatabaseBackupCopy | success, id, name, url |
| apiCreateDatabaseTemplateCopy | success, id, name, url, schemaVersion, tabCount, headerCount |
| apiMigrateDatabaseSchemaV7 | success, status, schemaVersion, operationId, migratedTabs; successful migration also returns backupId and backupUrl |
| apiRestoreDatabaseFromGoogleSheet | success, operationId, restoredTabCount, schemaTabCount, headerCount, updated, backupUrl, backupId, preservedWorkbookOnlyTabs; handled partial outcome returns success:false, uncertain, operationId, backup and attempted/completed-tab details |
| apiStartFreshDatabase | success, operationId, backupName, backupUrl, clearedTabs, optionalTabsNotPresent, rowsCleared, preserved, publicPresentationTokensRevoked |

This is a top-level response-key index only. Nested row/record properties, all conditional variants, and every mutation method's returned identity/lifecycle shape still require the complete per-method crosswalk. The dispatcher does not define a universal JSON error envelope: server exceptions use the Apps Script failure callback.

### Frontend failure-callback sweep and new finding

The current UI callsite sweep found one direct API call without a failure callback: refreshUsersList() calls apiGetBootstrapData() with a success handler only. It is called after user-status mutation confirmation; if the refresh fails, the old list remains without a visible refresh-failure state. This is recorded as SI07-F17 in the alignment audit. Other examined direct callsites had explicit failure callbacks or shared request wrappers; the Gantt conditional calls and nested restore flow were checked as shared/nested chains, not misclassified as missing handlers.

**Required disposition:** Add a failure callback to refreshUsersList() that clearly distinguishes the confirmed status mutation from the failed list refresh; add a focused UI regression. F17 awaits owner disposition. No source/test change was made by this review.
## 27. B14 — Mutation response confirmation sweep (2026-12-20)

| Finding | Current UI/server mismatch | Required contract / regression |
|---|---|---|
| SI07-F18 | Shared Gantt callback for leaf Activity progress and Task quick-update rejects only explicit success:false; null or malformed response closes the modal and refreshes as success. | Require success:true, matching Activity_ID/Sub_WBS_ID, Project_ID and roll-up confirmation. Test null, empty, wrong identity and valid response for both endpoints. |
| SI07-F19 | WBS archive/delete results omit Project_ID, so UI can only check record type/ID/archive state. Progress Log review and baseline capture return Project_ID in their record but UI checks only Log_ID/Baseline_ID. | Add Project_ID to WBS typed results and validate scope in all four paths. Test wrong-Project response rejection. |
| SI07-F20 | Digest reconciliation UI checks success:true only, although server returns status and dispatchId; response omits Request_Key. | Return Request_Key and require exact key, requested status and nonblank dispatchId. Test mismatched key/status and malformed response. |
| SI07-F21 | Schema migration treats any response except ALREADY_CURRENT as completed; Start Fresh treats any resolved response as completed. Neither strictly validates success:true and required operation/backup/result fields. | Require success:true and exact recognized status plus operation ID, backup reference and expected arrays; unknown response must show inspect/no-retry guidance. Test malformed and valid responses. |

These are source-only findings. The backend's authorization, ownership checks, compensation/journaling and thrown-error paths remain in place; the gaps concern frontend confirmation of the actual returned result. No implementation or test change was made. F18–F21 await owner disposition.
## 28. B15 — API signature and argument-count parity (2026-12-20)

| Check | Result |
|---|---|
| Direct private API call expressions | 75 |
| Distinct private API methods | 71 |
| Methods with server definitions | 71/71 |
| Methods present in dispatcher allowlist | 71/71 |
| Excess-argument callsites | 0 |
| Missing required arguments | 0 |
| Trailing optional/legacy omissions | 2 |

The two omissions are `apiSaveProgressLog(..., payload)` without the legacy `applyToSchedule` parameter (accepted but unused by the current locked helper) and `apiToggleUserStatus(userId, setActive)` without the optional audit `reason` (server supplies a deterministic default). No required argument mismatch was found. This is signature parity only; the complete field-level and nested-response crosswalk remains open.

## WP-SI07 — Approved F14–F21 remediation implementation checkpoint (2026-12-20)

The owner approved all eight findings F14–F21. Bounded source/UI corrections have been implemented on the existing development branch; focused regression coverage was added and wired into the API Dispatcher Contract workflow. This section supersedes earlier statements that F14–F21 awaited owner disposition.

Implemented:
- F14: Digest status counts only the configured trigger UID; stale matching triggers are reported separately and cleanup warnings are shown to administrators. The configured trigger UID is not exposed in the UI response.
- F15: A blank trigger-hour input maps to the documented default 08:00; explicit 0 remains valid.
- F16: Client Presentation selection is visibly capped at 200 WBS items; the server rejects payloads above 200 instead of silently truncating them.
- F17: User-list refresh now has a failure callback that distinguishes a confirmed status mutation from a failed list refresh.
- F18: Gantt quick-update requires explicit success, the exact Activity_ID or leaf Activity Sub_WBS_ID, matching Project_ID and the correct roll-up response field (rollSummary for Task quick-update; rollupSummary for leaf Activity progress).
- F19: WBS archive/delete typed responses now include Project_ID; the UI checks Project scope for archive/delete, Progress Log review and baseline capture.
- F20: Digest reconciliation returns Request_Key; the UI requires exact Request_Key, requested resolution status and a nonblank Dispatch_ID.
- F21: Schema-v7 migration and Start Fresh UI handlers fail closed on malformed/unknown success responses. Start Fresh's typed success now includes backupId, which the UI verifies with operationId, backupUrl, clearedTabs and counts.

Implementation commits: 952baea7583a7292d7da23c36096cd7d1927a0cf and fd7445c3a6de2f710ebb566f4ea274bbbb9075fc; focused test/workflow commit: e163847fe9b1d6b66450ce3efd199c77847e3771.

The new tests/wp_si07_f14_f21_regression.test.js covers the eight finding groups and is included in .github/workflows/api-dispatch-contract.yml. Exact-head CI is currently pending; do not mark the remediations regression-verified until the focused workflow and relevant existing workflows finish successfully on the exact tested head. The branch remains PR #109 Draft/open/unmerged; main remains untouched. No deployment, Apps Script runtime, browser, live Sheets/Drive, trigger execution, email dispatch or paid service was used.

WP-SI07 remains ACTIVE / IN PROGRESS. Full nested response-property coverage for all 71 private dashboard APIs and the residual exact schema-v7 form/header crosswalk remain open. WP-SI08 remains DEFERRED / NOT STARTED and retains the original WP-SI07 scope.


## WP-SI07 F14–F21 exact-head regression verification (2026-12-20)

The focused F14–F21 regression suite was added to the API Dispatcher Contract workflow. The first run exposed a missing Administrator-context stub in the F14 isolated test fixture; the fixture was corrected and the full workflow rerun. The corrected exact tested commit is 62381e122934156803279e31f05a8626171c193d.

Successful GitHub Actions evidence on that exact commit:
- API Dispatcher Contract Regression: run 50636399818 — success (includes tests/wp_si07_f14_f21_regression.test.js).
- Progress Log Lifecycle Governance Regression: run 50636399811 — success.
- Weekly Report Mutation Recovery Regression: run 50636404136 — success.
- Progress Log Lifecycle Governance Regression: run 50636404121 — success.
- Weekly Report Contract Regression: run 50636404147 — success.

The initial API Dispatcher run on e163847fe9b1d6b66450ce3efd199c77847e3771 failed only because the F14 test fixture omitted isPhase17Admin_; the fixture was corrected and the exact-head rerun passed. Do not treat this as an application-code failure. These are Node.js source/mock tests, not Apps Script runtime, browser, live spreadsheet, trigger execution or email-delivery acceptance.

Latest exact source/test head: 62381e122934156803279e31f05a8626171c193d. Latest branch head after documentation-only updates: 0e27343538679014886e7e31b9d03a1f62b16c90. PR #109 remains Draft/open/unmerged; main is untouched. WP-SI07 remains ACTIVE / IN PROGRESS pending the remaining 71-method nested response-property review, exact schema-v7 form/header crosswalk and final exit review. WP-SI08 remains DEFERRED / NOT STARTED.


## 29. B16 — Nested API response consumer audit and additional findings (2026-12-20)

The frontend inventory is 75 direct call expressions / 71 distinct API methods: 26 read-model methods and 45 mutation/export/database/administration/dispatch/presentation methods. All 71 were previously confirmed defined and allowlisted. B16 began tracing nested UI consumer paths and exact server return shapes, including delegated renderers and state-backed render functions.

| API / response branch | Server contract | Frontend consumer contract |
|---|---|---|
| `apiGetExecutiveDashboardData` | `projectRows[]`, `overallocatedPeople[]`, `auditLogs[]`, `reportText`, `moduleVisibility.*`, `summary.*`; project rows expose project identity/status, financial amounts/variance, progress quality and resource-overallocation values. | Executive dashboard renderer consumes the summary KPIs, project row fields, audit row aliases and report text. |
| `apiGetProjectOverviewData` | Explicit projections for `mainWbs[]`, `subWbs[]`, `activities[]`, `orphanTasks[]`, `deliverables.*`, `milestoneSummary.*`, `risks.*`, `issues.*`, `weeklyNarratives[]`, plus project summary. | Overview renderer consumes project, WBS arrays, deliverable/risk/issue counts/status maps, milestone summary, orphan tasks and weekly narratives. |
| `apiGetProjectEmployeeDirectory` | `{success, employees:[{name, employeeId, position}]}`. | Responsible-person datalist consumes `employees[].name`, `employeeId`, `position`. |
| `apiGetProjectReferenceNames` | Direct map object: `project`, `mainWbs`, `subWbs`, `activities`, `employees`; no success envelope by design. | Record-details modal caches the direct lookup maps by Project. |
| `apiGetDigestTriggerStatus` | `config.*`, `activeTriggerCount`, `staleTriggerCount`, `cleanupWarning`, `history[]`. | Digest schedule renderer consumes all those fields. |
| `apiGetSystemReadinessStatus` | `tabChecks[]` with `key`, `tabName`, `label`, `critical`, `present`, `headersMatch`; schema mismatch/duplicate/blank detail arrays; missing/extra tab-name arrays; nullable trigger count plus availability flag. | Readiness renderer displays tab rows and exact header exceptions. Validator checks summary/count/name/schema consistency; trigger inventory is current-user-visible only. |
| `apiGetPresentationScopeOptions` | `mainWbs[]` / `subWbs[]` option projections, `progressSummary.*`, `counts.*`, `decks[]`. | Presentation form requires arrays and consumes WBS IDs/parent IDs/names/status/progress/weights and deck list. |
| `apiUpdateLeafActivityProgress` | `activity`, `rollupSummary`. | Shared Gantt callback uses `rollupSummary` only for leaf Activity progress. |
| `apiQuickUpdateGanttActivity` | `activity`, `rollSummary`. | Shared Gantt callback uses `rollSummary` only for Task quick-update. |
| `apiReviewProgressLog` | `log`, `rollupSummary`, `application` (`applied`, reason/target and roll-up details when applicable). | Current UI validates Log_ID/Project_ID but ignores the application outcome; F24. |
| `apiRestoreDatabaseFromGoogleSheet` | Success requires operation/backup identity, tab counts, updated tab list and preserved-tab list; uncertain failure includes stage and partial tab details. | Current UI only requires `success === true` for the success branch; F25. |

### New response/process-flow findings (pending owner disposition)

| Finding | Severity | Source/UI evidence | Recommended contract |
|---|---|---|---|
| F22 — Manual backup/template file creation does not verify typed file result | Medium | Both UI callbacks display `name` / `url` without checking success, file ID or URL. Backup creation can precede a failing audit write. | Require typed success and file reference; expose uncertain post-copy/audit outcomes and do not invite blind duplicate retries. Template additionally validates schema version/tab/header counts. |
| F23 — Restore status message hardcodes 29 tabs | Low | Schema-v7 manifest has 30 tabs and preflight uses `plan.length`; UI confirmation is dynamic but subsequent status says 29-tab replacement. | Use the preflight's actual count; remove hardcoded scope. |
| F24 — Progress Log review ignores schedule application result | Medium | Server can return approved `log` plus `application.applied:false` and reason; UI confirms only Log_ID/Project_ID. | Display separate approval and schedule-application outcomes, including reason/target and audit inspection guidance. |
| F25 — Restore UI accepts incomplete typed success | Medium | UI checks only `success === true`; server success also returns operation ID, backup ID/URL, updated tabs and consistent counts. | Fail closed on missing IDs/references/arrays/count mismatches; show inspect/no-blind-retry state. |
| F26 — Legacy user-status handler accepts any resolved response | Medium | Active `handleToggleUserActive()` success callback ignores returned user; newer handler checks exact User_ID and Is_Active. | Require `success === true`, matching User_ID and requested Is_Active; refresh/inspect otherwise. |

No F22–F26 source/test changes were made; they await owner disposition. This is a partial nested response crosswalk, not completion of all 71 methods. Exact schema-v7 UI form/header reconciliation and operational acceptance remain open.

## 30. B17 — Schema-v7 30-tab ownership and form/header crosswalk (2026-12-20)

Manifest: **30 tabs / 462 ordered headers**. All eight current application source files were read. The 25 primary tabs match DB_CONFIG.TABS; configured logical names for the execution hierarchy are Module, Activity, and Task. Five optional ancillary tabs are Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations, and PMO_Digest_Dispatches.

| Tab | Active form / API owner | Header mapping disposition |
|---|---|---|
| Users | User administration | Canonical profile fields stored; Project scope normalized in Project_Assignments; legacy Assigned_Project_IDs retained for migration backfill. |
| Escalations | Escalation editor | Scope_Type stored; project links in normalized link table. |
| Escalation_Project_Links | Escalation backend | System-generated. |
| Auth_Credentials | Authentication / user admin | Server-managed credential fields. |
| Auth_Sessions | Authentication | Server-managed session lifecycle. |
| Client_Presentations | Client Presentation generator / Presentation.html | Configuration, selected WBS JSON, deck JSON and public token stored by server. |
| Role_Permissions | Governance read-only matrix / seeding | No active direct-edit form/API. |
| Project_Assignments | User administration | Normalized project/user/role/status rows are runtime scope source. |
| Audit_Logs | Audit helpers | Server-generated. |
| System_Settings | Controlled settings / digest schedule | Server-controlled key/value configuration. |
| Projects | Project Register | Project form mapped; calculated hierarchy/progress metadata is server-owned. |
| Module | Module editor | Module form mapped; legacy WBS metadata preserved. |
| Activity | Activity editor | Activity form mapped; legacy WBS metadata preserved. |
| Task | Task editor / Gantt | Task form mapped; dependencies normalized to Schedule_Dependencies. |
| Schedule_Dependencies | Task dependency APIs | Server-normalized records. |
| Project_Baselines | Baseline capture | Server-generated immutable revisions. |
| Progress_Updates | Progress Log form/review | Canonical log fields mapped; correction ID validated and embedded in Notes prefix, not a separate header. |
| Milestones | Registry form | B4 confirmed zero absent UI fields; Risk_Rating exception does not apply. |
| Deliverables | Registry form | B4 confirmed mapped. |
| Permits | Registry form | B4 confirmed mapped. |
| Risks | Registry form | B4 confirmed mapped; Risk_Rating derived by server. |
| Issues | Registry form | B4 confirmed mapped. |
| Repository_Links | Registry form | B4 confirmed mapped. |
| Weekly_Reports | Weekly Report form/lifecycle | B7 confirmed request/snapshot/lifecycle mapping. |
| Team_Workload | Workload form | B5/B8 confirmed assignment mapping. |
| Approvals | Registry form | B4 confirmed mapped. |
| Procurement_Logistics | Procurement form/Phase 10 adapter | B5 alias mapping and strict compatibility behavior documented. |
| Financial_Monitoring | Financial form/Phase 10 adapter | B5 alias mapping and strict compatibility behavior documented. |
| PMO_Snapshots | Snapshot capture API | UI Idempotency_Key maps to persisted Request_Key. |
| PMO_Digest_Dispatches | Digest dispatch/reconciliation | Server-owned idempotent ledger. |

### Exact semantic exceptions

1. Users.Assigned_Project_IDs is a legacy migration/backfill field, not the runtime source of user scope. Database.gs imports it only when no active normalized Project_Assignments exist. It is therefore not an unused header.
2. Department_Or_Team and Role_ID are compatibility aliases in user record objects; canonical Users columns are Department and Role_Name.
3. Progress Log Correction_Of_Log_ID is validated by the API and embedded in Notes as [Correction of <id>]; no normalized column exists in schema v7.
4. Task.Sub_Sub_WBS_ID is in the schema manifest but has no reference in the eight current application source files. F27 records it as a candidate excess header; no live data values were inspected and no removal is authorized.

F27 (candidate excess Task header) and F28 (Notes-based correction reference vs normalized column) await owner disposition. This crosswalk does not authorize a live schema change. Actual Google Sheets header/data verification remains reserved for the final operational stage.

## 31. B18 — F22–F26 approved UI/API response corrections

| Finding | UI/API contract now enforced | Verification |
|---|---|---|
| F22 | Backup success requires success, ID, name and URL. A post-copy audit failure returns the created file reference plus auditWarning; the UI does not imply the backup failed or invite a duplicate retry. Template additionally requires schemaVersion, positive tabCount and headerCount. | Focused F22 regression. |
| F23 | Restore status reports preflight.importedTabCount, not a hardcoded tab count. | Focused F23 regression. |
| F24 | Approved Progress Log must include an application result. applied:false is displayed separately from the approval decision with reason/target; missing application result is treated as uncertain. | Focused F24 regression. |
| F25 | Restore completion requires operationId, backupId, backupUrl, updated[], preservedWorkbookOnlyTabs[], nonblank updated tab names, restoredTabCount equal to both updated.length and preflight.importedTabCount, schemaTabCount equal to preflight.schemaTabCount, and headerCount equal to preflight.expectedHeaderCount. | Focused F25 regression. |
| F26 | User status confirmation requires success, exact User_ID and exact requested Is_Active value; mismatch triggers refresh/inspection guidance. | Focused F26 regression. |

Focused suite result: 21/21 passed. The suite is wired into the Progress Log Lifecycle GitHub Actions workflow. Exact-head CI at 62aa74b6cd35c4e7e033d6b490f475251f596fa7: 14/14 checks successful. No live Drive/Sheets mutation was used. F27/F28 remain deferred schema design decisions; all-API nested response matrix and WP-SI07 exit review remain open.

## 32. B19 — Additional read-model consumer contracts and F29

Thirteen read-model API/renderer pairs were traced: alert thresholds, bootstrap, cross-module work, escalations, portfolio, PMO digest dispatch ledger, project module report, Project Register, role/access administration, schedule risk, session context, snapshots/templates and user list. Their principal top-level and nested collection fields align with the current renderers. The digest ledger deliberately removes Recipients_Fingerprint before returning records to the UI.

| Finding | Evidence | Proposed correction |
|---|---|---|
| F29 — Cross-module Activity filter uses legacy Sub_WBS value | API emits module='Activity'; UI option submits 'Sub_WBS'; renderer filters by strict equality, so selecting the option yields no Activity rows. Option label also retains legacy Sub_WBS (Tasks). | Use value='Activity' and current Activity label; add regression for exact-equality filter behavior. No server or schema change. |

F29 awaits owner disposition. F14–F26 are implemented; F27–F28 remain deferred schema decisions. This read-model tranche does not complete the full 71-method response crosswalk.

## 33. B20 — F29 cross-module Activity filter correction

| API field | Frontend control | Renderer predicate | Corrected contract |
|---|---|---|---|
| `items[].module = 'Activity'` | `#cw-module-filter` | `it.module !== st.moduleFilter` | Activity option submits `Activity` and is labeled Activity; Activity rows remain visible under this filter. |

Regression executes `renderCrossWorkContent_` with an Activity row and verifies rendered output and selected option. Exact-head CI: 14/14 successful at `671cd41e888f87893fe77ac1d0370bebb77ea627`. No API/database schema change. Browser acceptance remains pending final operational validation.


## 34. B21 — Remaining read-response consumer tranche and F30–F31 (2026-12-20)

| API / route | Backend response contract | Frontend consumer / disposition |
|---|---|---|
| `apiGetProjectWbsAndSchedule` | `success`, `progressSummary`, `rollupWeightBasis`, `legacyProgressMethod`, `mainWbs[]`, `subWbs[]`, `activities[]`, `progressIntegrity`, `dependencies[]`, `dependencyIntegrity`, hierarchy depth and WBS/Schedule capability flags including `canManageWbs`, `canCreateActivities`, `canEditActivities`. | WBS loader validates success and stores the response; tree/dependency renderers consume the arrays and integrity projections. The Task editor's separate `editActivity()` guard reads `APP_STATE.wbsData.canEditTasks`, which the API does not return. See F30. |
| `apiGetGanttAndBaselines` | `success`, project with effective progress/data-quality state, Module/Activity/Task collections, orphan-task and dependency-integrity diagnostics, baselines and edit/approval capability flags. | Gantt loader and renderers consume project progress, baselines, orphan/dependency warnings and capability flags. No additional top-level mismatch found in this tranche. |
| `apiGetProjectControlRegistry` | `success`, `registryKey`, `idCol`, raw canonical `records[]`, Module lookup rows `mainWbs[{id,name}]`, Activity lookup rows `subWbs[{id,parentId,name}]`, and `permissions{create,edit,delete,approve}`. | F75 validates the requested registry key, Project-scoped unique record identities, lookup row types and boolean permissions before state assignment; stale module/Project callbacks are ignored. |
| `apiGetProgressAndWeeklyReports` | `success`, scoped `project`, `logs[]`, `weeklyReports[]`, Module/Activity lookup rows, active `activities[]`, `allActivities[]`, hierarchy depth and granular Progress/Weekly permission flags. | Phase 8 state and renderers consume the returned project, log/report collections, WBS selectors and permissions. Approved-vs-applied Progress Log semantics remain governed by F24. |
| `apiGetProjectReferenceNames` | Purpose-built lookup maps: `project`, `mainWbs`, `subWbs`, `activities`, `employees`; this endpoint intentionally returns a directory object rather than a generic success envelope. | Record-details modal stores the directory and uses it for reference-name resolution; failure callback resets loading state. |
| `apiGetDigestTriggerStatus` | `success`, `activeProjectId`, `isAdmin`, `configStatus` (`VALID`/`NOT_CONFIGURED`/`INVALID`/`UNAVAILABLE`), `configError`, `triggerInventoryAvailable`, `triggerInventoryScope:'CURRENT_USER'`, `config{enabled,frequency,hourOfDay,recipients,projectId}`, nullable active/stale counts, cleanup warning and `history[]`. Recipients are redacted for non-administrators. | F79 validates explicit inventory availability/scope and nullable counts; F14 validates configured UID vs stale triggers; WP-CR04 tests invalid/unavailable config and scheduled fail-closed behavior. Save confirmation fails closed when trigger verification is unavailable. |
| `apiGetSystemReadinessStatus` | `success`, spreadsheet/user/role context, tab counts, missing-critical count, trigger count and `tabChecks[]{key,tabName,label,critical,present}`. | Readiness renderer consumes all returned counters and each tab-check property. The Activity entry is currently labeled `Sub-WBS / Tasks`; see F31. |
| `apiGetPublishedClientDeckByToken` (public presentation route) | Invalid/missing tokens return `success:false,error`; published token returns `success:true,deck` after server-side payload sanitization. | `Presentation.html` validates the token, checks `success`, and passes `result.deck` to the renderer. The public route's response shape matches its consumer. |

### SI07-F30 — WBS Task editor checks a capability the API never returns

**Severity:** Medium. The Task Edit action is rendered when `canEditScheduleActivity_()` sees `data.canEditActivities` as true. However, the click handler `editActivity()` exits unless `APP_STATE.wbsData.canEditTasks` is truthy. The `apiGetProjectWbsAndSchedule` response exposes `canEditActivities`, not `canEditTasks`; therefore the displayed Task Edit action cannot open the editor. The existing WBS Leaf test's negative assertion checks `data.canEditTasks` and misses the actual state-qualified property reference.

**Recommended bounded correction:** use the same `canEditActivities` capability in `editActivity()` and add a regression that extracts the actual `editActivity` function, requires the returned capability name and rejects `canEditTasks`. No backend or schema change is needed.

### SI07-F31 — System Readiness labels the Activity tab with legacy terminology

**Severity:** Low. `apiGetSystemReadinessStatus` returns the canonical `Activity` tab with label `Sub-WBS / Tasks`; `renderCutoverReadinessContent_()` renders `tabChecks[].label` directly. This conflicts with the approved Project → Module → Activity → Task vocabulary.

**Recommended bounded correction:** change the label to `Activity` and add a regression asserting the API's readiness-tab label matches the canonical hierarchy. No sheet name, API key, or schema header changes are needed.

F30/F31 await owner disposition. No source changes are authorized by this audit entry. B21 covers the listed read-response consumers only; the complete 71-method nested request/response, mutation lifecycle and schema-field crosswalk remains open.


## 35. Owner disposition — SI07-F30 / SI07-F31 implemented; package retirement (2026-12-20)

| Finding | Owner disposition | Implemented correction | Regression |
|---|---|---|---|
| SI07-F30 | Approved | `editActivity()` now checks `APP_STATE.wbsData.canEditActivities`, matching the WBS API response capability. | WBS Leaf Regression extracts `editActivity`, asserts the correct capability and rejects `canEditTasks`. |
| SI07-F31 | Approved | System Readiness Activity tab label changed from `Sub-WBS / Tasks` to `Activity`. | WBS Leaf Regression asserts the canonical Activity label and rejects the legacy label. |

WP-SI08 and WP-FIN01 are removed from the active programme and future roadmap by owner direction. Prior material remains historical only. F27/F28 and financial/currency/EVM policy questions remain unresolved limitations to be disclosed in WP-SI07 exit reporting and the owner's live validation. WP-SI07 remains the final active source-development work package; user-led live testing follows source-level closure.


## 36. B22 — Full current-source API inventory and syntax revalidation (2026-12-20)

### Exact source set

All eight current application source files were re-read at the active branch: `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `DigestDispatchLedger.gs`, `ProgressMeasurement.gs`, `Security.gs`, `index.html`, and `Presentation.html`. This corrects the earlier partial source scan that initially omitted the separate digest-ledger file from the first API-definition count.

### API method parity

| Measure | Current source result |
|---|---:|
| Direct private API invocation expressions in dashboard | 75 |
| Distinct dashboard private API methods | 71 |
| Dashboard methods with a server definition | 71 / 71 |
| Dashboard methods in `PMS_API_ALLOWLIST_` | 71 / 71 |
| Allowlist entries total | 74 |
| Allowlist entries without dashboard callers | 3 |
| Dashboard methods missing a definition or allowlist entry | 0 |

The three allowlist entries without dashboard callers are `apiImportDatabaseFromGoogleSheet` (approved compatibility alias to restore), `apiSaveProjectWbsDepth` (fixed-depth compatibility endpoint), and `apiLoginWithGoogleCredential` (separate authentication route). `apiDispatch` is the transport dispatcher and is not counted as a private business API.

### Static syntax checks

- `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `DigestDispatchLedger.gs`, `ProgressMeasurement.gs`, and `Security.gs`: each compiled successfully with a JavaScript syntax-only compile.
- `index.html`: the single inline application script compiled after replacing its one Apps Script template expression (`<?!= JSON.stringify(googleClientId || '') ?>`) with an empty JavaScript string solely for parsing. No application source was altered.
- `Presentation.html`: inline JavaScript compiled successfully without source transformation.
- No `Schedule_Activities` or `Sub-WBS` string remains in the eight current application source files. The canonical hierarchy remains Project → Module → Activity → Task; internal physical legacy tab identifiers such as `Main_WBS` / `Sub_WBS` are preserved for compatibility and are not user-facing UI labels.

### Exact tested-source equivalence

At the documentation checkpoint, the following current application/test blobs were byte-identical to source/test commit `bda0903bb1b2b6b35346213b53838af1db79454a`:

| File | Blob SHA |
|---|---|
| `Code.gs` | `a3d012e3737465fd001f91c7aaede0cb9c925e71` |
| `Database.gs` | `be8dbefac85ecdf0a993c59350a2890528294056` |
| `DatabaseSchema.gs` | `95d9f62c817af7e52635178f3860fc3c61073511` |
| `DigestDispatchLedger.gs` | `51507db1db930130beb78e3cd2441ddc6927e083` |
| `ProgressMeasurement.gs` | `4aa13498bcc8b6a65d2e4a49a050cfdd85435b13` |
| `Security.gs` | `cb2c44ff51ef1dc7e1d5cb0ec86badae37cfa600` |
| `index.html` | `316a3ffbad1932f5ad4dbc507dca1c4bdc4aa4b9` |
| `Presentation.html` | `ecc74e4ac5077826b04035fa630c73cd641a622d` |
| `tests/wbs_leaf_regression.test.js` | `dae7d4c5b08828cf95f540315b2d3ce04a9b4141` |

Commit `bda0903bb1b2b6b35346213b53838af1db79454a` had **15/15 push-triggered GitHub Actions workflows successful, 0 failed**. This is source/mock CI evidence only; it is not runtime/browser/Sheets/identity acceptance.

### B22 disposition and remaining work

- No new missing API definition, allowlist mismatch, syntax defect, or legacy `Schedule_Activities` / `Sub-WBS` source string was found in this tranche.
- The API parity check does not complete the nested response contract: wrapper-to-locked-helper return shapes, optional/conditional response branches, nested record fields, caller-specific success checks and schema persistence mappings still require final reconciliation across the full 71-method set.
- Schema v7 remains 30 application-owned tabs / 462 ordered headers. No schema/header or live workbook change is proposed by B22.
- The intentionally disabled database-template generation remains disabled because the documented Procurement/Financial field-contract differences are unresolved. Do not enable it as part of documentation completion.
- F27/F28 and the financial/currency/EVM questions formerly associated with F02/F03 remain unresolved limitations. WP-FIN01 retirement does not resolve them.

**Next:** finish the remaining nested mutation/read response and schema-field crosswalk; reconcile all conditional success/failure paths; then prepare the WP-SI07 source-level exit review and owner-led live-validation checklist. WP-SI07 remains ACTIVE / IN PROGRESS.


## 37. B23 — Historical SI07-F32 source finding (superseded by B24)

This section preserves the original pre-remediation finding for audit traceability. Its statements describe the source before owner approval and implementation; they are not the current disposition. See Section 38 / B24 for the implemented stage-tracking, audit and frontend reconciliation contract.

**Historical disposition:** The finding was pending owner approval when first recorded. The owner subsequently approved remediation, which is implemented and source-regression verified.


## 38. B24 — SI07-F32 implementation and verification crosswalk

| API mutation | Stage-tracked write sequence |
|---|---|
| `apiCreateUser` | Authentication-table preparation (password login only), Users profile, trusted-admin registration (Administrator only), credential creation (password login only), project assignments, CREATE_USER audit |
| `apiUpdateUser` | Authentication-table preparation (after User_ID/existing-profile validation), Users profile, conditional credential disable, conditional session revocation, conditional trusted-admin email changes, legacy assignment sync, canonical assignment sync, UPDATE_USER audit |
| `apiToggleUserStatus` | Users active flag, conditional session revocation, conditional trusted-admin email change, status audit |
| `apiAdminDeleteUser` | Authentication-table preparation (after target/permission validation), DELETE_USER intent audit, conditional session deletion, conditional credential deletion, conditional assignment deletion, Users profile deletion, conditional trusted-admin removal, DELETE_USER_COMPLETED audit |
| `apiAdminResetPassword` | Credential reset, session revocation, RESET_PASSWORD audit |

**Response contract:** pre-write failure returns `success:false`, `partialFailure:false`, `outcome:'rejected'`; post-write failure returns `success:false`, `partialFailure:true`, `outcome:'uncertain'`, operation, User_ID, completed stages, failed stage, journaled flag and error. Normal successful response shapes remain unchanged.

**Audit:** partial failure uses existing `Audit_Logs` action `USER_ADMIN_PARTIAL_FAILURE`; deletion uses intent `DELETE_USER` and completion `DELETE_USER_COMPLETED`. No schema change.

**UI:** all five flows refresh the user list after uncertain results or transport failures and instruct inspection of Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs before retrying. Password reset includes a no-sharing warning.

**Recovery boundary:** no automatic rollback is claimed or attempted because the multi-write helpers and credential/session/deletion side effects are not proven safely reversible. If audit writing fails, `journaled:false` is explicit and manual reconciliation is required. This is not an ACID transaction or exactly-once guarantee.

**Tests:** 14 focused user-admin regression tests; WP-SI01 consolidated run `50644569690` passed **299/299**; latest test commit `4161dda9d27b42e9ce2de3859d4bb3c7f8392e80` completed **5/5 triggered workflows successfully**; subsequent final source commit `eccf4dc84b4389e88c5533055ea6a18ea9b8f02a` completed **17/17 push-triggered workflows successfully**. Source syntax parsing passed. Live Apps Script/browser/Sheets/identity validation remains deferred to the owner.


## 39. B25 — SI07-F33 Team Workload mutation outcome crosswalk

| Operation | Attempted stages | Confirmed success envelope | Partial/uncertain envelope |
|---|---|---|---|
| Create | Assignment record inserted → CREATE audit written | { success:true, assignment } | success:false, partialFailure:true, outcome:'uncertain', operation, projectId, assignmentId, completedStages, failedStage, journaled, error |
| Update | Assignment record updated → UPDATE audit written | { success:true, assignment } | Same bounded uncertain envelope |
| Delete | Assignment row deleted/cache invalidated → DELETE audit written | Existing typed deletion confirmation with status:'DELETED', entityType:'Team_Workload', recordId, projectId, operationId | Same bounded uncertain envelope |

Pre-write validation/permission rejection is outcome:'rejected' with no partial-write claim. Failure after a write attempt is treated as uncertain even if the failing helper may have thrown before persistence; the system does not guess. Partial failure journaling uses existing Audit_Logs action TEAM_WORKLOAD_PARTIAL_FAILURE; journaled:false explicitly reports failure to record that journal. No compensation, schema change, or atomicity guarantee is claimed. UI refreshes on uncertain results and transport failures and instructs inspection of Team_Workload/Audit_Logs before retrying.


## SI07-F33 — Team Workload mutation recovery (APPROVED / IMPLEMENTED — 2026-12-20)

Owner approved bounded partial-failure recovery for Team Workload create, update and delete. The implementation uses the existing Audit_Logs and Team_Workload tables only; no schema, tab, permission or financial-policy changes were made.

- Added ordered mutation context and stage tracking. Create tracks the assignment insert and CREATE audit; update tracks the assignment update and UPDATE audit; delete tracks row deletion/cache invalidation and DELETE audit.
- Before each write-capable stage, the stage is marked as attempted. It is added to completedStages only after the helper returns successfully.
- Pre-write rejection returns success:false, partialFailure:false, outcome:'rejected'. Once a write has been attempted, failure returns success:false, partialFailure:true, outcome:'uncertain', operation, project/assignment IDs, completed stages, failed stage, journaled and error.
- The failure path attempts an existing Audit_Logs entry with action TEAM_WORKLOAD_PARTIAL_FAILURE. If that write also fails, journaled:false makes the missing journal explicit.
- No automatic rollback or row recreation is attempted. A failed insert/update/delete helper or audit operation can leave its exact persistence outcome unknown; stage tracking is not an ACID transaction or exactly-once guarantee. Operators must inspect Team_Workload and Audit_Logs before retrying.
- Frontend save/delete handlers now recognize explicit uncertain results, refresh the Team Workload view and broader data after uncertain responses or transport failures, and warn against blind retries. Normal successful response shapes remain unchanged.
- Added failure-injection regressions for create write failure, update audit failure, delete audit failure, and frontend uncertain/transport refresh behavior. Existing allocation/date/WBS validation tests remain in place.

**Verification boundary:** source-level Node.js regression and exact-head GitHub Actions are required before marking this finding verified. Live Apps Script, browser and Google Sheets acceptance remain reserved for the owner after WP-SI07 source closure.


### SI07-F33 exact-head source verification

- Implementation/test commit: 2462832bc2fb2b95f548cdb7a87ab65229740b47; final assertion-format correction: 333986e0bd4059386886db6d0c6eac749025fa74.
- Team Workload suite is included in WP-SI01 Consolidated Source Regression. Exact-head run 50646372530 passed **307/307 tests, 0 failed**, including create write-failure, update audit-failure, delete audit-failure, and frontend uncertain/transport refresh tests (test numbers 128–131 in that run).
- Exact-head GitHub Actions at 333986e0bd4059386886db6d0c6eac749025fa74: **17/17 completed successfully, 0 failed**. This includes WP-SI01, WP-SI02, API Dispatcher, database schema/import, WBS, progress, permission, weekly-report and recovery suites.
- An earlier exact-head run on 2462832bc2fb2b95f548cdb7a87ab65229740b47 exposed one legacy source-test assertion expecting a space in the Assigned_Project_ID object property. The source formatting was corrected without changing behavior; the final exact-head rerun passed all 17 workflows.
- Static/source CI evidence only. No Apps Script runtime, browser, live Google Sheets/Drive, user identity or operational acceptance was performed.
- F33 is now **IMPLEMENTED / SOURCE-REGRESSION VERIFIED**. WP-SI07 remains ACTIVE / IN PROGRESS pending the remaining API response/schema crosswalk and final source-level exit review.


## 40. B26 — SI07-F34 Project Controls registry mutation contract gap


## SI07-F34 — Project Controls registry mutation recovery gap (PENDING OWNER DISPOSITION — 2026-12-20)

### Source evidence

- apiSaveProjectControlRecordLocked_ validates the configured registry payload and scope, then directly calls updateRecordById_ or insertRecord_ followed by writeAuditLog_. It has no mutation stage context or partial-failure response. If the primary record write completes but its audit write fails, the caller receives a failure even though the record may already have changed.
- apiDeleteProjectControlRecordLocked_ deletes the configured registry row and then writes its audit entry. If audit writing fails, no bounded partial-failure journal or explicit uncertain outcome is returned.
- submitControlsRegistryForm and deleteControlsRegistryRecord validate normal success envelopes, but their transport/server failure handlers only display an error. They do not refresh the registry or direct the operator to inspect the target record and Audit_Logs before retrying.
- Existing Project Controls tests cover required fields, enumerations, date/URL validation, WBS scope, allowlisted fields and typed deletion confirmation. They do not inject record-write/audit-write failures for registry create, update or delete.

### Recommended bounded correction

Reuse the SI07-F33 recovery pattern for the Project Controls registry's create/update/delete paths: stage tracking before each write attempt; preserve normal success envelopes; return an explicit rejected result before writes and an uncertain partial-failure result after a write attempt; attempt an existing Audit_Logs journal entry with registry key, Project_ID, record ID, completed stages and failed stage; set journaled:false if that journal also fails; and refresh the registry UI after uncertain results or transport failures with inspect-before-retry guidance. Do not add schema, do not claim atomicity, and do not attempt automatic rollback of registry rows.

**Owner decision required:** approve or narrow SI07-F34 before implementation. No code, schema, live data, permission or operational behavior has been changed for this finding.


## 41. B27 — SI07-F34 approved implementation and exact-head verification

SI07-F34 is **APPROVED / IMPLEMENTED / SOURCE-REGRESSION VERIFIED**; this section supersedes the pending-disposition record in B26. The Project Controls registry create/update/delete APIs now stage-track primary record and audit writes, return rejected vs uncertain outcomes according to whether a write was attempted, and best-effort journal uncertain outcomes through existing Audit_Logs action `PROJECT_CONTROLS_REGISTRY_PARTIAL_FAILURE`. The journal reports `journaled:false` if its own write fails. Successful response shapes remain unchanged; no schema changes, automatic rollback, atomicity or exactly-once guarantee is claimed.

Frontend handlers refresh registry/broader state and instruct inspect-before-retry after uncertain or transport failures. Failure-injection and UI regressions pass **9/9**. Exact tested commit `5a78fddbed626f9369bcfb2580ae61708782028f`: **7/7** associated push/PR workflow runs successful, 0 failed (focused Project Controls runs 50647067602 and 50647071807; Progress Log Lifecycle 50647067635 and 50647071776; Weekly Report Mutation Recovery 50647071777; Weekly Report Contract 50647071795; WP-SI02 Source Integrity 50647067727).

Source/mock CI only. Apps Script runtime, browser, live Sheets/Drive and identity/role acceptance remain deferred. WP-SI07 stays ACTIVE pending remaining nested response/schema and conditional process-flow reconciliation and final exit review.


## 42. B28 — SI07-F35 API inventory and PMO digest ledger response crosswalk

Current branch scan: **80** frontend API invocation expressions; **72** distinct `api*` names including `apiDispatch`; **71** distinct private dashboard APIs. All 71 are defined across the six root Apps Script source files and present in `Security.gs`'s `PMS_API_ALLOWLIST_`. The 74-entry allowlist has three non-dashboard direct callsites (`apiImportDatabaseFromGoogleSheet`, `apiLoginWithGoogleCredential`, `apiSaveProjectWbsDepth`); these are not missing dashboard APIs. This supersedes historical 75/77 expression totals while retaining the 71 private-method count.

| API | Server fields | UI fields / gate | Status |
|---|---|---|---|
| `apiGetPmoDigestDispatchLedger` | `success`, `records[]`, `ledgerInitialized`; record fields exclude `Recipients_Fingerprint`. | Requires `success === true`; array-guards records; consumes Dispatch_ID, Status, Request_Key, Project_ID, Dispatch_Type, Recipients_Count, Subject, Created_At, Updated_At, Error_Code and Reconciliation_Notes. | Aligned |
| `apiReconcilePmoDigestDispatch` | `success`, `requestKey`, `status`, `dispatchId`. | Requires explicit success plus matching request key, requested resolution/status and nonblank dispatchId. | Aligned |

Existing digest-ledger/integrity and dispatcher-contract tests cover the state machine, duplicate prevention, response identity, authorization, definitions and allowlist. No application defect was found in this audited slice. Continue remaining API-family nested response and conditional process-flow crosswalk; this is not WP-SI07 closure or operational acceptance.


## 43. B29 — SI07-F36 Cross-Module Work Activity date-field mismatch

**Pending owner disposition.** The Activity collection in `apiGetCrossModuleWorkData` is read from the canonical Activity sheet. Schema-v7 Activity fields include `Baseline_Start_Date`, `Baseline_Finish_Date`, `Actual_Start_Date`, and `Actual_Finish_Date`. The API's current date candidate lists omit both baseline fields and omit Actual_Finish_Date. Baseline-only Activity rows can therefore produce no start/end window; absent end date prevents overdue/due-soon classification from the baseline target. The UI renders the returned window/risk state without recalculating it.

**Bounded recommendation:** include canonical baseline start/finish fields in the existing Activity fallback lists and Actual_Finish_Date as the final finish fallback; preserve existing legacy aliases and ordering semantics. Add a deterministic regression for baseline-only dates and due-state classification. No schema, new feature, or risk-threshold change. No source change until owner approval.


## 44. B29 — SI07-F36 Cross-Module Work Activity date mapping — CLOSED

Implemented in `Code.gs` `apiGetCrossModuleWorkData`: Activity start fallback now prioritizes `Baseline_Start_Date`, retaining `Planned_Start_Date`, `Start_Date`, and `Actual_Start_Date`; finish fallback prioritizes `Baseline_Finish_Date`, retains all prior legacy aliases, and uses `Actual_Finish_Date` last. No schema, risk threshold, permission, UI feature or live data change.

Two deterministic regressions added to `tests/wp_si07_frontend_api_alignment.test.js` for baseline-only date window / overdue and due-soon classification, Actual_Finish_Date fallback, and field ordering. Final focused dispatcher suite: **69/69 passed, 0 failed** (run 50648060991). Latest source head `582b35710695dee46e73d3e8b5beea6ed3943605`: **15/15 push** and **4/4 PR** workflows successful. F36 closed at source level only; WP-SI07 remains active and operational validation remains deferred.


## 45. B30 — SI07-F37 Project Overview null-to-zero presentation mismatch

**Owner approved; implementation committed; CI verification pending.** 

When Project progress is unavailable, `apiGetProjectOverviewData` sets effective Module actual progress to `null`. Its weekly-narrative projection previously calculated `Earned_Weight` with `mainAssignedShare(w) * effectiveActual / 100`, which coerces null to zero. The frontend also rendered `Actual_Progress` and `Earned_Weight` through `Number(value || 0)`, displaying unavailable values as zero.

**Implemented bounded correction:** backend preserves null for earned weight when effective actual is null. Frontend uses `formatProjectProgress_` for Current WBS Actual, Earned Weight and Assigned Weight. The shared formatter displays null/undefined as `N/A` while retaining valid zero as `0.0%`. No calculation, schema, permission, or feature changes.

Two tests added to `tests/wp_si07_frontend_api_alignment.test.js` for backend null preservation and UI null-versus-zero behavior. Source/test head: `8ae38ea06a5f27d81825a51f2a26b3148650034c`. Exact-head push runs 50648844360 (Progress Log Lifecycle Governance Regression) and 50648844423 (API Dispatcher Contract Regression) were queued and had not started at last check. F37 is therefore implemented but not yet CI-verified; keep it open pending completed exact-head runs.


## 46. B30 — SI07-F37 Project Overview null-to-zero mismatch — CLOSED

Implemented and verified at source level. Backend preserves `Earned_Weight: null` when effective Module progress is unavailable; the frontend narrative formats Current WBS Actual and Earned / Assigned Weight through `formatProjectProgress_`. Null/undefined displays N/A; numeric zero remains 0.0%. No progress calculation, schema, permission, or feature change.

Two focused F37 regressions were added to `tests/wp_si07_frontend_api_alignment.test.js`. Exact tested source/test head `3707e2951e15d2d8a3c0291f7329351e7c46df4b`: API Dispatcher Contract Regression **71/71 passed** (run 50649207295); Progress Log Lifecycle Governance Regression **22/22 passed** (run 50649207296); all **4/4 PR workflows** succeeded (50649211052, 50649211022, 50649210978, 50649210963). Initial test-only regex syntax issue was corrected and the final exact-head run passed.

F37 closed at source level only. WP-SI07 remains active; no merge/deploy/live operational acceptance.


## 47. B31 — SI07-F38 Portfolio Progress Unavailable KPI field missing

**Pending owner disposition.** `renderKPIs` includes a `Progress Unavailable` card bound to `k.progressUnavailableProjects`. The portfolio loader passes `pRes.kpis` directly into `renderKPIs`. In `apiGetPortfolioData`, unavailable visible projects are already counted in `progressUnavailableCount`, but the returned `kpis` object omits `progressUnavailableProjects`. No other source path supplies the field; the UI therefore displays a dash instead of the count.

**Bounded recommendation:** add `progressUnavailableProjects: progressUnavailableCount` to the existing `kpis` response and add focused API/source contract plus frontend consumption regressions. This exposes only a count derived from the already permission-filtered and user-filtered visible project set. No schema, calculation, permission, or feature change. No source change until approved.


## 48. B31 — SI07-F38 Portfolio Progress Unavailable KPI field missing — CLOSED

Owner approved the bounded correction. `apiGetPortfolioData` now returns `kpis.progressUnavailableProjects` from its existing `progressUnavailableCount`. The counter remains scoped to the existing access-filtered and user-filtered visible Project set. The existing `index.html` KPI card already consumed `k.progressUnavailableProjects`, so no UI change was needed. No schema, calculation, permission, or feature change. Two focused regressions were added to `tests/wp_si07_frontend_api_alignment.test.js`.

Exact tested source/test head `68747c3d480f8b2554f04a4b949334e2c9f2afb6`: API Dispatcher Contract **73/73 passed** (run 50649509177); Progress Log Lifecycle Governance **22/22 passed** (run 50649509184); associated PR workflows **4/4 successful** — Weekly Report Contract 21/21 (50649514619), Project Controls Registry Mutation Recovery 9/9 (50649514624), Weekly Report Mutation Recovery 11/11 (50649514603), Progress Log Lifecycle Governance 22/22 (50649514615). F38 closed at source level only; WP-SI07 remains active.


## 49. B32 — SI07-F39 Gantt archived Task filtering differs from WBS/Schedule

**Pending owner disposition.** `Security.gs:isTruthySheetFlag_` recognizes `true`, `TRUE`, `YES`, and `1` as archived. `apiGetProjectWbsAndSchedule` uses this helper to exclude archived Task/Activity rows. `apiGetGanttAndBaselines` uses only an uppercase string comparison to `TRUE` for its Task/Activity rows, so archived rows marked `YES` or `1` remain in its returned `activities` collection. This can make Gantt show archived Tasks that the WBS/Schedule view excludes.

**Bounded recommendation:** replace the Gantt Task/Activity filter with `!isTruthySheetFlag_(r.Is_Archived)` and add tests for all accepted archive flag values and active/blank values. No schema, hierarchy, dependency, permission, or feature change. No source change until approved.


## 50. B33 — SI07-F39 Gantt/WBS archive flag normalization — CLOSED

The Gantt API now uses `isTruthySheetFlag_` for Module, Activity, and Task archive filtering. The WBS/Schedule endpoint's Module filter was also aligned to the same helper; both endpoints now use the shared archive interpretation for all three hierarchy levels. Boolean true and normalized TRUE/YES/1 are archived; false/blank remain active. No schema, hierarchy, dependency, permission, or feature change.

Two focused regressions added. Exact tested head `2da562266fc5f3a3ce3ea13b445a958eac68b207`: API Dispatcher Contract 75/75 (50650853696), Progress Log Lifecycle Governance 22/22 (50650853705), PR workflows 4/4 — Registry Mutation Recovery 9/9 (50650857442), Weekly Report Mutation Recovery 11/11 (50650857468), Weekly Report Contract 21/21 (50650857451), Progress Log Lifecycle Governance 22/22 (50650857462). F39 closed at source level only; WP-SI07 remains active.


## 51. B34–B37 — F40 to F43 shared archive semantics — CLOSED

- **F40:** normalized eight Module/Activity/Task archive filters across Progress & Weekly Reports (3), Team Workload (2), Controls Registry (2), and Procurement/Financial (1). Exact head `5e24e76002c8b8fac10f597db345ae2c2e35a435`: API 76/76; Progress Log 22/22; four PR workflows 9/9, 11/11, 22/22, 21/21 — all successful.
- **F41:** Portfolio default archived-Project filter now uses the shared helper while retaining access-first filtering and privileged `includeArchived` authorization. Exact head `7bfab1a3e0e6f237841245df05e5c249d831758a`: API 77/77; Progress Log 22/22; four PR workflows 21/21, 22/22, 9/9, 11/11 — all successful.
- **F42:** all ten import-preflight active/inactive hierarchy checks use the shared helper. Exact head `911691e13470b1692038969dd46c8ff8cde327ad`: preflight 24/24; WP-SI02 182/182; WP-SI01 307/307; Progress Log 22/22; four PR workflows 9/9, 11/11, 22/22, 21/21 — all successful.
- **F43:** Project Controls WBS scope, WBS projection, parent-chain validation, and progress summary use shared archive semantics. Exact final source/test head `dcd048654a92667c5699a33a1b872306290db98a`: API 79/79; Progress Measurement 12/12; WBS Leaf 105/105; WBS Consumer Parity 141/141; WP-SI01 307/307; WP-SI02 182/182; preflight 24/24; associated PR workflows successful (9/9, 21/21, 11/11, 22/22).

All F40–F43 changes use the existing archive helper; no schema, permission model, hierarchy, progress formula, or feature change. Source-level closure only; WP-SI07 remains active.


## 52. B38 — SI07-F44 Frontend archive flag parity — CLOSED

The five remaining `index.html` archive checks (Activity editor active-Task checks ×2, Gantt progress guard, Project Register archived display, archive/restore confirmation) now use `isArchivedFlag_`, matching server semantics for boolean true and TRUE/YES/1. Added a focused regression. `Presentation.html` had no archive comparisons. No API/schema/permission/feature change.

Exact tested head `c2ee41388a23b565d9c0a2128a25ccef8232d84e`: API 80/80, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, Progress Reporting Output Security 7/7; all 12/12 triggered push workflows successful. F44 source-level closure only.


## 53. B39 — WBS/Schedule and Gantt/Baselines read-response crosswalk — CLOSED

Source-level response/consumer parity confirmed for `apiGetProjectWbsAndSchedule` and `apiGetGanttAndBaselines`. Their Module/Activity/Task arrays, dependencies/integrity, baseline and progress-quality/orphan fields, and capability flags match the active loaders/renderers/edit gates. Compatibility/summary fields not directly consumed by the current UI (including Gantt `progressIntegrity` alongside top-level orphan diagnostics and `canApprove`) were retained; no API breaking removal was made.

Two focused regressions added. Exact tested head `93a2acb603a4e48d5d989505a32935681b0e6c6a`: API 82/82, Progress Log 22/22, PR workflows 4/4 successful — Weekly Report Contract 21/21, Weekly Report Mutation Recovery 11/11, Project Controls Registry Mutation Recovery 9/9, Progress Log Lifecycle 22/22. No application source/schema change.


## 54. B40–B41 — F45 Project Overview and F46 Gantt unavailable-progress presentation — CLOSED

- **F45:** Project Overview weighted rows, earned-weight calculation, chart points, accessible summary and earned-weight total now preserve null progress and display N/A. Numeric zero remains zero.
- **F46:** Gantt Module/Activity/Task/orphan progress, earned weight, total and row labels now preserve null/unavailable values and render N/A; numeric zero remains zero. Non-finite values are guarded.

Exact tested head `87da27638c94816f2ce9a047bd2b752b9929f128`: API 84/84, Project Progress Integrity 37/37, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182; all 12/12 exact-head push workflows succeeded. Four associated PR workflows succeeded on the immediately preceding test commit. No backend calculation/schema/permission change. Source-level closure only.


## 55. B42 — SI07-F47 Progress Log unavailable-current-progress prefill — CLOSED

The Progress Log Task selection handler no longer converts `actualPct: null` to 0. It resets the percentage input for Quantity-based or unavailable progress, preserves numeric zero as a real value, clears stale prior-Task percentages on selection change, and displays an explicit warning not to assume zero. Added a focused regression.

Exact tested head `55c38b69272ba57c33e656d541b03ebdd54af664`: API 85/85, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182, Project Progress Integrity 37/37, Database Import Preflight 24/24; all 12/12 exact-head push workflows succeeded. Four associated PR workflows passed on the immediately preceding test commit. Source-level closure only.


## 56. B43 — SI07-F48 Portfolio API payload minimization — CLOSED

The Portfolio dashboard consumes 13 KPI fields. Removed six unconsumed KPI fields (`pendingPermitsAndApprovals`, `avgResourceUtilization`, procurement counts, budget and actual spend) and unused `moduleVisibility`. Removed the corresponding Permits, Approvals, Team_Workload, Procurement and Financial reads/calculations and unnecessary Phase 10 lock. Composite source permissions now cover only WBS_Schedule, Milestones, Risks, Issues and Deliverables, which the current Portfolio dashboard actually reads. Procurement/Financial functionality remains in their dedicated modules and Executive Dashboard. No visible feature/schema/permission grant change.

F48 regression and updated composite-permission/Phase 10 tests. Exact tested head `77249c73eb80d58164b139c476eae8629b2e0008`: API 86/86, Composite Permission 16/16, Database Schema 48/48, WP-SI01 306/306, Progress Log 22/22; 7/7 exact-head workflows and 4/4 PR workflows successful. Source-level closure only.


## 57. B44 — SI07 B40 Project Overview response-consumer crosswalk — CLOSED

`apiGetProjectOverviewData` top-level and nested response properties match the current Project Overview renderer, weighted chart, weekly narrative panel and client report output. Milestones are intentionally summarized as `milestoneSummary` rather than returned as a `milestones` array; Deliverable/Risk/Issue detail arrays are consumed by report output. No application source change.

Two focused source-contract tests were added/expanded. Exact tested head `9558bbd737ae8d017372fbeab14edd5933da7dde`: API 87/87, Progress Log 22/22, PR workflows 4/4 successful. Source-level closure only.


## 58. B45 — SI07-F49 Progress Log all-Task response consumer — CLOSED

The API returns both filtered `activities` for new log choices and `allActivities` for existing log edit resolution. The module loader now stores `res.allActivities` in `APP_STATE.phase8State`, with a fallback to `activities`, and the default state initializes the array. The edit handler reads the all-Task cache. Regression added; exact-head CI pending.


## SI07-F49 — CLOSED at source level (2026-12-21)

Exact-head verification completed. `apiGetProgressAndWeeklyReports` retains both arrays with distinct purposes: filtered `activities` for new Progress Log choices and `allActivities` for existing log edit resolution. `openProgressAndWeeklyReportsModule` now stores both in `APP_STATE.phase8State`, and the default state initializes `allActivities: []`. `editDailyLog` resolves an existing log's Task from the all-active-Task cache. This fixes the missing loader assignment without changing new-log eligibility or backend progress rules.

Exact tested source/test head `e1f56c723da5d69ef86d5f55ba710d05ddc016f8`: API Dispatcher Contract 88/88 (50655385379), Progress Log Lifecycle Governance 22/22 (50655385497); associated PR workflows 4/4 successful — Progress Log Lifecycle 22/22 (50655348969), Weekly Report Contract 21/21 (50655348948), Weekly Report Mutation Recovery 11/11 (50655348991), Project Controls Registry Mutation Recovery 9/9 (50655348932). F49 closed at source level only.


## 59. B46 — SI07 B41 Team Workload response-consumer crosswalk — CLOSED

`apiGetTeamWorkloadData` response fields align with the Team Workload loader and renderer: current-project assignments, accessible-project resource rollup, nested assignment summary fields, Module/Activity dropdown references, and permissions. No application source change. Added one focused source-contract regression.

Exact tested head `f28950d8c5938433a4221f50bee24c519c5bbf25`: API 89/89, Progress Log 22/22, Weekly Report Mutation Recovery 11/11; all successful. B41 source-level closure only.


## 60. B47 — SI07-F50 Registry internal row-index minimization — CLOSED

The Project Controls Registry API now strips `_rowIndex` from project-scoped records before returning them. The UI does not consume the internal sheet row index; record operations use stable record IDs. No visible behavior or schema change.

Exact tested head `c78e6e84e1a3446d8eb764a5f7331e891487f25f`: API 90/90, Database Schema 48/48, WP-SI02 181/181, WBS Consumer Parity 141/141, WP-SI01 306/306, Progress Measurement 12/12, Project Controls Registry Recovery 9/9, Import Preflight 24/24; 15/15 exact-head push workflows succeeded. Source-level closure only.
## 61. B48 — User Admin delete/status response identity confirmation — CLOSED

A source review of the complete User Admin mutation family confirmed the existing Add/Edit identity checks (F56/F57), password-reset target `userId` check, and delete/status response guards. Two response-confirmation improvements were made:

- Delete confirmation is now centralized in `isConfirmedDeletedUserResponse_`. It requires `success === true`, the exact normalized `deletedUserId`, and `retainedAuditHistory === true` before the UI claims the account was deleted and its audit history retained. Missing/false retention evidence follows the existing uncertain-result path and refreshes the user list.
- Both current and legacy user-status UI handlers now use `isConfirmedUserStatusResponse_`, which requires explicit success, the exact normalized `User_ID`, and the requested `Is_Active` state. Boolean and string sheet flags normalize consistently.

The backend delete endpoint already returns `retainedAuditHistory: true` after its intent/completion audit sequence; it does not delete `Audit_Logs`. The backend status endpoint returns the updated user record. No backend behavior, permissions, schema, records, or new feature changed. Existing user-admin partial-failure journaling and inspect-before-retry guidance remain intact.

Focused F58 regressions cover matching/mismatched delete identity, absent/false audit-retention confirmation, success flag, status identity, active/inactive state, boolean/string flags, and missing response data. An initial CI attempt exposed an outdated F26 static assertion tied to the previous inline status check; the test was updated to assert use of the shared helper and rerun.

Exact source head `44df2264c0058056f17b6fd5c1ce4ad97478904d`; test commit `815a71c2e754f9ffa3aa2b779caf266ac99ca766`.

Exact-source-head push regressions:
- API Dispatcher Contract: **100/100 passed** (run 50709104681).
- Database Import Preflight: **24/24 passed** (run 50709104685).
- Weekly Report Contract: **21/21 passed** (run 50709104699).
- Project Controls Registry Recovery: **9/9 passed** (run 50709104703).
- WBS Consumer Parity: **141/141 passed** (run 50709104701).
- Progress Reporting Output Security: **7/7 passed** (run 50709104705).

Associated PR checks also passed: Weekly Report Contract 21/21 (50709111334), Project Controls Registry Recovery 9/9 (50709111356), Weekly Report Mutation Recovery 11/11 (50709111386), and Progress Log Lifecycle 22/22 (50709111344). All six observed source-head push workflows and all four associated PR workflows succeeded. B48 is closed at source level only.
## 62. B49 — Schema-v7 independent header-owner parity — CLOSED

Supplementing the schema ownership inventory in the main WP-SI07 audit: all 30 schema-v7 manifest tabs / 462 ordered headers were reconciled with the 25 `DB_CONFIG.TABS` names and five optional application-owned tabs. The seven independently maintained arrays in Code.gs, Security.gs and DigestDispatchLedger.gs match their manifest entries in exact field order. See SI07-B43 in `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md` for the full tab/owner table.

`tests/database_schema.test.js` was expanded to compare the two previously omitted arrays, `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_`, against `Escalation_Project_Links` and `PMO_Digest_Dispatches` in the central manifest. Test commit: `dd29905b348410b5c08c5a71638a9ccc52fd33c9`. The stale workflow comment describing a 28-tab manifest was corrected to 30 tabs / 462 ordered headers in `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`.

Exact-head Database Schema Regression **48/48 passed**, run `50708782440`; the workflow log confirms checkout of commit `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`, which includes test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`. The new `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_` assertions are therefore CI-verified. No manifest, DB_CONFIG, workbook, live sheet, or schema data was changed.
## 63. B50 — Role Access Admin read-envelope and nested collection validation — CLOSED

`apiGetRoleAccessAdminData(projectId)` returns the typed read envelope `success`, `isAdmin`, `currentUser`, `currentRole`, `rolePermissions[]`, and `userAssignments[]`. The current UI consumes all six properties: it branches on `isAdmin`, renders session/role identity, and iterates both arrays to build the administrator tables. Non-administrator responses are expected to carry empty arrays, not omit the collections.

The loader previously returned silently when `res` was absent or `res.success` was falsy, leaving the modal in its loading state. It also accepted truthy non-boolean success and did not validate nested collection shapes before rendering. Added `isConfirmedRoleAccessAdminResponse_` to require `success === true`, boolean `isAdmin`, string `currentUser`/`currentRole`, and array `rolePermissions`/`userAssignments`. Invalid envelopes now show an explicit incomplete-response warning rather than leaving the spinner or passing malformed collections to the renderer. Transport failures retain their existing error path.

No backend response, permission, role policy, schema, user data or feature change. Added eight focused F59 cases covering valid admin/non-admin envelopes, string success, non-boolean admin flag, malformed arrays, missing identity and null response.

Exact source/test head `62f932724c8442e2ba298187208ce63fa4affb9f` (UI source commit `416d5ffd6b6718974bdc5a1fe45c9a5cc9bc4c98`). Exact-head CI:
- API Dispatcher Contract: **101/101 passed** (run 50709331425; F59 included).
- Progress Log Lifecycle push: **22/22 passed** (50709331327).
- Weekly Report Mutation Recovery: **11/11 passed** (50709337452).
- Project Controls Registry Mutation Recovery: **9/9 passed** (50709337511).
- Weekly Report Contract: **21/21 passed** (50709337488).
- Associated Progress Log Lifecycle PR workflow: **22/22 passed** (50709337513).

All six exact-head workflows succeeded. F59 is CLOSED at source level only; no live Apps Script/browser/Sheets/identity validation is implied.
## 64. B51 — Remove unreachable legacy User Admin renderer and preserve status-confirmation messaging — CLOSED

A complete callsite scan showed the older `renderAdminUsersSection` → `renderUsersTable` → `handleToggleUserActive` → `refreshUsersList` branch had no entry point from the active application. Its only references were internal to that obsolete block. The active UI initializes the current `renderAdminUsersTable` path and uses `handleToggleUserStatus` / `reloadAdminUsersList_`. Removed the unreachable four-function block (4,589 characters) rather than maintaining a second, stale bootstrap-response consumer and status mutation path.

Updated the F26 regression to target the active status handler. A first CI attempt exposed F17 still asserting the deleted legacy refresh function; the test was corrected to verify the active `handleToggleUserStatus` / `reloadAdminUsersList_` path. The active status success callback now passes `mutationConfirmed: true` to the refresh helper. If the subsequent list refresh fails, the UI explicitly states that the status mutation was confirmed while the list is stale; uncertain mutation paths call the refresh helper without that flag and do not claim success.

No backend, permissions, API payload, schema, or user record changed. This removes dead code and improves truthful mutation/refresh messaging.

Exact source/test head `b5e82c72a053c0200d90e6e10b59035c48095c1b` (UI source commit `7f35ffeadb8c6b6b319bb5a848daea7a3567447e`). Exact-head CI:
- API Dispatcher Contract: **101/101 passed** (run 50709735839).
- Progress Log Lifecycle push: **22/22 passed** (run 50709735825).
- Progress Log Lifecycle PR: **22/22 passed** (run 50709738466).
- Weekly Report Contract: **21/21 passed** (run 50709738427).
- Weekly Report Mutation Recovery: **11/11 passed** (run 50709738420).
- Project Controls Registry Mutation Recovery: **9/9 passed** (run 50709738367).

All six exact-head workflows succeeded. B51 is CLOSED at source level only.

## SI07-F60 — Bootstrap User Admin password-login capability parity (2026-12-21)

The initial `apiGetBootstrapData` User Admin projection omitted `Has_Password_Login`, although the active `renderAdminUsersTable` uses that field to decide whether to show Reset Password. The dedicated `apiGetUsersList` endpoint already derives the field from active `Auth_Credentials` rows. Consequently, the first table render could hide the action for password-login users and show a different action set after a later user-list refresh.

The bootstrap projection now derives a Set of User_IDs from active credential rows using the same `isTruthySheetFlag_` interpretation as `apiGetUsersList`, and returns only the boolean `Has_Password_Login` capability. Password hashes, salts, credential records and other authentication data are not returned. No authentication policy, reset authorization, UI feature, permission, database schema or live user data changed.

Added a behavioral regression with password-login, Google-only and inactive-credential users; it confirms only the active credential produces `Has_Password_Login: true` and asserts that credential secrets are not projected.

Exact source/test head: `96babfbf960f65f7cba598e41c8d61004518606f`.
- API Dispatcher Contract: **102/102 passed** (run 50710273587; includes F60).
- Progress Log Lifecycle push: **22/22 passed** (run 50710273593).
- Associated PR workflows: Progress Log Lifecycle **22/22** (50710278595), Weekly Report Mutation Recovery **11/11** (50710278519), Project Controls Registry Recovery **9/9** (50710278596), Weekly Report Contract **21/21** (50710278529).

All six exact-head workflows succeeded. F60 is closed at source level only. Live Apps Script, browser, Google identity, Sheets and operational acceptance remain pending owner-led validation.

## SI07-F61 — Project Employee Directory response validation and stale-project race protection (2026-12-21)

The responsible-employee suggestion loader previously treated any response with an `employees` property as usable, without requiring `success === true` or validating the nested employee entries. A malformed success envelope could be cached as a completed empty load, preventing retry and leaving stale suggestions visible. In addition, a response for a prior Project could arrive after the user switched workspaces and overwrite the new Project's employee options.

Added `isConfirmedProjectEmployeeDirectoryResponse_`, requiring exact requested/current Project identity, explicit success, an employee array, and the typed string fields emitted by the API (`name`, `employeeId`, `position`). The loader now ignores late responses for a no-longer-selected Project. For an invalid response belonging to the current Project, it clears stale suggestions and resets the load marker so the next focus can retry. Transport failures reset the marker only if the failed request still belongs to the selected Project.

No API/backend response, permission, assignment rule, schema, employee data or feature changed. Three focused regressions cover valid/empty and malformed envelopes, project identity mismatch, late prior-Project responses, stale suggestion clearing and retry behavior.

The first exact-head CI attempt exposed test-harness issues (a valid empty directory assertion and missing helper injection into isolated VM contexts); those assertions/stubs were corrected. Final exact source/test head: `3f00f9f31d615009cbce31c7fb7eebab445f2d7b`.
- API Dispatcher Contract: **105/105 passed** (run 50710692954; includes F60/F61).
- Progress Log Lifecycle push: **22/22 passed** (run 50710692937).
- Associated PR workflows: Progress Log Lifecycle **22/22** (50710697990), Weekly Report Contract **21/21** (50710697988), Project Controls Registry Recovery **9/9** (50710697972), Weekly Report Mutation Recovery **11/11** (50710697971).

All six final exact-head workflows succeeded. F61 is closed at source level only. Live browser, Apps Script runtime, Google identity, Sheets and operational acceptance remain pending owner-led validation.


## SI07-F62 — Project Reference Names response envelope and Project-scope isolation (2026-12-21)

The Project Reference Names API previously returned five unwrapped lookup maps without an explicit success flag or Project identity. The record-details modal accepted any returned object and cached it against the originally requested Project. A delayed response could therefore populate the lookup cache for the wrong active Project; a malformed response could be treated as a valid directory.

The API now rejects a blank Project_ID and returns an additive envelope with `success: true` and the normalized `projectId`, retaining the existing `project`, `mainWbs`, `subWbs`, `activities`, and `employees` maps unchanged. The active UI consumer now requires explicit success, an exact match between requested, returned, and currently selected Project IDs, and object-shaped lookup maps before caching. A response for a Project that is no longer selected is ignored; it cannot replace the active Project's cached directory. An invalid response for the active Project clears the cache identity rather than treating it as loaded.

Repository callsite scan confirmed the API has one active UI consumer in the record-details modal. No schema, table, permission rule, lookup content, or feature changed. Added regressions for response identity/shape, blank Project_ID rejection, and the API's additive envelope.

Exact source/test head: `d413947711d4d0b55665dc5b6f997aa1b653d227`.
- API Dispatcher Contract: **107/107 passed** (run 50711864365; includes F62).
- Progress Log Lifecycle push: **22/22 passed** (50711864364).
- Associated PR workflows: Progress Log Lifecycle **22/22** (50711869448), Weekly Report Mutation Recovery **11/11** (50711869428), Weekly Report Contract **21/21** (50711870349), Project Controls Registry Recovery **9/9** (50711869527).

All six exact-head workflows succeeded. F62 is closed at source level only. Live Apps Script, browser, Google identity, Sheets and operational acceptance remain pending owner-led validation.


## SI07-F63 / SI07-F64 — PMO Alert and Schedule Risk read-response contracts (2026-12-21)

**F63 — PMO Alert Thresholds.** The UI previously accepted any truthy `success` value and silently returned for incomplete responses. It now requires explicit `success === true`, exact requested/returned/current Project scope, numeric threshold/count fields, typed alert entries, the expected count availability indicators, and a text digest. The request captures the Project ID before dispatch; a response arriving after the selected Project changes is ignored and the modal displays a scope-change message. Invalid current-scope responses display a clear incomplete-response state rather than leaving the panel on its loading screen.

**F64 — Schedule Risk.** The UI previously accepted any truthy `success` value and silently returned for incomplete responses. It now validates explicit success, exact Project identity, the requested and current lookahead window, typed risk-item fields, numeric count fields, and the digest text. A response arriving after the Project or lookahead window changes is ignored and the modal reports that the scope changed. Invalid current-scope responses display a clear incomplete-response state.

No backend calculation, thresholds, date logic, risk classification, permissions, schema, stored data or features changed. The changes harden only the client read-response contract and stale-response handling. Added focused F63/F64 response validation regressions.

Exact source/test head: `f66aab2be68d67bf2e3c439375ad0dde62478e23`.
- API Dispatcher Contract: **109/109 passed** (run 50712477275; includes F62–F64).
- Progress Log Lifecycle push: **22/22 passed** (50712477300).
- Associated PR workflows: Progress Log Lifecycle **22/22** (50712482778), Weekly Report Contract **21/21** (50712482745), Project Controls Registry Recovery **9/9** (50712482698), Weekly Report Mutation Recovery **11/11** (50712482690).

All six exact-head workflows succeeded. F63/F64 are closed at source level only. Live Apps Script, browser, Google identity, Sheets and operational acceptance remain pending owner-led validation.


## Tranche B2 source verification update — SI07-F71 (2026-12-21)

`apiGetCrossModuleWorkData` and its only active frontend loader/renderer were reconciled. The existing API item fields (`module`, `label`, `projectId`, `projectName`, `recordId`, `title`, `startDate`, `endDate`, `daysDelta`, `owner`, `progressPct`, `status`, `riskState`) and `counts` are now checked before the renderer accepts the response. The frontend binds each load to the exact selected Project and lookahead window and uses a request sequence to ignore superseded callbacks. The backend response shape and calculation rules remain unchanged.

Exact tested head `d00878e77703a912e4e2fce2089c8577c175ed45`: API Dispatcher 122/122; all six exact-head push/PR workflows successful. Source/mock validation only.


## Tranche B2 source verification update — SI07-F72 (2026-12-21)

The Project Module Report API payload was reconciled with its only active report-export consumer. The response includes `success`, `project:{id,name}`, `module`, `generatedAt`, `currentProgress` and `records[]`. The UI now validates the exact requested Project and module, record objects and metadata before printing. `currentProgress` is required and quality-checked only for Project Progress; unavailable progress remains explicit null, while non-Progress modules require null. No backend payload/schema change.

Exact tested head `7a1553513d88ed1a96b6b2cdf619b013f666212a`: API Dispatcher 124/124; all six exact-head push/PR workflows successful. Source/mock CI only; actual browser print rendering remains for owner-led final validation.


## Tranche B2 source verification update — SI07-F73 (2026-12-21)

The Client Deck consumer is now aligned to the complete `apiGetPresentationScopeOptions` envelope. The backend echoes `projectId`; the UI verifies it against both the requested and currently selected Project before caching. The validator checks Module/Activity option rows, unique IDs, progress and weight types, explicit unavailable progress, counts and published-deck records. The loader prevents an older request or previous Project response from overwriting the current Client Deck scope.

Exact corrected test head `3fa0f6973aca82141e9fcecfecef2a2c1b1e475e`: API Dispatcher 126/126; all six exact-head push/PR workflows successful. Source/mock CI only; actual Client Deck rendering remains for owner-led final validation.


## Tranche B2 source verification update — SI07-F74 (2026-12-21)

The System Readiness API response was reconciled with the Cutover Readiness renderer. The UI now verifies the full typed envelope and the internal consistency of the tab-check/missing-critical summary before rendering. Its loader sequences requests and ignores responses after the selected Project context changes. No backend inspection or permission behavior changed.

Exact tested head `c802ade4a0633c93f04a5610e0a314f648c84690`: API Dispatcher 128/128; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F75 (2026-12-21)

The Project Controls Registry API response is now checked against the active loader/renderer contract. The UI verifies the selected registry key, ID column, every record's Project_ID and stable ID, Module/Activity lookup identities, and all four permission booleans before replacing registry state. A per-loader request sequence prevents old registry or Project callbacks from overwriting the current workspace.

Exact tested head `b04ecf93c1aa693e616fd397167359ca96a316e1`: API Dispatcher 130/130; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F76 (2026-12-21)

The Procurement/Financial response contract is now validated end-to-end at the current frontend consumer. The client requires the exact selected Project, Project-scoped records, Module lookup rows, numeric summary fields/counts, explicit nullable committed totals, both schema compatibility and diagnostics projections, and typed permission flags. It no longer accepts a partial success envelope and silently substitutes empty data. Overlapping loads and callbacks after Project changes are guarded by a request sequence.

Exact tested head `ac239952c7aff16360f0a4f518d3600d1a5bf5b9`: API Dispatcher 132/132; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F77 (2026-12-21)

The Progress/Weekly API response was reconciled with its active loader and edit/new-log consumers. The client now validates the Project progress projection and its quality/unavailable reason, unique Project-scoped logs/reports, Module/Activity/Task lookup fields, the all-Task edit-resolution collection, and all nine progress/weekly permissions. The API's permission-dependent empty Weekly Reports collection remains a supported outcome. The frontend rejects stale or malformed responses instead of defaulting missing fields.

Exact tested head `31afb817de4beb558370c10e192433f7abe82569`: API Dispatcher 134/134; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F78 (2026-12-21)

The Team Workload response is now validated at the current consumer. The client verifies the active Project's assignment rows, unique assignment IDs, lookup rows, permission flags and each cross-project employee rollup. The rollup check mirrors the server's active-status exclusions and incremental one-decimal rounding so it does not reject valid results due to a different aggregation order. Stale/superseded responses are ignored.

Exact tested head `ab07951b455b326e949cd0f9f2870bb878ef1fa5`: API Dispatcher 136/136; all six corrected exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F79 (2026-12-21)

The Digest Trigger Status contract now includes an explicit `activeProjectId` echo and the UI validates exact scope, trigger configuration, recipient redaction, counts, cleanup warning and recent dispatch history before rendering. The loader sequences requests and rejects stale Project context. Existing trigger UID and cleanup semantics remain governed by the earlier F14/F15 source findings.

Exact tested head `928890dc9cb13cc80f2b0a6b3dfd88237f0a838b`: API Dispatcher 138/138; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F80 (2026-12-21)

The Unified PMO Digest preview contract now includes `activeProjectId`; the frontend checks the response against the selected Project and the exact server-normalized thresholds/lookahead values. It validates digest text and count integrity before display and sequences overlapping requests. Existing digest aggregation and source permissions are unchanged.

Exact tested head `9f590ea7501f048d20625a38e8229d3d0daa3bcb`: API Dispatcher 140/140; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F81 (2026-12-21)

The PMO Digest Dispatch Ledger read contract now explicitly carries `activeProjectId`, and the UI validates the full bounded ledger envelope, identity uniqueness, allowed dispatch states, metadata and absence of the sensitive recipient fingerprint. Lazy/uninitialized and initialized-empty ledgers remain distinct valid outcomes. The loader is request-sequenced and rejects stale context.

Exact tested head `99713ed8067d8a12eddccd8f6d8d59e55c5dc50b`: API Dispatcher 143/143; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F82 (2026-12-21)

The Digest Trigger configuration mutation response is now reconciled to the exact submitted payload and the active Project context. The UI verifies normalized schedule fields, recipient/target Project, Administrator state, expected active trigger count and stale cleanup warning before displaying success. Context changes and mismatched outcomes do not masquerade as confirmed saves.

Exact tested head `8c37e8736a3e60fa0b1d589d33dbeef337d1bbb1`: API Dispatcher 145/145; all six exact-head push/PR workflows successful. Source/mock CI only.


## Tranche B2 source verification update — SI07-F83 (2026-12-21)

Manual digest dispatch now returns the request key and Project identity bound to the ledger reservation on both new and duplicate outcomes. The frontend checks exact key/scope, dispatch identity, recipient count and state semantics before releasing the browser idempotency key. PENDING/UNKNOWN retains the key and requires reconciliation. Existing send and ledger behavior is unchanged.

Exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`: API Dispatcher 148/148; all seven exact-head push/PR workflows successful, including WP-SI02 Source Integrity. Source/mock CI only.


## Tranche B2 / mutation continuation — SI07-F84 weighted recalculation Project binding (2026-12-21)

The Project weighted-progress recalculation UI previously accepted a successful summary without checking the originating Project identity or whether the selected workspace had changed. The shared calculation engine already returns `summary.projectId`, so this was corrected in the frontend without changing the API response or calculation engine.

The UI captures `requestedProjectId`, requires the active Project to remain identical, and validates the response's explicit success, exact summary Project ID, nonblank method and finite numeric planned/actual percentages within 0–100. The stale-context check precedes baseline messaging, Gantt percentage rendering and refresh operations. A stale result is not written into the active workspace; the UI directs the operator to inspect the original Project. No rollback is claimed.

Focused tests cover the response validator, malformed/mismatched values, blank context, and a delayed P1 callback after switching to P2. The delayed callback leaves the active Gantt values unchanged and does not invoke baseline display or refresh.

Exact tested source/test head `9f513fea607dc17a2adc0a71f44dfb9c411e2d66`; UI source commit `f09398f785b3da6c599bc5001b64428d33096942`. Exact-head CI **6/6 successful**: API Dispatcher **151/151** (run 50723230253; F84 tests 149–151), Progress Log Lifecycle push **22/22** (50723230000), Project Controls Registry Recovery **9/9** (50723233913), Weekly Report Contract **21/21** (50723233934), Weekly Report Mutation Recovery **11/11** (50723233962), and Progress Log Lifecycle PR **22/22** (50723233968).

F84 is source/mock complete only. Remaining WP-SI07 work is the non-digest mutation lifecycle and uncertain-outcome crosswalk, exact field-to-schema-v7 reconciliation, conditional failure-path review and complete source-level exit gate. No schema/data, backend calculation, permission, merge, deployment or live operational change.


## Tranche B2 / mutation continuation — SI07-F85 snapshot scope and idempotency isolation (2026-12-21)

The snapshot mutation consumer now validates both the mutation's exact request key/snapshot identity/Project and the refreshed read-model `activeProjectId`. The request captures its Project/portfolio scope once. Pending idempotency keys carry that scope; an unresolved key cannot be reused for a different Project. On a confirmed result, the key is retired. If the response arrives after a workspace switch, the original snapshot is acknowledged as captured but its read model is not cached or rendered into the newly selected Project. Uncertain outcomes retain the same key and scope. Existing server-returned scope fields were sufficient; no API/backend/schema/ledger change.

Focused tests: F85 scope validator, delayed callback/no-render behavior, cross-Project unresolved-key block; updated F05/F11 caller assertions and snapshot idempotency contract. First CI attempt found two stale test-only assumptions, which were updated. Final exact source/test head `02f698324ed5cd8a62bc9bd000a0e54944b8a067`. Exact-head CI **6/6 successful**: API Dispatcher **154/154** (run 50723689458; F85 tests 152–154), Progress Log Lifecycle push **22/22** (50723689461), Weekly Report Mutation Recovery **11/11** (50723694375), Weekly Report Contract **21/21** (50723694397), Progress Log Lifecycle PR **22/22** (50723694396), Project Controls Registry Recovery **9/9** (50723694338).

F85 is source/mock complete only. Remaining WP-SI07 work is the non-digest mutation lifecycle and uncertain-outcome crosswalk, exact field-to-schema-v7 reconciliation, conditional failure-path review and complete source-level exit gate. No schema/data, backend calculation, permission, merge, deployment or live operational change.


## Tranche B2 / mutation continuation — SI07-F86 Escalation workspace scope binding (2026-12-21)

The Escalations read-model now echoes `activeProjectId` from its normalized request scope. The read validator requires an exact match. Both escalation save and resolve capture the initiating workspace, pass it unchanged to the API and mutation validator, and check that the active Project remains the same before rendering the returned collection. Mutation confirmation continues to verify exact escalation ID, mutation scope, status and linked Project IDs. A valid response for a previous workspace is not rendered in the newly selected Project. Portfolio mutation scope remains distinct from the active read-model Project scope.

No authorization, portfolio authority, linked-project validation, persistence, audit, rollback or status rule changed; the response echo is additive. Focused tests cover exact read scope, mutation response scope, stale save and stale resolve. The first CI attempt found only two new test wording mismatches; assertions were corrected. Final exact source/test head `980b31ef81e8f877e7d646145db5ae44f723b7bc`. Exact-head CI **6/6 successful**: API Dispatcher **157/157** (run 50724116486; F86 tests 155–157), Progress Log Lifecycle push **22/22** (50724116507), Weekly Report Contract **21/21** (50724123190), Project Controls Registry Recovery **9/9** (50724123182), Weekly Report Mutation Recovery **11/11** (50724123257), Progress Log Lifecycle PR **22/22** (50724123197).

F86 is source/mock complete only. Remaining WP-SI07 work is the non-digest mutation lifecycle and uncertain-outcome crosswalk, exact field-to-schema-v7 reconciliation, conditional failure-path review and complete source-level exit gate. No schema/data, business rule, permission, merge, deployment or live operational change.


## Tranche B2 / mutation continuation — SI07-F87 WBS save callback Project isolation (2026-12-21)

Module, Activity and Task save handlers now capture the initiating Project ID and validate the returned record against that exact scope. Before baseline messaging, resetting the corresponding form or reloading WBS, the callback checks that the same Project is still active. Confirmed stale saves are reported against the original Project without resetting the current Project's unsaved form or refreshing its view. Unconfirmed stale outcomes also avoid refreshing the new workspace. WBS business rules, progress, baseline governance, API/backend and schema are unchanged.

Focused regression executes all three handlers with a delayed P1 response after switching to P2 and verifies no baseline message, form reset or refresh occurs. Exact tested source/test head `5fdd5de464e2b55465ac398497bbf5b1ed9fd437`. Exact-head CI **6/6 successful**: API Dispatcher **158/158** (run 50724391975; F87 test 158), Progress Log Lifecycle push **22/22** (50724391969), Progress Log Lifecycle PR **22/22** (50724396313), Weekly Report Contract **21/21** (50724396351), Project Controls Registry Recovery **9/9** (50724396415), Weekly Report Mutation Recovery **11/11** (50724396310).

F87 is source/mock complete only. Remaining WP-SI07 work is the non-digest mutation lifecycle and uncertain-outcome crosswalk, exact field-to-schema-v7 reconciliation, conditional failure-path review and complete source-level exit gate. No schema/data, business rule, permission, merge, deployment or live operational change.


## SI07-F88 — WBS archive/restore callback Project isolation — CLOSED (2026-12-21)

A source trace found that `archiveWbsRecord_` submitted the active Project ID but compared the returned `projectId` against the currently selected Project at callback time. If the operator switched Projects while the archive/restore request was pending, a response for the original Project was rejected against the new Project; the handler also lacked an explicit guard preventing the stale callback from refreshing the newly selected Project's WBS view.

The bounded correction now captures and validates a nonblank initiating Project ID before prompting or dispatching, sends that exact Project ID to `apiSetWbsRecordArchived`, confirms the returned record type, record ID, Project ID and archived state against the captured request, and checks the active Project again before refreshing. A confirmed stale response is reported as a completed archive/restore in the original Project and does not refresh the new workspace. An unconfirmed stale response also avoids refreshing the new workspace. No server-side archive/restore, parent-child, permission, audit, roll-up or schema rule changed.

Regression coverage exercises both archive and restore with a delayed P1 response after switching to P2, verifies the exact request scope, and confirms no P2 refresh occurs. A separate test confirms no request is dispatched without an active Project.

**Exact tested source/test head:** `ff0e2d264ba95999629a3eff1c52e4bc005a8730` (source commit `a608be394bafdb985f813d297c8ed8b6b09ec019`; test commit `ff0e2d264ba95999629a3eff1c52e4bc005a8730`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **160/160 passed, 0 failed, 0 skipped** — run `50724775784` (F88 tests 159–160).
- Progress Log Lifecycle Governance push: **22/22** — run `50724775792`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50724781263`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50724781252`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50724781300`.
- Weekly Report Contract PR: **21/21** — run `50724781320`.

F88 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F89 — Project Controls Registry deletion workspace isolation — CLOSED (2026-12-21)

A source trace found that `deleteControlsRegistryRecord` submitted the selected Project and registry key but validated the response against mutable current workspace state. A delayed deletion callback could therefore reopen the old registry module and refresh the new Project/module after navigation. The transport-failure branch also reopened/refreshed the new workspace even when the write outcome could be uncertain.

The bounded correction now captures the initiating Project ID and registry key, requires both before dispatch, uses those captured values for the API call and exact typed response confirmation, and checks that both Project and registry module remain active before reopening or refreshing. Confirmed stale outcomes are reported against the original Project/registry without hijacking the current view. Unconfirmed stale and transport-failure/uncertain outcomes do not refresh the changed workspace; the operator is directed to inspect the original registry and Audit_Logs before retrying. Existing server permission, ownership, persistence, rollback, audit and partial-failure handling are unchanged.

Regression coverage verifies delayed successful deletion after switching Project, switching registry module within the same Project, and uncertain transport failure after workspace change. Existing Project Controls recovery assertions were updated to check the new captured-context behavior. The first exact-head CI attempts exposed only stale test assertions (one old negative comparison and one expected message phrase); these were corrected. No product-code rollback was required.

**Exact tested source/test head:** `53a7c4dcf8b6458f4a7e375cb1dc7483ed29e897` (source commit `163aa7bee27ad7be82b0448e22c278cc15fdbc37`; regression/test alignment commits `8f8d60619c7f7dd120dab9ee05f962324ded984f`, `5ecde6ca72aab4837b940b8464fe95a719a595a5`, `a248ae3a5f29b4a45597342467e54a0be9e46244`, `df1adbacbfb58e2eb5585ad2cd74f8d982fd15da`, `53a7c4dcf8b6458f4a7e375cb1dc7483ed29e897`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **162/162 passed, 0 failed, 0 skipped** — run `50725302161` (F89 tests 161–162).
- Progress Log Lifecycle Governance push: **22/22** — run `50725302150`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50725308189`.
- Project Controls Registry Mutation Recovery push: **9/9** — run `50725308185`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50725308180`.
- Weekly Report Contract PR: **21/21** — run `50725308205`.

F89 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F90 — Team Workload deletion Project isolation — CLOSED (2026-12-21)

A source trace found that `deleteWorkloadAssignment` submitted the current Project ID but compared the returned Project ID against mutable selection state when the callback arrived. A delayed successful or uncertain deletion outcome could therefore reopen Team Workload and refresh a different Project's view, potentially obscuring the user's current context.

The bounded correction captures a nonblank initiating Project ID, uses it unchanged in the delete request and response identity check, and verifies that the same Project remains selected before reopening Team Workload or calling `refreshAll`. A confirmed stale outcome is reported as deleted in the original Project without refreshing the new Project. An unconfirmed or transport-failure/uncertain stale outcome preserves the current workspace and instructs the operator to inspect Team_Workload and Audit_Logs in the original Project before retrying. Backend authorization, ownership, persistence, rollback, audit and mutation semantics are unchanged.

Regression coverage verifies exact request Project identity, delayed successful response after switching from P1 to P2, and uncertain transport failure after the same switch. Both cases verify that the new Project is not reopened/refreshed.

**Exact tested source/test head:** `dbd975d8b770f94c4534f9759debc1697377a5e1` (source commit `9906ca0561ad89f5c852397d87bc43502b5c5339`; test commit `b2517ee246243bef1877ff9e9c368fa28acd71af`; final aligned assertion commit `dbd975d8b770f94c4534f9759debc1697377a5e1`). The first exact-head CI attempt identified only stale F09 test assertions expecting negative comparisons after the UI was correctly changed to positive typed confirmation; those assertions were aligned. No product-code rollback was required.

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **164/164 passed, 0 failed, 0 skipped** — run `50725613798` (F90 tests 163–164).
- Progress Log Lifecycle Governance push: **22/22** — run `50725613813`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50725620590`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50725620586`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50725620589`.
- Weekly Report Contract PR: **21/21** — run `50725620691`.

F90 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.

## SI07-F91 — Procurement and Financial deletion callback isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Procurement and Financial delete handlers compared the response Project ID to mutable `APP_STATE.selectedProjectId`. A delayed callback could therefore misclassify an outcome after Project switching. A second context gap existed when the user changed between Procurement and Financial subtabs in the same Project.

Both handlers now capture a nonblank initiating Project ID and originating subtab before dispatch, use the captured Project ID in the API request and response identity check, and require the same Project + subtab before reopening or refreshing the module. A confirmed stale deletion is reported against the original Project without hijacking the current view. Unconfirmed, uncertain, or transport-failure outcomes preserve a changed workspace and direct inspection of the original Procurement/Financial records and `Audit_Logs` before retrying. Missing Project selection is rejected before dispatch. Backend permissions, ownership, persistence, rollback, audit and delete semantics are unchanged; no schema/data change.

Regression coverage exercises both Procurement and Financial: exact captured Project request, delayed confirmed deletion after switching Project, delayed confirmed deletion after switching subtab within the same Project, and uncertain transport failure after switching Project. The first CI attempt exposed one legacy source-regex assertion that still expected the previous negative comparison form; the assertion was updated to match the explicit positive confirmation contract. No product-code rollback was needed.

**Source commit:** `136d2063a5d5a95fe80b84a875a10e70ac004fcf`.  
**Exact tested source/test head:** `1995a7bf5a8d451f5e4e468ab3a13da5adf5b34b`.  
**Exact-head CI:** API Dispatcher **166/166**, 0 failed/skipped — run `50726650391`; Progress Log Lifecycle push **22/22** — run `50726650457`; Progress Log Lifecycle PR **22/22** — run `50726654331`; Project Controls Registry Recovery PR **9/9** — run `50726654352`; Weekly Report Mutation Recovery PR **11/11** — run `50726654384`; Weekly Report Contract PR **21/21** — run `50726654354`. All **6/6** associated workflows succeeded.

F91 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F92 — Procurement and Financial save callback isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Procurement and Financial form submit handlers previously sent the mutable selected Project ID and compared delayed save responses against the then-current selection. If the user switched Projects or subtabs while the request was pending, an old save could be confirmed against the wrong workspace and reopen/refresh that view.

Both handlers now capture a nonblank initiating Project ID and subtab before dispatch, use the captured Project ID in the API call and typed response confirmation, and verify that the original Project + subtab is still active before reopening or refreshing. Confirmed stale saves are reported as completed in the original Project without touching the current view. Unconfirmed and transport-failure outcomes instruct inspection of the original Procurement/Financial records and `Audit_Logs` before retrying; changed workspaces are not refreshed. Missing Project selection is rejected before dispatch. Backend permission, validation, persistence, rollback, audit, payload fields and schema remain unchanged.

Regression coverage verifies both save handlers against Project switching and same-Project subtab switching, exact request Project identity, response validation against the captured Project, and uncertain transport failure after switching Projects.

**Source commit:** `5527f595187fe13eae2f425bc56744076328366e`.  
**Exact tested source/test head:** `64479dc2462f89390af72de744cd8fa0c7f1430d`.  
**Exact-head CI:** API Dispatcher **168/168**, 0 failed/skipped — run `50727030755`; Progress Log Lifecycle push **22/22** — run `50727030763`; Progress Log Lifecycle PR **22/22** — run `50727035565`; Project Controls Registry Recovery PR **9/9** — run `50727035544`; Weekly Report Mutation Recovery PR **11/11** — run `50727035588`; Weekly Report Contract PR **21/21** — run `50727035541`. All **6/6** associated workflows succeeded.

F92 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F93 — WBS permanent-delete callback Project isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The WBS permanent-delete handler submitted the mutable selected Project ID and validated the delayed response against the then-current selection. A successful or uncertain response arriving after a Project switch could therefore be evaluated in the wrong workspace. The handler now captures and validates a nonblank initiating Project ID, sends that captured ID unchanged, and validates returned record ID, record type and Project identity against the original request. It reloads the hierarchy only while the initiating Project remains selected. A confirmed stale deletion is reported against the original Project without refreshing the new Project; an unconfirmed or transport-failure outcome preserves the changed workspace and instructs inspection of the original WBS hierarchy and `Audit_Logs` before retrying. Missing Project selection is rejected before prompting or dispatch. Backend authorization, child/dependency guards, persistence, rollback and audit semantics are unchanged.

Regression coverage verifies exact request Project, delayed confirmed deletion after switching Projects, uncertain transport failure after switching, and no dispatch when no Project is selected. The first CI attempt exposed a stale F09 source assertion expecting the old negative comparison form for Project Controls Registry identity. That assertion was corrected to the existing positive identity match; no product-code rollback was needed.

**Source commit:** `3a64b56f9d8f4265be72103f3d9617d92199552c`.  
**Exact tested source/test head:** `313ede51325a83140cf7b970818a55b3b7461e67`.  
**Exact-head CI:** API Dispatcher **171/171**, 0 failed/skipped — run `50727434843`; Progress Log Lifecycle push **22/22** — run `50727434819`. Both associated workflows succeeded.

F93 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F94 — Progress Log save/review workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Progress Log save and review handlers previously used the mutable selected Project ID when dispatching and/or validating delayed responses. A user changing Project or switching between Logs and Weekly Reports while a request was pending could receive a response in the wrong workspace. Both handlers now capture a nonblank initiating Project ID and the active Progress/Weekly subtab before dispatch, send the captured Project ID, validate returned log identity/scope against it, and gate module reopening/refresh on the original Project + subtab still being active. Confirmed stale outcomes are reported against the original Project without touching the current workspace. Unconfirmed and transport-failure outcomes preserve a changed workspace and direct inspection of Progress_Logs, schedule progress and Audit_Logs before retrying. Existing approval/cancellation semantics and backend approval/application/rollback behavior remain unchanged.

Regression coverage verifies exact captured Project request, delayed save after Project switch, delayed review after same-Project subtab switch, and uncertain review failure after Project switch. Existing cancellation behavior remains covered.

## SI07-F95 — Weekly Report save/delete/void workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Weekly Report save, Draft deletion and submitted-report void handlers now capture a nonblank initiating Project ID and active Weekly Reports subtab before dispatch. Save response confirmation and typed DELETED/VOIDED response checks compare against the captured Project and record identity/status. Module reopening occurs only if the initiating Project + subtab remains active. Confirmed stale outcomes are reported against the original Project without refreshing the current view; unconfirmed or transport-failure outcomes identify the original Weekly_Reports and Audit_Logs records to inspect before retrying and preserve a changed workspace. Void reason requirement, historical retention, backend permission, persistence and audit semantics are unchanged. No schema change.

Regression coverage verifies delayed save after subtab switch, Draft delete and submitted-report void after Project switch, and uncertain Draft-delete failure after Project switch.

**Exact tested source/test head:** `54e32adea9ef2124d60a70c4294a7bf3c2514d22`.  
**Exact-head CI:** API Dispatcher **177/177**, 0 failed/skipped — run `50728500651`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728500689`. Both associated workflows succeeded.

F94–F95 are closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation workflows, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F96 — Module, Activity and Task save uncertain-outcome reconciliation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Module, Activity and Task save handlers already captured the initiating Project for their success-response identity checks, but they lacked a fail-closed guard when no Project was selected and treated transport failures as ordinary errors. A transport failure can occur after persistence, so the outcome may be unknown. All three handlers now reject a missing Project before dispatch. On RPC failure they restore the form button state, identify the original Project and WBS hierarchy/Audit_Logs as the reconciliation source, and refresh the WBS only if the original Project remains selected. If the user switched Projects, the current WBS view is not refreshed. Existing payload fields, typed response checks, baseline revision messaging, reset behavior, backend validation and mutation semantics are unchanged.

Regression coverage exercises all three handlers for uncertain transport failure after switching P1→P2, confirms no refresh of the new Project, checks original Project/Audit_Logs guidance, and verifies no API write is dispatched without a selected Project.

**Exact tested source/test head:** `64024fad4a6cfe0e5d0ad24daf4fd12774ca0360`.  
**Exact-head CI:** API Dispatcher **179/179**, 0 failed/skipped — run `50728779404`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728779322`. Both associated workflows succeeded.

F96 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F97 — WBS archive/restore uncertain-outcome reconciliation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

WBS archive/restore already captured and validated the initiating Project for successful callbacks, but its transport-failure callback only displayed a generic error. Because an archive or restore may persist before a transport failure is surfaced, the outcome can be unknown. The failure path now identifies the original Project and record, instructs inspection of the WBS hierarchy and `Audit_Logs` before retrying, and reloads the hierarchy only when the initiating Project remains selected. If the user switched Projects, the current WBS view is left untouched. Existing typed response checks, archive/restore permissions, reason capture, persistence and audit semantics are unchanged.

Regression coverage verifies both archive and restore transport failures after switching Project P1→P2, exact captured Project request, no refresh of the new Project, and reconciliation guidance.

**Exact tested source/test head:** `2f0b69d04b4c2b2af7e45a35c31cbc428a48dc9a`.  
**Exact-head CI:** API Dispatcher **180/180**, 0 failed/skipped — run `50728970954`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728970972`. Both associated workflows succeeded.

F97 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F98 — Controls Registry and Team Workload save workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Controls Registry and Team Workload save handlers previously dispatched the mutable selected Project ID and could reopen/refresh the currently selected workspace after a delayed or uncertain response. Controls Registry also read the active registry key from mutable state after dispatch. Both handlers now capture a nonblank initiating Project ID; the registry handler additionally captures and validates its registry key. The captured values are used for API dispatch and typed response scope validation. A delayed response only reopens/refreshes the original workspace while the original Project (and registry key for Controls Registry) remains active. Confirmed stale outcomes are reported against the original workspace without refreshing the current view. Partial/uncertain responses and transport failures direct inspection of the original registry or Team_Workload plus Audit_Logs before retrying. Missing Project or registry context is rejected before dispatch. Backend locking, permissions, ownership, validation, persistence, rollback, audit and payload contracts remain unchanged.

Regression coverage verifies exact captured request scope, delayed Controls Registry response after registry-key change, Team Workload transport failure after Project switch, and missing-Project fail-closed behavior.

**Exact tested source/test head:** `12c50f79f2570bd504fec162a6fbe7716720d99d`.  
**Exact-head CI:** API Dispatcher **183/183**, 0 failed/skipped — run `50729311699`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729311676`. Both associated workflows succeeded.

F98 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F99 — Gantt quick-edit Project isolation and uncertain-outcome handling — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Gantt quick-edit handler previously compared a delayed response to mutable `APP_STATE.selectedProjectId`, passed that mutable Project ID to the leaf-Activity API, and displayed only a generic error for transport failures. It now requires a selected Project before dispatch, captures the initiating Project ID, passes that captured ID to the leaf-Activity update, and validates the returned Activity identity, Project and roll-up against the captured request. A confirmed response arriving after a Project switch is reported against the original Project without closing the current modal or refreshing the new Project. Unconfirmed and transport-failure outcomes preserve the changed workspace and direct inspection of the original schedule and `Audit_Logs` before retrying. Existing measured-progress restrictions, payload fields, backend authorization, update and roll-up behavior remain unchanged.

Regression coverage exercises both leaf-Activity and Task Gantt edit paths after Project switching, exact captured Project for the leaf-Activity API, response scope validation, and uncertain transport failure with no refresh of the switched Project.

**Exact tested source/test head:** `891da5c23993bbe3c11642f38fd3caba761dc941`.  
**Exact-head CI:** API Dispatcher **185/185**, 0 failed/skipped — run `50729600114`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729600125`. Both associated workflows succeeded.

F99 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F100 — Baseline capture and weighted-progress recalculation Project isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Baseline capture previously dispatched and validated against mutable `APP_STATE.selectedProjectId`, and its transport-failure path did not reconcile a potentially persisted baseline. It now requires a selected Project, captures the initiating Project ID, validates the returned Baseline_ID and Project_ID against that request, and only refreshes the Gantt/Baseline view while the original Project remains active. Confirmed stale capture is reported against the original Project without refreshing the current view; uncertain or transport-failure outcomes direct inspection of `Project_Baselines` and `Audit_Logs` before retrying.

Weighted-progress recalculation already captured Project identity and guarded rendering after Project switching. Its transport-failure path now explicitly treats the outcome as potentially unknown, directs inspection of the Project progress summary, baseline history and `Audit_Logs`, and refreshes only while the initiating Project remains active. Existing calculation method, API payload, baseline revision and roll-up semantics remain unchanged.

Regression coverage verifies delayed baseline confirmation after Project switch and uncertain weighted-progress transport failure after Project switch. Existing weighted-progress stale-success regression remains in place.

**Exact tested source/test head:** `109dbdbb37274c6291fc8c1a46c2e471d2e5cf13`.  
**Exact-head CI:** API Dispatcher **187/187**, 0 failed/skipped — run `50729921811`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729921762`. Both associated workflows succeeded.

F100 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.


## WP-SI07-F102 — Project Register stale-workspace callback protection (2026-12-21)

Source review found that Project Register save and Project archive/restore callbacks could refresh or reset the active UI after the user switched Project while a request was in flight. The bounded frontend correction captures the initiating workspace Project ID for Project create/update and archive/restore flows. A late response now reports the outcome against the original target and returns without resetting the current form or refreshing the new workspace; a late restore-status error cannot open a second status prompt after a workspace switch. Current-context behavior and existing API/business rules are preserved. No backend API, permission, schema v7, data or feature change.

Regression coverage: runtime callback tests for archive and restore success/failure after a workspace switch, plus source-contract checks for Project Register save success/failure guards. An initial test attempt exposed an overly broad test assertion that scanned beyond the stale-callback branch into the normal success path; the assertion was narrowed to the guarded branch (test-only correction; no product-code change).

Exact tested source/test head: `75361a811444870c760031543be84775896fa20c`. Exact-head CI: **6/6 workflows succeeded** — push API Dispatcher Contract **189/189** (run 50730850289); push Progress Log Lifecycle **22/22** (50730850321); pull_request Progress Log Lifecycle **22/22** (50730855080); Project Controls Registry Mutation Recovery **9/9** (50730855158); Weekly Report Contract **21/21** (50730855120); Weekly Report Mutation Recovery **11/11** (50730855194). All reported 0 failures and 0 skips. F102 is closed at source/mock level only; live operational acceptance remains excluded.

Next: continue remaining source-level mutation callback inventory, complete the exact API-to-schema-v7 field crosswalk and conditional failure/uncertain-outcome review, then perform the consolidated WP-SI07 source-level exit assessment. Keep PR #109 Draft/open/unmerged, the existing single branch and schema v7 frozen (30 tabs / 462 ordered headers). No merge, deployment, paid services, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations before the user's final validation. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


## WP-SI07-F103 — User Administration stale-form callback protection (2026-12-21)

Source review found that a delayed successful User update could close a different User's editor if the operator opened another account before the first response returned. A delayed successful User creation could also reset a newer Add User draft. The frontend now compares the current edit target with the captured User_ID before closing the editor, and compares the complete Add User draft (email, username, password, name, role, position, department and selected Project assignments) with the submitted payload before resetting it. A changed editor/draft is preserved while the completed operation is reported and the user list is refreshed. Server-side User Administration mutation behavior, identity/permission checks, APIs, schema and stored data are unchanged.

Regression coverage exercises both stale-response paths. Exact tested source/test head: `81075b2bdbcb05330f34b1cb0c128124f7b50026`. Exact-head CI: **6/6 workflows succeeded** — push API Dispatcher Contract **191/191** (run 50731218820); push Progress Log Lifecycle **22/22** (50731218789); pull_request Progress Log Lifecycle **22/22** (50731225334); Project Controls Registry Mutation Recovery **9/9** (50731225374); Weekly Report Contract **21/21** (50731225338); Weekly Report Mutation Recovery **11/11** (50731225325). All reported 0 failures and 0 skips. F103 is closed at source/mock level only; live identity/browser/runtime acceptance remains excluded.

Continue remaining mutation callback inventory, exact API-to-schema-v7 ordered field crosswalk, conditional failure/uncertain-outcome review and consolidated WP-SI07 source-level exit assessment. Preserve PR #109 Draft/open/unmerged, the existing single branch, schema v7 freeze (30 tabs / 462 ordered headers), zero-cost policy and user-led live validation after WP-SI07. No merge, deployment, paid service, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operation. WP-SI08/WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


## WP-SI07-F104 — User Administration out-of-order read-response isolation — CLOSED (2026-12-21)

**Finding.** Two independent read callbacks could apply obsolete results after a newer User Administration request: (1) overlapping `reloadAdminUsersList_` calls could let an older user-list response overwrite a more recent list; (2) overlapping `openEditUserModal_` calls could let a delayed response for an earlier User_ID populate the editor after a different User_ID had most recently been requested. These are client-side response-ordering defects; they do not require a backend API or database change.

**Bounded correction.** Each user-list reload now advances a monotonically increasing request sequence and ignores success/failure callbacks unless they belong to the latest request. Edit-user loading captures the requested User_ID and ignores success/failure callbacks if a different User_ID has since been requested. The verified response must still contain the exact requested User_ID before populating the form. No API signatures, permissions, identity rules, schema-v7 headers, or persisted records changed.

**Regression evidence.** Added deterministic callback-order tests: newest list response wins; a late response for User A cannot replace the editor after User B was requested. During the wider regression sweep, three old test assertions were found to expect obsolete callback strings from before F94/F99 (Progress Log review uncertainty text, Project ID argument capture, and Gantt leaf-edit Project capture). Updated only those assertions to test the current captured-Project/uncertain-outcome contract; application behavior was not weakened or reverted.

**CI evidence.** All **11/11** relevant workflow runs across the two sequential source/test heads succeeded, with 0 failures and 0 skips: head `e824c00e862a0cea3e46535bd4d3ca56c7539c61` — WP-SI01 Consolidated Source **306/306** (run 50732194967), WBS Consumer Parity **141/141** (50732195019), WBS Leaf Regression **105/105** (50732194954), Progress Log Lifecycle **22/22** (50732195018), plus pull_request Project Controls Registry Recovery **9/9** (50732200527), Weekly Report Contract **21/21** (50732200523), Weekly Report Mutation Recovery **11/11** (50732200517), Progress Log Lifecycle **22/22** (50732200522); head `fcae50bb9183c39df3ff2ec7be06db30e0e2e460` — Progress Reporting Output Security **7/7** (50732186600), API Dispatcher Contract **193/193** (50732186684), Progress Log Lifecycle **22/22** (50732186618). The F104-focused tests were also included in the API Dispatcher and Progress Log Lifecycle runs at head `bd0d588aa361ac14850e16c16fbcb575900e91e3`: **193/193** and **22/22**, respectively; its four PR regression workflows also passed (Project Controls 9/9, Progress Log 22/22, Weekly Report Contract 21/21, Weekly Report Mutation Recovery 11/11).

**Disposition.** F104 CLOSED at source/mock level only. Live Apps Script, browser, Google Sheets, Drive and identity acceptance remain reserved for the user's final validation. WP-SI07 remains ACTIVE; this finding does not close the work package.


## WP-SI07-F105 — Session refresh response ordering and authentication-generation isolation — CLOSED (2026-12-21)

**Finding.** Periodic `refreshSessionContext_` calls could overlap. A slower earlier response could replace a newer authenticated context, including role/assignment navigation. A response already in flight could also arrive after explicit sign-out or after a new bootstrap began. Server APIs continue to enforce authorization, but stale client context could misrepresent the active session and UI access.

**Bounded correction.** Session refresh now uses a monotonically increasing request sequence, captures the auth token used when the request starts, and applies success/failure results only when the request remains latest, explicit sign-out is absent, and the current auth token still matches. Logout invalidates pending refresh requests; a new app bootstrap also invalidates older refreshes. No server API, session-token format, permission model, database or schema changes.

**Regression evidence.** Deterministic tests verify newest refresh wins, an old response cannot overwrite the current role context, and a response arriving after explicit sign-out cannot repopulate it. One initial test-harness expectation incorrectly assumed a same-role refresh should trigger no UI role application; corrected to assert that only the newest response applies. Final F105 test head `0ab86e26aec5c4c02ea2bd4d84baa20126e4a27a`: API Dispatcher **196/196**, Progress Log Lifecycle **22/22**, Project Controls Registry Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; all 6 associated push/PR workflows succeeded.

**Disposition.** F105 CLOSED at source/mock level only; live authentication/session and browser validation remain reserved for the user's final validation.

## WP-SI07-F106 — Bootstrap response invalidation across logout and reauthentication — CLOSED (2026-12-21)

**Finding.** The one-time `initApp` bootstrap request had no lifecycle guard. If its response arrived after logout, it could still hide the login state or repopulate the authenticated shell; an earlier bootstrap could also finish after a newer bootstrap had started.

**Bounded correction.** Each bootstrap now captures a request sequence and auth-token snapshot. Both success and failure callbacks return without touching the UI unless the request is still current, explicit sign-out is absent, and the token remains unchanged. Logout invalidates pending bootstrap callbacks; a new bootstrap invalidates earlier bootstrap and session-refresh callbacks. No API, identity, permissions, schema or data change.

**Regression evidence.** Three deterministic tests cover success-after-sign-out, failure-after-sign-out, and an older bootstrap response arriving after a newer bootstrap starts. Final tested source/test head `f90e58c2d0fad4066baa4626ce98da58aa72ffea`: API Dispatcher **199/199**, Progress Log Lifecycle **22/22**, Project Controls Registry Recovery **9/9**, Weekly Report Contract **21/21**, Weekly Report Mutation Recovery **11/11**; all 6 associated push/PR workflows succeeded. The F106 source commit `b6fe2b6fa9a21713f54dab13d11c53384aaecc1c` also passed **16/16** triggered source regression workflows (including WP-SI01 **306/306**, WP-SI02 **181/181**, WBS Consumer Parity **141/141**, WBS Leaf **105/105**, and Database Import Preflight **24/24**), all with zero failures and skips.

**Disposition.** F106 CLOSED at source/mock level only; real sign-in, sign-out, session expiry, reauthentication and browser acceptance remain reserved for the user's final validation. WP-SI07 remains ACTIVE; this does not close the work package.

## WP-SI07-B16.2 — Current API/allowlist and schema-v7 source-reference census (2026-12-21)

### API dispatcher / UI parity revalidation

Re-fetched the current six .gs source files plus index.html and Presentation.html on the active branch. The current index.html contains **73 private API invocation expressions across 71 distinct API methods**. Every one of those 71 methods has a server-side definition and appears in PMS_API_ALLOWLIST_ in Security.gs; no dashboard-to-definition or dashboard-to-allowlist gap was found. The allowlist contains **74 entries**; its three entries without a direct index.html dashboard call remain the documented compatibility/authentication routes: apiImportDatabaseFromGoogleSheet, apiLoginWithGoogleCredential, and apiSaveProjectWbsDepth. Presentation.html separately calls apiGetPublishedClientDeckByToken, a token-scoped published-deck lookup with its own server definition and public-token contract; it is not a missing private dispatcher entry.

### Ordered header reference screening

A literal exact-name scan across Code.gs, Database.gs, Security.gs, ProgressMeasurement.gs, DigestDispatchLedger.gs, index.html, and Presentation.html against DatabaseSchema.gs confirms the manifest remains **30 tabs / 462 ordered headers**. It finds **one zero-reference header**: Task.Sub_Sub_WBS_ID, already recorded as candidate excess field F27. It finds 33 headers with fewer than three literal occurrences; low occurrence is not evidence of non-use because some are accessed through generic row objects, dynamic registry mappings, or adapter paths. Those 33 remain in place and require semantic consumer evidence before any disposition. No additional schema removal or rename is authorized; schema v7 remains frozen.

**Interpretation limit:** this is a source-reference screening, not proof of live workbook contents, field values, or runtime usage. It does not replace the exact per-API request/response/storage/audit/permission crosswalk or final operational validation.

**Disposition:** no source, API, permission, or schema change. Continue the method-specific field/conditional-outcome crosswalk; retain F27/F28 as explicit unresolved policy limitations.


## WP-SI07-B16.3 — API inventory parity and remaining-contract scope reduction (2026-12-21)

A fresh current-branch source comparison was performed against `index.html`, `Code.gs`, `Security.gs`, `DigestDispatchLedger.gs` and this matrix:

- **71/71** distinct private API names invoked by `index.html` have server function definitions, are present in `PMS_API_ALLOWLIST_`, and have a dedicated API row in this matrix.
- The `apiDispatch` name is the common authenticated RPC dispatcher, not a 72nd private business API method.
- The allowlist contains 74 methods. Its three names not directly invoked as dashboard business APIs are documented compatibility/authentication routes: `apiImportDatabaseFromGoogleSheet`, `apiLoginWithGoogleCredential` and `apiSaveProjectWbsDepth`. The token-scoped public Client Presentation endpoint remains separate from the private allowlist.
- This closes the **method-name / definition / allowlist / matrix-row parity** check. It does not by itself certify every nested property or every conditional UI state; those must be addressed only where a row or source consumer identifies a material unresolved contract.
- The previously open WBS/Gantt, Progress Log and Weekly Report statements have been narrowed using current source: the Gantt response envelope and computed nested fields are now recorded above; active Module/Activity/Task form payloads and typed mutation responses are reconciled in Section 19; Progress Log and Weekly Report payloads/responses are reconciled in Section 20. Hidden schema fields remain preserved or server-managed rather than being treated as form-writable.
- No API signature, allowlist, backend persistence, permission rule or schema-v7 header was changed by this inventory reconciliation.

**Disposition:** inventory parity is CLOSED at source level. Remaining exactness work is limited to semantic schema/header mapping (including dynamic/compatibility adapters), any genuinely incomplete mutation lifecycle rows, and conditional failure/uncertain-outcome paths not already covered by F14–F21, F65–F106 or the documented mutation-recovery findings. Do not re-audit all 71 methods from the beginning.

## WP-SI07-F107 — Gantt/Baselines read-response Project and request-generation isolation — CLOSED (2026-12-21)

**Finding.** `loadGanttAndBaselines()` accepted any successful response and assigned it to `APP_STATE.ganttData` without confirming that the response belonged to the currently selected Project or to the latest overlapping request. A delayed response could therefore replace the active Gantt state after a Project switch or after a newer refresh had started. Its failure callback could also display a stale error in the new Project workspace.

**Bounded correction.** The loader now advances an application-state request sequence before checking the selected Project, captures a trimmed Project_ID, and applies success/failure callbacks only while both the sequence and selected Project still match. A successful response must also contain `project.Project_ID` equal to the captured Project before it is assigned or rendered. A current but mismatched response produces an explicit unavailable warning; stale success/failure callbacks are ignored. Backend API, permission checks, response calculations, payloads and schema v7 are unchanged.

**Regression evidence.** Added deterministic tests for a late success/failure after Project switch, an older overlapping response, and a current response whose Project identity does not match the request.

**Exact tested source/test head:** `ca3b80961155422a08fae626bd01d4133c938f7d`. Push and pull-request workflows: API Dispatcher **201/201**, Progress Log Lifecycle **22/22**, Weekly Report Contract **21/21**, Project Controls Registry Recovery **9/9**, Weekly Report Mutation Recovery **11/11**; **6/6** associated workflows succeeded with zero failures and skips.

**Disposition:** F107 CLOSED at source/mock level only. Browser interaction and real Apps Script/Sheets behavior remain for the user's final validation.


## WP-SI07 semantic schema/header crosswalk — bounded assessment (2026-12-21)

The dynamic/compatibility adapter crosswalk is reconciled at source/mock level; no schema or application-code change was warranted:

- The shared database CRUD layer reads the actual header row and maps records/patches by header name. It does not depend on fixed numeric column positions for ordinary table reads, appends, or updates.
- The PMO digest dispatch ledger is intentionally positional against its dedicated ordered-header constant. Its sheet initializer/reader rejects any ordered-header mismatch before reservation/dispatch; this is a deliberate strict contract, not a dynamic adapter gap.
- The only general row-version adapters found in ProgressMeasurement.gs are the strict v2-to-current mapping for documented additive progress fields and the strict v3 Weekly_Reports mapping for retention fields. Both require the exact expected source header sequence and map by header name; unsupported tabs or mismatched sequences fail closed. The database restore preflight has explicit v3/v4-to-v7 Weekly_Reports handling and requires exact current ordered schema for other tables/versions.
- Phase 10 Procurement/Financial adapters are separate field-level compatibility adapters: canonical/legacy aliases are explicit; identity duplicates and conflicting aliases fail closed; unsupported physical fields disable writes; diagnostics are read-only; canonical and legacy reads/writes are covered by tests/phase10_schema_adapter.test.js.
- The legacy additive security migration appends missing headers without reordering existing columns. It is not a schema-v7 normalizer; the schema validator and full-restore preflight detect ordered-header drift rather than silently rearranging data. No automatic reorder or migration was introduced.

**Disposition:** semantic schema/header adapter gate CLOSED at source/mock level with the above boundaries recorded. Schema v7 remains frozen at 30 tabs / 462 ordered headers. This does not certify live workbook conformance; final live Sheets validation remains with the user. Remaining WP-SI07 work is limited to uncovered mutation lifecycle paths and conditional failure/uncertain-outcome paths; do not reopen the completed API inventory or adapter crosswalk without new evidence.


## WP-SI07-F108 — Digest Trigger save uncertain-outcome reconciliation — CLOSED (2026-12-21)

Source review confirmed a specific partial-success path: apiSaveDigestTriggerConfig_ can persist the new trigger configuration, then throw CONFIG_SAVED_AUDIT_FAILED if the audit write fails. The prior UI failure callback presented this as a generic save failure and did not reload the authoritative trigger status, creating an unsafe retry ambiguity.

The frontend failure callback now distinguishes the explicit CONFIG_SAVED_AUDIT_FAILED marker from other transport/server failures. For the same active Project it clearly states that configuration was saved but audit failed (or that the outcome may be unknown), prohibits retry pending reconciliation, and reopens Digest Schedule so apiGetDigestTriggerStatus reloads the authoritative configuration/trigger state. If the user changed Projects, it reports the original Project and does not reopen or refresh the new workspace. Backend trigger creation, property persistence, old-trigger cleanup and audit semantics are unchanged; no schema/API/permission change.

Regression coverage: same-Project audit-failure reload and no-retry warning; stale Project failure does not hijack the current workspace. Exact tested source/test head: 8c3ac422f8b08af481370ba975979187854bb250 (source commit a77dab207a9774a52bc7f27fb34b821b28a2dc7c). Exact-head CI: **6/6 workflows succeeded**, zero failures/skips — API Dispatcher **203/203** (push run 50736972565); Progress Log Lifecycle **22/22** (push 50736972586 and PR run 50736981241); Weekly Report Contract **21/21** (PR run 50736981268); Weekly Report Mutation Recovery **11/11** (PR run 50736981201); Project Controls Registry Mutation Recovery **9/9** (PR run 50736981294).

F108 is CLOSED at source/mock level only. Live Apps Script trigger operations, actual audit persistence, time-driven execution, email delivery and browser acceptance remain deferred to the user's final operational validation. WP-SI07 remains ACTIVE pending the remaining bounded mutation/conditional-failure exit review.


## WP-SI07-F109 / F110 — Snapshot and Project archive uncertain-outcome reconciliation — CLOSED (2026-12-21)

**F109 — PMO Snapshot capture.** The backend distinguishes `WRITE_ROLLED_BACK`, `UNKNOWN_DO_NOT_RETRY`, and `SAVED_AUDITED_REFRESH_FAILED`. The frontend now translates these outcomes into explicit operator guidance, reloads the authoritative snapshot archive for the same active Project, preserves the original idempotency key, and never refreshes a different Project after a workspace switch. Regression tests verify the rolled-back path reuses the same key and the unknown path does not hijack the switched workspace. Backend snapshot/idempotency/persistence semantics are unchanged.

**F110 — Project archive/restore.** The backend already reads back state and writes a partial-failure audit event when Project persistence fails, and journals primary audit failure after the Project state update. The frontend previously alerted but did not reload the Project Register on same-workspace uncertain failures; malformed success confirmations also lacked an authoritative refresh. The UI now refreshes the Project Register for same-workspace uncertain/mismatched outcomes, while the existing workspace guard prevents refreshing a different active Project. The `RESTORE_STATUS_REQUIRED` validation path remains non-mutating and does not trigger an unnecessary refresh. No backend/schema/permission change.

Exact tested source/test head: `3a4c83e0bac82bf644768851e265d01c01c12474`. Exact-head CI: **6/6 associated push/PR workflows succeeded**, zero failures/skips — API Dispatcher **207/207**; Progress Log Lifecycle **22/22** (push and PR); Weekly Report Contract **21/21**; Weekly Report Mutation Recovery **11/11**; Project Controls Registry Recovery **9/9**.

F109 and F110 are CLOSED at source/mock level only. PMO_Snapshots/Audit_Logs persistence, Project archive/restore in the live workbook, and actual browser/workspace behavior remain subject to the user's final live validation. Continue only the bounded remaining mutation/failure review; do not reopen completed API inventory, schema/header crosswalk, F107, F108, F109, or F110 absent new evidence.


## WP-SI07-F111 — Project Register form save uncertain-outcome reconciliation — CLOSED (2026-12-21)

The Project create/update server call may have completed its write even when the Apps Script transport/failure callback fires. The prior same-workspace UI handler restored the button and showed a generic error but did not reload the authoritative Project Register. It now explicitly warns that the outcome may be unknown, advises inspection of the Project and Audit_Logs before retry, and refreshes the register for reconciliation. The existing changed-workspace guard remains first and returns without refreshing the newly selected Project or disturbing its form. The successful response path, including policy recalculation and baseline-capture warnings, is unchanged.

A source-level regression verifies the same-workspace reconciliation warning/refresh and asserts that the stale-workspace error branch does not refresh. The first test attempt exposed an overbroad test assertion (it included the separate success handler); the assertion was narrowed to the `onErr` callback, and the corrected exact-head run is green.

Exact tested source/test head: `a9df8347ca6374d652b8066e01b20ebb9a4e3779`. Exact-head CI: **6/6 associated push/PR workflows succeeded**, zero failures/skips — API Dispatcher **208/208**; Progress Log Lifecycle **22/22** (push and PR); Weekly Report Contract **21/21**; Weekly Report Mutation Recovery **11/11**; Project Controls Registry Recovery **9/9**.

F111 is CLOSED at source/mock level only. Actual Project create/update persistence and Audit_Logs behavior remain for the user's final live Google Sheets validation. Continue the remaining bounded mutation/failure review; do not reopen F107–F111 without new evidence.


## WP-SI07 bounded consolidation census — 2026-12-22 (post-F111)

A current-branch static census was performed after F111 without reopening completed method inventory or schema work:

- `index.html` contains 71 distinct private dashboard API methods (73 invocation expressions when repeated calls are counted). All 71 remain reconciled to backend definitions, the private dispatcher allowlist and a dedicated matrix row under B16.3.
- The current `index.html` contains 76 success-handler and 76 failure-handler registration occurrences. This establishes registration-count parity only; it does not certify the semantic correctness of each individual callback or conditional branch. Method-specific response and failure behavior remains governed by the matrix and the closed F01/F04/F05, F14–F21 and F65–F111 evidence.
- Latest frontend source blob reviewed: `index.html` blob `e631d09234450326395520ea91118604935f70b5`. The contract matrix at review time was blob `60aca88288995b205c1de21c21f3836ff351b723`.
- Latest tested source/test head remains `a9df8347ca6374d652b8066e01b20ebb9a4e3779`; exact-head CI is 6/6 successful (API Dispatcher 208/208; Progress Log Lifecycle 22/22; Weekly Report Contract 21/21; Weekly Report Mutation Recovery 11/11; Project Controls Registry Recovery 9/9; zero failures/skips). This census itself is documentation/static inventory, not a new CI run.

**Disposition:** no additional numbered finding is justified by this count-level census. Do not interpret equal callback counts as semantic certification. Continue only the remaining row-specific mutation/conditional-outcome disposition and exact evidence reconciliation; do not repeat B16.3, the semantic schema/header crosswalk, or F107–F111 absent new source evidence. WP-SI07 remains ACTIVE pending its consolidated source-level exit assessment. Live Apps Script/browser/Sheets/Drive/identity/concurrency/trigger/email acceptance remains excluded and reserved for the user's final validation. Schema v7 remains frozen (30 tabs / 462 ordered headers); PR #109 remains Draft/open/unmerged; no merge, deployment, paid service or live data operation.


## WP-SI07 exit-evidence reconciliation — 2026-12-22

A focused regression-inventory check reconciled historical approved controls and dormant route disposition against the current branch:

- `tests/wp_si07_frontend_api_alignment.test.js` contains explicit named cases for F01 (Progress Log review cancellation), F04 (Gantt measured-progress authorization context), and F05 (positive success plus matching identity/scope for mutation confirmations). The current test blob is `5c923cb05fdad4f803d28dfc218fde60528d3b99`; the file contains 153 named test cases, including the current F107–F111 read/mutation lifecycle regressions.
- The three allowlist entries without dashboard business callers are already dispositioned: `apiImportDatabaseFromGoogleSheet` is an approved compatibility alias; `apiSaveProjectWbsDepth` is a fixed-depth compatibility endpoint; `apiLoginWithGoogleCredential` is a separate authentication route. They are not unreviewed product features and must not be exposed or removed as part of WP-SI07.
- This is a test-inventory and documented-disposition reconciliation. It does not claim the entire 153-test file was rerun in this documentation pass; the latest exact tested source/test head and 6/6 workflow evidence remain those recorded in the 2026-12-22 authoritative checkpoint.

**Disposition:** the explicit F01/F04/F05 test-presence gate and dormant-route classification gate are reconciled. The remaining WP-SI07 exit task is a single bounded semantic review of any still-uncovered mutation lifecycle/conditional outcomes, followed by a consolidated source-level exit assessment. Do not reopen these reconciled gates without new source evidence. Operational acceptance remains reserved for the user's final live validation; PR #109 remains Draft/open/unmerged; schema v7 remains frozen.


## WP-SI07-F112 — Project creation shared-mutation-lock gap — CLOSED (2026-12-22)

**Finding.** The public `apiCreateProject(payload)` previously executed ID generation and the related Project, creator-assignment and primary-audit writes without acquiring the shared Apps Script mutation lock. Other WBS/project mutation routes use `withWbsExecutionMutationLock_`, which acquires `LockService.getScriptLock()`. Concurrent Project creation could therefore race ID generation and the multi-record create sequence against other lock-aware mutations.

**Bounded correction.** The public API now delegates through `withWbsExecutionMutationLock_` to `apiCreateProjectLocked_(payload)`. The existing validation, ID generation, write order, partial-failure readback/journaling and success response were moved unchanged into the locked implementation. This serializes the sequence with other callers of the shared script lock. It does **not** make the multi-write sequence atomic, add rollback, or claim exactly-once persistence. Lock acquisition failure occurs before the locked implementation begins.

**Regression coverage.** A focused test verifies lock acquisition/release around Project creation and verifies that an already-held shared lock is not released by a nested call. Existing source-inspection tests were updated to inspect `apiCreateProjectLocked_` for business validation/write ordering while the new wrapper test exercises the public API. Final exact-head checks: Project Progress and Client Presentation Security Regression **38/38 passed** (run 50841890577); WP-SI01 Consolidated Source Regression **307/307 passed** (run 50841890689). Related exact-head workflow checks: **7/7 successful** across push and PR events, zero failures/skips (head `33dc235d1208b26df4bcd2225119eb9455a7ff6e`).

**Disposition:** F112 CLOSED at source/mock level. No schema, permission, API payload, UI, or business-rule change. Live concurrent-user behavior and actual Sheets persistence remain reserved for the user's final operational validation. WP-SI07 remains ACTIVE pending the consolidated exit assessment; PR #109 remains Draft/open/unmerged.


## WP-SI07-F113 — Scheduled Digest Trigger configuration mutation serialization — CLOSED (2026-12-22)

**Finding.** `apiSaveDigestTriggerConfig` creates a replacement time-driven trigger, persists the authoritative Script Properties configuration, removes older triggers and writes an audit record. The method previously ran this multi-step configuration replacement without the shared Apps Script script lock. Concurrent administrator saves could interleave trigger creation, configuration writes and cleanup, leaving stale/orphan trigger registrations or a configuration outcome inconsistent with the latest completed save. F108 already covered uncertain audit/config-save UI reconciliation; this is a separate concurrency control.

**Bounded correction.** The public API now delegates through `withWbsExecutionMutationLock_` to `apiSaveDigestTriggerConfigLocked_(payload, activeProjectId)`. Trigger creation, configuration persistence, old-trigger cleanup and audit now execute serially with other operations using the shared script lock. Existing validation, replacement-first behavior, trigger UID authority, rollback of a newly-created trigger when property persistence fails, audit outcome marker and response shape are unchanged. This does not make Apps Script trigger/property/audit operations transactional and does not claim exactly-once delivery.

**Regression coverage.** Existing digest-trigger behavior tests now exercise the locked implementation; F15's hour-default/explicit-zero source assertion was redirected to the locked implementation. A new wrapper test verifies the public endpoint executes the trigger/configuration operation inside the shared lock. Exact tested head `b33d48f4fe1e7d299c3d75bcafe4fde6adfc07c8`: API Dispatcher Contract Regression **209/209 passed** (run 50842462282); Progress Log Lifecycle **22/22 passed** (run 50842462245); all six associated push/PR workflow checks succeeded with zero failures/skips (runs 50842462282, 50842462245, 50842473307, 50842473309, 50842473321, 50842473350).

**Disposition:** F113 CLOSED at source/mock level. Live trigger creation/cleanup, Script Properties persistence, scheduled execution and email delivery remain for the user's final operational validation. No schema, permission, API payload or UI change. WP-SI07 remains ACTIVE pending the consolidated source-level exit assessment; PR #109 remains Draft/open/unmerged.


## WP-SI07 final source-level disposition — 2026-12-22

This current disposition supersedes earlier historical matrix checkpoints that state WP-SI07 remains ACTIVE or list the schema/header crosswalk as pending. API inventory and row parity, nested request/response consumers, schema-v7 ordered-header/adapter mapping, mutation lifecycle and conditional outcomes, stale-workspace protection, uncertain-outcome/retry handling, and shared mutation-lock coverage (F112/F113) are reconciled at source/mock level. WP-SI07 is **COMPLETE AT SOURCE LEVEL** and handed to the programme owner for live operational validation. This is not production acceptance. F27/F28 remain conservative schema-reference residuals with all headers retained; financial/currency/EVM policy remains out of scope; WP-SI08 and WP-FIN01 remain removed. See `WP-SI07_EXIT_GATE_AUDIT.md` for the consolidated gate-by-gate assessment and operational handoff. PR #109 remains Draft/open/unmerged; no merge, deployment or live data operation.


## 2026-12-22 — Project Progress becomes the sole WBS progress-editing workspace

- `apiGetProgressAndWeeklyReports` now supplies the current effective progress/measurement fields needed to render eligible Modules, Activities and Tasks, plus permission projections for WBS Structure, WBS Schedule and privileged measured-Task corrections.
- Direct cumulative progress updates use the existing childless Module, leaf Activity and Task mutation APIs; all retain server-side hierarchy/measurement checks, mutation locking, audit logging and Project roll-up. Legacy Tasks in quantity-based Projects are blocked from direct Actual_Progress assignment server-side.
- Gantt no longer returns the obsolete `canEditLeafActivity` capability and no longer exposes progress-edit UI. Its Task quick edit remains schedule-only. `canEdit` continues to represent schedule edit access.
- Daily Progress Log submission remains evidence-only until authorized approval; the Project Progress WBS editor is the direct cumulative progress update/correction path.
- Exact tested source/test head `064f847ca67217b80b367f6c7a91c8d1bcf1c77f`: WBS Leaf 115/115; WBS Consumer Parity 151/151; WP-SI01 Consolidated 318/318; API Dispatcher Contract 209/209; Project Progress Security 38/38; Progress Log Lifecycle 22/22. Associated 19 push/PR workflow runs passed, zero failures/skips.


## WP-CR03 addendum — System Readiness contract reconciliation (2026-12-23)

The System Readiness endpoint's post-WP-CR01/WP-CR02 response contract is now documented in `DOCUMENTATION/WP-CR03_FRONTEND_BACKEND_API_CONTRACT_RECONCILIATION.md`. The current response includes schema version/coverage, required and optional missing-tab counts/names, exact header mismatch/duplicate/blank details, extra workbook tab names, and a nullable current-user trigger inventory. The frontend validator rejects inconsistent summary counts, name lists, schema status and tab/header detail. Exact-head Database Schema Regression passed 60/60 (run 51218254065); associated Progress Log Lifecycle Governance Regression passed (run 51218254013). See the WP-CR03 audit for the full contract and boundary. This bounded addendum does not reopen the completed WP-SI07 71-method inventory or claim live runtime acceptance.


## WP-CR04 addendum — Digest operational status contract (2026-12-23)

Digest Schedule status now distinguishes `NOT_CONFIGURED`, `VALID`, `INVALID` and `UNAVAILABLE` stored configuration. Trigger inventory is explicitly current-user-visible; when it cannot be read or configuration cannot be trusted, active/stale counts are `null`, not zero. Scheduled digest execution fails closed for invalid/unavailable configuration and requires a configured trigger UID when enabled. Exact evidence: API Dispatcher 213/213 (run 51219611447), Progress Log Lifecycle Governance 22/22 (run 51219611426), and WP-SI02 Source Integrity 201/201 (run 51219611445). See `DOCUMENTATION/WP-CR04_APPLICATION_INTEGRITY_OPERATIONAL_DIAGNOSTICS.md`.
