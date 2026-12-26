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


## 9. Reconciliation checkpoint — UI and authorization contract — 2026-12-25

### Evidence reviewed
- Re-fetched the branch and confirmed it remained identical to the prior MDB06 baseline before documentation updates.
- Re-read the MDB06 scope, metric/source matrix, decision/risk register, development status, MDB03 scope audit and MDB03 endpoint/storage/authorization matrix.
- Inspected the current branch `SOURCE_CODE/index.html` (13,060 lines) and identified direct UI consumers for all major MDB06 portfolio/reporting surfaces, including Portfolio, Project Register, Executive Dashboard, Alerts, Schedule Risk, Cross-Module Work, Procurement/Financial, Escalations, Snapshots, Snapshot Capture, Digest Preview/Dispatch, Dispatch Ledger and Digest Schedule status/save.
- Confirmed exact API call signatures and caller-supplied Project_ID usage in matrix Section 12.
- Reconciled inherited MDB03 access contract: central identity/assignment and permission checks precede registry resolution; registry ACTIVE/current verification and successful provisioning journal are mandatory for every actor including Administrator; project local IDs are scoped by Project_ID + Entity_Type + Record_ID; portfolio scope is filtered centrally before bounded fan-out.
- Reconciled historical schema count wording: MDB03 V1 counts are historical; MDB06 uses accepted MDB05 V9 / CENTRAL V2 / PROJECT V2 contracts only.

### New design conclusions
- Browser-selected Project_ID is a requested business scope only. It is never proof of assignment, portfolio authority or a database binding.
- Role names do not independently confer global/module access. Existing central Role_Permissions, active Project_Assignments, page gates, module gates and action gates remain authoritative.
- Portfolio and project snapshot history have separate owners; PORTFOLIO snapshots are CENTRAL and project snapshots remain local.
- Digest preview, dispatch, ledger read, schedule status and schedule save are distinct read/write/side-effect operations. Ledger reads must not reconcile or mutate dispatch state.
- A central summary is current only when source database identity, manifest, watermark, as-of and calculation version satisfy the trusted registry/source contract. No age threshold or cache TTL is invented.
- PPC_HEALTH_V1 remains the single approved health policy; portfolio endpoints consume its central derived result and provenance rather than generating a competing health score.

### Remaining work / limitations
- Complete nested internal call-graph and scheduled-job descriptor reconciliation; direct UI consumers alone do not close that requirement.
- Prove Employee_ID global uniqueness/completeness through a separately authorized evidence gate; until then, no cross-project person merge.
- Establish numeric fan-out/time/row-volume limits only through separately authorized non-production measurement. No performance measurement was performed here.
- Complete the test specification for role/module denial, unauthorized no-open, registry mismatch, source watermark mismatch, partial coverage, mixed-scope snapshots/escalations, and digest UNKNOWN.
- Static evidence only. No tests were run. No source/test/schema/workflow changes, live Sheets/Drive reads, runtime, browser, trigger, email, snapshot or performance operation occurred.


## 10. Nested call-graph findings — 2026-12-25

The static call-graph review of the portfolio reporting services confirmed five additional findings, bringing the MDB06 finding register to **11 open findings / 0 closed**:

- F06-07: Digest, snapshot and escalation composition recursively call public report APIs, repeating authorization/context resolution and source reads.
- F06-08: Dispatch ledger GET changes stale PENDING rows to UNKNOWN; read and state transition must be separated.
- F06-09: Scheduled digest uses legacy Script Properties and an Administrator-shaped synthetic audit context; target requires a central configuration and a server-created job identity.
- F06-10: Snapshot history GET recomputes current metrics through nested reports; saved history retrieval must not trigger an expensive report graph.
- F06-11: Digest text uses zero fallbacks for nullable/unavailable values; target output must preserve null and explicit completeness/coverage.

