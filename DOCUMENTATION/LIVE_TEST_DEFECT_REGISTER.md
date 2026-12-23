## 2026-12-23 — LIVE-F117 DB_CONFIG initialization-order hardening — live retest passed

The reported Apps Script runtime error `ReferenceError: DB_CONFIG is not defined` pointed to the top-level `CONTROLS_REGISTRY_CONFIG` initializer in `SOURCE_CODE/Code.gs`, which eagerly dereferenced `DB_CONFIG.TABS.*` from `Database.gs` during project initialization. Replaced the top-level object with `getControlsRegistryConfig_()`, resolving the same seven registry mappings only when a registry API is called. No registry names, ID fields, permissions, validation, mutation/audit behavior, schema, or data were changed.

**Regression coverage and CI:** Project Controls mutation harness and seven-registry mapping test updated; API Dispatcher F05 source assertion updated to the lazy factory. The earlier CI failures were stale source/test expectations: F05 expected the removed top-level constant, and the WBS heading regression assertion was over-escaped. Both assertions were corrected. Focused runs passed: Project Controls Registry Mutation Recovery `51293271619`; WP-SI02 Source Integrity `51293271661`; API Dispatcher Contract `51293605763`; Progress Log Lifecycle `51293614779`; WBS Leaf `51293614810`; WBS Consumer Parity `51293614792`; WP-SI01 Consolidated Source Regression `51293614985`. Final branch head at this checkpoint: `54485bfd2b9c268ffa9f128d08fd3e47bdd4f63b`. These are automated source/regression results, not live Apps Script runtime acceptance.

**Next:** Push the corrected source to the isolated TEST Apps Script project using the existing guarded workflow, then update the TEST web-app deployment to a new version (or use its test/dev deployment endpoint) before retesting. A successful source push alone does not change the version served by an existing `/exec` deployment. Confirm the deployment belongs to the isolated TEST Script ID; do not touch production. Retest the same URL only after its TEST deployment version is updated. No deployment, merge, production action, or database mutation was performed by this source correction.

## Cross-form mutation response audit — initiated 2026-12-23

**Owner request:** investigate whether the same false-negative/no-structured-response behavior affects other forms that support editing and saving.

### Initial source inventory

The current `SOURCE_CODE/index.html` uses the shared `isConfirmedMutationResponse_()` / `mutationConfirmationFailureMessage_()` confirmation contract in multiple mutation workflows, including:
- Project Register updates;
- Module, Activity, and Task (WBS) saves;
- generic Controls Registry record saves across configured registries;
- other generic record forms that submit through `apiSaveRecord` / schema-driven handlers;
- selected progress/reporting mutation handlers.

This creates a credible cross-module exposure surface, but does **not** establish that all forms are affected. Some forms use distinct response validators or custom success handlers, and their server endpoints may return different response shapes by design.

### Audit scope and method

- Inventory every frontend create/update/edit/save mutation call, including direct `google.script.run` calls and the `PMS_SERVER_RUN` wrapper.
- Pair each client success validator with the exact server endpoint return contract.
- Check that server success paths return a plain serializable object with `success: true` and the expected record key/identity fields; inspect failure and partial-write paths separately.
- Identify handlers that incorrectly treat a successful but differently shaped response as failure, and handlers that accept incomplete responses as success.
- Add focused frontend/backend contract regression tests for each distinct response family, rather than mechanically changing all endpoints to one response schema.
- Keep live acceptance separate: user retests representative edit/save flows after a verified source sync. Do not create unnecessary test records in production.

### Initial finding and status

The shared confirmation helper is intentionally strict: it requires `success === true`, a record object, a nonblank identity field, and (when supplied) a matching Project_ID. Therefore, a successful backend write whose return value is absent, serialized unexpectedly, or shaped differently will be presented as unconfirmed. The investigation must determine which endpoint/response family causes this and whether the issue is isolated or systemic.

**Status:** Cross-form source audit identified and corrected a shared response-serialization hazard at the single API dispatcher boundary. The affected response families include Project update, User update, leaf Activity progress, childless Module progress, Gantt Task progress, and generic Project Controls record updates (all can return `updateRecordById_().updated`). This is not proof that every edit/save form exhibited the live symptom. Focused API Dispatcher Regression passed **226/226** (run `51265346346`). Additional exact-head checks passed: Database Schema Regression (run `51265547823`), WP-SI01 Consolidated Source Regression (run `51265547735`), WP-SI02 Source Integrity Regression (run `51265429410`), Progress Log Lifecycle (run `51265559382`), Weekly Report Contract (run `51265559480`), Weekly Report Mutation Recovery (run `51265559349`), and Project Controls Registry Mutation Recovery (run `51265559311`). The exact API Dispatcher test head was `a2bff492985e76c11053bd0473e3b2b1e1ec38b0a`; later commits adjusted unrelated test fixtures. No blanket response-validator relaxation is approved. Preserve persistence/audit safeguards and keep the live runtime/version mismatch question open until retest.

