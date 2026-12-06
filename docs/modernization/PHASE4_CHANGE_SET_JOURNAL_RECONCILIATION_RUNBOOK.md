# Phase 4 — Change Set Journal Reconciliation Runbook

## Purpose and safety boundary

This runbook describes read-only evidence collection for an approved Change Set whose execution or rollback outcome is uncertain. It does not authorize manual data repair, journal edits, a second execution, or production deployment.

**Do not retry a Change Set in Prepared, Rollback_Failed, unknown, malformed, duplicate-ID, or identity-mismatched state.** The Apps Script adapter intentionally blocks these states pending controlled Administrator reconciliation. There is no automated Change Set reconciliation endpoint in this release.

This is source-level guidance only. It has not been rehearsed against a live or disposable Apps Script spreadsheet.

## Journal identity and uniqueness

For the affected Change_Set_ID, inspect all rows in Change_Set_Journal, not just the first matching row. Confirm:

- Exactly one row exists for the Change_Set_ID.
- Project_ID and Change_Request_ID match the approved change set.
- Actor_ID, Request_Fingerprint, Status, Operations_JSON, timestamps, Failure_Message, and Rollback_Errors_JSON are present and internally consistent.
- No other journal row for the same project and Change_Request_ID identifies a different Change_Set_ID.

The current adapter rejects duplicate Change_Set_ID rows, a row owned by another project, and writes that would change the existing project/change-request ownership. The execution path also verifies the prior row's project and change-request identity before replay.

## Read-only evidence collection

1. Stop repeated submissions. Preserve the original Change_Set_ID and request fingerprint; do not create a new ID to bypass a blocked state.
2. Record the project, change request, actor, Change Set ID, user-visible error, timestamp, journal status, and failure message. Do not circulate credentials, bearer tokens, or sensitive user data.
3. Read the matching Change_Set_Journal row(s). Preserve the complete Operations_JSON and Rollback_Errors_JSON as evidence. Do not edit either field.
4. Read the matching Change_Requests row and Change_Approvals stages. Confirm project ownership, approved status, complete approval summary, and the source/approved baseline IDs and revisions.
5. Read the source and target Project_Baselines rows. Confirm their project ownership, immutable snapshot validity, approved status, revision numbers, and latest-consecutive ordering.
6. For each operation in Operations_JSON, inspect the mapped target table and record ID:
   - **Create:** determine whether the row exists and whether its project, Change_Set_ID, Change_Request_ID, revision, and payload fields match the intended operation.
   - **Update:** compare the current row with both the stored before-image and the intended payload. Check project ownership and Record_Revision.
   - **Delete:** determine whether the row is absent or whether its before-image remains. Confirm there is no surviving foreign-key reference that makes deletion unsafe.
7. Inspect Audit_Logs for the corresponding CHANGE_SET_APPLY_ATTEMPT event and affected-record details. An audit entry alone does not prove that every business write or the final journal write succeeded.
8. Preserve evidence for every affected table and reference family. If any row is missing, foreign-owned, unexpectedly changed, or ambiguous, stop and escalate rather than guessing.

## State classification

| Journal state | Safe interpretation | Action |
|---|---|---|
| Committed | The journal records successful completion, but the business effects should still be checked against the operation list | If all effects and audit evidence agree, record the review outcome and do not reapply |
| Prepared | No operation, some operations, or all operations may have been applied before interruption | Do not retry; Administrator reconciliation is required |
| Rollback_Failed | At least one compensation step failed or its result could not be confirmed | Do not retry; plan a controlled repair after reviewing every before-image and rollback error |
| Rolled_Back | The execution path recorded a rollback with an empty rollback-error array | Before retrying the same ID/fingerprint, independently verify every before-image is restored and every created row is absent; if not, stop |
| Unknown, malformed, duplicate, or identity-mismatched | The journal cannot be trusted as a unique, internally consistent transaction record | Do not retry or edit the row; escalate for controlled reconciliation |

A Rolled_Back row is only eligible for the existing same-ID/same-fingerprint retry path after the source's recorded rollback evidence is structurally valid. This runbook adds a conservative operational check: verify the actual before-images and reference integrity before any authorized retry. Never use a new Change Set ID to get around a failed or uncertain prior transaction.

## Prohibited shortcuts

- Do not manually change Status, Request_Fingerprint, Operations_JSON, Rollback_Errors_JSON, Project_ID, or Change_Request_ID.
- Do not delete duplicate journal rows to make the adapter proceed.
- Do not assume that a successful audit write means all business rows are correct.
- Do not assume that a failed API response means no business mutation occurred.
- Do not rerun a prepared or rollback-failed transaction with a new ID.
- Do not perform a live database repair or migration as part of this source-level review.

## Release limitation

The Node/VM regression suite verifies source contracts and mocked transaction behavior. It does not verify ScriptLock behavior, partial Google Sheets writes, journal recovery, or before-image restoration in deployed Apps Script. A disposable-spreadsheet rehearsal and a controlled Administrator reconciliation design remain release gates.

## Rollback compare-before-restore safeguard

For a Change Set that is being compensated, the source now avoids blindly overwriting an existing same-project row:
- If the current row already exactly matches the stored before-image, it is treated as already restored.
- For an update, an existing row is restored only when its Change_Set_ID still identifies the transaction being reversed and its Record_Revision is exactly one greater than the before-image revision.
- For a delete, if a row has reappeared but does not exactly match the before-image, restoration is blocked.
- If the target row is absent, the validated before-image may be reinserted.

A blocked restoration is a rollback failure requiring Administrator reconciliation. This guard is source-level and still needs a disposable-spreadsheet rehearsal; it does not make manual spreadsheet edits or external writers transactionally coordinated with ScriptLock.


## Controlled Administrator reconciliation design

