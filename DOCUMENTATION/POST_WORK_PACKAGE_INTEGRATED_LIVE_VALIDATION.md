# Post-Work-Package Programme Gate — Integrated Live Validation & Operational Acceptance

**Gate ID:** PG-01  
**Programme:** PMS-VRY Multi-Database Architecture Modernization  
**Branch:** `pms-multidb/project-isolated-databases`  
**Position:** Mandatory stage after WP-MDB01 through WP-MDB08 have individually passed their exit gates  
**Status:** Planned; not started; no live validation or production action authorized by this document

## 1. Purpose and relationship to the eight WPs

PG-01 is a mandatory programme-level acceptance gate, **not a ninth work package**. It prevents the programme from being declared operationally complete solely on the basis of design documents, source changes, automated tests, mock tests, or test-copy rehearsals.

WP-MDB08 remains responsible for controlled non-production runtime verification, migration rehearsal, rollback evidence, user acceptance preparation, and cutover-readiness assessment. After all eight WPs have passed their respective gates, PG-01 validates the integrated solution under actual Apps Script, Google Sheets, and browser conditions using an explicitly approved validation environment and test protocol.

PG-01 does not retroactively replace any WP exit criteria. It verifies that the complete solution works together.

## 2. Entry criteria

PG-01 may begin only when all of the following are true:

1. WP-MDB01 through WP-MDB08 have completed their required exit audits.
2. Required owner approvals for architecture, implementation scope, test environment, and migration rehearsal have been recorded.
3. The integrated release candidate and exact source commit are identified and frozen for the validation cycle.
4. A test/validation environment, accounts, roles, representative data, and expected outcomes are documented.
5. A backup and recovery plan exists for every dataset that could be affected.
6. The validation plan distinguishes test-copy activity from any production/live operational activity.
7. The user has explicitly authorized the specific live validation activities and their target environment.

If an entry criterion is missing, PG-01 remains **Blocked / Not Started**. No live action is inferred from prior approvals.

## 3. Included validation domains

### 3.1 Apps Script runtime and deployment behavior
- Actual server-side execution and runtime errors.
- Effective deployment identity, access settings, authorization and permissions.
- Database-context resolution and routing under real execution.
- Trigger and background execution behavior where applicable.
- Execution time, quota and failure behavior under representative use.

### 3.2 Google Sheets integration and data integrity
- Central portfolio database and project database connectivity.
- Actual tab/header/schema compatibility and version checks.
- Create, read, update, delete, persistence and reload behavior.
- ID uniqueness, references, audit lineage and cross-table consistency.
- Backup, restore and recovery behavior within the approved validation scope.

### 3.3 Project isolation and security
- Authorized access to assigned projects.
- Denial of unauthorized project access.
- Attempts to manipulate client-supplied project/database identifiers.
- Isolation across reads, writes, exports, imports, reports, triggers and background jobs.
- Role, permission, session and identity enforcement.

### 3.4 Project database lifecycle
- Project registration and database provisioning.
- Initialization, validation, activation and duplicate prevention.
- Retry behavior and interrupted/partial provisioning recovery.
- Approved suspension, restoration and archival paths.
- Failure-state visibility and safe recovery.

### 3.5 Portfolio aggregation and reporting
- Portfolio project listing and cross-project aggregation.
- Reconciliation of portfolio totals against project-level source records.
- Reports, dashboards, exports and snapshots.
- Unavailable project databases, partial results, stale data and quota failures.
- Clear identification of incomplete or stale reporting results.

### 3.6 End-to-end browser and user acceptance
- Login and session behavior under the approved deployment configuration.
- Representative workflows for each authorized role.
- Project selection and switching.
- Create/edit/delete/read workflows within approved test data.
- Import/export, reports and user-facing failure messages.
- Browser compatibility, responsive behavior and practical usability.

### 3.7 Migration and rollback assurance
- Reconcile source and destination record counts and control totals.
- Verify IDs, parent/foreign references, history, timestamps and audit lineage.
- Demonstrate rollback/recovery using the approved rehearsal dataset.
- Confirm no source records are discarded or silently altered.
- Record any migration exception and its disposition.

## 4. Execution controls

