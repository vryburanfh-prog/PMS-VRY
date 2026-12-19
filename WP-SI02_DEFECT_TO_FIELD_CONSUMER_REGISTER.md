# WP-SI02 — Defect-to-Field-to-Consumer Register and Proposed Decisions

**Status:** Source-evidence register; approved remediation D01–D18 has been implemented at source/mock level where recorded. Remaining uncertainties are explicitly retained.  
**Work package:** WP-SI02 — WBS & Database Structural Integrity  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Inventory coverage:** 28/28 schema-v2 tabs / 421/421 fields.  
**Relationship matrix:** `WP-SI02_RELATIONSHIP_MATRIX.md`.

Priority is provisional and based on source-level impact. It is not a claim that the issue has occurred in live data. Where a business rule is not established, the proposed decision is explicitly deferred rather than guessed.

## 1. Confirmed source findings and proposed decisions

| ID | Priority | Affected fields / tables | Current consumer / source | Confirmed finding | Proposed decision / next step |
|---|---|---|---|---|---|
| SI02-F01 | High | Activity baseline/actual finish dates (no Activity forecast field); Task forecast/baseline/actual finish dates; Milestone Baseline_Date/Forecast_Date/Actual_Date/Milestone_Status; Deliverable Internal/Client/Actual_Submission_Date and General_Status/Approval_Status; Permit Expected/Actual_Approval_Date/Expiration_Date/Permit_Status | `apiGetScheduleRiskData`, Unified Digest, Snapshot metrics | Schedule Risk looks for non-manifest date/status names; Activity has Baseline_Finish_Date/Actual_Finish_Date only (no Forecast_Finish_Date), and the original reader reads Activity but not Task. It can miss Activity baseline dates and omit Task deadlines, returning false zero risk counts. | Define approved date/status mapping per source table, including forecast-vs-baseline precedence, both deliverable submission dates and permit expiry vs approval deadlines. Decide whether Task is a first-class risk source. Add table-specific tests. |
| SI02-F02 | High | Projects, Team_Workload, Progress_Updates, Weekly_Reports, Financial_Monitoring, Procurement_Logistics, Milestones, Deliverables, Permits, Escalations, PMO_Snapshots, Audit_Logs | `safePhase11Records_`, `safePhase14Rows_`, `safePhase15Rows_`, `safePhase12Rows_`, `readPhase18RowsSafe_`, `readPhase19RowsSafe_` | Multiple aggregate readers catch source/schema errors and return empty arrays; callers can return success with zero alerts/risks/escalations/snapshots or empty exports. | Distinguish valid empty datasets from unavailable source data. Add explicit availability/error metadata or fail closed; test both empty and read-failure cases. |
| SI02-F03 | High | Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals: Project_ID, Main_WBS_ID, Sub_WBS_ID, Related_Main_WBS_ID, Related_Sub_WBS_ID and all payload fields | `apiSaveProjectControlRecord` / `CONTROLS_REGISTRY_CONFIG` | Generic save does not enforce configured WBS references, full server-side requiredness/enums/date/numeric rules or a server-owned field allowlist. It copies caller fields outside the browser form schema. | Define per-registry allowed fields, server-owned metadata and WBS reference optionality/pairing/archive semantics. Implement only after explicit decision and direct-API tests. |
| SI02-F04 | High | Project Controls record values; Team_Workload Employee_Name, Position, Department_Or_Team, scope, dates, status; Repository_URL | `index.html` registry and workload table renderers | Database values are interpolated into HTML without consistent text encoding; Repository_URL is placed in href without a sink-level protocol allowlist. Static untrusted-data sink finding; no exploit demonstrated. | Escape all data at HTML sinks; validate URL protocols and context before creating links. Add rendering tests with hostile strings and unsafe schemes. |
| SI02-F05 | Medium | Team_Workload Main_WBS_ID/Sub_WBS_ID, Workload_Allocation_Pct, Assignment_Start_Date/End_Date, Assignment_Status, Employee_ID | `apiSaveTeamWorkloadAssignment`, workload aggregate/digest | WBS parent chain is not validated; allocation lacks finite/integer/upper bound and date-order/status enum checks. Employee_ID is not Users.User_ID. | Define allocation units/ranges, date rules, statuses, and whether employee identity should remain a separate domain. Validate optional WBS links if the business contract requires them. |
| SI02-F06 | High / policy confirmation | Progress_Updates plus Module/Activity/Task lookup rows | `apiGetProgressAndWeeklyReports` | Endpoint checks Progress.view and Weekly_Reports.view but reads and returns WBS lookup rows without explicit WBS_Schedule.view. | Confirm whether Progress.view intentionally grants WBS lookup visibility. Otherwise add WBS_Schedule.view before reading those rows. Add a permission regression. |
| SI02-F07 | Medium | Weekly_Reports canonical and legacy narrative fields | `apiGetProjectModuleReportData` → `exportCurrentModuleReport_` | Generic Weekly Reports module export returns raw physical rows; primary reader and Project Overview use `normalizeWeeklyReportRecord_`. Historical alias-only values therefore have different projections across consumers. | Apply the canonical-first dual-read adapter to the module export while preserving raw physical values only if an explicit raw export is required. Test parity. |
| SI02-F08 | Medium | Weekly_Reports Overall_Planned_Progress, Overall_Actual_Progress, Reporting_Week, Reporting_Period | `apiSaveWeeklyReport` / UI form | UI constrains percentages to 0–100 and requires both period inputs; server does not enforce finite 0–100 and requires only one of the two period fields. Save/update/delete persist before audit with no compensation. | Decide whether both period fields are mandatory. Enforce finite 0–100 server-side; define audit-failure recovery and deletion retention. Keep weekly values as historical snapshots, not Project progress writers. |
| SI02-F09 | High | PMO Digest text derived from Financial_Monitoring, Procurement_Logistics, Team_Workload, Progress, Weekly_Reports, WBS and control tables | `apiBuildUnifiedPmoDigest`, `apiDispatchPmoDigestEmail` | Builder propagates source permission denials, but direct dispatch accepts arbitrary caller-supplied digestBody and checks only privileged role + Projects.view. Email is sent before audit. | Bind dispatch to a server-generated digest payload or verify a server-signed/derived digest and recheck all source permissions; define recipients and dispatch idempotency. Audit result must distinguish sent-but-audit-failed. |
| SI02-F10 | Medium | System_Settings / Script Properties; trigger schedule hour, recipients, project scope; Audit_Logs | `apiSaveDigestTriggerConfig`, `runScheduledPmoDigestTrigger_` | Config is persisted and old triggers deleted before replacement trigger creation; partial failure can leave enabled config without trigger. Valid hour 0 normalizes to 8. Scheduled send bypasses SEND_PMO_DIGEST audit event. | Define atomic trigger reconfiguration/recovery, correct zero-hour handling, recipient validation and audit for scheduled dispatch. |
| SI02-F11 | Medium | PMO_Snapshots and Escalations headers, IDs, metrics, Notes, audit rows | `ensurePhase19Sheet_`, `readPhase19RowsSafe_`, `apiCapturePmoSnapshot`, Phase 18 helpers | Existing header order is not validated; read errors return empty arrays; append/update can precede audit failure with no compensation. Snapshot capture has no idempotency key. | Add ordered-header reconciliation/strict validation, distinguish unavailable reads, and define append/audit recovery and duplicate capture behavior. Preserve current snapshot scope and own-row audit ID controls. |
| SI02-F12 | High | 28 schema-v2 application-owned tabs / 421 ordered fields; workbook-only Roles, Import_Export_History | `buildDatabaseImportPreflight_`, `apiRestoreDatabaseFromGoogleSheet` | Initial importer excluded three ancillary application tabs. D17 extends the restore plan to all 28 application-owned tabs, blocks missing application tabs, and preserves workbook-only tabs. Known required, enum, numeric/date, formula, ID and relationship checks are enforced at source level. | Implemented under D17; source/mock regression passed. Remaining live/manual workbook behavior is unverified. The restore is sequential/non-atomic and not production-accepted. |
| SI02-F13 | High | 19 Start Fresh reset tables; excluded optional ancillary and workbook-only tabs; Audit_Logs | `apiStartFreshDatabase` | Start Fresh clears a fixed 19-tab allowlist, leaves optional ancillary records untouched, and has no per-table journal/catch/compensation. Mid-clear failure can leave partial state without a structured uncertain response or partial-failure audit. | Define exact Start Fresh scope for optional ancillary tabs; design preflight/journal/uncertain recovery and tests before any future use. Never execute during this audit. |
| SI02-F14 | Medium | Audit_Logs Previous_Value/Updated_Value JSON; all audited records | `writeAuditLog_` and callers | Writer serializes caller-supplied records without a general sensitive-field redaction layer. | Define a field-aware audit redaction policy, preserve evidence needed for recovery, and test secrets/credentials/tokens are excluded. Do not expose historical audit values during audit. |
| SI02-F15 | Medium | Procurement_Logistics Manufacturing_Status, Logistics_Status, canonical Delivery_Status | `apiGetAlertThresholdsData` | Open procurement check reads Delivery_Status; physical schema keeps Manufacturing_Status and Logistics_Status distinct and has no approved alias to Delivery_Status. Logistics-delay check remains separate. | Define a semantically valid open-procurement indicator or keep unavailable; do not map either legacy status field to Delivery_Status by guess. |
| SI02-F16 | Medium / compatibility | Project_Assignments Project_Role/Assigned_Role, Assigned_At/Assignment_Date, Assignment_Status/Is_Active; Users.Assigned_Project_IDs | user assignment writers/readers, access context, import | Paired fields are mirrored but canonical precedence/conflict rules are not fully declared; legacy list remains fallback. | Define canonical field per pair, conflict behavior and blank semantics. Keep Users.Assigned_Project_IDs as compatibility until every fallback/external reader is known. |
| SI02-F17 | Medium | Client_Presentations Deck_ID, Share_Token, Status, Deck_JSON | generation/public read, lazy sheet helper | Public payload sanitizer and explicit PUBLISHED gate are verified; remaining issues are existing-header reconciliation, missing generation Audit_Logs event and timestamp-only Deck_ID uniqueness. | Preserve current sanitizer/status controls. Add header validation, generation audit and uniqueness strategy after approval. |
| SI02-F18 | Medium / Uncertain | Activity.Predecessor_Activity, Dependency_Type, Lag_Or_Lead; Task predecessor mirrors; Schedule_Dependencies canonical rows | Gantt, WBS editor, dependency projection, import/export | Task relation authority is Schedule_Dependencies; Activity predecessor fields remain a separate unresolved relationship. | Decide whether Activity predecessor is a distinct relation, compatibility field or stale field; do not merge with Task dependencies or delete without external-use evidence. |
| SI02-F19 | Medium / compatibility | Task.Is_Archived, Task.Actual_Duration, Task.Sub_Sub_WBS_ID; Module/Activity Parent_WBS_ID | WBS parent validation, historical Audit_Logs, baseline/export | Blank Task.Is_Archived is treated active; Actual_Duration and Sub_Sub_WBS_ID have uncertain current consumers; Parent_WBS_ID is blank/mirror metadata. | Preserve blank/history semantics until a backed-up migration and external/manual consumer review is approved. |
| SI02-F20 | Medium | `safePhase12Rows_` / `apiExportScopedDatasetCsv` datasetKey | scoped CSV export | Initial implementation redirected unknown keys to Projects and could represent source read errors as empty results. | Implemented under D18: exact four-key allowlist; unknown keys rejected before reads; valid empty datasets remain successful; source/schema/permission errors propagate; audit uncertainty is explicit. Source/mock regression passed. |

