# WBS Leaf Execution — Final User-Led Acceptance Checklist

**Status:** Prepared; operational acceptance not yet performed  
**Approved development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source-level status:** Strict hierarchy implementation and regression coverage are recorded in the authoritative checkpoint in `DEVELOPMENT_STATUS.md`. The 624 total is combined evidence across four related runs, not one exact-head run.  
**Operational status:** Browser, keyboard/mobile, Apps Script runtime and live Google Sheets acceptance remain pending.

This checklist is for the final user-led operational acceptance stage. It does not authorize production deployment, production data changes, account/role changes, destructive tests, permanent deletion, or changes to `main`.

## 1. Preflight and safety

- [ ] Confirm the intended Apps Script project and bound Google Sheet are the approved test environment.
- [ ] Confirm the source being evaluated corresponds to the approved development branch and record the exact commit SHA.
- [ ] Confirm the test deployment/version is isolated from the production deployment. Do not replace or promote production.
- [ ] Confirm the test Project and records are explicitly designated for acceptance checks; do not use active business records.
- [ ] Confirm a safe recovery procedure exists for any write test. If no safe recovery path exists, perform read-only checks only.
- [ ] Confirm the account used for each role test is authorized and available; do not alter user roles or trusted-admin configuration for this checklist.
- [ ] Record date/time, browser/device, account role, project, deployment/version and observed result.

## 2. Browser rendering and responsive behavior

- [ ] Open the application and confirm the landing page and navigation render without console-breaking errors.
- [ ] Open Project Register, Project Overview, WBS Structure, Task/Schedule, Gantt, Daily Progress Log, reports and dashboard pages.
- [ ] Confirm no clipped dialogs, overlapping controls, broken tables, unusable scroll areas or missing action labels at desktop width.
- [ ] Repeat key screens at a narrow/mobile viewport; verify controls remain visible and usable.
- [ ] Confirm loading, empty, validation, success and error states are understandable.
- [ ] Confirm browser refresh and normal navigation do not leave stale or duplicated overlays/listeners.

## 3. Keyboard and accessibility interaction

- [ ] Navigate primary menus and dialogs using keyboard only.
- [ ] Confirm focus order follows the visual and task order.
- [ ] Confirm visible focus indication for actionable controls.
- [ ] Confirm dialogs can be entered, completed, cancelled and closed without a pointer.
- [ ] Confirm form labels, required-field indicators and validation errors are perceivable.
- [ ] Confirm no keyboard trap remains after closing a dialog or modal.

## 4. WBS execution-mode behavior

Use only designated acceptance data.

- [ ] Create or identify a Module with a leaf Activity and no active Tasks.
- [ ] Confirm the leaf Activity can maintain planned/actual progress, status, actual dates and remarks.
- [ ] Confirm the leaf Activity appears as the execution target in the applicable Gantt and Progress Log UI.
- [ ] Add a Task beneath that Activity using an approved test record.
- [ ] Confirm the Activity becomes calculated/read-only for progress, status, actual dates and remarks.
- [ ] Confirm the Task owns execution progress and the Activity/Module/Project roll-ups refresh.
- [ ] Confirm existing Task workflows remain usable and no Task ID is regenerated.
- [ ] Archive the final active Task only if the acceptance dataset has an approved reversible test path; confirm the Activity retains the last Task-derived snapshot and returns to leaf mode.
- [ ] Restore the Task only if the test path is safe; confirm Task-bearing mode and roll-up return.
- [ ] Confirm the application prevents creating or saving a Task directly under a Module.
- [ ] Confirm every Task shown as valid is beneath an Activity belonging to its Module.
- [ ] Confirm any legacy Task with a blank, missing, archived, cross-Project or mismatched Activity parent is shown as an integrity exception, not as a valid Module child; do not reparent or delete it during acceptance.

## 5. Daily Progress Log behavior

- [ ] Confirm Activity-only logging is offered only when the selected Activity has no active Tasks.
- [ ] Confirm a Task-bearing Activity requires a Task selection.
- [ ] Confirm Daily Progress Logs cannot target a Task without a valid Activity parent; Activity-leaf logs remain available only when that Activity has no active Tasks.
- [ ] Submit a test log and confirm submission is evidence-only; live execution progress must not change merely because the log was submitted.
- [ ] Review a designated test log using an account with Progress approval permission.
- [ ] Confirm approval/application updates only the correctly linked execution target and recalculates roll-ups.
- [ ] Confirm a duplicate application is not applied twice.
- [ ] Confirm an older cumulative snapshot does not overwrite a newer applied snapshot.
- [ ] Confirm a historical Activity-only log does not overwrite Task-derived progress if a Task has since been added.
- [ ] Confirm reviewed logs cannot be edited by ordinary Project Team Members.
- [ ] Inspect the existing Audit_Logs records for submission, review, application or skipped-application outcomes.

