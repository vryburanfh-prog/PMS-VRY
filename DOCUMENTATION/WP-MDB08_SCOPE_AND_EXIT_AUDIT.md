# WP-MDB08 — Runtime, Migration & Final Acceptance

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Validate the approved implementation in a non-production Apps Script/Sheets test environment, rehearse migration safely, and prepare a factual operational acceptance and cutover decision.

## 2. Included scope

- Runtime deployment to approved test environment only
- create disposable test DBs
- validate permissions, routing, provisioning, retries, reporting, imports/exports, backups and recovery
- migration rehearsal with reconciliation
- browser/mobile/role acceptance
- document cutover and rollback readiness.

## 3. Explicit exclusions

- Production migration, production deployment, live user permission changes, deletion of source data, irreversible cutover, paid services, claiming acceptance without user verification.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Test environment and data are approved
- all critical scenarios have evidence
- no cross-project leakage
- creation/initialization/recovery works
- reconciliation and rollback rehearsal pass
- residual risks documented
- user completes acceptance
- explicit separate authorization recorded for any production migration/deployment.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** No production action is authorized by passing test-copy checks. Final cutover remains a distinct user decision with a documented go/no-go.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
