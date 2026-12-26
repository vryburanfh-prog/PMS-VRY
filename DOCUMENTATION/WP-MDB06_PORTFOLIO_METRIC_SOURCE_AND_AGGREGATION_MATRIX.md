# WP-MDB06 — Portfolio Metric Source and Aggregation Matrix

**Status:** Initial source-backed design baseline — In Progress  
**Date:** 2026-12-25  
**Branch:** `pms-multidb/project-isolated-databases`  
**Authority:** Accepted MDB02 architecture/ownership contracts; accepted MDB03 database-context/access design; accepted MDB04 registry/initializer design; owner-approved MDB05 V9/V2 migration and PPC_HEALTH_V1 policy.

## 1. Purpose and strict scope

Map the existing portfolio/report/reporting-digest outputs to their current source data, owning database, permission boundary, aggregation rule and target multi-database read behavior.

This work package is a **parity and security design**, not a feature programme. Preserve existing approved portfolio/report outputs and source semantics. Do not introduce new portfolio modules, KPIs, charts, alerts, new business registers or permission grants. A metric that cannot be safely calculated from available source data must be marked unavailable/partial; do not invent replacement data or broaden scope to create it.

## 2. Binding architecture inputs

1. One portfolio control-plane workbook and one PROJECT workbook per project, one Web App/codebase.
2. CENTRAL `Projects`, `Project_Assignments`, `Role_Permissions`, user/session records and `Project_Database_Registry` determine project identity, authorization, project set and database binding. Client input never selects a Spreadsheet_ID.
3. Project-owned execution records remain in the owning PROJECT workbook. Their cross-database identity is `Project_ID + Entity_Type + Record_ID`; local IDs alone are not cross-project keys.
4. Project access and module permissions are separate gates. Being assigned to a project does not grant every source module; `Portfolio.view` does not grant unassigned PROJECT data.
5. The central `Projects` row remains the portfolio register. `Overall_Planned_Progress`, `Overall_Actual_Progress` and `Project_Health` are derived read-model fields, not a second execution source. Use the accepted five summary provenance fields: `Summary_Source_Database_ID`, `Summary_As_Of`, `Summary_Source_Watermark`, `Summary_Completeness_Status`, `Summary_Calculation_Version`.
6. `Summary_Completeness_Status` retains the accepted values `CURRENT`, `STALE`, `PARTIAL`, `UNAVAILABLE`, `INCOMPATIBLE_SCHEMA`. Do not add another central completeness enum.
7. CENTRAL PMO portfolio snapshots use `Project_ID=PORTFOLIO` and the accepted 18-column V9 contract including coverage/watermarks/completeness/calculation version. PROJECT snapshots remain project-local in the original 14-column shape. No duplicate snapshot business records.
8. The selected target role manifests are V9 / CENTRAL V2 (15 tabs / 222 headers) and PROJECT V2 (21 tabs / 373 headers), with approved hashes recorded in MDB05 owner/retirement documents. MDB04 V1 counts are historical only.

## 3. Existing portfolio/report metric inventory

The table below is based on static source review of the current single-workbook implementation. It describes current behavior for parity assessment; the target multi-database behavior column is a design recommendation, not implemented functionality.

| Existing API / surface | Current source inputs | Existing outputs / calculation family | Required target access and aggregation |
|---|---|---|---|
| `apiGetPortfolioData` — Portfolio dashboard | CENTRAL `Projects`; project-owned Module/Activity/Task, Milestones, Risks, Issues, Deliverables | Total/active/completed/on-hold/delayed projects; projects ahead/behind; average actual WBS progress; count of projects with unavailable progress; delayed milestones; critical/high risks; open issues; pending deliverables; manager/client filters. Progress uses the source WBS projection and its configured weighting/measurement rules. | Filter and authorize the CENTRAL project set first. For each accessible project, read only its own required PROJECT sources; validate same-project WBS parent chain. Aggregate counts only over a known coverage set; never imply complete portfolio coverage when one source is unavailable. Use target central derived progress plus provenance when available. |
| `apiGetProjectRegisterData` — Project Register | CENTRAL `Projects`, assignments/context; PROJECT Module/Activity/Task | Project register rows with effective planned/actual WBS progress, Progress_Method, data-quality and unavailable-reason fields; optional archived rows for permitted privileged roles. | Apply Project_Register page access and central project visibility before opening project DBs. Each project's WBS summary must be independently authorized, registry-verified and provenance-bound. Archived inclusion retains its current role gate. |
| `apiGetExecutiveDashboardData` — Executive dashboard | CENTRAL `Projects`, `Project_Assignments`, project-aware `Audit_Logs`; PROJECT Team_Workload, Financial_Monitoring, Procurement_Logistics, Progress_Updates, Weekly_Reports, Module/Activity/Task | Per-project budget, committed, actual, variance and burn; procurement count; progress log and weekly report counts; effective planned/actual WBS progress; overallocated resources; filtered audit feed. Portfolio summary includes visible project count, budget/committed/actual/variance, overload count and visible audit count. Financial and procurement visibility are independently permission-gated. | Aggregate a scope-authorized summary for each project. Open only that PROJECT DB, validate its registry/manifest and read only module-authorized tables. Return compact project summary DTOs, not raw tables. Financial/committed totals stay unavailable when their permission/schema/data are unavailable; never substitute zero. |
| `apiGetAlertThresholdsData` — PMO alerts | CENTRAL Projects/assignment scope; PROJECT Team_Workload, Financial_Monitoring, Procurement_Logistics | Active resource allocation over threshold; budget overrun; high budget burn threshold; Manufacturing_Status and Logistics_Status delays. Existing thresholds are request options with current defaults (max allocation 100%, budget burn warning 85%); Procurement `Delivery_Status` is explicitly unavailable because it is not a canonical field. | Retain existing thresholds and category semantics. Require module-specific permissions before each source read. Cross-project resource utilization requires verified globally unique `Employee_ID`; do not merge by Employee_Name. Keep unavailable procurement status explicit; do not invent a Delivery_Status alias. |
| `apiGetScheduleRiskData` — Schedule risk | CENTRAL project scope; PROJECT Activity, Task, Milestones, Deliverables, Permits | Overdue and due-soon items over a bounded lookahead (current default 7 days, current source clamps 1–90). Current source date precedence: Activity baseline finish; Task forecast finish then baseline fallback; Milestone forecast date then baseline fallback; Deliverable internal/client submission dates; Permit expected approval and expiration. Completed/closed conditions suppress specified events. Invalid populated dates fail the report instead of being silently skipped. | Preserve exact date precedence/status semantics. Read only permitted PROJECT sources. An invalid date/schema/source must set the corresponding project result incomplete/unavailable; it must not silently remove an event and report no risk. Preserve project ID on every item. |
| `apiGetCrossModuleWorkData` — Cross-module work view | CENTRAL project visibility; PROJECT Activity, Milestones, Deliverables, Permits | Existing cross-module list with legacy ordered fallbacks for start/end/owner/progress fields, date lookahead and DONE/OVERDUE/DUE_SOON/ON_TRACK states. | Preserve existing field fallback order and output semantics; resolve aliases only where source schema confirms them. Do not treat a legacy alias as a new schema field or new metric. |
| `apiGetProcurementFinancialData` — Project commercial view | CENTRAL project/assignment authority; PROJECT Procurement_Logistics, Financial_Monitoring and Module; schema adapter/compatibility data | Procurement/financial detail with total procurement value, budget, committed, actual, variance and burn; delivery-state coverage and schema diagnostics. | Keep this project-scoped; apply each module permission before any local record read. Portfolio surfaces may consume only its permission-filtered compact summary. Do not export raw financial/procurement rows centrally. |
| `apiGetEscalationsData` — Escalations | CENTRAL portfolio `Escalations` and `Escalation_Project_Links`; PROJECT project-scope `Escalations`; project alert/schedule sources | Project and portfolio escalation records; visible linked-project subset; open and critical/high counts; suggested candidates built from high/medium alerts and overdue schedule items. | Route by record scope, not table name. Portfolio records/links remain central; project escalation rows stay local. Non-portfolio viewers receive only assigned linked project IDs and restricted notes; full cross-project governance details remain subject to the accepted portfolio-authority role/permission rule. |
| `apiGetSnapshotsAndTemplatesData` / `apiCapturePmoSnapshot` | CENTRAL project registry/summary plus project-local or central PMO_Snapshots according to scope; current metrics also consume dashboard, alert, schedule and escalation sources | Current metric snapshot (budget, committed, actual, variance, open escalations, overdue items, high alerts), saved snapshot history, idempotent capture keyed by request key. | Capture scope explicitly. Project snapshot is one PROJECT source; portfolio snapshot is a CENTRAL record with authorized project coverage, per-source watermarks and completeness. A partial portfolio snapshot must be visibly PARTIAL; never silently reduce the denominator or substitute project totals for a zero-valued project snapshot. |
| `apiBuildUnifiedPmoDigest` / `apiDispatchPmoDigestEmail` / scheduled digest | Existing Executive Dashboard, Alert Thresholds and Schedule Risk reports; central dispatch ledger; current one-project Script Properties schedule | Digest counts/summary, top alerts and schedule items; server-side body construction; request-key idempotent dispatch with PENDING/SENT/UNKNOWN protection. | Build from a shared authorized aggregation context without nested public API re-entry and repeated full reads. Configuration moves to accepted central per-project/PORTFOLIO `PMO_Digest_Configurations`; retain single bounded scheduler and central dispatch ledger. Dispatch side effects remain distinct from report reads and must never be retried blindly from UNKNOWN. |
| CENTRAL project progress/health read-model | CENTRAL `Projects` plus same-source PROJECT Module/Activity/Task and approved `PPC_HEALTH_V1` inputs | Overall planned/actual progress and Project_Health, each with source database ID, as-of, watermark, completeness and calculation version. | Read the approved central projection; do not independently recompute different progress/health semantics in each portfolio endpoint. Respect STALE/PARTIAL/UNAVAILABLE/INCOMPATIBLE_SCHEMA. Legacy stored V8 health is not a verified target calculation. |

