## WP-SI07 source-level completion — 2026-12-22 (F112–F113)

**Disposition:** WP-SI07 COMPLETE AT SOURCE LEVEL. The programme owner now takes over live operational testing and validation. This does not constitute production acceptance.

- Final source/test head: `b33d48f4fe1e7d299c3d75bcafe4fde6adfc07c8`; current application source/test blobs were verified byte-identical to this tested head. Later branch commits are documentation-only.
- F112: Project creation's public API now serializes generated-ID allocation and Project / creator-assignment / audit writes under the shared script lock. Exact-head Project Progress 38/38, WP-SI01 Consolidated 307/307; 7/7 associated workflows green.
- F113: scheduled Digest Trigger configuration replacement now serializes trigger creation, Script Properties persistence, old-trigger cleanup and audit under the shared script lock. Exact-head API Dispatcher 209/209, Progress Log Lifecycle 22/22; 6/6 associated workflows green.
- API inventory parity, nested consumer contracts, schema-v7 ordered-header/adapter crosswalk, mutation recovery, uncertain outcomes and source-level regressions are reconciled. Schema v7 remains 30 tabs / 462 ordered headers.
- Explicit residuals: F27/F28 low/no-reference schema candidates remain in place; financial/currency/EVM policy remains unresolved and out of scope. WP-SI08 and WP-FIN01 remain removed.
- Live Apps Script, browser/accessibility/mobile, Google Sheets/Drive, identity/roles, concurrent-user, backup/restore, trigger/email and operator acceptance are handed to the programme owner. Do not treat source/mock CI as operational acceptance.
- Exit assessment: [WP-SI07_EXIT_GATE_AUDIT.md](https://github.com/vryburanfh-prog/PMS-VRY/blob/pms-modernization/workspace-actions-and-compact-forms/WP-SI07_EXIT_GATE_AUDIT.md).
- PR #109 remains Draft/open/unmerged; no merge, deployment, paid service or live production mutation.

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

## WP-SI07 current continuation checkpoint — 2026-12-21

- **Status:** Active; findings F65–F83 closed at source/mock level. WP-SI07 is not yet formally closed.
- **Repository/branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`.
- **PR:** #109 remains Draft/open/unmerged. No additional development branch was created.
- **Latest application/test checkpoint:** F83 exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`; API Dispatcher 148/148, 0 failed/skipped; 7/7 associated workflows succeeded, including WP-SI02 Source Integrity.
- **Latest closed scope:** dashboard/report read contracts, Project register/snapshot/cross-module work, Client Presentation, System Readiness, Project Controls Registry, Procurement/Financial, Progress/Weekly Reports, Team Workload, Digest Trigger Status/configuration, Digest preview/ledger/manual dispatch identity.
- **Next work:** continue the remaining mutation request/response and uncertain-outcome crosswalk outside the digest family. For each endpoint, reconcile UI payload fields to backend validation, permission and Project scope; backend result to UI success/failure state; idempotency/request identity; and rollback/reconciliation behavior. Then perform the complete source-level exit-gate review and update the matrix/handoff.
- **Hard limits:** no feature additions; no schema/database changes without evidence and approval; no paid services; no merge/deployment; no live Apps Script, Google Sheets, Drive, identity, browser or email testing before the user's final validation. Do not close WP-SI07 until the source exit gate is complete. These CI results are source/mock verification only.



## SI07-F70 — Snapshot archive response, Project-scope isolation and idempotency-key preservation (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Snapshot Archive loader previously accepted a generic successful response without validating the current-metric projection or snapshot rows, and a late response could render into a different selected Project workspace. It also cleared `phase19PendingRequestKey_` on every successful GET. That read-only action could discard the idempotency key after an uncertain snapshot mutation, weakening the safe retry/replay contract.

The frontend now requires explicit `success === true`, exact `activeProjectId` echo, typed current financial/exception metrics, a maximum-30 snapshot collection, unique Snapshot IDs, and typed snapshot scope/label/numeric fields. Legacy blank Project scope and blank optional numeric cells remain accepted because the backend visibility logic explicitly supports historical blank-scope portfolio snapshots. Success/failure callbacks from a prior Project are ignored. The GET no longer clears a pending idempotency key; only the confirmed capture mutation path clears it after matching request key, snapshot ID, Project scope and mutation status. No backend calculation, permission, API payload or schema changed.

Source commit: `16feb3e91ad6da2f565fad4587ac4ca47b1bbcd0`. Regression commit: `be28a70c72f5c1351eb8be338a672a60fc71a562`. Exact test-head runs: API Dispatcher push `50717168776`; Progress Log Lifecycle push `50717168770`; Weekly Report Contract PR `50717174897`; Progress Log Lifecycle PR `50717174850`; Project Controls Registry Mutation Recovery PR `50717175135`; Weekly Report Mutation Recovery PR `50717174865` — **6/6 successful**. API Dispatcher log reports **120/120 passed, 0 failed, 0 skipped**, including both F70 tests. Source/mock CI only; live Apps Script/browser/Sheets/Drive/identity/production acceptance remains excluded.
> **WP-SI07-F70 — Snapshot archive response, Project-scope isolation and idempotency-key preservation (2026-12-21):** The snapshot archive loader now requires explicit success, exact echoed Project scope, typed current metrics, and valid snapshot rows (including legacy blank-scope/numeric cells). It ignores late responses after the selected Project changes and displays an explicit incomplete/scope warning. Crucially, a read-only archive refresh no longer clears a pending snapshot idempotency key; only a confirmed capture mutation retires that key, preserving safe retry/replay behavior after an uncertain write. Backend snapshot calculations, permissions, API payload and schema v7 are unchanged.
>
> Source commit `16feb3e91ad6da2f565fad4587ac4ca47b1bbcd0`; regression commit `be28a70c72f5c1351eb8be338a672a60fc71a562`. Exact test-head CI: six successful workflows — push API Dispatcher `50717168776`, push Progress Log Lifecycle `50717168770`; pull_request Weekly Report Contract `50717174897`, Progress Log Lifecycle `50717174850`, Project Controls Registry Mutation Recovery `50717175135`, Weekly Report Mutation Recovery `50717174865`. API Dispatcher log confirms **120/120 passed, 0 failed, 0 skipped**, including both F70 tests. F70 is closed at source level only; no live Apps Script/browser/Sheets/Drive/identity acceptance is implied.


## SI07-F69 — Project Register response contract and archive-filter consistency (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Project Register loader previously accepted any successful response containing a `projects` array without validating Project row identity, computed progress values or whether the returned archive state matched the requested filter. The archived checkbox invoked Portfolio refresh but did not refresh the separate Project Register table while that view was active.

The frontend now requires explicit `success === true`, an exact boolean `includeArchived` echo, unique Project IDs, typed display fields, nullable finite planned/actual progress, recognized progress-quality state, progress method and roll-up basis. The archive checkbox refreshes both Portfolio and Project Register when the Register view is active. An in-flight Register request records a pending refresh in shared `APP_STATE`; after completion it re-reads the current filter and issues the latest request, so an older filter response is never rendered as current. No backend calculation, permission, API payload, schema or data changed.

Source commit: `715378cba2861822e4b0ffbb03d54c567c483272`. Final regression commit: `e7f7f128226ababb1c0b93718a3c78541d291690`. Exact test-head runs: API Dispatcher push `50716811765`; Progress Log Lifecycle push `50716811792`; Progress Log Lifecycle PR `50716817568`; Weekly Report Contract PR `50716817597`; Project Controls Registry Mutation Recovery PR `50716817573`; Weekly Report Mutation Recovery PR `50716817530` — **6/6 successful**. API Dispatcher reports **118/118 passed, 0 failed, 0 skipped**, including F69. Source/mock CI only; live Apps Script/browser/Sheets/Drive/identity/production acceptance remains excluded.
> **WP-SI07-F69 — Project Register response contract and archive-filter consistency (2026-12-21):** The Project Register loader now validates explicit success, exact archive-filter echo, unique Project identities, nullable computed progress, progress-quality state and required display fields. The archive checkbox refreshes both Portfolio and Project Register when the Register view is active. If a Register request is already in flight, a pending refresh is retained in shared application state; after the earlier request completes, the latest archive filter is re-read and fetched. Stale/malformed responses are not rendered. Backend calculations, permissions, API payload and schema are unchanged.
>
> Source commit `715378cba2861822e4b0ffbb03d54c567c483272`; final regression commit `e7f7f128226ababb1c0b93718a3c78541d291690`. Exact test-head CI: six successful workflows — push API Dispatcher `50716811765`, push Progress Log Lifecycle `50716811792`; pull_request Progress Log Lifecycle `50716817568`, Weekly Report Contract `50716817597`, Project Controls Registry Mutation Recovery `50716817573`, Weekly Report Mutation Recovery `50716817530`. API Dispatcher job log confirms **118/118 passed, 0 failed, 0 skipped**, including both F69 tests. F69 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.


## SI07-F68 — Portfolio response contract and refresh-order protection (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Portfolio loader previously trusted `pRes.success` and replaced dashboard state using response collections and KPI fields without validating their shape or cross-field consistency. Concurrent refreshes could also complete out of order, allowing an older response to overwrite a more recent request.

The frontend now requires explicit `success === true`; validates Project row identity uniqueness, required display fields, nullable planned/actual progress, progress quality/unavailable state, filter option arrays and all KPI counts/ranges. It checks total Project count against the returned collection and unavailable-progress count against Project quality states. A request sequence rejects stale success and failure callbacks. Invalid current responses clear the old Portfolio data and show an explicit unavailable state. Backend calculations, permission rules, API payload, schema and data were not changed.

Source commit: `2de0f2b42b214536f1ff1f071eae9419d542fbbb`. Final regression commit: `127115608a5f8cd7f198b913aca350e0ff3ec60a`. The first test attempt failed only because Node strict deep equality compared an object created in the VM realm with a host-realm literal; the assertion was corrected to compare the boolean property. Final exact-head runs: API Dispatcher push `50716381033`; Progress Log Lifecycle push `50716381024`; Project Controls Registry PR `50716387028`; Progress Log Lifecycle PR `50716387078`; Weekly Report Contract PR `50716387031`; Weekly Report Mutation Recovery PR `50716387021` — **6/6 successful**. API Dispatcher log reports **116/116 passed, 0 failed, 0 skipped**, including both F68 tests. Source/mock CI only; no Apps Script runtime/browser/live Sheets/Drive/identity/production acceptance.
> **WP-SI07-F68 — Portfolio response contract and refresh-order protection (2026-12-21):** The Portfolio loader now validates explicit success, unique typed Project rows, nullable planned/actual progress, quality/unavailable state, typed filter options, and KPI/count consistency before replacing current dashboard data. A monotonically increasing request sequence ensures that an older refresh cannot overwrite a newer request. Malformed/current failures clear stale Portfolio data and show an explicit unavailable state. Backend calculations, permission rules, response payload, schema and stored data are unchanged.
>
> Source commit `2de0f2b42b214536f1ff1f071eae9419d542fbbb`; final regression commit `127115608a5f8cd7f198b913aca350e0ff3ec60a`. The first test attempt exposed a test-only cross-VM deep-equality assertion; it was corrected to assert the filter value directly, with no product-code change. Final exact test-head CI: six successful workflows — push API Dispatcher `50716381033`, push Progress Log Lifecycle `50716381024`; pull_request Project Controls Registry `50716387028`, Progress Log Lifecycle `50716387078`, Weekly Report Contract `50716387031`, Weekly Report Mutation Recovery `50716387021`. API Dispatcher job log confirms **116/116 passed, 0 failed, 0 skipped**, including both F68 tests. F68 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.


## SI07-F67 — Escalations response contract and Project-workspace race protection (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Escalations loader previously accepted a generic truthy success response and rendered it without validating the response collections/counts or protecting against a late response from a prior selected Project. The backend read wrapper is lock-protected and enforces its existing Project/Portfolio visibility rules; those rules were not changed.

The frontend now requires explicit `success === true`; validates escalation IDs, scope type, linked Project IDs/counts and portfolio manage flag; validates candidate scope/source/severity and optional linked Project lists; and cross-checks total/open/critical-high/suggested counts against returned records. The loader captures the selected Project ID and ignores success/failure callbacks if the user has switched Projects. A malformed current response displays a warning. No backend, permission, candidate, data, schema or feature change was made.

Source commit: `f159823b750d48e5d29b83509b94e6a4c1c5b049`. Regression commit: `542a62a07b4f99bead61918f1f301eabcc3b7206`. Exact test-head runs: API Dispatcher push `50716079892`; Progress Log Lifecycle push `50716079860`; Progress Log Lifecycle PR `50716082534`; Weekly Report Mutation Recovery PR `50716082550`; Weekly Report Contract PR `50716082571`; Project Controls Registry Mutation Recovery PR `50716082609` — **6/6 successful**. API Dispatcher log reports **114/114 passed, 0 failed, 0 skipped**, including both F67 tests. Source/mock CI only; live Apps Script/browser/Sheets/Drive/identity/production acceptance remains excluded.
> **WP-SI07-F67 — Escalations response contract and Project-workspace race protection (2026-12-21):** The Escalations loader now requires `success === true`, validates escalation identities/scope/link counts, candidate projection types and count consistency (total/open/critical-high/suggested), and ignores late success/failure callbacks after the selected Project changes. Malformed current responses display an explicit warning rather than rendering unverified records. The backend lock, permissions, portfolio/Project scope rules, candidate generation and schema remain unchanged.
>
> Source commit `f159823b750d48e5d29b83509b94e6a4c1c5b049`; regression commit `542a62a07b4f99bead61918f1f301eabcc3b7206`. Exact test-head CI: six successful workflows — push API Dispatcher `50716079892`, push Progress Log Lifecycle `50716079860`; pull_request Progress Log Lifecycle `50716082534`, Weekly Report Mutation Recovery `50716082550`, Weekly Report Contract `50716082571`, Project Controls Registry Mutation Recovery `50716082609`. API Dispatcher job log confirms the focused WP-SI07 suite **114/114 passed, 0 failed, 0 skipped**, including both F67 tests. F67 is closed at source level only; no live runtime/browser/Sheets/Drive/identity acceptance is implied.


## SI07-F66 — Executive Dashboard response contract and workspace-scope isolation (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Executive Dashboard loader previously accepted any truthy `success` and cached/rendered the response without validating the complete envelope or checking that it still belonged to the currently selected Project. A prior Project's late response could therefore replace the current dashboard state, while malformed successful responses could be rendered or silently leave stale content.

The frontend now validates explicit `success === true`, typed and unique Project rows, nullable numeric financial/progress fields, overallocated-person records, audit-log records, report text, module-visibility flags, summary fields and cross-field count consistency. The response's `activeProjectId` must match the requested Project; for a portfolio-wide request it must match the first visible Project or be blank when there are no visible projects. The request captures the Project ID, ignores stale success/failure callbacks after a scope change, clears old cached data before dispatch, and displays an incomplete/scope warning instead of accepting a malformed current response. No backend calculation, permission, payload, schema or data changed.

Source commit: `d9b2989b60ce6fa6cca4770c58c706c14e9098e0`. Regression commit: `b350909966042a598916ccff5017243d42126ab6`. Exact test-head runs: API Dispatcher push `50715889106`; Progress Log Lifecycle push `50715889056`; Project Controls Registry PR `50715893668`; Weekly Report Mutation Recovery PR `50715893766`; Progress Log Lifecycle PR `50715893658`; Weekly Report Contract PR `50715893693` — **6/6 successful**. API Dispatcher job log reports **112/112 passed, 0 failed, 0 skipped**, including F66 response-contract and stale-response tests. This is source/mock CI only; no Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance is claimed.
> **WP-SI07-F66 — Executive Dashboard response contract and workspace-scope isolation (2026-12-21):** The Executive Dashboard loader now requires an explicit successful response and validates the complete typed envelope: unique project rows and nullable financial/progress values, overallocated-person records, audit-log records, report text, module-visibility flags, and summary counts/totals with cross-field count consistency. The returned `activeProjectId` must match the requested Project, or the backend's first visible Project when the request is portfolio-wide. The loader captures the requested Project before dispatch, ignores late success/failure callbacks after the selected Project changes, clears stale cached data before loading, and shows a clear warning for malformed or mismatched responses. Backend calculations, permissions, API payload, schema v7 and data remain unchanged.
>
> Source commit `d9b2989b60ce6fa6cca4770c58c706c14e9098e0`; focused regression commit `b350909966042a598916ccff5017243d42126ab6`. Exact test-head CI: six successful workflows — push API Dispatcher `50715889106`, push Progress Log Lifecycle `50715889056`; pull_request Project Controls Registry `50715893668`, Weekly Report Mutation Recovery `50715893766`, Progress Log Lifecycle `50715893658`, Weekly Report Contract `50715893693`. API Dispatcher log confirms the focused WP-SI07 suite **112/112 passed, 0 failed, 0 skipped**, including both F66 tests. F66 is closed at source level only. No live Apps Script/browser/Sheets/Drive/identity/production acceptance is implied.
> **WP-SI07-F65 exact-head CI closeout (2026-12-21):** Test commit `aba542b61e5d7078f6aecdd72c344dc63b6a296c` passed six associated GitHub Actions workflows (runs `50714768411`, `50714768439`, `50714770617`, `50714770593`, `50714770636`, `50714770743`). API Dispatcher confirms **110/110 passed, 0 failed, 0 skipped**, including F65. F65 is closed at source level only; operational acceptance remains excluded.
> **WP-SI07-F65 EXACT-HEAD CI CLOSEOUT — 2026-12-21:** F65 is now verified and closed at source level. Test commit `aba542b61e5d7078f6aecdd72c344dc63b6a296c` was associated with six successful GitHub Actions runs: push — API Dispatcher Contract `50714768411` and Progress Log Lifecycle `50714768439`; pull_request — Weekly Report Contract `50714770617`, Project Controls Registry Mutation Recovery `50714770593`, Progress Log Lifecycle `50714770636`, and Weekly Report Mutation Recovery `50714770743`. The API Dispatcher job log explicitly includes `tests/wp_si07_frontend_api_alignment.test.js` and reports **110/110 passed, 0 failed, 0 skipped**, including F65 subtest 110. All six workflow jobs completed successfully. This is source/mock CI only; it does not establish Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance. WP-SI07 remains ACTIVE for the remaining nested response/conditional-branch and field-to-schema crosswalk.
> **LATEST WP-SI07 CHECKPOINT — SI07-F65 Project Overview response and Project-scope protection (2026-12-21):** The Project Overview frontend now requires an explicit successful response, an exact returned `project.Project_ID` match for the requested/current Project, and typed required arrays/count summaries before rendering. Requests capture the Project ID at dispatch; success and failure callbacks from a prior Project are ignored after the active Project changes. Invalid current-scope responses display an incomplete-response warning rather than rendering potentially stale or malformed dashboard data. Backend calculations, permissions, API payload, schema v7, stored data, and features are unchanged.
>
> Source implementation commit **54051051e75fcb31ba6bbf4080964d37f02f1fe5**; focused regression commit **aba542b61e5d7078f6aecdd72c344dc63b6a296c**. The F65 regression covers positive response, active/requested Project mismatch, returned Project identity mismatch, malformed success flag, malformed arrays, milestone/count summary types, negative orphan count, null response and blank scope. An isolated local Node harness of the validator logic passed **11/11 cases**; this does not execute the repository test file or replace CI. **Exact-head GitHub Actions verification PASSED:** see the F65 exact-head CI closeout immediately below.
>
> WP-SI07 remains ACTIVE for remaining nested response/conditional-branch crosswalk, exact field-to-schema mapping, source exit review and exact-head verification. Schema v7 remains frozen (30 tabs / 462 ordered headers); F27/F28 remain held. WP-SI08/WP-FIN01 remain REMOVED. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only. No live Apps Script/browser/Sheets/Drive/identity acceptance.


## SI07-F65 — Project Overview response contract and scope isolation (2026-12-21)

**Disposition:** Implemented on the existing development branch; exact-head CI pending; not yet closed.

The Project Overview loader previously accepted any truthy `success` response and rendered it without checking that its `project.Project_ID` matched the Project requested by the loader or the currently selected Project. The loader now captures the requested Project ID before dispatch, requires explicit `success === true`, validates the Project identity and the required response collection/summary types, and ignores both success and failure callbacks when the selected Project has changed. A malformed response for the still-active Project displays a clear incomplete-response warning instead of rendering the data.

The validator reflects the actual backend response contract: Deliverables uses `total/pending/statuses`; Risks and Issues use `open/statuses`; Milestones uses `total/achieved/delayed/ongoing`. The test fixture was corrected after comparing it with the backend implementation. No backend calculation, permission, API payload, schema, data, or feature changed.

Source commit: `54051051e75fcb31ba6bbf4080964d37f02f1fe5`. Focused regression commit/current recorded branch head: `aba542b61e5d7078f6aecdd72c344dc63b6a296c`. Regression cases cover valid response, requested/current Project mismatch, returned Project identity mismatch, non-boolean success, malformed arrays, malformed summary fields, negative orphan count, null response, and blank scope. An isolated local Node harness of the validator logic passed **11/11 cases**; this does not execute the repository test file or replace CI. Exact-head GitHub Actions subsequently passed; see the F65 exact-head CI closeout immediately below. Keep F65 open pending exact-head verification.
> **LATEST WP-SI07 STATUS OVERRIDE — 2026-12-21:** Findings F53–F55 are implemented and closed at source level. The API read-boundary sanitizer removes internal _rowIndex metadata from Project Register, Gantt/Baselines, and WBS/Schedule response records while preserving enriched business fields and API behavior. The source/mock regression set passed 15/15 workflows after rerunning the initial harness failures against branch checkout 7c5163184cf58d03fad71e15cb218a607eff4bee; API Dispatcher passed 95/95; associated PR workflows passed 4/4. WP-SI07 remains ACTIVE for remaining response/mutation crosswalk, schema-v7 ordered mapping, conditional failure/uncertain outcome review, and exit gate. WP-SI08 and WP-FIN01 are REMOVED. Live operational validation remains reserved for the owner.

> **LATEST SOURCE / CI REVALIDATION — 2026-12-20:** The final F32 source refinement is commit `eccf4dc84b4389e88c5533055ea6a18ea9b8f02a`. All 17 push-triggered workflows for that exact source commit completed successfully (**17/17 success, 0 failed**). WP-SI01 consolidated regression run `50644999034` passed **299/299 tests**; API Dispatcher Contract Regression also passed. This revalidation includes the authentication-table preparation stage tracking and moves it after target validation in update/delete flows. Static JavaScript parsing again passed for `Code.gs`, `index.html` (template expression substituted for parsing only), and the focused test file. No live Apps Script/browser/Sheets/identity/production validation was performed.
>
> **AUTHORITATIVE WP-SI07 UPDATE — 2026-12-20:** Owner approved SI07-F32. It is now IMPLEMENTED in `Code.gs`, `index.html`, and `tests/user_admin_mutation_integrity.test.js`. All five user-administration mutation families (create, update, activate/deactivate, delete, password reset) track ordered write stages under the existing script lock. A failure before any write is returned as `outcome: rejected`; a failure after writes begin returns `success:false`, `partialFailure:true`, `outcome:'uncertain'`, target User_ID, completed stages, failed stage and whether the existing Audit_Logs partial-failure entry was written. No new sheet/header/schema was added.
>
> The UI now refreshes the user list and directs the operator to inspect Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs before retrying an uncertain operation. Password-reset failures explicitly warn not to share the temporary password until a later verified reset. Delete records intent and completion as separate audit actions. **This is not atomicity or guaranteed rollback:** automatic compensation was not added because cross-tab operations and credential/session side effects are not proven safely reversible. Partial outcomes are journaled where possible and require deliberate inspection/reconciliation; if audit writing also fails, the response marks `journaled:false`.
>
> **Verification:** all 6 `.gs` files, the templated inline script in `index.html` (after substituting its Apps Script template expression for syntax-only parsing), and `Presentation.html` passed static JavaScript parsing. The focused user-admin test file has 14 tests. Latest WP-SI01 consolidated regression: **299/299 passed, 0 failed** (workflow run 50644569690); latest test commit `4161dda9d27b42e9ce2de3859d4bb3c7f8392e80` had **5/5 triggered workflows successful**. API Dispatcher Contract Regression also passed on the unchanged application-source version. These are source/mock CI checks only, not Apps Script runtime, browser, live Sheets/Drive, identity or production acceptance.
>
> WP-SI07 remains ACTIVE / IN PROGRESS for the remaining nested API response/schema-field crosswalk and source-level exit review. After source-level closure, hand over to the user for live validation. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy questions remain unresolved limitations.

> **WP-SI07 CONTINUATION UPDATE — 2026-12-20:** The full current source set has now been rechecked, including `DigestDispatchLedger.gs` (the two digest-ledger APIs are defined there). Current inventory: **75 direct private API invocation expressions / 71 distinct dashboard API methods; 71/71 have server definitions and 71/71 are allowlisted.** The 74-entry allowlist additionally contains three non-dashboard routes: the approved legacy import alias, the fixed-depth WBS compatibility endpoint, and the separate Google-credential login route. No frontend-to-server method gap was found.
>
> Static syntax checks passed for all six `.gs` files; the inline JavaScript in `index.html` passed after substituting its single Apps Script template expression with an empty JavaScript string for parsing; the inline JavaScript in `Presentation.html` passed unchanged. This is syntax-only, not Apps Script/browser runtime acceptance. The exact source/test blobs remain identical to tested commit `bda0903bb1b2b6b35346213b53838af1db79454a` (15/15 push workflows successful). No application source or schema was changed in this continuation update.
>
> Remaining work is still substantive: complete the per-method nested response, conditional-branch, failure-callback and schema-field crosswalk; preserve F27/F28 and financial/currency/EVM policy questions as unresolved limitations; then perform the WP-SI07 source-level exit review. WP-SI08 and WP-FIN01 remain removed, not deferred. User-led live validation follows source-level closure.

> **AUTHORITATIVE CONTINUATION CHECKPOINT — 2026-12-20 (supersedes older checkpoint values below):** Repository `vryburanfh-prog/PMS-VRY`; only development branch `pms-modernization/workspace-actions-and-compact-forms`; branch HEAD at checkpoint `07106cef4798624ee949c0fe358067182aa43ff2`; `main` remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7` (2,733 commits ahead / 0 behind); PR #109 remains Draft / open / unmerged. The exact application-source and focused-test blobs on this documentation head are byte-identical to tested source/test commit `bda0903bb1b2b6b35346213b53838af1db79454a`. That source/test commit completed **15/15 push-triggered GitHub Actions workflows successfully**. Source/test checkpoint only; this is not Apps Script runtime, browser, live Sheets/Drive, identity, or production acceptance.
>
> **API inventory revalidated against all eight current .gs/.html source files:** 75 direct private API invocation expressions across 71 distinct dashboard API methods; all 71 have server definitions and are in `PMS_API_ALLOWLIST_`. The three additional allowlist entries without dashboard callers are `apiImportDatabaseFromGoogleSheet` (approved compatibility alias), `apiSaveProjectWbsDepth` (fixed-depth compatibility endpoint), and `apiLoginWithGoogleCredential` (separate authentication route). The dispatcher itself is not counted as a private business API. No frontend-to-server definition or allowlist gap was found.
>
> **Programme owner direction remains binding:** WP-SI07 is the final active source-development package. WP-SI08 and WP-FIN01 are REMOVED from the active programme and future roadmap; older mentions are historical audit records only and must not be treated as deferred, planned, or restartable work. F27/F28 and the financial/currency/EVM policy questions formerly associated with F02/F03 remain unresolved limitations; removing WP-FIN01 does not resolve them. Complete nested response/schema-field reconciliation and the WP-SI07 source-level exit review. After source-level closure, hand over to the user for live testing and validation. Do not perform live Sheets/Drive, deployment, browser, identity, or production acceptance.
>
> **Controls:** zero-cost only; no branch creation, merge, deployment, paid service, main modification, live data mutation, destructive test, or operational acceptance. Preserve schema v7 (30 tabs / 462 ordered headers), IDs, current API contracts and the approved Project → Module → Activity → Task hierarchy unless a separately evidenced and owner-approved correction is required.

# WP-SI07 — Frontend–API–Process Flow Alignment Audit

**Status:** IN PROGRESS — source inventory and critical-path remediation completed; owner-approved F09–F13 implemented; field-level API matrix tranches B2/B3 source-reviewed  
**Owner authorization:** Programme owner instruction dated 2026-12-20  
**Source baseline:** ebb092de9b8c2072eacdb6360b1acc110e2024b3  
**Branch / PR:** pms-modernization/workspace-actions-and-compact-forms / PR #109 (Draft / Open / Unmerged)  
**Predecessor:** WP-SI06 formally closed at source-development level on 2026-12-20  
**Deferred package:** WP-SI08 — original WP-SI07 scope, deferred unchanged

## 1. Owner-directed scope amendment

The programme owner explicitly directed that the recommended Frontend–API–Process Flow Alignment Audit be executed as WP-SI07, and that the original WP-SI07 scope be moved to WP-SI08.

This is a superseding owner-directed amendment to the earlier programme charter. The previous charter text limiting the sequence to WP-SI01–WP-SI06 and stating that no WP-SI07 should be introduced is retained as historical context, but no longer governs the current approved sequence.

The current order is:

1. WP-SI01 — System Architecture & Source-of-Truth Audit — closed.
2. WP-SI02 — WBS & Database Structural Integrity — closed.
3. WP-SI03 — Scheduling & Gantt Standardization — closed.
4. WP-SI04 — Progress Measurement & Calculation Governance — closed.
5. WP-SI05 — Progress Logs, Reporting & Performance Reconciliation — closed.
6. WP-SI06 — UI/UX, Database & System-Wide Conformance — closed.
7. **WP-SI07 — Frontend–API–Process Flow Alignment Audit — active.**
8. **WP-SI08 — original WP-SI07 scope — deferred; not started.**

The audited repository charter does not contain a separate detailed charter defining the original WP-SI07 scope. Accordingly, WP-SI08 is recorded as the unchanged deferred owner scope; this audit does not infer, rewrite, split or expand it. Its exact approved scope must be carried forward from the programme owner's prior scope record when WP-SI08 is formally opened.

## 2. Purpose and audit boundary

Verify that every meaningful user-facing workflow is aligned with the backend API contract and the underlying data/permission/process rules. The trace covers:

- Screen and form inputs, default values, field names and payload construction.
- API method availability, signatures, dispatcher allowlisting, authentication and module/project permissions.
- Backend required-field checks, type/range/date validation, project ownership and parent-reference checks.
- Physical schema compatibility, canonical-to-legacy mapping and read/write gates.
- Response envelopes, success/failure handling, confirmation prompts, refresh behavior and uncertain outcomes.
- Process sequencing for WBS, scheduling, progress evidence/review/application, weekly reporting, financial/procurement, user administration, reporting, exports, presentation generation and database transfer.
- Existing regression coverage and residual operational validation gaps.

This package is an audit and alignment decision package, not implementation authorization. No application source, schema, data, permission, workflow or user record was changed under WP-SI07. Findings requiring behavior changes must be separately approved before implementation.

## 3. Evidence and method

The audit used the exact source baseline above and inspected index.html, Code.gs, Security.gs, DatabaseSchema.gs, relevant Node/source/mock tests and the existing WP-SI04, WP-SI05, WP-SI06 and WP-FIN01 audit records.

No Apps Script runtime, browser session, live Google Sheet/Drive, Google identity, email/trigger, deployment or production test was performed. Repository source inspection cannot establish live deployed-version parity or prove the behavior of the live workbook.

## 4. Frontend/API inventory

### 4.1 Dispatcher and endpoint parity

The dashboard uses the PMS_SERVER_RUN proxy to route private methods through apiDispatch(method, args, token). Login and logout use dedicated dispatcher paths. The private method allowlist is in Security.gs.

The final identifier inventory found:

- **69 distinct allowlisted API methods referenced by index.html.**
- All 69 have a matching backend function definition and appear in the private API allowlist.


A second static call-expression pass counted **77 frontend .api*() invocations** across the RPC proxy, including dispatcher invocations. The unique private endpoint inventory remains 69. No required-argument arity mismatch was found. Two calls omit only trailing optional/defaulted parameters: the Progress Log submission path omits the legacy applyToSchedule parameter (the submission helper does not use it to approve/apply a log), and the legacy user-status helper omits reason (the backend supplies a default audit reason). This is not treated as a payload mismatch.
- **Two allowlisted methods are not referenced by the current index.html:** apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth. They are classified as dormant/alternate/legacy candidates, not as defects merely because no dashboard caller was found.
- apiDispatch, apiLoginWithPassword and apiLogout are dispatcher/authentication control names and are not counted as private allowlisted endpoints.
- Gantt quick-edit uses a proxy variable for two conditional API calls; the static inventory includes both apiQuickUpdateGanttActivity and apiUpdateLeafActivityProgress.
- The existing api_dispatch_contract regression asserts that dashboard API identifiers are allowlisted and that allowlisted method names resolve to server functions.

This corrects the earlier preliminary call-count estimates in the session: the verified unique private dashboard inventory is 69 methods, not 63 or 65.

### 4.2 API grouping

| Domain | Dashboard/API coverage |
|---|---|
| Authentication and session | apiGetSessionContext, apiGetBootstrapData, apiLoginWithGoogleCredential, password-login dispatch, apiLogout |
| Project and portfolio | Project Register, Project Overview, Portfolio, Executive Dashboard, Project Module reports, project references, snapshots and baseline APIs |
| WBS and schedule | Module, Activity, Task, dependency/Gantt reads and updates, leaf Activity updates, weighted recalculation, baseline creation, archive/delete/restore |
| Progress and reporting | Progress Log save/review, Weekly Report save/delete/void, report consumers, CSV/print/report exports |
| Project Controls and resources | Registry reads/writes/deletes, team workload, employee directory, cross-module work, risk, alert thresholds and escalations |
| Finance and procurement | Combined procurement/financial read, separate save/delete APIs, schema diagnostics, reconciliation export |
| User administration | User list/create/update/status, password reset and deletion |
| PMO and client outputs | Digest build/dispatch, digest trigger status/configuration, PMO snapshot capture/read, client presentation options/generation |
| Data transfer and system state | Backup copy, template readiness, restore preview/execution, Start Fresh, system readiness |

### 4.3 Form-to-process alignment observed

| UI workflow | Main payload/API path | Source-level alignment |
|---|---|---|
| Project Register | Project fields, Currency, progress method and roll-up basis → apiCreateProject / apiUpdateProject | Required project name and supported progress-policy values are validated server-side. The Project form does not verify a positive success envelope before resetting; see SI07-F05. |
| Module | Project_ID, Module_Name, WBS_Weight and baseline dates → apiSaveMainWbs | Server validates required Module name, date pairs, durations, progress bounds, project permission and duplicate active Module code. |
| Activity | Parent Module, Task_Name, weighting, measurement settings, quantities, schedule and dependency fields → apiSaveSubWbs | Server validates parent existence/ownership, archive state, schedule dates, progress measurement and whether the Activity is a leaf or Task-bearing parent. UI suppresses parent-level execution fields when active Tasks exist. |
| Task | Module/Activity parent, Activity_Name, weight, measurement fields, schedule, dependency and critical flag → apiSaveActivity | Server validates the Project/Module/Activity chain, rejects cross-project or archived parents and governs reparent/weight changes. Legacy API function names map to the canonical Task table. |
| Gantt quick edit | Schedule fields and, for unmeasured records only, Actual_Progress → apiQuickUpdateGanttActivity or apiUpdateLeafActivityProgress | UI disables direct actual-progress editing whenever a measurement method is assigned; measured execution is routed through Progress Logs. A latent backend validation defect is recorded as SI07-F04. |
| Daily Progress Log | Execution scope, date, quantity/percentage, notes, evidence and correction link → apiSaveProgressLog | UI fixes new/updated records to Submitted; backend independently validates execution scope and measurement/evidence. Reviewer approval and schedule application are separate backend outcomes. One confirmation-cancellation defect remains; see SI07-F01. |
| Weekly Report | ISO reporting week/period, Module, narrative, snapshot source and progress values → apiSaveWeeklyReport | Existing backend rules preserve immutable submission attribution and snapshot provenance under the WP-SI05 contract. |
| Project Controls registry | Registry-specific field set → apiSaveProjectControlRecord | Server enforces configured field allowlists, validation and WBS scope checks. |
| Team workload | Employee, Module/Activity scope, allocation and date range → apiSaveTeamWorkloadAssignment | Separate server validation and project scope controls exist; full allocation/business-policy limits remain governed by existing SI02 evidence. |
| Procurement | PO/reference, description, Module, vendor, quantity, costs, ETA and delivery status → apiSaveProcurementItem | Current schema-v5 compatibility gate safely blocks unsupported full-form writes. Optional Module reference is not validated by the save API; see SI07-F02. |
| Financial Monitoring | Category, description, Module, budget, committed, actual and status → apiSaveFinancialItem | Current schema-v5 compatibility gate safely blocks unsupported full-form writes. Optional Module reference is not validated by the save API; see SI07-F02. |
| User administration | User profile, project assignments, authentication mode and status → user-admin APIs | Current list API exposes Has_Password_Login and UI only shows Reset Password for active password-login users; server independently rejects reset when no credential exists. Status actions verify returned User_ID and Is_Active in the current management table. |
| PMO/export/presentation | Project scope, filters, presentation focus, snapshot and digest configuration → corresponding APIs | Server-side module permission checks and output-scoping controls exist; external email, live sharing and actual export behavior remain untested operationally. |

## 5. Findings and dispositions

Severity describes source-level control risk, not measured production impact.

### SI07-F01 — Cancelling the approval confirmation still approves the Progress Log

**Severity:** High — workflow/approval integrity  
**Source:** index.html, reviewDailyLog, approximately lines 4700–4724; Code.gs, apiReviewProgressLogLocked_.

The UI prompts the reviewer to approve a log and apply its progress snapshot. When the reviewer selects Cancel, applyToSchedule becomes false, but the frontend only exits when the decision is Rejected. It still calls apiReviewProgressLog with decision Approved and applyToSchedule false.

The backend accepts this combination: it records Approval_Status = Approved and its review audit; it skips the schedule-application step when applyToSchedule is false. The UI therefore changes the record to Approved even though the reviewer cancelled the only confirmation shown.

**Required disposition:** The confirmation must be an actual cancellation gate for both decisions. If approval-without-application is an intended supported process, expose it as a separate, explicit reviewer action with wording that clearly says the log will be approved but will not update execution progress. Do not silently reinterpret Cancel as that action.

**Regression gap:** Add a deterministic UI/API contract test proving that a false confirmation causes no review RPC. Separately test any deliberately supported Approved-but-not-applied path and its response/audit wording.

### SI07-F02 — Financial and Procurement saves do not validate the optional Module reference against the Project

**Severity:** Medium — referential integrity; conditional on a schema that supports full-form writes  
**Source:** Code.gs, apiSaveProcurementItem (approximately lines 6299–6395) and apiSaveFinancialItem (approximately lines 6445–6535); index.html procurement/financial form payload builders.

The UI obtains its optional Module choices from the selected project's WBS list, which is a useful client-side constraint. However, the two save APIs copy payload.Main_WBS_ID into the record without resolving the referenced Module and checking that it exists, belongs to the supplied Project_ID and satisfies the chosen archive/reference policy.

The APIs do validate that an existing financial/procurement record belongs to the supplied Project when updating it. That is not the same as validating the new or changed Module foreign key. The existing Phase 10 tests cover cross-project ownership of the financial/procurement record itself, but the inspected cases do not establish cross-project validation for the supplied Main_WBS_ID.

**Current-schema boundary:** Schema-v5 compatibility checks fail closed for unsupported canonical fields and the UI disables create/edit when those fields cannot be physically stored. This reduces immediate exposure on the current legacy schema. It does not remove the API contract gap once an approved canonical schema enables these writes.

**Required disposition:** Before any schema/feature implementation enables these fields, validate a nonblank Main_WBS_ID server-side against the same Project_ID and an explicitly approved active/archived reference rule. Add tests for valid same-project, unknown, cross-project and archived Module references. Preserve blank values if unassigned line items are permitted by the later financial policy.

### SI07-F03 — Financial and procurement amounts are rendered without a project currency identifier

**Severity:** Medium — financial presentation / interpretation  
**Source:** index.html, formatCurrencyNum (approximately line 5576) and renderProcurementAndFinancialsView / renderFinancialsSubpanel; Code.gs, apiGetProcurementFinancialData (approximately line 6046).

The Project Register contains a Currency field, but the procurement/financial read API returns projectId and the financial/procurement collections without the Project Currency. The formatter emits a locale-formatted number with two decimal places but no currency code or symbol. Summary cards and line-item amount cells therefore display monetary amounts without identifying their denomination.

This is a frontend/API presentation gap, distinct from the broader currency-blind portfolio aggregation and multi-currency policy questions already documented in WP-FIN01.

**Required disposition:** Once WP-FIN01 Workstream B confirms the governing currency policy, return the project's reporting currency in the workspace API contract and display it consistently beside all budget, commitment, actual, variance and procurement cost values. Do not infer currency from browser locale or hard-code USD. Do not introduce FX conversion in WP-SI07.

### SI07-F04 — Gantt Task quick-update has a latent temporal-dead-zone error in its measured-progress validation path

**Severity:** Medium — latent API-path failure; normal dashboard path currently suppresses the triggering input  
**Source:** Code.gs, apiQuickUpdateGanttActivityLocked_ (approximately lines 3729–3747); index.html, Gantt quick-edit handlers (approximately lines 3045–3106).

The backend checks isPrivilegedProjectRole_(ctx.role) when a caller supplies Actual_Progress for a measured Task, but declares const ctx = assertPermission_(...) only after that check. Under JavaScript lexical scoping, ctx is in its temporal dead zone at the point of use, so a caller entering this branch receives a ReferenceError rather than the intended authorization/evidence validation.

The current dashboard disables the Actual_Progress field whenever Progress_Measurement_Method is nonblank and omits the property from the Gantt payload in that state. Thus the normal UI flow does not currently enter this branch. The private API remains available through the dispatcher, so a direct or future client caller can still trigger it.

The same branch requires a privileged documented correction and evidence notes, while the current Gantt quick-edit payload does not include a Remarks/evidence field for that measured-progress path.

**Required disposition:** Decide whether measured actual progress should be categorically rejected from this Gantt API (and handled only through Progress Logs) or support a separate evidence-backed correction path. Then ensure authorization context is initialized before any role check and add a regression for the chosen contract. Do not weaken the Progress Log approval/evidence policy.

### SI07-F05 — Save-success response validation is inconsistent across forms

**Severity:** Low — client confirmation / failure clarity  
**Source:** index.html, Project form submit handler; handleSaveMainWbs, handleSaveSubWbs, handleSaveActivity, submitDailyLogForm, submitWeeklyReportForm, submitControlsRegistryForm, submitProcurementForm and submitFinancialForm.

Several form callbacks treat only an explicit success:false as failure and otherwise clear/reset the form or refresh the view. The Project Register callback does not verify the returned success flag or project identity before resetting the form. Other workflows use the stronger pattern of requiring success:true and validating the returned entity or identity, such as the user-status, workload, Progress Log review and export flows.

The inspected backend save APIs ordinarily return success:true or throw on failure, so this is not evidence that current successful writes are failing. It is a response-contract resilience gap: a null, undefined or malformed success response can be presented as completed by the weaker handlers.

**Required disposition:** Standardize mutation response contracts and require success:true plus the expected returned record/identity before clearing the form or presenting success. Where an API intentionally returns a compound outcome (for example, baseline capture or Progress Log application), validate and display each outcome separately. Preserve refresh-before-retry behavior when persistence is uncertain.

## 6. Reconfirmed dependencies and conformant controls

These items were checked during the UI/API trace but are already documented in prior packages. They are not duplicated as new SI07 findings.

### 6.1 Combined Procurement / Financial read permission

The dashboard presents Procurement & Logistics and Financial Monitoring as separate subtabs but loads both collections through apiGetProcurementFinancialData. That endpoint requires both Procurement_Logistics.view and Financial_Monitoring.view before returning either dataset. This can block a user who is authorized for only one module.

This is an existing WP-FIN01 finding and remains a cross-package dependency, not a new SI07 defect. Any future split or permission-aware response requires a bounded decision and regression plan; do not silently change the current permission contract in this audit.

### 6.2 Schema-v5 Finance / Procurement compatibility gate

The frontend's full-form fields include canonical Financial_Status and new procurement quantity/cost/delivery fields. The current physical schema-v5 headers retain legacy Financial_Monitoring and Procurement_Logistics layouts. The adapter maps only approved aliases and does not equate Payment_Status with Financial_Status or collapse procurement quantity stages/status meanings. The API returns write-compatibility diagnostics and the UI disables create/edit when required fields are unsupported while preserving safe read/delete behavior.

**Disposition:** Conformant with an accepted legacy-schema limitation. Do not remove the fail-closed gate or create alias mappings without an approved semantic mapping and schema decision. This is already recorded in WP-FIN01.

### 6.3 Progress measurement and WBS process

The UI distinguishes Module, Activity and Task presentation while retaining legacy API function names for some canonical tables. Activity-level execution is editable only where it is a leaf; Task-bearing Activities are calculated parents. The backend validates parent ownership, archive state, schedule date pairs, weighting/reparent permissions and measurement constraints.

Measured Task/Activity progress is not directly editable from the Gantt quick-edit UI. Quantity, evidence-backed manual percentage and binary milestone methods flow through Progress Log controls; Level of Effort remains disabled in the UI until a supported time-phased earning/calendar contract exists. Duration-Based Weighting is a roll-up weight basis, not a substitute for elapsed-time physical accomplishment. This matches the prior WP-SI03/WP-SI04 policy boundary.

### 6.4 Progress Log and Weekly Report evidence

Progress Log submission sets the initial state to Submitted and does not expose submitter/approval overrides. Server validation checks execution scope and measurement evidence. Only the dedicated review endpoint changes review state; reviewed logs are immutable and corrections use a new linked log. Applied logs cannot be rejected through the normal review endpoint. Weekly Reports preserve original submission attribution and snapshot provenance under the previously approved SI05 contract.

### 6.5 User administration source path

The current user-list API returns Has_Password_Login from active Auth_Credentials. The current admin table renders Reset Password only when that flag is true and the role is not Administrator; the reset API independently rejects accounts without a password credential and prohibits password reset for Administrator accounts. The current status handler verifies the returned User_ID and Is_Active flag before refreshing the list.

This source path addresses the previously reported UI concern about exposing Reset Password for Google-only users. It does not prove that the live deployed Apps Script version matches this repository head; live user testing remains outside this audit.

### 6.6 Authentication and API allowlisting

Private dashboard calls use the tokenized dispatcher and are checked against the allowlist. The dispatcher sets request-scoped authentication context and private endpoints retain operation-level permission checks. The existing api_dispatch_contract regression covers dashboard allowlist parity and backend function resolution.

## 7. Existing regression evidence and targeted test plan

Relevant existing suites include:

- tests/api_dispatch_contract.test.js — dashboard/allowlist parity and backend API resolution.
- tests/composite_permissions.test.js — composite source permission gates and protected data projections.
- tests/phase10_schema_adapter.test.js — Finance/Procurement schema aliases, write compatibility, CRUD and current record project ownership.
- tests/progress_log_lifecycle.test.js — Submitted-only lifecycle, reviewed-record immutability and UI action visibility.
- tests/user_admin_mutation_integrity.test.js — serialized user-administration mutations and administrator safeguards.
- tests/project_controls_server_validation.test.js and tests/team_workload_server_validation.test.js — Project Controls and workload server-side validation.
- tests/weekly_report_contract.test.js and tests/weekly_report_mutation_recovery.test.js — Weekly Report API, snapshot and recovery contracts.

The inspected repository test inventory contains source/mock tests, including static UI assertions, but no browser-driven UI acceptance suite. The following regression cases should be added if the corresponding remediations are approved:

1. Approval confirmation Cancel causes no Progress Log review RPC or state change.
2. Approval without application, if retained, is an explicit separate user action and returns a distinct outcome.
3. Financial/Procurement Main_WBS_ID must belong to the supplied Project and follow the approved archive rule.
4. Gantt measured-progress path follows the chosen supported/unsupported contract and never throws a temporal-dead-zone ReferenceError.
5. Mutation forms do not reset or report success unless success:true and the expected record identity are returned.
6. Finance/Procurement workspace labels every displayed monetary value with the project's reporting currency.
7. If independent module viewing is approved, a user with only Procurement or only Financial_Monitoring view access can load that permitted subtab without receiving the other module's data.

No CI run is claimed for this documentation-only audit checkpoint.

## 8. Prioritized disposition

| Priority | Item | Disposition |
|---|---|---|
| P1 | SI07-F01 approval confirmation cancellation | Owner decision and bounded UI/API correction recommended before operational reviewer use |
| P2 | SI07-F02 financial/procurement Module-reference validation | Resolve before any canonical schema/feature path enables full-form writes |
| P2 | SI07-F03 money values lack currency label | Align after WP-FIN01 Workstream B currency decision |
| P2 | SI07-F04 Gantt measured-progress temporal-dead-zone | Decide whether measured corrections are forbidden or explicitly supported; fix/test only after scope decision |
| P3 | SI07-F05 strict mutation success-envelope checks | Standardize as a reliability hardening pass |
| Existing dependency | Combined Finance/Procurement read permission | Retain in WP-FIN01; do not duplicate or silently change |
| Existing limitation | Schema-v5 read-only form compatibility | Preserve fail-closed behavior pending schema/business decisions |

## 9. Scope boundaries and operational residual risks

WP-SI07 does not authorize application source fixes, behavior-changing test changes, schema/header changes, migration, financial/EVM policy decisions assigned to WP-FIN01 Workstream B, reopening WP-SI01–WP-SI06 without a new material defect, starting WP-SI08, live Sheets/Drive changes, account or role operations, live restore, production test, deployment, merge, paid services, triggers or email dispatch.

The following remain unverified and must be retained as operational residual risks: Apps Script runtime behavior, browser interaction/accessibility/responsive rendering, live spreadsheet headers and data, Google identity and effective role permissions, real concurrency and recovery, live import/restore, trigger/email behavior, live export/print rendering and production/operator acceptance.

## 10. WP-SI07 exit gate

WP-SI07 may be recommended for source-level closure only after:

1. The remaining frontend-to-API request/response contract inventory is reconciled against the endpoint signature list and relevant schema/permission contract.
2. Each confirmed finding is either owner-approved for a bounded remediation, explicitly accepted as a limitation, or transferred to the correct dependent work package.
3. Any approved source changes have deterministic regression evidence on the exact tested commit.
4. The final interface/process matrix, residual risks and owner decisions are recorded.
5. The closure statement clearly excludes live operational acceptance.

WP-SI07 does not claim production readiness. WP-SI08 remains Deferred and unchanged until WP-SI07 exits and the owner explicitly authorizes its kickoff.

## Appendix A — complete private dashboard API method inventory

The current source has 80 frontend API invocation expressions (75 direct private-method calls plus five apiDispatch calls), covering 71 distinct private dashboard API methods plus the Google credential login method dispatched by name. All 71 private methods match the dispatcher allowlist and have server definitions across the six .gs source files; the login route is an explicit dispatcher authentication exception:

**Administration:** apiAdminDeleteUser, apiAdminResetPassword, apiCreateUser, apiGetRoleAccessAdminData, apiGetUsersList, apiToggleUserStatus, apiUpdateUser.

**Project / WBS / schedule:** apiArchiveProject, apiCreateProject, apiCreateProjectBaseline, apiDeleteWbsRecord, apiGetGanttAndBaselines, apiGetPortfolioData, apiGetProjectRegisterData, apiGetProjectWbsAndSchedule, apiQuickUpdateGanttActivity, apiRecalculateWeightedProgress, apiSaveActivity, apiSaveMainWbs, apiSaveSubWbs, apiSetWbsRecordArchived, apiUpdateLeafActivityProgress, apiUpdateProject.

**Progress / reports / registry / workload:** apiDeleteProjectControlRecord, apiDeleteTeamWorkloadAssignment, apiDeleteWeeklyReport, apiGetProjectControlRegistry, apiGetProjectEmployeeDirectory, apiGetProjectModuleReportData, apiGetProgressAndWeeklyReports, apiGetProjectOverviewData, apiGetProjectReferenceNames, apiGetTeamWorkloadData, apiReviewProgressLog, apiSaveProgressLog, apiSaveProjectControlRecord, apiSaveTeamWorkloadAssignment, apiSaveWeeklyReport, apiVoidWeeklyReport.

**Finance / procurement:** apiDeleteFinancialItem, apiDeleteProcurementItem, apiExportPhase10ReconciliationReport, apiGetProcurementFinancialData, apiSaveFinancialItem, apiSaveProcurementItem.

**PMO / executive / risk / presentation:** apiBuildUnifiedPmoDigest, apiCapturePmoSnapshot, apiDispatchPmoDigestEmail, apiGenerateClientPresentation, apiGetAlertThresholdsData, apiGetCrossModuleWorkData, apiGetDigestTriggerStatus, apiGetEscalationsData, apiGetExecutiveDashboardData, apiGetPresentationScopeOptions, apiGetPmoDigestDispatchLedger, apiGetScheduleRiskData, apiReconcilePmoDigestDispatch, apiSaveDigestTriggerConfig, apiUpsertEscalationItem.

**Backup / restore / export / readiness / session:** apiCreateDatabaseBackupCopy, apiCreateDatabaseTemplateCopy, apiExportScopedDatasetCsv, apiGetBootstrapData, apiGetSessionContext, apiGetSnapshotsAndTemplatesData, apiGetSystemReadinessStatus, apiMigrateDatabaseSchemaV7, apiPreviewDatabaseRestoreFromGoogleSheet, apiRestoreDatabaseFromGoogleSheet, apiStartFreshDatabase.

**Authentication:** apiLoginWithGoogleCredential (dispatched by name; apiLoginWithPassword and apiLogout remain explicit dispatcher exceptions).

**Allowlisted but not referenced by the current dashboard:** apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth. The new apiMigrateDatabaseSchemaV7 is referenced by the Administrator-only Database Transfer UI and is included in the 71-method count. Confirm their intended lifecycle before exposing, retaining indefinitely or deprecating them.

---

**Checkpoint:** Source-only UI/API/process trace recorded against ebb092de9b8c2072eacdb6360b1acc110e2024b3. No application behavior, schema, live data or deployment was changed. WP-SI07 remains In Progress; WP-SI08 remains Deferred.


## 2026-12-20 — WP-SI07 owner-approved F01 / F04 / F05 remediation increment

**Owner approval:** Approved in-session on 2026-12-20. Scope is limited to SI07-F01, SI07-F04 and SI07-F05. SI07-F02 and SI07-F03 remain deferred to their Finance/Procurement policy dependencies; no currency or schema policy is introduced here.

### Implemented

- **SI07-F01 — Progress Log review cancellation:** the confirmation now gates both Approved and Rejected review operations. Cancel returns before configuring/calling the review API. Approval continues to mean approval plus application of the submitted progress snapshot; Cancel is no longer interpreted as approval without application. No new approve-without-apply action was introduced.
- **SI07-F04 — Gantt measured-progress authorization:** apiQuickUpdateGanttActivityLocked_ now obtains the WBS edit authorization context before checking the privileged-role requirement. The existing manual-correction reason/evidence validation and quantity/binary restrictions remain unchanged.
- **SI07-F05 — mutation response confirmation:** Project, Module, Activity, Task, Progress Log, Weekly Report, Project Controls registry, Procurement and Financial form callbacks now require success === true, a nonblank returned entity identity, the expected identity on updates, and matching Project_ID where applicable before resetting/navigating as success. Malformed or uncertain responses retain the form, refresh the relevant source-of-truth view, and instruct the operator to inspect before retrying. Project baseline-capture outcomes remain separately presented from the confirmed Project update.

### Regression and CI

Added tests/wp_si07_frontend_api_alignment.test.js for:
- Cancelled Approved and Rejected review confirmations making no RPC call.
- Gantt manual-progress role validation using the initialized authorization context.
- Positive success, returned identity and Project scope checks.
- All audited save forms using the response-confirmation guard.

Updated the existing Progress Reporting Security regression to assert the corrected cancellation gate. The existing API Dispatcher Contract workflow now runs the new WP-SI07 test file and is also triggered by the Progress Reporting Security test file.

Initial CI evidence:
- API Dispatcher Contract Regression — **passed** on 1a9eaf08bbfd8493f881012d28f046280e324cf1, including the new WP-SI07 tests.
- Progress Reporting Output Security Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Progress Log Lifecycle Governance Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Weekly Report Contract Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.
- Weekly Report Mutation Recovery Regression — **passed** on f92fcf4d5b1b2166da8c15522d5df58b464dd208.

Latest workflow-trigger commit at this documentation checkpoint: 08488de1a961fda108793b5e82a5fcf3f3d545cd. Exact-head API Dispatcher Contract and Progress Log Lifecycle runs were still queued/in progress when this note was prepared; do not treat them as passed until their final conclusions are checked.

### Boundaries and remaining work

No database header/schema, stored data, permission matrix, Progress Log approval policy, financial/currency policy or new user-facing capability was added. F02 and F03 remain unresolved/deferred. The full SI07 request/response, field, schema, permission and process-flow matrix is not yet complete; WP-SI07 remains IN PROGRESS. WP-SI08 remains deferred and unchanged.

All evidence is source/mock regression only. Apps Script runtime, browser/accessibility/responsive behavior, live Sheets/Drive, identity/role, concurrency, triggers/email, export rendering and production acceptance remain untested operational residual risks. PR #109 remains Draft/open/unmerged; main untouched; zero-cost only.


### Exact source/test checkpoint verification — 2026-12-20

The application/test source checkpoint 08488de1a961fda108793b5e82a5fcf3f3d545cd is now verified by the relevant zero-cost GitHub Actions suites:
- API Dispatcher Contract + WP-SI07 Frontend/API Alignment tests: **9/9 passed**, run 50597340867.
- Progress Log Lifecycle Governance: **8/8 passed**, run 50597340877.
- Weekly Report Contract: **21/21 passed**, run 50597344614.
- Weekly Report Mutation Recovery: **11/11 passed**, run 50597344613.
- Progress Reporting Output Security: **7/7 passed**, run 50597320210 (same application/UI and test source; later workflow-only changes do not alter these sources).

The earlier failed Progress Reporting run 50597244308 was caused by an outdated test assertion expecting the superseded Cancel behavior. The assertion was corrected to test the new cancellation gate, and the rerun passed 7/7. No unresolved failure from this remediation increment remains in the relevant suites.

Documentation-only follow-up commits were made after source/test checkpoint 08488de1a961fda108793b5e82a5fcf3f3d545cd; they do not alter the tested application or regression-test sources. The current branch head must still be read from GitHub rather than inferred from this source/test checkpoint.


## 2026-12-20 — Additional PMO digest and concurrency contract trace (current HEAD 4b74043e177f474c0c7da56d66a578bc9a34942b)

**Scope:** Read-only source/test inspection of the unified PMO digest preview, manual email dispatch, scheduled trigger dispatch, and existing mutation-lock coverage. No application source, workflow, test, schema, trigger, email or live data was changed.

### SI07-F06 — Manual digest dispatch response contract does not match the frontend success check

**Severity:** Medium — false-negative operator confirmation; can prompt duplicate resend.

- Frontend `index.html`, `sendUnifiedDigestEmail_` (approximately lines 7635–7665), accepts a successful result only when `success === true` and `res.recipients` is a non-empty array.
- Backend `Code.gs`, `apiDispatchPmoDigestEmail` (approximately lines 7644–7708), returns `success: true`, `status: 'SENT'`, `dispatchId`, `recipientsCount` and `subject`; it does not return a `recipients` array.
- Therefore, a successful backend dispatch does not satisfy the UI's success predicate. The interface presents an unconfirmed-dispatch warning despite the backend having sent the email and recorded the audit event.
- The warning tells the operator to check delivery before retrying, which is safer than an unconditional resend but does not resolve the false-negative contract.
- Existing `tests/pmo_digest_dispatch_integrity.test.js` verifies server-generated content, permission checks, audit failure handling and recipient validation. It explicitly asserts `recipientsCount`, but does not verify that the frontend checks the backend's actual response envelope.

**Required disposition:** Align the UI success predicate with the established backend response (including `status === 'SENT'` and a nonblank `dispatchId`), or approve a deliberate backend response-contract change. Add a frontend/backend contract regression. No change is made pending owner approval.

### SI07-F07 — Digest preview is not the exact content that manual or scheduled dispatch sends

**Severity:** Medium — preview/communication consistency.

- Frontend `openPmoDigestModal` builds the preview using current alert and schedule-risk state values (`maxAllocPct`, `budgetWarnPct`, `lookaheadDays`) and the currently selected project.
- The preview is placed in an editable textarea. The UI passes the textarea value to `apiDispatchPmoDigestEmail`.
- The backend intentionally ignores caller-supplied digest text and rebuilds the digest server-side for security. This is the correct trust boundary and must be preserved.
- However, `apiDispatchPmoDigestEmail` calls `apiBuildUnifiedPmoDigest(pid, {})`, so dispatch uses builder defaults (100% allocation, 85% budget warning and 7-day lookahead) rather than the preview's options. The scheduled runner `runScheduledPmoDigestTrigger_` also builds with `{}`.
- Consequently, the displayed preview can differ from the actual manual or scheduled email. Editing the preview textarea also does not change the email body; only recipient and subject inputs affect manual dispatch.

**Required disposition:** Decide whether preview options are intended to govern dispatch. If yes, pass a validated, bounded options object to the server and rebuild from those same options immediately before send; continue ignoring client-supplied body text. If not, render the preview using the exact dispatch defaults and make its read-only/generated status explicit. Scheduled-trigger policy must be handled separately and documented. No threshold or trigger behavior is changed pending owner approval.

### SI07-F08 — PMO digest dispatch lacks a source-level serialization/idempotency guard

**Severity:** Medium — duplicate dispatch and uncertain-outcome recovery.

- Manual `apiDispatchPmoDigestEmail` creates a fresh UUID for each request, sends email, then writes the audit event. It does not acquire a script lock or accept/check a stable idempotency key.
- Scheduled `runScheduledPmoDigestTrigger_` validates the installed trigger UID and rejects stale trigger identities, but it does not serialize concurrent executions or persist a per-run deduplication marker before dispatch. Each invocation generates a fresh dispatch UUID.
- Both paths correctly distinguish uncertain mail-service outcomes and post-send audit failure; they warn operators not to resend. This is useful recovery messaging but is not duplicate suppression.
- Existing locks are deliberately scoped to selected workflows (for example User Admin, WBS execution, Weekly Reports and Phase 10). The PMO digest paths are not wrapped by those locks.
- Existing `tests/pmo_digest_dispatch_integrity.test.js` covers stale trigger identity and send/audit outcomes, but does not simulate overlapping manual requests or duplicate invocations of the same current trigger.

**Required disposition:** Define the desired duplicate-delivery policy before changing behavior. A robust design needs a stable request/run identity and a durable state transition that distinguishes pending, sent and uncertain outcomes; a lock alone cannot prove whether an email was delivered when the mail service outcome is ambiguous. Scheduled and manual dispatch must share or explicitly separate that policy. No email/trigger operation or source change was performed.

### Cross-cutting process-flow observation

The backend's server-generated digest rebuild is a positive security control: browser-supplied body text is not trusted. Preserve this control while resolving F06–F08. The current UI success-envelope mismatch and preview/options mismatch are independent contract issues; do not “fix” them by trusting the textarea body.

### Current disposition and next work

- SI07-F06, F07 and F08 are newly recorded source-level findings; they are **not implemented and are not owner-approved for behavior change**.
- SI07-F02/F03 remain deferred to WP-FIN01 policy decisions.
- The next audit pass remains the broader field-level request/response and permission/process reconciliation, including mutation outcomes outside the already audited save forms.
- WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED**. All live email, installed-trigger execution, Apps Script runtime and real concurrency behavior remain untested and are reserved for the user's final operational acceptance stage.


## 2026-12-20 — Cross-module mutation and deletion confirmation trace

**Scope:** Read-only comparison of Project Controls registry, Team Workload, Weekly Reports and Phase 10 Financial/Procurement mutation paths, shared database locking helpers, and corresponding frontend callbacks. No application/test/workflow/schema/live data was changed.

### SI07-F09 — Delete callbacks accept generic success without matching deleted-record identity

**Severity:** Low–Medium — weaker operator confirmation and inconsistent API contracts.

- Project Controls registry deletion, Team Workload deletion, Weekly Report draft deletion, Procurement deletion and Financial item deletion return only `{ success: true }` after the server-side operation.
- Their frontend callbacks accept `success === true` without a returned record identifier or operation identifier.
- By contrast, WBS archive/delete callbacks verify the returned `recordId` and `recordType`; other mutation paths increasingly return the persisted record or a typed operation result.
- The server methods do validate project ownership and module delete permission before deleting. This finding is not evidence of an authorization bypass or an incorrect row being deleted.
- For operations where the row deletion succeeds but the audit write fails, the frontend receives a failure/exception and cannot distinguish a fully persisted deletion from an uncertain or partially recovered outcome using a typed response. Phase 10 has explicit row restoration on audit failure; Weekly Reports record partial-failure evidence; Project Controls and Team Workload do not have the same recovery envelope.

**Required disposition:** Standardize delete outcomes to return the deleted identity, project scope, and an explicit operation outcome where the method can establish it. Preserve existing module-specific rollback/partial-failure semantics; do not blindly retry or report success from a generic boolean. Add response-contract and failure-stage tests. No change made.

### SI07-F10 — Full mutation serialization is inconsistent across Project Controls and Team Workload

**Severity:** Medium — concurrent identity allocation and multi-step mutation integrity.

- Weekly Report operations use `withWeeklyReportMutationLock_`; Phase 10 Procurement/Financial mutations use `withPhase10MutationLock_`; WBS execution uses `withWbsExecutionMutationLock_`; User Admin has its own mutation lock.
- Project Controls registry save/delete and Team Workload save/delete do not wrap their complete read/validate/ID allocation/write/audit sequences in a module-level mutation lock.
- The shared `insertRecord_` and `updateRecordById_` helpers acquire a script lock around their individual row writes. This protects the physical append/update operation, but it does not serialize the preceding `generateNextId_` read and subsequent audit as one logical transaction.
- `generateNextId_` reads the current maximum ID without acquiring a lock. Two concurrent create requests in these modules can therefore calculate the same next ID before either appends its row. The append helper serializes the row appends but does not recalculate or reserve the ID; duplicate identifiers remain a plausible race.
- Unlocked delete paths also perform row lookup, row deletion and audit as separate stages. A lock inside a lower-level helper does not protect direct `sheet.deleteRow` operations or the complete lifecycle.
- This is a source-level concurrency exposure. It has not been reproduced in a live Apps Script runtime, and no claim is made that a duplicate ID or lost update has occurred in production.

**Required disposition:** Before implementation, confirm the desired lock boundary and ordering. The preferred pattern is one re-entrant module/workflow mutation wrapper around identity lookup/allocation, validation, persistence, and primary audit; lower-level helpers should recognize an already-held script lock. Keep the critical section bounded and preserve explicit partial-failure/rollback reporting. Add deterministic lock/ID-allocation tests. Do not assume that adding a lock only around `generateNextId_` or only around `insertRecord_` resolves the full transaction race. No change made.

### Current disposition

- SI07-F09 and SI07-F10 are source-level findings only and are not owner-approved for behavior-changing implementation.
- The audit now contains findings F01–F10: F01/F04/F05 implemented under prior approval; F02/F03 dependent on WP-FIN01; F06–F10 awaiting owner disposition.
- WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED. Live concurrency, Apps Script runtime, browser behavior, and live Sheets/Drive remain untested and reserved for final operational acceptance.


## 2026-12-20 — Reporting, presentation and database-transfer contract trace

**Scope:** Targeted read-only comparison of the current dashboard callsites and backend contracts for Project Module reports, Portfolio/Executive Dashboard reads, Client Presentation generation, and database restore. No application source, tests, workflow, schema, live data or production configuration was changed.

### Confirmed aligned contracts

- **Project Module report export:** The UI requires `success === true`, a Project identity and a `records` array before rendering. The backend returns those fields, plus module name, generation timestamp and nullable current WBS progress. For Project Progress, the UI explicitly renders an unavailable warning rather than interpreting unavailable progress as 0%; the backend derives current progress from the shared WBS projection and applies the Progress Log row-level visibility restriction for Project Team Members.
- **Portfolio read:** The UI consumes the backend's project list, KPI and filter-option response and retains the selected project only when it remains in the returned accessible set. The backend applies Portfolio permission, composite source permissions, assigned-project filtering and an explicit privileged-role gate for archived records. This targeted trace found no request/response mismatch.
- **Executive Dashboard read:** The UI sends the active Project ID (or an empty portfolio scope) and consumes the backend summary/report/audit payload. The backend applies Projects view permission and composite permissions for its source modules. The success response is consumed as a read model; no mutation is initiated by this view.
- **Client Presentation generation:** The UI payload keys (`projectId`, `focusScope`, `wbsIds`, `customModules`, `audienceTone`, `deckTitle`, `customPrompt`) match the backend configuration contract. The backend validates the scope and allowed custom modules, bounds selected WBS IDs, checks Project edit and presentation-export permission plus required source-module permissions, and verifies selected WBS identities belong to the selected Project. The UI requires a positive success envelope, deck identity, slide array and HTTPS share URL before showing a published result.
- **Database restore:** The UI first requires the read-only preflight's `canImport === true`, presents the full replacement and non-atomicity warning, then distinguishes a confirmed `success === true` result from an uncertain partial restore. The backend returns the corresponding preflight, operation, backup, completed/attempted-tab and uncertainty fields; it journals stages and explicitly instructs operators not to retry after a mutation-stage failure. The legacy import names remain aliases to the canonical restore endpoints.

### Audit conclusion for this slice

No additional defect is recorded from these four targeted traces. The checks are source-level only and do not establish browser rendering, actual role/session behavior, spreadsheet/Drive behavior, email delivery or Apps Script runtime acceptance.

### Remaining WP-SI07 work

- Complete the remaining field-level payload, required/optional field, schema mapping, project/parent-reference, permission and failure-envelope reconciliation for the outstanding workflow groups.
- Obtain owner dispositions for SI07-F06–F10 before any behavior-changing remediation. SI07-F02/F03 remain dependent on WP-FIN01 policy decisions.
- Reconcile the resulting evidence into the WP-SI07 exit-gate assessment. WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**.


## 2026-12-20 — Administration, PMO snapshots and escalation workflow trace

**Scope:** Read-only comparison of User Administration status mutation, Role/Access Governance read, PMO snapshot read/capture, escalation read/upsert, and the live alert/schedule candidate promotion path. No application source, tests, workflow, schema, or live data was changed.

### Confirmed aligned controls

- **User status mutation:** `apiToggleUserStatus` is wrapped in the User Admin mutation lock. The backend returns `{success, user}` after updating the active flag, revoking sessions on deactivation, synchronizing trusted Administrator state, and writing the audit record. The frontend's success callback refreshes the bootstrap user list. This is functionally refresh-based confirmation, although it does not inspect the returned typed envelope before initiating refresh.
- **Role/Access Governance:** The UI passes the active Project ID (or portfolio scope); the backend requires Projects view permission and returns role-permission and user-assignment detail only to an Administrator. Password/secret/token/hash-like fields are stripped from user rows before response. Non-admins receive no role or user assignment rows.
- **Snapshot read:** The backend applies privileged-management role and Projects view checks, computes current metrics through the Phase 19 metric path, filters saved snapshots to the caller's visible Project scope, and caps the returned archive at 30 rows. The UI consumes the `current` and `snapshots` response.
- **Escalation read:** The backend applies privileged-management and Projects view checks, validates composite source permissions, filters persisted escalations by visible Project scope, and builds candidates from alert-threshold and schedule-risk APIs. The UI consumes `escalations`, `candidates`, and count fields.
- **Escalation save/resolve:** The UI sends the fields accepted by the backend and requires a successful refreshed escalation-list response before replacing the rendered list. The backend validates title and existing-record Project scope, preserves original creator/creation time on update, and attempts rollback if persistence or audit fails. A post-save refresh failure is explicitly distinguished as saved-and-audited; the caller is instructed not to retry.

### SI07-F11 — PMO snapshot idempotency check and append are not one serialized operation

**Severity:** Medium — duplicate snapshot risk under concurrent or retried requests.

- `apiCapturePmoSnapshot` accepts an `Idempotency_Key` and checks whether the derived `SNP-REQ-...` identity already exists before appending.
- The lookup, append, and audit are not enclosed in a snapshot mutation lock. Two concurrent requests using the same key can both observe no existing row and append the same Snapshot_ID.
- The rollback path removes rows by Snapshot_ID, so a concurrent duplicate with the same identity could make rollback broader than the individual request that failed.
- The no-key generated ID is timestamp plus a three-digit random suffix and is also not reserved within a serialized critical section.
- The UI retains a pending request key until it receives a valid refreshed snapshot list, which is useful retry protection, but it cannot close the server-side race between idempotency lookup and persistence.

**Required disposition:** Serialize the complete idempotency lookup, identity reservation, append and primary audit sequence; re-check the key inside the critical section; ensure rollback targets only the row written by that operation. Add deterministic same-key concurrency and retry tests. No change made.

### SI07-F12 — Escalation upsert has no workflow-level mutation serialization

**Severity:** Medium — duplicate identities and lost-update risk.

- `apiUpsertEscalationItem` performs existing-ID lookup, Project ownership validation, identity generation, row append/update, and audit without a workflow-level lock.
- Concurrent creates can generate colliding IDs or interleave lookup and append; concurrent updates can read the same prior row and overwrite each other's changes.
- The catch path attempts to restore the previous row or remove a newly created row by matching Escalation_ID. Without serialization, rollback may interact with another request using the same identity.
- The UI disables the Save button while its request is pending, but this only limits duplicate submissions from that one browser interaction; it does not serialize other users or sessions.

**Required disposition:** Add a bounded escalation mutation wrapper around identity lookup/allocation, ownership validation, persistence, and audit; re-read the target inside the lock and make rollback operation-specific. Add concurrent create/update and audit-failure tests. No change made.

### SI07-F13 — Cross-project resource-capacity candidate is promoted as one invalid Project scope

**Severity:** Medium — incorrect scope propagation in the candidate-to-escalation process.

- The resource-capacity alert aggregates an employee's active allocation across multiple Projects and emits `projectId` as a comma-separated list of Project IDs.
- `apiGetEscalationsData` copies that value into a candidate's `projectId`.
- The UI's `promoteCandidateToEscalation_` copies `cand.projectId` directly into the single `Project_ID` field, then submits it as the escalation target scope.
- `apiUpsertEscalationItem` treats that value as one Project ID for role/permission checking and persistence. A comma-separated multi-Project value is not a valid single Project_ID and can therefore fail authorization or create a record with a noncanonical Project reference, depending on the caller's role and downstream validation.
- The underlying alert is legitimately cross-project; the defect is the loss of its multi-project scope when promoted into a schema that stores one Project_ID.

**Required disposition:** Define an explicit escalation scope model before remediation: either select one owning Project with the other affected Projects retained as structured related references, or support a true portfolio-level escalation with a separately validated scope field. Do not store a comma-separated list in Project_ID. Add candidate-promotion and scope/permission tests. No change made.

### Current disposition

- SI07-F11, F12 and F13 are source-level findings only; none is implemented or owner-approved for behavior-changing remediation.
- F01/F04/F05 remain implemented under prior approval; F02/F03 remain dependent on WP-FIN01; F06–F13 await owner disposition.
- WP-SI07 remains **IN PROGRESS**. WP-SI08 remains **DEFERRED / NOT STARTED**. Browser behavior, Apps Script runtime, live multi-user concurrency, live email/trigger execution, and live Sheets/Drive behavior remain outside this source-only audit.



## 2026-12-20 — Cross-module read models, resource directories and progress workspace trace

**Scope:** Read-only comparison of cross-module work, alert thresholds, schedule-risk scan, project reference-name directory, employee directory, Project Controls registry, Team Workload, and the combined Progress Log / Weekly Report workspace. No application source, test, workflow, schema, permission, or live data was changed.

### Confirmed aligned contracts and controls

- **Cross-module work:** The UI sends the selected Project (or portfolio scope) and a bounded lookahead value, then requires `success === true`, an `items` array and `counts` object. The backend independently requires a privileged management role, Projects view permission and composite visibility for WBS/Schedule, Milestones, Deliverables and Permits. It filters source records to the caller's visible Project assignments and returns normalized cross-module items and counts. The UI's active-Project filter is an additional presentation filter, not the security boundary.
- **Alert thresholds:** The UI sends the selected Project/portfolio scope and the two threshold values. The backend clamps the resource-allocation and budget-warning thresholds to a positive minimum, independently checks privileged management role, Projects view permission and composite source permissions for Team Workload, Financial Monitoring and Procurement/Logistics, and filters underlying source records to visible Projects before aggregating. The UI stores and renders the returned alert model only after a positive success envelope. The existing cross-project resource alert intentionally aggregates assignments across accessible Projects; its invalid single-Project escalation promotion remains separately recorded as SI07-F13.
- **Schedule-risk scan:** The UI sends a lookahead window and consumes the backend's `items` and `counts` model. The backend bounds lookahead to 1–90 days, checks privileged management role, Projects view and composite permissions for WBS/Schedule, Milestones, Deliverables and Permits, and restricts records to visible Projects. Date events are source-specific and completed/cancelled/closed records are excluded according to their module status semantics. Invalid populated dates fail the scan rather than being silently treated as valid dates. No request/response mismatch was found in this trace.
- **Project reference-name directory:** The details modal remains usable if reference-name enrichment fails; the UI initially renders the record's stored values and treats the directory as supplementary labels. The endpoint requires authenticated project assignment plus WBS/Schedule and Team Workload source visibility, and returns only Project, active Module/Activity/Task and project-scoped employee display-name maps. A failed directory request is logged without blocking the read-only details modal. This is a deliberate optional enrichment dependency, not a new access defect.
- **Employee directory:** Responsible-person suggestions are loaded asynchronously from the selected Project and are optional datalist assistance. The endpoint requires Team Workload view permission, filters out Cancelled/Released/Inactive assignments, and returns only distinct employee name, ID and position fields. A failed suggestion request does not block form entry or submission.
- **Project Controls registry:** The read API selects a configured registry, requires that registry's own module view permission, filters records and WBS reference choices to the selected Project, and returns that module's create/edit/delete/approve flags. The UI consumes the registry key, records, Module/Activity choices and permission object. Save payloads are checked against a server-side per-registry field contract; the server validates the record and WBS scope. The previously recorded generic delete confirmation and transaction-lock findings (F09/F10) remain separate from this read contract.
- **Team Workload:** The read API requires Team Workload view permission, returns selected-Project assignments plus a deduplicated utilization roll-up only across Projects visible to the caller, and provides scoped Module/Activity choices and permissions. Save validates employee name, allocation and WBS references against the selected Project. The previously recorded full-transaction serialization concern (F10) remains open; this trace does not treat row-level helper locks as a full transaction boundary.
- **Progress and Weekly Reports:** The UI requires `success === true` before accepting the response and consumes Project summary, Progress Logs, Weekly Reports, WBS choices, Task choices and explicit permissions. The backend requires Progress view plus WBS/Schedule source visibility; it separately gates Weekly Report rows using Weekly_Reports.view. Project Team Members receive only their own Progress Logs (using submitter email with a legacy attribution fallback). The Project progress values are taken from the shared WBS projection and remain null/unavailable when the projection is unavailable, rather than being silently coerced to zero. Weekly Report save/void/delete operations use the dedicated mutation lock and the existing SI05 lifecycle/recovery contract. This slice found no additional field or permission mismatch.

### Audit conclusion for this slice

No additional SI07 finding is recorded from these read-model and resource-directory traces. The cross-project resource-capacity candidate promotion remains covered by SI07-F13, and the Project Controls / Team Workload transaction and delete-outcome risks remain covered by SI07-F09/F10.

### Remaining work

The remaining WP-SI07 reconciliation is to consolidate the complete field/schema/permission/process matrix and disposition register, then assess the exit gate. F06–F13 remain awaiting owner disposition except for dependencies explicitly assigned to WP-FIN01. This documentation-only pass does not authorize implementation of those findings.

Operational residual risks remain unchanged: Apps Script runtime, browser/accessibility/responsive behavior, live Sheets/Drive, identity/role behavior, real concurrency, trigger/email execution and production acceptance are not verified. WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**.


## 2026-12-20 — Existing regression coverage and remaining test gaps for F06–F13

**Scope:** Reviewed the current branch's focused Node/source-mock regression tests for digest dispatch, PMO snapshots, ancillary table integrity, Project Controls, Team Workload, API dispatch and the dedicated WP-SI07 alignment suite. This is a test-coverage review, not execution of the tests and not a claim of runtime validation.

### Coverage confirmed from test source

| Finding / area | Existing test evidence | Coverage boundary / remaining gap |
|---|---|---|
| F01 | `tests/wp_si07_frontend_api_alignment.test.js` verifies both Approved and Rejected confirmation cancellation configure no review RPC. | Focused source-mock UI contract; does not prove browser dialog behavior. |
| F04 | Same suite executes the Gantt quick-update function with initialized permission context and verifies role-based measured-progress rejection. | Does not exercise live Apps Script execution or every role/method combination. |
| F05 | Same suite verifies explicit success, returned record identity and Project scope, plus required save-form checks and refresh-before-retry wording. | Static/source-mock contract; not an end-to-end browser workflow. |
| F06 | `tests/pmo_digest_dispatch_integrity.test.js` covers server-generated body, source permission denial, SENT_AUDIT_FAILED, invalid recipients and trigger replacement/rollback. | No focused UI regression was found proving that the manual dispatch UI accepts only the backend's `SENT` plus nonblank `dispatchId` response. |
| F07 | Digest tests establish that dispatch ignores caller-supplied body and rebuilds content server-side. | No test proves preview options and manual/scheduled dispatch defaults are identical, nor documents the intended options policy. |
| F08 | Digest tests cover audit failure after successful send and trigger configuration recovery. | No test proves concurrent/manual-vs-scheduled duplicate suppression or durable pending/sent/uncertain request identity. Mail delivery ambiguity remains unresolved by tests. |
| F09 | Several module-specific response and recovery tests exist; the WP-SI07 suite covers positive identity/scope for selected save forms. | No common delete-response contract test was identified that verifies deleted identity, Project scope and operation outcome across all delete callbacks. |
| F10 | Project Controls and Team Workload tests validate field/WBS rules and server-side validation calls. | These tests do not demonstrate serialization across lookup, ID allocation, write and audit, or deterministic concurrent collision behavior. |
| F11 | `tests/ancillary_table_integrity.test.js` verifies snapshot request-key handling, idempotency conflict, rollback/uncertain outcomes, and UI key reuse. `tests/pmo_snapshot_scope.test.js` verifies visibility/scope guards. | Existing tests do not run concurrent same-key captures against a shared fake sheet/lock. They therefore do not disprove the lookup/append race recorded in F11. |
| F12 | Ancillary integrity test checks escalation Project ownership and compensation paths. | No concurrent create/update or operation-isolated rollback test was identified. |
| F13 | Scope and candidate promotion are source-traced in this audit. | No focused test was identified for cross-Project resource-capacity candidate promotion into a canonical single-Project or portfolio-level escalation scope. |

### Additional observation — CI applicability

The latest documentation-only commit triggered Weekly Report Contract, Weekly Report Mutation Recovery and Progress Log Lifecycle workflows successfully. Those green runs are not evidence that the F06–F13 test gaps above have been closed. The dedicated API dispatcher / WP-SI07 alignment workflow was not among the runs observed on the documentation-only head; the existing test file is present in the branch, but a passing run on this exact head was not established by this review.

### Required test plan before closure

1. F06: UI/backend response-contract test for `SENT`, nonblank `dispatchId`, failed/partial/unknown outcomes, and duplicate-send-safe operator messaging.
2. F07: golden-output test proving the preview and dispatch use the same validated options and generated content, or proving both intentionally use the same defaults.
3. F08: deterministic concurrent manual/scheduled request tests, stable run identity, and recovery tests for send success followed by audit/state persistence failure.
4. F09: parameterized delete response tests for each audited module, including unknown/partial outcome and refresh-before-retry.
5. F10: deterministic lock-boundary tests for concurrent identity allocation, update collision, and audit failure across Project Controls and Team Workload.
6. F11: concurrent same-idempotency-key capture test proving exactly one durable snapshot and operation-specific rollback.
7. F12: concurrent escalation create/update and audit-failure tests proving re-read and rollback isolation.
8. F13: candidate-promotion tests proving a multi-Project source cannot be written into a single Project_ID field and that the selected portfolio/Project scope is authorized.

### Conclusion

Existing source/mock tests give useful coverage of the earlier F01/F04/F05 corrections and selected failure/scope paths for F06–F13. They do **not** close the concurrency, preview parity, delete identity, or cross-Project promotion gaps. No additional numbered finding is added; these are verification gaps attached to F06–F13.

WP-SI07 remains **IN PROGRESS**. No test was run by this documentation-only review; no source, test, schema, workflow, live data, email, trigger or deployment was changed.


## 2026-12-20 — Final core lifecycle, WBS, administration and data-transfer trace

**Scope:** Read-only review of the remaining high-impact workflow groups against current source and focused regression-test files. This closes the outstanding source-review slice for Project lifecycle, WBS/dependency/baseline behavior, user administration, import/restore preflight and Start Fresh. It does not constitute a fresh execution of the test suite.

### Project lifecycle, schedule dependencies and baseline

Reviewed `tests/dependency_archive_reconciliation.test.js`, `tests/wbs_consumer_parity.test.js` and `tests/project_progress_integrity.test.js` alongside the current Code.gs/index.html contracts.

Confirmed source/test coverage includes:
- Project archive and restore recover pre-archive status from the latest audit event; legacy restore requires an explicit status rather than guessing.
- Dependency records are authoritative in Schedule_Dependencies; conflicts are surfaced without silent mutation, relation-set drift is rejected before dependency writes, and legacy migration is read-only.
- Task editor blocks unresolved dependency state and submits one canonical dependency relation payload.
- WBS/Task effective progress and weight calculations share the same projection across Gantt, Project Overview, print/export and related read consumers, with explicit orphan/unavailable diagnostics.
- Reparenting and weight changes follow the approved baseline/recalculation controls; baseline capture uncertainty is surfaced rather than treated as success or blindly retried.
- Project progress remains WBS-derived; submitted logs/reports do not become an alternative progress source, and weighted physical progress is not misrepresented as monetary Earned Value.

No additional SI07 finding is raised from this slice. This is a source/test-contract conclusion, not proof of live scheduling, dependency or baseline operation.

### User administration and authorization

Reviewed `tests/user_admin_mutation_integrity.test.js`, `tests/composite_permissions.test.js` and `tests/project_assignment_canonical_precedence.test.js`.

The focused test sources cover the shared Users Admin lock, lock release on success/failure, last-active trusted Administrator protection inside the locked mutation path, session revocation on deactivation, and server-side permission/assignment precedence. The exact UI/API behavior for an operator's real Google identity and live spreadsheet state remains excluded from this source-only review.

No additional SI07 finding is raised here. Prior operational observations about user add/edit/delete/deactivate behavior must still be validated in an authorized live test environment before production acceptance; source-mock coverage cannot settle those observations.

### Import, restore, Start Fresh and system readiness

Reviewed `tests/database_import_preflight.test.js` and `tests/start_fresh_scope_recovery.test.js`.

Focused test coverage includes:
- Read-only full-restore preflight across all 28 application-owned tabs / 435 ordered headers.
- Schema-v2/v3/v4 additive mapping rules to schema-v5 and rejection of mixed/unknown layouts, header drift, duplicate IDs, broken WBS references and invalid field semantics.
- Failure injection at table boundaries and audit stages, with explicit uncertain outcomes and no-retry recovery instructions.
- Full backup re-open verification before destination mutation.
- Inclusion of lazy application tabs and preservation of workbook-only tabs.
- Start Fresh backup and persistent journal before clearing, including optional application tables and recovery messaging.

These controls support the previously documented restore/process-flow assessment. They do not authorize or verify a real Google Sheets restore, Start Fresh operation, or production database mutation.

### Endpoint inventory and dormant methods

Reconciled the existing 69-method dashboard inventory against the dispatcher contract test. The two allowlisted but dashboard-unreferenced methods remain `apiImportDatabaseFromGoogleSheet` and `apiSaveProjectWbsDepth`. No evidence in this slice establishes that either should be exposed in the current UI or removed. Keep both classified as dormant/alternate/legacy candidates pending an explicit owner lifecycle decision; do not alter the allowlist in this audit.

### Consolidated source-review conclusion

The reviewed core lifecycle, WBS/dependency/baseline, administration and data-transfer groups have focused source/mock regression coverage for their documented invariants. No additional numbered SI07 finding is added from this final source-review slice.

This does not close F06–F13, which retain their specific owner decisions and regression gaps recorded above. F02–F03 remain dependent on WP-FIN01. The two dormant allowlisted APIs require lifecycle disposition if the owner wants the inventory fully dispositioned.

**WP-SI07 exit assessment:** The source-review coverage is now substantially reconciled across the dashboard's major workflow groups, but the package is **not ready for formal closure**. Remaining exit blockers are: (1) owner disposition for F06–F13; (2) WP-FIN01 decisions for F02–F03; (3) exact-head regression evidence for approved remediations and any future fixes; and (4) explicit lifecycle disposition for the two dormant allowlisted methods. Runtime/browser/live Sheets/Drive/identity/concurrency/email/trigger/production acceptance remain operational residual risks and are not silently converted into source-level pass criteria.

No application source, test, schema, permissions, allowlist, workflow, live data, email, trigger or deployment was changed in this review. WP-SI07 remains **IN PROGRESS**; WP-SI08 remains **DEFERRED / NOT STARTED**.


## 2026-12-20 — F06–F08 owner decision package (proposed policy; not implementation approval)

The following recommended decisions are grounded in the current manual and scheduled digest flow. They are recorded for owner review. They do not authorize code, schema, trigger, email or live-data changes.

### Current source contract observations

- The backend manual dispatch returns `success: true`, `status: 'SENT'`, a nonblank `dispatchId`, `recipientsCount`, and `subject`.
- The current manual UI instead checks `res.recipients` as a nonempty array. The backend does not return that field, so the UI's success condition does not match the actual API contract (F06).
- The preview builder accepts `maxAllocPct`, `budgetWarnPct`, and `lookaheadDays`. The UI supplies the current alert/schedule values when building the preview.
- Manual dispatch currently ignores the browser's digest body and rebuilds server-side using empty/default options. The editable textarea can therefore imply that edits will be sent when they are not. Scheduled dispatch also uses the default options (F07).
- Manual and scheduled sends each create a fresh UUID dispatch ID, send email, then write an audit record. There is no durable pre-send reservation or shared deduplication identity. Mail send exceptions and post-send audit failures are distinguished as uncertain / already-sent outcomes, but there is no shared durable reconciliation ledger (F08).

### Proposed owner decisions

| Finding | Recommended decision | Rationale and control boundary |
|---|---|---|
| F06 — Manual dispatch response | **Adopt the backend's typed outcome contract.** The UI may display success only when `success === true`, `status === 'SENT'`, and `dispatchId` is a nonblank string. Display the dispatch ID and recipient count. Any thrown/unknown outcome must instruct the operator to verify delivery/history before attempting another send. | Aligns the consumer to the existing server contract; does not require changing the API return shape. |
| F07 — Preview/dispatch parity | **The server-generated preview is the authoritative message.** Dispatch must receive the same bounded options used for preview, revalidate them server-side, and rebuild immediately before sending. The preview body should be read-only and explicitly labelled “preview; server regenerates at dispatch”; user-editable subject and recipients remain separate inputs. Do not accept a caller-edited body as the email body. Scheduled dispatch continues to use the saved/default schedule policy, not transient UI preview options. | Prevents a misleading editable preview and ensures manual dispatch uses the selected thresholds/lookahead without trusting client text. Scheduled settings remain independent and deterministic. |
| F08 — Duplicate/uncertain dispatch | **Adopt at-most-once attempt semantics per intentional request/run, not content-based deduplication.** Each deliberate manual send gets a unique client-generated request key; each scheduled occurrence gets a deterministic key based on the configured trigger identity and scheduled occurrence. A durable server-side ledger must atomically reserve the key before sending and transition it through `PENDING` → `SENT` or `UNKNOWN` (and a safely classified pre-send rejection where applicable). A repeated key must never send again. `UNKNOWN` and `SENT_AUDIT_FAILED` require operator reconciliation; no automatic retry. A new manual request key is permitted only after the operator intentionally starts a new send. | Identical content may legitimately be sent in separate reporting cycles, so content hash alone is not a safe dedupe key. MailApp/GmailApp does not provide a transaction spanning email delivery and sheet/property persistence; exactly-once delivery cannot be guaranteed. Prefer preventing duplicate attempts and exposing uncertain outcomes over claiming exactly-once delivery. |

### F08 ledger design boundary requiring a separate implementation proposal

The ledger must be durable, auditable and concurrency-safe. A bounded script lock should cover key lookup, reservation and state transitions; email transmission must occur outside the lock to avoid holding a global lock over an external service call. The ledger must record request/run key, dispatch ID, scope, recipients (or a privacy-minimized recipient representation), subject, actor/trigger identity, timestamps, state, and reconciliation notes. The implementation proposal must compare an application-owned `PMO_Digest_Dispatches` table against the existing script-properties capacity/retention constraints before selecting storage. It must define stale `PENDING` recovery, retention/archival, access controls and how an administrator reconciles delivery without resending.

No new tab, header, trigger schedule, recipient policy, or retention period is approved by this proposal. Do not implement F08 until the ledger storage and operational reconciliation policy are separately approved.

### Recommended implementation order after owner approval

1. F06: align the UI success check and operator messages to the existing typed backend response; add UI contract regression.
2. F07: pass the validated preview options to manual dispatch, rebuild server-side with those options, make the preview read-only, and add preview/dispatch parity regression.
3. F08: prepare a separate ledger/storage and recovery design; obtain approval for any schema/tab/header change before implementation. Then implement shared manual/scheduled request identity and at-most-once reservation, with deterministic concurrency/failure-injection tests.

**Decision status:** Proposed, awaiting owner confirmation. No F06–F08 implementation is authorized by this decision package alone.


## 2026-12-20 — F06/F07 implementation and exact-head source regression

**Owner authorization:** The owner approved the F06–F08 policy package. This section records F06/F07 implementation only; F08 remains design-only pending approval of its storage and reconciliation details.

### F06 — Typed manual dispatch confirmation

- Frontend success is now gated on `success === true`, `status === 'SENT'`, and a nonblank `dispatchId`.
- The confirmation displays Dispatch_ID and recipient count.
- Failure/uncertain responses instruct the operator to verify delivery and dispatch history before retrying.
- The UI no longer checks for the backend-nonexistent `recipients[]` field.

### F07 — Preview/dispatch parity

- The preview is read-only and explicitly states that the server regenerates the content at dispatch.
- Effective bounded options (`maxAllocPct`, `budgetWarnPct`, `lookaheadDays`) are returned by the builder and carried from preview to manual dispatch.
- The dispatch endpoint continues to ignore browser-supplied body text and rebuilds the digest server-side using the validated options.
- Scheduled dispatch continues to use its independent saved/default policy.

### Regression and CI evidence

- Added F06/F07 source/mock tests and extended the existing digest dispatch regression suite.
- Added `tests/pmo_digest_dispatch_integrity.test.js` to the API dispatcher contract workflow and its path filters.
- Workflow: [API Dispatcher Contract Regression — run 50616323414](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/50616323414)
- Result: **19 tests passed, 0 failed**.
- Tested commit: `7888db58feb2a71757bebdb9b6cc8fcce1b05e3f`.
- The later commit `a803f958dc1e9f4ced1fb46694adabf798d70843` adds only the F08 design document; no F06/F07 source changes followed the tested commit.

### F08 — Ledger design prepared, not implemented

The separate `WP-SI07_F08_DIGEST_DISPATCH_LEDGER_DESIGN.md` proposes the `PMO_Digest_Dispatches` optional application-owned tab, ordered headers, manual/scheduled request identities, PENDING/SENT/UNKNOWN state transitions, lock boundaries, stale-record reconciliation, privacy, retention and regression criteria.

The owner-approved at-most-once policy is retained. The exact tab/header contract, 15-minute stale review threshold, 13-month minimum retention, fingerprint/access controls and reconciliation process still require explicit approval before schema or source implementation.

### Residual boundary

CI was source/mock Node.js testing only. No Apps Script runtime, browser, live spreadsheet, email delivery, scheduled trigger, or multi-user concurrency test was performed. F06/F07 are implemented and source-regression passed; they are not operationally accepted. F08 remains design-only. WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — F08 approved ledger implementation and source verification

The owner approved the full F08 storage/reconciliation design. The implementation is now present on the active WP-SI07 branch.

### Implemented controls

- Added the optional, lazy-created `PMO_Digest_Dispatches` ledger with the approved ordered 19-column header contract and schema version 6 (29 application-owned tabs / 454 ordered headers).
- Manual sends require a secure client UUID. The browser retains the same key across thrown/unknown outcomes; a new intentional request is possible only after a confirmed successful result or an Administrator reconciliation to `RECONCILED_NOT_SENT`.
- Scheduled sends use `triggerUid` plus documented time-driven event calendar fields (`year`, `month`, `day-of-month`, `hour`, `minute`, `second`, `timezone`) to create a deterministic occurrence key. Missing required event fields fail closed.
- A script lock protects reservation and state transitions; the MailApp/GmailApp call occurs outside the lock. Repeated keys never send again. Mail exceptions become `UNKNOWN`; successful delivery followed by ledger-state persistence failure remains non-retryable and is promoted to `UNKNOWN` during review; successful delivery followed by audit failure remains `SENT` with `Error_Code=SENT_AUDIT_FAILED` and can only be reconciled as `RECONCILED_SENT`.
- Stale `PENDING` rows are classified as `UNKNOWN` after 15 minutes during a duplicate reservation or Administrator ledger review. No automatic resend occurs.
- Administrator-only ledger review and reconciliation APIs are added to the secured private API allowlist. The PMO Digest modal now exposes an Administrator-only Dispatch Ledger panel showing the latest 50 records and prompting for a bounded reason/evidence reference. Reconciliation writes an audit event. A `SENT` record marked `SENT_AUDIT_FAILED` may only be reconciled as `RECONCILED_SENT`.
- Recipient count and SHA-256 fingerprint are retained instead of raw addresses; the digest body is not stored. No automatic deletion is configured, so the 13-month minimum is not shortened by a purge routine.
- The ledger is included in schema validation, full spreadsheet backup/restore preflight and Start Fresh preservation. Restore blocks if the ledger is missing from either source or destination, preventing silent loss of idempotency history.

### Source/mock CI evidence

- [API Dispatcher Contract Regression — 29 passed, 0 failed](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/50618260692).
- [WP-SI02 Source Integrity Regression — 173 passed, 0 failed](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/50618260710).

Both runs tested source/test head `1554c5a344aacb652bbed78841663b279a8ce389`. The schema-v6 and WP-SI01 regressions also passed on the preceding verification head; no schema contract changes followed.

**Validation boundary:** CI used Node.js source/mock tests only. Apps Script runtime, live Sheets, browser interaction, actual email delivery, installed trigger execution and real concurrent users remain untested. F08 is source-implemented, not operationally accepted. WP-SI07 remains IN PROGRESS and WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — Owner-approved F09–F13 source implementation and schema-v7 checkpoint

**Superseding owner decision:** The programme owner approved the complete F09–F13 recommendation package, including F13 Option B (portfolio-level escalation with normalized `Escalation_Project_Links`). This approval supersedes earlier statements in this audit that F09–F13 awaited owner disposition or that the audit alone did not authorize implementation. Authorization is limited to zero-cost source, UI, schema, migration, preflight, backup/restore, Start Fresh and regression work on `pms-modernization/workspace-actions-and-compact-forms`.

### Implementation recorded

- **F09:** Project Controls and Team Workload delete APIs now return typed outcomes with record ID, Project ID, entity type, operation ID and explicit deleted status. Frontend callbacks verify all identity/scope fields before accepting completion.
- **F10:** Project Controls save/delete and Team Workload save/delete use the shared re-entrant WBS mutation lock around the complete lookup/validation/write/audit workflow.
- **F11:** PMO snapshot capture is serialized. The exact raw `Idempotency_Key` is persisted in `Request_Key`; a SHA-256 digest forms the stable Snapshot_ID. Same-key/same-scope retries resolve before recalculation or new writes; cross-scope reuse is rejected. Legacy request-key lookup remains as a compatibility fallback.
- **F12:** Escalation upsert uses the shared mutation lock. Escalation reads use the same lock so readers do not observe an intermediate parent/link replacement.
- **F13:** Escalations now have explicit `Scope_Type` values (`PROJECT` / `PORTFOLIO`). Portfolio affected Projects are stored as separate `Escalation_Project_Links` rows. Portfolio writes require Administrator or Project Director authority; non-governance readers receive only links and notes within their visible Project scope. Resource-capacity candidates spanning multiple Projects are promoted as portfolio scope.

### Schema and lifecycle impact

Schema version 7 contains **30 application-owned tabs / 462 ordered headers**. It adds `Scope_Type` to Escalations, `Request_Key` to PMO_Snapshots, and the six-column `Escalation_Project_Links` tab.

- Existing schema-v6 Escalations and PMO_Snapshots layouts are recognized by exact ordered-header match and migrated additively.
- Schema-v6 full-restore preflight maps the legacy `PORTFOLIO` sentinel to blank Project_ID plus `Scope_Type=PORTFOLIO`; it does not invent missing affected-Project links.
- The new link table may be absent in a v6 source/destination. Restore maps it as empty and creates a missing destination tab only after a complete spreadsheet backup has been verified.
- Start Fresh accepts the exact v6 ancillary headers and appends the v7 header only after the full-spreadsheet backup and operation journal exist; the associated operational rows are then cleared.
- F02/F03 remain dependencies of WP-FIN01. WP-SI08 remains deferred and unchanged.

### Source/mock regression evidence

- API Dispatcher Contract Regression passed on `f1c738157751a5a1c94a05c791e98c8866b2795e` (run 50622653847), including F09/F10/F11/F12/F13 contract tests, snapshot idempotency tests, portfolio scope/authorization tests and normalized link validation.
- WP-SI01 Consolidated Source Regression passed on `c2d6c1bc28b8df46109ed9743f65f497605eaff4` (run 50621895052).
- WP-SI02 Source Integrity Regression passed on `c2d6c1bc28b8df46109ed9743f65f497605eaff4` (run 50621895062).
- Database Import Preflight and Recovery Regression passed on `c2d6c1bc28b8df46109ed9743f65f497605eaff4` (run 50621895024), including schema-v6 source/destination compatibility and backup-first restore migration assertions.
- Start Fresh / source-integrity tests passed on `89ace8432d7fee95341dddaa5fe20e16bf820840` (WP-SI02 run 50621844353).
- Database Schema, Composite Permission, WP-SI03, API Dispatcher and related source/mock suites also passed on the documented checkpoints.

**Exit status:** WP-SI07 remains **IN PROGRESS**. These are Node.js source/mock results, not Apps Script runtime or operational acceptance. No live Sheets/Drive migration, live multi-user concurrency, browser acceptance, identity/role rehearsal, trigger/email execution, deployment or merge was performed. WP-SI08 remains **DEFERRED / NOT STARTED**.

### Explicit live-database migration safeguard — 2026-12-20

A final lifecycle review removed automatic v6-to-v7 header mutation from ordinary Escalations and PMO Snapshot reads. Legacy reads now return `SCHEMA_MIGRATION_REQUIRED` without changing the spreadsheet. A new Administrator-only `apiMigrateDatabaseSchemaV7` workflow requires the exact confirmation phrase `MIGRATE SCHEMA V7`, validates the legacy headers, creates and verifies a complete spreadsheet copy, records a persistent operation journal, and only then appends `Scope_Type` / `Request_Key` and creates `Escalation_Project_Links`. Partial outcomes are explicitly marked `PARTIAL_UNKNOWN`; no blind retry is advised. The Database Transfer UI exposes the deliberate backup-and-migrate action. This API has not been invoked against the live database.


## WP-SI07 interim exit-gate assessment — 2026-12-20

### Consolidated finding disposition and source/mock evidence

| Finding | Current disposition | Focused evidence |
|---|---|---|
| F01 | Implemented | Progress Log review cancellation and no-RPC regression |
| F02 | Transferred to WP-FIN01 Workstream B | Currency/reporting policy dependency; no WP-SI07 invention |
| F03 | Transferred to WP-FIN01 Workstream B | Currency identifier dependency |
| F04 | Implemented | Gantt measured-progress role/context regression |
| F05 | Implemented | Typed save identity/Project response confirmation |
| F06 | Implemented | Manual digest UI accepts typed SENT/ALREADY_SENT with dispatch identity; uncertain outcomes retain the same request key |
| F07 | Implemented | Read-only digest preview passes the same bounded options to server-generated manual dispatch |
| F08 | Implemented | Durable dispatch ledger covers request-key reservation/conflict, duplicate suppression, UNKNOWN/no-resend, SENT audit failure, stale PENDING and Administrator reconciliation |
| F09 | Owner-approved and implemented | Typed delete identity/scope result and frontend confirmation for Project Controls / Team Workload |
| F10 | Owner-approved and implemented | Shared re-entrant lock around Project Controls / Team Workload mutation workflows |
| F11 | Owner-approved and implemented | Exact snapshot Request_Key, SHA-256 Snapshot_ID, serialized capture, scope conflict, schema-v7 migration |
| F12 | Owner-approved and implemented | Serialized escalation upsert and lock-protected escalation reads |
| F13 | Owner-approved Option B and implemented | PROJECT/PORTFOLIO scope, normalized project links, role enforcement, scoped readers and candidate promotion |

### Interface, schema and permission crosswalk

| Workflow group | Request / input contract | Response / process contract | Schema / permission boundary |
|---|---|---|---|
| Administration | Authenticated user identity, user/role mutation fields, status and reason | Typed mutation result; refresh from server source of truth | Users/Auth/Role_Permissions; Administrator-only governance; session revocation on deactivation |
| Project lifecycle | Project identity, allowed project fields, archive/restore intent | Success identity and status; audit-backed recovery | Projects and Project_Assignments; project assignment and edit permissions |
| WBS / Schedule / Baseline | Project, Module, Activity, Task IDs, parent references, dates, dependencies, weights and baseline intent | Shared WBS projection, explicit unavailable/invalid states, controlled baseline outcomes | Main_WBS/Sub_WBS/Activities/Schedule_Dependencies/Baselines; parent identity and Project ownership validation |
| Progress Logs / Weekly Reports | Target mode, WBS IDs, measured progress, report period and narrative fields | Authenticated submitter, lifecycle status, typed mutation outcomes and recovery states | Progress_Updates/Weekly_Reports; progress and weekly-report permissions; lifecycle/lock rules |
| Project Controls / Team Workload | Registry key, allowed fields, Project/WBS references, allocation and dates | Typed read/save/delete results, permission flags and identity-bound delete confirmation | Per-registry headers, Module/Activity scope, Team_Workload; shared mutation lock |
| Finance / Procurement | Financial and procurement item fields, Project identity and source module | Validated values and source-specific responses | Financial/Procurement schemas; F02/F03 remain WP-FIN01 currency-policy dependencies |
| PMO digest / snapshots | Validated bounded digest options, exact request keys, snapshot scope | Server-generated digest, typed dispatch status/identity, idempotent snapshot result and reconciliation status | PMO_Digest_Dispatches and PMO_Snapshots; Administrator ledger reconciliation; schema-v7 Request_Key |
| Escalations | Scope_Type, Project_ID for PROJECT scope, Linked_Project_IDs for PORTFOLIO scope, title/severity/owner/status | Scoped escalation rows, permission-aware actions, typed save and uncertain outcomes | Escalations + Escalation_Project_Links; Administrator/Project Director portfolio governance |
| Client Presentation | Project, focus scope, WBS IDs, allowed custom modules and audience options | Validated deck identity, slides and HTTPS share URL | Client_Presentations; selected WBS identity and Project scope checks |
| Database transfer | Source spreadsheet, exact schema/field semantics, explicit confirmation | Read-only preflight, full backup, operation journal, per-tab restore outcome and no-retry uncertain status | Schema v7; v6 compatibility; explicit Administrator migration; Start Fresh and restore backup gates |

### API inventory checkpoint

The current source scan counts 80 frontend API invocation expressions (75 direct private-method calls plus five dispatcher calls), covering 71 distinct private dashboard API methods and the Google credential login route. All 71 private methods match the allowlist and have server definitions across the six .gs source files. Two allowlisted methods remain unreferenced by the dashboard: `apiImportDatabaseFromGoogleSheet` and `apiSaveProjectWbsDepth`; their intended lifecycle still requires a documented retain/deprecate decision.

### Exact source/mock regression checkpoint

- API Dispatcher Contract Regression: **46/46 passed**, run 50622653847, tested source/test head `f1c738157751a5a1c94a05c791e98c8866b2795e`. This run includes the F06–F08 digest tests and the F09–F13 alignment, snapshot, portfolio and explicit schema-migration tests.
- WP-SI01 Consolidated Source Regression: passed, run 50622633993, head `ac378013ec2558b9218eef1e9110f3f270283993`.
- WP-SI02 Source Integrity Regression: passed, run 50622634055, same head.
- WP-SI03 Progress Measurement Contract: passed, run 50622634039, same head.
- Database Schema Regression: passed, run 50622633984, same head.
- Database Import Preflight and Recovery Regression: passed, run 50622634013, same head, including schema-v6 source/destination compatibility and backup-first migration checks.
- Composite Permission Regression: passed, run 50622633985, same head.
- Weekly Report Contract, Weekly Report Mutation Recovery and Progress Log Lifecycle suites passed on `f1c738157751a5a1c94a05c791e98c8866b2795e` (runs 50622660003, 50622660119 and 50622660113).

### Remaining exit work

1. Complete a single, detailed field-level matrix for the remaining low-risk and dormant API groups, including every required/optional payload field, enum/date constraints, read response fields, failure envelopes and source table mapping. The method-level inventory and high-risk workflow crosswalk above do not replace this final field-by-field reconciliation.
2. Obtain and record the programme owner's lifecycle decision for the two allowlisted but unreferenced methods: `apiImportDatabaseFromGoogleSheet` and `apiSaveProjectWbsDepth`.
3. Reconcile the remaining matrix and decisions into the final WP-SI07 exit recommendation. Do not close WP-SI07 or start WP-SI08 yet.

**Residual operational risks:** Apps Script runtime, browser/accessibility/responsive behavior, live Google Sheets headers/data, real identity and role enforcement, real multi-user concurrency, backup/restore on live Drive, email delivery, installed triggers, export/print rendering and production/operator acceptance remain unverified. The explicit schema-v7 migration API has not been invoked on the live database. No merge, deployment, paid service or live data operation was performed.


### Dormant API lifecycle disposition — owner-approved (2026-12-20)

Two allowlisted methods are not called by the current dashboard:

- `apiImportDatabaseFromGoogleSheet(sourceSpreadsheetId)` is a backward-compatible alias that delegates directly to `apiRestoreDatabaseFromGoogleSheet(sourceSpreadsheetId)`. It inherits the canonical Administrator-only preflight, backup and restore behavior; it does not implement a separate import path.
- `apiSaveProjectWbsDepth(projectId, depth)` is a guarded compatibility endpoint. The active application uses the fixed two-tier WBS depth; this endpoint validates privileged WBS edit access and returns `{success:true, depth:2, fixed:true}` without mutating data.

**Owner-approved disposition:** retain both as non-UI compatibility endpoints; do not expose them in new frontend workflows; do not remove or formally deprecate them in WP-SI07. Any future removal/deprecation requires a separate owner decision and compatibility impact review.


### Field-level contract matrix tranche B2 — 2026-12-20

The authoritative matrix is `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` (Sections 8–12). It consolidates the 71-method frontend inventory, 75 direct call expressions, request signatures, major payload fields, permissions, schema mappings, exact Project Controls registry required fields/enums/date validation, Progress Log measurement/evidence rules, Weekly Report lifecycle, digest trigger options, presentation scope and owner-approved dormant API retention. Remaining work is exact full response-property transcription for selected read models, full UI form-to-header reconciliation, dispatcher failure-envelope verification, and final exact-head source regression reconciliation. The matrix does not claim all response shapes are closed.


### Field-level contract matrix tranche B3 — 2026-12-20

The authoritative `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` now includes exact top-level response properties for Project Register, Portfolio, Project Overview, Gantt/Baselines, Escalations and Executive Dashboard, plus the actual `PMS_SERVER_RUN` / `apiDispatch` authentication and failure propagation contract. There is no universal JSON error envelope: server exceptions propagate through Apps Script failure handlers; successful response shapes remain method-specific. Remaining exit work is the complete form-to-canonical-header crosswalk, selected mutation nested response checks, and final exact-head regression reconciliation. No source code change is made by this tranche.


### F05 follow-through — snapshot and escalation identity confirmation (2026-12-20)

B8 review found that snapshot capture and escalation upsert returned refreshed collection envelopes without a direct mutation identity. This remaining F05 gap is now closed at source level: APIs add typed mutation metadata, and UI handlers require matching Snapshot_ID/Request_Key/Project scope or Escalation_ID/scope/status/linked-project set in the refreshed collection before confirming the action. API Dispatcher Regression passed 51/51 (run 50630124483); focused Progress Log and Weekly Report suites passed 8/8, 8/8, 21/21 and 11/11 on runs 50630124491, 50630129079, 50630129035 and 50630129050. Current Code.gs, index.html and the two focused test files are byte-identical to tested source/test head fd28927658728e2475eb066c72e0e0ae59c51fba. Operational runtime/browser/live-data validation remains outstanding.


### F05 final mutation response sweep — tranche B10 (2026-12-20)

Completed source-level identity/scope confirmation for remaining active UI mutation paths: Team Workload save now validates Assigned_Project_ID; Procurement and Financial deletes return typed DELETED/entity/record/Project identity; Weekly Report Draft deletion and void return typed report/Project/lifecycle confirmation; Administrator password reset returns and the UI verifies the exact User_ID. The snapshot/escalation B9 identity metadata remains in place. API Dispatcher 53/53 (run 50630764325), WP-SI01 294/294 (50630783611), Progress Log 8/8 (50630783562, 50630787465), Weekly Report Mutation Recovery 11/11 (50630787477), Weekly Report Contract 21/21 (50630787481); all passed. No live operational acceptance is claimed.


### B11 — Digest trigger and Client Presentation crosswalk (2026-12-20)

Scheduled digest configuration and Client Presentation request/response contracts are now reconciled to their current UI submitters and server validators. Digest configuration bounds enabled recipient list to 50 valid emails and hour 0–23; response requires success/config/activeTriggerCount. Client Presentation scope includes Project, focusScope, WBS IDs (max 200), custom modules, audience tone, deck title (max 200), custom prompt (max 4,000); UI requires deck ID, slides array and HTTPS share URL. Trigger execution, email, AI/deck generation and Drive publishing remain unverified. No operational action was taken.

## WP-SI07 B12 — Digest-trigger state and Client Presentation boundary review (2026-12-20)

**Review basis:** current Code.gs and index.html on the active branch, including apiSaveDigestTriggerConfig, apiGetDigestTriggerStatus, runScheduledPmoDigestTrigger_, renderDigestScheduleContent_, saveDigestScheduleConfig_, renderDeckWbsCheckboxes_, submitGenerateClientDeck and apiGenerateClientPresentation. This is source-only evidence; no Apps Script trigger, email, AI generation, Drive publish or live spreadsheet action was performed.

### SI07-F14 — Scheduled digest trigger status can conceal stale-trigger cleanup state

**Severity:** Low–Medium — administrative state visibility and cleanup integrity.

- apiSaveDigestTriggerConfig collects old-trigger deletion failures in cleanupWarnings and returns a cleanupWarning property after the new trigger/configuration has been committed.
- renderDigestScheduleContent_ does not read or display cleanupWarning.
- apiGetDigestTriggerStatus sets activeTriggerCount to the count of every trigger with the digest handler, rather than counting only the trigger whose unique ID matches the currently persisted config.triggerUid.
- The scheduled handler compares the incoming trigger UID with the persisted UID and returns STALE_TRIGGER_IGNORED for old trigger IDs. Therefore stale triggers are prevented from dispatching, but the UI can still label them as active and does not surface the cleanup warning.

**Recommended disposition:** Return the exact configured-trigger state separately from stale matching-trigger count; display cleanup warnings in the schedule modal and on subsequent status refresh; preserve the existing stale-UID no-dispatch guard. Do not automatically resend or reinstall a trigger as a response to a warning. Add tests for successful replacement, failed old-trigger cleanup, status refresh and stale-trigger no-dispatch.

### SI07-F15 — Empty digest hour input is coerced to midnight instead of using the documented default

**Severity:** Medium — unintended schedule timing.

- The schedule UI builds hourOfDay using Number(input.value ?? 8). An empty string is not nullish, and Number('') is 0.
- The server explicitly defaults an absent, null or empty-string hourOfDay to 8, and accepts 0 as a valid hour. Because the UI sends numeric zero, clearing the field bypasses the server default and silently schedules at 00:00.

**Recommended disposition:** Preserve an empty value for server defaulting or explicitly normalize blank input to 8; retain 0 as a valid intentional hour. Add UI/API contract tests for blank, 0, 8, and out-of-range input.

### SI07-F16 — Client Presentation silently truncates WBS selections above 200

**Severity:** Medium — published presentation scope completeness.

- renderDeckWbsCheckboxes_ renders the complete Module and Activity option lists, and submitGenerateClientDeck collects every checked WBS ID without enforcing a 200-selection limit or warning.
- apiGenerateClientPresentation applies .slice(0, 200) to the submitted WBS IDs. It therefore silently drops selections after the first 200 instead of rejecting an oversized request or asking the user to reduce the selection.
- The published deck can be reported as successful even though the UI-selected scope was not fully honored.

**Recommended disposition:** Enforce the same 200-item limit in the UI with a visible selection count/limit and reject more than 200 IDs server-side rather than silently truncating. Add 200/201 boundary tests and verify the selected IDs in the generated fact packet.

### B12 disposition and boundaries

F14–F16 are newly identified source-level findings and are **awaiting owner disposition**. No application source, tests, schema, workflow, permission, live data, trigger, email or deployment was changed in this review. Existing F01/F04/F05 and F06–F13 implementations remain unchanged. F02/F03 remain WP-FIN01 dependencies. WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.
## WP-SI07 B13 — API inventory and frontend failure-callback sweep (2026-12-20)

**Inventory result:** A fresh scan of the current index.html found 75 direct private API call expressions across 71 distinct private API methods. All 71 have matching server function definitions across Code.gs, DigestDispatchLedger.gs and Security.gs, and all 71 are present in PMS_API_ALLOWLIST_. The allowlist has three additional names not called through the dashboard method syntax: apiImportDatabaseFromGoogleSheet and apiSaveProjectWbsDepth (the two owner-approved dormant compatibility endpoints), plus apiLoginWithGoogleCredential (the separate Google credential login route).

**Failure-handler sweep:** Every inspected direct API callsite had an explicit or shared failure callback except one. The Gantt quick-update conditional calls share a PMS_SERVER_RUN request object already configured with success and failure handlers; database restore preflight and restore each have their own failure callback. The uncovered callsite is refreshUsersList(), which calls apiGetBootstrapData() with a success handler but no failure handler.

### SI07-F17 — User-list refresh call has no failure callback

**Severity:** Low–Medium — stale administrative UI / unclear refresh outcome.

refreshUsersList() is called after handleToggleUserActive() reports that the user status was updated. Its apiGetBootstrapData() call has a success handler only. If the bootstrap read fails, the user table is not refreshed and no error state is displayed; the status message may continue to imply that the refreshed user list is current. The initial application bootstrap path has a failure handler, but this secondary user-list refresh path does not.

**Recommended disposition:** Add a failure handler that distinguishes the already-confirmed status mutation from the failed list refresh (for example, state that the status update was confirmed but the list could not be refreshed, and instruct reload/verification). Do not report the mutation itself as failed and do not silently leave the old list appearing current. Add a focused regression for the refresh failure state and retain the existing server-side identity check on status mutation.

### B13 disposition and remaining response work

No API definition/allowlist mismatch was found in the 71-method dashboard inventory. F17 is a new source-level UI failure-path finding and awaits owner disposition. The complete top-level/nested response contract for all 71 methods is still not closed; B13 is an inventory and failure-callback sweep, not a claim that every nested response property has been transcribed. No source, test, schema, permission, live data, deployment or operational action changed.
## WP-SI07 B14 — Remaining mutation-response identity and destructive-operation confirmation sweep (2026-12-20)

Current index.html mutation callbacks were compared with their exact server return contracts. Four additional response-contract gaps were confirmed:

### SI07-F18 — Gantt quick-update accepts missing or malformed success responses

**Severity:** Medium — false-positive confirmation of schedule/progress mutations.

The shared callback for apiUpdateLeafActivityProgress and apiQuickUpdateGanttActivity rejects only the explicit case res.success === false. A null response or object without success:true passes through, closes the edit modal and refreshes the Gantt as if the mutation succeeded. Both server methods return a typed success object containing the updated Activity/Task record and roll-up summary, so the UI can require success === true and the exact returned record ID/Project scope.

**Recommended disposition:** Require success === true, the expected Activity_ID or Sub_WBS_ID, matching Project_ID, and the expected roll-up response before treating the edit as confirmed. Preserve uncertain-outcome messaging and refresh/inspect behavior. Add malformed/null/wrong-identity response tests for both API branches.

### SI07-F19 — Several Project-scoped mutation confirmations do not verify Project scope

**Severity:** Low–Medium — cross-Project response confirmation consistency.

- WBS archive and delete APIs return recordType and recordId but omit Project_ID; their UI callbacks verify success, record ID/type and archive state, but cannot verify the returned Project scope.
- Progress Log review returns the updated log record including Project_ID, but the UI verifies Log_ID only.
- Baseline capture returns the baseline record including Project_ID, but the UI verifies Baseline_ID only.

The server methods enforce Project ownership before mutation; this finding concerns the frontend's ability to confirm that the returned mutation belongs to the currently selected Project, consistent with the other hardened forms.

**Recommended disposition:** Add Project_ID to the WBS archive/delete typed results and verify it in the UI. For Progress Log review and baseline capture, compare the returned record's Project_ID to the active Project as well as the record ID. Add wrong-Project response regressions.

### SI07-F20 — Digest dispatch reconciliation accepts success without matching the requested resolution

**Severity:** Low–Medium — governance confirmation integrity.

apiReconcilePmoDigestDispatch returns success, status and dispatchId. The UI callback checks only success === true, then displays result.status. It does not verify that the returned status equals the requested resolution, that dispatchId is nonblank, or that the result corresponds to the pending Request_Key.

**Recommended disposition:** Return the exact Request_Key in the response and require it to match the request; require status to equal the selected resolution and dispatchId to be nonblank before confirming reconciliation. Add mismatch/null response tests.

### SI07-F21 — Schema migration and Start Fresh UI callbacks accept untyped success payloads

**Severity:** Medium — high-impact database operation confirmation.

- The schema-v7 migration UI treats every response other than status ALREADY_CURRENT as a completed migration; it does not require success === true or status === MIGRATED before displaying completion.
- The Start Fresh UI displays “Reset complete” from any resolved response without requiring success === true, a nonblank operationId, a verified backup reference or a clearedTabs array.

The backend returns typed success objects and throws on NOT_APPLIED/PARTIAL_UNKNOWN or Start Fresh uncertain outcomes. The UI should still fail closed on a malformed or unexpected success payload rather than present completion.

**Recommended disposition:** Require success === true and the exact allowed status/required operation, backup and tab fields before presenting completion. Any malformed/unknown response must instruct inspection of the operation journal and backup and must not offer blind retry. Add null, empty, wrong-status and valid-response regressions for both workflows.

### B14 disposition and boundaries

F18–F21 are source-level findings awaiting owner disposition. No source, test, schema, permission, live database, trigger, email, deployment or merge changed in this review. WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.
## WP-SI07 B15 — Frontend-to-server API argument parity recheck (2026-12-20)

A fresh balanced-argument scan of the current index.html and API signatures across Code.gs, DigestDispatchLedger.gs and Security.gs confirms 75 direct private API call expressions across 71 distinct methods. No callsite supplies excess arguments and no required argument is missing. Two callsites omit only trailing optional/legacy parameters:

- apiSaveProgressLog omits applyToSchedule. The current locked server helper accepts the legacy parameter but does not read it; omission does not change the active save contract.
- apiToggleUserStatus omits reason. The server uses a deterministic default audit description when reason is absent.

All 71 methods remain defined and allowlisted. This confirms method/signature arity parity only; it does not close field-level payload validation, nested response properties, schema mapping, permission semantics or runtime/browser acceptance. No code or test change was made.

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


## WP-SI07 B16 — Nested API response consumer audit tranche (2026-12-20)

### Inventory and scope

- Rebuilt the frontend call inventory from current `index.html`: **75 direct API invocation expressions / 71 distinct private API methods**.
- The 71 distinct methods split into 26 `apiGet*` read-model endpoints and 45 other endpoints covering mutations, exports, database operations, administration, digest dispatch and presentation generation.
- Reconfirmed the prior dispatcher parity checkpoint: all 71 methods have server definitions and are present in `PMS_API_ALLOWLIST_`; the three additional allowlist routes remain the two dormant compatibility endpoints plus the separate Google credential login route.
- For the read-model tranche, compared callback fields, delegated renderer/helper consumption and server response envelopes. The crosswalk has started to trace nested row collections rather than treating only top-level property names as sufficient. Existing B4–B11 form and domain contracts remain supporting evidence, not a substitute for every nested response shape.

### Confirmed nested consumer paths traced in this tranche

- `apiGetExecutiveDashboardData`: `summary.*`, `projectRows[]`, `auditLogs[]`, `overallocatedPeople[]`, `moduleVisibility.*`; project row fields include project identity/status, budget/actual/variance, progress quality and resource-overallocation indicators.
- `apiGetProjectOverviewData`: `project.*`, `mainWbs[]`, `subWbs[]`, `activities[]`, `deliverables.*`, `milestoneSummary.*`, `risks.*`, `issues.*`, `orphanTasks[]`, and `weeklyNarratives[]`; row objects are explicitly projected by the server and not arbitrary full-sheet rows.
- `apiGetProjectEmployeeDirectory`: `employees[]` with `name`, `employeeId`, `position`; `apiGetProjectReferenceNames` returns the direct lookup maps `project`, `mainWbs`, `subWbs`, `activities`, `employees` (not a success-envelope object).
- `apiGetDigestTriggerStatus`: `config.*`, `activeTriggerCount`, `staleTriggerCount`, `cleanupWarning`, `history[]`; UI renderer reads the same fields.
- `apiGetSystemReadinessStatus`: `tabChecks[]` row fields `key`, `tabName`, `label`, `critical`, `present`, plus readiness totals and identity metadata.
- `apiGetPresentationScopeOptions`: `mainWbs[]` and `subWbs[]` projected option fields (`id`, `parentId`, `name`, `status`, progress and assigned weight values), `progressSummary.*`, `counts.*`, and `decks[]`.
- `apiGetProgressAndWeeklyReports`, `apiGetGanttAndBaselines`, `apiGetProjectWbsAndSchedule`, `apiGetTeamWorkloadData`, `apiGetProcurementFinancialData`, and `apiGetProjectControlRegistry` were cross-checked at their response-envelope and collection boundaries against the previously documented B4–B11 field/form tranches. Their complete nested row-property and conditional-variant matrices remain open.

### F18 exact endpoint-to-roll-up mapping correction

The endpoint implementations were re-read directly while tracing the shared Gantt callback:
- `apiUpdateLeafActivityProgress` returns `activity` plus `rollupSummary`.
- `apiQuickUpdateGanttActivity` returns `activity` plus `rollSummary`.
- The shared UI now maps the leaf-Activity branch to `rollupSummary` and the Task quick-update branch to `rollSummary`, while still requiring explicit success, exact returned record identity, matching Project_ID and a roll-up object.
- The F18 regression now asserts both frontend branch selection and each backend endpoint's actual return field. This supersedes any earlier F18 note that reversed these two names.

### New findings F22–F26 — pending owner disposition

#### SI07-F22 — Manual backup/template creation UI does not verify the returned file contract
**Severity:** Medium. `createDatabaseBackupCopy_()` and `createDatabaseTemplateCopy_()` display success using only `r.name` and `r.url`; they do not require `success === true`, a nonblank file ID or a valid URL. The backup endpoint creates the Drive copy before writing its audit event, so an audit failure can return through the failure callback after the copy already exists. The UI can therefore report failure without exposing a created backup reference, inviting duplicate retries. Recommendation: return/retain an explicit typed partial/uncertain outcome when copy creation precedes audit failure; require `success === true`, ID, name and URL (plus schema version/tab/header counts for a template); show inspect/no-blind-retry guidance when the file exists but audit confirmation is uncertain.

#### SI07-F23 — Restore progress message hardcodes 29 tabs while schema-v7 preflight plans 30
**Severity:** Low. `DatabaseSchema.gs` defines 30 tabs; `buildDatabaseImportPreflight_()` reports `importedTabCount = plan.length` across the schema-v7 plan, while the post-confirmation UI status says “journaled 29-tab replacement”. The confirmation itself is dynamic and states 30. Recommendation: use the returned preflight count / actual planned tab count in status text and remove the stale hardcoded number.

#### SI07-F24 — Progress Log review UI ignores the schedule-application outcome
**Severity:** Medium. `apiReviewProgressLogLocked_()` returns `application` in addition to the reviewed `log` and `rollupSummary`. The application helper can return `applied: false` with explicit reasons (for example inactive/mismatched target, historical Task-bearing Activity log, already-applied log or stale log date) while the review itself remains successfully Approved. The UI validates only the returned Log_ID and Project_ID, then refreshes without telling the reviewer that schedule application was skipped. Recommendation: distinguish “review approved and applied” from “review approved but not applied”; surface the application reason/target and audit-inspection guidance without treating the approval itself as failed.

#### SI07-F25 — Database restore UI accepts incomplete typed success
**Severity:** Medium. The restore success callback checks only `result.success === true` before announcing completion. The server's success contract also includes `operationId`, `restoredTabCount`, `schemaTabCount`, `headerCount`, `updated[]`, `backupId`, `backupUrl` and `preservedWorkbookOnlyTabs[]`. A malformed/incomplete resolved payload could therefore be presented as a completed restore without verified operation or backup references. Recommendation: fail closed unless the required identifiers, backup references, arrays and consistent tab counts are present; show inspect/no-blind-retry guidance for any incomplete response.

#### SI07-F26 — Legacy user-status handler confirms any resolved response
**Severity:** Medium. The active `renderAdminUsersSection() → renderUsersTable() → handleToggleUserActive()` path calls `apiToggleUserStatus` with a success handler that ignores the returned object and immediately displays “User status updated.” A separate newer user-status path already checks `success === true`, exact `User_ID` and the requested `Is_Active` value. Recommendation: apply the same typed identity/state confirmation to the legacy handler and refresh/inspect on malformed or mismatched responses.

No F22–F26 implementation has been made; these five findings await owner disposition. No schema change, live spreadsheet read/write, Drive action, trigger execution, email dispatch, deployment or merge was performed during this audit.

### B16 disposition

The response-consumer audit is progressing but is not complete. Nested row-property and conditional response matrices for all 71 APIs remain open, including the remaining 26 read models and mutation response branches. The exact schema-v7 form/header crosswalk also remains open. WP-SI07 stays ACTIVE / IN PROGRESS; WP-SI08 stays DEFERRED / NOT STARTED.

## WP-SI07 B17 — Schema-v7 UI/API/header crosswalk (2026-12-20)

### Source set and manifest totals

Read the full current application source set on the active branch: Code.gs, Database.gs, DatabaseSchema.gs, DigestDispatchLedger.gs, ProgressMeasurement.gs, Security.gs, index.html and Presentation.html. The schema manifest defines **30 tabs / 462 ordered headers**. The 25 primary tabs match DB_CONFIG.TABS; the logical names Module, Activity, and Task are the actual configured sheet names for the user's Project → Module → Activity → Task hierarchy. Five optional ancillary tabs are Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations, and PMO_Digest_Dispatches.

### 30-tab ownership and UI/API crosswalk

| Schema tab | UI/API ownership | Crosswalk disposition |
|---|---|---|
| Users | User administration form; create/update/status APIs | Canonical profile fields map to User_ID, Email, Full_Name, Position, Department, Role_Name and Is_Active; project scope is normalized in Project_Assignments. |
| Escalations | Escalation editor and scoped escalation APIs | Scope_Type is persisted; portfolio links are normalized separately. |
| Escalation_Project_Links | Escalation backend | System-generated normalized project-link records; no separate user form. |
| Auth_Credentials | User administration / authentication | Password-login credentials are generated and managed server-side; raw password is not a Users field. |
| Auth_Sessions | Authentication/session lifecycle | System-generated and revoked by auth/security workflows. |
| Client_Presentations | Client Presentation configuration form and generation API; rendered by Presentation.html | UI configuration is serialized to Selected_WBS_JSON / Custom_Prompt / Deck_JSON and published through a separate public presentation route; not a second dashboard app. |
| Role_Permissions | Read-only role matrix in governance admin; seeded by source | No active dashboard mutation API/form for direct role-matrix editing. |
| Project_Assignments | User administration project-scope selector and assignment synchronizer | Normalized assignment rows are authoritative for runtime scope; both Project_Role/Assigned_Role and legacy assignment timestamps are retained for compatibility. |
| Audit_Logs | Security and mutation audit helpers | Server-generated; no user form. |
| System_Settings | Controlled application settings and digest schedule configuration | Server-controlled key/value settings; only approved non-sensitive preferences are exposed to the browser. |
| Projects | Project Register form and project APIs | Editable Project fields map to canonical headers; WBS hierarchy/progress policy fields are server-managed where applicable. |
| Module | Module editor / Main WBS APIs | User-facing Module fields map to schema; system/legacy WBS metadata is preserved. |
| Activity | Activity editor / Sub WBS APIs | User-facing Activity fields map to schema; no third WBS tier is used in the active hierarchy. |
| Task | Task editor / Schedule APIs | Task form uses Activity_ID and parent Module/Activity IDs; dependency relation is normalized to Schedule_Dependencies. |
| Schedule_Dependencies | Task dependency save/update APIs | System-normalized dependency records; no separate dependency form. |
| Project_Baselines | Baseline capture/revision APIs | Server-generated snapshots; no direct edit form. |
| Progress_Updates | Daily Progress Log form and review workflow | Form fields map to canonical log headers; Correction_Of_Log_ID is validated then embedded in Notes as a textual prefix, not stored in a dedicated column. |
| Milestones | Project Controls registry form | B4 crosswalk confirms UI fields and requiredness map to schema. |
| Deliverables | Project Controls registry form | B4 crosswalk confirms UI fields and requiredness map to schema. |
| Permits | Project Controls registry form | B4 crosswalk confirms UI fields and requiredness map to schema. |
| Risks | Project Controls registry form | B4 crosswalk confirms fields; Risk_Rating is server-derived, not an editable input. |
| Issues | Project Controls registry form | B4 crosswalk confirms UI fields and requiredness map to schema. |
| Repository_Links | Project Controls registry form | B4 crosswalk confirms UI-to-schema mapping. |
| Weekly_Reports | Weekly Report form, correction/void lifecycle | B7 crosswalk confirms request fields and server snapshot/lifecycle mapping. |
| Team_Workload | Team Workload assignment form and workload APIs | B5/B8 crosswalk maps assignment and resource roll-up fields. |
| Approvals | Project Controls registry form | B4 crosswalk confirms UI fields and requiredness map to schema. |
| Procurement_Logistics | Procurement form and Phase 10 storage adapter | B5 documents canonical/legacy aliases; unsupported nonblank fields fail closed and untouched legacy columns are preserved. |
| Financial_Monitoring | Financial form and Phase 10 storage adapter | B5 documents canonical/legacy aliases and schema diagnostics. |
| PMO_Snapshots | Snapshot capture form and idempotent snapshot API | UI Idempotency_Key maps to persisted Request_Key; server generates snapshot identity and metrics. |
| PMO_Digest_Dispatches | Manual/scheduled digest dispatch and reconciliation | Durable server ledger; request/dispatch identity, delivery state and reconciliation are not user-editable rows. |

### Confirmed compatibility and residual design notes

- Users.Assigned_Project_IDs remains a legacy migration/backfill source in Database.gs; the migration imports it only when a user has no active normalized Project_Assignments. Runtime scope is derived from Project_Assignments, so this header must not be misclassified as an unused field.
- Department_Or_Team and Role_ID are legacy aliases present in some user record objects, while the canonical Users headers are Department and Role_Name. The generic row writer persists the canonical header fields; the aliases are not additional Users schema columns.
- The Progress Log form sends Correction_Of_Log_ID; the backend validates the referenced log and prefixes the identifier into Notes as [Correction of <id>]. This preserves a human-readable reference but is not a normalized foreign-key column.
- A literal source scan across all eight application files found Task.Sub_Sub_WBS_ID only in the schema manifest and nowhere in server/UI source. The active hierarchy has no third WBS level. This is recorded as F27, a candidate excess header; no physical sheet values were inspected and no schema change is authorized by this finding.

### New schema findings (pending owner disposition)

#### SI07-F27 — Task schema contains an unconsumed third-level WBS header
**Severity:** Low. Sub_Sub_WBS_ID appears in the schema-v7 Task header list but has no reader, writer, form field or renderer reference in any of the eight application source files. It conflicts with the active Project → Module → Activity → Task hierarchy as an apparent unused third-level legacy column. Recommendation: retain current header until the final live-sheet/data check confirms it is empty and no historical consumer exists; then propose removal in a separately approved schema version. Do not delete or reorder a live column as part of WP-SI07 source-only work.

#### SI07-F28 — Progress Log correction reference is not a normalized schema field
**Severity:** Low–Medium. The UI submits Correction_Of_Log_ID; the backend validates the referenced log but stores it only as a [Correction of <id>] prefix in Notes. Schema-v7 Progress_Updates has no Correction_Of_Log_ID header. Recommendation: owner to decide whether this intentional Notes-based provenance is sufficient or a normalized correction-reference column should be proposed for a later schema version. No header change is made in this audit.

### B17 disposition

The 30-tab ownership crosswalk is source-reconciled against current form/API ownership and existing B4–B11 evidence. This does not verify the live spreadsheet's actual header rows or data values. F27–F28 await owner disposition; F22–F26 also remain pending. No schema migration, live sheet inspection/write, deployment or operational acceptance occurred.

## B18 — Owner-approved F22–F26 implementation and exact-head verification (2026-12-20)

Owner approved all five findings. The following bounded corrections were implemented:

| Finding | Implemented correction | Regression evidence |
|---|---|---|
| F22 — backup/template typed result and post-copy audit uncertainty | Backup endpoint catches only the post-copy audit failure and returns the confirmed Drive file ID/name/URL with an explicit auditWarning. Both creation UIs fail closed on missing success/file identity/name/URL; template additionally validates schema version and positive tab/header counts. Failed or incomplete requests warn operators to inspect Drive before retrying. | F22 test asserts server audit-warning contract and both UI response validations. |
| F23 — stale 29-tab restore progress text | Status now uses preflight.importedTabCount; no hardcoded 29-tab count remains in the restore progress path. | F23 test checks dynamic count and rejects the old phrase. |
| F24 — Progress Log review hides skipped schedule application | On Approved, UI requires an application object; applied:false shows the reason and target and explicitly says approval remains evidence but schedule progress was not applied. Missing application outcome is treated as uncertain. | F24 test checks the application result branch and user-visible warning. |
| F25 — incomplete restore success accepted | UI verifies operation ID, backup ID/URL, updated/preserved arrays, non-empty updated tab names, restored/imported/schema counts and header count against the read-only preflight before reporting completion. Malformed resolved success is labeled unverified/do-not-retry. | F25 test checks all required response fields and count reconciliation. |
| F26 — legacy user-status callback accepts any resolved response | UI requires success === true, matching User_ID and exact requested Is_Active value before confirming; otherwise refreshes and directs the operator to inspect. | F26 test checks identity/state confirmation and refresh path. |

### Verification

- Focused Node regression suite: **21 passed / 0 failed** (16 existing F14–F21 checks plus five F22–F26 checks).
- Added the WP-SI07 regression file to .github/workflows/progress-log-lifecycle.yml so these checks execute in CI.
- Exact tested source/test head: 62aa74b6cd35c4e7e033d6b490f475251f596fa7.
- Exact-head GitHub Actions checks: **14/14 successful**.
- Application source changes: Code.gs, index.html; test and workflow changes: tests/wp_si07_f14_f21_regression.test.js, .github/workflows/progress-log-lifecycle.yml.

No live backup, template, restore, user mutation, progress review, spreadsheet or Drive operation was performed. These are source/mock regression checks only. F27/F28 remain deferred pending the final live-sheet/data and historical-consumer audit. Remaining nested response-field/conditional variants across the 71 APIs and final source-level exit review remain open. WP-SI07 remains ACTIVE / IN PROGRESS.

## B19 — Additional read-model API and renderer contract tranche (2026-12-20)

### Read models traced

| API | Server response contract | Frontend consumer |
|---|---|---|
| apiGetAlertThresholdsData | activeProjectId, thresholds{maxAllocPct,budgetWarnPct}, alerts[{severity,category,projectId,isFocus,title,detail}], counts{total,high,medium,openProcurement,deliveryStatusAvailable,manufacturingDelay,logisticsDelay}, digestText | Alert modal consumes threshold values, alert row fields, severity/counts and the explicit unavailable state for canonical procurement delivery status; digest copy uses digestText. |
| apiGetBootstrapData | success, context, scope{isGlobalViewer,assignedProjectIds}, settings, users[] (redacted user profile and assignment fields when permission allows) | Bootstrap builds session context, project scope, approved settings and user-admin data. Unauthenticated response is explicit success:false/error/email. |
| apiGetCrossModuleWorkData | items[{module,label,projectId,projectName,recordId,title,startDate,endDate,daysDelta,owner,progressPct,status,riskState}], counts{total,overdue,dueSoon,done}, activeProjectId, lookaheadDays | Cross-work renderer filters exact module/riskState and reads title/project/owner/status; summary cards consume counts. |
| apiGetEscalationsData | escalations[] with canonical escalation fields plus Scope_Type, Linked_Project_IDs, Linked_Project_Count and Can_Manage for portfolio scope; candidates[]; counts{total,open,criticalOrHigh,suggested} | Escalation renderer consumes counts, escalation list and live-exception candidates; linked project metadata controls portfolio display/management. |
| apiGetPortfolioData | context, projects[], assignments[], filterOptions{managers,clients}, kpis{}, moduleVisibility{procurement,financials} | Portfolio renderer consumes project rows, filters, scoped assignment information, KPI values and module visibility. Project rows include effective progress, weight basis, data-quality state and unavailable reason. |
| apiGetPmoDigestDispatchLedger | success, ledgerInitialized, records[]; each row is mapped from ledger headers with Recipients_Fingerprint removed | Ledger renderer reads Dispatch_ID, Status, Request_Key, Project_ID, Dispatch_Type, Recipients_Count, Subject, timestamps, Error_Code and Reconciliation_Notes. |
| apiGetProjectModuleReportData | project{id,name}, module, generatedAt, currentProgress{planned,actual,method,rollupWeightBasis,dataQuality,unavailableReason,source} for Project Progress, records[] | Report builder consumes project identity, module, timestamp, optional progress summary and row records. |
| apiGetProjectRegisterData | success, projects[], includeArchived; project rows include effective planned/actual progress, roll-up basis and data-quality diagnostics | Project Register table consumes project identity/name/client/location/status/health and effective progress fields. |
| apiGetRoleAccessAdminData | success, isAdmin, currentUser, currentRole, rolePermissions[], userAssignments[]; sensitive password/secret/token/hash fields removed | Governance renderer dynamically derives visible table columns from returned row keys and shows admin-only datasets only when isAdmin. |
| apiGetScheduleRiskData | activeProjectId, lookaheadDays, items[{riskLevel,source,label,deadlineType,dateField,projectId,projectName,isFocus,recordId,title,dueDate,daysDelta,status,approvalStatus}], counts{total,overdue,dueSoon}, digestText | Schedule risk renderer filters by project and consumes riskLevel/source/title/dueDate/daysDelta/status; digest action consumes digestText. |
| apiGetSessionContext | success, context | Session refresh consumes context.user.fullName, context.role and context.assignedProjectIds; failure is success:false/error. |
| apiGetSnapshotsAndTemplatesData | activeProjectId, current metrics object, snapshots[] | Snapshot/template renderer consumes current budgetVariance, totalCommitted, openEscalations, overdueItems and snapshot collection. |
| apiGetUsersList | success, users[] (User_ID, Email, Full_Name, Role_Name, Position, Department, Department_Or_Team, Assigned_Project_IDs, Has_Password_Login, Is_Active, timestamps), actor | User table/editor consumes the listed profile and normalized project-assignment fields. |

### F29 — Cross-module Activity filter uses a legacy value that cannot match API rows

**Severity:** Medium. The cross-module API builds its WBS execution category with module='Activity'. The UI select option in renderCrossWorkContent_ currently uses value='Sub_WBS' and the filter applies strict equality (it.module !== st.moduleFilter). The option's selected-state expression compares against Activity, but the actual submitted value remains Sub_WBS. Therefore selecting the Activity/Sub_WBS option filters out every API Activity row. The option label also exposes the legacy Sub_WBS (Tasks) name despite the current Project → Module → Activity → Task hierarchy.

**Recommended bounded correction:** change the option value to Activity, use the current Activity label, and add a regression that feeds an Activity item through the same exact-equality filter path and proves it remains visible. Do not change server module keys or database tab names as part of this UI fix.

No F29 implementation has been made; it awaits owner disposition. B19 is a source-level consumer audit only. No runtime/browser/live database test was performed.

## B20 — Owner-approved F29 correction and verification (2026-12-20)

Owner approved the bounded F29 correction. In `renderCrossWorkContent_`, the Activity option now has `value="Activity"` and visible text `Activity`. This aligns the submitted filter value with the server's `module: 'Activity'` record value and the existing strict-equality predicate. No API or schema behavior was changed.

A focused regression executes the actual renderer with a representative Activity row while `moduleFilter='Activity'`, then asserts the row title is rendered, the Activity option is selected, and the no-match state is absent.

**Verification:** exact tested source/test commit `671cd41e888f87893fe77ac1d0370bebb77ea627`; GitHub Actions **14/14 checks successful**, including Progress Log Lifecycle. F29 is implemented and verified at source/CI level. Browser acceptance remains deferred to the user's final operational validation stage.

No live Google Sheets or Drive operation was performed. F27–F28 remain deferred schema decisions. Remaining API nested response crosswalk and WP-SI07 source-level exit review remain open. WP-SI07 ACTIVE / IN PROGRESS; WP-SI08 DEFERRED / NOT STARTED.


## WP-SI07 continuation — B21 read-response contract tranche and new findings (2026-12-20)

- Re-read all eight current application source files and traced seven remaining dashboard read APIs plus the separate public Client Presentation retrieval endpoint.
- Confirmed the response/consumer contracts for WBS and schedule, Gantt/baselines, Project Controls registry, Progress/Weekly Reports, project reference-name directory, digest trigger status/history, system readiness, and published Client Presentation retrieval.
- Identified **SI07-F30**: the WBS API returns `canEditActivities`, and the WBS list displays Task Edit actions using that capability, but `editActivity()` checks the nonexistent `APP_STATE.wbsData.canEditTasks`. The Task edit action therefore exits before opening the form. Existing regression coverage missed this because its negative assertion checks `data.canEditTasks`, not the actual `APP_STATE.wbsData.canEditTasks` access.
- Identified **SI07-F31**: the System Readiness API labels the canonical `Activity` sheet as `Sub-WBS / Tasks`; the UI renders that stale label directly, contrary to the approved Project → Module → Activity → Task terminology.
- F30/F31 are documented source findings awaiting owner disposition. Recommended fixes are limited to aligning the Task editor guard with the existing `canEditActivities` capability and correcting the readiness label to `Activity`, with focused regressions. No code, schema, live data, permission, deployment or operational behavior was changed in this audit checkpoint.
- The API inventory remains 75 direct frontend invocation expressions / 71 distinct private dashboard API methods, all previously reconciled to server definitions and the dispatcher allowlist. B21 advances the read-response tranche but does not complete nested response/field coverage for all 71 APIs.
- F14–F26 and F29 remain owner-approved and source-implemented with their recorded regression evidence. F27/F28 remain deferred schema decisions pending final live-sheet and historical-consumer verification. F30/F31 await owner disposition.
- WP-SI07 remains ACTIVE / IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED. PR #109 remains Draft/open/unmerged; main untouched. Zero-cost only; no deployment, live Sheets/Drive mutation, trigger execution, email dispatch, destructive tests or operational acceptance.
- Next: obtain owner disposition for F30/F31; after approval, implement only the two bounded corrections with focused tests, rerun affected exact-head regressions, then continue the remaining all-API response/schema crosswalk and WP-SI07 exit review.


## Owner disposition and programme transition — 2026-12-20

- **SI07-F30: APPROVED and IMPLEMENTED.** WBS Task editor authorization guard now checks the API-provided `APP_STATE.wbsData.canEditActivities` capability. Regression coverage inspects the extracted `editActivity` function and rejects the nonexistent `canEditTasks` state property.
- **SI07-F31: APPROVED and IMPLEMENTED.** System Readiness now labels the canonical `Activity` tab as `Activity`. Regression coverage asserts the readiness API's canonical label and rejects the legacy `Sub-WBS / Tasks` label.
- **Owner programme direction:** WP-SI08 and WP-FIN01 are removed from the active programme and future roadmap. Their historical records remain audit-only and do not authorize future execution.
- The financial/currency/EVM questions and F27/F28 remain unresolved limitations; they are not treated as resolved by removing WP-FIN01. Include them explicitly in WP-SI07 exit reporting and the owner-led live testing/validation checklist.
- WP-SI07 is the final active source-development package. After its source-level exit review, the next stage is owner-led live testing and validation. No live Sheets/Drive or production acceptance is claimed here.


### SI07-F32 — User-administration multi-table mutations lack a consistent partial-failure recovery contract

**Severity:** Medium (data-integrity and access-control recovery risk). **Status:** NEW SOURCE FINDING — pending owner disposition; no implementation authorized by this audit entry.

**Evidence from current source:** all five user-administration mutation families use `withUserAdminMutationLock_`, but that helper only obtains/releases the Apps Script script lock. It serializes cooperating calls; it does not make multiple Google Sheets writes atomic and does not compensate prior writes after a later failure.

| Operation | Confirmed ordered write stages | Failure exposure |
|---|---|---|
| `apiCreateUserLocked_` | Insert Users row; optionally create Auth_Credentials; synchronize Project_Assignments; write CREATE_USER audit. | Credential, assignment, or audit failure can occur after the Users row (and possibly credential row) has persisted. No catch/rollback or durable partial-stage journal is present in the method. |
| `apiUpdateUserLocked_` | Update Users profile; optionally deactivate credential; revoke sessions on identity/role change; update trusted-admin email state; update legacy assignment rows; synchronize Project_Assignments; write UPDATE_USER audit. | A later failure can leave profile, credential, session, trusted-admin, assignment and audit state at different stages; no compensating transaction is present. |
| `apiToggleUserStatusLocked_` | Update Users.Is_Active; revoke sessions on deactivation; update trusted-admin email state; write status audit. | A later session/trusted-admin/audit failure can follow a persisted status change; the method has no partial-outcome response or rollback. |
| `apiAdminDeleteUserLocked_` | Write DELETE_USER audit; delete sessions; delete credentials; delete project assignments; delete Users row; remove trusted-admin email. | The audit is written before destructive steps. A later deletion failure can leave a partial deletion while the audit narrative already says the account was permanently deleted. No rollback/reconciliation stage is recorded. |
| `apiAdminResetPasswordLocked_` | Update credential salt/hash and counters; revoke sessions; write RESET_PASSWORD audit. | Credential reset can persist before a later session-revocation or audit failure; caller may receive an exception despite the password change having occurred. |

**Frontend evidence:** the success callbacks validate method-specific identity/state (Create checks `user.User_ID`; Update checks `user.User_ID`; Toggle checks `user.User_ID` and `Is_Active`; Delete checks `deletedUserId`; Reset checks `userId`). However, failure callbacks for Add/Delete/Toggle/Reset mainly display generic errors; they do not consistently state that a prior stage may have persisted or require reconciliation before retry. Update advises keeping the dialog open and refreshing before retry, but does not obtain a server-side operation-stage outcome. The Add User failure path does not automatically refresh the list.

**Regression gap:** `tests/user_admin_mutation_integrity.test.js` verifies shared-lock release, locked entry-point routing and last-active-Administrator safeguards, but does not inject failures after each write stage or verify rollback/partial-outcome reporting. This is source-test coverage, not proof of a live failure.

**Recommended bounded disposition:** define a per-operation partial-failure contract for the five user-admin mutation families. Before changing code, trace the exact write helpers and feasible compensating actions; add durable stage/audit evidence using existing schema where sufficient; return explicit confirmed/partial/uncertain outcomes with target User_ID and completed stages; make the UI refresh and instruct inspection/no-blind-retry when outcome is uncertain. Do not claim atomicity. Do not add schema headers or a new ledger unless a separate evidence-based schema proposal is approved.

**Owner decision required:** approve, reject, or narrow the proposed remediation before implementation. No source, schema, stored record, permission or live account was changed in this finding.


## SI07-F32 — User-administration partial-failure recovery contract (APPROVED / IMPLEMENTED — 2026-12-20)

Implemented for `apiCreateUser`, `apiUpdateUser`, `apiToggleUserStatus`, `apiAdminDeleteUser`, and `apiAdminResetPassword`. The shared Apps Script lock serializes operations but is not a multi-sheet transaction.

- `createUserAdminMutationContext_` holds the operation, target User_ID, completed stages, current/failed stage, write-attempt flag and actor context.
- `runUserAdminMutationStep_` marks the current stage before a write-capable step and records it as completed only after the helper returns.
- `userAdminMutationFailureResult_` returns `outcome:'rejected'` if no write was attempted. Once writes begin, it attempts an existing `Audit_Logs` record with action `USER_ADMIN_PARTIAL_FAILURE`, operation, User_ID, completed stages, failed stage and `UNCERTAIN` outcome.
- Partial responses contain `success:false`, `partialFailure:true`, `outcome:'uncertain'`, `operation`, `userId`, `completedStages`, `failedStage`, `journaled` and an error message. If the audit write itself fails, `journaled:false` is returned.
- Create tracks authentication-table preparation when password login is requested, profile insertion, trusted-admin registration, credential creation, project-assignment synchronization and audit. Update tracks profile, credential, session, trusted-admin, legacy/canonical assignments and audit. Activate/deactivate tracks status, session revocation where applicable, trusted-admin changes and audit. Delete records intent, tracks session/credential/assignment/profile/trusted-admin removal, then records completion separately. Password reset tracks credential update, session revocation and audit.
- All five frontend flows refresh the user list and instruct the operator to inspect Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs before retrying an uncertain operation. Password reset also warns not to share the temporary password until a later verified reset.

**Compensation / rollback:** no automatic compensation is performed. The multi-write helpers, credential hashes, session revocation, assignment synchronization and destructive deletion are not proven safely reversible; automatically restoring or recreating records could compound damage or restore access unexpectedly. The bounded control therefore preserves stage evidence and requires operator reconciliation. It does not claim atomicity, exactly-once execution or guaranteed journaling if Audit_Logs is unavailable. No new schema tab/header was added.

**Regression evidence:** 14 focused user-admin tests; WP-SI01 consolidated run `50644569690` passed **299/299**; latest test commit `4161dda9d27b42e9ce2de3859d4bb3c7f8392e80` completed **5/5 triggered workflows successfully**. Static parsing passed for all six `.gs` files and inline scripts in `index.html` / `Presentation.html`. These are source/mock checks only.

**Disposition:** SI07-F32 is IMPLEMENTED / SOURCE-REGRESSION VERIFIED. Live runtime, browser, identity, Google Sheets/Drive and operational acceptance remain deferred to the user after WP-SI07 source-level closure.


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


## SI07-F34 — Project Controls registry mutation recovery gap (PENDING OWNER DISPOSITION — 2026-12-20)

### Source evidence

- apiSaveProjectControlRecordLocked_ validates the configured registry payload and scope, then directly calls updateRecordById_ or insertRecord_ followed by writeAuditLog_. It has no mutation stage context or partial-failure response. If the primary record write completes but its audit write fails, the caller receives a failure even though the record may already have changed.
- apiDeleteProjectControlRecordLocked_ deletes the configured registry row and then writes its audit entry. If audit writing fails, no bounded partial-failure journal or explicit uncertain outcome is returned.
- submitControlsRegistryForm and deleteControlsRegistryRecord validate normal success envelopes, but their transport/server failure handlers only display an error. They do not refresh the registry or direct the operator to inspect the target record and Audit_Logs before retrying.
- Existing Project Controls tests cover required fields, enumerations, date/URL validation, WBS scope, allowlisted fields and typed deletion confirmation. They do not inject record-write/audit-write failures for registry create, update or delete.

### Recommended bounded correction

Reuse the SI07-F33 recovery pattern for the Project Controls registry's create/update/delete paths: stage tracking before each write attempt; preserve normal success envelopes; return an explicit rejected result before writes and an uncertain partial-failure result after a write attempt; attempt an existing Audit_Logs journal entry with registry key, Project_ID, record ID, completed stages and failed stage; set journaled:false if that journal also fails; and refresh the registry UI after uncertain results or transport failures with inspect-before-retry guidance. Do not add schema, do not claim atomicity, and do not attempt automatic rollback of registry rows.

**Owner decision required:** approve or narrow SI07-F34 before implementation. No code, schema, live data, permission or operational behavior has been changed for this finding.


## SI07-F34 — APPROVED / IMPLEMENTED / SOURCE-REGRESSION VERIFIED (2026-12-20)

The approved bounded correction is implemented in `Code.gs` and `index.html`, with failure-injection/UI regression coverage in `tests/project_controls_server_validation.test.js` and a dedicated workflow `.github/workflows/project-controls-registry-recovery.yml`.

- Create/update/delete are stage-tracked. Pre-write failures return a rejected envelope; failures after a write attempt return an uncertain partial-failure envelope with operation, Project_ID, registry key, record ID, completed stages, failed stage, journaled and error.
- Best-effort audit journal: `PROJECT_CONTROLS_REGISTRY_PARTIAL_FAILURE` in existing Audit_Logs. A secondary journal failure is explicit as `journaled:false`.
- Normal successful API response shapes remain unchanged. No schema/tab/header/permission change, automatic rollback, ACID or exactly-once claim.
- Frontend refreshes and warns operators to inspect the registry and Audit_Logs before retrying after uncertain/transport outcomes.
- Exact-head commit `5a78fddbed626f9369bcfb2580ae61708782028f`: focused Project Controls suite **9/9 passed**; 7/7 associated push/PR workflow runs succeeded (run IDs: 50647067602, 50647071807, 50647067635, 50647071776, 50647071777, 50647071795, 50647067727).

The earlier pending disposition is superseded. WP-SI07 remains open; source-level verification is not live Apps Script/browser/Sheets acceptance. Continue the remaining API nested response/schema crosswalk and conditional process-flow checks before source-level exit review.


## SI07-F35 — Dashboard API surface and PMO digest ledger response crosswalk (2026-12-21)

**Disposition: SOURCE AUDIT COMPLETE — NO APPLICATION DEFECT IDENTIFIED IN THIS SLICE.**

### Complete frontend invocation / backend registration reconciliation

A fresh static scan of the current branch's `index.html`, all six root-level Apps Script source files (`Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `DigestDispatchLedger.gs`, `ProgressMeasurement.gs`, `Security.gs`) and the private API dispatcher allowlist found:

