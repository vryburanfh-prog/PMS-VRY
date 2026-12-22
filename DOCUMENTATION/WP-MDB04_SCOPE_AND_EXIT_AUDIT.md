# WP-MDB04 — Provisioning & Initialization Design

**Status:** Not Started  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** See programme roadmap  
**Successor:** Next authorized WP only  

## 1. Objective

Design automatic creation of a project spreadsheet when a project is created, with deterministic initialization, validation, activation and recovery.

## 2. Included scope

- Define provisioning state machine
- file naming/location/ownership/sharing
- idempotency key
- duplicate creation protection
- template/schema source
- tab/header initialization
- validation and schema version
- registry write ordering
- retry/reconciliation
- orphan file recovery
- permissions and audit trail.

## 3. Explicit exclusions

- Actual live spreadsheet creation
- production project creation changes
- schema migration of existing sheets
- user sharing changes
- paid Drive services
- implementation before approval.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Every provisioning state and transition is defined
- retries cannot create duplicate active DBs
- partial initialization cannot be marked active
- registry consistency and orphan cleanup are defined
- access/ownership behavior is approved
- failure/retry/reconciliation tests specified
- owner approves provisioning design.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** Do not implement until MDB02 and MDB03 contracts are reconciled and owner approves. No live project DB may be created in this design WP.

## 7. Monitoring

- Start date: Not started
- Current status: Not Started
- Evidence produced: None
- Findings opened / closed: 0 / 0
- Tests: Not run
- Blockers: None recorded
- Exit audit: Not started
- Owner decision: Pending
