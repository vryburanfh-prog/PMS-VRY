## 2026-12-23 — LIVE-F117 DB_CONFIG initialization-order hardening

The reported Apps Script runtime error `ReferenceError: DB_CONFIG is not defined` points to the top-level `CONTROLS_REGISTRY_CONFIG` initializer in `SOURCE_CODE/Code.gs`, which eagerly dereferenced `DB_CONFIG.TABS.*` from `Database.gs` while project files were initializing. Replaced that top-level object with `getControlsRegistryConfig_()`, which resolves the same seven registry tab mappings only when a registry API is invoked. Updated the Project Controls mutation test harness to provide the real DB_CONFIG contract and added a regression test for all seven mappings. This is an initialization-order hardening change only: no tab names, identifiers, permissions, validation, mutation/audit behavior, schema, or records changed. It does not prove the currently opened `/exec` deployment is updated; Apps Script deployments are versioned separately from a source push. Automated tests and exact-head workflow results must be recorded before source-level closure. No deployment, merge, production action, or database mutation was performed. Owner retest remains required on the isolated TEST deployment after its deployment version is intentionally updated.

# PMS-VRY Live Testing Defect Register

**Programme:** PMS-VRY Comprehensive Modernization Programme  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Tracking started:** 2026-12-23  
**Scope:** Owner-reported live/browser/runtime defects and their source-level investigation, fixes, regression evidence, live retest and closure.

This register is the authoritative running record for defects reported during the user-led live testing phase. A source/mock fix is not considered live-accepted until the user retests it in the controlled test environment. Never retry an operation whose write outcome is reported as unknown until the target record and relevant audit evidence have been inspected.

## Defect Register

| ID | Module | Summary | Status | Severity |
|---|---|---|---|---|
| LIVE-F112 | User and Permission | Editing a username/password user is blocked by the Email field being required; the operator cannot save or exit normally. | Investigation — live retest needed | High |
| LIVE-F113 | Project Register / shared mutation RPC | Project update and Audit_Logs persist, but frontend reports “no structured server response”; shared API response serialization hazard corrected. | Source fix + automated regression passed; awaiting isolated live retest | High |
| LIVE-F114 | Project Progress / Daily Progress Logs / WBS and Schedule | No Delete action for submitted daily progress logs; linked log rows block permanent deletion of Task, Activity or Module. | Source fix + automated regression passed; awaiting isolated live retest | High |
| LIVE-F115 | Global application dialogs / all modules | Native browser confirm()/prompt() still displayed Apps Script embedded-page origin despite branded SYSTEM NOTIFICATION alert. | Source fix + automated regression passed; awaiting isolated live retest | Medium |
| LIVE-F116 | WBS and Schedule / permanent deletion | Generic hard-delete guard does not identify the exact child Activities, Tasks, Progress Logs or schedule Dependencies preventing deletion. | Source fix + automated regression passed; awaiting isolated live retest | Medium |

---

## LIVE-F116 — Identify exact records blocking WBS permanent deletion

**Reported:** 2026-12-23  
**Module:** WBS and Schedule — Module, Activity and Task permanent deletion  
**User example:** Attempting to delete Module `MOD-021` in Project `PRJ-BSCS` returned a generic child-record / Progress Log history message without identifying the blocker.

### Investigation findings
The server-side hard-delete guard was correctly protecting linked WBS records, Progress Log history and Task schedule dependencies, but it only returned a generic error. It checked:
- Module: child Activities, child Tasks and Progress Log references.
- Activity: child Tasks and Progress Log references.
- Task: Progress Log references and predecessor/successor schedule Dependencies.

The UI then presented every server failure as an uncertain deletion outcome. For this deterministic guard, the server rejects before any delete write, so the “outcome may be unknown” wording was misleading.