- **80** frontend `.api*()` invocation expressions.
- **72** distinct invoked names, including the shared `apiDispatch` transport wrapper; therefore **71** distinct private dashboard API methods.
- All **71/71** private dashboard methods have a matching server function definition and are present in `PMS_API_ALLOWLIST_`.
- The allowlist contains 74 names. Three additional entries are not direct dashboard callsites in this scan: `apiImportDatabaseFromGoogleSheet`, `apiLoginWithGoogleCredential`, and `apiSaveProjectWbsDepth`. Their presence is not treated as a missing UI call or defect; they remain registered endpoints and require their own usage/authorization context.
- No invoked private method is missing from the server source or dispatcher allowlist.

This supersedes the earlier invocation-expression totals of 75/77 in historical audit notes. The private-method count remains 71; the current expression count is 80. Counts are static source inventory, not runtime reachability proof.

### Nested response contract — PMO digest dispatch ledger

| Endpoint | Server response contract | Frontend consumption | Result |
|---|---|---|---|
| `apiGetPmoDigestDispatchLedger(projectId, limit)` | `{success:true, records:[], ledgerInitialized:boolean}` for an absent/empty ledger; populated response includes `records[]` with the persisted ledger fields except the private `Recipients_Fingerprint`. | Renderer requires `success === true`, guards `records` with `Array.isArray`, and consumes `Dispatch_ID`, `Status`, `Request_Key`, `Project_ID`, `Dispatch_Type`, `Recipients_Count`, `Subject`, `Created_At`, `Updated_At`, `Error_Code`, and `Reconciliation_Notes`. | Aligned. No fingerprint is exposed to the UI. |
| `apiReconcilePmoDigestDispatch(requestKey, resolution, reason, evidence)` | `{success:true, requestKey, status, dispatchId}`; server validates allowed resolution, evidence/reason lengths, eligible current state and Administrator authorization. | UI requires `success === true` and exact request-key, resolution/status and nonblank dispatch identity matches before declaring reconciliation complete. | Aligned. |