**Live retest closure (2026-12-23):** User confirmed, “all good now,” following the isolated TEST deployment update and retest. The reported `DB_CONFIG is not defined` runtime error is therefore treated as resolved in the user's TEST environment. Mark LIVE-F117 **Closed — user-confirmed live retest**. This confirmation applies to the TEST environment only; it is not evidence of production deployment or production acceptance. No production deployment, merge, or database change is implied.

## Cross-form response serialization correction — source/test verification in progress

**Source commit:** `be1550ca03a09f8239e8af09047aebb07dfbef66`  
**Focused test commits:** `bb6d5722b4585cea9749e9f645cda58ec4ebe541` (initial fixture) and `22a4f210149076bac9d325bb3c13eb44522522e7` (corrected test fixture).

### Confirmed source-level inconsistency
- `getTableRecords_()` and `findRecordRowById_()` convert spreadsheet `Date` cells to `yyyy-MM-dd` strings.
- `updateRecordById_()` returns raw `getValues()` cells in both `previous` and `updated`, leaving date cells as `Date` objects.
- API mutations returning those raw `updated` objects include Project update, User update, leaf Activity progress update, childless Module progress update, Gantt Task quick update, and generic Project Controls record update.
- All dashboard RPC calls pass through `Security.gs:apiDispatch()`, making that boundary the smallest common correction point.

### Correction
`apiDispatch()` now applies `serializeApiResponseForClient_()` to every API result. It recursively normalizes Date values using the active Apps Script timezone and the same `yyyy-MM-dd` format used by existing database read helpers; omits undefined/function object properties; maps undefined array elements to null; and rejects circular response objects with an explicit error. It does not weaken the frontend's success/identity/Project-scope validation and does not change database writes or audit records.

### Verification
Added API dispatcher regression coverage for nested Date values in a mutation response, preservation of JSON-safe values, and circular-reference rejection. Exact-head workflow runs for commit `22a4f210149076bac9d325bb3c13eb44522522e7` were observed queued/in progress at documentation time; final outcomes must be appended before claiming CI pass.

### Remaining live confirmation
This source correction is not deployed by this work. After the owner synchronizes the exact tested branch source to the isolated Apps Script test project, retest Project Register and representative other edit/save forms. Confirm UI success, persisted record values and corresponding Audit_Logs entries. If the original “no structured server response” alert persists, collect sanitized Apps Script execution details and compare live `apiDispatch` / endpoint source against the branch; do not retry writes solely because of a warning.


### Automated regression outcome — 2026-12-23

**Source correction:** `SOURCE_CODE/Security.gs` commit `424e63bcb0969eb9fa9dc22d7daf0e593cba4294` (the shared response serializer at the `apiDispatch()` boundary).

**Focused API contract:** `tests/api_dispatch_contract.test.js` passed **226/226** on test head `a2bff492985e76c11053bd0473e3b2b1e1ec38b0a` (run `51265346346`). Tests cover dispatcher return preservation, nested spreadsheet Date normalization, JSON-safe values, and circular-result rejection.

**Additional exact-head regression outcomes:** latest relevant head `9c609c0d213fb4eef1a3262c725f1cb121bbc33b`:
- Database Schema Regression — passed (run `51265547823`).
- WP-SI01 Consolidated Source Regression — passed (run `51265547735`).
- Progress Log Lifecycle Governance Regression — passed (run `51265559382`).
- Weekly Report Contract Regression — passed (run `51265559480`).
- Weekly Report Mutation Recovery Regression — passed (run `51265559349`).
- Project Controls Registry Mutation Recovery Regression — passed (run `51265559311`).
- WP-SI02 Source Integrity Regression — passed (run `51265429410`).

The first test attempts exposed stale fixtures (cross-realm object comparison, missing User-edit helper stub, and old database-management UI labels), which were corrected in test-only commits. These failures were not production-source regressions. All listed final checks passed. No deployment or live Google Sheets operation was performed.

**LIVE-F113 disposition:** source/test correction complete; awaiting isolated Apps Script live retest. If the same alert occurs after syncing this exact source, investigate whether the live deployment is stale or whether a separate API/runtime path is returning a missing result. Confirm that the UI now reports success while the record and audit remain correct.



## LIVE-F117 — Project Controls registry create/edit confirmation uses an undefined identity field

**Reported:** 2026-12-23 (Milestones and Deliverables)
**Scope:** Project Controls registry entry forms: Milestones, Deliverables, Permits, Risks, Issues, Repository, and Approvals.

### Confirmed source findings
- All seven registry tabs use the shared `submitControlsRegistryForm()` handler.
- The frontend `REGISTRY_SCHEMAS` definitions for all seven tabs omit `idCol`.
- The backend `CONTROLS_REGISTRY_CONFIG` correctly defines each identity field: `Milestone_ID`, `Deliverable_ID`, `Permit_ID`, `Risk_ID`, `Issue_ID`, `Repository_ID`, and `Approval_ID`.
- `apiGetProjectControlRegistry()` returns the configured field as `idCol`; `openControlsRegistryModule()` stores it as `APP_STATE.registryState.idCol`.
- The shared save handler incorrectly uses `schema.idCol` for edit payload construction, success confirmation, and failure-message construction. Because it is undefined for every registry, create responses can be falsely reported as missing the identity field after the backend has inserted the row and written its create audit event. On edit, the handler can add an `undefined` property to the payload; backend allowlist validation should reject that unsupported field before updating the row. These are source-path conclusions; the user's specific Deliverables attempt has not been reconciled against live rows/Audit_Logs.
- The existing backend create path returns `{ success: true, record: cleanRecord }` only after insert and audit steps complete. The update path returns its updated record after update and audit steps.

