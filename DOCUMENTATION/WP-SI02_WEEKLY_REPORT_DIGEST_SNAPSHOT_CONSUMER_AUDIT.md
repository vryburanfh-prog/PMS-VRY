# WP-SI02 — Weekly Reports, PMO Digest and Snapshot Consumer Audit

**Status:** Source-level audit pass complete for inspected paths; broader field-consumer reconciliation remains open.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Source checkpoint:** `b062538fbc6e01f526393186f9d5734e429870f5` (documentation-only checkpoint; source unchanged from `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`)

## 1. Weekly Reports

### Confirmed compatibility behavior

- `normalizeWeeklyReportRecord_` performs canonical-first dual-read projection for historical aliases:
  - `Accomplishments` / `Key_Accomplishments`
  - `Ongoing_Activities` / `Activities_Completed` / `Ongoing_Tasks`
  - `Pending_Activities` / `Pending_Tasks`
  - `Issues_Encountered` / `Major_Concerns` + `Risks_and_Issues`
  - `Next_Steps` / `Planned_Activities`
  - `Management_Attention_Required` / `Management_Support_Required` / `Management_Support_Needed`
- `apiSaveWeeklyReport` accepts legacy request aliases but writes canonical fields only; historical alias columns are not rewritten.
- Primary Progress & Weekly Reports reader and Project Overview use the canonical dual-read adapter. The browser Weekly Reports form/display/edit path uses canonical names and escapes report text before HTML rendering.
- Weekly Report percentage fields are historical report snapshots and do not update Project overall progress.

### Cross-consumer gaps

1. `apiGetProjectModuleReportData` returns raw Weekly_Reports rows without calling `normalizeWeeklyReportRecord_`. The module print/export report path therefore differs from the normalized primary reader and Project Overview. Historical alias-only values remain in physical columns but do not appear under canonical projected field names in that export.
2. `apiSaveWeeklyReport` uses UI min/max constraints for 0–100 percentages but does not enforce finite 0–100 values server-side. `Number(value) || 0` turns invalid/blank values into zero but permits negative and above-100 numbers.
3. Save resolves an existing Report_ID and checks ownership before permission authorization. Delete authorizes first, but physically deletes the row before Audit_Logs write. Create/update also persist before audit. No lock/compensation or partial-failure recovery is present in these generic functions.
4. The save function requires Reporting_Week or Reporting_Period, while the UI marks both as required. This is a UI/server contract mismatch (server permits one).
5. `apiGetProgressAndWeeklyReports` requires `Progress.view` and conditionally gates Weekly_Reports by its permission flag, but also reads and returns Module, Activity and Task rows for the form without an explicit `WBS_Schedule.view` check or `assertCompositeSourcePermissions_`. Confirm whether Progress.view is intentionally sufficient for WBS lookup data; otherwise this is a source-module permission gap.
6. No test currently establishes weekly save/delete audit-failure recovery, percentage bounds, the module-report export's canonical projection, or the WBS permission behavior of `apiGetProgressAndWeeklyReports`.

## 2. Executive Dashboard and Unified PMO Digest

