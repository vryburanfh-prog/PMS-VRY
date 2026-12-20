# WP-SI05 — Progress Logs, Reporting & Performance Reconciliation Audit

**Status:** CLOSED — SOURCE-LEVEL COMPLETION (OWNER APPROVED 2026-12-20)  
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


## 11. Detailed lifecycle and transaction findings — source review checkpoint 2026-12-20

The following findings are grounded in the current branch source. Severity is preliminary and reflects control risk, not operational impact measurement.

### SI05-F01 — Save-time apply checkbox is a dead/misleading control
**Severity:** Medium — user workflow clarity / control integrity  
**Evidence:** `index.html` Phase 8 Progress Log form renders `#p8-log-apply` checked by default and describes it as applying approved progress. `submitDailyLogForm()` reads it and passes the boolean to `apiSaveProgressLog(projectId, payload, applyToSchedule)`. However, `apiSaveProgressLogLocked_()` explicitly documents and implements evidence-only submission; it never uses the argument and returns `rollupSummary: null`. Actual application occurs only through `apiReviewProgressLog(..., applyToSchedule)`.  
**Confirmed impact:** The form implies a save-time behavior that does not occur. The checkbox cannot change the server result. A user can save an Approved log and still not apply its progress.  
**Recommendation:** Remove the checkbox and unused save-time argument; explain that submission records evidence only and application is a separate reviewer action. Keep the explicit approval confirmation in the review flow. This is a low-risk UX/API cleanup that preserves server behavior.

### SI05-F02 — Progress Log save can directly set review state without application
**Severity:** High — approval/application state ambiguity  
**Evidence:** `apiSaveProgressLogLocked_()` accepts `payload.Approval_Status` for non-Team-Member users. It calls `assertPermission_('Progress','approve',pid)` for Approved/Rejected values, then writes that status via the create/update path. It does not call `apiReviewProgressLogLocked_()` and does not apply progress. The UI renders Approved and Rejected choices in the save form whenever `progressApprove` is true.  
**Confirmed impact:** An authorized approver can create or edit a record as Approved/Rejected without the review endpoint's `REVIEW_PROGRESS_LOG` audit event or application/skip/failure outcome. The read model and KPI count this record as Approved although the target may not reflect it. This collapses the distinction between approval decision and applied progress.  
**Recommendation:** Make Progress Log create/update persist only Submitted evidence. Restrict approval-state transitions to `apiReviewProgressLogLocked_()` so one state-transition path records the review event and optional application outcome. This is a business-control change and requires owner approval before implementation. Existing approved historical rows must remain readable.

### SI05-F03 — Privileged edits can change reviewed/applied evidence without reconciling execution
**Severity:** High — evidence-to-execution consistency  
**Evidence:** The Team Member branch in `apiSaveProgressLogLocked_()` blocks editing Approved/Rejected logs. There is no equivalent all-role prohibition for privileged users. The record update preserves or accepts Approval_Status, updates the Progress_Updates evidence snapshot, and writes `UPDATE_PROGRESS_LOG`; it does not re-apply the execution target. `getProgressLogApplicationAuditState_()` treats a prior `APPLY_PROGRESS_LOG` event for the same Log_ID as already applied, so re-applying the edited record will be skipped as duplicate. The UI renders Edit for every log whenever `progressEdit` is granted, including reviewed records.  
**Confirmed impact:** A privileged edit can make the stored evidence differ from the snapshot that originally changed the WBS target. The audit trail records the edit, but the execution target remains based on the prior version and duplicate prevention blocks replay.  
**Recommendation:** Treat reviewed Progress Logs as immutable evidence for all roles. Corrections should be recorded as a new, linked/superseding log or a separately governed correction workflow; do not silently mutate an applied log. The exact correction-link mechanism and whether rejected-but-never-applied logs may be edited require owner policy approval. At minimum, block all-role editing of Approved/Rejected records in the API and hide/disable the UI edit action for those states after policy approval.

### SI05-F04 — Re-review can reject a log after its progress has already been applied
**Severity:** High — state consistency / audit semantics  
**Evidence:** `apiReviewProgressLogLocked_()` accepts either Approved or Rejected for any existing log and writes the new status. The application path runs only when the new decision is Approved and `applyToSchedule` is true. There is no check against an existing `APPLY_PROGRESS_LOG` event before changing an already-applied log to Rejected, and no compensating execution update/roll-up is performed.  
**Confirmed impact:** The record may show Rejected while its previously applied progress remains in the Task/Activity and Project roll-up. The audit log can show both the application and later rejection, but current UI status alone does not communicate that the execution change remains applied.  
**Recommendation:** Do not infer automatic rollback. Decide whether a previously applied log is locked against rejection, or whether rejection must initiate a controlled compensating correction with its own approval/audit trail. Prohibit status reversal after application until a correction workflow is designed. Requires owner approval.

### SI05-F05 — Weekly Report create/update/delete are not failure-reconciled as consistently as Progress Logs
**Severity:** High for audit integrity; Medium for ordinary CRUD reliability  
**Evidence:** `apiSaveWeeklyReport()` performs `insertRecord_`/`updateRecordById_` and then `writeAuditLog_` without a surrounding catch, persisted-row reread or partial-failure audit. `apiDeleteWeeklyReport()` physically deletes the row and then writes `DELETE_WEEKLY_REPORT` audit, also without a recovery wrapper or mutation lock.  
**Confirmed impact:** If the primary audit write fails after a successful report create/update, the caller sees an error while the report may already be persisted. If delete succeeds but audit fails, the report is gone while the deletion audit is absent. A retry can create duplicates or report-not-found depending on the action. The UI refreshes after ordinary success but a failed request currently only displays an error.  
**Recommendation:** Adopt the existing Progress Log mutation pattern where suitable: stage tracking, reread persisted state after uncertain writes, structured partial-failure audit, clear uncertain-result response and refresh-before-retry guidance. For delete, retain the pre-delete snapshot and write a recovery/partial-failure record if the post-delete audit fails. Evaluate a shared mutation lock for Weekly Report writes/deletes. No physical schema change is required for an initial recovery wrapper, but locking/ID uniqueness behavior needs deterministic tests.