### Other entry-form inventory checked
- Project Register, Module, Activity, Task, Daily Progress Log, Weekly Report, Procurement, and Financial save confirmations use explicit identity fields in the shared validator call (Project_ID, Main_WBS_ID, Sub_WBS_ID, Activity_ID, Log_ID, Report_ID, Procurement_ID, Financial_ID respectively). No matching undefined-identity reference was found in those shared-validator call sites.
- This is a targeted source inventory of the save forms and validator call sites; it is not a claim that every custom-handler tab or every server mutation contract has completed independent live verification.
- The prior API dispatcher Date/response serialization correction remains a separate, shared RPC-boundary safeguard. It does not repair the registry handler's undefined identity-field reference.

### Safety and status
- No application source code, test, schema, or live Google Sheets data was changed during this investigation.
- No live Deliverables/Milestones row or Audit_Logs entry was read. Do not retry either reported save until the original register and Audit_Logs are checked.
- Recommended narrow correction: read and validate `APP_STATE.registryState.idCol` once at the start of `submitControlsRegistryForm()`; use it consistently for edit payload identity, response confirmation, and failure diagnostics; abort before dispatch if it is blank. Add regression tests for all seven registry configurations, create confirmation, edit payload identity, matching update response, and missing identity configuration.
- Next status: investigation confirmed; fix and focused regression tests not yet applied. No merge, deployment, or live mutation.



## LIVE-F117 — implementation update (2026-12-23)

**Source correction committed:** `SOURCE_CODE/index.html` now obtains the registry identity field from the server-populated `APP_STATE.registryState.idCol`, validates it before dispatch, and uses that field for edit payload identity, success confirmation, and failure diagnostics. If the field is missing, the handler displays a configuration error and returns before making the save RPC. This removes the undefined payload property and the false-negative identity confirmation while preserving the backend API, field allowlist, audit/persistence logic, and strict identity/project-scope confirmation.

**Regression coverage added:** `tests/wp_si07_frontend_api_alignment.test.js` updates the existing F05 caller contract and adds a focused assertion for all seven backend registry identity mappings plus the guarded shared handler contract (create/edit identity, confirmation, and missing-field abort).

Commits: source `783344a48589201e238b30c3dd535a6fed8cc71c`; test `2c411111687ccee4371e59b4ad775a9ada9423e5`.

**Verification status:** Source/test edits are committed. No local Node test execution was available in this connector session. A commit-specific Actions lookup returned no workflow runs at the time checked; therefore CI is pending/unverified, not passed. The focused test must be run and exact-head workflow results checked before declaring source verification complete. No live Google Sheets row or Audit_Logs reconciliation was performed. Do not retry the user's prior Milestones/Deliverables save until read-only reconciliation is completed. No merge or deployment.


### Verification update after fixture correction (2026-12-23)
- WP-SI02 Source Integrity Regression on source commit `783344a48589201e238b30c3dd535a6fed8cc71c`: passed.
- Project Controls Registry Mutation Recovery Regression on the same source commit: passed; all 11 tests passed, including backend create/update/delete recovery and mutation confirmation diagnostics.
- API Dispatcher Contract Regression on test commit `2c411111687ccee4371e59b4ad775a9ada9423e5`: failed 1 of 233 tests. The sole failure was existing F98 test fixture `Controls Registry save remains bound...` because the fixture omitted the now-required `registryState.idCol` and still defined `schema.idCol`. The fixture was corrected in commit `2009c150b63492cdee83ddf8b0dfbbaada22d871` to model the server-provided identity contract. A new Actions run for that corrective commit was not returned by the commit-specific lookup, so the rerun is still unverified. The other 232 tests in that run passed.
- Separate workflows on source commit also showed existing failures in WBS Leaf, WBS Consumer Parity, WP-SI01 Consolidated, and API Dispatcher. These are outside this targeted correction; do not claim overall branch CI green. The previously known WBS Leaf/consumer parity assertion drift remains outside this fix.
- The source-level correction is therefore supported by passing WP-SI02 and registry server recovery suites, but the full frontend regression suite still needs rerun against the fixture-correction commit. No live Google Sheets or browser acceptance has been performed.



### Exact-head CI outcome — LIVE-F117 (2026-12-23)

The stale F98 fixture was corrected in commit `2009c150b63492cdee83ddf8b0dfbbaada22d871`. Exact-head push workflows for that commit completed successfully:
- API Dispatcher Contract Regression — run `51281719825`, run #612, `success`.
- Progress Log Lifecycle Governance Regression — run `51281719886`, run #3791, `success`.

Additional focused evidence remains: WP-SI02 Source Integrity Regression passed on source commit `783344a48589201e238b30c3dd535a6fed8cc71c`; Project Controls Registry Mutation Recovery passed 11/11 on the same source commit. The initial 1/233 API Dispatcher result on test commit `2c411111687ccee4371e59b4ad775a9ada9423e5` was due solely to the pre-existing F98 fixture omitting `registryState.idCol`; the corrected fixture now reflects the server-provided identity contract.

