# WP-MDB02 — Target Architecture & Data Ownership Design

**Status:** In Progress — design draft prepared; owner review pending  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** WP-MDB01 Closed / Accepted by owner on 2026-12-24  
**Successor:** Next authorized WP only  

## 1. Objective

Translate the accepted MDB01 inventory into a concrete target design for one central portfolio database plus project databases. Allocate every table and define references, registry, lifecycle, identity, audit, versioning and failure behavior.

## 2. Included scope

- Use the accepted source inventory only. Define central/global, project-owned, shared-reference, derived and historical ownership
- registry key and state model
- data-flow and sequence diagrams
- cross-project reference rules
- schema/version strategy
- lifecycle and recovery
- decisions and alternatives.

## 3. Explicit exclusions

- Source code changes
- live spreadsheet creation
- migration
- provisioning
- access-layer implementation
- multi-portfolio
- unrelated modules
- unapproved schema changes.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Accepted MDB01 evidence
- all in-scope tables allocated or explicitly unresolved
- every cross-database reference defined
- trust boundary and access model specified
- failure/lifecycle states defined
- quota/performance assumptions recorded
- decision log and diagrams reviewed
- owner approves architecture decision record.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** No implementation starts until owner explicitly approves the architecture decision record. Unresolved table ownership or security boundaries require rework/hold.

## 7. Monitoring

- Start date: 2026-12-24
- Current status: In Progress — draft architecture and supporting matrices prepared.
- Evidence produced:
  - `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md`
  - `WP-MDB02_TABLE_ALLOCATION_MATRIX.md`
  - `WP-MDB02_DATA_FLOW_AND_SEQUENCE.md`
  - `WP-MDB02_DECISION_AND_RISK_REGISTER.md`
- Findings / decisions: initial decision and risk register opened; unresolved ownership/security/identity items listed.
- Tests: Not run; this is a design-only package.
- Blockers: Owner review of proposed allocations and unresolved architecture choices.
- Exit audit: Not started; final audit only after decisions are reconciled.
- Owner decision: Pending approval of the final architecture decision record.



## 8. Current execution checkpoint — 2026-12-24

WP-MDB01 has been explicitly accepted by the owner. WP-MDB02 is now In Progress, limited to target architecture and data ownership design. The first draft proposes central control-plane ownership, project-local operational data, a trusted project database registry, fail-closed access resolution, explicit lifecycle states, project-aware audit identity and partial-result portfolio aggregation. Mixed-scope tables and several critical architecture decisions remain open. No implementation or live operation is authorized.

## 9. Architecture refinement checkpoint — 2026-12-24

The initial draft's ten open questions have been narrowed into explicit proposed defaults in ADR Section 16 and the companion allocation/risk registers. Key refinements: a dedicated central registry tab; project-local deck payload with central token index; explicit scope split for Escalations and PMO snapshots; central digest dispatch ledger; correlated central operation journal plus project-local business-event outbox; composite cross-project identity preserving legacy IDs; strict schema compatibility; organization-controlled Drive ownership; bounded portfolio fan-out; central compatibility retention for Roles and Import_Export_History; coordinated restore activation.

These are recommendations only, not owner-approved decisions. MDB02 remains In Progress / Design Review. Exit audit is not yet passed. No source, test, schema, spreadsheet, permission, provisioning, backup, restore, repair, Start Fresh, migration, deployment, merge or production operation was performed. No tests were run.

## 10. Owner-stated Save Project provisioning requirement — 2026-12-24

The owner specified the intended Web App behavior: in Project Register, clicking **Save Project** for a new project should create a separate project Google Sheets database following the V8 schema. This is incorporated as a target architecture requirement and assigned to WP-MDB04 for detailed provisioning design.

Required lifecycle: authorize and reserve an idempotent operation; persist project as PROVISIONING; create a server-owned spreadsheet; initialize from one canonical V8 manifest; verify exact structure, project binding and access; register the binding; activate only after successful read-back. Duplicate requests and uncertain outcomes require reconciliation, not blind retries. Existing-project edits must never create a new spreadsheet.

A critical dependency was identified: MDB01 recorded the current source schema as 30 tabs / 469 headers / version 8, while some tests assert 462 headers / version 7. The canonical V8 initializer and manifest must be reconciled in a later approved design/implementation gate. MDB02 does not change schema or tests.

MDB02 remains In Progress — Design Only. This requirement is documented, not implemented. No live spreadsheet was created and no code, tests, schema or permissions were changed.