### Source correction
- Added project-scoped, read-only blocker diagnostics in `SOURCE_CODE/Code.gs`.
- The diagnostic identifies the blocker category, record type, exact record ID and available descriptive context (name, log date/status, dependency direction/type).
- Module diagnostics include linked child Activities, Tasks and Progress Logs attached directly or through the child hierarchy.
- Activity diagnostics include child Tasks and Progress Logs attached to the Activity or its Tasks.
- Task diagnostics identify Progress Logs and schedule Dependency IDs, including whether the Task is the predecessor or successor and the linked Task ID.
- Displays category counts and up to 12 specific records; if more exist, it states how many additional blockers remain.
- Every lookup is scoped to the selected Project_ID. Other projects' rows are excluded.
- The diagnostic is read-only and never cascades, deletes, archives or modifies blockers.
- The UI recognizes the explicit `WBS_DELETE_BLOCKED` guard marker and reports that no deletion was performed, followed by the exact blockers. It does not label this deterministic rejection as an unknown outcome.
- Existing hard-delete safeguards, permissions, audit behavior and archive alternative remain unchanged.

### Automated verification
Final source/test head: `bcac5dcad6bbe2c4a1447357b9a46a0b8013fdc1`.
- API Dispatcher Contract Regression passed **232/232** (run `51273557126`).
- Progress Log Lifecycle Governance Regression passed (run `51273557150`).
- WBS Leaf Regression passed (run `51273419956`).
- WBS Consumer Parity Regression passed (run `51273421780`).
- Added tests cover Module child Activity/Task/Progress Log details, Activity child Task and Progress Log details, Task Progress Log and Dependency details, and project scoping.
- An initial test run exposed a missing injected helper in the existing isolated WBS delete test harness and a VM separator typo in the new tests; both test harness issues were corrected. The final relevant workflows passed.

### Live acceptance
After syncing the exact branch source to the isolated Apps Script test project:
1. Retry deletion of a disposable Module with known Activity/Task/Progress Log references and verify the notification lists the actual IDs and available names/status.
2. Verify the message says no deletion was performed and recommends Archive.
3. Verify blockers belonging to another Project are not shown.
4. Verify Activity deletion lists child Tasks and linked Progress Logs.
5. Verify Task deletion lists Progress Log IDs and Dependency IDs/direction.
6. Verify a record with no blockers can still be deleted under existing permission and audit controls.

**Disposition:** source/test correction complete; awaiting isolated live retest. No live database mutation or Apps Script deployment was performed.

---

## LIVE-F115 — Replace remaining native browser confirmation and input prompts throughout PMS-VRY

**Reported:** 2026-12-23  
**Module:** Global frontend interaction layer — all modules using confirmation or text-entry dialogs  
**User observation:** The Apps Script embedded-page origin remained visible on a prompt/confirmation after ordinary alert messages had been modernized to SYSTEM NOTIFICATION.

### Investigation findings
A complete executable-source scan of `SOURCE_CODE/index.html` found native `confirm()` and `prompt()` call sites beyond the recently added Progress Log Delete workflow. They affected WBS archive/permanent delete, baseline capture, Project archive/restore recovery, Project Controls Registry delete, Daily Progress Log delete/review, Weekly Report delete/void, Team Workload delete, Procurement delete, Financial delete, database schema repair/restore/migration/Start Fresh, PMO digest dispatch reconciliation, password reset, user-account deletion and user activation/deactivation. This was a shared frontend pattern, not a separate system dialog.

### Bounded correction
- Added a shared in-app **SYSTEM CONFIRMATION** dialog with Cancel and Continue controls.
- Added a shared in-app **SYSTEM INPUT** dialog with a text field, Cancel and Submit controls; temporary password entry uses a password-type field.
- Preserved cancellation semantics (`null` for cancelled input and `false` for cancelled confirmation), default input values, exact typed confirmation checks, and all existing server-side safeguards.
- Converted every affected caller to await the in-app dialog, including asynchronous recovery callbacks. This covers all executable `confirm()` and `prompt()` occurrences in `SOURCE_CODE/index.html`; ordinary `alert()` continues to route to SYSTEM NOTIFICATION.
- The interaction dialog uses safe text rendering, accessible dialog labels, keyboard Escape cancellation, focus placement/restoration, responsive styling and dark-theme support.
- No API, data schema, permission, transaction or backend business rule was changed. No confirmation requirement was removed or weakened.