## 4. Security and project-set contract

### 4.1 Apply project access before database access

For every portfolio request:

1. Authenticate and construct the server-side user context from CENTRAL identity/session and active `Project_Assignments`.
2. Check the required page and/or portfolio permission, plus the relevant source module permissions. A page grant or Portfolio.view grant is not a blanket grant to project financial, procurement, workload, WBS, audit or report tables.
3. Derive the visible Project_ID set from CENTRAL only: global-viewer scope where granted by the accepted server-side role policy, otherwise the user's active assigned project IDs. Apply the requested project/status/search/manager/client filters only within that authorized set.
4. Resolve each remaining Project_ID through the central `Project_Database_Registry`. Require exactly one matching ACTIVE binding, non-duplicated Project_Database_ID/Spreadsheet_ID, current successful verification, matching V9 / PROJECT V2 manifest hash and matching project-local `Project_Database_Metadata`.
5. Only then open that verified PROJECT database with a server-created immutable context. Never accept a client Spreadsheet_ID/databaseId, never fall back to the active workbook, and do not open a database that is outside the authorized set.
6. Independently enforce same-project references and module permission scope within each source. Re-check context before combining results; project-local IDs are not globally unique.
7. Return only the fields required by the current report surface, with source status and provenance.

An unauthorized Project_ID is denied without opening the database or revealing whether the registry/file exists. For an authorized project whose registry/source is missing, stale, suspended, incompatible or inaccessible, return a bounded unavailable/stale state without exposing raw file identifiers or internal errors.

### 4.2 Module permission and visibility

- Preserve existing page, module and action-level permission rules.
- Project assignment permits access to the project only; it does not bypass WBS, finance, procurement, workload, milestone, risks/issues, deliverables or report permissions.
- For multi-source reports, independently calculate which modules are visible. A missing financial permission is a restricted source, not a zero-valued financial result; procurement permission must not be inferred from financial permission or vice versa.
- Portfolio-level escalation visibility keeps the accepted Administrator/Project Director authority and linked-project filtering. Do not broaden the Client role or project manager role to global scope.
- Audit_Logs legacy rows have no original Project_ID. Preserve legacy unattributed rows as `LEGACY_UNATTRIBUTED`; never infer a project from Record_ID alone. Project-aware rows are filtered by their canonical Project_ID and user scope.

## 5. Aggregation, partial-result and freshness contract

### 5.1 Coverage denominator

Each request defines its expected source set as the complete set of authorized/visible projects after permitted user filters and source-module permissions. Record the total, successful/current, stale, partial, unavailable and incompatible counts for the applicable sources. Unauthorized projects are excluded before denominator construction and must not appear in response metadata.

### 5.2 No silent omission or zero-fill

- A missing, inaccessible, suspended, unverified or mismatched project database is not equivalent to an empty project.
- Do not silently remove an unavailable project and present a smaller denominator as the whole portfolio.
- Do not turn absent/invalid numeric data into zero unless the source contract explicitly defines zero as a valid observed value.
- A partial aggregate may show a calculated covered-subset value only when clearly labelled PARTIAL with coverage count/denominator and source as-of/watermarks. Where the surface cannot communicate coverage, return a null/unavailable aggregate rather than a misleading number.
- For Portfolio average progress, retain the existing conservative behavior: no complete average when any project in the authorized scope lacks a valid/current progress source. Do not divide only by available projects and call it the portfolio average.
- For derived Project_Health, preserve the owner-approved rule: current On Track is permitted only when all mandatory/applicable dimensions are verified GREEN from an approved consistent baseline and same source/watermark. Use the existing completeness values; do not force a health category for incomplete data.

### 5.3 Freshness and source watermark

- Current summaries must be bound to the registry Project_Database_ID, source manifest hash, source read-as-of, source watermark and calculation version.
- The same verified source/watermark basis must support both progress and health summaries for the same project request where those values are presented together.
- STALE values may be shown only with their original as-of time and explicit STALE status; do not relabel them current because they are still present in CENTRAL.
- No arbitrary universal age threshold is created by MDB06. Freshness uses the verified same-read watermark and agreed monitoring/refresh protocol; a separate operational age limit can be introduced only with evidence/approval.

## 6. Fan-out, consistency, timeout and performance strategy

### 6.1 Initial target pattern

- Resolve and authorize the project list once from CENTRAL before fan-out.
- Use bounded, sequential PROJECT reads as the default design. Apps Script/Sheets operations and Drive opening have service-call cost; broad parallel opening is not assumed safe or beneficial without measured test-copy evidence.
- For a single request, open each PROJECT database at most once and read the smallest allowlisted table set needed for the requested report. Keep a per-request in-memory read context/projection to avoid repeated reads by nested report builders.
- Compose Executive Dashboard, Alerts, Schedule Risk, Escalations, Snapshot and Digest through internal report services that reuse the already-authorized context. Do not have a digest or snapshot call public APIs that repeat context resolution and re-read the same PROJECT tables.
- Prefer accepted CENTRAL Projects summary read-model fields for project-level progress/health and other already approved summary inputs. Fetch detailed PROJECT rows only for existing surfaces that need them (for example, alert item lists or workload identity aggregation).
- Define a measured per-request project cap and execution time budget before implementation. If the request cannot complete within the budget, return resumable/partial coverage or a summary projection; do not launch unbounded fan-out or report a complete result.
- No per-project trigger. Keep the accepted one bounded global scheduler and central per-project/PORTFOLIO configuration.

### 6.2 Cache policy

Do not introduce cross-user result caching in the initial design. First establish read count, row volume, latency and permission/revocation behavior. If measured evidence later justifies caching, its key must include the authorized project set, relevant permission/version scope, Project_ID/Project_Database_ID, V9/V2 manifest hash, source watermark, calculation version, report filters and metric options. Always authenticate/authorize before cache access; invalidate/bypass on registry or permission changes; never share a user-scoped result across broader scopes. Cache data only for a bounded, explicit freshness period and retain original source as-of/watermark in the response.

## 7. Data minimization, audit and side-effect boundaries

- Never return Spreadsheet_ID, raw registry internals, credentials, auth tokens, Project_Event_Outbox payloads or unrestricted project rows to the browser.
- Return compact project-level summary objects and only necessary report item fields. Redact sensitive narrative/notes in accordance with existing permission rules.
- Do not merge or enrich unrelated source tables merely to construct a new KPI.
- Use central Audit_Logs / Database_Operation_Journal / Project_Event_Outbox according to their accepted roles. Do not fabricate historical events or treat a read as a committed project mutation.
- Record authorized administrative mutations and external side effects (for example, snapshot capture, digest configuration change and email dispatch) with actor, operation/request identity, scope and outcome. Preserve digest PENDING/UNKNOWN semantics; an uncertain external send must not be resent automatically.
- Ordinary portfolio reads remain read-only. No ensure-on-read tab creation, project record repair, recalculation write, snapshot capture or email dispatch may be triggered as a side effect of a page read.

## 8. Employee identity limitation

MDB02 ADR Section 19.12 requires `Employee_ID` global stability/uniqueness evidence before cross-project Team_Workload aggregation. Current source executive/alert roll-ups fall back to `Employee_Name` when Employee_ID is blank. This fallback is not acceptable for the multi-database target:

