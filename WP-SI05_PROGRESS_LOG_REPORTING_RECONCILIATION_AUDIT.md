# WP-SI05 — Progress Logs, Reporting & Performance Reconciliation Audit

**Status:** IN PROGRESS — SOURCE DISCOVERY / AUDIT ONLY  
**Date:** 2026-12-20  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Programme sequence:** WP-SI05 of the approved fixed six-package Structural Integrity & Project Controls milestone  
**Predecessor:** WP-SI04 formally closed at source-development level by owner approval on 2026-12-20  
**Scope boundary:** No application source, database schema, physical sheet headers, historical records or live data changed by this kickoff.

## 1. Purpose

Establish a reliable, auditable distinction between:

1. submitted Progress Log evidence;
2. reviewed/approved or rejected evidence;
3. progress actually applied to an execution item;
4. the current effective WBS progress state;
5. immutable or controlled historical Weekly Report snapshots; and
6. current Project Overview, Portfolio, Executive Dashboard, PMO and export/report projections.

The work package will reconcile lifecycle, authorization, audit, transaction/partial-failure, historical snapshot, date/status and consumer consistency. It must preserve the approved hierarchy **Project → Module → Activity → Task**, SI03/SI04 measurement and weighting contracts, and existing permission boundaries.

## 2. Confirmed source inventory (initial checkpoint)

### 2.1 Daily Progress Logs

- Persistence table: `Progress_Updates`, configured as `DB_CONFIG.TABS.PROGRESS_UPDATES` in `Database.gs`.
- Read API: `apiGetProgressAndWeeklyReports(projectId)` in `Code.gs`.
  - Requires `Progress.view` and WBS source visibility.
  - Applies project scoping; Project Team Members are filtered to their own submitted logs using `Submitted_By_Email` with a legacy `Submitted_By` fallback.
  - Returns stored log snapshots separately from a freshly calculated WBS progress projection.
  - Weekly Reports are returned only when `Weekly_Reports.view` is granted.
- Save API: `apiSaveProgressLog` / `apiSaveProgressLogLocked_`.
  - Runs under the WBS execution mutation lock.
  - Enforces project ownership, team-member ownership/edit restrictions and measurement-method validation.
  - Writes the Progress_Updates row and primary audit event; partial persistence/audit uncertainty is separately recorded.
  - Submission is explicitly evidence-only. It does not apply progress or roll up the Project.
- Review API: `apiReviewProgressLog` / `apiReviewProgressLogLocked_`.
  - Requires `Progress.approve`; writes approval/rejection and a review audit event.
  - An Approved log is applied only when the caller requests application.
  - Target application validates the active Project/Module/Activity/Task chain and the current execution mode.
  - Quantity, manual percentage and milestone methods are revalidated at application.
  - Target write, Project roll-up and application audit have separate partial-failure evidence.
- Application ordering/idempotency helper: `getProgressLogApplicationAuditState_`.
  - Reads prior `APPLY_PROGRESS_LOG` events from `Audit_Logs`.
  - Detects a previously applied Log_ID and the latest applied Log_Date per target.
  - Rejects a duplicate or older snapshot; Activity-only logs remain historical evidence if Tasks have since been added.
- UI: `index.html`, Phase 8 Daily Progress Logs / Weekly Reports block (approximately lines 4229–5055). It exposes submission, review, filtering, edit, CSV and print flows.

### 2.2 Weekly Project Reports

- Persistence table: `Weekly_Reports`, configured in `Database.gs`.
- Read/normalization: `normalizeWeeklyReportRecord_` maps legacy aliases to canonical fields without rewriting historical rows. Canonical nonblank values win.
- Save API: `apiSaveWeeklyReport`.
  - Requires `Weekly_Reports.create/edit` and WBS visibility.
  - Requires nonblank Reporting_Week and Reporting_Period.
  - Defaults planned/actual snapshot values from the current effective WBS calculation; explicit numeric values are accepted when supplied, including when current progress is unavailable.
  - Writes a report record and Audit_Logs event.
- Delete API: `apiDeleteWeeklyReport` deletes the physical row and then writes an audit event. Transaction/partial-failure behavior requires review.
- Database setup appends legacy-compatible Weekly_Reports fields and Progress_Updates metadata/evidence fields without reordering existing headers.
- UI: weekly report form, cards, edit/delete, CSV export and print output are in the same Phase 8 block in `index.html`.

