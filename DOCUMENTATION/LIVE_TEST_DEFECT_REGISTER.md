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
| LIVE-F113 | Project Register | Editing a Project produces “Project save returned no structured server response”; write outcome is unknown. | Investigation — reconcile live write and runtime contract | High |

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

### Immediate operational safeguard
Do not repeat the same save until the original `Projects` row and corresponding `Audit_Logs` entries have been inspected. The alert explicitly represents an unknown write outcome; it is not proof that the update failed.

### Source review
At the current branch source:
- `SOURCE_CODE/index.html` validates the update success callback with `isConfirmedMutationResponse_(res, 'project', 'Project_ID', editingId, '')`.
- When the callback value is missing or not an object, `mutationConfirmationFailureMessage_()` produces the exact “Project save returned no structured server response” alert.
- The Project update call is `apiUpdateProject(editingId, payload, 'Updated via Project Register')`.
- `SOURCE_CODE/Code.gs` wraps `apiUpdateProjectLocked_()` in `withWbsExecutionMutationLock_()`; the lock helper returns the callback result.
- `apiUpdateProjectLocked_()` returns a structured object containing `success: true`, `project: result.updated`, `rollupSummary`, and `baselineCapture` after the Project update and required audit work complete.

The current source therefore has a frontend/backend response contract that should return a structured object. The reported alert means the live success callback did not receive that expected object.

### Root cause
**Not yet confirmed.** Investigate in this order:
1. Frontend/backend version mismatch in the bound Apps Script project or served deployment.
2. Runtime serialization/transport behavior affecting the returned Project object.
3. A different live `apiUpdateProject` implementation or stale/duplicate server source.
4. Whether the update and primary audit completed before the response was lost or malformed.

Do not infer that the write was rolled back. The server-side Project update and audit can be separate stages; an exception after the row update can leave a persisted change with an uncertain response.

### Required investigation / acceptance
- Reconcile the original `Projects` row against the values before/after the attempted edit.
- Inspect `Audit_Logs` for `UPDATE_PROJECT` and `PROJECT_UPDATE_PARTIAL_FAILURE` entries for that Project.
- Record whether the requested values persisted, whether the primary audit entry exists, and whether any partial-failure audit entry exists.
- Compare the live Apps Script source/version for `apiUpdateProject`, `apiUpdateProjectLocked_`, `withWbsExecutionMutationLock_`, and the Project Register save handler against the current branch.
- Capture the sanitized Apps Script execution log / error details for the same attempt if available.
- Only after the runtime cause is established, implement the smallest source/API correction and add a regression that verifies the full returned response contract.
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
