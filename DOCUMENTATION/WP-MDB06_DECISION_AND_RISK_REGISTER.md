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


## 8. Reconciliation decisions — 2026-12-25

| ID | Decision | Rationale / control | Status |
|---|---|---|---|
| MDB06-D13 | Treat browser-supplied Project_ID only as a requested business scope, never as a database selector or authorization proof. | Static UI call-site review confirms multiple APIs receive selectedProjectId; server must re-derive assignment/portfolio authority and registry binding before local lookup/open. | Selected design baseline |
| MDB06-D14 | Preserve existing CENTRAL role/page/module/action policy; do not invent a role-name shortcut or blanket portfolio grant. | Role_Permissions and active Project_Assignments remain authoritative. Administrator, Project Director and assigned users all pass registry/lifecycle gates; module/action permissions remain independent. | Selected design baseline |
| MDB06-D15 | Use central project summary only when provenance matches the trusted project registry and source contract. | Validate source DB identity, manifest, watermark, as-of and calculation version; presence in Projects does not prove freshness. | Selected design baseline |
| MDB06-D16 | Portfolio snapshot and project snapshot remain separate record scopes with one authoritative owner. | PORTFOLIO snapshot records are CENTRAL; project snapshots remain local; no duplicate or inferred ownership. | Binding inherited contract |
| MDB06-D17 | Digest preview, dispatch, ledger read, schedule status and schedule save remain distinct operations. | Preview is read-only; dispatch is an explicit external side effect; ledger reads do not reconcile; schedule changes are explicit central mutations. | Selected design baseline |

### 8.1 New/clarified risks

| ID | Risk / limitation | Control / evidence still required |
|---|---|---|
| R06-13 | Browser-selected project scope is mistaken for authorization, permitting IDOR-style cross-project access. | Negative tests must prove unauthorized Project_ID causes no registry detail disclosure and no PROJECT open/read. |
| R06-14 | A global portfolio role or Administrator shortcut bypasses module gates or project registry verification. | Test Administrator and portfolio-authorized management role against each source permission and invalid registry state. |
| R06-15 | Portfolio digest/snapshot composes reports with inconsistent permissions or repeated source snapshots. | Internal service composition must carry the same authorized context, module allowlist, source watermark and coverage envelope. |
| R06-16 | CENTRAL summary is treated as current although its project DB binding or source watermark changed. | Verify summary provenance against current registry/manifest and the agreed source watermark; fail closed on mismatch. |
| R06-17 | UI caller assumptions or fallback paths omit a required scope/permission gate. | Reconcile all direct and nested API callers, UI controls and scheduled job descriptors before MDB06 exit. |

## 9. Evidence checkpoint — UI consumers and inherited contract reconciliation

Static source inspection of `SOURCE_CODE/index.html` found direct consumers for Portfolio, Project Register, Executive Dashboard, Alerts, Schedule Risk, Cross-Module Work, Procurement/Financial, Escalations, Snapshots, Snapshot Capture, Digest Preview/Dispatch, Dispatch Ledger and Digest Schedule status/save. Exact call signatures and target scope rules are recorded in Section 12 of the portfolio metric/source matrix.

The accepted MDB03 endpoint authorization matrix confirms the target routing contract: central identity and assignment checks precede project resolution; registry ACTIVE/current verification and successful provisioning journal are mandatory even for Administrator; project-local record identity includes Project_ID; portfolio operations filter the authorized central project set before bounded fan-out; and portfolio-only records remain separately authorized.

Historical MDB03 V1 counts (CENTRAL 16/236; PROJECT 22/386) are superseded by the accepted MDB05 V9/V2 target manifests. MDB06 uses V9 (29 tabs/456 headers), CENTRAL V2 (15/222) and PROJECT V2 (21/373) with the approved hashes already recorded in the MDB05 owner/retirement records.

No source/test/schema/workflow changes, tests, live data operations, runtime checks or performance measurements were performed. Employee_ID proof and measured fan-out limits remain open.


## 10. Source call-graph findings — 2026-12-25

