# WP-MDB02 — Target Architecture & Data Ownership Design

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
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

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