- `apiGetExecutiveDashboardData` checks Projects.view plus Team_Workload, Progress and Weekly_Reports source permissions. Financial and Procurement data are only read when their corresponding module view permission is present; financial committed totals are marked unavailable if the schema cannot be read.
- `apiGetAlertThresholdsData` requires Team_Workload, Financial_Monitoring and Procurement_Logistics permissions.
- `apiGetScheduleRiskData` and `apiGetEscalationsData` perform their own source permission checks before reading their sources.
- `apiBuildUnifiedPmoDigest` composes these source APIs; a denied downstream source call propagates and prevents digest output. Existing composite regression includes a denied Alert Thresholds propagation test.
- **Dispatch boundary gap:** `apiDispatchPmoDigestEmail` checks privileged-management role and Projects.view but accepts caller-supplied `digestBody` and does not rebuild the digest or revalidate the source-module permissions used by the builder. A direct caller could submit arbitrary text that purports to contain restricted module data. It sends email before writing Audit_Logs; audit failure after dispatch can leave the email sent while the caller receives an error and may retry.
- `apiGetDigestTriggerStatus` returns filtered SEND_PMO_DIGEST history from Audit_Logs under its privileged-management/Projects permission gate; it does not explicitly assert Audit_Logs.view. Confirm whether the privileged-only scope is the approved policy.
- `apiSaveDigestTriggerConfig` persists Script Properties, deletes existing triggers and then creates the replacement trigger. A trigger creation failure can leave the config enabled but no matching trigger, with no compensating restoration or explicit partial-state result.
- `hourOfDay` normalization uses `Number(value) || 8`; valid midnight value `0` becomes 8. UI allows 0–23, so this is a configuration contract defect.
- `runScheduledPmoDigestTrigger_` sends email directly and does not write the SEND_PMO_DIGEST audit event that the history reader expects. Manual dispatch writes the audit event after sending.
- No digest email dispatch, trigger failure, zero-hour, or scheduled-run audit test was found in the current test inventory.

## 3. PMO Snapshot and Escalation consumers

- Snapshot visibility and portfolio capture scope are correctly guarded by the current helpers; regression tests cover assigned-project vs portfolio scope.
- Snapshot capture computes all source metrics before creating/mutating the sheet, so a denied source module prevents sheet creation. Snapshot/Escalation audit IDs use their own row identifiers.
- `ensurePhase19Sheet_` writes headers only when the tab is absent or empty; it does not validate an existing ordered header row or duplicate headers before `appendRow`/header-mapped write.
- `readPhase19RowsSafe_` catches every read/schema error and returns an empty array. Snapshot retrieval can therefore present a schema/read failure as an empty snapshot history.
- `apiCapturePmoSnapshot` appends the snapshot before Audit_Logs write and has no partial-failure journal/compensation. If audit or the subsequent response read fails after append, the UI may show failure even though the snapshot exists; a user retry can create a duplicate snapshot. No idempotency key or duplicate-capture check is present.
- Snapshot ID uses second-resolution timestamp plus a three-digit random suffix; collision is unlikely but not formally prevented.
- Escalation sheet ensure/read helpers have the same broad pattern: create headers only when absent/empty, no existing ordered-header validation; read errors return an empty array. Escalation upsert appends/updates before audit and has no partial-failure recovery.
- Snapshot/escallation fields are also consumed by the Executive Dashboard, Unified Digest, Alert/Schedule risk modules, Snapshot templates and Audit history. A field-level matrix must preserve these shared projections and their source permission requirements.

## 4. Test evidence and test gaps