## 2. Controls verified as present — do not regress

- WBS shared parent-chain validator accepts valid direct Module→Task links and rejects invalid nonblank Activity references as orphans.
- Schedule_Dependencies is canonical for Task dependencies; source tests cover cycles, duplicate/multiple edges and Task compatibility mirrors.
- Project-level overall progress is WBS-derived and read-only in Project Register; direct API overrides are rejected.
- `Approved Activity Weights` is canonical; `Approved Task Weights` is a read alias; historical raw labels are preserved.
- SI-D01 Procurement/Financial adapters preserve physical identity, approved aliases and fail-closed behavior.
- Weekly Report primary reader/Project Overview use canonical-first aliases; writer writes canonical fields only.
- Client Presentation sanitizer strips rawMetrics/speaker/presenter notes at generation and public-read boundaries; explicit PUBLISHED state is required.
- PMO Snapshot portfolio/blank scope is limited to global viewers; Snapshot/Escalation audit entries use own row IDs.
- Import preflight is read-only, creates a full backup before sequential replacement and journals table-level progress; post-mutation failures return an uncertain DO NOT RETRY state.
- CSV exports formula-escape cells; Phase 10 reconciliation export contains metadata only.

## 3. Superseded preliminary findings — not current defects

The following earlier preliminary statements were corrected by fresh source/test inspection and must not be repeated:
- Public Client Presentation does **not** currently return rawMetrics or speaker/presenter notes after sanitizer; current Presentation.html has no notes UI.
- Blank Client Presentation Status is **not** treated as PUBLISHED; explicit PUBLISHED is required.
- PMO Snapshot portfolio/blank rows are **not** returned unconditionally; global-viewer filtering is enforced.
- Snapshot and Escalation audit records use Snapshot_ID / Escalation_ID, not Project_ID.