- Do not merge two workload records by display name.
- Do not report complete people-level over-allocation if global Employee_ID uniqueness and completeness are unproven.
- Until the identity audit passes, report employee capacity as UNAVAILABLE/PARTIAL or keep project-local assignment counts that do not claim cross-project people identity.
- A future verified mapping must be based on authoritative Employee_ID evidence, not name similarity or email/display-name heuristics invented by the aggregation code.

## 9. Existing test coverage and required multi-database regression catalogue

Relevant existing source tests inspected (not run): `pmo_snapshot_scope.test.js`, `pmo_snapshot_idempotency.test.js`, `pmo_digest_dispatch_ledger.test.js`, `pmo_digest_dispatch_integrity.test.js`, `schedule_risk_schema_v2.test.js` and `team_workload_server_validation.test.js`. These cover selected single-workbook report/snapshot/dispatch behavior, not the full target registry/fan-out/isolation contract.

Required later tests include:

1. Unauthorized Project_ID never opens a database and cannot infer the target file/registry existence.
2. One assigned project plus one unassigned project returns only the assigned source data; same local Record_ID in two projects never crosses.
3. Project permission and each module permission are independently enforced before the relevant table read.
4. Missing/duplicate registry binding, non-ACTIVE lifecycle, stale verification, V2/V9 manifest mismatch or local metadata mismatch fail closed.
5. One failed project source marks the aggregation PARTIAL/UNAVAILABLE with accurate coverage; counts and averages do not shrink silently or zero-fill.
6. STALE/PARTIAL/UNAVAILABLE/INCOMPATIBLE_SCHEMA summaries preserve original as-of/watermark and do not produce false current/green output.
7. WBS parent chain and project references remain project-local.
8. Team_Workload does not combine by Employee_Name; unresolved Employee_ID identity prevents complete people-level utilisation.
9. Project versus PORTFOLIO Escalations and PMO_Snapshots use the correct data store and linked-project visibility.
10. Finance and procurement sources remain separately permission-gated; one denied module cannot leak values through a combined digest.
11. Digest/snapshot composition reuses one authorized request context and does not trigger repeated full-source reads; dispatch UNKNOWN is never blindly resent.
12. Large project sets hit the configured budget safely and return explicit partial status, not a timeout masquerading as an empty result.
13. No Spreadsheet_ID, registry path, raw secrets or unneeded sensitive notes appear in client JSON, logs or cache.
14. Registry/permission changes invalidate or bypass any future user-scoped cache.

No tests were executed in this opening checkpoint. All cases remain design/test requirements.

## 10. Initial source findings and open work

- Current V8 source is single-active-workbook. These portfolio functions are not already implemented against separate PROJECT databases; the multi-database behavior described above is a future design contract.
- Current `apiGetPortfolioData` and `apiGetProjectRegisterData` load shared workbook project-owned rows before completing user-visible project filtering. MDB06 records central-first project filtering as mandatory target behavior.
- Current executive/alert workload logic may identify people by Employee_Name fallback. This remains a hard limitation until Employee_ID uniqueness is evidenced.
- Digest and snapshot functions currently compose public report APIs and repeat source reads. MDB06 will define internal composition and bounded reuse; no code changes here.
- Current scheduler stores a single project configuration in Script Properties. Accepted MDB02 design replaces that with central `PMO_Digest_Configurations` and one bounded global scheduler; MDB06 must reconcile portfolio visibility/configuration and data coverage.
- Performance and Apps Script quotas were reviewed against Google’s official documentation on 2026-12-25. The current published limits include 6 minutes per execution, up to 30 simultaneous executions per user / 1,000 per script, 20 triggers per user per script, and daily trigger runtime of 90 minutes for consumer accounts / 6 hours for Google Workspace accounts. Values can change without notice; confirm the actual execution identity/account and re-check before implementation. Google recommends batching service reads/writes and minimizing calls to other services. Exact project fan-out cap, batch sizing and latency targets remain unmeasured and must not be guessed.

## 11. Source and standards references

- Accepted MDB02 target architecture and data ownership: `WP-MDB02_TARGET_ARCHITECTURE_DECISION_RECORD.md` Sections 19.11–19.14.
- Accepted MDB03 context and access boundary: `WP-MDB03_SCOPE_AND_EXIT_AUDIT.md`; `WP-MDB03_ENDPOINT_STORAGE_AUTHORIZATION_MATRIX.md`.
- Accepted MDB04 project registry/initializer/verifier: `WP-MDB04_ROLE_MANIFEST_AND_INITIALIZER_SPEC.md`.
- Accepted MDB05 progress projection/health policy and V9/V2 schema: `WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md`; `WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md`; `WP-MDB05_CLIENT_PRESENTATION_RETIREMENT_CHANGE.md`.
- Google Apps Script quotas: https://developers.google.com/apps-script/guides/services/quotas
- Google Apps Script best practices: https://developers.google.com/apps-script/guides/support/best-practices


## 12. UI consumer and request-surface reconciliation — 2026-12-25

Static inspection of the current branch's `SOURCE_CODE/index.html` (13,060 lines; blob `cecdb62843006960a6da2a582bce1c07ad3f5c1e`) confirms the following direct browser consumers. This is a call-site inventory, not proof that target routing exists.

| UI surface / caller | API call shape observed | Target request-scope rule |
|---|---|---|
| Portfolio dashboard loader | `apiGetPortfolioData({includeArchived})` | Portfolio scope is derived entirely from CENTRAL user context and policy. No browser-supplied project list is authoritative. |
| Project Register loader | `apiGetProjectRegisterData({includeArchived})` | Same central visible-project derivation; archived inclusion remains role-gated. |
| Executive dashboard | `apiGetExecutiveDashboardData(requestedProjectId)` | Requested Project_ID is only a business-scope selector; authorize centrally before registry lookup and source read. |
| PMO alert thresholds | `apiGetAlertThresholdsData(requestedProjectId, options)` | Same project gate; retain current max-allocation and budget-warning options; module permissions precede source reads. |
| Schedule risk scan | `apiGetScheduleRiskData(requestedProjectId, {lookaheadDays})` | Same project gate; preserve lookahead bounds and existing date precedence. |
| Cross-module work view | `apiGetCrossModuleWorkData(requestedProjectId, {lookaheadDays})` | Same project gate; each source module remains independently permission-gated. |
| Procurement / financial detail | `apiGetProcurementFinancialData(requestedProjectId)` | Project-scoped detail only; finance and procurement permissions are separate. |
| Escalations | `apiGetEscalationsData(requestedProjectId)` | Server determines whether requested scope is project or portfolio; route each record by authoritative record scope and linked-project visibility. |
| Snapshots/templates | `apiGetSnapshotsAndTemplatesData(requestedProjectId)` | Project snapshot history is local; portfolio snapshot history is central and requires portfolio authority. |
| Snapshot capture | `apiCapturePmoSnapshot(payload, requestedProjectId)` | Explicit write action only; project/portfolio capture permission and idempotency key checked before any write. |
| Digest preview/build | `apiBuildUnifiedPmoDigest(requestedProjectId, digestOptions)` | Read-only preview; same report permissions, project scope and coverage contract as its source reports. |
| Digest email dispatch | `apiDispatchPmoDigestEmail(to, subject, '', requestedProjectId, digestOptions, requestKey)` | Explicit external side effect; separately authorize dispatch, use central ledger, retain UNKNOWN/no-blind-resend. |
| Digest dispatch ledger | `apiGetPmoDigestDispatchLedger(requestedProjectId, limit)` | Ledger is central; filter entries by authorized project/portfolio scope. A read must not reconcile or mutate PENDING/UNKNOWN state. |
| Digest schedule status | `apiGetDigestTriggerStatus(requestedProjectId)` | Read central per-project/PORTFOLIO configuration and global scheduler status; do not expose Script Properties internals. |
| Digest schedule save | `apiSaveDigestTriggerConfig(payload, requestedProjectId)` | Explicit central configuration mutation; authorize schedule administration and record actor/scope/outcome. |

The UI's selected Project_ID is not a database authority. It is acceptable only as a requested business scope that the server independently authorizes. The browser must never receive or supply a Spreadsheet_ID, Project_Database_ID, raw registry binding, or trusted context object.

### 12.1 Role and permission matrix — target enforcement