At source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`:
- WP-SI01 Consolidated Source Regression #11 / run `50484237314`: 223 passed / 0 failed.
- Composite Permission Regression #63 / run `50484237325`: 16 passed / 0 failed.
- `weekly_report_contract.test.js` verifies canonical-first alias reads, canonical-only writes, Project Overview/primary reader normalization, UI canonical field use and schema retention of historical aliases.
- `pmo_snapshot_scope.test.js` verifies scope filtering, capture scope, pre-write source permission checks and own-row audit IDs.
- `composite_permissions.test.js` verifies unified digest propagation of a denied Alert Thresholds permission and snapshot metric permission checks.

The above do not establish the identified direct dispatch boundary, scheduled audit, trigger rollback, zero-hour, Weekly Report failure recovery, raw module export parity, Progress/WBS permission contract, or snapshot/escalation header/audit recovery. Tests are source/mock tests, not live acceptance.

## 5. Open decisions — audit only

1. Decide whether Progress.view may disclose WBS lookup rows from Module/Activity/Task; otherwise require WBS_Schedule.view.
2. Decide how Weekly Report module exports should normalize legacy aliases consistently with the primary reader and Project Overview.
3. Define server-side Weekly Report percentage and period requiredness contract.
4. Require digest email dispatch to bind to a server-generated, permission-checked digest rather than arbitrary caller text; define recipient restrictions and dispatch/audit idempotency.
5. Define trigger config atomicity, error recovery and correct hour-0 handling; audit scheduled sends.
6. Define schema header reconciliation and partial-failure recovery for Escalations and PMO_Snapshots.
7. Define snapshot capture idempotency/duplicate handling and distinguish a failed read from a valid empty snapshot list.

No code or schema change is authorized by this audit.

## 6. Boundaries

No Weekly Report, digest email, trigger, snapshot, escalation, or live data operation was performed. No live Sheet/runtime/browser/identity, migration, deployment, merge, paid service or destructive test occurred. No source/schema/data was changed.


## Digest schedule configuration remediation follow-up — 2026-12-23

The earlier audit findings about trigger configuration atomicity and error recovery are partially superseded by the later implementation and test evidence below; the historical audit above remains unchanged.

- Current source has a serialized trigger replacement path: create the new time-driven trigger, obtain its unique ID, persist the configuration containing that ID, and only then remove older matching triggers. Existing regression tests cover replacement ordering, failed persistence cleanup, preservation of the old trigger, and the shared mutation lock.
- This follow-up corrected an additional invalid-state presentation defect. When the stored object is structurally parseable but invalid because an enabled schedule lacks triggerUid, readPhase17Config_() now preserves safe validated display fields (including enabled=true) while retaining configStatus=INVALID. Scheduled dispatch remains fail-closed.
- Configuration validation errors are returned through configError only; they are no longer copied into cleanupWarning. This removes the duplicate red/orange display while preserving independent trigger-inventory and stale-trigger warnings.
- Added assertions in tests/pmo_digest_dispatch_integrity.test.js for the preserved enabled intent and deduplicated diagnostics.
- Exact tested HEAD: 9813a397ac6538058b48c0b6300a81813f0468de. WP-SI02 Source Integrity Regression: 203/203 passed; API Dispatcher Contract Regression: 215/215 passed. Related exact-head regression workflows also passed: Weekly Report Mutation Recovery 12/12; Project Controls Registry Mutation Recovery 11/11; Progress Log Lifecycle Governance 22/22; Weekly Report Contract 21/21. Counts are suite-specific and overlapping.
- Remaining limitations: no live Script Properties/trigger inventory was inspected or repaired in this source change; trigger visibility is limited to the current user's Apps Script inventory. No live scheduled dispatch, email, browser acceptance, Apps Script runtime acceptance or production deployment was performed. The live configuration must be reconciled through the existing administrator save flow after an approved release; no arbitrary trigger UID is valid.


## Digest schedule read-only operational diagnostic — 2026-12-23

The programme owner supplied a consolidated read-only cutover evaluation reporting:
- Operational diagnostic: `ENABLED_TRIGGER_VISIBLE_TO_CURRENT_USER`.
- Digest schedule configuration: `VALID · Enabled`.
- Configured trigger visibility: current user.
- Stale digest triggers visible to this user: **0**.
- Manual acceptance: **PENDING**; production cutover authorization: **NOT GRANTED**.

This is recorded as user-provided operational evidence, not independently reproduced by repository CI. It supports that the prior missing-`triggerUid` configuration error is no longer present in the evaluated runtime and that the configured trigger is visible within the current user's Apps Script inventory. It does not establish visibility for other users, scheduled execution, successful digest construction or email delivery, end-to-end permissions, browser/mobile acceptance, backup/recovery acceptance, or production readiness. No trigger, Script Property, email, spreadsheet, Drive file, deployment, or merge action was performed by this repository update.

**Disposition:** Digest configuration/trigger visibility checkpoint achieved; manual operational acceptance and cutover remain blocked. Continue source-only work and retain the existing zero-cost / no-live-mutation boundary.