The ledger's persisted record is built from the fixed 19-field ordered contract. The read endpoint removes `Recipients_Fingerprint` before returning records. The frontend does not expect `ledgerInitialized` to be present for populated records and safely treats an absent/empty `records` array as an empty ledger. Existing `pmo_digest_dispatch_ledger.test.js`, `pmo_digest_dispatch_integrity.test.js`, and `api_dispatch_contract.test.js` cover reservation/idempotency, state transitions, authorization, the API allowlist/definition contract, and UI response gates.

**No source correction is justified by this slice.** Continue the nested response/schema-field crosswalk for the remaining API families, with particular attention to multi-collection read payloads, nullable/unavailable values, mutation identity/scope confirmation, permission-filtered datasets and failure/transport branches. Do not infer live behavior from static contracts.

**Boundary:** static source review and existing Node test coverage only. No Apps Script runtime, browser, live Sheets/Drive or identity acceptance. WP-SI07 remains active.


## SI07-F36 — Cross-Module Work omits canonical Activity baseline dates (PENDING OWNER DISPOSITION — 2026-12-21)

**Severity:** Medium — schedule visibility / risk classification can be incomplete.

### Source evidence

- `apiGetCrossModuleWorkData` reads its Activity collection from `resolvePhase15TabName_('sub_wbs')`, which resolves to the canonical `Activity` sheet through `DB_CONFIG.TABS.SUB_WBS`.
- The schema-v7 `Activity` contract contains `Baseline_Start_Date`, `Baseline_Finish_Date`, `Actual_Start_Date`, and `Actual_Finish_Date`; it does not define the current primary candidates `Planned_Start_Date`, `Planned_Finish_Date`, `Target_End_Date`, `End_Date`, `Finish_Date`, or `Due_Date` as Activity fields.
- The cross-module Activity spec currently checks start fields `Planned_Start_Date`, `Start_Date`, `Actual_Start_Date` and end fields `Planned_Finish_Date`, `Target_End_Date`, `End_Date`, `Finish_Date`, `Due_Date`. It omits both canonical baseline fields and `Actual_Finish_Date`.
- Consequently, when an Activity has baseline dates but no actual dates, the API may return blank `startDate`/`endDate`; without an end date, its risk state remains `ON_TRACK` instead of being classified as overdue or due soon from the approved baseline target.
- The frontend renderer consumes the API's `startDate`, `endDate`, `riskState` and `daysDelta` directly. The existing `tests/wp_si07_frontend_api_alignment.test.js` contains no Cross-Module Work date-field regression assertion.