### Automated verification
Final source/test head: `80e2e29584688041f706da70e370af64c6aee35e`.
- API Dispatcher Contract Regression passed **230/230** (run `51271384444`).
- Progress Log Lifecycle Governance Regression passed (run `51271384392`).
- Full inline JavaScript syntax validation passed for all four inline script blocks in `SOURCE_CODE/index.html`.
- An initial test-only pass exposed legacy tests that still injected synchronous `confirm/prompt` fixtures; the test adapter was updated to await the new async dialog API while preserving the existing fixture behavior. The final exact-head run passed.
- Source file: `SOURCE_CODE/index.html`; tests: `tests/wp_si07_frontend_api_alignment.test.js`.

### Live acceptance / operator guidance
After syncing the exact branch source to the isolated Apps Script test project:
1. Exercise one ordinary alert and confirm it displays SYSTEM NOTIFICATION.
2. Exercise a confirm flow (for example WBS archive or Daily Progress Log approval) and verify the branded SYSTEM CONFIRMATION with Cancel/Continue.
3. Exercise a reason-entry flow (for example WBS archive or Project archive) and verify SYSTEM INPUT, default value, Cancel and Submit.
4. Test cancellation on both dialogs and verify no mutation API is called.
5. Test typed destructive confirmations and ensure exact phrase/ID validation still blocks mismatches.
6. Reset a disposable test user's password only if authorized and verify the input is masked; do not use a real user's password.
7. Confirm no dialog displays the long `script.googleusercontent.com` embedded-page origin.

**Disposition:** source/test correction complete; awaiting isolated live retest. No Apps Script deployment, live user mutation, database operation or production action was performed.

---

## LIVE-F114 — Delete unreviewed Daily Progress Logs so WBS cleanup is not unnecessarily blocked

**Reported:** 2026-12-23  
**Module:** Project Progress → Daily Progress Logs; WBS and Schedule → Module / Activity / Task  
**User observation:** A submitted Daily Progress Log has no Delete action. Because WBS deletion checks treat any linked Progress_Updates row as a retained reference, the corresponding Task, Activity or Module cannot be permanently deleted.

### Confirmed source behavior
- `renderDailyLogsTable()` exposed View/Edit/Approve/Reject actions but no Delete action.
- `apiDeleteWbsRecordLocked_()` deliberately blocks permanent deletion whenever a Progress_Updates row references the Module, Activity or Task. This protects historical evidence from becoming orphaned.
- Progress Logs are editable only while Submitted; Approved and Rejected logs are immutable. Applied progress is separately recorded by `APPLY_PROGRESS_LOG` audit events.
- WBS archive/restore already exists and retains the WBS row in the database; it remains the appropriate option when reviewed progress history must be preserved.

### Bounded correction
Added a Delete action for unreviewed **Submitted** Progress Logs only:
- Privileged project roles must hold Progress delete permission; Project Team Members may delete only their own Submitted logs using their existing Progress edit permission.
- Server checks revalidate Project ownership, current status, permission, submitter ownership for team members, and absence of an `APPLY_PROGRESS_LOG` audit event.
- Approved, Rejected, or already-applied logs cannot be deleted; the UI does not offer Delete for reviewed logs.
- Deletion records the full prior log in `Audit_Logs` as `DELETE_PROGRESS_LOG`. If deletion/audit does not complete cleanly, a partial-failure audit is attempted and the caller is told to inspect both Progress_Updates and Audit_Logs before retrying.
- No cascade deletion, schema change, or weakening of WBS dependency checks was introduced.

### Automated verification
Final tested head: `4cbbd125c3c8bd63cb18be7bdc15f684f3559c09`.
- Progress Log Lifecycle Governance Regression passed **28/28** (push run `51268526796`; pull_request run `51268536582`).
- Weekly Report Contract Regression passed (run `51268536685`).
- Weekly Report Mutation Recovery Regression passed (run `51268536467`).
- Project Controls Registry Mutation Recovery Regression passed (run `51268536491`).
- An earlier run failed one test-only assertion because it expected the pre-owner-scoped permission expression; the assertion was corrected and the exact-head rerun passed. No product-code failure remained.
- Source files: `SOURCE_CODE/Code.gs`, `SOURCE_CODE/Security.gs`, `SOURCE_CODE/index.html`; regression file: `tests/progress_log_lifecycle.test.js`.