### 2.3 Current-state and reporting consumers

- `apiGetProjectOverviewData` reads Weekly_Reports, derives the current ISO reporting week, selects the latest report per Module for narrative context, and presents current effective Module progress separately from the report's stored planned/actual snapshot.
- `apiGetPortfolioData` calculates portfolio progress from effective WBS execution progress; it does not treat submitted Progress Log percentages as current progress.
- `apiGetExecutiveDashboardData` calculates current progress from effective WBS execution leaves and separately reports Progress Log and Weekly Report counts.
- Phase 8 CSV/print export is client-side from the currently loaded log/report collections. Weekly report export uses an explicit column list; Progress Log export uses keys from the first returned row.
- The Weekly Report and Progress Log UI currently coexists in one Phase 8 workspace; permission visibility and export scope must be reconciled with server-side data scope.

## 3. Initial source-level observations (not yet defect conclusions)

1. The architecture intentionally separates a submitted log from the current WBS state: save is evidence-only; approval/application is a separate operation; dashboards use the effective WBS projection.
2. The Progress Log application idempotency/order record is derived from Audit_Logs rather than a dedicated application ledger or new schema field. Its resilience to missing, malformed, incomplete or duplicated audit rows must be examined.
3. Approval status persistence precedes optional execution-target application. A caller can therefore receive an application error after the approval decision has persisted; UI refresh/reconciliation behavior is designed around that uncertain outcome.
4. The Progress Log save endpoint accepts an approval status from some authorized callers, while the apply operation is separately performed through the review endpoint. This state-transition interaction requires an explicit lifecycle audit.
5. Weekly Report snapshots can be supplied manually when WBS progress is unavailable. The report contract must distinguish user-entered snapshot evidence from automatically derived current progress and retain provenance/data-quality context.
6. Weekly Report save/delete and Progress Log save/review do not all visibly share the same transaction/lock strategy. Their concurrency, audit partial-failure and retry behavior must be traced before any change.
7. The Project Overview's reporting-week and latest-per-Module selection is a separate projection from the Phase 8 report list. Boundary dates, week-year parsing, duplicate reports and tie-breaking need deterministic tests.
8. CSV and print exports are client-side projections; their fields, null handling, scope and historical alias behavior need parity review against the API contract.

These are source observations and audit questions, not approved changes. No business rule is changed by this document.

## 4. Required audit workstreams

| ID | Audit workstream | Required evidence |
|---|---|---|
| SI05-A01 | Progress Log lifecycle/state machine | Submit, edit, approve, reject, re-review, apply, duplicate apply, stale/out-of-order, archive/reparent and historical-only cases |
| SI05-A02 | Application integrity and recovery | Target write, roll-up, audit write, partial/unknown outcomes, idempotency and safe retry/reconciliation |
| SI05-A03 | Measurement/evidence contract | Quantity cumulative-vs-incremental semantics, manual evidence, milestone evidence, status/date rules and consistency with SI03/SI04 |
| SI05-A04 | Authorization and scope | Project isolation, team-member ownership, reviewer permissions, WBS lookup permissions, weekly report access and export scope |
| SI05-A05 | Weekly Report snapshot contract | Reporting period/week identity, status date, source/provenance, manual override, unavailable WBS progress, edit/delete/history and duplicate handling |
| SI05-A06 | Project Overview / Module narratives | Current vs historical progress, ISO week/year boundaries, latest report selection, project-wide vs Module-specific reports |
| SI05-A07 | Portfolio / Executive Dashboard / PMO | Current effective progress vs log/report counts and snapshots; cross-project aggregation, permissions and data-quality states |
| SI05-A08 | CSV / print / presentation / other exports | Field parity, null/zero semantics, escaping, date formatting, permission-scoped completeness and legacy aliases |
| SI05-A09 | Database/schema compatibility | Existing Progress_Updates and Weekly_Reports ordered headers, legacy aliases, import/restore, no destructive migration |
| SI05-A10 | Regression and reconciliation | Deterministic source/mock tests for all approved lifecycle, report, consumer and failure-path rules |

## 5. Business rules to preserve unless evidence and owner approval justify a change

