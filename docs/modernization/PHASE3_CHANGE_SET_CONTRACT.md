# Phase 3 — Versioned Change-Set Contract

**Status:** Source-level validation contract implemented; Apps Script multi-module application and compensating rollback are not implemented by this contract alone.

## Purpose

A change set is a deterministic, versioned description of proposed project-record mutations linked to one change request and one baseline transition. The Node-compatible validator in `src/change-set-contract.js` validates and normalizes the request without performing I/O.

## Contract

- Schema: `pms-vry.change-set`, version 1.
- Required identity: change-set, project, change-request, source baseline ID/revision, and target baseline ID/revision.
- The target baseline must be a different baseline at exactly the next revision.
- Each operation has a unique operation ID, an allowlisted domain (`scope`, `schedule`, `cost`, `resources`, `risk`, `documents`, or `quality`), an action (`create`, `update`, or `delete`), and a stable record ID.
- Create requires an object payload and no expected record revision.
- Update requires an object payload and a positive expected record revision.
- Delete requires a positive expected record revision and no replacement payload.
- The validator returns a normalized copy and does not mutate the caller's object.

## Mandatory execution boundary — not yet satisfied

Before this contract can be used to apply an approved change, the Apps Script orchestration must, inside the shared ScriptLock:

1. Re-authenticate the actor and re-check project/module permissions.
2. Re-read the change request, all approval stages, source baseline, target baseline, and every affected record.
3. Verify that the change request is approved and the immutable target baseline matches the approved snapshot/hash.
4. Compare each affected record's current revision with `expectedRevision` (optimistic concurrency).
5. Persist a transaction journal containing before-images and intended after-images before mutating source rows.
6. Apply only allowlisted, project-owned records; write audit events and change-request links.
7. On any failure, compensate in reverse order, verify restored values, and report rollback failure distinctly.
8. Release the lock in `finally`.

No production sheet writes, migration, deployment, or live testing are performed by the pure validator. Do not describe approved change requests as propagated until the execution boundary above is implemented and tested.

## Tested transaction-orchestration reference implementation

`src/change-set-transaction.js` now provides an adapter-driven execution engine with regression tests. It requires a lock provider, durable transaction lookup, approval/baseline readers, project-scoped record readers, journal persistence, CRUD operations, and audit persistence. It preflights all records before writes, checks project ownership and optimistic revisions, journals before mutation, increments record revisions, and treats a previously committed change-set ID as an idempotent replay. On write failure it compensates successful operations in reverse order and records either `Rolled_Back` or `Rollback_Failed`.

**Integration limitation:** this is a tested Node-side orchestration contract with mocked adapters. The production Apps Script adapter that binds these methods to Google Sheets, the actual shared ScriptLock, durable journal sheet, source-module allowlist, and existing `saveRecordAndAuditUnderLock_`/authorization helpers has not yet been implemented. Therefore approved change requests are still not propagated by the deployed application. Do not call this feature operational until that adapter and Apps Script integration tests are complete.
