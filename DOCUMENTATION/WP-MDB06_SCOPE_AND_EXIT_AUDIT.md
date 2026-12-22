# WP-MDB06 — Portfolio Aggregation & Security Design

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Design secure portfolio-wide reporting across project databases while preserving project-level data isolation and clear behavior when one or more project databases are unavailable.

## 2. Included scope

- Map portfolio KPIs and report inputs
- define authorized project set per user
- aggregation fan-out/limits
- caching or summary strategy if evidence supports
- partial-result and stale-data labels
- failure/timeouts
- data minimization
- audit
- cross-project leakage tests
- Apps Script quota assumptions.

## 3. Explicit exclusions

- New portfolio modules
- new KPIs not required for parity
- weakening project permissions
- assuming every DB is always reachable
- live operational tuning
- paid services.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Every portfolio metric has a source/aggregation rule
- user scope is applied before data access
- inaccessible DBs are reported as unavailable not silently omitted
- partial/stale results are labeled
- execution/quota/performance strategy justified
- test cases cover unauthorized and failed project DBs
- owner approves design.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** MDB06 must reconcile with MDB02 ownership and MDB03 access boundary. No aggregation implementation until approved.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
