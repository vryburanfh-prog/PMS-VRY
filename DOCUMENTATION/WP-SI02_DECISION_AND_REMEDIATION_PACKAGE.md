# WP-SI02 — Remediation Decision Package (Draft for Approval)

**Status:** Draft only — no remediation decision has been approved or implemented.  
**Work package:** WP-SI02 — WBS & Database Structural Integrity  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Evidence register:** `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`  
**Relationship matrix:** `WP-SI02_RELATIONSHIP_MATRIX.md`

This package translates the source-audit findings into recommended decisions. It is deliberately separate from the field inventory and does not authorize implementation until approved.

## 1. Recommended decisions

### D01 — Schedule Risk date/status mapping

**Recommendation:** Align the reader with schema-v2 fields and represent each genuinely distinct deadline as a separate risk item rather than collapsing fields.

- Activity: the schema-v2 Activity contract contains `Baseline_Finish_Date` and `Actual_Finish_Date`, but **no `Forecast_Finish_Date`**. Emit a separately labelled Baseline Finish event only; do not invent or alias a forecast. Use `Status`; a populated `Actual_Finish_Date` suppresses the baseline risk event.
- Task: use `Forecast_Finish_Date` as the primary forecast and `Baseline_Finish_Date` as a separately labelled fallback only when forecast is absent. Use `Status`; a populated `Actual_Finish_Date` suppresses the finish risk event. The Task display title is `Activity_Name`; Activity display title is `Task_Name`.
- Milestones: use `Forecast_Date` as the forecast and `Baseline_Date` as baseline fallback; use `Milestone_Status`; use `Actual_Date` as actual completion evidence.
- Deliverables: preserve `Internal_Submission_Date` and `Client_Submission_Date` as distinct milestones. Use `Deliverable_Description` as the display title. Prefer emitting separate internal/client deadline items with their own labels and `Approval_Status` / `General_Status` semantics rather than choosing one date silently.
- Permits: preserve `Expected_Approval_Date` and `Expiration_Date` as distinct approval/expiry events; use `Permit_Status`.
- Include Task as a separate source table under the approved Project → Module → Activity → Task hierarchy. Use `Activity_ID` and `Activity_Name` for the Task record identity/label.
- Do not treat a missing or invalid date as zero days or a completed item. Emit a data-quality warning for invalid populated dates.

**Decision still needed:** whether baseline dates should be fallback alerts or informational only, and whether actual dates/status jointly determine completion.

### D02 — Aggregate reader availability

**Recommendation:** A valid empty table and a failed read must never produce the same result.

- Return per-source availability (available / missing / schema-invalid / read-error) and a non-sensitive diagnostic code.
- For executive KPIs, alert thresholds, schedule risk, digest, escalations, snapshots and CSV export, suppress “no issues/no alerts” conclusions when a required source is unavailable.
- Preserve legitimate zero-row results as available with count zero.
- Keep sensitive values out of diagnostic payloads.

### D03 — Project Controls registry API contract

**Recommendation:** Add a server-owned field allowlist per registry and validate all fields on the server.

- Caller cannot set record IDs, Project_ID, Created_By/Created_At, Updated_By/Updated_At or other server-owned metadata.
- UI requiredness, enum, date, number and URL constraints must be enforced at the API boundary.
- WBS scope rule for new/changed references:
  - both Module and Activity references blank = project-wide record;
  - Module populated / Activity blank = Module-level record;
  - both populated = Activity-level record only if the Activity is active and belongs to that Module and Project;
  - Activity populated without Module = reject.
- For edits, unchanged historical references may remain even if the parent is later archived; a changed/new reference must resolve to an active same-Project parent.
- Risk Probability and Impact must be explicit supported values 1–5; invalid values should be rejected, not silently defaulted to 3.
- Repository_URL must be a valid HTTP(S) URL and the UI must encode the link safely.

### D04 — Team_Workload contract

**Recommendation:** Keep employee identity separate from Users; validate project/WBS scope and allocation.

- Employee_ID remains a workload-domain identifier, not Users.User_ID.
- Optional WBS references follow D03's Module/Activity pairing and active same-Project parent rules.
- Workload_Allocation_Pct must be finite and within 0–100 per assignment. Decide whether decimals are allowed and at what precision; current UI step=1 suggests integer, but the data contract should explicitly decide.
- Assignment_End_Date cannot precede Assignment_Start_Date.
- Assignment_Status must use an explicit supported enum; unknown statuses should not silently count as active.