- Submitted evidence is not automatically current progress.
- Only an authorized review/application path may mutate an execution target from a Progress Log.
- Current progress is derived from the approved Project → Module → Activity → Task execution hierarchy and SI03/SI04 measurement/weighting rules.
- Historical Weekly Report values remain snapshots; they must not be silently rewritten to match today's WBS progress.
- Current effective progress, planned progress, earned Project Weight and monetary EVM are distinct measures. Do not label weighted physical progress as monetary Earned Value.
- Do not invent missing actuals, coerce unavailable progress to 0%, or use a stale stored value as current when the authoritative summary is unavailable.
- Preserve existing IDs, historical rows, ordered headers, role ceilings, project scoping, approval, audit and compatibility behavior unless a specific approved change is required.
- No new physical schema/header migration without a documented compatibility case and explicit owner approval.

## 6. Operational exclusions / residual risks

WP-SI04 closure accepted the following limitations as residual risks; WP-SI05 does not silently clear them:
- Apps Script runtime execution.
- Browser acceptance.
- Live Google Sheets/Drive reads, writes, restore or migration.
- Google identity/role acceptance.
- Live triggers, notifications or email.
- Production deployment/acceptance and destructive or production-like data tests.

Only zero-cost source inspection and deterministic GitHub Actions Node/source/mock tests are permitted under the current authorization. No merge, deployment, paid service or live data mutation.

## 7. Immediate next actions

1. Complete the call-site and writer/reader inventory for Progress_Updates and Weekly_Reports, including all APIs, UI event handlers, audit writers, import/restore paths, dashboards, PMO summaries, exports and any historical presentation consumers.
2. Build a lifecycle state-transition matrix and transaction/partial-failure matrix from actual source behavior.
3. Trace all report snapshot fields and current-vs-historical projections end to end.
4. Record confirmed gaps with exact file/function references and severity; distinguish source defects from business-policy decisions.
5. Propose minimal source-only corrections and regression tests only after the audit matrix is complete. Do not implement based solely on the initial observations above.

## 8. Kickoff source references

- `Code.gs`: `apiGetProgressAndWeeklyReports`, `apiSaveProgressLog`, `apiSaveProgressLogLocked_`, `apiReviewProgressLog`, `apiReviewProgressLogLocked_`, `getProgressLogApplicationAuditState_`, `applyApprovedProgressLogToExecutionTarget_`, `normalizeWeeklyReportRecord_`, `apiSaveWeeklyReport`, `apiDeleteWeeklyReport`, `apiGetProjectOverviewData`, `apiGetPortfolioData`, `apiGetExecutiveDashboardData`.
- `Database.gs`: `DB_CONFIG.TABS.PROGRESS_UPDATES`, `DB_CONFIG.TABS.WEEKLY_REPORTS`, schema setup and ordered-header append calls.
- `ProgressMeasurement.gs`: measurement method validation, effective execution progress and roll-up basis contracts.
- `index.html`: Phase 8 Progress Log / Weekly Report UI, review/apply confirmation and uncertain-outcome refresh, CSV/print, Executive Dashboard modal.

**Audit boundary:** initial source inventory only. WP-SI05 is not ready for implementation or closure.

## 9. Expanded source call-site checkpoint — 2026-12-20

The following additional readers/writers were traced after the initial kickoff inventory:

- `apiDeleteWbsRecordLocked_` in `Code.gs` checks Progress_Updates references before permanent deletion of a Module, Activity or Task. The expected historical-retention behavior is therefore enforced at the WBS deletion boundary; archive/reparent interactions still need lifecycle testing.
- `hasApprovedProgressEvidenceForTask_` in `Database.gs` recognizes approved 100% Task evidence only when the log belongs to the same Project and includes Evidence_Reference or Notes. This helper is part of the Task progress/evidence contract and must remain consistent with Progress Log approval/application.
- Database import/restore preflight in `Code.gs` validates Progress_Updates dates, numeric progress/quantity, target Module/Activity/Task ownership, target mode and measured-log rules; it validates Weekly_Reports required period fields and 0–100 planned/actual snapshots. Import/restore is a separate path from live save/review and must remain parity-tested.
- `apiGetProjectModuleReportData` exposes Project Progress and Weekly Reports as permission-scoped report datasets. Project Team Member Progress exports are owner-filtered; Weekly Reports pass through the canonical-first alias normalizer. The Project Progress report also returns a separate current effective WBS summary.
- `apiGetProjectOverviewData` explicitly distinguishes current effective Module progress from the stored Weekly Report snapshot used in narrative context. It selects the current ISO week and latest submitted report per Module; project-wide reports are not duplicated across Modules.
- The existing `tests/weekly_report_contract.test.js` covers canonical/legacy alias normalization, canonical-only writes, required period/progress bounds, report API/export normalization and UI canonical-field use. The current test file does not by itself establish complete Progress Log lifecycle, application recovery or Weekly Report transaction coverage.