| Actor scope | CENTRAL project visibility | PROJECT database access | Module data visibility | Portfolio-only records |
|---|---|---|---|---|
| Administrator | Global scope only where existing accepted central role policy grants it | Still requires Project_ID, one ACTIVE/current verified registry binding and successful provisioning journal; Administrator does not bypass lifecycle gates | Existing role/module policy remains authoritative; no blanket implicit module grant is added by MDB06 | Global portfolio governance only through the existing explicit portfolio authority/action gate |
| Project Director / other portfolio-authorized management role | Global or portfolio scope only where the accepted central role/permission policy explicitly grants it | Each selected project still passes registry/manifest/metadata verification and receives a server-created context | Independent module/action permission checks remain required; no inference from portfolio visibility | Portfolio Escalations, portfolio snapshots and global digest configuration require the specific portfolio authority rule |
| Assigned project user (including project manager or client user) | Only active Project_ID assignments in CENTRAL, further restricted by page/action permissions | Only the assigned and independently authorized Project_ID; no access to unassigned projects | Only explicitly granted module/action permissions; assignment does not grant WBS, finance, procurement, workload, reports, export or audit by default | No global portfolio parent/link/snapshot visibility; only linked records for assigned projects where the existing contract permits |
| Client role | Preserve current PPCS read-only access and existing assigned-project scope | Same assigned-project and registry gate as all roles | Preserve current read-only grants; no new presentation/publication permission or retired Client Presentation capability | No global portfolio governance access unless an already accepted explicit permission says otherwise |

This matrix intentionally does not hard-code a new role-to-module grant table. The accepted CENTRAL `Role_Permissions`, active `Project_Assignments`, page gates, module gates and action gates remain the policy source. Any unresolved role-to-page/module row must fail closed rather than infer access from a display role name. All actors, including Administrator, pass registry and lifecycle verification before PROJECT storage access.

### 12.2 Freshness and consistency contract refinement

- The five accepted central summary provenance fields remain the only summary provenance fields: `Summary_Source_Database_ID`, `Summary_As_Of`, `Summary_Source_Watermark`, `Summary_Completeness_Status`, `Summary_Calculation_Version`.
- A current portfolio response may consume a central summary only when its source database identity, V9/V2 manifest identity, source watermark, as-of value and calculation version match the trusted registry/summary contract. A stored row's presence alone is not evidence of freshness.
- If the request reads detailed project sources as well as central progress/health summaries, it must not combine values from incompatible source watermarks. Where a consistent common read cannot be established, return the existing STALE/PARTIAL/UNAVAILABLE state and reasons; do not synthesize a new status enum.
- No universal age threshold or TTL is established here. The source watermark and approved refresh/verification protocol determine whether the projection is current; an age-based threshold requires evidence and a separate approved operational policy.
- PPC_HEALTH_V1 is inherited as approved policy. Portfolio code must consume the central derived result and its provenance, not independently calculate a second health status from partial report rows.

### 12.3 Historical schema wording reconciliation

Older MDB03 artifacts record the earlier MDB02 V1 target counts (CENTRAL 16 tabs / 236 headers; PROJECT 22 tabs / 386 headers). Those counts are historical design checkpoints and are superseded for MDB05 onward by the accepted V9 / CENTRAL V2 (15 tabs / 222 headers) / PROJECT V2 (21 tabs / 373 headers) contracts and hashes. MDB06 uses only the latter. Do not edit accepted historical MDB03 evidence to rewrite its original baseline; this cross-reference prevents accidental reuse.

### 12.4 Remaining evidence limits

- The UI call-site inventory above is static. It does not establish that every nested internal caller, alternate compatibility caller, or dispatcher route has been reconciled. Continue call-graph review for internal service composition and background jobs.
- Employee_ID global uniqueness and completeness remain unproven. No cross-project person merge by Employee_Name is permitted.
- Project fan-out cap, row-volume ceiling, execution-time budget and concurrency target remain unmeasured. Do not set numeric caps or TTLs in this design package.
- No test, runtime, browser, live Sheets/Drive, trigger, email or performance operation was run.


## 13. Nested service, side-effect and scheduled-job call-graph checkpoint — 2026-12-25

Static source inspection of `Code.gs`, `PmoSnapshots.gs`, `PmoEscalations.gs`, `PmoDigestTriggers.gs` and `DigestDispatchLedger.gs` confirms the following target design implications.

### 13.1 Confirmed nested read composition

- `apiBuildUnifiedPmoDigest` calls the public `apiGetExecutiveDashboardData`, `apiGetAlertThresholdsData` and `apiGetScheduleRiskData` APIs after its own role/permission checks.
- `computePhase19CurrentMetrics_` calls Executive Dashboard, Alerts, Schedule Risk and Escalations APIs.
- `apiGetEscalationsDataLocked_` itself calls Alerts and Schedule Risk to build candidate exceptions.
- `apiGetSnapshotsAndTemplatesData` invokes `computePhase19CurrentMetrics_`, so a snapshot-history read recomputes current report metrics and recursively reaches the escalation/alert/schedule chain.
- `apiCapturePmoSnapshotLocked_` recomputes those metrics for a new snapshot, then calls the public snapshot getter again after persistence; idempotent replay also calls the getter.

Target rule: public entrypoints perform authentication, request-scope authorization and operation selection once. Internal report services accept the same immutable authorized request context, source allowlist and per-project read snapshot. Nested composition must not re-enter public APIs, re-resolve scope, or reopen/read the same PROJECT source. Preserve each module's independent permission check when constructing the internal source allowlist.

### 13.2 Dispatch ledger read is not read-only today

`apiGetPmoDigestDispatchLedger` requires Administrator and Projects.view, then calls `markStalePmoDigestPendingLocked_` while returning ledger rows. That helper changes aged PENDING rows to UNKNOWN. The target ledger GET/read path must not mutate state. Stale PENDING detection belongs in an explicit, authorized reconciliation/maintenance transition with actor, reason, outcome and audit. Preserve UNKNOWN and at-most-once semantics; never blindly resend.

### 13.3 Scheduled digest principal and configuration

The current trigger reads a single project/recipient configuration from Script Properties, composes the digest, and constructs an Administrator-shaped audit context for dispatch. This is a legacy single-workbook implementation detail, not an acceptable multi-database trust model.

Target rule: use the accepted CENTRAL `PMO_Digest_Configurations` record(s), one bounded global scheduler and a server-created job descriptor. Resolve each configured Project_ID/PORTFOLIO scope through central policy and the current registry gate at execution time. A scheduled service principal is distinct from a human Administrator; do not fabricate a human role or reuse client-supplied authority. Record the actual job/configuration/trigger occurrence and outcome in the central ledger/audit contract. Project/module visibility and recipient configuration must be checked before opening project sources or sending email.

### 13.4 Null and unavailable values in digest composition

Current digest text construction uses fallback expressions such as `value || 0` for several summary/count fields. This is unsafe as a target partial-result contract because unavailable, null and actual zero can collapse into the same presentation. Target DTOs must preserve null/unavailable plus coverage/status/reason; render “Unavailable” or explicit PARTIAL coverage instead of zero when source evidence is missing. A genuine observed zero remains a valid zero.

### 13.5 New source-backed findings

- **F06-07 — Nested composition repeats source reads:** digest, snapshot and escalation paths call public APIs recursively, multiplying context resolution and source reads. Internal service composition with one request context/read snapshot is mandatory.
- **F06-08 — Ledger read mutates dispatch state:** listing dispatch history can transition stale PENDING to UNKNOWN. Separate state transition from GET/read and audit it explicitly.
- **F06-09 — Scheduled job fabricates Administrator-shaped context:** legacy trigger configuration is Script Properties/single-project and audit context labels the worker as Administrator. Replace with centrally configured, server-created scheduled-job identity and explicit per-scope authorization.
- **F06-10 — Snapshot history read recomputes nested live metrics:** a GET of saved snapshots invokes a multi-report calculation chain. Separate current-metric read service from history retrieval; both remain read-only and source-bound.
- **F06-11 — Digest output collapses unavailable values into zero:** target response/presentation must preserve null and coverage rather than use zero fallback for missing source evidence.

All findings are static source observations; no test or runtime evidence was produced.


## 14. Unified request context, project read snapshot and response contract — 2026-12-25

This section completes the logical service and response contract for the existing report surfaces. It adds no database tables, columns, public modules, metrics or completeness enum. It is a target design for later MDB07 implementation and MDB08 validation.

### 14.1 Request lifecycle and authorization order

Every public read/report endpoint follows the same ordered lifecycle:

