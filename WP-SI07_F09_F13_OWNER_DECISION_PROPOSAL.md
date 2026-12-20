# WP-SI07 — F09–F13 Owner Disposition Proposal

**Status:** Decision proposal only. No F09–F13 source implementation is authorized by this document.
**Prepared:** 2026-12-20
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

## Purpose

F08 is now source-implemented and covered by source/mock regression tests. The next WP-SI07 items are F09–F13. This proposal recommends one consistent set of mutation-integrity controls and an explicit portfolio scope model. Owner approval is required before changing source or schema for these findings.

## Recommended dispositions

### F09 — Typed delete outcomes with identity verification

Adopt a common response envelope while preserving module-specific delete/archive/compensation behavior:

- `success`: boolean
- `status`: explicit outcome such as `DELETED`, `ARCHIVED`, `NOT_FOUND`, `CONFLICT`, `FAILED`, or `UNKNOWN`
- `entityType`, `recordId`, `projectId`, and `operationId`: server-confirmed identity
- `compensationStatus`: explicit when a multi-step delete/archive has compensation

The frontend removes a row only when `success === true`, the status is the expected terminal outcome for that module, and the returned record/project identity matches the requested record. Generic `success: true` is not sufficient. An uncertain outcome triggers a refresh and evidence check, never a blind retry.

**Recommendation:** Approve the typed contract and identity match requirement.

### F10 — Project Controls and Team Workload mutation serialization

Use a shared, bounded script-lock wrapper for each affected mutation workflow:

1. Acquire the script lock.
2. Re-read the target and relevant related rows inside the lock.
3. Validate project ownership, uniqueness and capacity constraints.
4. Reserve or confirm identifiers.
5. Persist the mutation.
6. Write the primary audit event and finalize the operation outcome.
7. Release the lock in `finally`.

Lower-level helpers must be re-entrant when the current execution already owns the lock. Do not hold the lock during email, network, or other external service calls. Rollback must target only rows written by the current operation.

**Recommendation:** Approve one shared lock convention for Project Controls and Team Workload, with narrow critical sections and failure-stage tests.

### F11 — PMO snapshot idempotency

Add a client-generated `Request_Key` to `PMO_Snapshots`. The browser retains the same key for the same intentional snapshot request. Under the script lock, the server checks the key, revalidates the snapshot scope, reserves a `Snapshot_ID`, and appends once. Repeated same-key requests return the existing snapshot; reuse with a different project/scope conflicts. A separate new key represents a new intentional snapshot.

Rollback may remove only the exact row created by that operation. If append succeeds but audit or response delivery fails, the existing snapshot remains non-retryable under the same key.

**Schema impact if approved:** one additional ordered header, `Request_Key`, on `PMO_Snapshots`.

**Recommendation:** Approve key-based idempotency and lock-protected lookup/reservation/append/audit.

### F12 — Escalation upsert serialization

Wrap escalation create/update in one bounded lock-protected workflow. Re-read by `Escalation_ID` inside the lock, verify project ownership and current status, then update or append exactly one row. Preserve existing escalation identity on update. Any rollback must be limited to the row/version written by that operation. A retry must not create a second escalation or overwrite a newer concurrent update.

**Recommendation:** Approve the serialized upsert boundary and operation-specific rollback.

### F13 — Explicit portfolio-level resource-capacity escalation

**Recommended model: Option B — portfolio-level escalation with a normalized project-link table.**

A resource-capacity candidate that spans multiple projects is a portfolio-level concern, not a project escalation with a fabricated or comma-separated `Project_ID`.

Proposed schema:

- Add `Scope_Type` to `Escalations`, with `PROJECT` and `PORTFOLIO` values.
- For `PROJECT`, require one valid `Project_ID` and no portfolio links.
- For `PORTFOLIO`, leave `Project_ID` blank and store each affected project as a separate child row in `Escalation_Project_Links`.
- Proposed child headers: `Link_ID`, `Escalation_ID`, `Project_ID`, `Link_Role`, `Created_By`, `Created_At`.
- Enforce one unique link per `Escalation_ID + Project_ID + Link_Role`; validate every linked project before writing.
- Restrict portfolio-level create/update/close and full cross-project visibility to Administrator/PMO portfolio-governance roles. Do not expose the full linked-project set to ordinary project users by default.
- Resource-capacity scanning creates one portfolio escalation and links all affected projects; it must not promote the same candidate as several unrelated project escalations.

**Schema impact if approved:** add one `Scope_Type` header to `Escalations`, one six-header `Escalation_Project_Links` tab, and the F11 `Request_Key` header on `PMO_Snapshots`. This would move the schema from version 6 (29 tabs / 454 headers) to a proposed version 7 (30 tabs / 462 headers).

**Recommendation:** Approve Option B. It preserves a single portfolio-level escalation identity while maintaining normalized, auditable links to each affected Project.

## Required regression evidence

Before closing any finding, add tests for:

- delete identity mismatch, stale UI row, not-found and uncertain outcomes;
- same-record concurrent Project Controls and Team Workload mutations;
- same-key snapshot retry, key/scope conflict, append-once behavior and audit failure;
- concurrent escalation create/update, ownership mismatch and operation-specific rollback;
- portfolio scope with zero, one and multiple linked Projects, invalid links, authorization, duplicate links and resource-capacity candidate promotion;
- schema validation, import preflight, backup/restore preservation and Start Fresh preservation for any new tables/headers.

## Boundaries

- Source/mock tests only; no live Sheets/Drive mutations, production deployment, live identity/role testing, browser acceptance, or real multi-user concurrency rehearsal.
- No paid services or budget changes.
- No merge or deployment.
- F02/F03 remain under WP-FIN01.
- Dormant API lifecycle decisions remain separate WP-SI07 exit gates.
- WP-SI08 remains deferred and must not start.

## Owner decision requested

Approve or revise the recommended dispositions for F09–F13, especially the portfolio-level Option B model for F13. No F09–F13 source/schema changes will be made until the owner disposition is recorded.