### D05 — Progress endpoint WBS lookup permission

**Recommendation:** Require WBS_Schedule.view before returning Module/Activity/Task lookup rows from `apiGetProgressAndWeeklyReports`.

A user with Progress.view but without WBS_Schedule.view should not receive the WBS lookup collection. If Progress entry requires WBS selection, the role must be granted the necessary view permission rather than relying on implicit access.

### D06 — Weekly Report field and mutation contract

**Recommendation:**
- Apply `normalizeWeeklyReportRecord_` to the generic Weekly Reports module export so all report consumers use the same canonical-first projection.
- Enforce finite 0–100 planned/actual snapshot percentages at the API boundary.
- Require both Reporting_Week and Reporting_Period to match the current UI, unless the UI is deliberately changed to make one optional.
- Preserve weekly progress as a historical report snapshot; never write it back to Project overall progress.
- Add a journal/uncertain outcome for create/update/delete audit failures before introducing any new live mutation path.

### D07 — Unified Digest dispatch

**Recommendation:** Do not accept caller-authored digest text as the dispatch authority.

- Dispatch API receives project scope, thresholds/options, recipients and subject only.
- Server rebuilds the digest through the same source-permission-checked builder immediately before send.
- Revalidate all source module permissions at dispatch.
- Define allowed recipients/role policy.
- Generate a dispatch operation ID and distinguish SENT, SEND_FAILED, SENT_AUDIT_FAILED and UNKNOWN outcomes; do not advise retry if send outcome is uncertain.

### D08 — Digest trigger configuration and scheduled audit

**Recommendation:**
- Preserve hour 0 as midnight; do not coerce it to the default 8.
- Create/validate the replacement trigger before committing enabled configuration; if any step fails, restore the previous configuration/trigger set or return an explicit uncertain state.
- Validate recipient addresses and project scope.
- Write a scheduled SEND_PMO_DIGEST audit event with dispatch ID, scope, recipient count and outcome; do not store digest body or sensitive source values in the audit.

### D09 — PMO Snapshot and Escalation ancillary tables

**Recommendation:**
- Validate exact ordered headers and duplicate columns on existing sheets before reads/writes; never append positionally into an unverified schema.
- Distinguish missing/empty from schema/read failure.
- Add append/update + audit partial-failure recovery and a client-visible uncertain state.
- Add idempotency/duplicate detection for snapshot capture.
- Preserve existing project/portfolio scope checks and own-row audit identity.

### D10 — Import, backup, restore and Start Fresh

**Recommendation:**
- Define “full database restore” as all 28 application-owned schema tabs. Workbook-only Roles and Import_Export_History remain outside the application schema unless separately adopted.
- Extend import preflight to validate every field-level rule that is enforceable from the schema contract, including Progress_Updates target tuple, Project Controls/Team_Workload WBS references, assignment pairs, enums/ranges and Phase 10 identity/alias conflicts.
- Keep import sequential/journaled and DO NOT RETRY on uncertain failure; do not promise atomicity or automatic restore unless actually implemented.
- Define per-table Start Fresh behavior before changing the reset allowlist. Escalations, PMO_Snapshots and Client_Presentations require explicit policy (clear, archive, or preserve/revoke); do not leave them silently untouched while UI claims all operational data was cleared.
- Add per-table Start Fresh journal/uncertain recovery and tests before any future live use.

### D11 — Audit log redaction

**Recommendation:** Add a field-aware redaction layer before JSON serialization. At minimum, never write password hashes/salts, token hashes, raw share tokens, credentials, secrets or equivalent bearer material to Previous_Value/Updated_Value. Preserve non-secret business data needed for reconciliation.

### D12 — Procurement status semantics

**Recommendation:** Keep Manufacturing_Status and Logistics_Status distinct. Do not map either to Delivery_Status by alias. Define separate manufacturing and logistics alerts from the actual fields, or mark the open-delivery status unavailable until a canonical field and its semantics are explicitly approved.

### D13 — Assignment field precedence