**Current disposition:** LIVE-F117 source correction and focused automated verification complete. Live acceptance remains blocked pending read-only reconciliation of the user's original Milestones and Deliverables attempts. No register row or `Audit_Logs` entry has been inspected; persistence for those particular attempts is unknown. Do not retry either save until reconciliation. No live data was changed, no deployment or merge occurred, and PR #109 remains draft/open/unmerged. These workflow results do not imply that the entire branch CI is green.


### Exact-head CI outcome — LIVE-F117 (2026-12-23)

The stale F98 fixture was corrected in commit `2009c150b63492cdee83ddf8b0dfbbaada22d871`. Exact-head push workflows for that commit completed successfully:
- API Dispatcher Contract Regression — run `51281719825`, run #612, `success`.
- Progress Log Lifecycle Governance Regression — run `51281719886`, run #3791, `success`.

Additional focused evidence remains: WP-SI02 Source Integrity Regression passed on source commit `783344a48589201e238b30c3dd535a6fed8cc71c`; Project Controls Registry Mutation Recovery passed 11/11 on the same source commit. The initial 1/233 API Dispatcher result on test commit `2c411111687ccee4371e59b4ad775a9ada9423e5` was due solely to the pre-existing F98 fixture omitting `registryState.idCol`; the corrected fixture now reflects the server-provided identity contract.

**Current disposition:** LIVE-F117 source correction and focused automated verification complete. Live acceptance remains blocked pending read-only reconciliation of the user's original Milestones and Deliverables attempts. No register row or `Audit_Logs` entry has been inspected; persistence for those particular attempts is unknown. Do not retry either save until reconciliation. No live data was changed, no deployment or merge occurred, and PR #109 remains draft/open/unmerged. These workflow results do not imply that the entire branch CI is green.


### Owner-supplied Audit_Logs evidence — LIVE-F117 (2026-12-23)


## LIVE-F117 — owner-supplied Audit_Logs evidence update (2026-12-23)

The owner supplied five live Audit_Logs entries for Project PRJ-BSCS:
- AUD-00147 (15:48:16): CREATE_MILESTONES / MLS-0002 — Offshore Completion Ceremony, Module MOD-006.
- AUD-00148 (15:53:17): CREATE_DELIVERABLES / DEL-0004 — initial TESTING record, Module MOD-001 / Activity ACT-028.
- AUD-00149 (15:55:43): DELETE_DELIVERABLES / DEL-0001 — Marine Survey Deliverables record, Module MOD-002.
- AUD-00150 (15:55:58): DELETE_DELIVERABLES / DEL-0004 — deletion of the initial TESTING record.
- AUD-00151 (15:58:14): CREATE_DELIVERABLES / DEL-0004 — replacement Marine Survey and Engineering Design Final Deliverable Package, Module MOD-002 / Activity ACT-036.

This owner-supplied evidence supersedes earlier statements that no relevant Audit_Logs entries had been inspected. The initial MLS-0002 and DEL-0004 create operations are audit-confirmed. DEL-0004 was subsequently deleted and recreated under the same ID with materially different details; the replacement payload in AUD-00151, not the deleted TESTING payload in AUD-00148, is the latest supplied create evidence. DEL-0001 deletion is also logged, but whether it was intentional is not established.

Audit entries confirm logged operations; they do not independently prove current register-tab contents. Required read-only reconciliation: inspect the current Milestones row MLS-0002 and Deliverables row DEL-0004; verify DEL-0001 is absent and ask the owner whether that deletion was intentional. Do not retry/recreate MLS-0002 or DEL-0004, and do not repeat the DEL-0001 deletion. After row reconciliation, controlled create/edit retesting may proceed only in an isolated Apps Script test project using the corrected branch source.

LIVE-F117 source correction and focused automated verification remain complete as previously recorded. Current row reconciliation and isolated live retest remain pending. No source, test, schema, or live data was changed by this evidence update. No merge, deployment, or production mutation. Do not claim all branch CI is green; retain the existing branch and zero-budget constraints.



### Tooling workflow — manual Apps Script test-source push (2026-12-23)

A manual-only GitHub Actions workflow was added at `.github/workflows/appsscript-test-source-push.yml`. It exists on the modernization branch and, with the owner's explicit approval, an identical workflow-only copy now exists on default branch `main` to enable the GitHub web Actions launcher. Main commit: `655d56dd6f2e5e5cca66b296513a73f5656d610c`; file content/blob was verified identical to the modernization-branch file. No application source or modernization branch merge was added to `main`.

The job runs only for selected ref `pms-modernization/workspace-actions-and-compact-forms`, checks out that branch, and pushes to the isolated Apps Script test project selected by secret `GAS_TEST_SCRIPT_ID`; authentication uses `GAS_CLASPRC_JSON`. It preserves the target's existing manifest and does not deploy, create a web-app version, or perform spreadsheet/database migrations. User must configure both repository Actions secrets before execution and select the modernization branch in the Actions branch dropdown. The workflow has not yet been executed; no source push or live runtime acceptance is recorded.


