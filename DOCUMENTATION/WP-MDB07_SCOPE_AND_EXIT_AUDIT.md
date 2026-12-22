# WP-MDB07 — Controlled Implementation & Regression

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Implement only the approved designs from MDB02–MDB06 through small, reviewable increments, with regression coverage and strict branch isolation.

## 2. Included scope

- Implement approved central registry/data context/provisioning/aggregation/migration tooling as authorized
- preserve API behavior where possible
- add deterministic tests
- run focused and relevant regression suites
- document commits, failures, recovery and residual limitations.

## 3. Explicit exclusions

- Unapproved scope changes
- multi-portfolio
- unrelated feature work
- live production mutation
- migration execution
- deployment
- merge
- paid dependencies
- changes to active modernization branch.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Each increment maps to an approved design decision
- security and project isolation tests pass
- idempotency/failure recovery covered
- regressions and compatibility tests pass at exact head
- no unexplained test failures
- documentation and status updated
- owner reviews implementation evidence.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** Implementation may be staged and held. Source/mock success does not authorize runtime migration, deployment or merge. A design deviation requires a new decision and approval.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