### Live acceptance / operator guidance
After syncing the exact tested branch source to the isolated Apps Script test project:
1. Submit a disposable Daily Progress Log and verify Delete is available to an authorized user.
2. Delete that Submitted log; verify the row is removed from Progress_Updates and a `DELETE_PROGRESS_LOG` entry contains the prior values in Audit_Logs.
3. Confirm the corresponding WBS item can then be permanently deleted only if it has no other child records, progress logs, or schedule dependencies.
4. Confirm a Project Team Member can delete only their own Submitted log.
5. Confirm Approved/Rejected logs have no Delete action and the server rejects a direct delete attempt. Use Archive for WBS items whose reviewed history must remain.
6. Confirm the original WBS deletion guard still blocks hard deletion while any retained log or dependency references the item.

**Disposition:** source/test correction complete; awaiting isolated live retest. No Apps Script deployment or live database operation was performed.

---

## LIVE-F112 — Username/password user edit incorrectly requires Email

**Reported:** 2026-12-23  
**Module:** User and Permission → Edit User  
**User observation:** When editing a user account that authenticates with username and password, the edit form requires an Email value. The operator cannot complete Save or leave the form normally.

### Expected behavior
For an active username/password account that is not an Administrator, Email is optional in the existing UI policy. Google-authenticated accounts and Administrator accounts retain the Email requirement.

### Source review
The current `SOURCE_CODE/index.html` contains:
- `updateEditUserEmailRequirement_()`, which makes Email optional only when `edit-user-email.dataset.passwordLogin === 'true'` and the selected role is not Administrator.
- `openEditUserModal_()`, which sets that dataset from `user.Has_Password_Login === true` before applying the requirement.

Therefore, the current client contract depends on the user-list API returning the boolean `Has_Password_Login: true` for the password-login account. If the value is absent, false, or not a boolean true, the UI treats Email as required. Administrator role also intentionally requires Email.

### Root cause
**Not yet confirmed.** Possible causes to distinguish with sanitized runtime evidence:
1. The live Apps Script frontend/backend is not synchronized to the current branch source.
2. `apiGetUsersList()` does not return `Has_Password_Login` as boolean true for the affected password-login account.
3. The affected account is assigned the Administrator role, for which the current UI intentionally requires Email.
4. A browser form constraint or another handler is overriding the dynamic requirement.

### Required investigation / acceptance
- Confirm the affected account's role category (Administrator or non-Administrator) without sharing credentials.
- Inspect the sanitized `apiGetUsersList()` response for `Has_Password_Login` and its actual type/value.
- Verify the deployed/live `index.html` contains the current dynamic email requirement logic.
- Correct only the demonstrated source/API contract defect; preserve the intended distinction between password-login and Google-authenticated accounts.
- Add a focused regression test for boolean true, missing/false/non-boolean values, and Administrator role.
- User retest: open an existing non-Administrator username/password account, edit an unrelated field, save successfully without Email, and confirm Cancel/close remains available. Also verify Google-authenticated and Administrator requirements remain intact.

**Live data:** No user record or credential was changed by this investigation. Do not ask the user to share passwords or authentication secrets.

---

## LIVE-F113 — Project Register update returns no structured server response

**Reported:** 2026-12-23  
**Module:** Project Register → Edit Project → Save Project  
**User observation:** After changing a Project field and clicking Save, a browser alert reports:

> An embedded page ... says: “Project save returned no structured server response. The write outcome is unknown; inspect the original register and Audit_Logs before retrying.”

### Confirmed live outcome
**Owner confirmed:** both the `Projects` tab and `Audit_Logs` recorded the attempted changes. The write therefore completed and was audited; the user-facing “unknown outcome” warning is a false-negative confirmation result for this observed attempt. Retain the safeguard against blind retries for future incidents until persistence is checked, but do not describe this specific attempt as an unknown or failed write.

### Source review
At the current branch source:
- `SOURCE_CODE/index.html` validates the update success callback with `isConfirmedMutationResponse_(res, 'project', 'Project_ID', editingId, '')`.
- When the callback value is missing or not an object, `mutationConfirmationFailureMessage_()` produces the exact “Project save returned no structured server response” alert.
- The Project update call is `apiUpdateProject(editingId, payload, 'Updated via Project Register')`.
- `SOURCE_CODE/Code.gs` wraps `apiUpdateProjectLocked_()` in `withWbsExecutionMutationLock_()`; the lock helper returns the callback result.
- `apiUpdateProjectLocked_()` returns a structured object containing `success: true`, `project: result.updated`, `rollupSummary`, and `baselineCapture` after the Project update and required audit work complete.