## 4. Proposed decision package contents

Before any remediation, present the following for explicit review:
1. Approved schedule-risk field mapping by table and date/status precedence.
2. Source-reader error contract: empty vs unavailable.
3. Project Controls/Team_Workload server field allowlists, WBS relationship semantics and validation ranges.
4. Progress-to-WBS lookup permission policy.
5. Weekly Report export and validation contract.
6. Digest dispatch/trigger authorization, recipient, audit and recovery contract.
7. Snapshot/Escalation header and partial-failure recovery contract.
8. Import/restore and Start Fresh tab scope, field validation and recovery contract.
9. Audit redaction policy.
10. Procurement status semantics and assignment paired-field precedence.
11. Activity predecessor / legacy WBS compatibility policy.
12. Client Presentation generation audit/header/ID policy.

## 5. Validation boundary

This register is based on repository source, source regression tests, schema-v2 manifest and the supplied sample workbook. It does not establish live-row validity, live user roles, browser/runtime behavior or external/manual workbook usage. D17/D18 source implementation and source/mock tests are complete; no live data, permission, trigger, email, backup, import, restore, snapshot, presentation, deployment, merge, paid service or destructive operation was performed.

**Disposition:** First-pass field inventory and relationship matrix complete. D17 and D18 are approved and implemented at source/mock level. External/manual workbook consumers remain Unknown. WP-SI02 remains In Progress pending remaining consumer confirmation and a formal exit decision.


