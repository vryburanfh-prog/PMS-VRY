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
| D10 — Import / backup / Start Fresh | Implemented at source level; full restore completed under D17 | Import preflight retains known field-semantic validation. Start Fresh validates ordered headers, backs up first, journals per-table progress, clears 19 core operational tabs plus any present Escalations / PMO_Snapshots / Client_Presentations, preserves identity/auth/permissions/settings/audit and workbook-only tabs, and reports partial/uncertain failures without blind retry. The separate D17 restore endpoint now covers all 28 schema-v2 application-owned tabs / 421 ordered fields; workbook-only tabs remain preserved. |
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



## WP-SI02 D17 / D18 source implementation — pass 01 (2026-12-19)

The user explicitly approved both D17 and D18. Both are implemented on the existing branch without changing DatabaseSchema.gs, the 28-tab manifest or 421 ordered headers.

### D17 — Full 28-tab application-owned restore
- `buildDatabaseImportPreflight_` now derives the restore plan from all schema-v2 tabs, not only the 25 DB_CONFIG core tabs. Required coverage is 28 tabs / 421 ordered headers.
- Escalations, PMO_Snapshots and Client_Presentations are included. A missing one on either source or destination blocks preflight; absence is never inferred to mean an empty table.
- Roles, Import_Export_History and unrelated destination tabs remain outside the restore write plan and are preserved.
- Preflight remains read-only and includes exact ordered-header, blank/duplicate header, duplicate primary ID, source formula, destination formula, known required-field, enum, numeric/date, Project/WBS/dependency/Progress target, workload, assignment mirror and Weekly Report checks.
- The full spreadsheet backup is created and re-opened through Drive before any destination mutation. Each application tab receives start/completion audit events. Restore is sequential/non-atomic; failures include RST operation ID, backup reference, completed/attempted tab, stage and DO NOT RETRY recovery instruction.
- Added `apiRestoreDatabaseFromGoogleSheet` and `apiPreviewDatabaseRestoreFromGoogleSheet`; former Import API names remain backward-compatible aliases. UI text and actions now clearly say full restore.

### D18 — Strict scoped CSV dataset/read contract
- Only exact `portfolio`, `workload`, `procurement`, and `financials` keys are accepted. Blank, padded, unknown and differently-cased values fail before reads.
- Unknown keys never fall through to Projects. Valid zero-row datasets remain successful.
- Source/schema/permission/read errors are surfaced rather than represented as successful empty exports. CSV serialization occurs before success audit. Audit failure after serialization returns `success:false`, `uncertain:true`, and no downloadable CSV payload.
- Existing CSV escaping/formula-injection handling is unchanged.

### Regression coverage and final source/mock checkpoint
- `tests/database_import_preflight.test.js`: 14/14 passed, including all 28 failure boundaries, missing optional tab behavior, 28-tab success, 421 headers, backup re-open verification, and recovery metadata.
- `tests/scoped_csv_contract.test.js`: included in WP-SI02 suite for exact keys, zero rows, read errors, permission denial, audit uncertainty and key-to-dataset mapping.
- WP-SI02 Source Integrity Regression run 50493238453: success, 126/126.
- Database Import Preflight and Recovery Regression run 50493238509: success, 14/14.
- WP-SI01 Consolidated Source Regression run 50493238477: success, 230/230.
- Project Progress / Client Presentation Security run 50493238441: success.
- WBS Consumer Parity run 50493238408: success.
- WBS Leaf run 50493238375: success.
- Dependency and Archive Recovery run 50493238366: success.
- Weekly Report Contract run 50493238473: success.

Tested application source checkpoint: `606693af12dc5ecf1a526373c57b32ac4e19664d`. All checks are source/mock-only. No live Google Sheets/Drive operation, backup, import, restore, Start Fresh, Apps Script runtime/browser/identity acceptance, trigger, email, deployment or merge occurred. External/manual workbook consumers remain Unknown; WP-SI02 remains In Progress.



## External consumer-integrity review addendum — 2026-12-19

The programme owner confirmed No for all external/manual consumer categories: external Excel workbooks, external scripts/automations, external dashboards/reports, manual copying/reporting, and external use of workbook-only `Roles` / `Import_Export_History`. Additional details were blank. This is recorded as user-confirmed no known external consumers.

A source-level inspection at branch HEAD `e7db6403234b67733bb28f17f6a6dd4374a36032` covered `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `index.html`, and `Presentation.html`. Spreadsheet I/O calls were found in Apps Script server-side files; the HTML pages contain no direct sheet I/O. No application read/write path was found for workbook-only `Roles` or `Import_Export_History`. Internal consumers remain within the PMS-VRY server API/UI surface documented in the WP-SI02 audits.

This closes the external/manual consumer confirmation gate for the current scope. It does not certify external accounts, unprovided workbooks, undocumented integrations, live spreadsheet state, Apps Script runtime or browser behavior. No live Google Sheets/Drive operation occurred.

**Historical-note correction:** any earlier addendum in this file stating that the full 28-tab restore or strict CSV contract remained unimplemented is superseded by the D17/D18 implementation section above and the later D17/D18 checkpoint evidence.


## Formal WP-SI02 closure — 2026-12-19

The programme owner explicitly approved formal WP-SI02 closure at the documented source/mock acceptance level. D01–D18, the 28-tab / 421-field schema and relationship inventory, source/mock verification, user-confirmed external-consumer inventory, and bounded application consumer scan form the closure basis. The closure is recorded in WP-SI02_EXIT_GATE_AUDIT.md.

**Status: CLOSED.** Live Sheets/Drive, Apps Script runtime, browser, identity/role and production acceptance remain untested and outside the approved scope. No live mutation, deployment, merge or paid service occurred. WP-SI03 is authorized and In Progress.
