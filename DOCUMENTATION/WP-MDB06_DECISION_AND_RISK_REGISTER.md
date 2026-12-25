# WP-MDB06 — Portfolio Aggregation & Security Decision / Risk Register

**Status:** In Progress — Design Only  
**Updated:** 2026-12-25  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Inherited binding decisions

- One portfolio, one Web App, one persistent CENTRAL control plane and one PROJECT workbook per project.
- MDB02 central/project ownership and summary provenance; MDB03 trusted project context and authorization-before-resolution; MDB04 unique registry binding, initializer, verifier and ACTIVE lifecycle predicates are binding.
- MDB05 is Closed / Accepted — Design Complete. Use target V9 / CENTRAL V2 / PROJECT V2, not the superseded V1 presentation contracts.
- Client Presentation is retired from future active design. Keep the Client role/PPCS grants; no presentation route/index/API reappears.
- PPC_HEALTH_V1 is owner-approved as the derived health policy; do not recompute or override it with another portfolio score.
- No new portfolio modules or KPIs. Zero-cost tooling. No implementation/live operations in MDB06.

## 2. Initial design decisions

| ID | Decision | Rationale / control | Status |
|---|---|---|---|
| MDB06-D01 | CENTRAL-first project visibility and authorization before any PROJECT database open. | A project is in the request scope only when visible through the trusted central user context and any requested filters. Output filtering after bulk reads is not sufficient. | Selected design baseline |
| MDB06-D02 | Independently gate every source module for each project read. | Project assignment and Portfolio.view do not grant WBS, finance, procurement, workload, risk, deliverable, milestone or report data. Preserve per-module permission differences. | Selected design baseline |
| MDB06-D03 | A PROJECT database is opened only via one verified central registry binding and a server-created MDB03 context. | Require one ACTIVE Project_ID binding, unique Project_Database_ID/Spreadsheet_ID, current verification, V9/V2 manifest hash and matching Project_Database_Metadata. No client Spreadsheet_ID or active-workbook fallback. | Selected design baseline |
| MDB06-D04 | Start with bounded sequential fan-out and per-request project-source reuse. | Open each authorized PROJECT at most once per report request, read only required allowlisted tables, reuse one authorized read context for nested report composition. Do not assume parallel opening is faster or safe without measurements. | Proposed; validate in MDB08 |
| MDB06-D05 | Preserve current report/KPI semantics; introduce no new metrics. | Use the metric/source matrix as parity baseline. Missing schema fields such as Procurement_Logistics.Delivery_Status remain unavailable; do not invent aliases. | Binding scope rule |
| MDB06-D06 | Explicit source coverage and fail-closed partial/stale reporting. | A missing/inaccessible authorized project source is not zero or an empty project. Expose coverage and source state; do not silently reduce the denominator or label a covered subset as the whole portfolio. | Selected design baseline |
| MDB06-D07 | Use CENTRAL derived project summary read-models for progress/health. | Read Overall_Planned_Progress, Overall_Actual_Progress and PPC_HEALTH_V1 Project_Health with the existing five provenance fields. Never derive a competing KPI from a different incomplete data set. | Binding inherited contract |
| MDB06-D08 | Do not merge people across projects by Employee_Name. | Only use Employee_ID after stable global uniqueness/completeness is proven. Until then people-level cross-project overload/utilisation is unavailable or partial. | Binding inherited limitation |
| MDB06-D09 | No cross-user report cache in initial design. | First measure source reads, latency, row counts and permission/revocation behavior. Any later cache must be user/scope and watermark bound. | Proposed baseline |
| MDB06-D10 | Mixed-scope Escalations and PMO_Snapshots are routed by record scope. | CENTRAL portfolio parent/link/snapshot records remain central; PROJECT records remain local. Preserve linked-project visibility and portfolio governance authority. | Binding inherited contract |
| MDB06-D11 | Report composition stays read-only; snapshots and digest sends remain explicit side effects. | Do not capture snapshots, send email, create schema tabs or recalculate source rows from a page read. Preserve dispatch request key and UNKNOWN/no-blind-resend. | Binding inherited contract |
| MDB06-D12 | Fan-out caps, batch sizes and performance targets remain measurement-gated. | Google quotas are hard constraints but do not determine the safe project count by themselves. Establish latency/row-volume baselines in authorized non-production validation before fixing a count. | Proposed; test in MDB08 |

## 3. Initial findings and risks

