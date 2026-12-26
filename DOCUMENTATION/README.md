# PMS-VRY Documentation Library

All project records and supporting documents are grouped here. Retain existing names and history for traceability.

## Programme management
- `DEVELOPMENT_STATUS.md`, `ROADMAP.md`, `SESSION_HANDOFF.md`, `NEXT_SESSION_CONTINUATION_PROMPT.md` — active structural-integrity / UX/UI workstream tracking on its own branch.
- `STRUCTURAL_INTEGRITY_STANDARDIZATION_PROGRAMME.md` — structural-integrity milestone baseline.
- `UX_UI_MODERNIZATION.md` — UX/UI modernization plan.

## Separate multi-database architecture workstream
- `MULTI_DATABASE_ARCHITECTURE_CHARTER.md` — authority, direction and restrictions.
- `MULTI_DATABASE_ROADMAP.md` — eight bounded work packages, dependencies and programme exit controls.
- `MULTI_DATABASE_DEVELOPMENT_STATUS.md` — live status, decisions, risks, dependencies, blockers and test register.
- `MULTI_DATABASE_SESSION_HANDOFF.md` — session checkpoint and operating rules.
- `MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md` — exact continuation instructions.
- `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md` — mandatory per-WP exit audit and forward decision template.
- `WP-MDB01_SCOPE_AND_EXIT_AUDIT.md` through `WP-MDB08_SCOPE_AND_EXIT_AUDIT.md` — individual WP scope, inclusions, exclusions, deliverables, acceptance criteria and forward gates.
- `WP-MDB07_CLIENT_PROJECT_OPTIONS_CENTRAL_READ_DECISION.md` — MDB07-07C CENTRAL read-service decision and compatibility evidence.
- `WP-MDB07_PROGRESS_WEEKLY_REPORTS_READ_DECISION.md` — MDB07-07D Progress/Weekly Reports PROJECT read-service decision and compatibility evidence.
- `WP-MDB07_USERS_ADMIN_CENTRAL_READ_DECISION.md` — MDB07-07E User Administration CENTRAL read-service decision and compatibility evidence.
- `WP-MDB07_ROLE_ACCESS_ADMIN_CENTRAL_READ_DECISION.md` — MDB07-07F Role Access Administration CENTRAL read-service decision and compatibility evidence.
- `WP-MDB07_PROJECT_OVERVIEW_COMPOSITE_READ_DECISION.md` — MDB07-07G Project Overview composite read-service decision and compatibility evidence.
- `WP-MDB07_PROJECT_MODULE_REPORT_READ_DECISION.md` — MDB07-07H Project Module Report read/export decision and compatibility evidence.
- `WP-MDB07_PORTFOLIO_PROJECT_CONTEXT_AGGREGATION_DECISION.md` — MDB07-07I Portfolio per-Project context aggregation decision and compatibility evidence.
- `WP-MDB07_TYPED_CONTEXT_READER_DATE_COMPATIBILITY_DECISION.md` — MDB07-07J typed-reader Date serialization compatibility decision and regression evidence.
- `WP-MDB07_SCHEDULE_RISK_PROJECT_CONTEXT_READ_DECISION.md` — MDB07-07K Schedule Risk per-Project context read decision and compatibility evidence.
- `WP-MDB07_CROSS_MODULE_WORK_PROJECT_CONTEXT_READ_DECISION.md` — MDB07-07L Cross-Module Work per-Project context read decision and compatibility evidence.
- `WP-MDB07_PROCUREMENT_FINANCIAL_PROJECT_READ_DECISION.md` — MDB07-07M Procurement/Financials typed PROJECT read decision and compatibility evidence.
- `WP-MDB07_PHASE10_RECONCILIATION_PROJECT_EXPORT_DECISION.md` — MDB07-07N Phase 10 reconciliation CSV PROJECT export decision and compatibility evidence.
- `WP-MDB07_SCOPED_CSV_EXPORT_CONTEXT_DECISION.md` — MDB07-07O scoped CSV export context binding and audit-integrity evidence.
- `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md` — deferred System Readiness CENTRAL/PROJECT diagnostic and UI contract audit.
- `WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md` — deferred Team Workload / Executive Dashboard identity and source-coverage audit.
- `WP-MDB07_PROJECT_OVERVIEW_COMPOSITE_READ_DECISION.md` — MDB07-07G Project Overview composite read-service decision and compatibility evidence.
- `WP-MDB07_ALERT_THRESHOLDS_PORTFOLIO_READ_AUDIT.md` — deferred multi-project Alert Thresholds audit and identity/portfolio blockers.