### Candidate reconciliation questions requiring a complete trace

1. `apiSaveProgressLogLocked_` accepts an authorized caller-supplied Approved/Rejected status but deliberately does not apply progress; the UI also passes an `applyToSchedule` argument to save although the server treats submission as evidence-only. Confirm the intended UX/state-machine contract and remove misleading controls only if approved by the evidence-backed design.
2. Review can change an existing log's approval status. Determine the required behavior when a previously applied log is later rejected or edited by a privileged user: retain applied execution state, require compensating correction, or prohibit the transition. Do not infer rollback semantics.
3. `apiSaveWeeklyReport` and `apiDeleteWeeklyReport` write the report row/delete before writing Audit_Logs and do not use the same visible mutation-lock/partial-failure pattern as Progress Logs. Define safe uncertain-outcome handling, concurrency and retry semantics.
4. Weekly Report API validation currently requires nonblank Reporting_Week/Reporting_Period and finite 0–100 snapshots, while import preflight applies similar required-field/range checks. Determine whether canonical ISO week/year, period/date consistency, duplicate project-week-Module identity, status date and snapshot provenance require stronger rules.
5. Weekly Report snapshots can be explicitly entered even when the WBS summary is available or unavailable; no dedicated source/provenance field is apparent in the current record contract. Determine how readers distinguish a user-attested snapshot from an automatically prefilled WBS snapshot without rewriting historical rows or adding fields prematurely.
6. Progress Log application idempotency and latest-date ordering rely on Audit_Logs. Confirm the failure behavior if an application audit is absent, malformed, duplicated or only partially persisted, and whether an auditable reconciliation process can safely detect applied target state.
7. Progress Log UI export derives CSV columns from the first row's keys, while Weekly Report export uses a fixed column list. Confirm stable header ordering, inclusion of evidence/submitter fields, and permission-safe export behavior for empty/mixed legacy datasets.

No candidate above is classified as a defect or authorized for correction until the complete source trace, existing test coverage and business semantics are reconciled.

## 10. Updated immediate audit sequence

1. Trace all Progress Log UI state transitions and server calls, including save with requested apply, privileged direct status assignment, re-review, reject-after-apply, and uncertain response refresh.
2. Trace all Progress_Updates mutation paths, including schema setup/backfill, WBS delete protection, import/restore, historical export and evidence consumers.
3. Trace Weekly Report create/update/delete and all current/historical readers, including report API, Project Overview narratives, Phase 8 UI, CSV/print, Portfolio and Executive Dashboard.
4. Define the Progress Log and Weekly Report state/provenance matrices, including date/status/duplicate identity and failure recovery.
5. Expand deterministic tests only after the source-to-consumer matrix and rule decisions are complete.


### Additional high-priority lifecycle interaction to verify

- In `apiSaveProgressLogLocked_`, the Project Team Member branch explicitly blocks edits to Approved/Rejected logs. The privileged-user path does not contain the same reviewed-record edit prohibition; it can retain or set an Approved status while updating the stored snapshot. Separately, the application audit lookup treats an existing `APPLY_PROGRESS_LOG` event for the same Log_ID as already applied. This creates a candidate consistency risk if an already-applied Approved log is edited: the evidence snapshot may change while the target retains the old applied value and the idempotency check prevents replay. Verify the exact authorization combinations, UI edit availability, audit before/after values and intended correction workflow before deciding whether to prohibit edits, create a superseding log or provide a controlled correction/reconciliation action.
- In `apiReviewProgressLogLocked_`, an already-applied log can be reviewed again as Rejected; the source does not roll back the previously applied execution target. This may be intentional historical behavior, but the state machine must explicitly define whether rejection after application is prohibited or requires a compensating correction. Never implement speculative rollback.

These are priority audit scenarios, not yet confirmed defects or approved policy changes.
