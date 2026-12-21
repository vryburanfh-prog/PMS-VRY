# WP-SI07 — F09–F13 Owner Disposition Proposal

**Status:** Owner-approved on 2026-12-20. Source implementation and verification are recorded in the superseding implementation section at the end of this document.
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


## Source-baseline verification (2026-12-20)

The following points were verified directly against the current branch source at `0b2bc53ae089d45c7e395ffe6e80dfeb90e6e900`. This is a source inspection, not a runtime reproduction.

### F09 — Confirmed response-contract gap

- `apiDeleteProjectControlRecord` deletes the row, writes an audit record, and returns only `{ success: true }`; it does not return the deleted record identity or a typed terminal status.
- `apiDeleteTeamWorkloadAssignment` follows the same generic-success response pattern.
- Both implementations perform a pre-delete lookup and then delete by the previously read row index without a shared mutation lock. The response cannot prove which exact identity was removed to the caller.
- Recommendation remains: use typed, identity-bound outcomes and require the UI to verify the returned identity before removing the row locally. Include failure/unknown states rather than treating any truthy success as sufficient.

### F10 — Confirmed inconsistent mutation boundaries

- `apiSaveProjectControlRecord` performs lookup, ID generation, validation, update/insert and audit without a common lock.
- `apiDeleteProjectControlRecord` is likewise not serialized.
- `apiSaveTeamWorkloadAssignment` and `apiDeleteTeamWorkloadAssignment` also lack a common lock around lookup/validation/write/audit.
- The Task/WBS domain already has a dedicated `withWbsExecutionMutationLock_` pattern. The F10 implementation should reuse the repository's lock conventions where possible, but must not blindly nest a non-reentrant lock. A shared wrapper or explicitly locked internal functions should make lock ownership clear.
- Capacity rules must be checked inside the critical section against fresh rows. Existing workload validation alone cannot prevent two concurrent requests from both passing a stale capacity check.

### F11 — Existing partial idempotency needs hardening, not replacement by assumption

- `apiCapturePmoSnapshot` already accepts `Idempotency_Key` and derives `Snapshot_ID = 'SNP-REQ-' + sanitizedKey`.
- It performs a lookup before append but does not serialize lookup/reservation/append/audit.
- Sanitization can collapse distinct raw keys into the same derived ID; the stored row does not retain the original request key or a scope fingerprint.
- The current rollback searches by generated Snapshot_ID and can delete matching rows; the new design must prove it only compensates the row created by the current operation.
- Recommendation refined: retain compatibility with existing `Snapshot_ID` rows and legacy `Idempotency_Key` clients; introduce a dedicated `Request_Key` column for exact raw-key identity (bounded and validated), a scope fingerprint, and lock-protected same-key reservation/append. Do not silently reinterpret historical IDs.

### F12 — Confirmed escalation upsert race and scope defect

- `apiUpsertEscalationItem` reads the escalation row, validates its Project scope, generates a time/random ID for new records, then appends or updates without a lock.
- Its failure compensation restores an update or searches/deletes by the generated ID. Under concurrent writes, the read/validate/write/rollback sequence is not protected as one operation.
- The same function currently stores portfolio scope as the literal `Project_ID: 'PORTFOLIO'`; the reader treats blank Project_ID as global-viewer-only and filters nonblank values through visible Project IDs. This is an inconsistent scope representation that F13 must normalize deliberately.
- Recommendation remains: lock the complete upsert and re-read the record under lock; validate the explicit scope and preserve the stable identity for updates.

### F13 — Confirmed portfolio-capacity misclassification

- The resource-capacity alert builder creates a comma-separated project list in `projectId` when one employee exceeds the allocation threshold across several projects.
- `apiGetEscalationsData` then converts that value to one Project by taking only the first comma-separated segment. The resulting candidate can be presented as a Project-level escalation even though the underlying condition spans a portfolio set.
- The existing escalation schema has only one `Project_ID` and no scope discriminator or normalized project links.
- Recommendation remains Option B: explicit `Scope_Type`, blank Project_ID for portfolio records, and a normalized child link table. The reader, writer, permissions, filters, UI and resource-capacity candidate projection must all be changed together; a schema-only change would not solve the defect.