### Recommended bounded correction

Add `Baseline_Start_Date` and `Baseline_Finish_Date` to the Activity spec's existing fallback lists, preserving legacy aliases and using `Actual_Finish_Date` as the final actual-date fallback. Keep the scope limited to the Activity source mapping; do not add new work-item types, alter schema, change risk thresholds, or change the UI feature set. Add a deterministic source/helper regression proving baseline-only Activity rows produce the expected date window and overdue/due-soon classification, while actual dates remain fallback values.

**Owner decision required:** approve or narrow this source correction before implementation. No source, schema, live data, permission, or operational behavior has been changed for F36. Continue other API crosswalk work only after recording this disposition; WP-SI07 remains ACTIVE.


## SI07-F36 — IMPLEMENTED AND VERIFIED (2026-12-21)

**Disposition: CLOSED — bounded source correction and regression completed.** This supersedes the prior pending-owner-disposition note for F36.

### Source correction

In `Code.gs`, `apiGetCrossModuleWorkData` Activity mapping now uses:

- Start fallback order: `Baseline_Start_Date`, then `Planned_Start_Date`, `Start_Date`, and `Actual_Start_Date`.
- Finish fallback order: `Baseline_Finish_Date`, then the retained legacy aliases `Planned_Finish_Date`, `Target_End_Date`, `End_Date`, `Finish_Date`, `Due_Date`, and finally `Actual_Finish_Date`.

