# WP-SI02 — Remediation Implementation Log

**Status:** Source-only implementation pass 01 complete for the approved D01–D16 package, subject to the explicit residual items below.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Approval:** User approved the complete `WP-SI02_DECISION_AND_REMEDIATION_PACKAGE.md` on 2026-12-19.  
**No live operations:** No live Google Sheets, user identities, permissions, browser acceptance, production deployment, merge, paid service, or destructive test was performed.

## 1. Approved decision implementation status

| Decision | Status | Implemented behavior / evidence |
|---|---|---|
| D01 — Schedule Risk field mapping | Implemented | Reads actual schema-v2 dates/statuses for Activity, Task, Milestones, Deliverables and Permits; includes Task rows and direct Module→Task; preserves separate internal/client submission and permit expiry/approval events. **Schema correction:** Activity has Baseline_Finish_Date and Actual_Finish_Date only; it has no Forecast_Finish_Date. Task has forecast/baseline/actual finish dates. Activity uses Task_Name as its title; Task uses Activity_Name. |
| D02 — Aggregate reader availability | Implemented | Core Phase 11/12/14/15/18/19 safe readers distinguish a valid empty table from missing/malformed/unreadable source data and surface errors rather than silently returning empty arrays. |
| D03 — Project Controls API contract | Implemented | Schema-v2 field allowlist, unknown-field rejection, server-owned Project_ID/record ID, required fields, enums, date/risk validation, Repository URL protocol validation and active same-Project Module/Activity relationship validation. Unchanged historical WBS references remain compatible. |
| D04 — Team_Workload contract | Implemented | Whole-number 0–100 allocation, supported status, valid date/calendar order, and active same-Project Module/Activity parent validation. UI maximum now matches API maximum. Employee identity remains separate from Users. |
| D05 — Progress lookup permission | Implemented | Progress endpoint requires WBS_Schedule.view before returning Module/Activity/Task lookup rows; regression verifies denial occurs before WBS reads. |
| D06 — Weekly Reports | Implemented | Canonical-first adapter now applies to Module Report export; API enforces both Reporting_Week and Reporting_Period and finite 0–100 planned/actual snapshot percentages. |
| D07 — Unified Digest dispatch | Implemented | Dispatch ignores caller-supplied digest text, rebuilds through the server-side permission-checked builder, validates recipients and classifies SENT / UNKNOWN / SENT_AUDIT_FAILED. |
| D08 — Digest trigger configuration | Implemented | Hour 0 is preserved; replacement trigger is created and assigned a trigger UID before old triggers are deleted; stale triggers are ignored; config failure removes the replacement; scheduled dispatch writes an audit event and distinguishes uncertain send/audit outcomes. |
| D09 — Snapshot/Escalation ancillary tables | Implemented | Exact ordered-header validation; Escalation write/audit compensation and Project ownership checks; Snapshot idempotency request key retained in the UI across uncertain retries; append/audit compensation and explicit no-retry outcomes. |
| D10 — Import / backup / Start Fresh | Partially implemented | Import preflight adds Progress target-mode, WBS, Workload, Weekly Report, Project Controls, assignment-mirror and field-semantic validation. Start Fresh now validates ordered headers, backs up first, journals per-table progress, clears 19 core operational tabs plus any present Escalations / PMO_Snapshots / Client_Presentations, preserves identity/auth/permissions/settings/audit and workbook-only tabs, and reports partial/uncertain failures without blind retry. The existing 25-table import remains explicitly **not** a full 28-tab restore; no new automated 28-tab restore endpoint was added. |
| D11 — Audit redaction | Implemented | Recursive field-aware redaction removes password/salt/hash/token/secret/credential/authorization/API-key/private-key material from Previous_Value and Updated_Value, including nested objects and JSON strings. |
| D12 — Procurement status semantics | Implemented | Manufacturing_Status and Logistics_Status remain distinct; no Delivery_Status alias is inferred. Open Procurement count is unavailable when no canonical Delivery_Status exists; Unified Digest preserves “Unavailable” rather than converting it to zero. |
| D13 — Assignment field precedence | Implemented | Assignment_Status is canonical for active membership; Is_Active is a legacy fallback only when canonical status is blank. Writers continue mirroring canonical/compatibility fields. Import preflight rejects conflicting User_ID/User_Email and paired-field values. |
| D14 — Activity predecessor / legacy WBS compatibility | Preserved | No field merging or historical rewrite. Activity.Predecessor_Activity remains separate/uncertain; Task Schedule_Dependencies remains canonical. Blank-as-active Task archive semantics and historical Sub_Sub_WBS_ID / Parent_WBS_ID values are preserved. |
| D15 — Client Presentation generation | Implemented | Exact header validation before AI generation; collision-resistant UUID Deck_ID; generation audit; append/audit compensation; public reader validates headers and retains explicit PUBLISHED gate and sanitizer. |
| D16 — HTML output encoding | Implemented | Project Controls and Team_Workload data-derived cells, selectors, titles and labels are HTML-escaped. Repository links accept only absolute HTTP(S) URLs and are escaped at the href sink. |