| ID | Type | Evidence | Required target control | Status |
|---|---|---|---|---|
| F06-07 | Performance/consistency | Digest calls Executive/Alerts/Schedule public APIs; snapshot metrics call Executive/Alerts/Schedule/Escalations; escalation calls Alerts/Schedule. | One authorized internal service graph and per-request/project read snapshot; no nested public API re-entry. | Open |
| F06-08 | Read-side-effect defect | Dispatch ledger GET marks stale PENDING rows UNKNOWN. | Ledger read is strictly read-only; explicit authorized reconciliation transition owns state mutation and audit. | Open |
| F06-09 | Security/identity | Scheduled trigger reads Script Properties and constructs an Administrator-shaped audit context. | Central digest configuration plus server-created scheduled-job principal/descriptor; no fabricated human Administrator authority. | Open |
| F06-10 | Read-path cost | Snapshot history GET invokes current metric composition; capture invokes composition and then the getter again. | Separate history retrieval, current metric composition and explicit capture service; reuse one source snapshot. | Open |
| F06-11 | Data quality | Digest presentation falls back to zero for values that may be unavailable/null. | Preserve null, completeness and reasons through DTO and rendering; only observed zero is zero. | Open |

These are source-backed design findings, not claims that the current single-workbook implementation is already multi-database. No source or tests were changed.


## 11. Unified request/response contract decisions — 2026-12-25

| ID | Decision | Control | Status |
|---|---|---|---|
| MDB06-D18 | One server-created immutable request context per public report request. | Authenticate/authorize once; derive the authorized set centrally; never serialize context or trust client database identifiers. | Selected design baseline |
| MDB06-D19 | One verified per-project read snapshot per request, reused by all internal report services. | Open each project once; read each required table once; nested digest/snapshot/escalation calculations consume the same normalized snapshot. | Selected design baseline |
| MDB06-D20 | CURRENT requires stable source watermark and verified registry/manifest/provenance. | Use accepted Project_Event_Outbox/Event_Sequence and source contract; do not invent a persisted watermark column or age threshold. | Selected design baseline |
| MDB06-D21 | Use one API response envelope while retaining endpoint-specific data fields. | Include scope, coverage, source results, existing completeness status, as-of, calculation version and bounded warnings. No schema change. | Selected design baseline |
| MDB06-D22 | Read APIs are side-effect free. | No lazy schema creation/repair, persisted recalculation, ledger mutation, snapshot capture, email or trigger changes during GET/read. | Selected design baseline |
| MDB06-D23 | Scheduled jobs have a distinct server-created principal. | Resolve central PMO_Digest_Configurations and reauthorize each scope at execution; never synthesize Administrator identity. | Selected design baseline |
| MDB06-D24 | Request-level authorization failures and project-level source failures have distinct handling. | Fail request before project lookup on authorization denial; preserve authorized failed sources in coverage with existing completeness states. | Selected design baseline |

### 11.1 Coverage semantics fixed for design
- Authorized project denominator is derived centrally after assignment/portfolio authority, lifecycle visibility and business filters.
- Required module permissions are checked before any source access. A missing required permission denies the composite operation; it is not hidden by shrinking the denominator.
- Attempted, current, stale, partial, unavailable and incompatible-schema sources are visible in coverage. Unauthorized projects never appear as unavailable.
- A valid observed zero is distinct from null/unavailable. Portfolio average progress is unavailable/partial when any required authorized source is invalid or unavailable.
- No source-level failure is silently omitted. A portfolio response with one failed source is PARTIAL; a complete aggregate cannot be labelled CURRENT.

### 11.2 Watermark limitation
Google Sheets provides no multi-workbook read transaction. One per-request source read plus before/after source watermark validation is the chosen consistency control, not a claim of atomic snapshot isolation. The exact deterministic watermark encoding must be formalized against the accepted Project_Event_Outbox/Event_Sequence contract before implementation. No numeric fan-out, timeout, row cap, TTL or age threshold is invented.


## 12. Additional side-effect and verification risks — 2026-12-25