The canonical schema-v7 baseline fields are therefore honored while existing compatibility candidates remain available. Actual finish is a final fallback only when no planned/baseline finish candidate is populated. No schema, risk threshold, permissions, work-item types, UI feature or live data changed.

### Regression and CI evidence

Added two F36 tests to `tests/wp_si07_frontend_api_alignment.test.js`:

1. Deterministic end-to-end API-function fixture verifies baseline-only Activity dates produce the expected date window and overdue/due-soon classifications; also verifies Actual_Finish_Date fallback.
2. Source contract assertion verifies canonical field priority and preservation of legacy aliases.

The first CI attempt exposed a test-fixture-only over-escaped date regex; the test failed as expected and the fixture was corrected. The application source mapping was not implicated. Final exact-head API Dispatcher Contract Regression: **69/69 passed, 0 failed**, run **50648060991**.

Final source commit: `1bdd5adb608cfca15a6197b96fcf40089b3180cd`; final test commit: `f8dfacdd2c8a9f4633b27bd87f6591182b2f77da`; latest exact-head source/comment commit: `582b35710695dee46e73d3e8b5beea6ed3943605`.

All **15/15** push workflows on latest source head completed successfully (including API Dispatcher Contract, Database Schema, WP-SI01, WP-SI02, WP-SI03, WBS consumer/leaf, permission, mutation recovery, progress log lifecycle and weekly report regressions). All **4/4** associated PR workflows completed successfully. No failing or pending workflows remained in these exact-head sets.