- Use zero-cost tools and services only.
- Run non-production/test-copy validation before any production-facing validation.
- Use synthetic or approved test data wherever possible.
- Do not use destructive tests against production records.
- Do not alter production schemas, permissions, deployment settings or data without separate explicit authorization.
- Capture exact source commit, deployment/version identifier, environment, test account/role, timestamp, steps, expected result, actual result and evidence for every test.
- Classify each result as **Pass / Fail / Partial / Not Tested / Not Applicable**.
- Distinguish automated/source, mock, test-copy runtime, live integration, browser and operational evidence.
- Stop and record a blocker if a test reveals cross-project data exposure, unauthorized access, data loss, unreconciled corruption or unsafe recovery.
- Do not claim a test passed when the relevant environment or evidence was unavailable.

## 5. Required deliverables

1. Approved integrated live-validation protocol and scenario matrix.
2. Environment/deployment identity and configuration record.
3. Apps Script runtime evidence register.
4. Google Sheets schema, persistence and data-integrity reconciliation.
5. Project-isolation and authorization test evidence.
6. Provisioning/lifecycle and failure-recovery evidence.
7. Portfolio reporting and aggregation reconciliation.
8. Browser and role-based user acceptance record.
9. Migration/rollback rehearsal evidence and exceptions.
10. Defect register with severity, owner, disposition and retest evidence.
11. Residual-risk and operational-readiness assessment.
12. Final programme acceptance report and explicit go/no-go recommendation.

## 6. Exit criteria

PG-01 can be recommended for **Accepted** only when:

- All mandatory critical and high-risk scenarios pass, or any explicitly permitted exception is documented and accepted by the owner.
- No unresolved critical security, cross-project isolation, data-loss, integrity or recovery defect remains.
- Project-level data reconciles with portfolio-level reporting within documented tolerances.
- Provisioning, routing, persistence, permissions and recovery behave as approved.
- Required browser and role-based acceptance is completed.
- Migration and rollback evidence meets the approved criteria, if migration is in scope.
- All failed, partial and untested scenarios are visible and have an approved disposition.
- The user reviews the evidence and explicitly accepts the programme outcome.

Possible gate decisions: **Accepted; Accepted with explicitly accepted residual risks; Rework Required; Blocked; On Hold.** A failed mandatory safety criterion prevents unconditional acceptance.

## 7. Production authorization remains separate

Passing PG-01 does **not** itself authorize:
- Production migration or cutover.
- Production database/schema/data changes.
- Production deployment or publication of a new Web App version.
- Changes to live user permissions or sharing.
- Deletion, archival or retirement of existing source databases.
- Merge into the modernization branch or `main`.

Each such action requires a separate, explicit owner go/no-go authorization identifying the exact target, scope, source commit, backup/recovery plan and execution window. If the user chooses to validate against an existing live environment, that validation must itself be specifically authorized and must avoid unapproved mutation.

## 8. Final programme completion principle

The programme is not operationally complete when WP-MDB08 closes. It is complete only after PG-01 has an evidence-backed exit decision accepted by the user and all separately required production authorizations have been resolved. A decision not to migrate or deploy may be recorded as a valid programme outcome; it must not be represented as a completed production cutover.

## 9. Monitoring record

- Entry criteria: Not assessed; all eight WPs remain pending.
- Validation plan: Not prepared.
- Live validation: Not started; not authorized.
- Defects/findings: None recorded for PG-01.
- Exit audit: Not started.
- Owner acceptance: Pending.
- Production go/no-go: Not requested or authorized.


## 10. Monitoring correction — 2027-01-01

The earlier monitoring statement that all eight WPs remain pending is a historical/template baseline and is superseded here. Current programme state: WP-MDB01–WP-MDB06 Closed / Accepted at their documented design/architecture gates; WP-MDB07 In Progress; WP-MDB08 Not Started. PG-01 entry criteria are not met. No integrated live validation has started or been authorized. This correction does not authorize Apps Script, Google Sheets or browser access; no production or test database mutation, deployment, migration, merge or cutover is authorized. PG-01 remains separately gated on completion and acceptance of all eight WP exit gates and an explicit validation-environment/scope approval.