## Apps Script test-push workflow correction — 2026-12-23

- First manual run failed at `clasp push --force` with `Conflicting files found`. Authentication, target-project pull, manifest retrieval, and source staging completed; no successful source push or deployment was reported.
- Corrected `.github/workflows/appsscript-test-source-push.yml` on this modernization branch (commit `1ec1b958e43e0f2600e1df5a7f791a1f9d72fed6`). The workflow now removes pulled local source representations from the temporary staging directory, converts repository `.gs` files to clasp's local `.js` representation, overlays repository HTML, checks required files and source/staging file counts, then pushes the repository source as the complete application source set.
- The target manifest is retained and hash-checked. The workflow remains restricted to the isolated TEST Apps Script Script ID secret; it does not create a version or deploy a web app and does not run database migrations.
- Pending: rerun the workflow from `pms-modernization/workspace-actions-and-compact-forms`; inspect the complete log and confirm the push result. Until a successful run is observed, do not claim that Apps Script source has been updated. No production project or Google Sheets data was intentionally modified.


## Apps Script test-source push — successful run — 2026-12-23

- Manual GitHub Actions run #2 completed successfully: run ID `51288678475`, head commit `0b7442760b58b3281d69f4598abbfa97719b840b`, branch `pms-modernization/workspace-actions-and-compact-forms`.
- GitHub job inspection confirms all steps succeeded, including target project pull, source replacement/staging, and `clasp push --force` to the isolated TEST Apps Script project.
- This confirms the source push command completed successfully for the configured TEST Script ID. It does not constitute Apps Script runtime/browser acceptance, Google Sheets integration testing, or a web-app deployment.
- The workflow preserves the pulled `appsscript.json` manifest and does not create a version/deploy or run database migrations. Production project and production spreadsheet remain outside this workflow's target.
- Follow-up: perform controlled functional verification in the isolated test project; retain live production acceptance for the separately agreed final stage.


## 2026-12-23 — LIVE-F118 Client role export and workload scope hardening

**Owner request:** investigate Client role backend and frontend permissions. Static review confirmed the Client role is intended to be read-only across the project workspace, excluding Procurement & Logistics and Financial Monitoring, with no import/export grant under its server-side permission ceiling.

**Confirmed concerns and corrections:**
- The project module report endpoint previously authorized `view` but did not separately authorize `export`. It now requires both for the requested module. Project Progress reports continue to require WBS/Schedule view permission because the response includes derived project progress.
- Frontend module report and Project Overview export controls now follow the effective `permissions[module].export` grant; handlers also re-check that grant before opening a report. This is UI control only; backend authorization remains authoritative for server-generated report data.
- Team Workload resource roll-up previously aggregated across every project assigned to the account. For Client role only, the roll-up is now limited to the currently selected project; existing non-Client multi-project roll-up behavior is unchanged. Project assignments returned by the endpoint remain scoped to the active project.

**Regression coverage:** added tests in `tests/wp_si07_frontend_api_alignment.test.js` for report export authorization, Client workload roll-up scoping, and frontend export permission gating. Exact final source/test head: `57363e3e9998a359e2c6b3990053135f6f38a87c`. API Dispatcher Contract Regression passed (run `51298210667`); Progress Log Lifecycle Governance Regression passed (run `51298210440`). Additional workflows triggered by the source changes passed on intermediate source head `931fd24c3265b0d6cdf05e9dfaf7ed908b80f9f6`: WP-SI02 Source Integrity, WP-SI01 Consolidated Source, Composite Permission, Project Progress and Client Presentation Security, Progress Reporting Output Security, Database Schema, Database Import Preflight, WBS Leaf, WBS Consumer Parity, Dependency and Archive Recovery, and Project Controls Registry Mutation Recovery. These automated checks are source-level evidence only.

**Open policy decision (not changed):** Project Overview includes risks/issues and Weekly Report narrative fields such as management-attention requirements, concerns and next steps. Client currently has view grants for those modules. No field-level redaction was introduced because the intended Client disclosure policy for those fields has not yet been explicitly defined. Confirm whether those narrative fields are approved for external Client visibility before altering the data contract.

**Live acceptance:** pending. No TEST Apps Script source push, deployment update, production deployment, merge, Role_Permissions sheet edit, database mutation, or live Client-account test was performed. PR #109 remains open/draft/unmerged. Next: sync exact tested source to isolated TEST Apps Script project and verify Client cannot generate module/overview exports, cannot see cross-project workload roll-up, cannot access procurement/finance/admin/import-export/audit pages, cannot mutate records, and cannot access unassigned Project IDs. Also verify authorized view pages still load normally.


## LIVE-F119 — Client project-only interface (2026-12-23)