**Boundary:** source-level regression only. No Apps Script deployment/runtime, browser acceptance, live Google Sheets/Drive, user identity or operational acceptance was performed. WP-SI07 remains ACTIVE; F36 is one closed finding, not package closure.


## SI07-F37 — IMPLEMENTED; CI VERIFICATION PENDING (2026-12-21)

### Finding

The backend correctly represented unavailable Project progress as null, but the weekly-narrative Module projection multiplied its assigned share by null, producing numeric zero. The frontend then used `Number(value || 0)` for Current WBS Actual and Earned Weight, displaying unavailable progress as 0.0% / 0.00%.

### Approved correction

- `Code.gs`: `Earned_Weight` remains null whenever `effectiveActual === null`; valid zero actual progress still calculates to zero earned weight.
- `index.html`: Current WBS Actual and Earned / Assigned Weight use `formatProjectProgress_`, which renders null/undefined as `N/A` and numeric zero as `0.0%`.
- No schema, calculation policy, permissions, feature, or live data changes.

### Regression coverage and verification

Two tests were added to `tests/wp_si07_frontend_api_alignment.test.js`: one asserts the backend null-preserving contract; the other exercises the shared formatter for null, undefined, zero and a positive value and checks the narrative renderer uses it.

Exact source/test head: `8ae38ea06a5f27d81825a51f2a26b3148650034c`. Push workflow runs 50648844360 and 50648844423 were created but remained queued at last inspection. CI results are **pending**, not passed. Keep F37 open until exact-head runs complete and test outcomes are reviewed.

**Boundary:** no merge/deploy, Apps Script runtime, browser acceptance, or live Sheets/Drive validation. WP-SI07 remains ACTIVE.


## SI07-F37 — CLOSED at source level (2026-12-21)

### Final implementation

- `Code.gs`: weekly-narrative `Earned_Weight` remains null when `effectiveActual === null`, preventing JavaScript null arithmetic from converting unavailable progress to zero.
- `index.html`: Current WBS Actual and Earned / Assigned Weight use `formatProjectProgress_`; null/undefined renders as N/A, while numeric zero remains 0.0%.
- Two regressions in `tests/wp_si07_frontend_api_alignment.test.js` cover the backend null-preserving contract and frontend null-versus-zero formatting/rendering contract.
- No schema, calculation method, permissions, or feature behavior changed.

### Final CI evidence

Exact tested source/test head: `3707e2951e15d2d8a3c0291f7329351e7c46df4b`.

- API Dispatcher Contract Regression run 50649207295: **71 tests, 71 passed, 0 failed**.
- Progress Log Lifecycle Governance Regression run 50649207296: **22 tests, 22 passed, 0 failed**.
- Associated PR workflows: **4/4 successful** — 50649211052, 50649211022, 50649210978, 50649210963.

An earlier test-only regex syntax issue caused an initial failed attempt; it was corrected. The final exact-head tests and workflows all passed. F37 is closed at source level; WP-SI07 remains ACTIVE and operational validation remains deferred.

**Boundary:** no merge/deploy, Apps Script runtime, browser acceptance, or live Google Sheets/Drive validation.


## SI07-F38 — Portfolio Progress Unavailable KPI field mismatch (2026-12-21)

### Evidence

- `apiGetPortfolioData` increments `progressUnavailableCount` for each project in the current visible/filter-selected set whose WBS progress projection is unavailable.
- The returned `kpis` object does not expose that counter.
- `index.html` includes a `Progress Unavailable` KPI reading `k.progressUnavailableProjects`; the portfolio load path calls `renderKPIs(pRes.kpis)` directly.
- `formatPortfolioKpiValue_` displays undefined as an em dash. No other code path supplies this property.

### Bounded recommendation — owner approval pending

Expose `progressUnavailableProjects: progressUnavailableCount` in the existing Portfolio `kpis` object and add focused regression coverage for the backend response and UI field consumption. The counter is already scoped to visible, filtered Projects. Do not change progress calculations, filters, permissions, schema, or UI features. No source change has been made pending owner disposition.

WP-SI07 remains ACTIVE; F38 is a source-contract finding, not package closure or operational acceptance.


## SI07-F38 — CLOSED at source level (2026-12-21)

### Final implementation

- `Code.gs`: `apiGetPortfolioData().kpis` now exposes `progressUnavailableProjects: progressUnavailableCount`.
- The counter is already calculated while mapping the existing access-filtered, user-filtered visible Project set. The response now exposes that count without changing its scope or adding another query/scan.
- `index.html` already rendered the KPI using `k.progressUnavailableProjects`; no frontend change was necessary.
- Two regressions added to `tests/wp_si07_frontend_api_alignment.test.js`: backend response/scope contract and frontend renderer consumption.
- No schema, progress calculation, permission, or feature change.

### Final CI evidence

Exact tested source/test head: `68747c3d480f8b2554f04a4b949334e2c9f2afb6`.

- API Dispatcher Contract Regression 50649509177: **73 tests, 73 passed, 0 failed**.
- Progress Log Lifecycle Governance Regression 50649509184: **22 tests, 22 passed, 0 failed**.
- Associated PR workflows: **4/4 successful** — 50649514619 Weekly Report Contract (21/21), 50649514624 Project Controls Registry Mutation Recovery (9/9), 50649514603 Weekly Report Mutation Recovery (11/11), 50649514615 Progress Log Lifecycle Governance (22/22).

F38 is closed at source level only. WP-SI07 remains ACTIVE; no merge/deploy, Apps Script runtime, browser acceptance, or live Sheets/Drive validation.


## SI07-F39 — Gantt versus WBS/Schedule archive-flag normalization mismatch (2026-12-21)

### Evidence

- `Security.gs:isTruthySheetFlag_` returns true for boolean true and normalized string values `TRUE`, `YES`, or `1`.
- `apiGetProjectWbsAndSchedule` filters Task/Activity rows with `!isTruthySheetFlag_(r.Is_Archived)`.
- `apiGetGanttAndBaselines` filters Task/Activity rows with `String(r.Is_Archived || '').toUpperCase() !== 'TRUE'`.
- Therefore `YES` and `1` are excluded by WBS/Schedule but included in Gantt. The two payloads can disagree on active Tasks when these accepted flag representations are present.

### Bounded recommendation — owner approval pending

Use `!isTruthySheetFlag_(r.Is_Archived)` in the Gantt Task/Activity filter, matching the existing WBS/Schedule behavior. Add focused regression coverage for true/TRUE/YES/1 and false/blank values. No schema, hierarchy, dependency, permission, or feature change. No source change has been made pending owner disposition.

WP-SI07 remains ACTIVE; F39 is a source-contract consistency finding, not operational acceptance.


## SI07-F39 — CLOSED at source level (2026-12-21)

### Final implementation

- `apiGetGanttAndBaselines`: Module, Activity, and Task archive filters now use `!isTruthySheetFlag_(r.Is_Archived)`.
- `apiGetProjectWbsAndSchedule`: Module filter expressions were aligned to the same helper; both endpoints now share the same archive interpretation across all three hierarchy levels.
- Shared helper semantics: boolean true and normalized `TRUE`, `YES`, or `1` mean archived; false/blank remain active.
- Two focused source-contract regressions added in `tests/wp_si07_frontend_api_alignment.test.js`.
- No schema, hierarchy, dependency, permission, or feature change.

### Final CI evidence

Exact tested source/test head: `2da562266fc5f3a3ce3ea13b445a958eac68b207`.

- API Dispatcher Contract Regression 50650853696: **75/75 passed**.
- Progress Log Lifecycle Governance 50650853705: **22/22 passed**.
- Associated PR workflows: **4/4 successful** — Registry Mutation Recovery 50650857442 (9/9), Weekly Report Mutation Recovery 50650857468 (11/11), Weekly Report Contract 50650857451 (21/21), Progress Log Lifecycle Governance 50650857462 (22/22).

F39 closed at source level only. WP-SI07 remains ACTIVE; no merge/deploy or operational runtime/browser/Sheets/Drive validation.


## SI07-F40 to F43 — broader archive-flag contract closure (2026-12-21)

### F40 — API read-model parity

Eight remaining Module/Activity/Task archive checks normalized across `apiGetProgressAndWeeklyReports`, `apiGetTeamWorkloadData`, `apiGetProjectControlRegistry`, and `apiGetProcurementFinancialData`. Added one source-contract regression. Exact tested head `5e24e76002c8b8fac10f597db345ae2c2e35a435`: API 76/76, Progress Log 22/22, PR workflows 4/4 successful (9/9, 11/11, 22/22, 21/21).

### F41 — Portfolio project filtering

Portfolio's default project archive filter now uses `isTruthySheetFlag_`, retaining the access-first scope and existing privileged-role restriction for including archived projects. Exact tested head `7bfab1a3e0e6f237841245df05e5c249d831758a`: API 77/77, Progress Log 22/22, PR workflows 4/4 successful (21/21, 22/22, 9/9, 11/11).

### F42 — database import preflight

Ten preflight checks now use the shared helper for active Module/Activity/Task scope, weight grouping, leaf detection and progress-log target validation. Exact tested head `911691e13470b1692038969dd46c8ff8cde327ad`: preflight 24/24, WP-SI02 182/182, WP-SI01 307/307, Progress Log 22/22 and PR workflows 4/4 successful.

### F43 — core WBS/progress validation

Shared helper now governs Project Controls WBS references, WBS projection, Task parent-chain validation and progress summary. Test harnesses now explicitly load the shared helper. The F37 nullable earned-weight expectation in WBS consumer tests was brought into line with the already-implemented source contract. Exact final tested head `dcd048654a92667c5699a33a1b872306290db98a`: API 79/79, Progress Measurement 12/12, WBS Leaf 105/105, WBS Consumer Parity 141/141, WP-SI01 307/307, WP-SI02 182/182, preflight 24/24, and PR workflows successful.