1. **Authenticate once:** resolve the current active CENTRAL identity/session. Reject expired, revoked, inactive or unverifiable identities.
2. **Authorize the operation:** check the relevant page, portfolio/project scope, action and every required source-module permission. A composite report must obtain its complete source permission allowlist before opening any project database. Do not silently drop a restricted source and present the rest as a complete report.
3. **Derive authorized project set centrally:** use accepted CENTRAL `Project_Assignments`, `Role_Permissions`, project lifecycle and explicit portfolio authority. Browser Project_ID/filter values narrow an already authorized set; they never expand it. Unauthorized requested IDs receive a generic denial/not-found response that does not reveal registry/file existence.
4. **Resolve trusted database bindings:** for each selected Project_ID, require exactly one ACTIVE/current registry binding, supported V9/PROJECT V2 manifest identity, matching local `Project_Database_Metadata`, and successful lifecycle/provisioning journal state. Resolve using server-side deployment authority. Do not accept a Spreadsheet_ID or context object from the browser.
5. **Build one immutable request context:** include principal/job identity, operation, authorized project IDs, requested filters, permitted modules/actions, registry/manifest version and correlation ID. It is server-only and never serialized to the client.
6. **Read each project once per request:** create one per-project read context, open its verified database once, read only the authorized required source tables in bounded batches, and reuse normalized records for every report service in that request. The same table/source must not be reopened by nested digest, snapshot or escalation composition.
7. **Validate source identity and consistency:** validate Project_ID on every project-owned record and every parent/reference chain. Capture the accepted source watermark/read evidence before and after the source read. If the watermark changes during extraction, the source cannot contribute a CURRENT result.
8. **Compose internal services:** report calculations receive the same immutable request context and project read snapshot. Internal services are not public RPC entrypoints and must not repeat authentication, permission resolution, registry lookup or workbook open.
9. **Build coverage and response envelope:** every authorized selected project receives one terminal source result (CURRENT, STALE, PARTIAL, UNAVAILABLE or INCOMPATIBLE_SCHEMA). Never omit a failed project from coverage.
10. **Serialize minimal DTOs:** return only fields needed by the requested UI/report. Exclude Spreadsheet_ID, Project_Database_ID, registry bindings, tokens, credentials, raw source tables, outbox internals and unrestricted audit rows.

A source that is unauthorized is not opened. A source that is authorized but fails verification/read is included as unavailable/incompatible in coverage. These are different conditions and must not be conflated.

### 14.2 Server-only context and per-project read snapshot (logical, not schema)

The request context is an in-memory server object, not a persisted table or client payload. It carries:
- authenticated principal type (human or scheduled service principal), stable principal ID, and authorization decision;
- operation/report identifier and correlation ID;
- requested scope (PROJECT or PORTFOLIO) and authorized Project_ID set;
- permitted source modules/actions and normalized report options;
- central policy/assignment version and the registry/manifest identity verified for each project.

Each per-project read snapshot carries:
- Project_ID and verified registry binding (server-only);
- role manifest version/hash and local metadata verification result;
- normalized records for only the authorized source tables;
- source watermark evidence before/after read and source as-of time;
- per-table read/schema/identity/reference validation outcome;
- terminal completeness status and concise non-sensitive reason codes.

The object is discarded after the request. No cross-request cache is part of the baseline. A future cache requires separate evidence and approval, with authorization before cache access and complete identity/version/watermark/filter invalidation keys.

### 14.3 Watermark and consistency rule

MDB02 ADR 19.3/19.6 and 19.11 establish the project-local `Project_Event_Outbox`, ordered `Event_Sequence`, immutable event identity, central audit ingestion and source-watermark provenance contract. MDB06 does not invent another persisted watermark column or a numeric freshness-age threshold.

- MDB07 must formalize the deterministic source-watermark representation using the accepted project identity/outbox sequence and registry/manifest provenance.
- A source read is CURRENT only when the exact verified project database and manifest remain bound, all required tables/records pass validation, and the source watermark is stable across the read.
- If a source changes during extraction, the reader cannot claim an atomic spreadsheet transaction. Mark the source STALE or PARTIAL using the existing completeness semantics and retain the before/after evidence for controlled retry/reconciliation.
- If a valid watermark cannot be established for a source, do not label the result CURRENT.
- A central summary is usable as current only when `Summary_Source_Database_ID`, `Summary_Source_Watermark`, `Summary_As_Of`, `Summary_Calculation_Version` and `Summary_Completeness_Status` agree with the trusted registry/source contract. Never combine a stale central projection with a newer project read and call the combined response current.
- A portfolio snapshot records the authorized source coverage and each project's source watermark in the already-approved central 18-column snapshot contract. It is a point-in-time derived record, not a distributed transaction.

### 14.4 Response envelope (API DTO only; no schema change)

All successful read/report APIs return a consistent outer shape, retaining their existing endpoint-specific data properties for UI compatibility:

| Field | Meaning |
|---|---|
| `success` | `true` only when the request itself completed and returned a valid response; partial data can still be successful when explicitly labelled. |
| `scope` | `PROJECT` or `PORTFOLIO`; never inferred from row values. |
| `activeProjectId` | Requested/authorized project selector where applicable; blank for portfolio. |
| `data` or existing endpoint properties | Minimal report-specific DTO; preserve current business field names where feasible. |
| `coverage` | `authorizedProjectCount`, `moduleEligibleProjectCount`, `attemptedProjectCount`, and counts by the existing completeness statuses; excludes unauthorized projects from denominator. |
| `sourceResults` | Per-authorized-project result with Project_ID, existing completeness status, source as-of, source watermark, calculation/manifest version and non-sensitive reason codes. |
| `completenessStatus` | Exactly one existing status: CURRENT, STALE, PARTIAL, UNAVAILABLE or INCOMPATIBLE_SCHEMA. |
| `asOf` | Server-generated response time; not a substitute for project source as-of/watermark. |
| `calculationVersion` | Existing approved calculation/rule version, including PPC_HEALTH_V1 where health is consumed. |
| `warnings` | Bounded, non-sensitive reason summaries; no raw exception, file ID or registry details. |

Coverage meanings:
- `authorizedProjectCount`: project set after central identity, assignment/portfolio authority, lifecycle visibility and user-selected business filters.
- `moduleEligibleProjectCount`: projects within that set for which the requested report's complete module/action permission set is valid. A missing permission for a required module denies that composite operation; it is not silently subtracted to manufacture a complete result.
- `attemptedProjectCount`: eligible projects for which the verified source read was actually attempted.
- Status counts partition attempted/eligible sources. Authorized but inaccessible or incompatible sources remain in the response and denominator.
- A zero count is valid only when the corresponding source was successfully read and validated. Null/unavailable must remain null/unavailable.
- `CURRENT` requires all eligible sources in scope to be current and all required metrics computable. Any missing, stale, partial or incompatible required source prevents CURRENT.
- Portfolio averages retain the existing no-false-average rule: if any required authorized source lacks valid progress, the portfolio progress average is unavailable/partial, not an average of only the successful subset.
- When no project is eligible, return an explicit empty authorized scope; do not confuse it with a failed query or a zero-valued source result.

For a request-level failure, return/throw the existing RPC error boundary with a generic stable error code/category. Do not include unauthorized Project_ID existence, Spreadsheet_ID, Drive path, registry status details, raw exception stack or source rows. A source-level failure in a multi-project report is instead represented in `sourceResults` and coverage so that it cannot disappear silently.

### 14.5 Read/write and side-effect boundary

- Portfolio, Project Register, executive, alert, schedule, cross-module, procurement/financial, escalation, saved-snapshot history, digest preview and ledger-history GET/read operations are read-only. They do not create tabs, add headers, repair schema, recalculate persisted values, change ledger state, capture snapshots, send email or mutate triggers.
- Snapshot capture is an explicit write action; require capture permission, scope validation, request idempotency and verified source snapshot before writing to the correct CENTRAL or PROJECT owner.
- Digest dispatch is a separate external side-effect action; independently authorize recipients/configuration and scope, reserve the central ledger, and preserve at-most-once UNKNOWN behavior.
- Digest ledger reconciliation is a separate explicit action with evidence, reason, actor/job identity and audit. A ledger GET never changes PENDING/UNKNOWN.
- Digest schedule status is read-only. Schedule save is a distinct CENTRAL configuration mutation.
- Scheduled dispatch uses one bounded central scheduler and a server-created scheduled-service principal/job descriptor. It resolves `PMO_Digest_Configurations` at execution time and independently revalidates scope, recipient configuration, permissions, registry and project sources. It must not impersonate an Administrator or trust the old single-project Script Properties JSON.
- Cross-database audit/event ingestion follows the accepted central intent + project outbox protocol; a missing acknowledgement or uncertain mutation remains visible as pending/unknown/reconciliation-required, never silently complete.

### 14.6 Error and partial-result handling

