# WP-SI07 — Finding Disposition Register

**Status:** Owner disposition pending for F06–F13; F02–F03 remain governed by WP-FIN01  
**As of:** 2026-12-20  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 — Draft / Open / Unmerged  
**Companion evidence:** [Frontend–API–Process Flow Alignment Audit](WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md)

## 1. Purpose and decision boundary

This register consolidates the 13 findings identified during WP-SI07. It is a decision aid, not authorization to change application behavior. The status labels below distinguish previously approved remediation, cross-workstream dependency, and findings that still require the programme owner's decision.

No source code, tests, schema, permissions, live data, workflow, trigger, or production configuration is changed by this register. Do not infer that a source-level risk has been reproduced in the live Apps Script deployment.

## 2. Consolidated register

| Finding | Severity | Current disposition | Decision / next action |
|---|---|---|---|
| F01 — Progress Log approval confirmation cancellation | High | Implemented under prior approval; retain regression evidence | Keep the confirmation as a genuine cancellation gate. Preserve explicit separation between approval and applying progress. Verify the current regression coverage at the exact source head before closure. |
| F02 — Financial/Procurement optional Module reference validation | Medium | Deferred to WP-FIN01 policy/schema decision | WP-FIN01 must first decide whether full-form writes support this reference and whether blank/unassigned or archived Module references are valid. Then validate nonblank references against the same Project. |
| F03 — Financial/Procurement currency identifier missing from displays | Medium | Deferred to WP-FIN01 Workstream B | WP-FIN01 must confirm the governing project/reporting currency policy. Then expose the currency in API read models and consistently label all financial and procurement amounts. No locale inference, hard-coded currency, or FX conversion in WP-SI07. |
| F04 — Gantt measured-progress validation temporal-dead-zone path | Medium | Implemented under prior approval; retain regression evidence | Preserve the approved measured-progress/evidence policy. Confirm authorization context initialization and regression coverage for the selected API contract. |
| F05 — Inconsistent positive success-envelope checks across mutation forms | Low | Implemented under prior approval; retain regression evidence | Keep requiring positive success and expected identity/record before presenting confirmed success. Compound operations must show each independently confirmed outcome. |
| F06 — Manual digest dispatch response mismatch | Medium | Awaiting owner disposition | Preferred: align the UI predicate with the existing backend contract, requiring `status === 'SENT'` and a nonblank `dispatchId`. Alternatively approve a deliberate backend envelope change. Add contract regression. |
| F07 — Digest preview differs from actual dispatch content | Medium | Awaiting owner disposition | Choose one policy: (A) preview options govern dispatch, with bounded validated options reused to rebuild content immediately before send; or (B) preview uses exact dispatch defaults and is clearly labelled generated/read-only. Document scheduled-trigger behavior separately. |
| F08 — Digest dispatch lacks serialization/idempotency guard | Medium | Awaiting owner disposition | First define duplicate-delivery and uncertain-outcome policy. Recommended design uses stable request/run identity and durable pending/sent/uncertain states; a lock alone cannot prove delivery when the mail service outcome is ambiguous. Decide whether manual and scheduled dispatch share this policy. |
| F09 — Delete callbacks accept generic success without matching identity | Low–Medium | Awaiting owner disposition | Standardize typed delete outcomes with deleted identity, Project scope and explicit operation outcome where knowable. Preserve module-specific compensation/partial-failure behavior; never blindly retry uncertain deletes. |
| F10 — Project Controls and Team Workload lack full mutation serialization | Medium | Awaiting owner disposition | Approve a bounded workflow-level lock around lookup, ID reservation, validation, persistence and primary audit, with re-entrant lower-level helpers and operation-specific rollback. Add deterministic concurrency/ID-allocation tests. |
| F11 — PMO snapshot idempotency check and append are not serialized | Medium | Awaiting owner disposition | Approve serialization of idempotency lookup, identity reservation, append and primary audit; re-check inside the critical section and restrict rollback to the row created by that operation. |
| F12 — Escalation upsert lacks workflow-level mutation serialization | Medium | Awaiting owner disposition | Approve a bounded mutation wrapper around identity lookup/allocation, ownership validation, persistence and audit; re-read updates inside the lock and make rollback operation-specific. |
| F13 — Cross-project resource-capacity candidate promoted as one Project scope | Medium | Awaiting owner disposition | Choose an explicit scope model: (A) one owning Project plus structured related Project references; or (B) portfolio-level escalation with a separately validated scope field. Never persist comma-separated Project IDs in the single `Project_ID` field. |

## 3. Owner decision groups

### Group A — Workflow and communication policy (F06–F08)

These decisions affect operator confirmation, digest content and email delivery semantics. No manual email or scheduled trigger test is included in this source audit.