The common archive semantics are now consistent across the identified Portfolio, Gantt, WBS/Schedule, Project Overview, Progress/Weekly Reports, Team Workload, Controls Registry, Procurement/Financial, import-preflight, and core progress-calculation paths. F40–F43 closed at source level only. WP-SI07 remains ACTIVE; no live runtime/browser/Sheets/Drive acceptance.


## SI07-F44 — Frontend archive-flag parity (2026-12-21)

The frontend contained five remaining literal-TRUE archive checks in `index.html`: two Activity editor active-Task checks, the Gantt Activity progress guard, Project Register archive display, and archive/restore confirmation. Added `isArchivedFlag_` in the client and replaced all five checks. The helper recognizes boolean true and normalized `TRUE`, `YES`, or `1`; false/blank remain active. Added a focused source-contract regression. No API shape, schema, permission, or feature change. `Presentation.html` had no archive flag comparisons.

Exact tested source/test head `c2ee41388a23b565d9c0a2128a25ccef8232d84e`: API 80/80; WBS Leaf 105/105; WBS Consumer Parity 141/141; WP-SI01 307/307; WP-SI02 182/182; Progress Reporting Output Security 7/7; all 12/12 triggered push workflows succeeded. F44 closed at source level only.


## SI07 B39 — WBS/Schedule and Gantt/Baselines response-consumer crosswalk (2026-12-21)

### WBS/Schedule API

`apiGetProjectWbsAndSchedule` response keys and consumer paths were checked against `loadProjectWbsSchedule`, `populateWbsDropdowns`, `renderWbsTree`, `renderDependenciesTable`, and `canEditScheduleActivity_`. The Module, Activity, Task, dependency/integrity, and capability fields consumed by the UI are present with matching names. The Task edit gate consumes `canEditActivities`; the structural actions consume `canManageWbs`; creation visibility consumes `canCreateActivities`.

### Gantt/Baselines API

`apiGetGanttAndBaselines` was checked against `loadGanttAndBaselines`, `renderBaselinesTable`, and `renderInteractiveGantt`. Project progress/quality, hierarchy arrays, dependencies/integrity, baseline rows, orphan diagnostics, and capability fields used by the UI are present and aligned. The API also retains compatibility/summary fields not directly consumed by the current UI, including nested `progressIntegrity` alongside top-level orphan diagnostics and `canApprove`; these were not removed in this audit because removal would change the API contract.

### Regression evidence

Two focused source-contract tests added. Exact tested head `93a2acb603a4e48d5d989505a32935681b0e6c6a`: API Dispatcher Contract 50652807623 **82/82**; Progress Log Lifecycle 50652807582 **22/22**; PR workflows 4/4 — 50652812024 **21/21**, 50652812047 **11/11**, 50652812062 **9/9**, 50652812029 **22/22**. All successful. No application source/schema change.

B39 closes these two read-model consumer contracts at source level only. Continue remaining API families, mutation response variants, ordered schema-v7 mapping and WP-SI07 exit review.


## SI07-F45 / F46 — Null-versus-zero progress display consistency (2026-12-21)

### F45 — Project Overview

The backend `apiGetProjectOverviewData` preserves unavailable Module/Activity/Task progress and earned weight as `null`. The frontend `getOverviewWeightedRows_` previously used `Number(value) || 0`, making unavailable progress appear as zero. It now preserves null through row derivation, earned-weight calculation, Chart.js datasets, accessible summaries, and the overall earned-weight label. N/A is shown when the value is unavailable; numeric 0 remains 0.

### F46 — Gantt/Baselines

The backend `apiGetGanttAndBaselines` already preserves unavailable effective progress as null. Frontend Gantt row construction previously coerced null to zero for Modules, Activities and Tasks, then displayed zero earned weight/progress. The renderer now preserves null, guards non-finite values, displays N/A in progress/earned columns and the overall earned-weight total, and leaves the timeline progress overlay empty when unavailable. Numeric zero remains a numeric zero.

### CI evidence

Exact tested head `87da27638c94816f2ce9a047bd2b752b9929f128`: API Dispatcher Contract 50653257127 **84/84**; Project Progress Integrity 50653257060 **37/37**; WBS Consumer Parity 50653257084 **141/141**; WBS Leaf 50653257267 **105/105**; WP-SI01 50653257097 **307/307**; WP-SI02 50653257052 **182/182**. All 12/12 exact-head push workflows passed. Four associated PR workflows passed on the immediately preceding test commit.

No backend calculation, schema, or permission changes. F45/F46 source-level closure only; operational/browser acceptance remains pending after WP-SI07 source closure.


## SI07-F47 — Progress Log null-versus-zero prefill consistency (2026-12-21)

The Progress/Weekly Reports API returns `actualPct: null` for Tasks when project progress is unavailable. The UI handler `onLogActivityChange` previously used `act.actualPct || 0`, causing the percentage input to prefill zero. It now:

- Preserves numeric 0 as a real value.
- Clears the percentage field for Quantity-based selections and when current progress is unavailable.
- Clears stale values when switching to another Task.
- Adds an explicit note that unavailable current progress must not be assumed to be 0%; only verified measurement should be submitted.

Focused regression added. Exact tested head `55c38b69272ba57c33e656d541b03ebdd54af664`: API 85/85, WBS Consumer Parity 141/141, WBS Leaf 105/105, WP-SI01 307/307, WP-SI02 182/182, Project Progress Integrity 37/37, Database Import Preflight 24/24; all 12/12 exact-head push workflows passed. Four associated PR workflows passed on the immediately preceding test commit. No backend calculation/schema/permission change.


## SI07-F48 — Portfolio response payload and source-read minimization (2026-12-21)

### Evidence and decision

The current Portfolio dashboard's `renderKPIs` consumes 13 fields only. Six additional KPI values (`pendingPermitsAndApprovals`, `avgResourceUtilization`, `totalProcurementItems`, `delayedProcurementItems`, `totalBudget`, `totalActualSpend`) and `moduleVisibility` had no consumer anywhere in the current app source. They were calculated from Permits, Approvals, Team_Workload, Procurement and Financial sheets, which added unnecessary source reads, composite permission requirements, and a Phase 10 mutation lock. The user-approved external consumer inventory found no external dashboards/scripts/manual reporting.

Removed the unused values and their source reads/calculations; removed unused `moduleVisibility`; narrowed composite source permissions to the five sources actually used by Portfolio KPIs (WBS_Schedule, Milestones, Risks, Issues, Deliverables). Dedicated Procurement/Financial pages and Executive Dashboard are unchanged. No visible feature or schema change.

### Regression evidence

Exact tested head `77249c73eb80d58164b139c476eae8629b2e0008`: API Dispatcher 86/86, Composite Permission 16/16, Database Schema 48/48, WP-SI01 306/306, Progress Log 22/22; 7/7 exact-head push workflows and 4/4 associated PR workflows passed. The old Portfolio-specific financial total assertion was removed because the Portfolio API no longer computes or returns those unused metrics; canonical Phase 10 record normalization/round-trip tests remain.

F48 source-level closure only. WP-SI07 remains active for other API family response and mutation contract crosswalks and ordered schema-v7 mapping.


## SI07 B40 — Project Overview nested response contract (2026-12-21)

### Crosswalk result

`apiGetProjectOverviewData` was reconciled with `renderProjectOverview_`, `getOverviewWeightedRows_`, `updateProjectMainWbsChart_`, and the client report output. Confirmed aligned fields include:

- Project progress quality, unavailable reason, status/health, contract/actual/forecast dates, description and remarks.
- Module/Activity/Task progress, assigned project weights, earned weights, hierarchy IDs and status.
- Orphan Task count and detail records.
- Deliverable/Risk/Issue summary objects and their detail arrays (detail arrays are used by report output).
- `milestoneSummary` (the UI consumes the summary; the API does not expose a separate `milestones` array).
- `currentReportingWeek` and `weeklyNarratives`.

No response-consumer mismatch requiring application source changes was found. Added a focused source-contract regression.

### CI evidence

Exact tested head `9558bbd737ae8d017372fbeab14edd5933da7dde`: API Dispatcher Contract 50654570476 **87/87**; Progress Log Lifecycle 50654570471 **22/22**; PR workflows 4/4 successful — 50654574818, 50654574829, 50654574825, 50654574822. B40 source-level closure only.


## SI07-F49 — Progress Log all-Task edit consumer alignment (2026-12-21)

The API's `allActivities` array is not dead payload: it is required by the existing `editDailyLog` handler to resolve an existing Progress Log's Task, including Tasks not present in the filtered new-log selection list. The loader previously stored only `activities`, so the edit handler fell back to the filtered list. Restored/retained `allActivities: allActivities` in the API response, stored it in `APP_STATE.phase8State`, and initialized the default state with `allActivities: []`. New-log selection remains filtered to `activities`; edit resolution uses `allActivities`. Focused regression added. Exact-head CI pending.


## SI07-F49 — CLOSED at source level (2026-12-21)

Exact-head verification completed. `apiGetProgressAndWeeklyReports` retains both arrays with distinct purposes: filtered `activities` for new Progress Log choices and `allActivities` for existing log edit resolution. `openProgressAndWeeklyReportsModule` now stores both in `APP_STATE.phase8State`, and the default state initializes `allActivities: []`. `editDailyLog` resolves an existing log's Task from the all-active-Task cache. This fixes the missing loader assignment without changing new-log eligibility or backend progress rules.

Exact tested source/test head `e1f56c723da5d69ef86d5f55ba710d05ddc016f8`: API Dispatcher Contract 88/88 (50655385379), Progress Log Lifecycle Governance 22/22 (50655385497); associated PR workflows 4/4 successful — Progress Log Lifecycle 22/22 (50655348969), Weekly Report Contract 21/21 (50655348948), Weekly Report Mutation Recovery 11/11 (50655348991), Project Controls Registry Mutation Recovery 9/9 (50655348932). F49 closed at source level only.


## SI07 B41 — Team Workload nested response contract (2026-12-21)

### Crosswalk result

`apiGetTeamWorkloadData` was checked against the Team Workload loader and renderer. The response contract aligns for:

- `projectId` and current-project raw `assignments`.
- `resourceRollup` deduplicated by employee and scoped to projects the caller may view, including active allocation totals, over-allocation flag, accessible-project summary, and nested assignment details.
- Module/Activity reference arrays (`mainWbs` / `subWbs`) used by the form dropdowns.
- Create/edit/delete/export permission flags used by the form/actions.

No mismatch requiring application source change was found. Added a focused source-contract regression.

### CI evidence

Exact tested head `f28950d8c5938433a4221f50bee24c519c5bbf25`: API Dispatcher Contract 50655646348 **89/89**; Progress Log Lifecycle 50655646344 **22/22**; Weekly Report Mutation Recovery 50655652145 **11/11**. All successful. B41 source-level closure only.


## SI07-F50 — Project Controls Registry internal metadata minimization (2026-12-21)

### Finding

`Database.gs:getTableRecords_` attaches `_rowIndex` to every record for server-side row operations. `apiGetProjectControlRegistry` returned its raw records to the client without removing that internal field. The current frontend contains no `_rowIndex` consumer; registry edits/deletes are performed by stable record identifiers.

### Correction

The API now clones each project-scoped record and deletes `_rowIndex` before returning the `records` array. No row operation, ID, permission, UI behavior or database schema changed. Added a focused regression.

### CI evidence

Exact tested head `c78e6e84e1a3446d8eb764a5f7331e891487f25f`: API 90/90; Database Schema 48/48; WP-SI02 181/181; WBS Consumer Parity 141/141; WP-SI01 306/306; Progress Measurement 12/12; Project Controls Registry Recovery 9/9; Import Preflight 24/24; all 15/15 triggered push workflows succeeded. F50 source-level closure only.

## SI07-F53 to F55 — API read-model internal row-locator minimization (2026-12-21)

### F53 — Project Register API

apiGetProjectRegisterData returned Project records sourced from getTableRecords_, which attaches the private _rowIndex used for server-side row operations. The Project Register UI consumes no _rowIndex field. The API now applies the shared stripInternalSheetRowIndex_ projection helper to each enriched Project record before returning it. Canonical progress-method normalization, effective progress, data-quality fields, unavailable reasons, and archive filtering are preserved.

### F54 — Gantt/Baselines API

apiGetGanttAndBaselines returned raw/enriched Project, Module, Activity, Task, dependency, and baseline records with the same private row locator. The API now strips _rowIndex from every returned sheet-backed record collection, including the Project object and the enriched Module/Activity/Task arrays. Effective progress, effective weight, dependency integrity, orphan diagnostics, baseline fields, and capability flags are retained.

### F55 — WBS/Schedule API

apiGetProjectWbsAndSchedule returned enriched Module, Activity, Task, and dependency records. The API now creates the same enriched response projections first, then strips _rowIndex from those response records. This order is important: effective progress, planned progress, effective weight basis, assigned project weight, orphan classification, dependency fields, and all existing business fields remain intact. A regression initially exposed an attempted raw-row projection that would have dropped enriched fields; that implementation was corrected before source-level closure.

### Shared correction and scope

Added stripInternalSheetRowIndex_ as a shared read-boundary helper. It clones each record and removes only _rowIndex; it does not mutate cached/source records. Existing F50/F51/F52 sanitization remains in place. A wider source scan confirmed other relevant read APIs already project explicit fields or use safe record readers that strip _rowIndex (including Procurement/Financial, Executive Dashboard, Project Module Report, Progress/Weekly Reports, Team Workload, and Project Controls Registry). No client code consumes _rowIndex.

No database tab/header/schema change, ID change, permission change, progress/schedule calculation change, visible UI feature change, or live data mutation was made.

### Regression and CI evidence

- Source implementation commit: 4c2f5e3858dda0db2623692acb37775bc0009dc7.
- Final branch checkout used by rerun workflows: 7c5163184cf58d03fad71e15cb218a607eff4bee.
- Source workflow set: **15/15 successful** after three failed first attempts were rerun. Rerun job logs confirm checkout of the latest branch head 7c516318...
- API Dispatcher Contract: **95/95 passed** (including the three new F53–F55 source-contract tests); a second API run also passed 95/95.
- WP-SI01 Consolidated: **306/306**; WP-SI02 Source Integrity: **181/181**; WBS Consumer Parity: **141/141**; Project Progress/Presentation Security: **37/37**; Database Import Preflight: **24/24**.
- Progress Log Lifecycle and the four associated PR workflows also passed; associated PR workflows **4/4**.

These are deterministic Node source/mock regressions only. No Apps Script runtime, browser, live Sheets/Drive, Google identity, trigger/email, or production acceptance was performed. F53–F55 are CLOSED at source level only; WP-SI07 remains ACTIVE pending the remaining crosswalk and exit review.


## SI07 B42 — Current frontend/API inventory reconciliation and read-surface boundary (2026-12-21)

### Current exact-source inventory

A fresh literal scan of the current branch source was performed across all eight application files: Code.gs, Database.gs, DatabaseSchema.gs, Security.gs, ProgressMeasurement.gs, DigestDispatchLedger.gs, index.html and Presentation.html.

- index.html contains **80 API-call expressions** across **71 distinct private dashboard API methods**, plus the apiDispatch transport wrapper.
- Presentation.html contains one call to the separate public tokenized Client Presentation retrieval endpoint, apiGetPublishedClientDeckByToken.
- Across both HTML files: **81 call expressions** and **73 distinct names** when counting the transport wrapper and public deck endpoint.
- All **71/71 private dashboard API methods** have matching server-side function definitions and are present in PMS_API_ALLOWLIST_.
- The allowlist contains **74 entries**: the 71 dashboard methods plus the three non-dashboard compatibility/authentication routes apiImportDatabaseFromGoogleSheet, apiLoginWithGoogleCredential, and apiSaveProjectWbsDepth.
- apiDispatch is the transport wrapper, not a business endpoint. apiLoginWithPassword and apiLogout are explicit dispatcher authentication exceptions. apiGetPublishedClientDeckByToken is a separate public token-scoped retrieval route and is intentionally outside the private dashboard allowlist.
- The 25 private apiGet* read methods (excluding the internal apiGetEscalationsDataLocked_ helper and the public deck route) all have named source-level audit coverage in the existing B19/B21, F36–F55 and B39–B41 records. The public deck retrieval route is covered in B21. This is an inventory cross-reference, not a claim that every nested conditional response variant has passed operational testing.

This current scan supersedes older invocation-expression totals recorded in earlier audit checkpoints. No missing dashboard method definition or private dispatcher allowlist entry was found.

### Regression hardening for F53–F55

Added a behavioral regression to tests/wp_si07_frontend_api_alignment.test.js for the shared stripInternalSheetRowIndex_ helper. It verifies that the API projection:
- returns a distinct shallow clone;
- removes only the top-level private _rowIndex field;
- preserves business fields and a valid numeric zero progress value;
- does not mutate the original server-side record (including a frozen record); and
- safely passes through null, undefined and primitive values.

Exact source/test head: 6bfe2f716a89d1818ccb80bb938db1cf48f60187.

### Exact-head CI

- API Dispatcher Contract Regression: **96/96 passed**, 0 failed (push run 50704368383).
- Progress Log Lifecycle Governance Regression: **22/22 passed**, 0 failed (push run 50704368514).
- Associated PR checks: **4/4 successful** — Progress Log Lifecycle 22/22 (50704372212), Weekly Report Mutation Recovery 11/11 (50704372209), Project Controls Registry Mutation Recovery 9/9 (50704372142), Weekly Report Contract 21/21 (50704372129).

All six workflow runs checked out exact head 6bfe2f716a89d1818ccb80bb938db1cf48f60187. These remain zero-cost Node source/mock checks; they do not establish Apps Script runtime, browser, live Sheets/Drive, Google identity, email/trigger, or production acceptance.

### Remaining source-level exit work

Continue field-level nested response and mutation outcome reconciliation across the 71 private dashboard methods, including success envelopes, failure callbacks, identity/scope confirmation, partial-write/uncertain-outcome behavior, and the 30-tab / 462-ordered-header schema ownership crosswalk. Keep F27 and F28 as explicit schema decisions: do not remove Task.Sub_Sub_WBS_ID or add Progress_Updates.Correction_Of_Log_ID without owner approval and the required live-sheet/historical-consumer evidence. WP-SI07 remains ACTIVE; this inventory tranche does not close the work package.

## SI07-F56 — Add User response identity confirmation (2026-12-21)

### Finding

The Add User success callback previously accepted any response with `success: true`, a user object, and a non-empty `User_ID`. It did not reconcile the returned account email with the submitted email, so a malformed or mismatched response could be presented as successful for the wrong account identity.

### Correction

Added `isConfirmedCreatedUserResponse_` and applied it to the Add User success callback. Confirmation now requires explicit success, a non-empty `User_ID`, and equality between the submitted and returned email after trimming and lowercasing. Username-only account creation remains supported when both email values are blank. A mismatch follows the existing unconfirmed/failure path and refreshes the user list; it does not claim success.

No backend, authorization, database schema, stored record, or live data change. Existing uncertain user-admin mutation messaging and no-blind-retry guidance remain unchanged.

### Regression and exact-head CI

Added six focused cases covering normalized matching, mismatched email, username-only blank email, missing User_ID, unsuccessful response, and missing user object.

Exact tested source/test head: `91e30ad444cfae475a4531eba53051802ea073f8`.
- API Dispatcher Contract: **97/97 passed**, 0 failed (push run 50708215527; includes F56).
- Progress Log Lifecycle: **22/22 passed** (push run 50708215508).
- Weekly Report Contract: **21/21 passed** (PR run 50708219826).
- Weekly Report Mutation Recovery: **11/11 passed** (PR run 50708219822).
- Project Controls Registry Mutation Recovery: **9/9 passed** (PR run 50708219811).
- Associated Progress Log Lifecycle PR workflow: **22/22 passed** (PR run 50708219823).

All six exact-head workflows succeeded. These are zero-cost Node source/mock regressions, not Apps Script runtime, browser, Google identity, or live Sheets validation. F56 is CLOSED at source level only.

## SI07-F57 — Edit User response identity confirmation (2026-12-21)

### Finding

The Edit User success callback verified explicit success and matching `User_ID`, but did not verify that the returned `Email` matched the submitted email. Since email is part of the account identity being edited, a mismatched response could close the modal and be presented as a confirmed update for a different returned email value.

### Correction

Added `isConfirmedUpdatedUserResponse_` and applied it before the edit modal is closed. Confirmation requires explicit success, the exact requested `User_ID`, and equality between submitted and returned email after trimming and lowercasing. Blank email remains comparable as blank. A mismatch follows the existing uncertain/unconfirmed failure messaging and refreshes the user list.

No backend, authorization, schema, stored record, or live data change. The existing user-admin multi-stage partial-failure journal and no-blind-retry guidance remain unchanged.

### Regression and exact-head CI

Added six focused cases covering normalized match, wrong User_ID, wrong email, blank email, unsuccessful response, and missing user object.

Exact tested source/test head: `02b1e6eefdcd95c9d47b89e0bd4349b9b3371f4b`.
- API Dispatcher Contract: **98/98 passed**, 0 failed (push run 50708381582; includes F56/F57).
- Progress Log Lifecycle push: **22/22 passed** (50708381575).
- Weekly Report Contract: **21/21 passed** (50708384787).
- Weekly Report Mutation Recovery: **11/11 passed** (50708384794).
- Project Controls Registry Mutation Recovery: **9/9 passed** (50708384797).
- Associated Progress Log Lifecycle PR workflow: **22/22 passed** (50708384800).

All six exact-head workflows succeeded. These are zero-cost Node source/mock checks, not live Apps Script, browser, Google identity, or Sheets validation. F57 is CLOSED at source level only.

## SI07-B43 — Schema-v7 ownership and ordered-header crosswalk (2026-12-21)

### Scope and source ownership

Reconciled `DatabaseSchema.gs` `PMS_DATABASE_SCHEMA_HEADERS_` against `Database.gs` `DB_CONFIG.TABS` and the independently maintained application header arrays in `Code.gs`, `Security.gs`, and `DigestDispatchLedger.gs`.

- Schema version: **7**.
- Central manifest: **30 application-owned tabs / 462 ordered headers**.
- Core configured tabs: **25**, all names present in the central manifest.
- Optional application-owned tabs: **5** — `Escalations`, `Escalation_Project_Links`, `PMO_Snapshots`, `Client_Presentations`, and `PMO_Digest_Dispatches`.
- The logical WBS names remain mapped to physical tabs `Module`, `Activity`, and `Task`; no physical names or identifiers changed.

### Independently maintained header arrays

All seven source-owned arrays were compared with the corresponding central manifest arrays, including exact order:

| Physical tab | Owning source array | Result |
|---|---|---|
| `Auth_Credentials` | `Security.gs` — `AUTH_CREDENTIAL_HEADERS_` | Exact match |
| `Auth_Sessions` | `Security.gs` — `AUTH_SESSION_HEADERS_` | Exact match |
| `Escalations` | `Code.gs` — `PHASE18_HEADERS_` | Exact match |
| `Escalation_Project_Links` | `Code.gs` — `PHASE18_LINK_HEADERS_` | Exact match |
| `Client_Presentations` | `Code.gs` — `CLIENT_DECKS_HEADERS_` | Exact match |
| `PMO_Snapshots` | `Code.gs` — `PHASE19_HEADERS_` | Exact match |
| `PMO_Digest_Dispatches` | `DigestDispatchLedger.gs` — `PMO_DIGEST_LEDGER_HEADERS_` | Exact match |

No header-order or field-content discrepancy was found in this source comparison. This is a source ownership crosswalk, not proof that a live workbook currently has these headers.

### Regression coverage refinement

Expanded `tests/database_schema.test.js` so the manifest parity test also compares `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_` with their central manifest entries. These two independently maintained arrays were not previously included in that particular test's cross-source assertion list; the dedicated digest-ledger tests separately verify its 19-column order.