## 6. Gantt and schedule interaction

- [ ] Confirm leaf Activity quick edit is visible only when the current role has WBS Structure edit permission.
- [ ] Confirm Task-bearing Activity progress/schedule values are not presented as independently editable Activity execution fields.
- [ ] Confirm Task quick edit remains available under its existing permissions and behavior.
- [ ] Confirm leaf Activity quick edit rechecks execution mode server-side and rejects an update if a Task has become active.
- [ ] Confirm Task-only schedule, dependency and critical-path controls are not exposed for a leaf Activity unless explicitly supported by the existing contract.
- [ ] Confirm schedule updates recalculate the relevant Project roll-up and any failure is visible for reconciliation.

## 7. Weighting and reporting

- [ ] Confirm the Project's configured Progress_Method is preserved.
- [ ] Verify a designated test case for Approved Activity Weights.
- [ ] Verify a designated test case for Duration-Based Weighting and the existing fallback when duration is absent/zero.
- [ ] Verify a designated test case for Quantity-Based Accomplishment and the existing fallback when target quantity is absent/zero.
- [ ] Verify manual sibling weights remain parent-relative and are not automatically normalized.
- [ ] Confirm Project Overview, Portfolio, Executive Dashboard and Project Progress report show current persisted WBS roll-up values.
- [ ] Confirm historical Progress Log counts/details remain clearly distinguished from current execution progress.

## 8. Role and project-scope checks

Use already-authorized accounts only. Do not change permissions or account configuration to force a test.

- [ ] Administrator: verify permitted WBS management and Progress approval actions in an assigned/authorized test project.
- [ ] Project Director / Project Manager / Assistant Project Manager: verify WBS management follows the configured WBS_Structure permission and project assignment.
- [ ] Project Team Member: verify Task create/edit limits, own-task restriction, and own unreviewed Progress Log editing.
- [ ] Management/read-only role: verify viewing is allowed where configured and WBS/Task mutations are denied.
- [ ] Unassigned project: verify project-scoped reads and mutations are denied.
- [ ] Verify direct API calls do not bypass server-side authorization.
- [ ] Do not change role assignments, trusted administrator emails or user activation state during acceptance.

## 9. Archive, restore, delete and recovery boundaries

- [ ] Confirm parent Module archive is blocked while child Activities or Tasks remain active.
- [ ] Confirm Activity archive is blocked while active Tasks remain.
- [ ] Confirm restore requires active parent records and valid parent relationships.
- [ ] Confirm archived child records and historical Progress Log/dependency references prevent permanent WBS deletion.
- [ ] **Do not perform permanent deletion in the live acceptance environment.** Deletion protection is covered by deterministic source-level tests.
- [ ] Do not test rollback by intentionally corrupting live data or forcing a partial write.
- [ ] If any unexpected partial-persistence state occurs, stop further retries and inspect the affected record, Project roll-up and Audit_Logs before taking corrective action.

## 10. Acceptance record and closure

- [ ] Record each check as Pass, Fail, Blocked or Not Tested, with concise evidence.
- [ ] Record any discrepancy with screen, record identifiers from the designated test dataset, timestamp and relevant audit entry; do not include secrets or personal account identifiers in shared evidence.
- [ ] Separate browser/runtime/Sheets observations from the 93 source-level automated regression results.
- [ ] List unresolved defects and classify whether they block operational acceptance.
- [ ] Confirm no production deployment, production data mutation, merge to `main`, paid service or destructive test occurred.
- [ ] Obtain the user's explicit final acceptance decision before any production release or merge is considered.

## Acceptance outcome

| Area | Result | Evidence / notes |
|---|---|---|
| Browser rendering and responsive behavior | Not Tested | |
| Keyboard and accessibility interaction | Not Tested | |
| Apps Script runtime behavior | Not Tested | |
| Live Google Sheets persistence and roll-up | Not Tested | |
| Identity, role and project-scope integration | Not Tested | |
| WBS execution-mode behavior | Not Tested | |
| Progress Log workflow | Not Tested | |
| Gantt and schedule interaction | Not Tested | |
| Reporting and dashboard reconciliation | Not Tested | |
| Final user acceptance | Pending | |

**Current conclusion:** source-level WBS implementation and deterministic regression coverage are complete. Operational acceptance remains pending and must be performed by the user in the designated environment.