## Implementation sequencing recommendation

If the owner approves the package, implement in this order:

1. F09 shared typed delete result contract and identity verification, with tests for each migrated delete API.
2. F10 lock ownership helper and Project Controls / Team Workload serialized mutations.
3. F11 snapshot request-key schema migration and append-once workflow, retaining legacy compatibility.
4. F12 escalation upsert serialization and scope validation using the existing single-project model.
5. F13 portfolio scope schema and end-to-end reader/writer/UI/resource-capacity integration.

F12 precedes F13 so the upsert workflow is safe before its scope model is expanded. F13 must include schema versioning, import preflight, backup/restore, Start Fresh and permission regression coverage. No production/live-sheet migration is included in this source-only scope.


## Owner approval — 2026-12-20

The programme owner approved the complete recommended F09–F13 disposition package, including F13 Option B (explicit portfolio scope with normalized `Escalation_Project_Links`). This authorizes source, UI, schema, migration/preflight, backup/restore, Start Fresh, permission and regression changes on this development branch only.

Approval does **not** authorize live spreadsheet migration, production deployment, merge, paid services, live identity/role testing, browser acceptance or real multi-user concurrency rehearsal. F02/F03 remain WP-FIN01 dependencies; WP-SI08 remains deferred.

### Implementation checkpoint

- F09: typed identity-bound delete responses and frontend confirmation checks implemented for Project Controls and Team Workload.
- F10: shared lock boundary applied to Project Controls save/delete and Team Workload save/delete.
- F12: shared lock boundary applied to escalation upsert.
- F11 and F13: approved; implementation remains outstanding, including exact raw request-key compatibility, schema-v7 migration, normalized portfolio links and full lifecycle/permission/UI integration.
- Exact-head regression evidence for this increment is pending; no operational acceptance is claimed.


## Superseding owner approval and implementation record — 2026-12-20

The programme owner approved all recommendations in this proposal, including F13 Option B. The original proposal-only status above is historical and is superseded by that approval.

Implementation completed on the existing development branch:
- F09 typed identity-bound delete results and frontend confirmation checks.
- F10 serialized Project Controls and Team Workload save/delete transactions.
- F11 exact raw snapshot Request_Key persistence, SHA-256 Snapshot_ID, same-key retry/conflict handling and schema-v7 migration.
- F12 serialized escalation upsert and lock-protected escalation reads.
- F13 explicit PROJECT/PORTFOLIO scope, normalized Escalation_Project_Links, governance-role restrictions, scoped visibility, resource-capacity promotion and UI integration.
- Schema-v6 compatibility in import preflight, backup-first restore and Start Fresh.

Schema v7: 30 application-owned tabs / 462 ordered headers. Source/mock verification passed for API Dispatcher, WP-SI01, WP-SI02, database import/restore, schema and related regressions on the checkpoints recorded in the WP-SI07 audit.

This approval does not authorize merge, deployment, live data operations, paid services, or operational acceptance. WP-SI07 remains IN PROGRESS until its consolidated exit assessment; WP-SI08 remains DEFERRED / NOT STARTED.

### Explicit live-database migration safeguard — 2026-12-20

A final lifecycle review removed automatic v6-to-v7 header mutation from ordinary Escalations and PMO Snapshot reads. Legacy reads now return `SCHEMA_MIGRATION_REQUIRED` without changing the spreadsheet. A new Administrator-only `apiMigrateDatabaseSchemaV7` workflow requires the exact confirmation phrase `MIGRATE SCHEMA V7`, validates the legacy headers, creates and verifies a complete spreadsheet copy, records a persistent operation journal, and only then appends `Scope_Type` / `Request_Key` and creates `Escalation_Project_Links`. Partial outcomes are explicitly marked `PARTIAL_UNKNOWN`; no blind retry is advised. The Database Transfer UI exposes the deliberate backup-and-migrate action. This API has not been invoked against the live database.
