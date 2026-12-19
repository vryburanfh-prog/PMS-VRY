# WP-SI02 — Portfolio, Report Builder and Schedule-Risk Consumer Audit

**Status:** Source-level audit pass complete for inspected aggregate/report paths; broader consumer and historical parity review remains open.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source checkpoint:** `6b41faf899f7db0ced2defc319f7dddea4b40e9b` (documentation-only checkpoint; source unchanged from `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`)

## 1. Correctly aligned consumers

### Project Overview

- `apiGetProjectOverviewData` validates Projects.view and the composite source modules WBS_Schedule, Deliverables, Risks, Issues, Milestones and Weekly_Reports before reading.
- It uses the shared Task parent-chain and WBS progress projection; valid direct Module→Task records are included and orphans are reported separately.
- Weekly report rows use `normalizeWeeklyReportRecord_`; current-week narratives are projected by Main_WBS_ID and do not duplicate project-wide reports under every Module.
- Actual Project Controls fields are used in this consumer: `Milestone_Status` / `Forecast_Date`, `General_Status` / `Approval_Status`, `Current_Status`, and `Issue_Status`.
- Project Overview report builder renders the same WBS hierarchy, includes direct Module Tasks, and uses `escapeHtmlSafe_` / `reportTable_` for report values.

### Portfolio

- `apiGetPortfolioData` validates Portfolio.view and source-module permissions for Milestones, Risks, Issues, Deliverables, Permits, Approvals and Team_Workload. Procurement and Financial are read only when their view permissions are present.
- It uses the physical schema fields for milestone forecast/status, risk status/rating, issue status, deliverable General_Status, permit Permit_Status, approval Approval_Status, Team_Workload and Logistics_Status.
- Procurement/Financial are normalized through the SI-D01 adapter while preserving approved alias boundaries.
- The function uses direct reads; read/schema failures propagate rather than being converted into an apparently clean zero-result portfolio.

### Gantt / WBS / Baselines / module report

- `apiGetProjectWbsAndSchedule` and `apiGetGanttAndBaselines` use the shared WBS progress projection, Task parent validator, canonical Schedule_Dependencies projection and Project_Baselines rows.
- Project Module report API enforces the selected module's view permission and project scope; the browser report table HTML-escapes values.
- Weekly Reports module report export is a known exception: it returns raw physical rows and does not apply the canonical-first Weekly Report alias adapter. See the dedicated Weekly Report/Digest/Snapshot audit.

## 2. Confirmed Schedule Risk field-mapping defect

`apiGetScheduleRiskData` uses `safePhase15Rows_` and hard-coded date/status field candidates that do not match the current schema-v2 manifest and the 421-field contract:

| Source table | Actual schema-v2 date/status fields | Fields currently read by Schedule Risk | Finding |
|---|---|---|---|
| `Activity` / physical `Sub_WBS` | `Baseline_Finish_Date`, `Actual_Finish_Date`; `Status` | `Planned_Finish_Date`, `Target_End_Date`, `End_Date`, `Finish_Date`, `Due_Date`; `Status` | No current Activity date candidate matches the physical schema; Activity has no Forecast_Finish_Date field. |
| `Task` / physical `Task` | `Forecast_Finish_Date`, `Baseline_Finish_Date`, `Actual_Finish_Date`; `Status` | Not read as a Schedule Risk source table | Task-level deadlines are omitted entirely. |\n| `Milestones` | `Baseline_Date`, `Forecast_Date`, `Actual_Date`; `Milestone_Status` | `Target_Date`, `Due_Date`, `Planned_Date`, `Milestone_Date`; `Status` or fallback `Approval_Status` | Date and status names do not match. |
| `Deliverables` | `Internal_Submission_Date`, `Client_Submission_Date`, `Actual_Submission_Date`; `General_Status`, `Approval_Status` | `Due_Date`, `Target_Date`, `Submission_Date`, `End_Date`; `Status` or fallback `Approval_Status` | Date names do not match; General_Status is not selected as status. |
| `Permits` | `Expected_Approval_Date`, `Actual_Approval_Date`, `Expiration_Date`, `Validity_Start_Date`; `Permit_Status` | `Target_Date`, `Expiry_Date`, `Due_Date`, `Application_Deadline`; `Status` or fallback `Approval_Status` | Date and status names do not match the manifest. |

