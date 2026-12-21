# WP-SI03 — Integrated Scheduling & Project Controls Exit-Gate Audit

**Review date:** 2026-12-20  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Disposition:** **CLOSED — SOURCE-LEVEL COMPLETION; OPERATIONAL VALIDATION OUTSTANDING**  
**WP-SI04:** Authorized to proceed following programme-owner approval on 2026-12-20.

## 1. Scope and decision

This audit consolidates the approved WP-SI03 progress-measurement implementation, schedule rules G01–G17, consumer corrections SI03-G28–G43, and the failure/reconciliation controls for Project progress-policy and WBS-weight baseline changes.

The source-level implementation and dependency-free regression evidence meet the currently documented engineering scope. This is not a claim of Apps Script runtime, browser, live Sheets/Drive, Google identity/role, trigger/email, or production acceptance. Those checks were not performed and remain explicit residual limitations.

**Programme-owner decision (2026-12-20): APPROVED.** WP-SI03 is formally closed at the source-level completion boundary, with the operational validation limitations in Section 6 retained as residual risks. WP-SI04 is authorized to proceed. This approval does not certify live operational acceptance.

## 2. Schedule rule register G01–G17

| Finding | Disposition | Evidence / retained contract |
|---|---|---|
| G01 | Corrected | Task Forecast Start/Finish persist independently; blank forecast is not copied from baseline. |
| G02 | Corrected | Gantt Quick Edit no longer pre-populates blank forecast finish from baseline. |
| G03 | Corrected | Forecast Start is exposed in Task Add/Edit and Gantt Quick Edit; existing API/schema fields reused. |
| G04 | Resolved by rule | Duration is inclusive calendar-day count; schedule variance is signed calendar-day displacement. They intentionally use different arithmetic. |
| G05 | Resolved by scope | Current scheduling is calendar-day based. No project workweek/holiday calendar is claimed. |
| G06 | Resolved by consumer purpose | Gantt uses Actual → Forecast → Baseline visual fallback. Schedule Risk emits Forecast events when present, otherwise separately labeled Baseline events. Neither writes a fallback into forecast fields. |
| G07 | Resolved by capability boundary | Dependencies are stored, validated and displayed; no CPM, float, calculated critical path or automatic successor date propagation. `Is_Critical` remains a manual designation. |
| G08 | Corrected | Schedule Risk uses strict, timezone-stable date-only parsing and rejects impossible calendar dates. |
| G09 | Corrected / policy closed | Lag/lead is a signed finite safe whole calendar-day integer. Negative = lead; positive = lag. No extra business cap is imposed while relationships are informational and no CPM/date propagation exists. Any future CPM feature must define calendar-aware bounds. |
| G10 | Corrected | Missing/invalid comparison dates produce null/unavailable variance; true equal-date variance remains numeric zero. UI displays an em dash for unavailable values. |
| G11 | Corrected earlier | Gantt tick labels preserve the intended local calendar date. |
| G12 | Corrected | Module/Activity/Task save and Gantt Quick Edit validate populated date values, date-pair ordering and explicit non-negative durations. |
| G13 | Resolved by consumer parity | Project Overview/Client Presentation expose Project actual dates; WBS export carries baseline, forecast and actual dates where applicable; Portfolio remains milestone-focused. |
| G14 | Corrected | Project Overview, Portfolio and Schedule Risk use the configured Apps Script timezone for backend business dates. Gantt treats date-only values as local calendar dates for display. |
| G15 | Corrected | Import/restore preflight rejects reversed date pairs, negative durations and invalid whole-day lag/lead values. |
| G16 | Corrected | Blank Project Forecast_Completion_Date remains blank; contract completion is not silently copied into forecast. |
| G17 | Corrected | Project Actual_Start_Date and Actual_Completion_Date are exposed in Project Overview, Client Presentation and Project WBS summary. |

No schema/header/API signature migration was needed for G01–G17. Existing rows were not bulk-rewritten. Historical values that may have been created by former fallback behavior remain untouched because original intent cannot be inferred safely.

## 3. Progress measurement and consumer parity

The approved seven-field progress measurement schema/API increment is implemented at source level (schema v3; 28 application-owned tabs / 428 ordered headers). It separates execution measurement method from roll-up weight basis, preserves legacy compatibility, supports evidence-backed approval, and keeps baseline revision controls.

The SI03-G28–G43 source-to-consumer corrections align effective progress across Project Overview, Gantt, WBS print/export, Client Presentation, Progress Log and related summary/report surfaces. Existing IDs, schema headers and API contracts are retained except for the already approved additive progress-schema increment.

## 4. Project policy and baseline failure/reconciliation audit

### 4.1 Project progress-policy changes

- Project edit permission and the additional WBS_Schedule approval permission are checked before any Project write when the progress method or roll-up basis changes.
- The previous Project policy is read before mutation.
- If the Project row write throws, the code attempts a fresh persisted-state read and writes a best-effort partial-failure audit. It does not speculate or retry.
- If weighted roll-up fails after a policy write, the previous Progress_Method and Rollup_Weight_Basis are restored. Rollback and rollback-audit failures are distinguished, separately audited, and surfaced to the caller.
- If the roll-up completes but its primary audit fails, a secondary failure breadcrumb is attempted and the original audit failure is surfaced.
- If the progress-policy baseline capture is uncertain after a successful policy update/recalculation, the response reports `baselineCapture.uncertain`; the UI explicitly warns **DO NOT RETRY** and directs the operator to inspect Project_Baselines and Audit_Logs.