**Status: Implemented in source; automated verification and isolated TEST live acceptance pending.** Client UI must hide Portfolio Dashboard, Project Register, Users & Permissions, Team Workload, Procurement & Logistics and Financial Monitoring; show a project-selection landing view at login; open only the selected assigned project's allowed workspace; remove Client Deck; and suppress Add Module, Add Activity and Add Task. The frontend retains the Portfolio `Can_View` grant only as the existing assigned-project list retrieval mechanism; no Portfolio page/navigation is exposed. WBS hierarchy/dependency display remains available read-only. Project-list failure clears stale dropdown options and selected-project navigation. Source: `SOURCE_CODE/index.html`; regression tests: `tests/wp_si07_frontend_api_alignment.test.js`. No live database mutation, Apps Script push, deployment, or merge. See matching dated entries in DEVELOPMENT_STATUS, SESSION_HANDOFF and NEXT_SESSION_CONTINUATION_PROMPT.

### LIVE-F119 direct-route hardening and exact-head CI update — 2026-12-23

A final UI authorization review tightened direct navigation as well as hiding menu entries: Client accounts are now denied direct UI switches to Project Register and Users & Permissions, and direct calls to `selectProjectTab()` reject Team Workload, Procurement & Logistics and Financial Monitoring even if a stale or broader page-access map were present. Role-navigation reconciliation also treats Register and Users as unavailable to Client and safely falls back to the selected project workspace or project-selection landing.

**Exact-head CI:** all 14 workflows triggered by source/test commit `f5e9c107b79f6ef0235df4134c007539a058650f` completed with conclusion `success`: API Dispatcher Contract (51306126303), Project Progress and Client Presentation Security (51306126137), Dependency and Archive Recovery (51306126259), Project Controls Registry Mutation Recovery (51306126095), WP-SI02 Source Integrity (51306126130), WBS Leaf (51306126222), Weekly Report Contract (51306126296), WP-SI01 Consolidated Source (51306126138), WBS Consumer Parity (51306126139), Database Import Preflight and Recovery (51306126205), Progress Log Lifecycle Governance (51306126116), Composite Permission (51306126114), Database Schema (51306126228), and Progress Reporting Output Security (51306126009). These are exact-head automated workflow results for the first Client-interface implementation commit; the follow-up direct-route hardening commit still requires its own CI.

**Still pending:** isolated TEST Apps Script source push and Client-account browser acceptance. No live source push, deployment, database mutation, merge or production action.


### LIVE-F119 final exact-head CI verification — 2026-12-23

The follow-up direct-route hardening commit `9fa82b18981efcefd0baedab3e5711894185f955` completed all 14 triggered GitHub Actions workflows successfully: API Dispatcher Contract (51306396413), Project Progress and Client Presentation Security (51306396579), Dependency and Archive Recovery (51306396365), Project Controls Registry Mutation Recovery (51306396598), WP-SI02 Source Integrity (51306396341), WBS Leaf (51306396328), Weekly Report Contract (51306396366), WP-SI01 Consolidated Source (51306396333), WBS Consumer Parity (51306396332), Database Import Preflight and Recovery (51306396334), Progress Log Lifecycle Governance (51306396389), Composite Permission (51306396387), Database Schema (51306396450), and Progress Reporting Output Security (51306396390). All conclusions were `success`.

**Source implementation and automated regression coverage are complete.** Isolated TEST Apps Script source push, deployment/version update, and Client browser/live acceptance have not been performed. The source remains on the existing modernization branch; PR #109 remains draft/open/unmerged. Do not report runtime or browser acceptance as passed until the owner completes those checks.


## LIVE-F120 — Client sidebar labels remain visible; specificity and parent-section correction (2026-12-23)

**Owner-reported defect:** after LIVE-F119, a Client account still displayed the sidebar heading "Portfolio Level" and/or Portfolio Dashboard, Project Register, Users & Permissions, Team Workload, Procurement & Logistics, and Financial Monitoring labels. This is a navigation-rendering defect; hiding page content and blocking direct routes did not fully remove the labels from the sidebar.

**Root cause confirmed by source inspection:**
- The "Portfolio Level" heading lived in a wrapper without its own Client-role visibility rule. Hiding its three child buttons did not hide the heading.
- The sidebar stylesheet defines `#sidebar .proj-tab { display: flex; }`. Its selector specificity can override the ordinary Tailwind `.hidden` rule, so role-hidden project tabs could remain rendered.

**Source correction:**
- Added `id="portfolio-nav-section"` to the complete Portfolio Level sidebar group and hide that parent group for Client accounts in `applyRoleNavigation_()`.
- Added a higher-specificity rule `#sidebar .nav-btn.hidden, #sidebar .proj-tab.hidden { display: none !important; }` so role-hidden sidebar controls remain hidden despite sidebar display styling.
- Existing page-access checks and direct-route denials remain in place. No permission rows, backend authorization, schema, database, or project assignments were changed.

**Changed files and commits:**
- `SOURCE_CODE/index.html`: source commit `879cc3824c95efed6aefcf9a862be39905d8fd47`.
- `tests/wp_si07_frontend_api_alignment.test.js`: regression assertions commit `f76d641cae3957e8abe7f17fd43a95b66e2517a5`.
- The regression test now asserts the Portfolio group wrapper, Client role parent-group hiding, and CSS specificity override.