- **F06:** Approve UI alignment to the current backend `SENT + dispatchId` response contract, or explicitly authorize a backend contract change.
- **F07:** Decide whether preview options control the sent digest or whether preview must mirror dispatch defaults.
- **F08:** Define duplicate-delivery and ambiguous-send recovery policy before selecting lock/idempotency mechanics.

### Group B — Mutation integrity and deletion outcomes (F09–F12)

These findings concern server-side transaction boundaries and typed operator outcomes. UI button disabling is not a substitute for server-side serialization across users/sessions.

- **F09:** Approve a common typed delete-result contract while retaining per-module compensation semantics.
- **F10:** Approve the workflow lock boundary and lock ordering for Project Controls and Team Workload.
- **F11:** Approve atomic snapshot idempotency reservation and operation-specific rollback.
- **F12:** Approve serialized escalation create/update and operation-specific rollback.

### Group C — Cross-project escalation scope (F13)

Choose one canonical data model before implementation. The existing single-Project field must not be overloaded with a comma-separated list.

### Group D — WP-FIN01 dependencies (F02–F03)

Do not implement these as WP-SI07 fixes until WP-FIN01 has established the financial form/schema and currency policies. WP-SI07 should consume those decisions rather than inventing financial rules.

## 4. Recommended implementation order after decisions

1. Resolve F06–F08 policy decisions first, because they determine dispatch confirmation, preview semantics and duplicate-send recovery.
2. Resolve F13's canonical scope model before changing escalation persistence or candidate promotion.
3. Approve and implement F09–F12 as a coordinated mutation-integrity package, with shared lock conventions and failure-stage tests.
4. Consume WP-FIN01 decisions for F02–F03.
5. Run exact-head source/mock regressions for each approved change and update the audit with tested code SHA, test SHA, workflow run IDs and outcomes.

This is a sequencing recommendation only; it does not authorize implementation or alter WP-SI07/WP-SI08 scope.

## 5. Evidence and residual limitations

- F01/F04/F05 are recorded as implemented under prior approval. Their historical test evidence must be checked against the exact current source/test commit before being treated as final WP-SI07 exit evidence.
- F02/F03 are cross-workstream dependencies, not defects to independently redesign in WP-SI07.
- F06–F13 remain source-level findings and await owner disposition. No claim is made that their race conditions or uncertain outcomes have occurred in production.
- Static source review does not prove Apps Script runtime behavior, real multi-user concurrency, browser interaction/accessibility/responsive behavior, live Google Sheets/Drive behavior, identity/role behavior, email delivery, trigger execution, or production acceptance.
- The programme's zero-cost constraint remains in force. No paid service, billing change, merge, deployment, or live operational action is authorized.

## 6. Work package status

**WP-SI07: IN PROGRESS.** The source-level API inventory and multiple critical-path workflow traces are documented. Consolidated owner disposition and remaining contract/exit-gate review are outstanding.

**WP-SI08: DEFERRED / NOT STARTED.** Its original scope remains unchanged and is not part of this work.


## 2026-12-20 — Final source-review reconciliation

The final core lifecycle/WBS/dependency/baseline, User Administration and import/restore/Start Fresh source-review slice is recorded in `WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md`. No additional numbered finding was raised from that slice.

Two private methods remain allowlisted but are not called by the current dashboard: `apiImportDatabaseFromGoogleSheet` and `apiSaveProjectWbsDepth`. They remain dormant/alternate/legacy candidates; their lifecycle must be explicitly decided before exposing or removing them.

**Current exit position:** WP-SI07 remains IN PROGRESS. F06–F13 still require owner disposition and the identified regression gaps; F02–F03 remain dependent on WP-FIN01. Exact-head regression evidence is required for approved changes. Operational runtime/browser/live Sheets/Drive/identity/concurrency/email/trigger/production acceptance limitations remain explicit residual risks, not source-level passes. WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — F06–F08 proposed owner dispositions

A detailed policy package is recorded in the alignment audit. The recommended decisions are:

- **F06:** UI success requires `success === true`, `status === 'SENT'`, and nonblank `dispatchId`; show dispatch ID and recipient count; treat unknown outcomes as verify-before-retry.
- **F07:** server-generated preview is authoritative; manual dispatch receives the same validated preview options and rebuilds server-side; preview becomes read-only; subject/recipients remain editable. Scheduled digest retains its independent saved/default policy.
- **F08:** at-most-once attempt per unique intentional manual request or deterministic scheduled occurrence; durable concurrency-safe reservation ledger; repeated key never sends again; uncertain and sent/audit-failed outcomes require operator reconciliation, not automatic retry. Exactly-once email delivery is not claimed.

**Status:** Proposed owner decisions only. The user's approval to continue with this decision package is not approval to implement these controls. F06–F08 remain awaiting explicit confirmation of the policy decisions and a separate F08 storage/retention design approval before schema changes.