### 4.2 WBS weight changes

- Module, Activity and Task weight changes require WBS_Schedule approval.
- Under standard weighting, the Project roll-up completes before an approved baseline revision is captured.
- Under manual sibling weighting, individual weight edits are deliberately staged; baseline capture is deferred until explicit weighted recalculation validates allocations.
- The common baseline-capture helper distinguishes success from uncertain failure and writes a `WBS_WEIGHT_BASELINE_CAPTURE_FAILED` breadcrumb. If the secondary audit also fails, it reports `auditUncertain`; it does not hide the original baseline error.
- No automatic retry or speculative compensation occurs after an uncertain baseline insert. The operator must inspect the Baseline_ID/revision and Audit_Logs before any retry.

### 4.3 Baseline creation itself

- Baseline creation captures schema/version metadata, status date, progress policy, WBS records and active dependencies.
- Insert failure and audit-write failure are distinguished by persistence stage and recorded through `BASELINE_CREATE_PARTIAL_FAILURE`.
- If the baseline row inserted but its primary audit failed, the audit record identifies the Baseline_ID and revision and instructs inspection before retry.
- Failure of the secondary audit cannot mask the original baseline insert/audit error.

### 4.4 Existing regression coverage

The source suites include checks for:
- Progress-policy permission ordering, roll-up failure rollback, rollback failure and rollback-audit failure.
- WBS weight approval and baseline checkpoint invocation at Module, Activity and Task levels.
- Manual weight staging and exact sibling allocation validation without auto-normalization.
- Baseline helper success versus uncertain failure, baseline insert failure, primary audit failure after insert, and secondary audit failure not masking the original error.
- Project policy baseline-capture uncertainty and explicit UI DO NOT RETRY messaging.
- Module/Activity/Task/Gantt schedule date and duration guards, import/restore preflight, date-only timezone boundaries, variance nullability and Project actual-date reporting.

## 5. Latest regression evidence

All listed workflows completed successfully with zero failures.

| Suite | Result | Run ID | Tested checkout |
|---|---:|---:|---|
| WBS Leaf Regression | 101/101 | 50563550686 | `77841f10adf6210a758e286954621b26a3c52c06` |
| WBS Consumer Parity | 122/122 | 50563555137 | `13968c094b011cd9a48d4c7fd7f4a2bce3a29909` |
| WP-SI01 Consolidated Source Regression | 252/252 | 50563555105 | `13968c094b011cd9a48d4c7fd7f4a2bce3a29909` |

These are zero-cost dependency-free Node source/mock regression tests. They do not execute Apps Script services or prove live runtime behavior.

## 6. Residual limitations and owner decision

| Validation area | Status |
|---|---|
| Apps Script runtime / deployment execution | Not Tested |
| Browser rendering, Gantt interaction and visual acceptance | Not Tested |
| Google Sheets live persistence and import/restore rehearsal | Not Tested; live data operations excluded |
| Google identity, roles and project assignment behavior | Not Tested |
| Email/trigger execution | Not Tested |
| Production deployment, merge and destructive tests | Not authorized / not performed |

**Exit recommendation:** approve the WP-SI03 source-level scope as technically complete, retain the above operational limitations as residual risk, and record an explicit owner decision on whether the package may close with those limitations or must remain open until a later authorized acceptance session.

The programme owner approved conditional closure on 2026-12-20. WP-SI03 is **Closed — Source-Level Completion; Operational Validation Outstanding**. The residual limitations remain open for a future separately authorized operational acceptance session. WP-SI04 is authorized to proceed.

## 7. Continuation controls

- Use only `pms-modernization/workspace-actions-and-compact-forms`.
- Do not merge to `main`, deploy, modify live Sheets, alter user/role settings, run destructive tests, or incur paid services.
- Do not rewrite historical forecast, variance or baseline rows automatically.
- Any future CPM, project working-calendar, holiday, automated date-propagation or lag/lead range enhancement requires a separately approved rule and schema/API impact assessment.


## 8. Formal closure record

- **Decision date:** 2026-12-20.
- **Decision authority:** Programme owner.
- **Decision:** Approved conditional closure of WP-SI03 as **Closed — Source-Level Completion; Operational Validation Outstanding**.
- **Accepted residual risks:** Apps Script runtime/deployment execution; browser/Gantt interaction and visual acceptance; live Google Sheets persistence and import/restore rehearsal; Google identity/roles/project assignment; email/trigger execution; and production operational acceptance remain Not Tested or Not Authorized.
- **Authorization effect:** WP-SI04 may commence on the same approved development branch. This is not authorization to deploy, merge, mutate live data, execute destructive tests, or incur paid costs.
- **Reopening rule:** Any material WP-SI03 defect discovered in later work must be logged, assessed and corrected through controlled change management; operational validation remains outstanding until separately authorized and evidenced.