**Automated verification:**
- All 14 workflows triggered by source commit `879cc3824c95efed6aefcf9a862be39905d8fd47` completed successfully (run IDs include API Dispatcher `51308060019`, Composite Permission `51308059971`, Project Progress/Client Presentation Security `51308060045`, and the remaining 11 source regression workflows).
- The two workflows triggered by test commit `f76d641cae3957e8abe7f17fd43a95b66e2517a5` were still running/queued at documentation time: API Dispatcher Contract `51308100402` and Progress Log Lifecycle Governance `51308100435`. Do not describe test-commit CI as complete until both are rechecked.

**Live status and boundary:** this is a source/automated-regression correction only. It has not been pushed to the isolated TEST Apps Script project, deployed, merged, or verified in a live Client browser. After exact-head test CI passes, sync the latest branch source to the isolated TEST project through the established TEST-only workflow, then verify the actual Client sidebar. PR #109 remains open/draft/unmerged; do not touch production or Google Sheets data.


## LIVE-F121 — PPCS login-first startup; suppress automatic Google-session bootstrap (2026-12-23)

**Owner-reported live behavior:** opening the web app showed the loading/dashboard state ("Signing In"), attempted Google-account/session verification automatically, and then returned to the PPCS login panel when that verification failed. This did not match the intended login-first user experience.

**Root cause confirmed in source:** the page-load tail called `initApp()` whenever the explicit-sign-out flag was absent, including when no PPCS session token existed. `initApp()` called `apiGetBootstrapData()`; without a PPCS token, `getCurrentUserContext_()` attempted to identify the visitor through `Session.getActiveUser().getEmail()`. The loading box was also initially visible, and the application shell was not in its logged-out state until JavaScript reached the end of the large page.

**Source correction on the existing modernization branch:**
- The document now starts in the logged-out visual state, so the PPCS login card is the first visible interface rather than the loading/dashboard shell.
- Added `initializePpcsStartup_()`: no PPCS token means show the PPCS login panel immediately and do not call bootstrap or attempt Google identity lookup; a stored PPCS token restores the shell and is validated through the existing bootstrap path.
- Explicit sign-out clears any stale PPCS token and leaves the login panel visible.
- A rejected/expired token is cleared on bootstrap rejection or transport failure before returning to login.
- Google Identity initialization still renders the Google sign-in button; no automatic `google.accounts.id.prompt()` was added. Google authentication remains user-initiated.

**Changed files and commits:**
- `SOURCE_CODE/index.html`: `5705045107837c14365c11c2a7de4a8e042b3dc1`.
- `tests/wp_si07_frontend_api_alignment.test.js`: `457c0a7fe6cb57239ce3096a9f9a6eff4607f0cf`.

**Regression coverage added:** unauthenticated first load does not invoke `initApp()`; existing PPCS token restores the shell; explicit sign-out clears stale token; invalid/expired token failure clears the token; Google Identity remains button-rendered without One Tap prompt.

**Scope and safety:** no server authentication logic, Google OAuth credential verification, user permissions, database schema/data, deployment configuration, TEST Apps Script project, or production deployment was changed. No deployment or live browser test has been performed. PR #109 remains open/draft/unmerged; zero-cost policy and branch isolation remain in force.

**Next verification:** inspect exact-head GitHub Actions results for the source and test commits. Once automated checks pass, sync only to the isolated TEST Apps Script project through the established workflow and test: (1) anonymous first load shows PPCS login immediately; (2) no Google verification starts until the Google button is clicked; (3) username/password login works; (4) Google sign-in works when explicitly selected; (5) valid PPCS session restores; (6) expired/invalid session returns to login. Do not touch production.


### LIVE-F121 verification addendum — fixture compatibility and exact-head regression results

The first API Dispatcher Contract run on source/test commits `5705045107837c14365c11c2a7de4a8e042b3dc1` / `457c0a7fe6cb57239ce3096a9f9a6eff4607f0cf` exposed one regression-test fixture issue: an existing stale-bootstrap test's mocked `sessionStorage` did not implement the newly used `removeItem()` method. The production logic was retained; the test fixture was corrected to model browser `sessionStorage` accurately in test commit `ddb7acb00e519cf9d20f7c320db59e3e7520c76a`.

**Corrected exact-head CI:** API Dispatcher Contract run `51319131918` — success; Progress Log Lifecycle Governance run `51319131938` — success. The other 13 source-triggered regression workflows for source commit `5705045107837c14365c11c2a7de4a8e042b3dc1` completed successfully. Thus the original API workflow failure was isolated to a test double, fixed, and rerun successfully; no production defect was identified by that failure.


### LIVE-F122 — Google account retry button wording

**User-reported UI refinement:** the login panel's secondary button label, “Retry signed-in Google account,” was unclear.

**Source review:** the control invokes `retryGoogleAuthentication_()`, which retries `apiGetSessionContext` for the browser's currently signed-in Google identity. It does not initiate the Google Identity sign-in flow; the separate Google-rendered button above it remains the explicit Google sign-in action.

**Correction:** changed only the secondary control's visible label to **“Retry Google account check”** so its wording matches its existing behavior. No authentication flow, API call, token handling, permission rule, or deployment setting was changed.

**Regression coverage:** added an assertion that the retry control retains its existing handler and API action while displaying the corrected label.