Evidence paths: `SOURCE_CODE/Code.gs`, `SOURCE_CODE/PmoSnapshots.gs`, `SOURCE_CODE/PmoEscalations.gs`, `SOURCE_CODE/PmoDigestTriggers.gs`, `SOURCE_CODE/DigestDispatchLedger.gs`. Detailed evidence and target controls are in metric matrix Section 13 and decision/risk register Section 10.

No tests, source/test/schema/workflow changes, runtime, live Sheets/Drive, trigger, email, snapshot capture or performance measurement were performed.


## 11. Unified service/response design checkpoint — 2026-12-25

The unified request lifecycle, internal service composition, per-project read snapshot, source watermark consistency, API response envelope, coverage denominator, error/partial-result semantics and read/write boundary are now specified in metric matrix Section 14 and decisions D18–D24.

The design reuses accepted MDB02 contracts: PROJECT Project_Event_Outbox/Event_Sequence for source event/watermark evidence; central Projects five-field summary provenance; CENTRAL portfolio PMO_Snapshots 18-column coverage/watermark contract; CENTRAL PMO_Digest_Configurations and PMO_Digest_Dispatches; and project-local versus portfolio record ownership.

No new tables, columns, modules, KPIs or completeness enums are proposed. The API response envelope is transient DTO only. Google Sheets has no multi-workbook read transaction; stable before/after watermark validation is required and does not claim atomic snapshot isolation.

Remaining: map every regression case to API/service boundary and expected source-open/read count; finish full endpoint/call graph and scheduled job reconciliation; verify exact watermark encoding against the accepted outbox contract; resolve Employee_ID uniqueness evidence gate; retain measured fan-out/latency limits for separately authorized MDB08. Static design only; no tests or live operations.


## 12. Regression traceability and additional read-path findings — 2026-12-25

The first complete MDB06 regression specification is recorded in matrix Section 15 (T01–T28), including expected project-open/read counters, coverage and no-leak assertions. Existing snapshot/digest/schedule/workload tests are mapped for reuse; new multi-database context and aggregation tests remain required. No tests were run.

Two additional source-backed findings were opened:
- F06-12: PMO snapshot history read calls a helper that can create the missing snapshot tab/header or perform legacy header migration. Target read APIs must never initialize or repair schema.
- F06-13: Escalation GET uses a WBS mutation lock despite being a read composition. Target pure reads must not hold mutation locks across project fan-out.

Total MDB06 findings: **13 open / 0 closed**. All evidence is static source review. No implementation or live operations.


## 13. Watermark design checkpoint — 2026-12-25

The exact deterministic watermark representation is now specified in metric matrix Section 16 and decision MDB06-D25. It uses only the accepted local metadata and complete ordered immutable Project_Event_Outbox envelope; it adds no persisted schema. A before/after watermark pair and unresolved-mutation gate determine CURRENT eligibility. Delivery-only status changes are excluded; mutation-state transitions are included. Full outbox scanning is the correctness baseline; performance cost remains unmeasured and is reserved for separately authorized MDB08 non-production measurement.

The watermark's limits are explicit: it cannot detect business-row changes that bypass the outbox or prove a distributed transaction. Writer/reader canonicalization and hash test vectors remain MDB07 implementation obligations.


## 14. Evidence-gate disposition — 2026-12-25

Employee_ID global uniqueness remains **NOT PROVEN / BLOCKED**: source code permits blank IDs and uses Employee_Name fallback; no complete live multi-database source audit is authorized or performed. Portfolio person-level workload/utilization cannot be labelled complete or merged by name.

The MDB02 outbox contract requires Event_Hash on a canonicalized immutable envelope but does not freeze its exact algorithm or canonical byte serialization. OUTBOX_WM_V1 includes the stored Event_Hash in the outer SHA-256 digest; MDB07 must define/pin writer-reader Event_Hash semantics before claiming per-event hash verification. These remain implementation dependencies, not a reason to add schema in MDB06.


## 15. UI gateway and direct-consumer checkpoint — 2026-12-25