- Test change commit: `dd29905b348410b5c08c5a71638a9ccc52fd33c9`.
- Corrected the stale scope comment in `.github/workflows/database-schema-regression.yml` (28-tab wording) to schema v7's 30-tab / 462-header scope: `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`.
- Exact-head Database Schema Regression **48/48 passed**, run `50708782440`. The workflow log confirms checkout of `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`, which includes test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`; the added `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_` parity assertions are verified.

### Decision

B43 is closed as a source inventory/crosswalk finding. No application runtime code, schema manifest, live sheet, data, migration, or generated template was changed. Schema v7 remains frozen. F27/F28 remain held pending their required owner approval and live-sheet/historical-consumer evidence.
## SI07-F58 — User Admin delete and status confirmation parity (2026-12-21)

### Finding and correction

The User Admin source review found that delete confirmation checked `success` and `deletedUserId` but did not verify the backend's explicit `retainedAuditHistory` confirmation before telling the operator historical audit records were retained. Status confirmation logic was duplicated between the current and legacy handlers. Centralized both contracts:

- `isConfirmedDeletedUserResponse_` requires `success === true`, exact normalized `deletedUserId`, and `retainedAuditHistory === true`. If the retention flag is missing/false, the UI does not claim success and follows the existing failure/uncertain path with user-list refresh.
- `isConfirmedUserStatusResponse_` requires `success === true`, exact normalized `User_ID`, and the requested `Is_Active` state. Both current and legacy status handlers use the same helper; boolean and string status values normalize consistently.

The backend already returns `retainedAuditHistory: true` after its intent/completion audit sequence and does not delete `Audit_Logs`. The status endpoint returns the updated user record. No backend, permission, schema, or live data change. Existing partial-failure journal and inspect-before-retry guidance are preserved.

### Regression and exact-head verification

Added F58 tests for matching/mismatched deletion identity, absent/false audit-retention confirmation, unsuccessful responses, status identity, requested active/inactive state, boolean/string flags and missing response data. First CI attempt failed only because the existing F26 static assertion expected the previous inline guard; the test was updated to assert the shared helper and rerun.

Exact source head `44df2264c0058056f17b6fd5c1ce4ad97478904d`; test commit `815a71c2e754f9ffa3aa2b779caf266ac99ca766`.
- API Dispatcher: **100/100** (50709104681).
- Database Import Preflight: **24/24** (50709104685).
- Weekly Report Contract: **21/21** (50709104699).
- Project Controls Registry Recovery: **9/9** (50709104703).
- WBS Consumer Parity: **141/141** (50709104701).
- Progress Reporting Output Security: **7/7** (50709104705).
- Associated PR workflows: Weekly Report Contract **21/21**, Project Controls Recovery **9/9**, Weekly Report Mutation Recovery **11/11**, Progress Log Lifecycle **22/22** (50709111334, 50709111356, 50709111386, 50709111344).

All six observed source-head push workflows and all four associated PR workflows succeeded. F58 is CLOSED at source level only.

## SI07-B49 — Schema-v7 owner crosswalk and parity-test extension (2026-12-21)

Reconciled the 30-tab / 462-ordered-header schema-v7 manifest with all 25 `DB_CONFIG.TABS` names and five optional application-owned tabs. The seven independently maintained arrays in Code.gs, Security.gs and DigestDispatchLedger.gs match their corresponding manifest arrays in exact order. Full owner table and evidence are in SI07-B43 above.

Expanded `tests/database_schema.test.js` to add manifest parity assertions for `PHASE18_LINK_HEADERS_` and `PMO_DIGEST_LEDGER_HEADERS_`. Test commit `dd29905b348410b5c08c5a71638a9ccc52fd33c9`; workflow comment correction `3b5c6e16c5c969fc9a27bb307f6d3906ef5bf7e1`. The dedicated Database Schema workflow result was not observed for these exact commits, so the new assertions remain CI-pending. No schema manifest, workbook or live data change.
## SI07-F59 — Role Access Admin typed read-envelope validation (2026-12-21)

`apiGetRoleAccessAdminData(projectId)` returns `success`, `isAdmin`, `currentUser`, `currentRole`, `rolePermissions[]`, and `userAssignments[]`. The UI consumes all six fields: it branches on administrator status, renders current identity/role, and iterates both collections. Non-administrator responses intentionally return empty arrays for the restricted collections.

The loader previously returned silently for an absent/falsy-success response, leaving the governance modal in its loading state. It also accepted truthy non-boolean success and did not validate the two nested collection types before passing them to the renderer. Added `isConfirmedRoleAccessAdminResponse_`, requiring explicit boolean success, boolean `isAdmin`, string identity/role fields, and both arrays. Invalid envelopes now render an explicit incomplete-response warning; the existing transport failure path remains unchanged.

No backend response, permission, role policy, schema, user data or feature change. Eight focused F59 cases cover valid administrator/non-administrator envelopes, string success, non-boolean admin flag, malformed arrays, missing identity and null response.

Exact source/test head `62f932724c8442e2ba298187208ce63fa4affb9f`. API Dispatcher **101/101** (50709331425), Progress Log Lifecycle push **22/22** (50709331327), Weekly Report Mutation Recovery **11/11** (50709337452), Project Controls Registry Mutation Recovery **9/9** (50709337511), Weekly Report Contract **21/21** (50709337488), and associated Progress Log Lifecycle PR **22/22** (50709337513). All six exact-head workflows succeeded. F59 is CLOSED at source level only.
## SI07-B51 — Remove unreachable legacy User Admin renderer and preserve status refresh semantics (2026-12-21)

A full literal callsite scan confirmed `renderAdminUsersSection`, `renderUsersTable`, `handleToggleUserActive`, and `refreshUsersList` formed an unreachable legacy chain. All references were internal to that block; the active bootstrap path renders `renderAdminUsersTable`, and the current status action is `handleToggleUserStatus`. Removed the obsolete four-function block (4,589 characters) to avoid retaining a second stale bootstrap-response consumer and duplicate status mutation path.

The F26 regression now asserts the active handler. The first CI attempt then exposed F17 still targeting the deleted legacy refresh function; that test was corrected to the active path. The active status success handler now calls `reloadAdminUsersList_(true)`. The refresh helper distinguishes a confirmed status mutation followed by refresh failure from an uncertain mutation path, so the UI no longer leaves the operator unsure whether the status write itself was confirmed.

No backend, API response, permissions, schema, or user data change. Exact source/test head `b5e82c72a053c0200d90e6e10b59035c48095c1b`: API Dispatcher **101/101** (50709735839), Progress Log Lifecycle push **22/22** (50709735825), Progress Log Lifecycle PR **22/22** (50709738466), Weekly Report Contract **21/21** (50709738427), Weekly Report Mutation Recovery **11/11** (50709738420), Project Controls Registry Recovery **9/9** (50709738367). All six exact-head workflows succeeded. B51 is CLOSED at source level only.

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


## SI07-F71 — Cross-Module Work response and request-scope contract — CLOSED (2026-12-21)

The Cross-Module Work loader previously accepted a minimally shaped response and did not capture Project/lookahead identity or guard overlapping requests. A late response could therefore replace the active view after a workspace change, and malformed item/count fields could reach the renderer. Added `isConfirmedCrossModuleWorkResponse_` to require explicit success, exact requested/returned/current Project and lookahead identity, typed item fields, known module/risk-state values, and counts that reconcile to the returned items. The loader now clears stale data before dispatch, sequences overlapping requests, ignores superseded callbacks, and displays scope-change or incomplete-response states for the current request. Failure callbacks are also sequence/scope guarded.

No backend calculation, permission, response payload, schema, stored data or feature changed. Regressions cover positive and empty results, malformed envelopes/rows/counts, scope mismatch, and superseded/scope-changed callbacks.

Exact tested head `d00878e77703a912e4e2fce2089c8577c175ed45`: API Dispatcher Contract **122/122 passed, 0 failed, 0 skipped** (run `50717786763`); Progress Log Lifecycle push run `50717786801`; PR runs `50717789667`, `50717789610`, `50717789682`, `50717789695`. All six exact-head workflows succeeded. Source/mock CI only; operational acceptance remains excluded.


## SI07-F72 — Project Module Report response contract — CLOSED (2026-12-21)

The report export previously checked only a truthy project identity and records array. It now calls `isConfirmedProjectModuleReportResponse_` before using the response. The validator requires `success === true`, exact Project ID and module key, typed project name/generation timestamp, object records, and module-specific `currentProgress`. For Project Progress, progress quality must be VALID/DEGRADED/UNAVAILABLE; available values must be finite percentages and unavailable values must remain null with a reason. Other modules must return `currentProgress: null`. The invalid response path closes the print window and prevents a malformed report.

No backend/API payload, permission, calculation, schema or stored data changed. Focused tests cover positive Project Progress, unavailable state, numeric bounds, mismatched Project/module, malformed records and non-Progress modules.

Exact tested head `7a1553513d88ed1a96b6b2cdf619b013f666212a`: API Dispatcher **124/124 passed, 0 failed, 0 skipped** (run `50717985026`); Progress Log Lifecycle push `50717985018`; PR runs `50717986164`, `50717986177`, `50717986126`, `50717986257`. All six exact-head workflows succeeded. Source/mock CI only; actual browser print/export rendering remains untested.


## SI07-F73 — Client Presentation scope-options response — CLOSED (2026-12-21)

`apiGetPresentationScopeOptions` previously returned no Project identity, and its UI accepted only a truthy success plus three arrays. The API now adds the normalized `projectId` to the response without changing existing option keys or stored data. `isConfirmedPresentationScopeOptionsResponse_` checks exact requested/active/returned Project identity, unique Module/Activity IDs, typed names/status/parent references, nullable progress and finite weights, coherent progress availability, non-negative counts and published-deck fields. The loader now sequences overlapping requests, clears stale cache before dispatch, and rejects late callbacks after Project changes.

No schema, permissions, calculations, deck generation or presentation feature changed. The first regression run failed only on a test-harness assertion that attempted to read a top-level lexical cache binding through the VM sandbox object. That assertion was replaced with a source-level check; application source did not change between the failed and passing test attempts.

Corrected exact tested head `3fa0f6973aca82141e9fcecfecef2a2c1b1e475e`: API Dispatcher **126/126 passed, 0 failed, 0 skipped** (run `50718339866`); Progress Log Lifecycle push `50718339861`; PR runs `50718344208`, `50718344106`, `50718344086`, `50718344100`. All six corrected exact-head workflows succeeded. Source/mock CI only; live Apps Script, browser and generated Client Deck acceptance remain excluded.


## SI07-F74 — System Readiness response contract — CLOSED (2026-12-21)

The Cutover Readiness loader previously accepted any truthy `success` value and silently returned for malformed responses. Added `isConfirmedSystemReadinessResponse_` to validate explicit success, typed spreadsheet name/ID and user/role context, boolean global-view flag, non-negative integer assignment/sheet/trigger/missing-critical counts, unique tab keys, typed tab names/labels/critical/present flags, and exact reconciliation of missing critical tabs. The loader now captures Project context, sequences overlapping requests and ignores callbacks after the context changes. Failure/malformed paths provide an explicit warning.

No backend readiness inspection, permissions, schema or data changed. Exact tested head `c802ade4a0633c93f04a5610e0a314f648c84690`: API Dispatcher **128/128 passed, 0 failed, 0 skipped** (run `50718551820`); Progress Log Lifecycle push `50718551847`; PR runs `50718553608`, `50718553628`, `50718553666`, `50718553700`. All six exact-head workflows succeeded. Source/mock CI only; actual spreadsheet metadata and trigger inventory require final live acceptance.


## SI07-F75 — Project Controls Registry read-response contract — CLOSED (2026-12-21)

The registry UI previously accepted only `success === true`, then defaulted missing records/lookups/permissions to empty objects/arrays. It now requires the requested registry key, nonblank ID column, record/Module/Activity arrays, and complete boolean permission flags. Every record must carry the exact requested Project_ID and a unique stable ID from the returned ID column. Module and Activity lookup IDs must be unique and typed. The loader now captures the Project, sequences overlapping module loads, ignores superseded callbacks and rejects responses after a Project switch. Malformed current responses show an explicit incomplete-response state.

No backend data projection, permission rules, record mutation behavior or schema changed. Exact tested head `b04ecf93c1aa693e616fd397167359ca96a316e1`: API Dispatcher **130/130 passed, 0 failed, 0 skipped** (run `50718766335`); Progress Log Lifecycle push `50718766305`; PR runs `50718771857`, `50718771886`, `50718771876`, `50718771849`. All six exact-head workflows succeeded. Source/mock CI only; live Google Sheets and browser acceptance remain pending.


## SI07-F76 — Procurement/Financial read response contract — CLOSED (2026-12-21)

The combined module loader previously checked only `success === true` and then defaulted missing arrays, summary, permissions and schema reports. It now requires exact requested/returned/current Project identity; Project-scoped procurement and financial rows; typed Module lookup rows; a complete summary with count reconciliation and explicit committed-value availability; both schema compatibility objects (`canWrite`, unsupported fields, identity column, available headers); both Project-bound schema diagnostic objects and arrays; and all procurement/financial create/edit/delete permission booleans. A per-loader request sequence ignores superseded responses and Project-switch callbacks. Invalid current responses display a clear incomplete state and do not replace the existing module state.

No backend financial/procurement calculations, storage contract, permission rules or schema changed. Exact tested head `ac239952c7aff16360f0a4f518d3600d1a5bf5b9`: API Dispatcher **132/132 passed, 0 failed, 0 skipped** (run `50719031911`); Progress Log Lifecycle push `50719031909`; PR runs `50719034479`, `50719034470`, `50719034532`, `50719034525`. All six exact-head workflows succeeded. Source/mock CI only; live Sheets/Drive, real permissions and browser acceptance remain pending.


## SI07-F77 — Progress and Weekly Reports response contract — CLOSED (2026-12-21)

The Progress/Weekly loader previously accepted only `success === true` and defaulted missing collections and permissions. It now validates the requested/current Project against `project.Project_ID`; VALID/DEGRADED/UNAVAILABLE progress semantics; Project-scoped, unique Progress Log and Weekly Report IDs; Module/Activity/Task projection types; the Activity new-entry subset of the full Task edit-resolution collection; hierarchy depth 2; and all progress/weekly permission flags. When `weeklyView` is false, the Weekly Reports collection must be empty. The loader sequences requests and ignores callbacks from superseded requests or a different selected Project. Missing/malformed data is not replaced by misleading empty defaults.

No backend calculation, authorization, API payload or schema changed. Exact tested head `31afb817de4beb558370c10e192433f7abe82569`: API Dispatcher **134/134 passed, 0 failed, 0 skipped** (run `50719397182`); Progress Log Lifecycle push `50719397183`; PR runs `50719401806`, `50719401795`, `50719401818`, `50719401871`. All six exact-head workflows succeeded. Source/mock CI only; live role filtering, Google Sheets and browser/report acceptance remain pending.


## SI07-F78 — Team Workload response and rollup integrity — CLOSED (2026-12-21)

The Team Workload loader previously checked only success and two arrays, then defaulted missing lookups and permissions. It now requires exact returned Project identity; Project-only assignment rows with unique IDs; typed Module/Activity lookups; and all four permission flags. Resource rollup rows are checked for typed employee and summary fields, with active assignment count, distinct active Project count, one-decimal allocation total and `isOverallocated` reconciled to each resource's assignment details. The validator uses the same Completed/Cancelled/Released/Inactive exclusions and incremental one-decimal rounding as the backend. A request sequence rejects overlapping older loads, and Project changes are explicitly detected.

No backend resource calculations, cross-project visibility rules, API payload or schema changed. The initial test run exposed a stale B41 test regex that expected a trailing comma after the final `permissions` property; the assertion was corrected, with no application-source change. Exact tested head `ab07951b455b326e949cd0f9f2870bb878ef1fa5`: API Dispatcher **136/136 passed, 0 failed, 0 skipped** (run `50719878774`); Progress Log Lifecycle push `50719878792`; PR runs `50719885583`, `50719885565`, `50719885592`, `50719885608`. All six corrected exact-head workflows succeeded. Source/mock CI only; real project assignment visibility and browser acceptance remain pending.


## SI07-F79 — Digest Trigger Status response contract — CLOSED (2026-12-21)

The Digest Schedule UI previously accepted any truthy success and silently returned on malformed responses. The API now echoes normalized `activeProjectId`. The frontend requires exact requested/returned/current scope, explicit success, boolean admin status, typed trigger configuration, DAILY/WEEKLY frequency, hour 0–23, string recipients/target Project, non-negative trigger counts, cleanup warning, and at most 30 well-shaped history rows. Non-administrator responses must have blank recipient configuration. A request sequence rejects superseded requests and Project-switch callbacks; malformed current responses show an explicit error state.

No trigger lifecycle, dispatch, recipient authorization, history filtering or schema behavior changed. Exact tested head `928890dc9cb13cc80f2b0a6b3dfd88237f0a838b`: API Dispatcher **138/138 passed, 0 failed, 0 skipped** (run `50720244162`); Progress Log Lifecycle push `50720244174`; PR runs `50720246509`, `50720246471`, `50720246514`, `50720246551`. All six exact-head workflows succeeded. Source/mock CI only; actual Apps Script triggers, identity, email delivery and browser acceptance remain pending.


## SI07-F80 — Unified PMO Digest preview contract — CLOSED (2026-12-21)

The digest preview previously accepted any truthy success and did not bind the result to the requested Project or threshold/lookahead settings. The API now echoes normalized `activeProjectId`. The frontend requires exact requested/returned/current Project identity, non-empty `digestText`, non-negative integer project/alert/high-alert/overdue/due-soon counts, `highAlerts <= alerts`, and exact server-normalized `maxAllocPct`, `budgetWarnPct` and integer `lookaheadDays` (with the same server bounds/defaults). The loader sequences requests and rejects callbacks after a Project switch; malformed responses display an explicit incomplete state.

No digest calculation, alert/schedule source logic, permission rules, email dispatch, schema or stored data changed. Exact tested head `9f590ea7501f048d20625a38e8229d3d0daa3bcb`: API Dispatcher **140/140 passed, 0 failed, 0 skipped** (run `50720506099`); Progress Log Lifecycle push `50720506108`; PR runs `50720508669`, `50720508758`, `50720508649`, `50720508726`. All six exact-head workflows succeeded. Source/mock CI only; live digest aggregation, role scope, browser and email acceptance remain pending.


## SI07-F81 — PMO Digest Dispatch Ledger response contract — CLOSED (2026-12-21)

The ledger UI previously accepted any success response and silently treated a missing `records` array as an empty ledger. The API now echoes `activeProjectId` for both the lazy/uninitialized and initialized branches. The frontend validates exact requested/returned/current context, boolean `ledgerInitialized`, record array and requested limit, unique UUID request keys and `DIG-` dispatch IDs, allowed states (`PENDING`, `UNKNOWN`, `SENT`, `RECONCILED_SENT`, `RECONCILED_NOT_SENT`), recipient count, typed dispatch metadata and timestamp values. It explicitly rejects any `Recipients_Fingerprint` field, preserving the API's privacy redaction. The loader sequences requests and ignores stale Project callbacks.

No ledger schema, reservation, dispatch, stale-pending or reconciliation behavior changed. Exact tested head `99713ed8067d8a12eddccd8f6d8d59e55c5dc50b`: API Dispatcher **143/143 passed, 0 failed, 0 skipped** (run `50720880771`); Progress Log Lifecycle push `50720880685`; PR runs `50720884571`, `50720884597`, `50720884601`, `50720884573`. All six exact-head workflows succeeded. Source/mock CI only; actual ledger sheet, Administrator authorization and browser reconciliation remain pending.


## SI07-F82 — Digest Trigger configuration mutation response — CLOSED (2026-12-21)

The schedule-save UI previously accepted only success, a config object and a numeric active-trigger count. It now calls `isConfirmedDigestTriggerSaveResponse_`, which reuses the full Digest Trigger Status contract and additionally requires Administrator state, exact submitted enabled/frequency/hour/target-Project/trimmed-recipient values, active trigger count equal to the intended enabled/disabled state, and a cleanup warning when stale triggers remain. The loader captures Project context and sequences saves. A response from a changed Project context is not rendered into the current panel; mismatched outcomes instruct a fresh status read and reconciliation before retry.

No trigger creation/deletion algorithm, Script Properties, audit behavior, or schema changed. Exact tested head `8c37e8736a3e60fa0b1d589d33dbeef337d1bbb1`: API Dispatcher **145/145 passed, 0 failed, 0 skipped** (run `50721282933`); Progress Log Lifecycle push `50721282910`; PR runs `50721288427`, `50721288447`, `50721288475`, `50721288438`. All six exact-head workflows succeeded. Source/mock CI only; actual Apps Script triggers, Script Properties, audit writes and browser acceptance remain pending.


## SI07-F83 — Manual PMO Digest Dispatch request identity — CLOSED (2026-12-21)

The manual digest sender previously accepted a successful response based on a non-empty dispatch ID and status, without verifying that the response belonged to the browser's retained idempotency key or requested Project. `dispatchPmoDigestWithLedger_` now echoes `requestKey` and `projectId` on both fresh and duplicate outcomes. The UI validates exact key and Project/portfolio identity, `DIG-` UUID dispatch identity, recipient count bounds, duplicate flag and consistent terminal/uncertain status semantics before clearing the session key. PENDING/UNKNOWN keeps the key and directs the operator to inspect/reconcile the ledger; SENT/ALREADY_SENT/RECONCILED_NOT_SENT clears it only after verified identity.

No dispatch reservation, duplicate suppression, email sending, audit or reconciliation state machine changed. The existing WP-SI02 source-integrity tests were updated to assert the stricter request-bound response contract. Exact tested head `2717098fcfafb752aa5068aa3f3c7696c811b320`: API Dispatcher **148/148 passed, 0 failed, 0 skipped** (run `50721806119`); Progress Log Lifecycle push `50721806122`; WP-SI02 Source Integrity `50721806131`; PR runs `50721811122`, `50721811274`, `50721811161`, `50721811117`. All seven exact-head workflows succeeded. Source/mock CI only; live mail delivery, session storage, ledger and audit acceptance remain pending.


## SI07-F84 — Weighted recalculation Project identity and stale-workspace response guard — CLOSED (2026-12-21)

A source review of `runWeightedProgressRollup` found that it accepted a generic successful summary and wrote the returned planned/actual percentages into the current Gantt DOM without binding the response to the Project that initiated the request. The server-side roll-up summary already includes `projectId`; no backend or API payload change was needed.

The frontend now:
- captures and trims the initiating `requestedProjectId` before dispatch;
- refuses to dispatch when no Project is selected;
- requires the active Project to remain the same when the callback returns;
- validates explicit success, exact `summary.projectId`, a nonblank calculation method, and finite numeric planned/actual percentages in the 0–100 range;
- rejects a delayed callback from a previous workspace before baseline messaging, Gantt DOM updates, or refresh calls.

A stale callback reports that the recalculation for the original Project returned after the workspace changed and that the result was not applied to the active Project view. It does not claim the server-side operation was rolled back; the operator is directed to reopen and inspect the original Project. Calculation, authorization, roll-up, baseline governance, schema, stored fields and features are unchanged.

Regression coverage:
- F84 response-validator cases: valid summary, wrong returned Project, changed active Project, failed response, missing method, non-finite/out-of-range values, string percentage, blank Project and null response.
- F84 UI-flow cases: initiating Project and method are sent; the Project/context/response checks occur before rendering; delayed P1 response after switching to P2 does not change Gantt values, show baseline success, or refresh the P2 workspace.

**Exact tested source/test head:** `9f513fea607dc17a2adc0a71f44dfb9c411e2d66` (UI source commit `f09398f785b3da6c599bc5001b64428d33096942`; final regression commit `9f513fea607dc17a2adc0a71f44dfb9c411e2d66`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **151/151 passed, 0 failed, 0 skipped** — run `50723230253` (F84 subtests 149–151).
- Progress Log Lifecycle Governance push: **22/22** — run `50723230000`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50723233913`.
- Weekly Report Contract PR: **21/21** — run `50723233934`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50723233962`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50723233968`.

F84 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main is untouched. No schema or live data change, merge, deployment, paid service or new branch.


## SI07-F85 — Snapshot mutation Project-scope and pending-key isolation — CLOSED (2026-12-21)

A current-source trace of `capturePhase19Snapshot_` found that the mutation confirmation helper verified the ledger-bound snapshot ID, request key and mutation Project ID, but did not validate the refreshed read model's `activeProjectId` or the currently selected workspace. After a Project switch, a valid response for the original Project could therefore be assigned to `APP_STATE.snapshotPhase19Data` and rendered into the new workspace. The browser also held one global pending idempotency key without recording its Project scope, so a new request in another Project could reuse a key whose earlier outcome was still uncertain.

The bounded frontend correction now:
- captures the requested Project/portfolio scope once and passes that exact value to the API;
- validates the returned read-model `activeProjectId` against the requested scope in addition to the existing typed mutation identity/request-key/snapshot-row checks;
- associates the pending idempotency key with its originating Project scope and blocks reuse in a different scope while the original outcome remains unconfirmed;
- retains the same key/scope on malformed or transport-uncertain outcomes for safe retry/reconciliation;
- clears the key/scope only after the mutation is positively confirmed;
- if the confirmed response returns after the workspace changes, reports that the original snapshot was captured but does not cache or render its read model into the active workspace.

The API already returns `activeProjectId` and typed mutation identity for both CAPTURED and ALREADY_CAPTURED outcomes. No backend/API payload, ledger, calculation, permission, schema, snapshot record or feature change was required.

Regression coverage includes matching and mismatched read-model scope, portfolio replay, delayed P1 confirmation after switching to P2, no stale state/render, and prevention of cross-Project reuse of an unresolved idempotency key. Existing snapshot-idempotency static assertions were updated to the captured-scope contract. The first exact-head run exposed two outdated test assumptions (the former helper call argument and legacy static caller assertion); only those assertions were aligned, with no product-code rollback.

**Final exact tested source/test head:** `02f698324ed5cd8a62bc9bd000a0e54944b8a067` (source commit `b51239ba7690d1083da167901499d25a4c2453b3`; regression/test commits `73a4cb2a24c9e265ef172416bfbe8461258aca0b` and `02f698324ed5cd8a62bc9bd000a0e54944b8a067`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **154/154 passed, 0 failed, 0 skipped** — run `50723689458` (F85 tests 152–154).
- Progress Log Lifecycle Governance push: **22/22** — run `50723689461`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50723694375`.
- Weekly Report Contract PR: **21/21** — run `50723694397`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50723694396`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50723694338`.

F85 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F86 — Escalation read-model and mutation workspace binding — CLOSED (2026-12-21)

A source trace found that the Escalations read API did not echo the requested active Project scope. The read-only modal loader already ignored responses after a Project switch, but it could not validate that the returned read model itself matched the requested scope. More importantly, escalation save and resolve callbacks verified the mutation identity/scope/status/linked Projects but did not compare the current workspace with the workspace that initiated the request before calling `renderEscalationsContent_`.

The bounded correction now:
- adds `activeProjectId: pid` to the existing Escalations read-model response (an additive response field; no schema or persistence change);
- requires `isConfirmedEscalationsResponse_` to validate that echoed scope against the requested Project in the read-only loader;
- requires `isConfirmedEscalationMutation_` to validate the refreshed read-model scope in addition to exact escalation identity, mutation scope, status and linked Project IDs;
- captures the initiating active Project in both save and resolve handlers, passes that exact value to the API and confirmation helper, and rejects rendering if the selected Project changed before the callback returns;
- preserves the mutation's successful server-side outcome while informing the operator that the response was not rendered into the new workspace.

Project and portfolio escalation authorization, link validation, status rules, persistence, audit logging, rollback, and escalation calculations are unchanged. The response echo is additive and uses the already-normalized `pid` passed to the read API.

Regression coverage includes exact read-model scope, mismatched scope rejection, API scope echo, stale save callback and stale resolve callback. The first exact-head run exposed only two wording mismatches in new test assertions (tests expected “workspace changed”; UI correctly said “Project selection changed”). The assertions were corrected; no product-code rollback or rule change.

**Final exact tested source/test head:** `980b31ef81e8f877e7d646145db5ae44f723b7bc` (backend response echo commit `cfcef5a28fa4114a83210adb75cc3b648f6c19ef`; frontend commit `04c0123dcbfc807489e019bcbc675c3c12801439`; regression commit `8469b1868b7eee4eee67365bce1b61ffed60ada4`; final test wording commit `980b31ef81e8f877e7d646145db5ae44f723b7bc`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **157/157 passed, 0 failed, 0 skipped** — run `50724116486` (F86 tests 155–157).
- Progress Log Lifecycle Governance push: **22/22** — run `50724116507`.
- Weekly Report Contract PR: **21/21** — run `50724123190`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50724123182`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50724123257`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50724123197`.

F86 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F87 — Module / Activity / Task save callback Project isolation — CLOSED (2026-12-21)

A source trace of the three WBS save handlers found that each mutation response was checked against the Project ID copied into its payload, but the callback did not verify that the same Project remained active before showing baseline-capture messaging, resetting the form and reloading the WBS view. A delayed save from Project P1 could therefore reset an unsaved Module, Activity or Task form that the user had started in Project P2, show P1 baseline messaging in P2, and trigger a P2 refresh from the stale callback. The malformed-response branch could also refresh the new workspace after a stale response.

The bounded correction now:
- captures the initiating Project ID once in each of `handleSaveMainWbs`, `handleSaveSubWbs` and `handleSaveActivity` and uses that exact value in the payload;
- validates the returned typed record against the captured Project;
- checks that the active Project still equals the captured Project before baseline messaging, form reset or WBS refresh;
- on a confirmed but stale response, reports that the save succeeded for the original Project and preserves the current Project's form without rendering or refreshing it;
- on an unconfirmed stale response, avoids refreshing the newly selected Project and directs the operator to inspect the original Project before retrying.

No WBS hierarchy, validation, schedule, progress calculation, baseline policy, API, backend persistence or schema behavior changed.

Regression coverage executes all three handlers with a delayed P1 response after switching to P2 and verifies the request retains P1 scope while baseline messaging, form reset and current-workspace refresh are all suppressed. Exact-head API Dispatcher includes the F87 regression.

**Exact tested source/test head:** `5fdd5de464e2b55465ac398497bbf5b1ed9fd437` (source commit `94932ce9b3ff3e3129eb7bfdf0941852267c5200`; regression commit `5fdd5de464e2b55465ac398497bbf5b1ed9fd437`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **158/158 passed, 0 failed, 0 skipped** — run `50724391975` (F87 test 158).
- Progress Log Lifecycle Governance push: **22/22** — run `50724391969`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50724396313`.
- Weekly Report Contract PR: **21/21** — run `50724396351`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50724396415`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50724396310`.

F87 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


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


## WP-SI07-F101 — Project Controls Registry recovery regression alignment (2026-12-21)

A PR-triggered Project Controls Registry Mutation Recovery run on the F100 test head exposed one stale test assertion: it expected the former registry-state alias `st.key`, while the current save handler correctly captures and uses `requestedRegistryKey` together with the initiating Project ID. The application implementation already protected the initiating Project/registry context and suppressed refresh after a workspace switch. Corrected the regression to assert the current captured-context contract, including the no-refresh-on-changed-context branch. No application behavior, backend API, permission, schema, or data changed.

Exact regression/test head: `97e51041d502ba776dd79dd8bb1c794f882e8b0c`. Exact-head CI: **7/7 workflows succeeded** — push WP-SI02 Source Integrity (50730529986), Project Controls Registry Mutation Recovery (50730530003; **9/9 passed**), Progress Log Lifecycle (50730530025; **22/22 passed**); pull_request Project Controls Registry Mutation Recovery (50730534590; **9/9 passed**), Weekly Report Contract (50730534595; **21/21 passed**), Weekly Report Mutation Recovery (50730534606; **11/11 passed**), Progress Log Lifecycle (50730534628; **22/22 passed**). WP-SI02 Source Integrity log reports **181/181 passed**. F101 is closed at source/test level only; live operational acceptance remains excluded.

Continue the remaining source-level mutation callback inventory, exact API-to-schema-v7 field crosswalk, conditional failure/uncertain-outcome review, and consolidated WP-SI07 source-level exit assessment. Keep PR #109 Draft/open/unmerged and the existing single branch. Schema v7 remains frozen (30 tabs / 462 ordered headers); no merge, deployment, paid services, live Apps Script/Sheets/Drive/browser/identity/email acceptance or production data operations. WP-SI08 and WP-FIN01 remain removed; F27/F28 and financial/currency/EVM policy limitations remain visible.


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

## WP-SI07-B16.2 — Current API/allowlist and schema-v7 reference census — CLOSED (2026-12-21)

Current branch source revalidation confirms 73 private API invocation expressions across 71 distinct index.html methods; all 71 have server definitions and allowlist entries. The 74-entry allowlist has three documented non-dashboard entries (apiImportDatabaseFromGoogleSheet, apiLoginWithGoogleCredential, apiSaveProjectWbsDepth). Presentation.html separately uses the token-scoped public apiGetPublishedClientDeckByToken endpoint; this is not a private dispatcher gap.

The current schema-v7 manifest remains 30 tabs / 462 ordered headers. Literal source-reference screening found one zero-reference header, Task.Sub_Sub_WBS_ID (existing F27 candidate), and 33 low-occurrence fields (<3 literal references). Low counts do not establish excess because generic record objects and dynamic adapters may consume them. No schema change is proposed or authorized. This closes only the inventory revalidation; exact semantic and runtime crosswalk work remains open.


## WP-SI07-B16.3 — Current UI API inventory parity (2026-12-21)

Reconciled current `index.html` API-like names with current server definitions in `Code.gs`, `Security.gs` and `DigestDispatchLedger.gs`, the private dispatcher allowlist, and the API contract matrix. All **71/71** distinct private dashboard API names have a server definition, an allowlist entry and a dedicated matrix row. `apiDispatch` is the shared RPC dispatcher rather than a business API method. The allowlist's three additional entries are documented import/authentication/depth compatibility routes. The public tokenized Client Presentation endpoint remains separate. This closes name/definition/allowlist/matrix parity only; it does not replace method-specific nested-field and failure-path evidence. No backend or schema change.

## WP-SI07-F107 — Gantt/Baselines read-response Project and request-generation isolation — CLOSED (2026-12-21)

The Gantt/Baselines loader previously applied any successful response without checking that its Project identity matched the currently selected Project or that it was the latest overlapping request. It could also show a stale transport error after a Project switch. The loader now increments an application-state request sequence, captures the selected Project_ID, ignores callbacks when either the sequence or selected Project has changed, and validates `res.project.Project_ID` before assigning Gantt state. A current mismatched response displays an explicit warning; stale success/failure callbacks do nothing. No server API, permission, calculation, schema or persisted-data change.

Regression tests cover late success and failure after Project switch, older overlapping response suppression, and mismatched response Project identity. Exact tested source/test head `ca3b80961155422a08fae626bd01d4133c938f7d`; all six associated push/PR workflows succeeded: API Dispatcher 201/201, Progress Log Lifecycle 22/22, Weekly Report Contract 21/21, Project Controls Registry Recovery 9/9, Weekly Report Mutation Recovery 11/11; zero failures/skips.

F107 is closed at source/mock level only. Browser, Apps Script runtime and live Google Sheets validation remain deferred to the user's final operational stage. WP-SI07 remains active pending consolidated remaining exit assessment.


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