| ID | Type | Evidence | Required target control | Status |
|---|---|---|---|---|
| F06-12 | Read-side schema mutation | `readPhase19RowsSafe_` calls `ensurePhase19Sheet_`; the helper creates the PMO snapshot tab/header when absent and can perform legacy header migration. `apiGetSnapshotsAndTemplatesData` invokes it on a read path. | Required role tabs are initialized explicitly; GET reports missing tab/header as schema integrity/availability failure and never creates or repairs. | Open |
| F06-13 | Read contention | `apiGetEscalationsData` wraps its read-only composition in `withWbsExecutionMutationLock_`. | Use no mutation lock for pure reads; if a read needs a coordination primitive, define it separately and measure contention. Do not hold a global script lock across multi-project fan-out. | Open |


## 13. Deterministic source-watermark design baseline — 2026-12-25

**MDB06-D25 — Selected design baseline:** derive a transient `OUTBOX_WM_V1` token from verified local metadata (schema version/hash and project/database identity) plus a canonical SHA-256 digest of the complete ordered immutable `Project_Event_Outbox` mutation envelope. Exclude delivery-only lifecycle fields. Include mutation status so PREPARED/COMMITTED/ABORTED/UNKNOWN transitions are visible. No new persisted field or table.

The read protocol computes watermark A before business-table extraction and B after. CURRENT requires A=B, unchanged registry/manifest binding, valid source records and no PREPARED/UNKNOWN/RECONCILIATION_REQUIRED mutation at either boundary. Equal watermarks do not override an unresolved event. Delivery-only changes do not invalidate business-source consistency.

Full outbox scanning is the correctness baseline; its cost is unmeasured. No hash-chain, cached checkpoint, extra schema, TTL or shortcut is selected. MDB07 must pin canonicalization/hash test vectors; MDB08 may measure cost in an authorized non-production copy and propose an evidence-backed optimization separately.

Limit: this protocol detects only source changes represented by the accepted outbox. It is not a multi-workbook transaction and cannot prove integrity against out-of-band manual edits or privileged rewrite of both data and outbox.


## 14. Evidence-gate disposition — Employee_ID and Event_Hash — 2026-12-25

- **Employee_ID global uniqueness: NOT PROVEN / BLOCKED.** Static source review confirms the current code permits blank Employee_ID and uses Employee_Name fallback in cross-project workload paths. No authorized live or complete source-data audit was performed in MDB06. A static code inspection or partial sample cannot prove global uniqueness/stability. Target portfolio person-level utilization must remain unavailable/partial and must never merge by Employee_Name until a separately authorized, complete source audit proves uniqueness and stability across all active PROJECT databases.
- **Event_Hash writer/reader algorithm: NOT FROZEN.** MDB02 defines an immutable canonicalized event envelope and Event_Hash field but does not specify the exact hash algorithm or canonical serialization. MDB06 outer OUTBOX_WM_V1 uses SHA-256 over its own canonical serialization and includes the stored Event_Hash as an input. MDB07 must define the event writer/reader algorithm and test vectors before claiming Event_Hash content verification.

Neither evidence gate authorizes live database access, data repair, schema change or source implementation.


## 15. UI RPC gateway contract — 2026-12-25

**MDB06-D26 — Selected design baseline:** retain one closed dashboard RPC gateway and explicit server API allowlist. Every public method is mapped to a server-defined argument/request schema and operation descriptor. Authentication context, typed scope, database binding and module/action allowlist are server-created; browser arguments may narrow filters only and cannot choose authority or storage. The gateway authenticates; each operation still enforces page/project/module/action and registry/manifest/lifecycle authorization before project open. This preserves the existing dashboard RPC architecture without introducing another transport or public API surface.


## 16. Scheduled and mutation lifecycle completion — 2026-12-25

The source lifecycle review refines existing decisions D11, D17, D22 and D23 without expanding the target feature set.

