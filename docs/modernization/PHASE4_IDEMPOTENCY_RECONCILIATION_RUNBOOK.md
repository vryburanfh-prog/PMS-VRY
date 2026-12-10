# Phase 4 — Durable Idempotency Reconciliation Runbook

## Purpose and safety rule

The Phase 4 gateway uses a durable request ledger to prevent duplicate execution of eligible mutation calls. A request can remain unresolved if Apps Script stops after the ledger reservation or after a business write but before the completed response is persisted.

**Never retry an IN_PROGRESS or INDETERMINATE request with a new key until its business effect has been reconciled.** A new key is a new request, not a retry of the original one.

This runbook is source-level guidance only. It has not been rehearsed against a live or disposable Apps Script spreadsheet.

## Ledger states

| State | Meaning | Automatic behavior |
|---|---|---|
| IN_PROGRESS | The durable reservation was written; mutation execution may have started | Block duplicate execution |
| COMPLETED | Mutation returned and replay response was stored | Replay the stored response for the same actor, endpoint, project, key and payload |
| INDETERMINATE | Execution or response persistence failed; business effects may be absent, partial or complete | Block automatic replay; retain for reconciliation |
| Expired COMPLETED | Completed replay window has elapsed (90 days) | May be reused; old completed rows are pruned in bounded batches |
| Expired INDETERMINATE | Unresolved request older than 90 days | Never auto-delete or auto-retry |

## Reconciliation procedure

1. Stop repeated submissions. Keep the browser tab/session and its persisted intent key intact.
2. Record the request endpoint, actor, project, approximate time, user-visible error, and correlation/request ID. Do not post bearer tokens or raw idempotency keys into tickets or chat.
3. Locate the corresponding row in the API_Request_Ledger sheet using the endpoint, actor, project, timestamps, and Failure_Message. The ledger stores a payload fingerprint, not the original request payload.
4. Inspect the relevant business table and Audit_Logs read-only. Search by project, actor, timestamps, expected record identifiers, and the operation's business fields. For multi-table operations, inspect every affected table and related audit entries.
5. Classify the outcome:
   - **Effect confirmed:** refresh the relevant PMO view and do not resubmit the mutation.
   - **No effect confirmed:** only after an authorized administrator documents the evidence may the user start a new intent with a new key. The old INDETERMINATE ledger row remains for audit.
   - **Partial or ambiguous effect:** do not retry. Escalate for a controlled repair plan and preserve all evidence.
6. Do not manually change Status, Response_JSON, Scope_Key, or Payload_Fingerprint in the ledger. There is no automated operator-resolution endpoint in this release.

## Browser intent key handling

The clients persist keys in localStorage with sessionStorage fallback. Keys are scoped by active project, endpoint, and the UI handler/intent identity. A definitive server response clears the key; transport failures and unresolved idempotency responses retain it.

If an administrator has confirmed that an operation had no business effect and authorizes a new intent, the old browser key may be cleared for that specific endpoint/intent only. Do not clear all PMS keys or clear a key merely to make an error disappear. A new key must be used only after the no-effect finding is documented.

## Retention and access

- Completed responses are retained for a 90-day replay window.
- Cleanup is bounded to at most 20 expired COMPLETED rows per mutation request.
- IN_PROGRESS and INDETERMINATE rows are never removed by automatic cleanup.
- Keep the ledger sheet restricted to authorized PMO/system administrators because it contains actor, project, endpoint, response, and failure metadata.
- The response JSON limit is 40,000 characters. Oversize responses become INDETERMINATE after mutation execution and require reconciliation.

## Known limitations and release gates

- Reservation and business writes are serialized under ScriptLock but are not a single atomic Google Sheets transaction.
- Concurrent duplicate requests and process interruption still require disposable Apps Script runtime rehearsal.
- No automated INDETERMINATE resolution or repair endpoint is provided.
- This runbook must be rehearsed on a disposable test spreadsheet before the idempotency feature is enabled in production.
- The ledger-only migration must not be run against the existing live database without separate authorization.

## Database reset/import behavior — 2026-12-06

`apiStartFreshDatabase` and `apiImportDatabaseFromGoogleSheet` preserve the target instance's durable ledger for audit/recovery, but they now invalidate every existing `COMPLETED` replay response after the database replacement/reset is applied. Database import deliberately does **not** import the source spreadsheet's `API_Request_Ledger`; request history is instance-specific. The target row becomes `RESET_INVALIDATED`, its `Response_JSON` is cleared, and its failure message records why the old response cannot be replayed. This prevents a pre-reset success response from being returned for project data that has since been cleared or replaced.

`IN_PROGRESS` and `INDETERMINATE` rows are deliberately retained unchanged. They are not converted into completed/failed outcomes and are not made executable again by reset/import. The reset/import operation snapshots the ledger and restores that snapshot if its wider operation fails.

A `RESET_INVALIDATED` key is blocked with `IDEMPOTENCY_RESET_INVALIDATED` until its original 90-day expiry; after that retention window it may be reused under the existing expired-row reuse path. Expired `RESET_INVALIDATED` rows are eligible for the same bounded cleanup as expired `COMPLETED` rows. A new UI intent receives a new key after the definitive invalidation response.