- Authentication/authorization failure: fail the request before project registry/file lookup; return generic denial.
- Registry absent/duplicate/inactive/stale, metadata mismatch or unsupported manifest: do not open or read the project DB; report an authorized source as UNAVAILABLE or INCOMPATIBLE_SCHEMA without exposing its binding details.
- File open/read failure: retain the project in coverage with UNAVAILABLE and a bounded reason code.
- Required tab/header mismatch: INCOMPATIBLE_SCHEMA; no lazy creation or auto-repair.
- Record Project_ID/reference mismatch or invalid critical date/metric: PARTIAL or UNAVAILABLE according to whether the affected metric can be safely isolated; never silently skip the defect.
- Watermark changes during extraction: STALE/PARTIAL; no CURRENT projection or snapshot.
- One project fails in portfolio aggregation: other valid project results may be returned only with explicit PARTIAL coverage. A report that requires a complete aggregate (such as portfolio average progress or current portfolio health) remains unavailable when its required source coverage is incomplete.
- All eligible projects fail: UNAVAILABLE, not a successful all-zero portfolio.
- Internal exception: log a redacted correlation-linked diagnostic server-side; return a generic error/reason. Never expose secrets, stack traces, raw spreadsheet content or file identifiers.

### 14.7 Non-transactional Sheets read limitation

Google Sheets does not provide a multi-workbook read transaction. Reusing one open workbook and one normalized table read per request reduces duplicate work but does not itself guarantee a simultaneous point-in-time snapshot. The before/after watermark protocol is therefore mandatory. If the watermark cannot prove stable source state, the report must disclose STALE/PARTIAL rather than claim transaction-level consistency. No hard numeric fan-out, batch size, timeout budget, row cap or parallelism value is selected until separately authorized non-production measurement under MDB08.

### 14.8 Traceability to later verification

The test matrix must exercise: authorization before registry lookup/open; no open on invalid binding; one open/read per project/source per request; nested service reuse; stable and changed watermark; current/stale/partial/unavailable/incompatible source states; exact coverage denominator; null versus zero; no false average; no permission bypass; no read-side writes; snapshot idempotency; digest UNKNOWN/no-blind-resend; scheduled service principal; and no secret/file-ID leakage. Static design is not test evidence.


## 15. Security, consistency and side-effect regression traceability — 2026-12-25

This is a test specification only. The existing test files were inspected in earlier checkpoints but no test was run in MDB06. Test fixtures must use synthetic/non-production CENTRAL and PROJECT workbooks, controlled registry rows and stubbed open/read counters. Do not use live Sheets or Drive for this package.

| Test ID | API/service boundary | Scenario / fixture | Required assertion | Evidence status |
|---|---|---|---|---|
| MDB06-T01 | Every portfolio/report entrypoint; central context resolver | Unauthenticated, expired, revoked, inactive or unverifiable user | Deny before registry lookup or project file open; generic auth error | Specified; not run |
| MDB06-T02 | Portfolio scope resolver | Assigned user requests unassigned Project_ID | Generic denial/not-found; no registry/file existence disclosure; zero project opens | Specified; not run |
| MDB06-T03 | Portfolio scope resolver | Assigned user supplies Project_ID in filters outside assigned set | Filter cannot expand central authorized set; no unauthorized record in response | Specified; not run |
| MDB06-T04 | Every project open boundary | Registry missing, duplicate, inactive, stale/unverified or journal not provisioned | Do not open PROJECT file; authorized source result is UNAVAILABLE; no fallback workbook | Specified; not run |
| MDB06-T05 | Project context factory | Registry binding valid but local Project_Database_Metadata Project_ID/Database_ID/hash/version mismatches | No business-table read; INCOMPATIBLE_SCHEMA or UNAVAILABLE per verification failure; no repair | Specified; not run |
| MDB06-T06 | Project context factory | Correct Project_ID but wrong project database file / stale registry identity | Reject before business reads; never accept matching local record ID as proof | Specified; not run |
| MDB06-T07 | Composite report permission gate | One required source module permission absent | Deny composite request before any PROJECT open; no partial report that silently drops the module | Specified; not run |
| MDB06-T08 | Administrator and portfolio-authorized roles | Global portfolio role with invalid project registry or missing lifecycle proof | No bypass of registry/manifest/lifecycle gate; no PROJECT open | Specified; not run |
| MDB06-T09 | Record normalizer/reference validator | Same local Record_ID exists in two projects | Preserve isolation by Project_ID + Entity_Type + Record_ID; never cross-join | Specified; not run |
| MDB06-T10 | Per-project read snapshot | Digest + snapshot + escalation request needs overlapping source tables | One project open and one normalized read per required table per request; internal services reuse same snapshot | Specified; not run |
| MDB06-T11 | Source watermark validator | Source watermark unchanged before/after all required reads | Eligible complete source may be CURRENT when every other contract gate passes | Specified; not run |
| MDB06-T12 | Source watermark validator | Source changes during extraction / before-after watermark differs | Do not publish CURRENT; return STALE/PARTIAL and retain bounded evidence; no false atomic snapshot claim | Specified; not run |
| MDB06-T13 | Response/coverage composer | One of N authorized projects unavailable or incompatible | Keep failed project in sourceResults and denominator; response PARTIAL; do not silently omit | Specified; not run |
| MDB06-T14 | Response/coverage composer | All eligible project sources fail | UNAVAILABLE; never all-zero success | Specified; not run |
| MDB06-T15 | Metric serializers | Valid observed count/value is zero versus null/unavailable | Preserve zero only for validated observation; null/unavailable remains explicit and rendered unavailable | Specified; not run |
| MDB06-T16 | Portfolio progress aggregator | One required project lacks valid/current progress | Portfolio average progress unavailable/partial; no averaging only successful subset | Specified; not run |
| MDB06-T17 | Project table validator | Required role tab/header missing or manifest unsupported | INCOMPATIBLE_SCHEMA; no lazy tab/header creation or auto-upgrade | Specified; not run |
| MDB06-T18 | `apiGetSnapshotsAndTemplatesData` and generic GETs | Read request against absent ancillary tab | No insertSheet/header write; report schema/availability state; preserve read-only guarantee | Specified; not run |
| MDB06-T19 | `apiGetPmoDigestDispatchLedger` | GET with stale PENDING record | Return stored state unchanged; no PENDING→UNKNOWN transition or sheet write | Specified; not run |
| MDB06-T20 | `apiReconcilePmoDigestDispatch` | Authorized evidence-based reconciliation of PENDING/UNKNOWN | Explicit state transition, reason/evidence/actor, audit; disallow unsupported or duplicate transition | Specified; not run |
| MDB06-T21 | `apiCapturePmoSnapshot` | New capture and idempotent replay, project and portfolio scopes | Explicit permission; correct owner database; one consistent source snapshot; replay no duplicate; source coverage/watermarks persisted centrally for portfolio | Specified; not run |
| MDB06-T22 | `apiBuildUnifiedPmoDigest` | Preview with partial/unavailable source and null financial values | Read-only; digest text and DTO disclose partial/unavailable; no null-to-zero substitution | Specified; not run |
| MDB06-T23 | `apiDispatchPmoDigestEmail` and ledger | Provider outcome uncertain after send begins | UNKNOWN retained; same request key cannot blind resend; preview never sends | Specified; not run |
| MDB06-T24 | Scheduled digest worker | Job configuration references valid, invalid, inactive and unauthorized projects | Server-created scheduled principal; central config resolved at run time; reauthorize each scope/recipient/registry; no synthetic Administrator context | Specified; not run |
| MDB06-T25 | All DTO serializers and audit | Attempted response containing Spreadsheet_ID, token, credential, raw outbox or unrestricted project rows | Sensitive/internal fields absent; redacted diagnostics keyed by correlation ID | Specified; not run |
| MDB06-T26 | Portfolio aggregation coordinator | Large authorized set at candidate fan-out sizes | Measure execution time, service calls, rows and timeout margin only in separately authorized MDB08 test copy; derive bounded/resumable strategy from evidence | Not measurable in MDB06 |
| MDB06-T27 | Team_Workload aggregation | Employee_ID missing, duplicate or unstable across projects | Do not merge by Employee_Name; person-level portfolio utilization remains partial/unavailable until global identity proof | Specified; not run |
| MDB06-T28 | Escalation and snapshot scope routers | PROJECT and PORTFOLIO records coexist with linked projects across access scopes | One authoritative owner per record; filter links to visible projects; no portfolio record disclosure to unentitled actor | Specified; not run |
| MDB06-T29 | CENTRAL digest configuration and single global scheduler | Save/version a per-project or PORTFOLIO config; global scheduler absent, duplicated, stale or partially unavailable; one configured occurrence becomes due | No per-project triggers; one bounded global scheduler only; Script Properties hold only global trigger identity/cursor/lock metadata; config state remains CENTRAL-authoritative; Config_Status/Error_Code truthfully represent unscheduled/partial states; idempotent scheduler recovery; server-created scheduled principal; no duplicate dispatch or blind UNKNOWN resend | Specified; not run |