- Scheduled digest status is a read-only status query with current-user-limited trigger inventory. Schedule save is a privileged mutation that can partially complete: replacement trigger creation, Script Properties persistence, old-trigger cleanup and audit are separate steps. The worker validates event/config trigger identity, builds the digest and invokes the email dispatch ledger.
- The scheduled worker is not a browser RPC call. Its current synthetic Administrator-shaped audit context is not a valid human principal. MDB07 must resolve the accepted CENTRAL `PMO_Digest_Configurations` contract at run time and create a distinct server-side scheduled principal/job descriptor, then reauthorize scope, recipient policy, registry and module access.
- Snapshot history GET currently recomputes current metrics and reaches a schema-ensure helper; capture is a separate idempotent write with audit/compensation and a post-write refresh. The target must separate history, current metrics and capture.
- Escalation GET takes a WBS mutation lock and recursively calls alert/schedule APIs. Target reads must be lock-free with shared internal service context; escalation upsert remains an explicit write command.
- Dispatch-ledger GET changes stale PENDING rows to UNKNOWN. Explicit reconciliation changes state first and audits afterward; audit failure does not undo the committed ledger transition. Preserve evidence-first/no-blind-repeat behavior.

| ID | Risk / limitation | Control / evidence still required |
|---|---|---|
| F06-14 | Legacy per-project trigger/configuration replacement can partially complete across trigger creation, Script Properties persistence, cleanup and audit; current-user trigger inventory is not global proof. | Retire the legacy pattern. MDB07 must implement one bounded global scheduler with CENTRAL PMO_Digest_Configurations, only global trigger metadata in Script Properties, truthful Config_Status/Config_Error_Code and idempotent recovery. T29 verifies the accepted global-scheduler contract; no per-project triggers. No trigger operation is to be executed during MDB06. |

MDB06 regression inventory now contains T01–T29. F06-01–F06-14 remain open; none is closed by static design review. No tests, source changes, live operations or external dispatch occurred.


## 17. Internal consistency audit — 2026-12-25

The formal internal audit is recorded in `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md`. It reconciles MDB02–MDB05 ownership, authorization, lifecycle, schema, snapshot, digest and health contracts against MDB06 matrix Sections 3–18. The audit found the target scheduler regression wording needed one correction: T29 now tests the accepted single bounded global scheduler and CENTRAL `PMO_Digest_Configurations`, not legacy per-project trigger replacement. `Config_Status` / `Config_Error_Code` remain the existing configuration-state fields; no new schema is introduced.

**Audit result: HOLD — internal consistency review complete; owner acceptance pending.** Design-level metric mapping, central-first access, coverage/partial semantics and T01–T29 specification pass. Numeric fan-out/row-volume limits remain unmeasured for separately authorized MDB08 validation. Employee_ID global uniqueness remains NOT PROVEN/BLOCKED; Event_Hash writer/reader canonicalization remains an MDB07 prerequisite. F06-01–F06-14 remain 14 open / 0 closed; no test or source remediation is claimed. MDB06 remains In Progress — Design Only.

## 18. Owner acceptance and package closure — 2026-12-26


## WP-MDB06 owner acceptance and formal closure — 2026-12-26

**Owner decision: ACCEPTED.** The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the documented residual risks and later-stage dependencies. WP-MDB06 is **Closed / Accepted — Design Complete**. This supersedes the audit-time HOLD / owner-acceptance-pending disposition.

The following remain open and are carried forward: Employee_ID global uniqueness is NOT PROVEN/BLOCKED; cross-project workload must never merge by Employee_Name. Event_Hash writer/reader canonicalization and test vectors remain an MDB07 prerequisite. OUTBOX_WM_V1 cannot detect out-of-band business-row edits or provide multi-workbook transaction isolation. Numeric fan-out/row-volume performance remains unmeasured and belongs to separately authorized MDB08 non-production validation. F06-01–F06-14 remain open implementation findings; T01–T29 remain specifications only and were not run.

This is design-package closure only. It does not authorize MDB07 implementation, source/test/schema/workflow changes, test execution, live Sheets/Drive access or mutation, trigger operations, email, snapshot capture, ledger reconciliation, browser/runtime checks, benchmarks, migration, merge, deployment or cutover. Those actions retain their separate gates and explicit authorization requirements. All work remains on the existing branch under the zero-cost policy.