Static reconciliation of index.html and Security.gs confirms a single dashboard RPC gateway (`PMS_SERVER_RUN` → `apiDispatch`) with a closed server-side allowlist. There are 77 identifier-referenced API methods plus three explicit string-dispatched authentication methods, for 80 distinct UI RPC method names; all are allowlisted or explicitly permitted login/logout operations. The gateway authenticates and constrains method names but does not replace operation-specific page, assignment, module, action, registry, manifest and lifecycle checks.

Direct report consumers across all MDB06 portfolio/report surfaces are confirmed. D26 records the target requirement that method schemas, typed scope and authority be server-defined; client arguments may narrow but never expand scope or choose storage. Static only; no browser/test execution.


## 16. Scheduled-job and side-effect exit evidence — 2026-12-25

The static lifecycle review now covers scheduled digest status/save/worker, digest dispatch reservation and reconciliation, snapshot history/capture, and escalation read/upsert.

- Scheduled digest is a background worker, not a browser RPC request. Current configuration is legacy Script Properties; the worker uses trigger event identity and a current-user-visible trigger inventory, builds the digest, then performs an email side effect through the dispatch ledger. Current audit context is synthetic Administrator-shaped and must be replaced by a server-created scheduled principal under the accepted CENTRAL configuration contract.
- Schedule save is a multi-step privileged mutation (replacement trigger, configuration persistence, old-trigger cleanup, audit, status refresh) and can partially complete. T29 specifies the failure/recovery assertions.
- Snapshot history GET recomputes live metrics and can reach schema initialization/legacy migration. Capture is an explicit idempotent write with audit/compensation; its refresh path must not obscure a committed capture.
- Escalation GET takes a WBS mutation lock and composes nested public report APIs. Escalation upsert is an explicit write with parent/link compensation and audit.
- Dispatch-ledger GET changes stale PENDING state; reconciliation is explicit and can commit before its audit write fails.

**Exit status:** lifecycle inventory is complete at static source-review level. MDB06 remains **In Progress — Design Only** because the target architecture, security, data identity, coverage, watermark, test specifications and owner acceptance gates are not yet closed. T01–T29 are specifications only; no tests were run. F06-01–F06-14 remain open / 0 closed.


## 17. Formal internal consistency audit — 2026-12-25

The audit report is `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md`.

| Acceptance criterion | Result |
|---|---|
| Existing portfolio metrics have source/aggregation rules | PASS — design level |
| Central authorization precedes PROJECT database resolution/open | PASS — design level |
| Authorized inaccessible sources remain in coverage as unavailable | PASS — design level |
| Partial/stale/null/zero semantics use existing accepted statuses | PASS — design level |
| Fan-out/timeout/quota strategy | PARTIAL — sequential bounded strategy specified; numeric budgets unmeasured and deferred to separately authorized MDB08 non-production validation |
| Regression coverage | PASS — T01–T29 specified; not executed |
| Owner acceptance | PENDING |

The cross-document review reconciled the target scheduler with MDB02: one bounded global scheduler, CENTRAL `PMO_Digest_Configurations`, no per-project triggers, and Script Properties restricted to global trigger identity/cursor/lock metadata. T29 was corrected accordingly; F06-14 now describes legacy transition/partial-state risk only.

**Audit decision: HOLD — internal consistency audit complete; owner acceptance pending.** Employee_ID uniqueness remains NOT PROVEN/BLOCKED; Event_Hash writer/reader semantics remain an MDB07 prerequisite; numeric performance limits remain MDB08-only. These are disclosed dependencies, not silently passed execution evidence. F06-01–F06-14 remain open / 0 closed. MDB06 remains In Progress — Design Only. No source/test/schema/workflow edits, tests, live operations, triggers, email, snapshot capture, reconciliation, performance measurement, migration, merge or deployment occurred.

## 18. Owner acceptance and formal package closure — 2026-12-26


## WP-MDB06 owner acceptance and formal closure — 2026-12-26

**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.
