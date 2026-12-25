# WP-MDB06 — Portfolio Aggregation & Security Design

**Status:** In Progress — Design Only  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** WP-MDB05 — Closed / Accepted, Design Complete (2026-12-25)  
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

- Start date: 2026-12-25
- Current status: In Progress — Design Only
- Evidence produced: Initial source-to-metric inventory; portfolio endpoint and data-ownership baseline; initial decisions/risks register
- Findings opened / closed: 6 / 0 (initial source/design findings)
- Tests: Not run; static review only
- Blockers: full metric parity and source-consumer mapping; project fan-out and partial-result contract; Employee_ID global uniqueness evidence; measured fan-out/latency/quota profile; cross-project isolation test specification
- Exit audit: Not started
- Owner decision: Pending

## 8. Opening checkpoint — 2026-12-25

WP-MDB06 formally starts following the owner's acceptance and closure of WP-MDB05. This package remains design-only and bounded to existing portfolio/reporting behavior, secure project scope, multi-database aggregation, partial/stale/failure semantics, data minimization, audit lineage and measured Apps Script execution constraints.

### 8.1 Source evidence reviewed

- `SOURCE_CODE/Code.gs`: `apiGetPortfolioData`, `apiGetProjectRegisterData`, `apiGetExecutiveDashboardData`, `apiGetAlertThresholdsData`, `apiGetScheduleRiskData`, `apiGetCrossModuleWorkData`, `apiGetProcurementFinancialData`, `apiBuildUnifiedPmoDigest` and `apiDispatchPmoDigestEmail`.
- `SOURCE_CODE/Security.gs`: authenticated user context, project assignment resolution, role/module permission checks and page access.
- `SOURCE_CODE/PmoSnapshots.gs`: current metric composition, project/portfolio snapshot scope and saved-snapshot filtering.
- `SOURCE_CODE/PmoEscalations.gs`: project versus portfolio escalation filtering, portfolio authority and linked-project visibility.
- `SOURCE_CODE/PmoDigestTriggers.gs` and `SOURCE_CODE/DigestDispatchLedger.gs`: current single-schedule trigger and dispatch idempotency/UNKNOWN handling.
- Relevant existing tests inspected, not run: `pmo_snapshot_scope.test.js`, `pmo_snapshot_idempotency.test.js`, `pmo_digest_dispatch_ledger.test.js`, `pmo_digest_dispatch_integrity.test.js`, `schedule_risk_schema_v2.test.js` and `team_workload_server_validation.test.js`.

### 8.2 Initial findings

- **F06-01 — Central-first authorization is mandatory:** current shared-workbook portfolio handlers can load project-owned rows before filtering to the user's visible Project_ID set. The target must filter and authorize centrally before opening any PROJECT workbook; output filtering after reads is insufficient.
- **F06-02 — Every project read requires a verified registry binding:** use the accepted MDB03 server-created context and fail-closed MDB04 registry/manifest verification. No client-supplied Spreadsheet_ID or active-workbook fallback.
- **F06-03 — Module permissions remain independent:** project assignment or Portfolio.view does not grant every module. Apply each source module's permission before reading its records and maintain the existing financial/procurement/report/workload visibility differences.
- **F06-04 — Partial and stale aggregation needs explicit coverage:** inaccessible or incomplete authorized project sources must not be silently omitted or treated as zero. The target must expose coverage, source status and as-of/watermark, aligned with MDB02 Summary_Completeness_Status.
- **F06-05 — Employee_ID global uniqueness is unproven:** current executive/alert roll-ups fall back to Employee_Name when Employee_ID is blank. MDB02 ADR 19.12 prohibits cross-project person merging by display name. Do not claim complete portfolio overload/utilization until Employee_ID uniqueness/stability is evidenced; otherwise report that measure as unavailable/partial.
- **F06-06 — Nested reports repeat source reads:** digest and snapshot composition call other public report APIs, which repeat authentication, permission and source reads. The target design should compose reusable internal read services under one already-authorized request context and one per-project read snapshot, without weakening service permissions or writing data during a read.

### 8.3 Initial design baseline

The first source-to-metric mapping and proposed aggregation controls are recorded in:
- `DOCUMENTATION/WP-MDB06_PORTFOLIO_METRIC_SOURCE_AND_AGGREGATION_MATRIX.md`
- `DOCUMENTATION/WP-MDB06_DECISION_AND_RISK_REGISTER.md`

This is an initial evidence checkpoint, not a completed aggregation design or an exit audit. No source/test changes, test execution, live Sheets/Drive reads, performance measurement or operational tuning occurred.