Additional WBS coverage concern: the Activity source is read from `DB_CONFIG.TABS.SUB_WBS` (physical Activity table). The current Schedule Risk source list does not read the Task table (`DB_CONFIG.TABS.ACTIVITIES`) at all. The approved hierarchy has Task-level forecast/baseline finish dates, so Task schedule risks are not represented by the original reader. Activity itself has no Forecast_Finish_Date field; its baseline is the only schema-defined planned finish date. The corrected reader now treats Activity baseline and Task forecast/baseline as distinct events.

**Expected effect:** with schema-v2 headers and values populated only in the actual contract fields, the original Schedule Risk reader cannot find Activity baseline dates, milestone forecast/baseline dates, deliverable submission dates or permit approval/expiry dates; it also omits Task rows and may return zero overdue/due-soon items. If non-schema legacy columns happen to exist, it may use them instead; that does not establish correct behavior for the current schema. Status fallback can also treat completed records as the default In Progress when the actual status field is not read.

This is a source-to-schema mapping defect, not a live-data observation. No date values were read from the user's live database.

## 3. Alert Threshold Procurement field mismatch

- The alert reader checks canonical `Delivery_Status` for open procurement items and separately checks `Logistics_Status` for strings containing “delay”.
- The current Procurement_Logistics field contract retains `Manufacturing_Status` and `Logistics_Status` as distinct physical fields; neither is approved as a substitute for Delivery_Status. No Delivery_Status physical field is part of the 17-field manifest.
- Therefore the open-procurement alert is not established for the current schema. Logistics delay alerts can still be raised from Logistics_Status. Do not map Manufacturing_Status or Logistics_Status to Delivery_Status without an explicit semantic decision.

## 4. Silent read-error-to-empty behavior in aggregate readers

The following helpers catch all read/schema errors and return an empty array:
- `safePhase11Records_` — Executive Dashboard projects, workload, financial/procurement, Progress_Updates, Weekly_Reports and Audit_Logs.
- `safePhase14Rows_` — Alert Thresholds projects, workload, Financial_Monitoring and Procurement_Logistics.
- `safePhase15Rows_` — Schedule Risk projects, Activity, Milestones, Deliverables and Permits.
- `readPhase18RowsSafe_` — Escalations.
- `readPhase19RowsSafe_` — PMO_Snapshots.
- `safePhase12Rows_` — role/user/workload/Procurement/Financial/Project export/admin reads.

Several calling endpoints still return `success: true` and report zero counts / empty arrays. A malformed/missing sheet or schema/read exception can therefore be presented as “no alerts”, “no overdue items”, “no escalations”, “no snapshots”, or an empty CSV instead of “data unavailable”. This is a material reporting integrity concern; the API does not consistently distinguish a valid empty dataset from an unavailable source.

Project Overview, Portfolio, Gantt and the direct Project Module report path use ordinary reads that generally propagate errors, so behavior is inconsistent across aggregate/report consumers.

## 5. Test coverage

- Current test inventory has WBS consumer parity, Weekly Report contract, composite permission, PMO Snapshot scope, Client Presentation sanitization, database import/schema and SI01 source regression suites.
- No dedicated Schedule Risk field-mapping test exists in the current test inventory.
- Existing WBS consumer parity tests cover Gantt and Project Overview WBS projection, not Schedule Risk date/status mappings or Task schedule-risk inclusion.
- No test verifies Delivery_Status behavior against the physical Procurement manifest or fail-closed read errors across Phase 11/14/15/18/19 safe readers.
- CI at source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: Consolidated Source Regression #11 223/223; Composite Permission #63 16/16. These passing suites do not cover the new gaps.

## 6. Proposed decisions for later approval — not implemented

1. Define the canonical schedule-risk date and status mapping for Activity, Task, Milestones, Deliverables and Permits using actual schema-v2 fields.
2. Decide whether Task rows must be included as first-class schedule-risk items under the approved Project→Module→Activity→Task hierarchy.
3. Preserve the distinct Procurement Manufacturing_Status and Logistics_Status semantics; either define a separate open-procurement rule or approve a semantically supported canonical field. Do not guess an alias.
4. Replace silent empty-on-read-error behavior with explicit source availability/error metadata or fail-closed responses across aggregate readers, while preserving legitimate empty datasets.
5. Add source/mock tests for each table's actual date/status fields, Task coverage, Procurement status distinctions and read-error behavior before implementation.

No code or schema change is authorized by this audit.

## 7. Boundaries

No live Sheet, report, dashboard, alert, schedule-risk scan, export, digest, snapshot or user-facing data operation was executed. No source/schema/data, live identity/role, migration, deployment, merge, paid service or destructive test occurred.