**Verification boundary:** source and test changes are committed to the existing modernization branch. Automated CI and TEST browser acceptance remain pending; no Apps Script push, deployment, or production change was performed.


### LIVE-F123 — Remove duplicate Google retry control

**User-approved UI decision:** retain one Google authentication action on the login panel and remove the separate retry button. The Google Identity-rendered control is the sole Google sign-in option; the username/password form remains unchanged.

**Source correction:** removed the secondary “Retry Google account check” button and its now-unreferenced `retryGoogleAuthentication_()` handler. The existing Google Identity `renderButton` initialization and its user-initiated authentication callback remain intact. No automatic Google prompt, API behavior, credential verification, permissions, or deployment settings were introduced or changed.

**Regression coverage:** replaced the prior retry-label assertion with checks that the login panel retains the Google Identity button container and renderer, contains no duplicate retry control/handler, and does not invoke One Tap automatically.

**Verification boundary:** committed to the existing modernization branch only. Automated CI is pending; no TEST Apps Script push, deployment, or production change was performed.


### LIVE-F123 correction — Restore button; change label only

**Correction to the previous implementation:** the user explicitly wanted the existing Google account control retained and its label changed to **“Continue with Google”**. Removing the control and its handler was incorrect.

**Final source change:** restored the secondary login control and its original `retryGoogleAuthentication_()` handler, with only the visible label changed to “Continue with Google”. The handler's existing `apiGetSessionContext` behavior is preserved. The separate Google Identity-rendered button and all other login/authentication behavior remain unchanged.

**Regression coverage:** updated the frontend test to require the retained control, exact requested label, original session-context handler, and Google Identity renderer.

**Verification boundary:** source and test are committed to the existing modernization branch. CI pending. No TEST Apps Script push or production deployment was performed.


### WP-UX — Project Overview KPI drill-downs

**User-requested feature:** Project Overview record-based KPI cards now open a right-side drill-down panel instead of acting as static summaries.

**KPI scope:** Pending Deliverables, Open Risks, Open Issues, Open Approvals, and Milestones Achieved. Progress, earned project weight, and Project Status remain non-list summary indicators.

**Panel behavior:** Shows the selected project's matching records with available reference/ID, description/title, status, owner, and relevant date. Each row offers **View details**, which opens the existing read-only record details modal. Empty results display an explicit no-matching-records message. The drawer closes on backdrop/close controls and is guarded against showing stale data after the selected project changes.

**Status consistency:** Deliverables exclude approved/closed/completed; risks exclude closed/resolved/accepted; issues exclude closed/resolved; approvals exclude approved/approved-with-comments/approved-with-conditions/rejected. Milestones show all active project milestones so achieved, ongoing, and delayed records can be inspected.

**Authorization and data integrity:** Approval records are returned only when the caller is an administrator or has explicit `Approvals.view` permission; otherwise the KPI remains unavailable/disabled and no approval detail records are sent. Approval counts now use the same active, non-archived project-scoped records as the drill-down. Milestone and approval records omit internal sheet row indexes. No schema, sheet data, credentials, deployment settings, or production resources were changed.

**Regression coverage:** Added checks for all five clickable KPI cards, drawer and record-detail behavior, project scoping, approval-view authorization, response contract validation, and status filtering for each list.

**Verification boundary:** Source, tests, and tracking updates are committed to the existing modernization branch. CI and TEST browser acceptance are pending. No TEST Apps Script push or production deployment was performed.


**CI verification update:** The first API Dispatcher run exposed two test-fixture/assertion issues (the existing Project Overview response fixture lacked the newly required milestone/nullable-approval fields, and the approval button is rendered conditionally in the template). Both test-only issues were corrected; no runtime source rollback was required. The exact source/test head `39ec546674439206ec60a7ce4a830a52f4b2539c` then passed API Dispatcher Contract Regression and Progress Log Lifecycle Governance Regression. The API Dispatcher log confirms **248 tests passed, 0 failed**, including all three new KPI drill-down tests. TEST Apps Script/browser verification remains pending; no TEST push or deployment was performed.


### LIVE-F124 — Exception & Escalation Workflow response rejected

**User symptom:** “Escalation response is incomplete or malformed. Refresh the Escalations view before relying on these records.”

**Diagnosis:** Confirmed frontend/backend response-contract mismatch. The backend's schedule-overdue candidate object omitted required scopeType, causing isConfirmedEscalationsResponse_() to reject the whole response whenever at least one overdue schedule item was suggested. The warning alone did not prove stored escalation rows were corrupt.

**Fix:** Added explicit scopeType: 'PROJECT', normalized projectId and projectIds, and string-safe title/notes to the schedule candidate projection in SOURCE_CODE/Code.gs.

**Regression test:** F89 added in tests/wp_si07_frontend_api_alignment.test.js; validates acceptance of a complete schedule candidate and rejection when required scope is omitted.

**Commits:** 97436f04e104e9c4d74306df0b02fff67ccfd681 (source); 6c2505737a415184c4545fface74ac659a3add25 (test).

**Status:** Source correction committed; exact-head CI and live TEST/browser retest pending. No live spreadsheet records or schema changed; no TEST push or production deployment performed.
