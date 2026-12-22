# WP-MDB05 — Existing Data Migration Design

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Create a reversible project-by-project migration plan from the current shared spreadsheet structure into independent project databases while preserving record identity, history and references.

## 2. Included scope

- Inventory source rows and project ownership
- define per-table filtering and transformation
- map IDs and foreign keys
- handle global/shared rows
- preserve audit/history
- define control totals and checksums
- sequence writes and cutover
- rollback and source retention
- rehearsal plan and operator checklist.

## 3. Explicit exclusions

- Production migration
- deleting or modifying source rows
- automatic re-parenting
- changing business rules
- dropping history
- silent ID regeneration
- execution without explicit migration approval.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Every table/record class has a migration disposition
- source-to-target mapping is complete
- control totals and reconciliation rules are measurable
- ID/reference preservation proven in a test-copy rehearsal plan
- rollback restores service/data state
- duplicate/partial/retry behavior defined
- owner explicitly approves migration plan.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** This WP can produce a plan only. Any actual test-copy or production migration requires a separately authorized execution plan; production cutover always needs explicit approval.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
