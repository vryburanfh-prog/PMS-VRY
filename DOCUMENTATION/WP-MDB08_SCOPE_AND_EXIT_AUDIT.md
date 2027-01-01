# WP-MDB08 — Runtime, Migration & Final Acceptance

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** PG-01 — Integrated Live Validation & Operational Acceptance (programme-level gate after all eight WPs; not a ninth WP)  

## 1. Objective

Validate the approved implementation in a controlled non-production Apps Script/Sheets test environment, rehearse migration safely, and prepare a factual cutover-readiness assessment. The final integrated live validation and operational acceptance occur later at mandatory programme gate PG-01, after all eight WPs have passed their exit gates.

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
- user completes the WP-MDB08 test-environment/rehearsal acceptance and confirms readiness to proceed to PG-01; this is not final integrated live acceptance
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


## 8. Boundary with final programme gate PG-01

WP-MDB08 is not the final live operational acceptance stage. Its runtime checks and migration rehearsal are controlled non-production activities. After WP-MDB01 through WP-MDB08 have all passed their individual exit gates, the programme must complete **PG-01 — Integrated Live Validation & Operational Acceptance**.

PG-01 validates the integrated solution using actual Apps Script, Google Sheets and browser workflows. It covers real runtime/deployment behavior, database routing and persistence, schema/data integrity, project isolation and authorization, provisioning/lifecycle, portfolio reporting and reconciliation, role-based end-to-end browser acceptance, and recovery. See `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md` for entry criteria, evidence and exit requirements.

WP-MDB08 closure only establishes that the controlled rehearsal and readiness criteria are met. It does not declare the overall programme operationally complete. PG-01 requires explicit user authorization for the validation environment and scope. Production migration, deployment, live data/schema/permission changes, source DB retirement and merge remain separate actions requiring separate explicit authorization.


## 2027-01-01 monitoring correction

The earlier monitoring block above is a template/start-state record and is superseded by this checkpoint. WP-MDB08 remains **Not Started** because WP-MDB07 is still In Progress and its E3 initializer/verifier gate is open. WP-MDB01–WP-MDB06 are Closed / Accepted at their respective design/architecture gates; WP-MDB07 is In Progress; WP-MDB08 has produced no execution evidence. No MDB08 runtime, test-copy, migration-rehearsal, rollback or cutover-readiness tests have been run or authorized. Its entry gate, target test environment, bounded execution plan and owner authorization remain pending.