The current source therefore has a frontend/backend response contract that should return a structured object. The reported alert means the live success callback did not receive that expected object.

### Root cause
**Confirmed at the symptom boundary:** the backend mutation persisted and its audit record was written, but the frontend did not receive/accept the expected structured result. Source audit identified a concrete RPC-contract defect that can affect Project and other edit/save workflows: `Database.gs:updateRecordById_()` returns `previous` and `updated` objects directly from `getValues()`, so spreadsheet date cells remain JavaScript `Date` instances. In contrast, `getTableRecords_()` and `findRecordRowById_()` normalize those dates to `yyyy-MM-dd`. Several API mutation endpoints return the raw `updated` object to the browser. HTML Service RPC responses must use supported serializable values; raw `Date` objects are therefore an unsafe response payload. This is a confirmed source-level contract defect and a credible cause of mutation confirmation failures. However, because the reported live popup specifically came from the success handler receiving a non-object, stale/different live Apps Script source or another runtime mismatch is not yet excluded. Investigate in this order:
1. Frontend/backend version mismatch in the bound Apps Script project or served deployment.
2. Runtime serialization/transport behavior affecting the returned Project object.
3. A different live `apiUpdateProject` implementation or stale/duplicate server source.
4. Whether the update and primary audit completed before the response was lost or malformed.

Do not infer that the write was rolled back. The server-side Project update and audit can be separate stages; an exception after the row update can leave a persisted change with an uncertain response.

### Required investigation / acceptance
- Owner has confirmed that both `Projects` and `Audit_Logs` contain the changes. Record this as successful persistence and audit for the reported incident.
- If available, retain the relevant operation's `UPDATE_PROJECT` audit entry and verify whether a `PROJECT_UPDATE_PARTIAL_FAILURE` entry also exists; do not infer partial failure solely from the frontend alert.
- Compare the live Apps Script source/version for `apiUpdateProject`, `apiUpdateProjectLocked_`, `withWbsExecutionMutationLock_`, `apiDispatch`, and the Project Register save handler against the current branch.
- Capture the sanitized Apps Script execution log / error details for the same attempt if available.
- A source-level RPC boundary correction is now committed: `apiDispatch()` serializes nested `Date` values to the same timezone-aware `yyyy-MM-dd` representation already used by the database read helpers, omits unsupported object properties, normalizes undefined array entries, and rejects circular results. This applies consistently to all dashboard RPC responses rather than changing each form independently.
- Focused dispatcher tests now cover nested Date conversion, ordinary JSON-safe values, and circular-response rejection. Exact-head CI is running; record its final outcome before marking source/test verification complete.
- User retest: edit a harmless field on a disposable test Project, verify the persisted Project row and exactly corresponding audit evidence, and confirm the UI reports success only after a matching structured response.

**Current source finding:** The current repository's backend return path appears structured and the client guard is intentional. This is not yet evidence that the live Apps Script project is running that exact source.

---

## Defect lifecycle and closure rules

1. **Reported** — capture the user's exact observation and affected workflow.
2. **Investigating** — inspect live evidence and current source/API/UI contracts.
3. **Fix implemented** — smallest evidence-backed correction committed on the existing development branch.
4. **Automated verification** — focused regression and relevant exact-head GitHub Actions pass.
5. **Awaiting live retest** — user confirms the same workflow in the controlled test environment.
6. **Closed** — live retest passes and the evidence is recorded.

A defect may be marked closed at source/test level while remaining open for live acceptance; the two states must never be conflated.

## Operating safeguards

- Keep work on the existing modernization branch; do not create another branch for these defects.
- No merge, deployment, production mutation, paid service, or destructive database operation is implied by a defect report.
- Never ask for passwords, tokens, session cookies, or other secrets.
- Preserve existing records and audit history. Do not blindly retry uncertain writes.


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