| ID | Type | Description | Impact / control | Status |
|---|---|---|---|---|
| F06-01 | Security finding | Current portfolio and Project Register paths can read shared project-owned rows before filtering visible project IDs. | Target must derive allowed Project_ID set from CENTRAL before opening PROJECT DBs. | Open for full call-site reconciliation |
| F06-02 | Architecture finding | Existing V8 functions still use one active workbook; none provide target multi-DB fan-out. | Do not present current single-workbook code as already isolated. | Open |
| F06-03 | Data-integrity limitation | Employee_ID global uniqueness is not evidenced; current executive/alert aggregation falls back to names. | No complete cross-project people-overload metric until a controlled ID audit passes. | Open |
| F06-04 | Availability risk | Current metrics do not consistently carry per-project unavailable/stale coverage through the whole report/digest. | Add explicit partial/stale result and coverage contract before implementation. | Open |
| F06-05 | Performance risk | Nested digest/snapshot/report calls repeat reads and permission/context setup. | Shared internal service composition and per-project read reuse; measure before any fan-out cap. | Open |
| F06-06 | Scope/scheduler risk | Current digest scheduler stores a single project config in Script Properties. | Reconcile with MDB02 central per-project/PORTFOLIO config and one bounded global scheduler. | Open |

## 4. Additional risks to validate

| ID | Risk | Required control/evidence |
|---|---|---|
| R06-01 | Unauthorized cross-project read through caller-supplied Project_ID or cached data. | Server-derived authorized set; no client Spreadsheet_ID; negative tests prove no unauthorized open/read. |
| R06-02 | A failed project is silently dropped, causing false portfolio totals or false "no risks". | Complete expected-set denominator; explicit partial/unavailable state, source reasons, as-of/watermark; never zero-fill. |
| R06-03 | A stale summary or mismatched registry is displayed as current. | Registry and schema/metadata verification plus source watermark and calculation version validation on every request or trusted refresh. |
| R06-04 | Employee display names merge different people or split one person across projects. | No name-based identity; use Employee_ID only after global stability/uniqueness proof. |
| R06-05 | Broad fan-out breaches Apps Script runtime/concurrency/service quotas. | Sequential bounded fan-out, per-request read reuse, summary projection, time-budget stop and measured project-volume tests. |
| R06-06 | Data from restricted finance/procurement/workload modules leaks in combined reports. | Independent permission gates per module; build per-user allowed field/source projection before aggregation. |
| R06-07 | Table-schema/compatibility differences produce misleading counts or zero values. | V9/V2 hash check, fail-closed source status and explicit schema diagnostics. |
| R06-08 | Portfolio Escalation/PMO_Snapshot records duplicate or bypass link/scope rules. | Record-scope selectors, unique record owner, linked-project filtering and explicit PORTFOLIO authorization. |
| R06-09 | A digest email may have been accepted while the ledger remains unconfirmed. | Preserve UNKNOWN and at-most-once behavior; no automatic resend. |
| R06-10 | Repeated aggregation services create inconsistent reads from changing project workbooks. | One per-project read context/watermark per request; if data changes during capture, downgrade/abort according to snapshot contract. |
| R06-11 | Legacy unattributed Audit_Logs are incorrectly assigned to projects. | Keep `LEGACY_UNATTRIBUTED`; never infer Project_ID from Record_ID. |
| R06-12 | Cache or persisted summary outlives access revocation/source update. | No initial cross-user cache; later cache must authenticate first and include permission, registry, source watermark and calculation version in key/invalidation. |

## 5. Quota/performance evidence boundary

Google's currently published Apps Script guidance (reviewed 2026-12-25) reports a six-minute standard script runtime, limits of 30 simultaneous executions per user and 1,000 per script, 20 triggers per user per script, and total daily trigger runtime of 90 minutes for consumer accounts / six hours for Google Workspace. Limits may change and account-level conditions matter. These are ceiling constraints, not recommended per-request fan-out values.

Google recommends batching spreadsheet operations and minimizing service calls. No production-like latency, row-volume, concurrency, spreadsheet-open or quota measurement was performed in this package opening. Do not set a hard-coded project fan-out cap or claim capacity until a controlled non-production benchmark is separately authorized and recorded.

References:
- Google Apps Script, Quotas for Google Services: https://developers.google.com/apps-script/guides/services/quotas
- Google Apps Script, Best Practices: https://developers.google.com/apps-script/guides/support/best-practices

## 6. Owner decision / open questions

No new user decision is requested at this opening checkpoint. The existing decisions in MDB02–MDB05 bind this design. Any truly necessary scope/permission/schema change must be isolated, evidence-backed and submitted for approval before implementation. Do not reopen accepted architecture or add new portfolio metrics.

## 7. Evidence boundary

Static source/document review only. No source/test edits, tests, Apps Script runtime, live Sheets/Drive reads, fan-out/performance measurements, triggers, digest email, snapshot capture, deployment, merge or production operation occurred.