### Purpose and boundary

Administrator reconciliation is a **decision and journal-disposition process**, not permission to edit business rows manually or bypass the transaction adapter. The source now includes a protected reconciliation endpoint with fail-closed journal handling and compare-before-restore safeguards. It is source-level implemented and regression-tested; it is not deployed or runtime-tested. Both Change Set apply and reconciliation now run a Journal schema preflight and refuse to proceed if any required base or reconciliation columns are missing. The preflight does not mutate the live database.

### Who may reconcile

- Require a verified trusted Administrator context (`ctx.isAdmin === true`), plus the normal project-scoped authorization and active-project checks. A Project Manager, approver, or user with only generic Approvals permission must not be sufficient.
- Require the reconciliation request to run under the same ScriptLock used by Change Set execution.
- Re-read the journal under lock and require exactly one row for the Change_Set_ID, matching Project_ID, Change_Request_ID, actor/request identity, and Request_Fingerprint. Duplicate or identity-mismatched rows remain blocked; the endpoint must not choose one row or delete duplicates.
- Require the Administrator to provide an expected prior status and fingerprint so stale review decisions cannot overwrite a newer journal state.

### Allowed dispositions

1. **Confirm committed** — permitted only when every operation in Operations_JSON is independently verified in its intended final state: created/updated records match the expected post-operation values and revisions; deleted records are absent; all records have the expected project ownership; the approved request/baseline provenance is still valid; and the corresponding Change Set audit evidence is present. The endpoint may change only the journal disposition and reconciliation evidence. It must not reapply business operations.
2. **Confirm rolled back** — permitted only when every create target is absent, every update/delete target matches its complete before-image, ownership and references are consistent, and no rollback error remains unresolved. The endpoint may record a valid `Rolled_Back` disposition with a non-empty reconciliation failure/reason and an empty verified rollback-error list. A retry, if later allowed, must reuse the same Change_Set_ID and identical request fingerprint.
3. **Indeterminate / mixed state** — no disposition change and no retry. Preserve the blocking status, record the review attempt, and escalate for a separately approved repair plan using the owning module's controlled APIs. Do not repair business records through generic spreadsheet edits or a new Change Set ID.

### Proposed protected endpoint contract

The implemented `apiReconcileChangeSetJournal(projectId, changeSetId, expectedStatus, expectedFingerprint, disposition, evidence)`:

- Accept only `CONFIRM_COMMITTED` or `CONFIRM_ROLLED_BACK`; an indeterminate result is a refusal, not a writable journal status.
- Verify the full operation list using the existing domain allowlist and compare-before-restore identity/revision rules before changing the journal.
- Be idempotent for the same already-recorded disposition and evidence fingerprint; reject conflicting or stale decisions.
- Write a reconciliation audit event containing the Administrator identity, project/change-set identity, prior status, disposition, timestamp, and a non-sensitive evidence digest. Never store credentials, tokens, or raw sensitive records in the evidence field.
- Update only journal status/reconciliation metadata after all checks pass. It must never write, delete, or restore domain records.
- Uses additive journal metadata fields (`Before_Images_Hash`, `Reconciliation_Outcome`, `Reconciliation_Evidence_Hash`, `Reconciliation_Previous_Status`, `Reconciled_By`, `Reconciled_At`) and preserves existing rows.
- Attests the serialized before-images in a `Before_Images_Hash` and writes a `CHANGE_SET_PREPARED` audit event before the first business write. Reconciliation requires both the journal hash and matching audit attestation, then recomputes the immutable request fingerprint from the stored operation list and approved Change Request provenance.
- Rejects duplicate operation targets, malformed before-image shapes, incomplete operation provenance, and any current record that does not exactly match the approved post-state or stored before-image.
- Rechecks the business state even for an idempotent repeat, and binds that repeat to the same trusted Administrator, disposition, evidence hash, and prior status.
- Older Prepared/Rollback_Failed journal rows created before this attestation was introduced have no `Before_Images_Hash` or prepared audit event. They remain blocked from automated reconciliation and require a separately reviewed/manual controlled repair; the endpoint must not infer their before-image integrity.
- Treat an uncertain audit or journal write as another reconciliation-required state; never guess whether the decision persisted and never auto-retry a business operation.

### Implementation and acceptance gate

The endpoint is implemented at source level. Regression tests cover trusted-Administrator-only authorization, API inventory/schema registration, lock-held compare-and-set, duplicate/mismatched journal refusal, operation fingerprint verification, before-image hash and audit attestation, committed-state verification, rollback before-image verification, mixed-state refusal, idempotency, and journal-only disposition changes. Initial Prepared journal writes and audit writes are inside the compensation boundary; uncertain final journal writes remain fail-closed. Exact-head CI passed on the code state at `0eed4eaa85b8046a2af6ea5073f8068f69b3e91d`: Project Controls 651/651, Project Health 219/219, and PMO Snapshot Integrity 192/192 (1,062/1,062 total). A disposable-spreadsheet rehearsal and deployed runtime behavior remain excluded and unverified.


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


## Deployment precondition and compatibility boundary

Before applying new Change Sets or using Administrator reconciliation against an existing database, the approved schema migration must add `Before_Images_Hash` and the reconciliation metadata columns to `Change_Set_Journal`. The apply adapter and reconciliation endpoint both call `changeSetAssertJournalSchema_` while holding the ScriptLock and fail closed if any required header is absent. They do not create columns, run the migration, create Drive backups, or modify schema automatically. No live database migration was run during this source-level work.

Existing Prepared/Rollback_Failed rows created before the before-image attestation feature was introduced cannot be automatically reconciled because their before-image integrity cannot be independently proven from the current journal. Keep them blocked and perform a separately documented, evidence-based repair only if such a row is encountered.
