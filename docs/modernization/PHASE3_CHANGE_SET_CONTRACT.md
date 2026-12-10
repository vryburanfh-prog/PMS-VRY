# Phase 3 — Versioned Change-Set Contract

**Status:** Apps Script change-set adapter and compensating transaction path are implemented in source and covered by automated source/mock regression tests. Deployed Apps Script/Sheets runtime acceptance and live migration remain unperformed.

## Purpose

A change set is a deterministic, versioned description of proposed project-record mutations linked to one change request and one baseline transition. The Node-compatible validator in `src/change-set-contract.js` validates and normalizes the request without performing I/O.

## Contract

- Schema: `pms-vry.change-set`, version 1.
- Required identity: change-set, project, change-request, source baseline ID/revision, and target baseline ID/revision.
- The target baseline must be a different baseline at exactly the next revision; the source and target must be the latest consecutive approved project baselines at execution time.
- Each operation has a unique operation ID, an allowlisted domain (`scope`, `schedule`, `cost`, `resources`, `risk`, `documents`, or `quality`), an action (`create`, `update`, or `delete`), and a stable record ID.
- Create requires an object payload and no expected record revision.
- Update requires an object payload and a positive expected record revision.
- Delete requires a positive expected record revision and no replacement payload.
- The validator returns a normalized copy and does not mutate the caller's object.

## Apps Script execution boundary — implemented in source

`ChangeSet.gs` provides the Apps Script adapter and execution entry point `apiApplyApprovedChangeSet(projectId, rawChangeSet)`. The source path:

1. Requires an authenticated actor with project-scoped Approvals/approve permission and rejects missing or archived projects.
2. Rechecks the actor and permission after acquiring the shared Apps Script ScriptLock.
3. Enforces one change-set transaction ID per approved change request and blocks overlapping uncommitted approved requests; a new schedule baseline is blocked while a prior approved request remains unapplied.
4. Reads the change request, ordered approval summary, and source/target baselines; requires the request and both baseline identities/revisions to match the approved provenance and verifies that the pair is the latest consecutive approved baseline transition.
5. Validates the change-set schema, project identity, sequential target baseline revision, operation count, unique operation IDs, supported domains/actions, and required optimistic record revisions. The `apiDispatchV2` boundary invokes this same nested validator before dispatching `apiApplyApprovedChangeSet`, so malformed change-set objects are rejected before the endpoint runs.
6. Preflights all target records for existence, project ownership, and expected revision before any source mutation.
7. Writes a durable `Change_Set_Journal` Prepared record containing operation and before-image data before applying writes.
8. Applies only the seven explicitly mapped domains (scope, schedule, cost, resources, risk, documents, quality), increments record revisions, and stamps change-set/request provenance.
9. Writes an audit event and marks the journal Committed after successful application.
10. On failure, compensates applied operations in reverse order, records Rolled_Back or Rollback_Failed, and blocks automatic replay of Prepared or Rollback_Failed transactions pending Administrator reconciliation.
11. Releases ScriptLock in `finally`.

Approved document revisions and quality workflow decisions are protected from direct mutation; those decisions remain in their dedicated approval endpoints. The adapter also performs immediate local compensation for partially failed create/update/delete operations; if that compensation fails, the transaction is marked Rollback_Failed. Rollback deletion of a newly created quality inspection is permitted only when its Change_Set_ID matches the transaction and the record is not accepted. A committed change-set ID is bound to a canonical SHA-256 request fingerprint; a changed or unverifiable replay is rejected, while an identical replay is idempotent. Failed partial create/update/delete compensation is carried into the outer transaction result as Rollback_Failed rather than being reported as a clean rollback.

**Acceptance boundary:** these guarantees are implemented in repository source and exercised through automated Node/VM regression tests with mocked sheet/runtime helpers. They are not proof of deployed Apps Script runtime behavior, live spreadsheet schema readiness, or a completed migration. No production or live spreadsheet writes have been performed.

## Current Apps Script mutation allowlist

The Node validator defines the versioned request shape; the Apps Script adapter applies a stricter operational policy. Generic change-set payloads are currently limited to existing-record metadata updates through positive per-domain field allowlists:

| Domain | Allowed update fields |
|---|---|
| Scope | `Module_Name`, `Module_Description`, `Responsible_Team_Lead`, `Description`, `Remarks` |
| Schedule | `Activity_Name`, `Responsible_Person`, `Remarks` |
| Cost | `Cost_Category`, `Line_Item_Description`, `Remarks` |
| Resources | `Employee_Name`, `Position`, `Department_Or_Team`, `Main_Scope_Of_Responsibility`, `Supporting_Scope`, `Project_Manager_Remarks` |
| Risk | `Risk_Description`, `Risk_Cause`, `Potential_Impact`, `Risk_Owner`, `Mitigation_Plan`, `Contingency_Plan`, `Remarks`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID` |
| Documents | `Title`, `Document_Type`, `Expiry_Date` |
| Quality | `ITP_Reference`, `Checklist_Revision`, `Inspection_Type` |

All other payload fields fail closed, even if a column happens to exist in a legacy sheet. Derived progress, baseline dates/weights, dependency/CPM fields, financial amounts/currency, resource allocation, risk probability/impact/status, document workflow fields, and quality result/evidence fields remain on their dedicated APIs. Risk-related Main/Sub WBS references are checked for project ownership and parent linkage.

**Create restriction:** generic create operations are disabled in the Apps Script adapter until domain-specific required fields, foreign keys, and derived side effects are validated. The pure Node contract may still accept create-shaped operations because it validates structure only; it does not authorize execution.

**Delete restriction:** deletes require domain-specific preflight. Main WBS deletion is blocked while Sub WBS, Activities, Deliverables, Milestones, Progress Updates, Weekly Reports, Financial Monitoring, Procurement, Team Workload, Risks, Quality Inspections/NCRs/Acceptance, or EVM Earned Value evidence reference it. Legacy Sub WBS archive/deletion also checks Deliverables and Milestones. Activity deletion is blocked while Sub-Activities, Tasks, progress logs, any schedule dependency (including inactive historical dependencies), EVM Earned Value evidence, Quality Inspections/NCRs/Acceptance, or Unified Actions reference it. Financial Monitoring deletion is blocked while EVM Actual Cost evidence references it; Risk deletion is blocked while a Unified Action references it. Generic document deletion is restricted; quality rollback is allowed only for the same change-set transaction, never for an accepted inspection, and only when no related NCR or Unified Action references it. Rows with a matching reference but missing project ownership are treated as references and block deletion (fail closed), rather than being silently ignored. Remaining foreign-key families and progress/CPM side-effect handling remain release gates.



## Phase 4 journal identity hardening

The Apps Script adapter now reads all journal rows matching a Change_Set_ID and fails closed if more than one exists. A matching row must belong to the active project. Before replay, the execution path also verifies that the prior journal row's Project_ID and Change_Request_ID match the submitted change set. Journal writes reject duplicate IDs and refuse to overwrite a row whose project or change-request ownership differs from the transaction. These checks prevent a first-match lookup from silently selecting one row in an ambiguous journal.

This does not provide an automated reconciliation or repair endpoint. Prepared, Rollback_Failed, duplicate-ID, malformed, and identity-mismatched journal states remain blocked for controlled Administrator reconciliation. See PHASE4_CHANGE_SET_JOURNAL_RECONCILIATION_RUNBOOK.md for read-only evidence collection and safe state classification. Do not manually edit journal status or operation snapshots as a substitute for reconciliation.

## Tested transaction-orchestration reference implementation

`src/change-set-transaction.js` now provides an adapter-driven execution engine with regression tests. It requires a lock provider, durable transaction lookup, approval/baseline readers, project-scoped record readers, journal persistence, CRUD operations, and audit persistence. It preflights all records before writes, checks project ownership and optimistic revisions, journals before mutation, increments record revisions, and treats a previously committed change-set ID as an idempotent replay. On write failure it compensates successful operations in reverse order and records either `Rolled_Back` or `Rollback_Failed`.

**Integration status:** the Node orchestration reference and the Apps Script adapter in `ChangeSet.gs` are both present. The Apps Script source adapter binds the transaction to `LockService.getScriptLock()`, project-scoped authorization, the seven source tables, the durable `Change_Set_Journal`, and audit helpers. Tests cover adapter wiring, project scoping, optimistic revisions, provenance, canonical SHA-256 fingerprinting, identical versus changed committed replays, partial create/update/delete compensation, rollback failure, quality rollback scoping, and blocking uncertain Prepared transactions. These remain automated source/mock checks; live Apps Script/Sheets acceptance is still outstanding.


**Baseline and request sequencing:** the transaction does not create or mutate the approved baseline. It requires an already approved target baseline and verifies the source/target are the latest consecutive approved revisions. An approved change request has one journal transaction ID; a second distinct transaction for the same request is rejected. New change requests cannot be submitted, and new schedule baselines cannot be created, while an earlier approved request has no Committed journal entry. Rolled_Back requests must retry the same change-set ID and fingerprint; Prepared/Rollback_Failed states require Administrator reconciliation.


## Payload and workflow boundaries

- Caller payloads cannot set project/record identity, record revision, transaction/request IDs, created/updated metadata, or approval/review/submission/request/verification/acceptance/closure actors and timestamps. The adapter stamps transaction provenance and audit fields itself.
- Document revision creation and quality inspection-request creation must use their dedicated APIs. Change sets may update only non-workflow document/inspection metadata; they cannot set document number/revision/supersession, transmittal/reviewer/status fields, inspection result/status/evidence, or other workflow decisions.
- The pure Node contract and Apps Script validator enforce the same reserved-field and document/quality workflow restrictions. The Apps Script clean-payload layer ignores only the trusted system envelope after caller payload validation.
- Known derived/workflow/financial fields are blocked for scope, schedule, cost, resources and risk. Main/Sub WBS references are project/parent validated for schedule, cost and resources; both standard and Related_Main/Sub WBS pairs are validated for risk. Delete preflight blocks Main WBS deletion with child WBS/activities, Activity deletion with active CPM dependencies, Financial Monitoring deletion with EVM Actual Cost source references, and generic document deletion; quality deletion is blocked except controlled rollback, and accepted quality remains immutable. Complete positive field allowlists, remaining foreign-key families and broader cross-module side-effect validation remain a completion gate. Schedule dependency changes are blocked from generic change sets and must use the dependency/CPM workflow.