## Other work-package evidence
- `WP-SI01_*` through `WP-SI07_*` — structural-integrity audits, decisions and exit records.
- `WP-UX03_APPROVAL_RECORD.md` — UX/UI approval evidence.
- `WP-FIN01_*` — retained historical records; WP-FIN01 remains removed from active scope.
- `WBS_LEAF_*` — WBS leaf execution contract, source audit and acceptance checklist.

## Separation rule
The multi-database workstream remains isolated on `pms-multidb/project-isolated-databases`. Its tracking documents do not replace or update the active structural-integrity/UX workstream's tracking records. No merge, deployment, live Sheets mutation or migration is authorized by the existence of these documents.


- **WP-MDB07 Executive Dashboard audit:** `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md` — deferred conversion due unresolved cross-Project identity and portfolio provenance requirements. Project Register already uses typed contexts; no duplicate conversion.


- **WP-MDB07 Bootstrap audit:** `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md` — confirms `apiGetBootstrapData()` already uses typed CENTRAL context reads and returns only allowlisted/redacted bootstrap data; no duplicate conversion.


## WP-MDB07 audit index reconciliation — 2026-12-26

- `WP-MDB07_PROJECT_EMPLOYEE_DIRECTORY_READ_AUDIT.md` — confirms the responsible-person autocomplete endpoint is already PROJECT-context-bound; no duplicate conversion.
- `WP-MDB07_SYSTEM_READINESS_ROLE_AWARE_AUDIT.md` — System Readiness conversion deferred pending a role-aware CENTRAL/PROJECT diagnostic and UI contract.
- `WP-MDB07_EXECUTIVE_DASHBOARD_PORTFOLIO_READ_AUDIT.md` — current Executive Dashboard conversion disposition; deferred pending employee identity and portfolio completeness/provenance decisions.
- `WP-MDB07_BOOTSTRAP_CENTRAL_CONTEXT_READ_AUDIT.md` — confirms bootstrap is already CENTRAL-context-bound.

The older `WP-MDB07_CROSS_PROJECT_WORKLOAD_EXECUTIVE_DASHBOARD_AUDIT.md` remains as historical/shared dependency evidence. Use the newer Executive Dashboard audit and the current status/scope trackers for the latest disposition.


- `WP-MDB07_PROJECT_PROVISIONING_ENTRYPOINT_AUDIT.md` — static trace of the Project Register create/update/read paths against the accepted MDB04 provisioning design and current MDB07-06E1 fingerprint checkpoint.
- `SOURCE_CODE/ProjectProvisioningRequest.gs` and `tests/project_provisioning_request.test.js` — pure versioned Project Register request normalization/fingerprint contract and focused regression specification; native Node regression suite passed 8/8 on Node v22.16.0; exact source/test Git blob hashes verified.
- `SOURCE_CODE/ProjectProvisioningCentral.gs` and `tests/project_provisioning_central.test.js` — typed CENTRAL Project/creator-assignment/registry reservation and append-only operation-journal primitives; focused native Node regression suite passed 14/14 on Node v22.16.0; final review pending.

- `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md` — E3 contract audit for PROJECT V2 initializer, trusted descriptor, metadata provenance, read-only verifier and Node failure-injection plan.