### 15.1 Existing test-file reuse map

- `tests/pmo_snapshot_scope.test.js`: extend for MDB06-T21 and mixed project/portfolio ownership; it does not establish multi-database registry/open isolation.
- `tests/pmo_snapshot_idempotency.test.js`: extend for MDB06-T10, T11/T12 and T21; current tests do not prove cross-workbook stable watermark.
- `tests/pmo_digest_dispatch_ledger.test.js` and `tests/pmo_digest_dispatch_integrity.test.js`: extend for MDB06-T19/T20/T23 and scheduled job identity; current source's GET mutation must be reversed in target design.
- `tests/schedule_risk_schema_v2.test.js`: reuse for date/schema behavior inside MDB06-T17 and partial-source reporting.
- `tests/team_workload_server_validation.test.js`: reuse for row validation; it does not prove global Employee_ID uniqueness or cross-project identity.
- New multi-database context/aggregation tests are required for T01–T10, T13–T18, T24–T28. They must assert project-open/read counters, not merely inspect filtered output.

No test execution is implied by this matrix. Test results remain NOT RUN until separately authorized.


## 16. Deterministic project source-watermark representation — 2026-12-25

This is a deterministic, non-persisted read-evidence token derived from the already accepted PROJECT `Project_Database_Metadata` and `Project_Event_Outbox` contracts. It adds no tab, column, event type, counter, status enum or persisted watermark field.

### 16.1 Canonical watermark input

For one verified PROJECT database, construct the watermark from:

1. `Schema_Contract_Version` and `Schema_Manifest_Hash` from the single matching `Project_Database_Metadata` row.
2. `Project_ID` and `Project_Database_ID` from that metadata row, independently matched to the current CENTRAL registry binding.
3. The complete ordered outbox event identity set, sorted numerically by `Event_Sequence`, then lexically by `Event_ID` as a defensive deterministic tie-breaker. Validate that `Event_Sequence` and `Event_ID` are unique within the project database.
4. For each event, include only the immutable source-mutation envelope fields: `Event_ID, Operation_ID, Event_Sequence, Project_ID, Project_Database_ID, Entity_Type, Record_ID, Event_Type, Event_Version, Occurred_At, Event_Hash, Mutation_Status`. Include the stored `Event_Hash` as an immutable input to the watermark digest. The MDB02 ADR requires a canonicalized immutable event envelope and an `Event_Hash`, but does not define the exact Event_Hash algorithm or canonical byte serialization; MDB07 must select, document and pin that writer/reader algorithm before claiming per-event hash verification.
5. Exclude delivery-only mutable fields (`Delivery_Status, Delivery_Attempts, Last_Attempt_At, Delivered_At, Central_Audit_ID, Last_Error_Code, Last_Error_At`) because central audit delivery does not change the project business source state.

Canonicalize field order, null representation, Unicode/string encoding, timestamps and numeric Event_Sequence representation before hashing. Compute SHA-256 over the canonical UTF-8 serialization. The transient token format is:

`OUTBOX_WM_V1:<Project_Database_ID>:<Schema_Manifest_Hash>:<Max_Event_Sequence>:<SHA256>`

For an empty outbox, `Max_Event_Sequence=0` and the digest is the SHA-256 of the canonical empty event set. The token is request evidence only; it is not written to a new column or used as a global record ID.

### 16.2 CURRENT eligibility and before/after protocol

- Read and validate the metadata and complete outbox event set immediately before project business-table extraction; calculate watermark A.
- If any event has `Mutation_Status=PREPARED, UNKNOWN` or `RECONCILIATION_REQUIRED`, the source is not eligible for CURRENT. Preserve the evidence and report STALE/PARTIAL/UNAVAILABLE according to whether a safe prior result exists. ABORTED and COMMITTED are terminal mutation outcomes.
- Read only the authorized business tables once and validate Project_ID, same-project references, required schema and record integrity.
- Re-read metadata and the complete outbox event set after extraction; calculate watermark B.
- CURRENT requires A = B, unchanged registry binding and manifest identity, no unresolved mutation event at either boundary, and all required business data/permissions valid.
- If A differs from B, the source changed during extraction; do not publish CURRENT or capture a CURRENT snapshot. A bounded retry may be considered only in later implementation if the measured runtime budget permits; otherwise return STALE/PARTIAL.
- An unresolved event that remains unchanged across both reads still blocks CURRENT. Equal watermarks alone do not mean a pending business mutation is safe.
- Delivery-state changes alone do not change the watermark. Event mutation state changes (PREPARED→COMMITTED/ABORTED or UNKNOWN/reconciliation) do change the watermark because they affect source-mutation certainty.

### 16.3 Integrity and cost boundaries

The digest is deterministic only if the accepted outbox immutable-envelope canonicalization and Event_Hash algorithm are specified and implemented identically by writer and reader. MDB07 must pin test vectors for empty outbox, one committed event, multiple ordered events, duplicate sequence/ID, invalid hash, Unicode, nulls, timestamps and mutation-state transition. It must not silently invent a second hash algorithm.

The full outbox scan is deliberately specified for correctness and tamper detection; its row-volume cost is not yet known. No optimization (cached digest, last-sequence shortcut, hash-chain field, compact checkpoint, extra index/table, or TTL) is selected. MDB08 may measure the full-scan cost in an authorized non-production copy and propose the smallest evidence-backed optimization separately. Do not weaken the source-integrity guarantee to meet an unmeasured performance target.

The before/after watermark detects source mutations represented by the accepted outbox protocol. It cannot prove consistency if a writer bypasses that protocol, if a manual spreadsheet edit changes business rows without an outbox event, or if an actor can rewrite both business data and outbox history. Those remain controlled by source authorization, immutable-event enforcement, integrity audits and operational governance; the watermark is not a distributed transaction or a cryptographic proof against privileged spreadsheet editors.


### 16.4 Event_Hash algorithm dependency

The accepted MDB02 ADR establishes that the event envelope is canonicalized and carries Event_Hash, but does not freeze the exact Event_Hash hash algorithm, canonical JSON rules, Unicode normalization, timestamp serialization or null/number encoding. Therefore MDB06 selects SHA-256 only for the outer transient watermark digest; it does **not** claim that the existing Event_Hash can already be recomputed/verified. MDB07 must freeze one deterministic event canonicalization and Event_Hash algorithm, update writer and reader together, and pin known test vectors before implementation acceptance. Until then, the watermark can detect a changed stored Event_Hash value but cannot independently prove the correctness of that value.


## 17. Dashboard RPC gateway and UI consumer reconciliation — 2026-12-25

Static inspection of the complete current `SOURCE_CODE/index.html` (13,060 lines) and `SOURCE_CODE/Security.gs` confirms:

- The dashboard frontend routes its server calls through the `PMS_SERVER_RUN` Proxy and the single `apiDispatch(functionName, args, token)` gateway. The Proxy obtains the bearer token from sessionStorage and passes the requested method name/arguments to the server dispatcher. Password login, Google login and logout use explicit string method names through the same dispatcher.
- `apiDispatch` rejects methods outside `PMS_API_ALLOWLIST_` (with the explicit login/logout exceptions), rejects recursive dispatch, establishes the server-side token context, authenticates non-login calls, resolves the named server function, and serializes the result for the HTML Service boundary. Authentication wrappers also protect allowlisted API functions invoked outside the dispatcher.
- Static identifier reconciliation found 77 distinct named API method references in the HTML code plus the three string-dispatched login/logout methods (`apiLoginWithPassword`, `apiLoginWithGoogleCredential`, `apiLogout`): 80 distinct UI RPC method names. All are accepted by the allowlist or the explicit login/logout exceptions. Four allowlisted methods are not referenced by `index.html`: `apiGetSystemReadinessStatus`, `apiImportDatabaseFromGoogleSheet`, `apiSaveProjectWbsDepth`, and the Google login method is string-dispatched rather than identifier-called; the latter is an expected classification difference, not an unused API.
- Direct UI report consumers were confirmed for Portfolio, Project Register, Project Overview, Executive Dashboard, Alerts, Schedule Risk, Cross-Module Work, Procurement/Financial, Team Workload, Escalations, Snapshot history/capture, Digest preview/dispatch, Dispatch Ledger, and Digest Schedule status/save. Their data sources, permission gates and target routing remain in Sections 3, 12 and 15.
- The gateway is an authentication and RPC allowlist boundary, not a replacement for page, project-assignment, module, action, registry, manifest or lifecycle authorization. Those checks remain endpoint/service responsibilities and must be completed before any PROJECT database is opened.
- The current generic dispatcher resolves a global function by name and applies the arguments supplied by the browser. MDB07 must retain a closed allowlist but bind each operation to a server-defined request schema, typed scope and server-created context. Client arguments cannot select a Spreadsheet_ID, database binding, principal, module allowlist or authorization scope.