### SI05-F06 — Weekly Report edits overwrite original submission attribution/date
**Severity:** Medium — historical record provenance  
**Evidence:** `apiSaveWeeklyReport()` reconstructs the record on every update with `Submitted_By` set to the current editor and `Submission_Date` set to `getNowTimestamp_()`. The previous values are present in `prevClean` for the Audit_Logs before-image but are not retained in the Weekly_Reports row.  
**Confirmed impact:** After an edit, the current row's Submitted_By and Submission_Date describe the latest editor/update time rather than the original report submitter/creation time. Audit_Logs can preserve the earlier before-image, but the normal report/read/export views no longer expose original submission attribution.  
**Recommendation:** Preserve original `Submitted_By` and `Submission_Date` on updates. Rely on Audit_Logs for the editor and edit timestamp unless an existing schema already has dedicated Updated_By/Updated_Date fields. This is a source-level correction that preserves existing headers and historical rows.

### SI05-F07 — Weekly Report deletion is hard deletion, not archival
**Severity:** Medium — historical report retention  
**Original evidence:** `apiDeleteWeeklyReport()` physically removed the row and relied on an Audit_Logs snapshot for recovery. No archive/void lifecycle existed.

**Owner decision approved 2026-12-20:** Draft reports may be permanently deleted by an authorized role. Submitted and Approved reports must be retained and may only be voided with a mandatory reason. Voided reports remain visible in historical Weekly Reports records and exports, but are excluded from active Project Overview narrative selection. Legacy rows with a blank/missing status are treated as Submitted; they are never inferred to be Draft.