## 2. Source-only regression coverage added

- `tests/schedule_risk_schema_v2.test.js`
- `tests/aggregate_source_availability.test.js`
- `tests/progress_wbs_permission.test.js`
- `tests/project_controls_server_validation.test.js`
- `tests/team_workload_server_validation.test.js`
- `tests/weekly_report_contract.test.js` (extended)
- `tests/pmo_digest_dispatch_integrity.test.js`
- `tests/audit_log_redaction.test.js`
- `tests/ancillary_table_integrity.test.js`
- `tests/start_fresh_scope_recovery.test.js`
- `tests/project_assignment_canonical_precedence.test.js`
- `tests/client_presentation_generation_integrity.test.js`
- `tests/project_controls_output_encoding.test.js`

Workflow: `.github/workflows/wp-si02-source-integrity-regression.yml`, dependency-free Node test runner.

## 3. CI evidence and rerun requirement

- WP-SI02 Source Integrity Regression: **passed** at commit `832a2a4b9d10326e5004cf96bde1a377434b133b` (2026-12-19).
- At the immediately preceding source commit, Dependency and Archive Recovery, WBS Consumer Parity, Weekly Report Contract, Database Schema, Database Import Preflight, WBS Leaf and Composite Permission regressions passed.
- Project Progress / Client Presentation and WP-SI01 Consolidated workflows initially failed because their older test harnesses did not stub the newly required ancillary header validator / appended row index. Those harnesses have since been updated. A final rerun of the full existing workflow set is required before marking cross-suite verification complete.

No live data test is implied by source/mock CI.

## 4. Explicit residual items

1. D10 is partial: the 25-table importer is not a full 28-tab restore. Complete restore remains a controlled/manual backup recovery path until a separately designed and tested 28-tab restore transaction exists.
2. External/manual workbook consumer review remains incomplete. No physical spreadsheet outside the supplied sample and repository contract was inspected.
3. SI02-F20 (unknown scoped CSV dataset keys falling through to Projects) was recorded in the defect register but is not part of approved D01–D16. It remains deferred and unchanged.
4. Live Google Sheets, browser, identity/role and production acceptance remain excluded.
5. No historical data cleanup, schema/header migration, public token operation, trigger execution, email dispatch, backup, import, restore or Start Fresh operation was executed.

## 5. Next gate

Run the complete source regression workflow set after the test-harness updates; inspect all failures and correct only source/mock regressions. Then reconcile the implementation log, field coverage matrix, defect register, roadmap, development status, session handoff and continuation prompt. Keep WP-SI02 In Progress until D10 restore scope, external/manual consumers and full cross-suite evidence are closed.

## Final cross-suite rerun — 2026-12-19

The test harness updates were committed and the requested final workflows were triggered on the approved branch. All completed successfully:
- WP-SI01 Consolidated Source Regression — run 50490145974, job `wp-si01-consolidated-regression`, success.
- Project Progress and Client Presentation Security Regression — run 50490146021, job `project-progress-integrity`, success.
- WP-SI02 Source Integrity Regression — run 50489830696, job `wp-si02-source-integrity-regression`, success.

All setup, checkout, Node setup, test and post-job steps in the three runs succeeded. The two previously failing test harnesses now pass. This closes the outstanding source/mock CI rerun gate for this pass. It is not live Apps Script, browser, Google Sheets, identity or production acceptance.