Static inventory is not a browser test and does not establish every feature path's runtime behavior. No tests were run.


## 18. Scheduled-job and side-effect lifecycle reconciliation — 2026-12-25

This checkpoint completes the static lifecycle classification for the currently reviewed scheduled digest, snapshot, escalation and dispatch-ledger paths. It is source inspection only; no endpoint, trigger, email, snapshot or reconciliation operation was executed.

### 18.1 Scheduled digest lifecycle

| Entry point | Current source behavior | Side-effect / authority classification | MDB07 target rule |
|---|---|---|---|
| `apiGetDigestTriggerStatus` | Reads Script Properties, current-user Apps Script trigger inventory, CENTRAL project visibility and recent digest audit history. Returns trigger counts as current-user-visible, not global truth. | Read/status operation; it must not create/delete triggers or repair configuration. | Read CENTRAL `PMO_Digest_Configurations` through authorized service context; disclose inventory visibility limitations; no writes. |
| `apiSaveDigestTriggerConfig` / locked helper | Takes WBS mutation lock; checks Administrator role; validates recipients and scope; creates replacement trigger, stores Script Properties config, deletes older matching triggers, writes audit, then calls status getter. | Explicit privileged configuration mutation with external scheduler side effects. Trigger creation precedes config persistence; cleanup and audit may fail after the new configuration is already committed. | Retire this per-project trigger/configuration pattern. Store per-project/PORTFOLIO configuration in CENTRAL `PMO_Digest_Configurations`; retain exactly one bounded global scheduler. Script Properties may contain only global trigger identity and bounded cursor/lock metadata. Recover config/scheduler partial states idempotently using existing `Config_Status` / `Config_Error_Code`; never imply rollback after commit. |
| `runScheduledPmoDigestTrigger` | Requires event trigger UID and checks it against the current user's project trigger inventory; worker reads legacy Script Properties, checks configured UID and occurrence, builds digest, then dispatches via ledger and MailApp/GmailApp. | Background worker and external email side effect. It is not a browser RPC request. | Server-created scheduled-job principal and immutable job descriptor; central configuration resolved at run time; reauthorize every scope, recipient policy and registry binding; never synthesize a human Administrator context. |
| `dispatchPmoDigestWithLedger_` | Reserves request key, marks send-started, sends email, then marks SENT; uncertain provider or ledger outcomes remain UNKNOWN/no-blind-resend. | Explicit irreversible external side effect with idempotency ledger. | Preserve at-most-once behavior and explicit evidence-based reconciliation; no retry from preview/status/read. |

The current scheduled worker's trigger-UID check is limited to triggers visible to the executing user. A missing trigger in that inventory is not proof of global absence. The worker currently constructs an audit context labelled Administrator for the scheduled-trigger actor; this is not acceptable proof of a human administrator action. These are target security/identity requirements, not evidence that the future multi-database scheduler already exists.

### 18.2 Snapshot and escalation lifecycle

| Entry point | Current source behavior | Classification | MDB07 target rule |
|---|---|---|---|
| `apiGetSnapshotsAndTemplatesData` | Recomputes current executive, alert, schedule and escalation metrics before reading history. Its safe row reader calls an ensure helper that may create a missing tab/header or reject legacy schema. | GET is computationally expensive and can mutate schema. | Separate history-only read from optional current metrics; never initialize/repair schema on GET; reuse one authorized source snapshot. |
| `apiCapturePmoSnapshot` | Explicit edit operation; uses WBS mutation lock, request-key replay check, metric composition, schema ensure, append and audit; attempts compensating row deletion on failure; refreshes through the GET path. | Explicit persistent snapshot write with idempotency and compensating rollback; a failed refresh does not mean the capture failed. | Separate command from query; preserve original idempotency result; persist scope/source provenance; no blind retry after UNKNOWN or saved-but-refresh-failed state. |
| `apiGetEscalationsData` | Takes WBS mutation lock while reading central escalation/link rows and composing alert/schedule candidates through nested public APIs. | Read composition with unnecessary mutation-lock contention and repeated source reads. | Pure read without mutation lock; internal service composition on the same request context/read snapshot. |
| `apiUpsertEscalationItem` | Explicit create/update; may replace link rows, write audit, compensate parent/link rows on failure, then refresh via GET. | Explicit multi-row mutation with compensating rollback and possible UNKNOWN state. | Keep write command isolated; preserve same-project/link validation and audit; refresh must not re-enter a second authorization/read graph or obscure committed outcome. |

### 18.3 Dispatch-ledger lifecycle

- `apiGetPmoDigestDispatchLedger` is currently a mutating GET: under the ledger lock it changes stale PENDING rows to UNKNOWN before returning records. The target GET must return stored state unchanged; staleness classification/reconciliation must be an explicit authorized command.
- `apiReconcilePmoDigestDispatch` changes PENDING/UNKNOWN (and a narrowly defined SENT audit-failure case) to a reconciled state under lock, then writes audit outside the lock. If audit fails, the ledger transition remains committed and the response reports an audit failure; callers must inspect evidence, not repeat blindly.
- Ledger initialization currently occurs on reservation/reconciliation through an ensure helper. This is acceptable only within an explicit write command, not a read or preview.
- Preserve request-key conflict detection, recipient fingerprint matching, UNKNOWN/no-blind-resend and evidence-required reconciliation.

### 18.4 Regression traceability extension

- **F06-14 — Legacy scheduler transition / partial-state risk:** the current implementation maintains project-specific trigger/configuration state in Script Properties and can partially complete trigger creation, configuration persistence, stale-trigger cleanup and audit. This legacy behavior must be retired in favor of the accepted MDB02 single bounded global scheduler; it is not a target design for per-project triggers. Current-user trigger inventory is not global proof. The target must report scheduler/configuration state truthfully and recover idempotently.

MDB06-T29 is specified in Section 15. It validates CENTRAL configuration version/status, one global scheduler, absence of per-project triggers, bounded global trigger metadata, partial scheduler/configuration recovery, trigger identity, server-created job identity and no duplicate/UNKNOWN resend. This is a specification only; no test was run.

This lifecycle review does not add modules, KPIs, tables, columns or status enums. It completes static caller/side-effect classification, not runtime proof.


## 19. Internal consistency audit disposition — 2026-12-25

The formal cross-package audit is recorded in `DOCUMENTATION/WP-MDB06_EXIT_GATE_AUDIT.md`. The audit confirms MDB02–MDB05 ownership, access, registry, schema, summary provenance, PPC_HEALTH_V1, snapshot and dispatch contracts are consistent with this matrix. T29 was corrected to enforce the accepted one bounded global scheduler/CENTRAL configuration contract; per-project triggers are not part of the target. F06-14 is a legacy-transition/partial-state risk only.

Design-level source mapping, central-first authorization, coverage/partial semantics and regression specification T01–T29 pass. Fan-out numeric budgets remain unmeasured and deferred to separately authorized MDB08 non-production validation. Employee_ID global uniqueness remains NOT PROVEN/BLOCKED; Event_Hash writer/reader semantics remain an MDB07 prerequisite. F06-01–F06-14 remain open / 0 closed because these are implementation/remediation requirements, not documentation defects closed by this audit.

**Audit decision: HOLD pending explicit owner acceptance.** MDB06 remains In Progress — Design Only. No test execution, implementation or live operation is claimed.


## 20. Owner acceptance and design-package closure — 2026-12-26

The owner explicitly accepted WP-MDB06 following the internal consistency audit, including the residual risks and later-stage dependencies documented in this matrix. WP-MDB06 is **Closed / Accepted — Design Complete**. This owner decision supersedes the Section 19 audit-time HOLD pending acceptance; it does not change any evidence classification or implementation requirement.

Employee_ID global uniqueness remains NOT PROVEN/BLOCKED; Event_Hash writer/reader canonicalization remains an MDB07 prerequisite; OUTBOX_WM_V1 limitations remain; numeric fan-out/row-volume performance remains unmeasured for separately authorized MDB08 non-production validation; F06-01–F06-14 remain open; T01–T29 remain specified but not run. MDB07/MDB08 and all source, test, live-operation, migration, merge and deployment activities retain their separate gates and authorizations.