## 6. D17 / D18 implementation disposition — 2026-12-19

The user approved D17 and D18. D17 delivers a full 28-tab / 421-field application-owned restore with strict missing-tab blocking, preserved workbook-only tabs, verified pre-mutation full backup, per-tab journal events and explicit non-atomic uncertain recovery. D18 rejects unsupported scoped CSV keys, distinguishes valid empty datasets from read/permission/schema failures, and exposes audit uncertainty. See WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md and WP-SI02_EXIT_GATE_AUDIT.md for test run IDs. These results are source/mock only; no live Sheets or Drive operation occurred. External/manual workbook consumers remain Unknown.



## 7. External consumer inventory reconciliation — 2026-12-19

The programme owner explicitly confirmed **No** for external Excel workbooks, external scripts/automations, external dashboards/reports, manual copying/reporting, and external use of workbook-only `Roles` / `Import_Export_History`. No additional details were supplied. Record these categories as **user-confirmed: no known external consumer**; do not label them as technically impossible or globally proven absent.

A bounded source scan at branch HEAD `e7db6403234b67733bb28f17f6a6dd4374a36032` inspected the server-side spreadsheet access points in `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, and `Security.gs`, plus `index.html` and `Presentation.html`. Direct spreadsheet I/O was found only in the Apps Script server files; browser HTML delegates through server APIs. No application reader/writer path for workbook-only `Roles` or `Import_Export_History` was found. Internal application consumers are the documented APIs and UI flows; this is not a scan of external accounts or unprovided files.

D17/D18 supersede the earlier F20 and restore-scope dispositions: the current implementation covers all 28 schema-v2 application-owned tabs / 421 ordered fields and enforces exact scoped CSV dataset keys. See the implementation log and follow-up proposal for the source/mock evidence. No live workbook was inspected or changed.

**Disposition:** external consumer inventory = user-confirmed none known; repository consumer scan = bounded and complete for the listed source entry points; undocumented external dependencies remain an inherent residual limitation rather than an identified blocker.


## 8. Formal closure disposition — 2026-12-19

The programme owner formally approved WP-SI02 closure at the documented source/mock acceptance level. The user-confirmed external consumer inventory and bounded repository-side consumer inspection are complete for this work package. D17/D18 implementation and source/mock CI evidence are recorded above and in the exit audit.

**WP-SI02: CLOSED.** This is not live Google Sheets/Drive, Apps Script runtime, browser, identity/role or production acceptance. No live mutation, deployment, merge or paid service occurred. Successor WP-SI03 has started; WP-SI04 remains blocked pending WP-SI03 formal closure.