**Implemented source controls:**
- Added `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, and `Corrects_Report_ID` as five additive columns in schema v4. Existing columns retain their order; the runtime helper and Database migration append missing headers without rewriting historical rows.
- New Weekly Reports are always created as Submitted; client-supplied status is ignored. Updates preserve the current lifecycle state. Approved and Voided reports are immutable; Submitted reports remain editable under existing edit permission.
- Hard-delete endpoint now rejects every state except Draft (including legacy blank status). A dedicated locked void endpoint validates the reason, records authenticated actor/time/reason, retains the report row, and writes a `VOID_WEEKLY_REPORT` audit event with partial-failure reconciliation.
- UI exposes “Delete draft” only for Draft records and “Void report” for Submitted/Approved records; the void reason is mandatory. Voided history remains visible and is included in Weekly Report CSV/print output. Authorized creators can start a correction from a voided report; the new report records `Corrects_Report_ID`, and the server accepts that reference only when the original is voided and belongs to the same project.
- Project Overview filters voided reports before selecting current-week/module narratives.
- Database restore preflight supports schema-v2 to v4 and schema-v3 to v4 additive mapping; lifecycle/correction metadata is left blank in restored legacy rows and normalized to Submitted.

**Verification scope:** Source-level Node/mock regression only. Weekly Report Contract, Weekly Report Mutation Recovery, Database Schema, Database Import Preflight, WP-SI01, WP-SI02 and WP-SI03 suites passed on the final relevant revisions. No live Google Sheet migration or Apps Script runtime operation has been executed. The five new columns will be appended by the app's migration/mutation path when this code is later deployed and invoked.

### SI05-F08 — Weekly Report period identity and snapshot provenance are weakly specified
**Severity:** Medium — reporting comparability  
**Evidence:** Save and import preflight require nonblank `Reporting_Week` and `Reporting_Period`, and planned/actual snapshots within 0–100. No canonical ISO week format, period start/end validation, period-to-week consistency, status/as-of date, snapshot source/provenance or duplicate Project/Module/Week key is enforced by the reviewed save path. User-entered numeric values are accepted even when the WBS summary is available; if blank, defaults come from current WBS progress.  
**Confirmed impact:** Two reports with different week/period conventions or duplicate identities can coexist; a reader cannot reliably distinguish an automatically prefilled current-WBS snapshot from a manually attested value after save.  
**Recommendation:** Define reporting calendar (ISO week vs company week), reporting-period format and boundary rules, duplicate identity/override policy, and whether a separate status/as-of date and source label are required. Preserve historical rows and do not add physical columns until the policy and compatibility case are approved.

### SI05-F09 — Progress Log CSV headers are data-dependent
**Severity:** Low/Medium — export consistency  
**Evidence:** `exportPhase8Csv()` uses `Object.keys(rows[0])` for Progress Logs but a fixed canonical column list for Weekly Reports.  
**Confirmed impact:** An empty first-row field, historical row-shape variation or future metadata addition can make exported Progress Log columns unstable. Weekly Report exports have a fixed column order.  
**Recommendation:** Define an explicit canonical Progress Log export column list, preserve permission-scoped rows, and retain empty values for missing legacy fields. Ensure CSV and print output encode text safely; test evidence references, notes, submitter and approval fields.

## 12. Lifecycle state matrix — observed behavior

| Current record state | Operation | Current source behavior | Control consequence |
|---|---|---|---|
| New / no record | Save as Submitted | Creates evidence row + CREATE audit; no apply | Correct separation |
| New / no record | Save as Approved/Rejected by approver | Creates row with status; no REVIEW audit or apply | SI05-F02 |
| Submitted | Approve without apply | Status + REVIEW audit; no target write | Valid approved-but-not-applied state, but not distinguished in UI |
| Submitted | Approve with apply | Status + REVIEW audit; then target validation/write, roll-up and APPLY audit | Application can be skipped or fail after approval persists |
| Submitted | Reject | Status + REVIEW audit | Valid rejection |
| Approved and applied | Edit by privileged editor | Evidence row changes; target remains old; APPLY idempotency prevents replay | SI05-F03 |
| Approved and applied | Re-review as Rejected | Status changes; target remains applied | SI05-F04 |
| Approved but not applied | Edit by privileged editor | Evidence/status can change without application | SI05-F03 policy boundary |
| Rejected | Re-review as Approved | Status can change; application optional | Reopening semantics undefined |
| Any existing log | Delete | No Progress Log delete API found in reviewed workflow | Historical evidence retained by current UI/API |

## 13. Weekly Report transaction and provenance matrix — observed behavior

| Operation | Data mutation | Audit behavior | Failure exposure |
|---|---|---|---|
| Create | Insert report row | CREATE audit after insert | Persisted row may exist after API error |
| Update | Replace report fields incl. Submitted_By/Submission_Date | UPDATE audit after update | Persisted changes may exist after API error; original attribution overwritten |
| Delete | Physical sheet row delete | DELETE audit after deletion | Deleted row may be unrecoverable from live sheet if audit fails |
| Read/API | Project-filtered, canonical alias normalization | No mutation | Historical aliases preserved in read projection |
| Project Overview | Current effective WBS progress + stored report snapshot/narrative | No mutation | Week parsing/tie-break/duplicate behavior requires further tests |
| CSV/print | Client-side projection of loaded records | No server export audit observed | Progress Log CSV columns vary by first row; print escaping/scope requires review |

## 14. Test coverage assessment

- `tests/weekly_report_contract.test.js` covers canonical/legacy alias normalization, canonical writes, required nonblank period fields, finite 0–100 snapshot values, report API/export normalization, Project Overview use of canonical fields, UI field use and physical schema compatibility columns.
- `tests/progress_measurement_contract.test.js` covers SI03/SI04 measurement rules but is not a Progress Log lifecycle/application transaction suite.
- `tests/progress_wbs_permission.test.js` covers the Progress/WBS permission boundary but not all lifecycle state transitions.
- The tests directory contains no dedicated Progress Log lifecycle/application recovery suite at this checkpoint.
- No dedicated Weekly Report create/update/delete partial-failure, attribution-preservation, week-boundary, duplicate-identity or snapshot-provenance suite was found in the reviewed tests inventory.
- These are coverage gaps, not proof that no indirect regression tests exist. The full CI workflow must be checked for indirect assertions before finalizing the test matrix.

## 15. Owner policy decisions required before implementing high-impact controls

The following questions change business semantics and should be decided before implementation:

1. **Approval path:** Should all new/edited Progress Logs always be saved as Submitted, with approval/rejection possible only through the dedicated review action? Recommended: **Yes.**
2. **Reviewed evidence edits:** Should Approved/Rejected Progress Logs be immutable for every role, with corrections submitted as a new linked log? Recommended: **Yes.** Preserve existing historical records; correction linkage may initially be audit narrative/Notes unless an approved schema extension is justified.
3. **Reject-after-apply:** Should a Progress Log that has an `APPLY_PROGRESS_LOG` event be prohibited from being changed to Rejected, unless a separately approved compensating correction is performed? Recommended: **Yes. Never silently roll back.**
4. **Weekly Report attribution:** Should an edit preserve original `Submitted_By` and `Submission_Date`, with the editor/time retained in Audit_Logs? Recommended: **Yes.**
5. **Weekly Report deletion/retention:** Should deletion remain permitted for authorized roles, or should submitted/approved reports be archived/voided instead? Recommended: preserve hard delete only for drafts; submitted/final reports should be retained or archived. This may require a new state/field and separate schema decision.
6. **Reporting period standard:** Should the system enforce ISO 8601 week identifiers (`YYYY-Www`) and a matching Monday–Sunday date period, or is a company-defined reporting week used? Recommended: ISO 8601 only if it matches the organization's reporting calendar; otherwise define the company's calendar explicitly.

No high-impact policy change is authorized by this audit document. Low-risk UI cleanup of the unused save-time checkbox can be implemented after confirming that it is not a legacy workflow relied on by users; no source changes have been made in WP-SI05 yet.


## 16. Additional consumer, period-selection and export-security findings

### SI05-F10 — Daily Progress Log table renders untrusted record fields without HTML escaping
**Severity:** High — stored HTML/script injection risk  
**Evidence:** `index.html` `renderDailyLogsTable()` builds `tbody.innerHTML` with raw `Log_Date`, `scopeLabel` (IDs), `Submitted_By`, `Approval_Status` and `Notes`; the Notes value is also placed in a raw `title` attribute. These fields are sourced from user-editable Progress_Updates rows. The app already has `escapeHtmlSafe_()`, but the inspected row template does not consistently use it.  
**Confirmed impact:** A crafted value stored in a Progress Log can be interpreted as markup in the Phase 8 page. This is a stored-XSS candidate in a project workspace where users with view permission open shared log records.  
**Recommendation:** Escape every text/attribute value at the rendering boundary (including tooltip attributes); constrain CSS class/status values to known enumerations; prefer DOM textContent for user-controlled content. Add regression tests with HTML tags, quotes, ampersands and event-handler payloads. Do not rely on client-side form validation as a security boundary.

### SI05-F11 — Phase 8 print output interpolates Progress Log and Weekly Report text without escaping
**Severity:** High — stored HTML/script injection risk in print window  
**Evidence:** `index.html` `printPhase8View()` writes a new document using `window.open` and `document.write`. The Progress Log print table interpolates raw Log_ID, Log_Date, Activity_ID, WBS IDs, submitter, status and Notes. The Weekly Report print card interpolates raw Reporting_Week, Reporting_Period, narrative fields, lead and remarks. Several of these are user-controlled or historical imported data.  
**Confirmed impact:** Opening/printing a record containing markup can inject HTML into the print document. The print window is same-origin-created content and should be treated as an HTML output sink.  
**Recommendation:** Apply `escapeHtmlSafe_()` to every interpolated value in the print document, including title/header and attributes. Test both report types with hostile strings. Do not use raw values in document.write.

### SI05-F12 — CSV quoting does not neutralize spreadsheet formulas
**Severity:** Medium — spreadsheet formula injection  
**Evidence:** `exportPhase8Csv()` wraps every value in quotes and doubles embedded quotes, but does not neutralize values beginning (after leading whitespace/control characters) with formula-triggering characters such as `=`, `+`, `-` or `@`. Notes, submitter names, narrative fields and evidence references can contain user-controlled text.  
**Confirmed impact:** A recipient opening the CSV in spreadsheet software may evaluate a malicious cell as a formula. CSV quoting alone does not prevent formula interpretation.  
**Recommendation:** Add a dedicated spreadsheet-safe CSV cell encoder that preserves ordinary values and neutralizes formula-leading content, including leading whitespace/control characters. Test commas, quotes, newlines, Unicode and formula prefixes. Clearly document that exported values are treated as text.

### SI05-F13 — Project Overview reporting-week resolution is permissive and tie-breaking is not semantically deterministic
**Severity:** Medium — weekly narrative accuracy  
**Evidence:** `apiGetProjectOverviewData()` derives current week using ISO-8601 in Philippine time. For a report, it first extracts the first YYYY-MM-DD substring from `Reporting_Period` and derives the ISO week from that date; only when no date is present does it parse `Reporting_Week`. The report parser accepts several free-form week label shapes, including week-only labels with no year. It does not validate that the period's end date is in the same week, that the week number is valid, or that the period is a matching Monday–Sunday span. Latest-per-Module selection uses `Submission_Date || Created_At`; equal/invalid timestamps are resolved by iteration order because the comparison uses `>=`.  
**Confirmed impact:** A malformed or inconsistent period can be classified into a week using only its first date, and duplicate reports with equal/missing timestamps have no explicit business tie-break rule.  
**Recommendation:** Define one authoritative reporting calendar and period identity. Validate ISO week-year and date-range consistency at write/import boundaries. For duplicates, define a deterministic tie-break (for example, explicit revision/updated timestamp or a documented immutable report ID rule) rather than relying on sheet row order. Preserve legacy rows with a read-only compatibility path until they are reviewed.

### SI05-F14 — Portfolio / Executive Dashboard uses progress history only as counts, not as current progress
**Severity:** Positive control / verified behavior  
**Evidence:** `apiGetExecutiveDashboardData()` loads Progress_Updates and Weekly_Reports only to calculate per-project `Progress_Logs_Count` and `Weekly_Reports_Count`. It calculates `Latest_Progress` and `Planned_Progress` from the effective Project WBS leaf projection, explicitly not from submitted Progress Log snapshots. Project Overview similarly returns effective WBS progress separately from the report's stored snapshot values.  
**Conclusion:** No source defect identified in this consumer boundary. Preserve this separation and add parity tests so future changes do not use historical log/report percentages as current progress. The reviewed `apiGetPortfolioData()` source permission contract does not consume Progress_Updates or Weekly_Reports as its current-progress basis.

### SI05-F15 — Project Overview latest report selection depends on a mutable submission timestamp
**Severity:** Medium — historical narrative selection  
**Evidence:** The Overview chooses the report with the greatest `Submission_Date` (falling back to `Created_At`). SI05-F06 confirms edits currently overwrite `Submission_Date`, so editing an older report can make it appear to be the latest submission for the Module/week.  
**Confirmed impact:** A content correction to an old report can change which report appears as the latest narrative, even if it is not a new weekly submission. This is coupled to the loss of original submission attribution.  
**Recommendation:** Preserve original submission timestamp on edit and use a separate updated timestamp only if an existing supported field is available. If not, use Audit_Logs for edit chronology while leaving submission chronology immutable. Define explicit report revision/tie-break policy.

## 17. Updated source-to-consumer map

| Consumer | Progress Log use | Weekly Report use | Current-state rule |
|---|---|---|---|
| Phase 8 Log/Weekly workspace | Project-scoped logs; Team Member owner filter; review/edit actions | Project-scoped canonical-normalized rows when Weekly_Reports.view | UI counts Approved logs but does not show whether application succeeded |
| Project Overview | No raw log percentage used for current WBS progress | Current ISO week narrative includes submitted snapshot values, source and as-of timestamp | Effective WBS actual/planned remain separate from submitted snapshots and submission chronology |
| Project Module Report export | Progress log history, Team Member owner-filtered | Canonical-normalized report rows | Project Progress export also returns a separate effective WBS summary |
| Portfolio | No Progress_Updates/Weekly_Reports current progress source | No report snapshot current progress source | WBS-based effective progress |
| Executive Dashboard / PMO executive brief | Count only | Count only | Effective WBS leaf projection supplies current actual/planned progress |
| Database import/restore | Target hierarchy, date, numeric and measured-method checks | ISO week/period identity, 0–100 snapshot values, source enum and timestamp validation | Exact v2/v3/v4 compatibility appends blank provenance; unknown historical source is not inferred |
| CSV export | Fixed canonical columns and formula-safe encoding | Fixed canonical columns and formula-safe encoding; includes snapshot source/as-of | Client-side projection; unclassified legacy provenance is explicit |
| Print/PDF view | Escaped HTML output | Escaped HTML output including snapshot source/as-of | Client-side document.write output sink with untrusted values escaped |
| WBS permanent delete guard | Prevents permanent deletion of referenced Module/Activity/Task history | Not used | Archive required while Progress Log history references WBS records |

## 18. Prioritized gap register — current source audit

| ID | Priority | Finding | Status |
|---|---|---|---|
| F10 | P1 | Unescaped Progress Log table fields (stored HTML injection) | Resolved at inspected UI sink; regression verified |
| F11 | P1 | Unescaped Phase 8 print fields (HTML injection) | Resolved at inspected print sink; regression verified |
| F02 | P1 | Direct Approved/Rejected state assignment through save API | Resolved at source level; owner-approved lifecycle controls and regression verified |
| F03 | P1 | Privileged edit of reviewed/applied evidence without target reconciliation | Resolved at source level; reviewed evidence immutable, corrections linked |
| F04 | P1 | Reject-after-apply changes status without compensating target correction | Resolved at source level; reject-after-apply blocked, no speculative rollback |
| F05 | P1 | Weekly Report writes/deletes lack Progress-Log-style partial-failure reconciliation | Resolved at source level; serialized API mutation and partial-failure audit verified |
| F12 | P2 | CSV formula injection hardening absent | Resolved for Phase 8 CSV; shared safe encoder and regression verified |
| F06/F15 | P2 | Weekly Report edit overwrites original submission attribution/time and changes latest narrative selection | Resolved at source level; immutable submitter/submission time and deterministic Report_ID tie-break |
| F13 | P2 | Reporting week/period validation and duplicate tie-break are permissive | Resolved for new saves/imports; legacy read compatibility retained; duplicates remain allowed and selection is deterministic |
| F01 | P2 | Dead save-time apply checkbox and argument | Resolved; UI reflects submit → review → optional apply workflow |
| F07 | P2 | Weekly Report hard delete policy / recovery | Owner-approved lifecycle policy implemented; Draft delete, Submitted/Approved retained, void/correction lineage |
| F08 | P2 | Snapshot provenance and reporting calendar not explicit | Owner-approved ISO calendar and schema v5 snapshot provenance implemented; legacy values remain unknown |
| F09 | P3 | Progress Log CSV columns depend on first row keys | Resolved; canonical Progress_Updates export columns |
| F14 | Verified | Executive Dashboard current progress basis | WBS leaf projection; submitted logs/reports contribute counts only; regression verified |

### Immediate implementation sequencing proposal

1. **Security-first source corrections:** F10, F11 and F12 with deterministic injection tests; these do not require changing the Progress Log or Weekly Report business state model.
2. **Workflow clarity:** F01 remove the inert save-time apply control and document the two-step submit/review/apply flow.
3. **Owner-controlled lifecycle decisions:** F02–F04 only after the owner approves the immutable-evidence and review-only status-transition policy.
4. **Weekly Report integrity:** F05 and F06/F15 with fault-injection tests and preservation of existing headers.
5. **Reporting calendar and retention:** F07/F08/F13 after explicit policy decision and legacy data compatibility analysis.
6. **Export contract:** F09 alongside F12.

Historical baseline checkpoint; subsequent sections document the owner decisions, source implementations and regression evidence. The gap register above reflects the current source status.


## 19. WP-SI05 source-only security and workflow-clarity remediation — 2026-12-20

The following low-risk corrections were implemented without changing approval policy, database schema or historical records:

- **F01 — Resolved:** Removed the inert save-time "Apply approved progress" checkbox and stopped passing its ignored argument from the form. The UI now matches the actual two-step model: submit evidence, then authorized reviewer decides and optionally applies progress through the dedicated review action. Server-side review/application behavior is unchanged.
- **F09 — Resolved:** Progress Log CSV now uses a stable canonical column list aligned with the Progress_Updates contract instead of deriving columns from the first row.
- **F10 — Resolved at the inspected UI sink:** Progress Log table values, including IDs, date, scope, quantity, percentage, submitter, status, Notes and tooltip attribute, are HTML-escaped. Unknown status values use a neutral CSS class rather than being reflected into styling.
- **F11 — Resolved at the inspected print sink:** Progress Log and Weekly Report print output, project metadata, report title and narrative fields are HTML-escaped before insertion into the generated print document.
- **F12 — Resolved for Phase 8 CSV:** Added `encodeCsvCellSafe_()` to quote/double quotes and prefix untrusted text cells whose first non-whitespace/control character is `=`, `+`, `-` or `@`. Finite numeric values remain numeric text. Both Progress Log and Weekly Report exports use the shared encoder.

### Source changes

- `index.html`: Progress Log submission form, `submitDailyLogForm()`, `renderDailyLogsTable()`, `exportPhase8Csv()`, `printPhase8View()`, and shared `encodeCsvCellSafe_()`.
- `tests/progress_reporting_security.test.js`: new dependency-free security/contract regression tests.
- `.github/workflows/progress-reporting-security.yml`: new focused Node 20 GitHub Actions workflow.

### Exact automated evidence

- Focused Progress Reporting Output Security Regression: **7/7 passed, 0 failed, 0 skipped** — run **50572442958**, job **156047250901**, tested head **87c988eeff9b99c1c0d02c98e09db098287bd40f**.
- On the immediately preceding source-change head `1f8f083352fe09b05a263414f6293342b1a8a8b7`, all affected/existing workflows completed successfully:
  - Weekly Report Contract Regression — run **50572346713**.
  - Project Progress and Client Presentation Security Regression — run **50572346774**.
  - Database Import Preflight and Recovery Regression — run **50572346738**.
  - WP-SI02 Source Integrity Regression — run **50572346742**.
  - Dependency and Archive Recovery Regression — run **50572346731**.
  - WBS Leaf Regression — run **50572346719**.
  - WBS Consumer Parity Regression — run **50572346717**.
  - WP-SI01 Consolidated Source Regression — run **50572346781**.
  All eight runs report completed/success.
- These are zero-cost GitHub Actions Node/source/mock tests only. They do not establish Apps Script runtime, browser, live Sheets/Drive, Google identity/role, trigger/email or production acceptance.

### Historical checkpoint — superseded by later owner decisions

- At this historical checkpoint, F02–F08/F13 were still open. Owner decisions and implementations are recorded in later sections below. No live data operation occurred.

**Current WP-SI05 state:** source audit expanded; first security/workflow-clarity corrections implemented and automated tests green. The work package remains open. Continue with owner decisions and Weekly Report transaction/recovery design before closure.


## 20. Owner-approved Progress Log lifecycle governance — 2026-12-20

The owner approved all three proposed controls. The following schema-neutral source implementation was made on the existing modernization branch:

- **F02 — Review-only state transition:** `apiSaveProgressLogLocked_()` now forces every create/update to `Submitted`; the save payload cannot set `Approved` or `Rejected`. Only `apiReviewProgressLogLocked_()` performs a review decision.
- **F03 — Reviewed evidence immutability:** every role is blocked from editing a log unless its current status is `Submitted`. The UI hides Edit, Approve and Reject actions for reviewed logs. Original submitter identity is retained on edits; the editor/reviewer remains represented through the existing audit events.
- **Correction linkage:** a new Progress Log may carry `Correction_Of_Log_ID`. The API requires that the referenced record exists in the same project, is already Approved or Rejected, and has exactly the same Module/Activity/Task scope. The linkage is retained in the existing Notes field as `[Correction of LOG-ID]`; no new database header was added. Corrections are new Submitted logs and must pass the ordinary review/application process.
- **F04 — No reject-after-apply:** the review endpoint refuses to reject a log that has a successful `APPLY_PROGRESS_LOG` audit event. Reviewed records are already immutable; no speculative rollback or automatic compensation is performed.

### Source changes

- `Code.gs`: save-state enforcement, immutable reviewed-record guard, submitter preservation, correction-reference validation, applied-log audit lookup and review transition guard.
- `index.html`: correction-reference field/payload; Edit/Approve/Reject controls are shown only for Submitted logs.
- `tests/progress_log_lifecycle.test.js`: seven focused lifecycle/governance tests.
- `.github/workflows/progress-log-lifecycle.yml`: zero-cost Node 20 regression workflow.

### Automated evidence

- Progress Log Lifecycle Governance Regression: **7/7 passed, 0 failed, 0 skipped** — run **50573273129**, job **156049871162**, tested head **de409b364131aab0f773848cf4c357c365a018ae**.
- This is deterministic Node/source-mock coverage. It does not establish Apps Script runtime, browser behavior, live Sheets persistence, Google identity/roles, or production acceptance.

### Remaining WP-SI05 work

F02–F04 are implemented at source level and covered by the focused suite. Continue with Weekly Report partial-failure recovery/concurrency (F05), original submission attribution and edit chronology (F06/F15), and the remaining reporting retention/calendar/snapshot provenance decisions (F07/F08/F13). Do not introduce new schema headers or change those business policies without separate approval.

**WP-SI05 remains OPEN.** No schema migration, live data operation, deployment, merge or paid service was used.


## 21. Lifecycle UI hardening and consolidated regression confirmation — 2026-12-20

The Progress Log form no longer exposes a user-selectable Approval Status. The submitter field is read-only and explicitly identified as authenticated-account attribution; the save payload always submits `Approval_Status: 'Submitted'` and does not send a user-controlled `Submitted_By`. This aligns the UI with the server-side governance contract.

The lifecycle suite now contains **8 tests**, all passing: run **50573662748**, job **156051070572**, tested test head **c9db8a6fcb7098732f7cfb7c2fc68ffee2a1f320** (8 passed, 0 failed, 0 skipped).

The broader affected regression set completed successfully against source head **7e4816c20615ded9db56b111e58ba45d2bfe0328**:

- Weekly Report Contract Regression — **50573650755**.
- WP-SI02 Source Integrity Regression — **50573650775**.
- WBS Leaf Regression — **50573650768**.
- WP-SI01 Consolidated Source Regression — **50573650839**.
- WBS Consumer Parity Regression — **50573650756**.
- Database Import Preflight and Recovery Regression — **50573650753**.
- Dependency and Archive Recovery Regression — **50573650754**.
- Progress Reporting Output Security Regression — **50573650769**.
- Project Progress and Client Presentation Security Regression — **50573650752**.

All nine report completed/success. The initial red run was caused by an outdated WBS leaf test assertion expecting the superseded team-member-only status rule; the assertion was aligned with the owner-approved all-role immutable-evidence rule and the rerun passed. The test-only follow-up added the eighth lifecycle UI assertion.

These remain source/Node/mock tests, not Apps Script runtime, browser, live Sheets/Drive, identity/role, trigger/email or production acceptance. WP-SI05 remains OPEN for Weekly Report transaction/recovery and provenance/calendar/retention controls.


## 22. Weekly Report transaction recovery and serialization — 2026-12-20

F05 source remediation has been implemented without schema changes:

- **Serialized mutation boundary:** `apiSaveWeeklyReport()` and `apiDeleteWeeklyReport()` now enter a shared `withWeeklyReportMutationLock_()` script-lock boundary. The lock covers the full identity lookup, mutation and primary audit path for these API endpoints, preventing concurrent API writers/deleters from racing the same Weekly Reports table or generated IDs.
- **Create/update partial-failure reconciliation:** record mutation and primary audit are tracked as separate stages. If either fails, the handler re-reads the report by `Report_ID`, records whether the row is readable and its observed state, and attempts a secondary `WEEKLY_REPORT_MUTATION_PARTIAL_FAILURE` audit entry with operation, stage, attempted record, persisted record and original error. The original error is rethrown.
- **Delete partial-failure reconciliation:** deletion and primary audit are separately tracked. The Weekly_Reports table cache is invalidated immediately after row deletion. On failure, the handler re-reads the row (including a confirmed missing row after deletion), attempts the same secondary reconciliation event and rethrows the original error.
- **No speculative recovery:** the implementation does not retry a write, restore a deleted report or roll back a partial mutation. If the secondary audit also fails, the original error remains authoritative and the persistence outcome may remain uncertain; an operator must inspect the sheet and Audit_Logs before retrying.

### Source and tests

- `Code.gs`: `withWeeklyReportMutationLock_()`, `auditWeeklyReportMutationPartialFailure_()`, locked save/delete implementations and public wrappers.
- `tests/weekly_report_mutation_recovery.test.js`: **6/6 passed** — run **50574126725**, job **156052544672**, test head **0f8c38f01cf3b81d237c25729e482cdf2b34b1e8**. Coverage includes lock acquire/release, secondary audit failure handling, create/update persistence after primary-audit failure, delete outcome reconciliation, and shared lock/cache invalidation contracts.
- Progress Log lifecycle regression remains green at **8/8** — run **50574126751**, job **156052544989**.
- Weekly Report Contract Regression, WP-SI01 Consolidated Source Regression and WP-SI02 Source Integrity Regression passed on source/test head **bef92051941d04b52c0924a0017a965d49ed4b28** (runs **50573958996**, **50573959000**, **50573958986**). Additional related WBS, schema, import, archive, permissions and progress suites passed on the immediately preceding source head **7e28e1eb75369122c7500960b6e9aeaea8fba78a** (runs recorded in the GitHub Actions history).

### Boundaries and remaining work

The script lock serializes only calls routed through these Weekly Report API endpoints; manual spreadsheet edits, other Apps Script functions or external integrations are outside this lock. The secondary audit is best-effort and cannot guarantee reconciliation if Audit_Logs is unavailable. This is not a distributed transaction or a live-system proof.

F05 is resolved at source level. This paragraph is a historical checkpoint; F06/F15, F07 and F08/F13 were subsequently implemented as recorded in sections below. No schema/header migration, live data operation, deployment, merge or paid service was used. **WP-SI05 remains OPEN.**


## 2026-12-20 — SI05-F06/F15 original submission provenance controls

**Owner decision:** Approved implementation of four schema-neutral controls for Weekly Report provenance and Project Overview narrative selection.

1. **Immutable original submitter:** new reports record the authenticated submitter; updates preserve the existing `Submitted_By` value, including blank legacy values, rather than relabeling the editor as the original submitter.
2. **Immutable original submission time:** new reports record the submission timestamp; updates preserve `Submission_Date`, using existing `Created_At` only as a legacy fallback. Updates do not manufacture a new submission time.
3. **Separate edit chronology:** the existing `UPDATE_WEEKLY_REPORT` audit event remains the authoritative record of the editing actor, before/after values and edit chronology. No new physical columns are introduced.
4. **Deterministic latest narrative:** Project Overview selects by original submission timestamp (legacy `Created_At` fallback); equal or missing timestamps use a stable ascending `Report_ID` comparison so selection is independent of sheet row order.

**Implementation:** `Code.gs` now preserves original attribution/date on update and uses shared timestamp/tie-break helpers for latest-report selection. `tests/weekly_report_contract.test.js` adds deterministic coverage for update preservation, audit editor attribution, chronological selection and tie resolution.

**Compatibility:** no database headers, schema migration, historical-row rewrite, report-retention policy or reporting-calendar policy changed. Existing records remain readable. Legacy rows with no submitter remain blank rather than being falsely attributed to the next editor.

**Validation:** source changes committed on the existing branch. Exact-head CI is being checked; do not infer a pass from earlier runs. No live Sheets/Drive mutation, Apps Script runtime/browser acceptance, deployment, merge or paid service.


### Exact regression verification — SI05-F06/F15

The Weekly Report Contract Regression ran on the combined implementation/test branch checkout `1105dce3f4d2ca8d5beeaa773f4e26df415a8f0c`: **9/9 passed, 0 failed, 0 skipped**, GitHub Actions run **50574651991**. The new tests passed for:
- original submitter and submission timestamp preservation on edit;
- editor identity retained through the existing UPDATE_WEEKLY_REPORT audit event;
- latest report selection by original submission chronology; and
- stable Report_ID tie-break for equal or missing timestamps.

The same push-triggered regression batch completed successfully for the affected/existing workflows, including Weekly Report Mutation Recovery (**run 50574651948**), WP-SI01 Consolidated (**50574651953**), WBS Consumer Parity (**50574651978**), WP-SI02 Source Integrity (**50574651926**), WP-SI03 Progress Measurement (**50574651932**), Database Schema (**50574651936**), Database Import (**50574652158**), Dependency/Archive Recovery (**50574652128**), WBS Leaf (**50574652023**), Composite Permission (**50574651927**), Progress Log Lifecycle (**50574651935**) and Project Progress/Client Presentation Security (**50574651987**). All 13 reported workflow runs completed successfully.

The CI checkout included the Code.gs implementation and new regression tests. Subsequent commits `744c8436cef061ea077c3f792548999ead97bf0f`, `6db733a4c55929e673d88ab30d153e3e6f43218b` and `6f2d68cadb9135e5be771dee91d791f99e838817` are documentation/comment-only follow-ups. These checks are Node source/mock regressions, not Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## 2026-12-20 — SI05-F08 / F13 ISO 8601 calendar decision and implementation

**Owner decision:** Adopt ISO 8601 week identity for new Weekly Report submissions: `YYYY-Www`, with a Monday–Sunday inclusive reporting period. The period must be expressed as `YYYY-MM-DD to YYYY-MM-DD` and must exactly match the named ISO week, including ISO week-year boundary handling.

**Implemented on the existing branch:**
- Added a shared server-side validator for canonical ISO week identifiers and exact Monday–Sunday periods.
- Weekly Report create/update rejects malformed week labels, invalid calendar dates, non-Monday starts, non-Sunday ends, seven-day mismatches, and period/week-year mismatches before persistence.
- Added focused regression cases for valid year-boundary weeks, invalid week numbers, malformed labels, invalid dates and mismatched ranges.
- Existing historical rows are not rewritten. The Project Overview's legacy read path remains available for historical records; new saves use the strict contract.

**Not decided by this approval:** Whether duplicate Project + Module + ISO Week submissions should be blocked or handled through an explicit revision workflow. No new duplicate hard-block was introduced. Existing deterministic latest-report selection remains in place.

**Compatibility boundary:** This change is currently enforced at the Weekly Report API save boundary. Restore/import preflight and Apps Script runtime/browser acceptance still require separate verification before calling the calendar control fully operational. No live Sheet data was changed.


### SI05-F08/F13 implementation verification update

The ISO calendar control now covers both new Weekly Report saves and restore preflight:
- New saves require exact ISO week-year format and the matching Monday–Sunday period.
- Restore preflight rejects malformed or mismatched records when either field uses canonical ISO syntax.
- Legacy non-ISO historical labels remain importable with an explicit `LEGACY_WEEKLY_REPORT_PERIOD_FORMAT` warning; rows are not rewritten.
- Weekly Report form placeholders now show the required ISO week and Monday–Sunday period convention.
- No duplicate Project/Module/Week hard block was introduced; that policy remains undecided.

**Zero-cost Node/mock regression evidence:**
- Weekly Report Contract: **15/15 passed**, run **50577815423**.
- Weekly Report Mutation Recovery: **11/11 passed**, run **50577815241**.
- Progress Log Lifecycle: **8/8 passed**, run **50577815242**.
- Database Import Preflight: **20/20 passed**, run **50577750105**.
- WP-SI02 Source Integrity: **164/164 passed**, run **50577750109**.
- WP-SI01 Consolidated: **281/281 passed**, run **50577750176**.

The restore-preflight and consolidated runs tested commit `c76b67b903992b05e0da177e7b37d3afca370545`; the final Weekly Report form/contract test ran on `44e899e525a379788ea7500f51459f9d3b522815`. These are source/mock checks only. Apps Script runtime/browser/live Sheets/Drive, identity/role and production acceptance remain excluded.


## 2026-12-20 — Approved schema v5 Weekly Report snapshot provenance

**Owner approval:** Add `Snapshot_Source` and `Snapshot_As_Of` to Weekly_Reports, distinguishing system-derived WBS snapshots from user-attested manual values.

Implemented on the existing modernization branch:
- Database schema advanced from v4 to v5; the 28-tab manifest now contains 435 application-owned headers (two additive Weekly_Reports fields).
- New reports default to `SYSTEM_WBS`. The server recalculates planned/actual project progress from the active WBS projection and does not trust client-supplied percentages for this source.
- `USER_ATTESTED` accepts the submitted planned/actual percentages after finite 0–100 validation.
- `Snapshot_As_Of` is generated server-side at save time. It is refreshed when a snapshot is updated.
- The UI makes the source explicit, enables percentage inputs only for user-attested snapshots, and shows provenance/timestamp in report cards and CSV exports.
- Historical records are not backfilled or classified. Blank provenance remains unknown; editing a legacy report preserves its original percentages and blank timestamp unless a source is explicitly substantiated.
- Restore preflight maps exact schema-v4 Weekly_Reports to v5 by appending blank provenance fields. Schema-v2/v3 compatibility paths remain in place and also leave provenance blank.

**Validation boundary:** No live spreadsheet header migration or data mutation was performed. Exact-head source/mock regressions are recorded below. Apps Script runtime/browser acceptance, live Sheets/Drive validation, identity/role acceptance, deployment and merge remain excluded.

### Schema v5 provenance — regression evidence and boundary

**Current branch head:** `6e34cc5c3e38316c4009bb3912df7f55aa8c05f8`

Green zero-cost source/mock regression evidence:
- Weekly Report Contract (including server-derived vs user-attested source, timestamp, blank-manual-value rejection, legacy provenance preservation, CSV and print output): **success**, run **50579484325**.
- Weekly Report Mutation Recovery: **success**, run **50579373253**.
- Database Schema Regression (v5 / 435 headers): **success**, run **50579373235**.
- Database Import Preflight and Recovery (v2/v3/v4 compatibility and v4→v5 blank provenance mapping): **success**, run **50579466583**.
- WP-SI01 Consolidated Source Regression: **success**, run **50579484328**.
- WP-SI02 Source Integrity Regression: **success**, run **50579484314**.
- WP-SI03 Progress Measurement Contract: **success**, run **50579373270**.
- Progress Log Lifecycle Governance: **success**, run **50579373255**.
- Progress Reporting Output Security: **success**, run **50579466619**.

No live spreadsheet headers or records were changed. The automated checks do not establish Apps Script deployment/runtime, browser interaction, live Sheets/Drive, or identity/role acceptance. PR #109 remains draft/open/unmerged.


## 2026-12-20 — SI05 snapshot provenance consumer parity and import validation

The schema v5 provenance control is now carried through all reviewed consumers:
- Project Overview weekly narratives return Report_Snapshot_Source and Report_Snapshot_As_Of separately from immutable Report_Snapshot_Submission_Date; the UI labels all three distinctly.
- Weekly workspace cards, CSV and print/PDF outputs disclose source and snapshot time. Project Module Report exports retain the full canonical Weekly_Reports record, including both new fields.
- Restore preflight accepts only SYSTEM_WBS or USER_ATTESTED when a source is classified; requires an ISO 8601 timezone-qualified timestamp for classified records; rejects malformed timestamps and invalid source values. A timestamp without a source is retained with an explicit incomplete-provenance warning; blank legacy provenance remains valid and unclassified.
- Added a regression proving the Executive Dashboard uses effective WBS leaf progress for current progress while submitted Progress Logs and Weekly Reports contribute counts only (F14 positive control).
- Duplicate Project/Module/Week reports remain allowed; Project Overview's latest selection is deterministic by immutable submission chronology with stable Report_ID tie-break. No duplicate hard-block or overwrite was introduced.

**Exact zero-cost regression evidence:**
- Weekly Report Contract including Overview provenance, CSV and print output: success, run 50579771106.
- Database Import Preflight with v2/v3/v4 compatibility and v5 source/timestamp validation: success, run 50579791026.
- Database Schema v5 / 435 headers: success, run 50579771194.
- WP-SI01 Consolidated with F14 WBS-vs-history parity: success, run 50580008054.
- Project Progress and Client Presentation Security: success, run 50580008071.
- Progress Log Lifecycle Governance: success, run 50580008047.
- WP-SI02 Source Integrity: success, run 50579791016.
- WP-SI03 Progress Measurement Contract: success, run 50579771247.

These remain Node/source/mock tests. Live spreadsheet migration, Apps Script runtime/browser, live Sheets/Drive, identity/role and production acceptance remain excluded. PR #109 remains draft/open/unmerged.


### Final source-completion verification — latest branch head

**Source/test head:** e1bacbc9bdf19b9dcc0bf7c1fb7e87bfc56a2d17

After the final UI guard (the unclassified legacy option is available only while editing an existing legacy report) and server-timestamp anti-spoof regression were added, the following exact-head/affected source suites passed:
- Weekly Report Contract: success, run 50580196458.
- WP-SI01 Consolidated Source Regression: success, run 50580196362.
- WP-SI02 Source Integrity Regression: success, run 50580196192.
- Project Progress and Client Presentation Security: success, run 50580166010.
- Database Import Preflight and Recovery: success, run 50580166053.
- Database Schema v5: success, run 50579771194.
- WP-SI03 Progress Measurement Contract: success, run 50579771247.
- Weekly Report Mutation Recovery: success, run 50579771145.
- Executive WBS-vs-history parity test: included in WP-SI01 run 50580008054 and latest WP-SI01 run 50580196362; both successful.

**WP-SI05 source status:** all identified source-level findings F01–F15 have either been resolved/verified or explicitly retained as policy/operational boundaries. F13 duplicate handling remains non-blocking by design: duplicate submissions are allowed, with immutable submission chronology and stable Report_ID tie-break; no duplicate hard-block was approved. The work package is ready for owner review of source-level closure, with operational validation limitations retained as residual risks.


## 2026-12-20 — Exit-gate review prepared

The source-level exit-gate assessment is recorded in [WP-SI05_EXIT_GATE_AUDIT.md](WP-SI05_EXIT_GATE_AUDIT.md). F01–F15 are resolved/verified or explicitly bounded; no remaining source implementation item is identified by this audit. The package is **not closed** until the owner explicitly approves source-level closure with the operational residual risks retained. Current branch head at audit preparation: `e9d40d4f776c1e8c632655ad8e29c31300883b4a`; application/test logic was last changed at `e1bacbc9bdf19b9dcc0bf7c1fb7e87bfc56a2d17`. Subsequent commits are documentation-only. No deployment, merge, live data operation or paid service.


## Owner-approved closure — 2026-12-20

The owner approved formal closure of WP-SI05. The package is CLOSED at source-development level only. All operational validation limitations documented above remain residual risks. The formal decision and exit criteria are recorded in `WP-SI05_EXIT_GATE_AUDIT.md`. The next fixed package is WP-SI06 — UI/UX, Database & System-Wide Conformance; begin with a complete conformance inventory and evidence register, not new features or schema changes.
