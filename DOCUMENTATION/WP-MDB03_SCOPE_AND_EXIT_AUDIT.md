# WP-MDB03 — Database Context / Access Layer Design

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Design one trusted server-side database context boundary so project operations resolve the correct spreadsheet from an authorized project identity rather than implicit active-spreadsheet state.

## 2. Included scope

- Map all persistence call sites
- define central DB resolver and project DB resolver contracts
- specify authorization-before-resolution and context propagation
- define transaction/lock boundaries and error handling
- compatibility strategy for existing APIs
- test strategy for project isolation.

## 3. Explicit exclusions

- Provisioning and migration execution
- live data operations
- UI redesign
- changing business logic
- client-supplied Spreadsheet_ID routing
- coding before design approval.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Every material read/write/background/export path has a context strategy
- no unresolved bypass to implicit active spreadsheet
- authorization and project scope are enforced server-side
- API contracts and compatibility impacts documented
- concurrency/lock/error semantics bounded
- test cases cover cross-project denial and wrong-project routing
- owner design approval.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** MDB03 design is not accepted if any material path can bypass project context or trust client-supplied spreadsheet IDs. Coding requires separate approval.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
