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