**Recommendation:** Keep the normalized Project_Assignments table as the active membership source and Users.Assigned_Project_IDs as legacy fallback only. Designate one canonical field in each pair (proposed: Assigned_Role, Assigned_At, Assignment_Status) and treat Project_Role, Assignment_Date and Is_Active as compatibility mirrors. Do not migrate or delete columns until external/manual readers are known.

### D14 — Activity predecessor and legacy WBS fields

**Recommendation:** Keep Activity.Predecessor_Activity separate/Uncertain and do not merge it into Task Schedule_Dependencies. Preserve Task.Sub_Sub_WBS_ID and blank-as-active Task.Is_Archived semantics until a separate evidence-backed compatibility decision. Do not rewrite historical baselines or Audit_Logs JSON.

### D15 — Client Presentation generation controls

**Recommendation:** Preserve current recursive rawMetrics/notes sanitizer and explicit PUBLISHED public gate. Add exact existing-header validation, generation audit record and collision-resistant Deck_ID. Public bearer-token behavior remains an intentional exception and must remain sanitized.

### D16 — HTML output encoding

**Recommendation:** Escape all database-derived text at every HTML sink and allow only HTTP(S) URLs in clickable links. Add static rendering tests for hostile values, quotes, event-handler strings and unsafe URI schemes.

## 2. Recommended implementation sequence after approval

1. **Integrity / false-zero prevention:** D01, D02, D12.
2. **Server boundary and data access:** D03, D04, D05, D06, D07.
3. **Ancillary and operational recovery:** D08, D09, D10, D11, D15.
4. **Compatibility and UX hardening:** D13, D14, D16.

This sequence is provisional and can be adjusted only through the documented WP-SI02 plan. Keep all changes on the same approved branch, free tools only, no paid service, no merge, no deployment and no live Sheet/identity operation.

## 3. Source-only test plan

- Schedule Risk: table-specific actual schema field fixtures for Activity, Task, Milestones, Deliverables, Permits; status/date precedence; invalid dates; Task direct Module parent.
- Aggregate readers: empty table vs missing tab vs malformed headers vs thrown read; verify unavailable is not zero.
- Project Controls: per-registry allowlist, server metadata, requiredness, enum/range/date, WBS parent chain, URL protocol, audit partial failure.
- Team_Workload: parent-chain, allocation finite/bounds/precision, date order, status enum and aggregation.
- Permissions: Progress.view without WBS_Schedule.view; source permission denial before any WBS read.
- Weekly Reports: canonical alias export parity, percent bounds, period requiredness, audit failure and no Project progress mutation.
- Digest: direct arbitrary body rejected/ignored, source permissions rechecked, recipient policy, send/audit uncertainty.
- Triggers: hour 0, trigger creation failure, old trigger preservation, scheduled audit.
- Snapshot/Escalation: header mismatch, read failure, append/audit failure, idempotent capture.
- Import/Start Fresh: all field rules, optional-tab scope, per-table failure and recovery; never use live data.
- Audit redaction: secret-like fields absent from serialized audit values.
- HTML sinks: escaped content and URL scheme allowlist.

Use Node's built-in test runner and free GitHub Actions. Tests must be deterministic and dependency-free where possible.

## 4. Explicit non-goals

- No live Google Sheets reads/writes, live user/role/identity changes, browser acceptance, production operation or destructive rehearsal.
- No schema/header migration, historical rewrite, data cleanup or alias deletion.
- No production deployment, PR merge, paid service, billing or budget change.
- No automatic modification of any external/manual workbook consumer or workbook-only tab.

## 5. Approval status

**All D01–D16 are proposals only.** The existing SI01 approved decisions do not automatically approve these new WP-SI02 decisions. Implementation must wait for explicit user approval of this package or of a clearly identified subset.


## Follow-up decision approval and implementation — 2026-12-19

The user approved both D17 (full 28-tab application-owned restore) and D18 (strict scoped CSV dataset/read-availability contract). Both were implemented at source/mock level. See `WP-SI02_RESTORE_AND_CSV_FOLLOWUP_PROPOSAL.md`, `WP-SI02_REMEDIATION_IMPLEMENTATION_LOG.md`, and `WP-SI02_EXIT_GATE_AUDIT.md` for exact implementation and CI evidence. No schema/header change or live Sheet/Drive operation occurred. External/manual workbook consumers remain Unknown; WP-SI02 remains In Progress.
