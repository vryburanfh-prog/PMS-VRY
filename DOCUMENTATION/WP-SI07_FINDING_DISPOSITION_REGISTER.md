# WP-SI07 — Finding Disposition Register

**Status:** F01/F04/F05 and F06–F13 are owner-approved and source-implemented with documented source/mock evidence; F02–F03 remain WP-FIN01 dependencies; new F14–F21 await owner disposition  
**As of:** 2026-12-20  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**PR:** #109 — Draft / Open / Unmerged  
**Companion evidence:** [Frontend–API–Process Flow Alignment Audit](WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md)

## 1. Purpose and decision boundary

This register consolidates the 21 source-level findings identified during WP-SI07. It is a decision aid, not authorization to change application behavior. The status labels below distinguish previously approved remediation, cross-workstream dependency, and findings that still require the programme owner's decision.

No source code, tests, schema, permissions, live data, workflow, trigger, or production configuration is changed by this register. Do not infer that a source-level risk has been reproduced in the live Apps Script deployment.

## 2. Consolidated register

| Finding | Severity | Current disposition | Decision / next action |
|---|---|---|---|
| F01 — Progress Log approval confirmation cancellation | High | Implemented under prior approval; retain regression evidence | Keep the confirmation as a genuine cancellation gate. Preserve explicit separation between approval and applying progress. Verify the current regression coverage at the exact source head before closure. |
| F02 — Financial/Procurement optional Module reference validation | Medium | Deferred to WP-FIN01 policy/schema decision | WP-FIN01 must first decide whether full-form writes support this reference and whether blank/unassigned or archived Module references are valid. Then validate nonblank references against the same Project. |
| F03 — Financial/Procurement currency identifier missing from displays | Medium | Deferred to WP-FIN01 Workstream B | WP-FIN01 must confirm the governing project/reporting currency policy. Then expose the currency in API read models and consistently label all financial and procurement amounts. No locale inference, hard-coded currency, or FX conversion in WP-SI07. |
| F04 — Gantt measured-progress validation temporal-dead-zone path | Medium | Implemented under prior approval; retain regression evidence | Preserve the approved measured-progress/evidence policy. Confirm authorization context initialization and regression coverage for the selected API contract. |
| F05 — Inconsistent positive success-envelope checks across mutation forms | Low | Implemented under prior approval; retain regression evidence | Keep requiring positive success and expected identity/record before presenting confirmed success. Compound operations must show each independently confirmed outcome. |
| F06 — Manual digest dispatch response mismatch | Medium | Implemented; source/mock CI passed | UI now requires `success === true`, `status === 'SENT'`, and nonblank `dispatchId`; shows dispatch identity and recipient count; uncertain outcomes require verify-before-retry. Exact-head workflow passed 19/19 tests. Runtime/browser/email acceptance remains outstanding. |
| F07 — Digest preview differs from actual dispatch content | Medium | Implemented; source/mock CI passed | Preview is read-only; effective bounded preview options are returned and reused by manual dispatch, which rebuilds server-side. Scheduled dispatch retains independent saved/default policy. Exact-head workflow passed 19/19 tests. Runtime/browser/email acceptance remains outstanding. |
| F08 — Digest dispatch lacks serialization/idempotency guard | Medium | Implemented; exact-head source/mock CI passed | Durable `PMO_Digest_Dispatches` ledger; manual request UUID and deterministic scheduled occurrence key; lock-protected reservation/state transitions; mail call outside lock; duplicate keys never resend; stale PENDING becomes UNKNOWN after 15 minutes; Administrator-only review/reconciliation; SHA-256 recipient fingerprint; 13-month minimum retention with no automatic deletion. API Dispatcher CI passed 29/29, WP-SI02 passed 173/173, and WP-SI01 passed 290/290 on source/test head `1554c5a`. Live email/trigger/runtime/concurrency acceptance remains outstanding. |
| F09 — Delete callbacks accept generic success without matching identity | Low–Medium | Owner-approved; implemented and source/mock tested | Standardize typed delete outcomes with deleted identity, Project scope and explicit operation outcome where knowable. Preserve module-specific compensation/partial-failure behavior; never blindly retry uncertain deletes. |
| F10 — Project Controls and Team Workload lack full mutation serialization | Medium | Owner-approved; implemented and source/mock tested | Approve a bounded workflow-level lock around lookup, ID reservation, validation, persistence and primary audit, with re-entrant lower-level helpers and operation-specific rollback. Add deterministic concurrency/ID-allocation tests. |
| F11 — PMO snapshot idempotency check and append are not serialized | Medium | Owner-approved; schema-v7 implementation and source/mock tested | Approve serialization of idempotency lookup, identity reservation, append and primary audit; re-check inside the critical section and restrict rollback to the row created by that operation. |
| F12 — Escalation upsert lacks workflow-level mutation serialization | Medium | Owner-approved; implemented and source/mock tested | Approve a bounded mutation wrapper around identity lookup/allocation, ownership validation, persistence and audit; re-read updates inside the lock and make rollback operation-specific. |
| F13 — Cross-project resource-capacity candidate promoted as one Project scope | Medium | Owner-approved Option B; schema-v7 portfolio model implemented and source/mock tested | Choose an explicit scope model: (A) one owning Project plus structured related Project references; or (B) portfolio-level escalation with a separately validated scope field. Never persist comma-separated Project IDs in the single `Project_ID` field. |
| F14 — Digest trigger status hides stale-trigger cleanup state | Low–Medium | Newly identified; awaiting owner disposition | Count only the configured trigger as active, expose stale handler count separately, and display cleanup warnings while preserving the stale-UID no-dispatch guard. Add cleanup-failure and status-refresh tests. |
| F15 — Blank digest trigger hour becomes 00:00 | Medium | Newly identified; awaiting owner disposition | Normalize blank to the documented 08:00 default while preserving explicit 00:00. Add blank/0/8/bounds tests. |
| F16 — Client Presentation silently truncates WBS selections above 200 | Medium | Newly identified; awaiting owner disposition | Enforce the 200-selection cap visibly in UI and reject oversized server payloads rather than silently slicing. Add 200/201 and fact-packet scope tests. |
| F17 — User-list refresh has no failure callback | Low–Medium | Newly identified; awaiting owner disposition | Add a failure state to refreshUsersList() that distinguishes a confirmed user-status mutation from a failed apiGetBootstrapData refresh; add a focused regression. |
| F18 — Gantt quick-update accepts malformed success response | Medium | Newly identified; awaiting owner disposition | Require positive success, exact Activity/Task identity and Project scope for both leaf-Activity and Task quick-update branches; test malformed and mismatched responses. |
| F19 — Project-scoped mutation confirmations omit or skip Project identity | Low–Medium | Newly identified; awaiting owner disposition | Return Project_ID for WBS archive/delete and validate Project_ID for WBS, Progress Log review and baseline capture confirmations. |
| F20 — Digest reconciliation accepts untyped/mismatched success | Low–Medium | Newly identified; awaiting owner disposition | Return Request_Key and require exact key, requested status and dispatch identity before confirming reconciliation. |
| F21 — Schema migration and Start Fresh accept untyped success payloads | Medium | Newly identified; awaiting owner disposition | Require success:true, recognized status, operation ID, backup reference and expected result fields before presenting high-impact database operation completion. |

## 3. Owner decision groups

### Group A — Workflow and communication policy (F06–F08)

The owner-approved policy is being implemented in stages. No manual email or scheduled trigger test is included in this source audit.

- **F06:** Implemented against the existing backend `SENT + dispatchId` contract; source/mock CI passed.
- **F07:** Implemented with read-only preview and validated option parity for manual dispatch; source/mock CI passed.
- **F08:** At-most-once/uncertain-outcome policy and storage design approved; ledger/schema/manual/scheduled source implementation and regression tests are complete at source level.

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

1. F06–F08 source implementation is complete; retain operational validation as an explicit residual-risk gate.
2. Resolve F13's canonical scope model before changing escalation persistence or candidate promotion.
3. Approve and implement F09–F12 as a coordinated mutation-integrity package, with shared lock conventions and failure-stage tests.
4. Consume WP-FIN01 decisions for F02–F03.
5. Run exact-head source/mock regressions for each approved change and update the audit with tested code SHA, test SHA, workflow run IDs and outcomes.

This is a sequencing recommendation only; it does not authorize implementation or alter WP-SI07/WP-SI08 scope.

## 5. Evidence and residual limitations

- F01/F04/F05 are recorded as implemented under prior approval. Their historical test evidence must be checked against the exact current source/test commit before being treated as final WP-SI07 exit evidence.
- F02/F03 are cross-workstream dependencies, not defects to independently redesign in WP-SI07.
- F06–F08 are implemented and have exact-head source/mock CI evidence; browser/runtime/email/trigger/concurrency acceptance remains outstanding. F09–F13 still await owner disposition. No claim is made that the identified race conditions or uncertain outcomes have occurred in production.
- Static source review does not prove Apps Script runtime behavior, real multi-user concurrency, browser interaction/accessibility/responsive behavior, live Google Sheets/Drive behavior, identity/role behavior, email delivery, trigger execution, or production acceptance.
- The programme's zero-cost constraint remains in force. No paid service, billing change, merge, deployment, or live operational action is authorized.

## 6. Work package status

**WP-SI07: IN PROGRESS.** F01/F04/F05 and F06–F13 are source-implemented under their recorded approvals. F02/F03 remain WP-FIN01 dependencies. F14–F21 are newly identified and await owner disposition; exact-head regression reconciliation and the complete 71-method response/schema crosswalk remain exit work.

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


## 2026-12-20 — Owner-approved F06–F08 policy and implementation update

The owner approved the F06–F08 policy package.

- F06: implemented; exact-head source/mock CI passed.
- F07: implemented; exact-head source/mock CI passed.
- F08: at-most-once/uncertain-outcome policy approved; detailed ledger design prepared in `WP-SI07_F08_DIGEST_DISPATCH_LEDGER_DESIGN.md`. No schema/source implementation is authorized until the exact storage, retention, privacy and reconciliation design is approved.
- Workflow evidence: run 50616323414, commit `7888db58feb2a71757bebdb9b6cc8fcce1b05e3f`, 19 passed / 0 failed.
- Current branch head after documentation: `a803f958dc1e9f4ced1fb46694adabf798d70843`.

F06/F07 remain subject to excluded live runtime/browser/email validation. WP-SI07 remains IN PROGRESS; WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — Owner-approved F08 storage design and source implementation

The owner approved the complete F08 storage design, including the application-owned ledger tab and ordered 19-column schema, 15-minute stale-PENDING review threshold, 13-month minimum retention, recipient fingerprint, Administrator-only access, and evidence-backed reconciliation.

Implemented on `pms-modernization/workspace-actions-and-compact-forms`:

- Added lazy-created `PMO_Digest_Dispatches` to schema version 6 (29 application-owned tabs / 454 ordered headers). The ledger is created only when a manual or scheduled dispatch reserves a key; preview and read-only ledger checks do not create it.
- Manual dispatch now requires a secure client-generated UUID retained across uncertain outcomes. A confirmed SENT/ALREADY_SENT response clears the key; a reconciled-not-sent outcome permits a subsequent deliberate click to create a new key.
- Scheduled dispatch uses the installed trigger UID plus documented clock-event calendar/timezone fields to form a deterministic occurrence identity. Missing required fields fail closed.
- Reservation and state transitions are protected by a bounded script lock; the email call runs outside the lock. Duplicate keys, mismatched request attributes, UNKNOWN, PENDING, SENT and reconciled states never cause an automatic second send.
- Administrator-only ledger read and reconciliation APIs are in the secured dispatcher allowlist. Reconciliation requires a reason and evidence reference and writes a governance audit event.
- The ledger is included in schema validation, full backup/restore preflight and Start Fresh preservation. The PMO Digest UI now exposes an Administrator-only Dispatch Ledger panel for the latest 50 records and evidence-backed reconciliation. Restore requires the ledger tab in both source and destination; a source without the ledger is blocked rather than silently losing dispatch history. No automatic retention deletion is performed. A mail-service success followed by audit failure remains `SENT` with `Error_Code=SENT_AUDIT_FAILED`; Administrator reconciliation is restricted to `RECONCILED_SENT`.
- Recipient count and SHA-256 fingerprint are stored; raw recipient addresses and digest body are not stored in the ledger.

Verification:
- [API Dispatcher Contract Regression — 29 passed, 0 failed](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/50618260692), source/test head `15d64b75839bbbc479d05f9b0a6f5a649dd476b2`.
- [WP-SI02 Source Integrity Regression — 173 passed, 0 failed](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/50618260710), same source/test head.
- Database Schema Regression and WP-SI01 Consolidated Source Regression passed on the preceding schema-v6 verification head; the schema contract was not changed after those runs.

These are Node.js source/mock regression results only. No Apps Script runtime, live spreadsheet, browser, email delivery, installed trigger, or real multi-user concurrency test was performed. WP-SI07 remains IN PROGRESS; F09–F13, WP-FIN01 dependencies, exact-head remaining regression evidence and dormant API lifecycle decisions remain open. WP-SI08 remains DEFERRED / NOT STARTED.


## Next owner decision package

F09–F13 recommendations are consolidated in [`WP-SI07_F09_F13_OWNER_DECISION_PROPOSAL.md`](./WP-SI07_F09_F13_OWNER_DECISION_PROPOSAL.md). This is a decision proposal only; no source or schema changes for F09–F13 are authorized until the owner records a disposition. The recommended F13 model is a portfolio-level escalation with a normalized `Escalation_Project_Links` child tab, not a synthetic single-Project scope.


## 2026-12-20 — Owner approval and implementation checkpoint

The owner approved all recommended F09–F13 dispositions, including F13 Option B. Approval is limited to zero-cost source/mock work on the existing development branch; it does not authorize merge, deployment or live data operations.

Implemented to date:
- F09 typed identity-bound delete outcomes and matching frontend confirmation for Project Controls and Team Workload.
- F10 serialized Project Controls and Team Workload save/delete workflows using the shared re-entrant WBS mutation lock.
- F12 serialized escalation upsert using the same lock convention.

Still to implement:
- F11 exact raw Request_Key idempotency, scope conflict handling, schema migration and operation-specific rollback.
- F13 Scope_Type plus normalized Escalation_Project_Links, reader/writer/resource-capacity/UI/authorization integration, schema-v7 import/backup/restore/Start Fresh support.
- Required exact-head tests across all findings.

WP-SI07 remains IN PROGRESS. WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — Superseding implementation checkpoint for approved F09–F13

The owner-approved F09–F13 package is now implemented at source level on the existing development branch. This supersedes the earlier register entries stating that F09–F13 awaited owner disposition.

| Finding | Approved implementation | Current evidence/status |
|---|---|---|
| F09 | Typed delete outcomes and frontend identity/scope confirmation for Project Controls and Team Workload | Implemented; source/mock regression passed |
| F10 | Shared re-entrant lock around Project Controls and Team Workload save/delete transactions | Implemented; source/mock regression passed |
| F11 | Exact raw snapshot Request_Key, SHA-256 stable ID, serialized retry/conflict handling and v6-to-v7 migration | Implemented; API dispatcher regression passed |
| F12 | Serialized escalation upsert and lock-protected escalation reads | Implemented; API dispatcher/composite permission regressions passed |
| F13 | Portfolio scope, normalized project links, governance-role enforcement, scoped readers/UI/resource-capacity promotion | Implemented; API dispatcher and import/restore regressions passed |

Schema v7 is **30 tabs / 462 ordered headers**. Schema-v6 import/restore and Start Fresh compatibility are included. Historical portfolio escalations with no recoverable project links are preserved as unlinked; no project relationships are fabricated.

**Residual gates:** WP-SI07 is not closed. The source/mock tests do not prove Apps Script runtime behavior, live spreadsheet migration, real concurrent users, browser/accessibility behavior, identity/role enforcement in deployment, or trigger/email execution. F02/F03 remain WP-FIN01 dependencies. WP-SI08 remains deferred and unchanged. No merge, deployment, live Sheets/Drive operation or paid service is authorized.

### Explicit live-database migration safeguard — 2026-12-20

A final lifecycle review removed automatic v6-to-v7 header mutation from ordinary Escalations and PMO Snapshot reads. Legacy reads now return `SCHEMA_MIGRATION_REQUIRED` without changing the spreadsheet. A new Administrator-only `apiMigrateDatabaseSchemaV7` workflow requires the exact confirmation phrase `MIGRATE SCHEMA V7`, validates the legacy headers, creates and verifies a complete spreadsheet copy, records a persistent operation journal, and only then appends `Scope_Type` / `Request_Key` and creates `Escalation_Project_Links`. Partial outcomes are explicitly marked `PARTIAL_UNKNOWN`; no blind retry is advised. The Database Transfer UI exposes the deliberate backup-and-migrate action. This API has not been invoked against the live database.


### Field-level API contract progress — 2026-12-20

The authoritative `WP-SI07_REMAINING_API_FIELD_LEVEL_CONTRACT_MATRIX.md` now consolidates tranche A read/report contracts, B1/B2 mutation contracts and B3 complex read response / dispatcher failure contracts. It inventories 71 distinct private frontend API methods, records the owner-approved retention of the two guarded dormant compatibility methods, and details Project Controls required fields/enums/date validation, Progress Log measurement/evidence, Weekly Report lifecycle, digest trigger options and presentation scope limits. Remaining work is UI form-to-schema crosswalk, selected mutation response property checks and final exact-head regression reconciliation. WP-SI07 remains open.


### F05 follow-through — snapshot and escalation mutation identity

Snapshot capture and escalation upsert now return additive typed mutation metadata; the UI validates the exact operation identity and scope against the refreshed collection. Focused source/mock evidence: API Dispatcher 51/51; Progress Log Lifecycle 8/8; Weekly Report Contract 21/21; Weekly Report Mutation Recovery 11/11. No live operational acceptance is claimed.


F05 follow-through completed at source level across snapshot, escalation, Team Workload, Procurement/Financial delete, Weekly Report delete/void and Administrator password reset. Typed responses now carry record identity and scope/lifecycle; UI handlers require matching confirmation. Exact source/mock regression evidence: API Dispatcher 53/53, WP-SI01 294/294, Progress Log 8/8, Weekly Report Mutation Recovery 11/11 and Weekly Report Contract 21/21. Operational/browser/live-account acceptance remains residual.


### Field-level matrix tranches B2–B11

The authoritative matrix now covers 71 private frontend API methods; Project Controls, Project Register, WBS, Progress Logs, Weekly Reports, Workload, Finance/Procurement, PMO digest, snapshots, escalations, presentation, database transfer and user-admin response contracts. UI-to-schema crosswalks completed for all seven Project Controls registries and UI-to-API crosswalks for the main Project/WBS, Progress/Weekly, Finance/Procurement and PMO/presentation workflows. Remaining exit work is final full form-to-canonical-header crosswalk for residual data forms, final source test reconciliation and risk disposition.


## 2026-12-20 — B12 new source findings F14–F16

The current digest-trigger and Client Presentation UI/API contracts were rechecked after tranche B11. Three additional edge cases are recorded in the authoritative alignment audit and matrix: F14 stale-trigger cleanup/status visibility; F15 blank hour coercion to midnight; F16 silent truncation of selected WBS IDs above 200. All are source-level findings only and await explicit owner disposition. No source/test/schema/live operation changed.


## 2026-12-20 — B13 API parity and failure-callback sweep / F17

A current-branch scan confirmed 75 direct private API call expressions across 71 distinct methods; all 71 have server definitions and are allowlisted. One UI callsite lacks a failure callback: refreshUsersList() → apiGetBootstrapData() after user-status changes. F17 is recorded in the alignment audit and matrix and awaits owner disposition. The full per-method nested response crosswalk remains open. No source/test/schema/live operation changed.


## 2026-12-20 — B14 mutation response confirmation sweep / F18–F21

A fresh comparison of the remaining mutation callbacks with their exact server returns found F18–F21: Gantt quick-update false-positive success; missing/skipped Project scope confirmation for WBS/Progress Log/baseline mutations; digest reconciliation lacking exact key/status confirmation; and weak success-envelope checks for schema migration and Start Fresh. All are documented in the alignment audit and matrix and await owner disposition. No source/test/schema/live operation changed.


## WP-SI07 — Approved F14–F21 remediation implementation checkpoint (2026-12-20)

The owner approved all eight findings F14–F21. Bounded source/UI corrections have been implemented on the existing development branch; focused regression coverage was added and wired into the API Dispatcher Contract workflow. This section supersedes earlier statements that F14–F21 awaited owner disposition.

Implemented:
- F14: Digest status counts only the configured trigger UID; stale matching triggers are reported separately and cleanup warnings are shown to administrators. The configured trigger UID is not exposed in the UI response.
- F15: A blank trigger-hour input maps to the documented default 08:00; explicit 0 remains valid.
- F16: Client Presentation selection is visibly capped at 200 WBS items; the server rejects payloads above 200 instead of silently truncating them.
- F17: User-list refresh now has a failure callback that distinguishes a confirmed status mutation from a failed list refresh.
- F18: Gantt quick-update requires explicit success, the exact Activity_ID or leaf Activity Sub_WBS_ID, matching Project_ID and the correct roll-up response field (rollSummary for Task quick-update; rollupSummary for leaf Activity progress).
- F19: WBS archive/delete typed responses now include Project_ID; the UI checks Project scope for archive/delete, Progress Log review and baseline capture.
- F20: Digest reconciliation returns Request_Key; the UI requires exact Request_Key, requested resolution status and a nonblank Dispatch_ID.
- F21: Schema-v7 migration and Start Fresh UI handlers fail closed on malformed/unknown success responses. Start Fresh's typed success now includes backupId, which the UI verifies with operationId, backupUrl, clearedTabs and counts.

Implementation commits: 952baea7583a7292d7da23c36096cd7d1927a0cf and fd7445c3a6de2f710ebb566f4ea274bbbb9075fc; focused test/workflow commit: e163847fe9b1d6b66450ce3efd199c77847e3771.

The new tests/wp_si07_f14_f21_regression.test.js covers the eight finding groups and is included in .github/workflows/api-dispatch-contract.yml. Exact-head CI is currently pending; do not mark the remediations regression-verified until the focused workflow and relevant existing workflows finish successfully on the exact tested head. The branch remains PR #109 Draft/open/unmerged; main remains untouched. No deployment, Apps Script runtime, browser, live Sheets/Drive, trigger execution, email dispatch or paid service was used.

WP-SI07 remains ACTIVE / IN PROGRESS. Full nested response-property coverage for all 71 private dashboard APIs and the residual exact schema-v7 form/header crosswalk remain open. WP-SI08 remains DEFERRED / NOT STARTED and retains the original WP-SI07 scope.


## WP-SI07 F14–F21 exact-head regression verification (2026-12-20)

The focused F14–F21 regression suite was added to the API Dispatcher Contract workflow. The first run exposed a missing Administrator-context stub in the F14 isolated test fixture; the fixture was corrected and the full workflow rerun. The corrected exact tested commit is 62381e122934156803279e31f05a8626171c193d.

Successful GitHub Actions evidence on that exact commit:
- API Dispatcher Contract Regression: run 50636399818 — success (includes tests/wp_si07_f14_f21_regression.test.js).
- Progress Log Lifecycle Governance Regression: run 50636399811 — success.
- Weekly Report Mutation Recovery Regression: run 50636404136 — success.
- Progress Log Lifecycle Governance Regression: run 50636404121 — success.
- Weekly Report Contract Regression: run 50636404147 — success.

The initial API Dispatcher run on e163847fe9b1d6b66450ce3efd199c77847e3771 failed only because the F14 test fixture omitted isPhase17Admin_; the fixture was corrected and the exact-head rerun passed. Do not treat this as an application-code failure. These are Node.js source/mock tests, not Apps Script runtime, browser, live spreadsheet, trigger execution or email-delivery acceptance.

Latest exact source/test head: 62381e122934156803279e31f05a8626171c193d. Latest branch head after documentation-only updates: 0e27343538679014886e7e31b9d03a1f62b16c90. PR #109 remains Draft/open/unmerged; main is untouched. WP-SI07 remains ACTIVE / IN PROGRESS pending the remaining 71-method nested response-property review, exact schema-v7 form/header crosswalk and final exit review. WP-SI08 remains DEFERRED / NOT STARTED.


## 2026-12-20 — B16 new response/process-flow findings F22–F26

| Finding | Severity | Disposition | Required bounded correction |
|---|---|---|---|
| F22 — Manual backup/template file creation does not verify typed file result | Medium | Newly identified; awaiting owner disposition | Require success, file ID/name/URL; template validates schema version/tab/header counts. Preserve and surface post-copy audit uncertainty; no blind retry. |
| F23 — Restore status message hardcodes 29 tabs | Low | Newly identified; awaiting owner disposition | Replace hardcoded tab count with preflight plan/imported count. |
| F24 — Progress Log review ignores schedule application outcome | Medium | Newly identified; awaiting owner disposition | Distinguish approved evidence from applied execution progress; display `application.applied`, reason and target. |
| F25 — Restore UI accepts incomplete typed success | Medium | Newly identified; awaiting owner disposition | Require operation ID, backup ID/URL, updated-tab list, preserved-tab list and consistent counts before reporting completion. |
| F26 — Legacy user-status handler accepts any resolved response | Medium | Newly identified; awaiting owner disposition | Require success, exact User_ID and requested Is_Active state; otherwise refresh and inspect. |

F22–F26 were owner-approved and implemented with focused regression evidence (B18). F14–F21 remain owner-approved and source-implemented; F18 endpoint field mapping is leaf Activity `rollupSummary` / Task quick-update `rollSummary`. WP-SI07 remains ACTIVE / IN PROGRESS pending owner disposition, remaining nested API response crosswalk, exact schema-v7 form/header crosswalk and source-level exit review.

## 2026-12-20 — B17 schema-v7 findings F27–F28

| Finding | Severity | Disposition | Required owner decision |
|---|---|---|---|
| F27 — Task schema includes unconsumed Sub_Sub_WBS_ID | Low | Newly identified; awaiting owner disposition | Retain for now; confirm no live values or historical consumer at final database audit, then decide whether to remove in a separately approved schema version. |
| F28 — Progress Log correction reference is Notes-prefixed, not normalized | Low–Medium | Newly identified; awaiting owner disposition | Decide whether the existing validated Notes prefix is sufficient or whether a dedicated Correction_Of_Log_ID header should be proposed for a later schema version. |

B17 reviewed all eight application source files and mapped the 30 schema-v7 tabs / 462 headers to active UI/API ownership. No live spreadsheet values or headers were read, and no schema change was made. F22–F28 remain pending owner disposition; WP-SI07 remains ACTIVE / IN PROGRESS.

## 2026-12-20 — B18 disposition and implementation of F22–F26

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F22 — Manual backup/template file creation does not verify typed file result | Medium | OWNER APPROVED — IMPLEMENTED | Backup API preserves created-file ID/name/URL and surfaces post-copy auditWarning; UI validates file contract and avoids blind duplicate retries. Template validates schema version/tab/header counts. F22 regression passed. |
| F23 — Restore status message hardcodes 29 tabs | Low | OWNER APPROVED — IMPLEMENTED | Status uses actual preflight imported-tab count. F23 regression passed. |
| F24 — Progress Log review ignores schedule application outcome | Medium | OWNER APPROVED — IMPLEMENTED | Approved-vs-applied distinction and skipped reason/target are visible; missing result is treated as uncertain. F24 regression passed. |
| F25 — Restore UI accepts incomplete typed success | Medium | OWNER APPROVED — IMPLEMENTED | Operation/backup IDs, URLs, arrays, tab counts and header counts are reconciled to preflight; malformed success is unverified/do-not-retry. F25 regression passed. |
| F26 — Legacy user-status handler accepts any resolved response | Medium | OWNER APPROVED — IMPLEMENTED | Requires exact success, User_ID and Is_Active match; mismatch refreshes and asks for inspection. F26 regression passed. |

Focused suite: 21/21 passed. Exact-head CI: 14/14 successful at 62aa74b6cd35c4e7e033d6b490f475251f596fa7. F14–F26 are owner-approved and source-implemented with documented regression evidence. F27–F28 remain deferred for final live database audit; no schema mutation is approved. Remaining nested API response crosswalk and WP-SI07 source exit review remain open. WP-SI07 ACTIVE / IN PROGRESS; WP-SI08 DEFERRED / NOT STARTED.

## 2026-12-20 — B19 finding F29

| Finding | Severity | Disposition | Required bounded correction |
|---|---|---|---|
| F29 — Cross-module Activity filter submits legacy Sub_WBS instead of API module Activity | Medium | Newly identified; awaiting owner disposition | Change UI filter value/label to Activity and add a regression proving Activity rows survive the strict-equality filter. No server or database schema change. |

B19 traced 13 additional read-model API/renderer pairs. Their principal response shapes align except for the F29 filter-value mismatch. F29 has not been implemented pending owner approval.

## 2026-12-20 — B20 disposition and implementation of F29

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F29 — Cross-module Activity filter submits legacy Sub_WBS instead of API module Activity | Medium | OWNER APPROVED — IMPLEMENTED | Filter option now submits `Activity` and displays the current label. Focused regression executes the renderer with an Activity API row and verifies it remains visible. Exact-head CI: 14/14 successful at `671cd41e888f87893fe77ac1d0370bebb77ea627`. |

F14–F26 and F29 are owner-approved and source-implemented with regression evidence. F27–F28 remain deferred schema decisions pending final live database audit. Remaining nested API response crosswalk and WP-SI07 source exit review remain open. WP-SI07 ACTIVE / IN PROGRESS; WP-SI08 DEFERRED / NOT STARTED.


## 2026-12-21 — SI07-F84 weighted recalculation workspace identity

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F84 — Weighted progress recalculation response was not bound to the initiating Project; a delayed callback could write its summary into the currently selected Gantt view | Medium | SOURCE-IMPLEMENTED / EXACT-HEAD VERIFIED | Frontend captures the initiating Project ID, validates the existing server summary's Project identity and finite 0–100 progress values, and rejects stale callbacks before baseline messaging, Gantt rendering or refresh. The server calculation already returned `summary.projectId`; no API/backend/schema change. Regression covers valid/malformed/mismatched responses and a delayed P1 response after switching to P2. |

Exact tested source/test head: `9f513fea607dc17a2adc0a71f44dfb9c411e2d66`. API Dispatcher **151/151** (run 50723230253); Progress Log Lifecycle push **22/22** (50723230000); Project Controls Registry Recovery **9/9** (50723233913); Weekly Report Contract **21/21** (50723233934); Weekly Report Mutation Recovery **11/11** (50723233962); Progress Log Lifecycle PR **22/22** (50723233968). All 6/6 associated workflows succeeded.

F84 is closed at source/mock level only. WP-SI07 remains ACTIVE / IN PROGRESS pending remaining non-digest mutation lifecycle and uncertain-outcome crosswalk, exact schema-v7 field/header reconciliation and consolidated source-level exit review. No live Apps Script/browser/Sheets/Drive/identity/email acceptance, schema/data change, merge, deployment, paid service or new branch.


## 2026-12-21 — SI07-F85 snapshot mutation Project-scope and idempotency isolation

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F85 — Snapshot mutation response could render a previous Project's read model in the current workspace; a pending global idempotency key could be reused across Project scopes | Medium | SOURCE-IMPLEMENTED / EXACT-HEAD VERIFIED | Frontend now validates returned `activeProjectId` and exact mutation identity, captures the request scope, binds the pending key to that scope, blocks cross-scope reuse while unresolved, and prevents stale callbacks from caching/rendering into another Project. Confirmed stale operations retire their key; uncertain operations retain it. No backend/API/schema/ledger change. |

Final exact tested source/test head: `02f698324ed5cd8a62bc9bd000a0e54944b8a067`. API Dispatcher **154/154** (run 50723689458); Progress Log Lifecycle push **22/22** (50723689461); Weekly Report Mutation Recovery **11/11** (50723694375); Weekly Report Contract **21/21** (50723694397); Progress Log Lifecycle PR **22/22** (50723694396); Project Controls Registry Recovery **9/9** (50723694338). All 6/6 associated workflows succeeded. The initial attempt exposed two stale test-only assertions; they were aligned and the final exact-head CI passed.

F85 is closed at source/mock level only. WP-SI07 remains ACTIVE / IN PROGRESS pending remaining non-digest mutation lifecycle and uncertain-outcome crosswalk, exact schema-v7 field/header reconciliation and consolidated source-level exit review. No live Apps Script/browser/Sheets/Drive/identity/email acceptance, schema/data change, merge, deployment, paid service or new branch.


## 2026-12-21 — SI07-F86 Escalations read-model and mutation workspace binding

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F86 — Escalations read model did not echo active Project scope and save/resolve callbacks could render a valid prior-workspace response in the newly selected Project | Medium | SOURCE-IMPLEMENTED / EXACT-HEAD VERIFIED | Read API now returns `activeProjectId`; read and mutation validators require the exact requested active scope. Save/resolve handlers capture and pass the initiating workspace and refuse to render after a Project switch. Portfolio mutation scope remains distinct from active read-model scope. No authorization, persistence, audit, rollback or status rule changed. |

Final exact tested source/test head: `980b31ef81e8f877e7d646145db5ae44f723b7bc`. API Dispatcher **157/157** (run 50724116486); Progress Log Lifecycle push **22/22** (50724116507); Weekly Report Contract **21/21** (50724123190); Project Controls Registry Recovery **9/9** (50724123182); Weekly Report Mutation Recovery **11/11** (50724123257); Progress Log Lifecycle PR **22/22** (50724123197). All 6/6 associated workflows succeeded. Initial test-only wording assertions were corrected before final exact-head verification.

F86 is closed at source/mock level only. WP-SI07 remains ACTIVE / IN PROGRESS pending remaining non-digest mutation lifecycle and uncertain-outcome crosswalk, exact schema-v7 field/header reconciliation and consolidated source-level exit review. No live Apps Script/browser/Sheets/Drive/identity/email acceptance, schema/data change, merge, deployment, paid service or new branch.


## 2026-12-21 — SI07-F87 WBS save callback Project isolation

| Finding | Severity | Disposition | Implementation / evidence |
|---|---|---|---|
| F87 — Delayed Module/Activity/Task save callbacks could show baseline messaging, reset the current form and refresh after the user switched Projects | Medium | SOURCE-IMPLEMENTED / EXACT-HEAD VERIFIED | All three WBS save handlers capture the initiating Project ID, validate the response against it, and verify the same Project remains active before baseline messaging, form reset or refresh. Stale confirmed/unconfirmed outcomes preserve the new Project form and do not refresh its view. No business-rule, backend, API or schema change. |

Exact tested source/test head: `5fdd5de464e2b55465ac398497bbf5b1ed9fd437`. API Dispatcher **158/158** (run 50724391975); Progress Log Lifecycle push **22/22** (50724391969); Progress Log Lifecycle PR **22/22** (50724396313); Weekly Report Contract **21/21** (50724396351); Project Controls Registry Recovery **9/9** (50724396415); Weekly Report Mutation Recovery **11/11** (50724396310). All 6/6 associated workflows succeeded.

F87 is closed at source/mock level only. WP-SI07 remains ACTIVE / IN PROGRESS pending remaining non-digest mutation lifecycle and uncertain-outcome crosswalk, exact schema-v7 field/header reconciliation and consolidated source-level exit review. No live Apps Script/browser/Sheets/Drive/identity/email acceptance, schema/data change, merge, deployment, paid service or new branch.


## SI07-F88 — WBS archive/restore callback Project isolation — CLOSED (2026-12-21)

A source trace found that `archiveWbsRecord_` submitted the active Project ID but compared the returned `projectId` against the currently selected Project at callback time. If the operator switched Projects while the archive/restore request was pending, a response for the original Project was rejected against the new Project; the handler also lacked an explicit guard preventing the stale callback from refreshing the newly selected Project's WBS view.

The bounded correction now captures and validates a nonblank initiating Project ID before prompting or dispatching, sends that exact Project ID to `apiSetWbsRecordArchived`, confirms the returned record type, record ID, Project ID and archived state against the captured request, and checks the active Project again before refreshing. A confirmed stale response is reported as a completed archive/restore in the original Project and does not refresh the new workspace. An unconfirmed stale response also avoids refreshing the new workspace. No server-side archive/restore, parent-child, permission, audit, roll-up or schema rule changed.

Regression coverage exercises both archive and restore with a delayed P1 response after switching to P2, verifies the exact request scope, and confirms no P2 refresh occurs. A separate test confirms no request is dispatched without an active Project.

**Exact tested source/test head:** `ff0e2d264ba95999629a3eff1c52e4bc005a8730` (source commit `a608be394bafdb985f813d297c8ed8b6b09ec019`; test commit `ff0e2d264ba95999629a3eff1c52e4bc005a8730`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **160/160 passed, 0 failed, 0 skipped** — run `50724775784` (F88 tests 159–160).
- Progress Log Lifecycle Governance push: **22/22** — run `50724775792`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50724781263`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50724781252`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50724781300`.
- Weekly Report Contract PR: **21/21** — run `50724781320`.

F88 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F89 — Project Controls Registry deletion workspace isolation — CLOSED (2026-12-21)

A source trace found that `deleteControlsRegistryRecord` submitted the selected Project and registry key but validated the response against mutable current workspace state. A delayed deletion callback could therefore reopen the old registry module and refresh the new Project/module after navigation. The transport-failure branch also reopened/refreshed the new workspace even when the write outcome could be uncertain.

The bounded correction now captures the initiating Project ID and registry key, requires both before dispatch, uses those captured values for the API call and exact typed response confirmation, and checks that both Project and registry module remain active before reopening or refreshing. Confirmed stale outcomes are reported against the original Project/registry without hijacking the current view. Unconfirmed stale and transport-failure/uncertain outcomes do not refresh the changed workspace; the operator is directed to inspect the original registry and Audit_Logs before retrying. Existing server permission, ownership, persistence, rollback, audit and partial-failure handling are unchanged.

Regression coverage verifies delayed successful deletion after switching Project, switching registry module within the same Project, and uncertain transport failure after workspace change. Existing Project Controls recovery assertions were updated to check the new captured-context behavior. The first exact-head CI attempts exposed only stale test assertions (one old negative comparison and one expected message phrase); these were corrected. No product-code rollback was required.

**Exact tested source/test head:** `53a7c4dcf8b6458f4a7e375cb1dc7483ed29e897` (source commit `163aa7bee27ad7be82b0448e22c278cc15fdbc37`; regression/test alignment commits `8f8d60619c7f7dd120dab9ee05f962324ded984f`, `5ecde6ca72aab4837b940b8464fe95a719a595a5`, `a248ae3a5f29b4a45597342467e54a0be9e46244`, `df1adbacbfb58e2eb5585ad2cd74f8d982fd15da`, `53a7c4dcf8b6458f4a7e375cb1dc7483ed29e897`).

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **162/162 passed, 0 failed, 0 skipped** — run `50725302161` (F89 tests 161–162).
- Progress Log Lifecycle Governance push: **22/22** — run `50725302150`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50725308189`.
- Project Controls Registry Mutation Recovery push: **9/9** — run `50725308185`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50725308180`.
- Weekly Report Contract PR: **21/21** — run `50725308205`.

F89 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.


## SI07-F90 — Team Workload deletion Project isolation — CLOSED (2026-12-21)

A source trace found that `deleteWorkloadAssignment` submitted the current Project ID but compared the returned Project ID against mutable selection state when the callback arrived. A delayed successful or uncertain deletion outcome could therefore reopen Team Workload and refresh a different Project's view, potentially obscuring the user's current context.

The bounded correction captures a nonblank initiating Project ID, uses it unchanged in the delete request and response identity check, and verifies that the same Project remains selected before reopening Team Workload or calling `refreshAll`. A confirmed stale outcome is reported as deleted in the original Project without refreshing the new Project. An unconfirmed or transport-failure/uncertain stale outcome preserves the current workspace and instructs the operator to inspect Team_Workload and Audit_Logs in the original Project before retrying. Backend authorization, ownership, persistence, rollback, audit and mutation semantics are unchanged.

Regression coverage verifies exact request Project identity, delayed successful response after switching from P1 to P2, and uncertain transport failure after the same switch. Both cases verify that the new Project is not reopened/refreshed.

**Exact tested source/test head:** `dbd975d8b770f94c4534f9759debc1697377a5e1` (source commit `9906ca0561ad89f5c852397d87bc43502b5c5339`; test commit `b2517ee246243bef1877ff9e9c368fa28acd71af`; final aligned assertion commit `dbd975d8b770f94c4534f9759debc1697377a5e1`). The first exact-head CI attempt identified only stale F09 test assertions expecting negative comparisons after the UI was correctly changed to positive typed confirmation; those assertions were aligned. No product-code rollback was required.

**Exact-head CI — 6/6 successful workflows:**
- API Dispatcher Contract Regression: **164/164 passed, 0 failed, 0 skipped** — run `50725613798` (F90 tests 163–164).
- Progress Log Lifecycle Governance push: **22/22** — run `50725613813`.
- Progress Log Lifecycle Governance PR: **22/22** — run `50725620590`.
- Project Controls Registry Mutation Recovery PR: **9/9** — run `50725620586`.
- Weekly Report Mutation Recovery PR: **11/11** — run `50725620589`.
- Weekly Report Contract PR: **21/21** — run `50725620691`.

F90 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining non-digest mutation lifecycle, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No schema/data change, merge, deployment, paid service or new branch.

## SI07-F91 — Procurement and Financial deletion callback isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Procurement and Financial delete handlers compared the response Project ID to mutable `APP_STATE.selectedProjectId`. A delayed callback could therefore misclassify an outcome after Project switching. A second context gap existed when the user changed between Procurement and Financial subtabs in the same Project.

Both handlers now capture a nonblank initiating Project ID and originating subtab before dispatch, use the captured Project ID in the API request and response identity check, and require the same Project + subtab before reopening or refreshing the module. A confirmed stale deletion is reported against the original Project without hijacking the current view. Unconfirmed, uncertain, or transport-failure outcomes preserve a changed workspace and direct inspection of the original Procurement/Financial records and `Audit_Logs` before retrying. Missing Project selection is rejected before dispatch. Backend permissions, ownership, persistence, rollback, audit and delete semantics are unchanged; no schema/data change.

Regression coverage exercises both Procurement and Financial: exact captured Project request, delayed confirmed deletion after switching Project, delayed confirmed deletion after switching subtab within the same Project, and uncertain transport failure after switching Project. The first CI attempt exposed one legacy source-regex assertion that still expected the previous negative comparison form; the assertion was updated to match the explicit positive confirmation contract. No product-code rollback was needed.

**Source commit:** `136d2063a5d5a95fe80b84a875a10e70ac004fcf`.  
**Exact tested source/test head:** `1995a7bf5a8d451f5e4e468ab3a13da5adf5b34b`.  
**Exact-head CI:** API Dispatcher **166/166**, 0 failed/skipped — run `50726650391`; Progress Log Lifecycle push **22/22** — run `50726650457`; Progress Log Lifecycle PR **22/22** — run `50726654331`; Project Controls Registry Recovery PR **9/9** — run `50726654352`; Weekly Report Mutation Recovery PR **11/11** — run `50726654384`; Weekly Report Contract PR **21/21** — run `50726654354`. All **6/6** associated workflows succeeded.

F91 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending the remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F92 — Procurement and Financial save callback isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Procurement and Financial form submit handlers previously sent the mutable selected Project ID and compared delayed save responses against the then-current selection. If the user switched Projects or subtabs while the request was pending, an old save could be confirmed against the wrong workspace and reopen/refresh that view.

Both handlers now capture a nonblank initiating Project ID and subtab before dispatch, use the captured Project ID in the API call and typed response confirmation, and verify that the original Project + subtab is still active before reopening or refreshing. Confirmed stale saves are reported as completed in the original Project without touching the current view. Unconfirmed and transport-failure outcomes instruct inspection of the original Procurement/Financial records and `Audit_Logs` before retrying; changed workspaces are not refreshed. Missing Project selection is rejected before dispatch. Backend permission, validation, persistence, rollback, audit, payload fields and schema remain unchanged.

Regression coverage verifies both save handlers against Project switching and same-Project subtab switching, exact request Project identity, response validation against the captured Project, and uncertain transport failure after switching Projects.

**Source commit:** `5527f595187fe13eae2f425bc56744076328366e`.  
**Exact tested source/test head:** `64479dc2462f89390af72de744cd8fa0c7f1430d`.  
**Exact-head CI:** API Dispatcher **168/168**, 0 failed/skipped — run `50727030755`; Progress Log Lifecycle push **22/22** — run `50727030763`; Progress Log Lifecycle PR **22/22** — run `50727035565`; Project Controls Registry Recovery PR **9/9** — run `50727035544`; Weekly Report Mutation Recovery PR **11/11** — run `50727035588`; Weekly Report Contract PR **21/21** — run `50727035541`. All **6/6** associated workflows succeeded.

F92 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F93 — WBS permanent-delete callback Project isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The WBS permanent-delete handler submitted the mutable selected Project ID and validated the delayed response against the then-current selection. A successful or uncertain response arriving after a Project switch could therefore be evaluated in the wrong workspace. The handler now captures and validates a nonblank initiating Project ID, sends that captured ID unchanged, and validates returned record ID, record type and Project identity against the original request. It reloads the hierarchy only while the initiating Project remains selected. A confirmed stale deletion is reported against the original Project without refreshing the new Project; an unconfirmed or transport-failure outcome preserves the changed workspace and instructs inspection of the original WBS hierarchy and `Audit_Logs` before retrying. Missing Project selection is rejected before prompting or dispatch. Backend authorization, child/dependency guards, persistence, rollback and audit semantics are unchanged.

Regression coverage verifies exact request Project, delayed confirmed deletion after switching Projects, uncertain transport failure after switching, and no dispatch when no Project is selected. The first CI attempt exposed a stale F09 source assertion expecting the old negative comparison form for Project Controls Registry identity. That assertion was corrected to the existing positive identity match; no product-code rollback was needed.

**Source commit:** `3a64b56f9d8f4265be72103f3d9617d92199552c`.  
**Exact tested source/test head:** `313ede51325a83140cf7b970818a55b3b7461e67`.  
**Exact-head CI:** API Dispatcher **171/171**, 0 failed/skipped — run `50727434843`; Progress Log Lifecycle push **22/22** — run `50727434819`. Both associated workflows succeeded.

F93 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle, exact schema-v7 crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F94 — Progress Log save/review workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Progress Log save and review handlers previously used the mutable selected Project ID when dispatching and/or validating delayed responses. A user changing Project or switching between Logs and Weekly Reports while a request was pending could receive a response in the wrong workspace. Both handlers now capture a nonblank initiating Project ID and the active Progress/Weekly subtab before dispatch, send the captured Project ID, validate returned log identity/scope against it, and gate module reopening/refresh on the original Project + subtab still being active. Confirmed stale outcomes are reported against the original Project without touching the current workspace. Unconfirmed and transport-failure outcomes preserve a changed workspace and direct inspection of Progress_Logs, schedule progress and Audit_Logs before retrying. Existing approval/cancellation semantics and backend approval/application/rollback behavior remain unchanged.

Regression coverage verifies exact captured Project request, delayed save after Project switch, delayed review after same-Project subtab switch, and uncertain review failure after Project switch. Existing cancellation behavior remains covered.

## SI07-F95 — Weekly Report save/delete/void workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Weekly Report save, Draft deletion and submitted-report void handlers now capture a nonblank initiating Project ID and active Weekly Reports subtab before dispatch. Save response confirmation and typed DELETED/VOIDED response checks compare against the captured Project and record identity/status. Module reopening occurs only if the initiating Project + subtab remains active. Confirmed stale outcomes are reported against the original Project without refreshing the current view; unconfirmed or transport-failure outcomes identify the original Weekly_Reports and Audit_Logs records to inspect before retrying and preserve a changed workspace. Void reason requirement, historical retention, backend permission, persistence and audit semantics are unchanged. No schema change.

Regression coverage verifies delayed save after subtab switch, Draft delete and submitted-report void after Project switch, and uncertain Draft-delete failure after Project switch.

**Exact tested source/test head:** `54e32adea9ef2124d60a70c4294a7bf3c2514d22`.  
**Exact-head CI:** API Dispatcher **177/177**, 0 failed/skipped — run `50728500651`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728500689`. Both associated workflows succeeded.

F94–F95 are closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation workflows, exact schema-v7 field crosswalk and consolidated source-level exit review. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F96 — Module, Activity and Task save uncertain-outcome reconciliation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Module, Activity and Task save handlers already captured the initiating Project for their success-response identity checks, but they lacked a fail-closed guard when no Project was selected and treated transport failures as ordinary errors. A transport failure can occur after persistence, so the outcome may be unknown. All three handlers now reject a missing Project before dispatch. On RPC failure they restore the form button state, identify the original Project and WBS hierarchy/Audit_Logs as the reconciliation source, and refresh the WBS only if the original Project remains selected. If the user switched Projects, the current WBS view is not refreshed. Existing payload fields, typed response checks, baseline revision messaging, reset behavior, backend validation and mutation semantics are unchanged.

Regression coverage exercises all three handlers for uncertain transport failure after switching P1→P2, confirms no refresh of the new Project, checks original Project/Audit_Logs guidance, and verifies no API write is dispatched without a selected Project.

**Exact tested source/test head:** `64024fad4a6cfe0e5d0ad24daf4fd12774ca0360`.  
**Exact-head CI:** API Dispatcher **179/179**, 0 failed/skipped — run `50728779404`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728779322`. Both associated workflows succeeded.

F96 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F97 — WBS archive/restore uncertain-outcome reconciliation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

WBS archive/restore already captured and validated the initiating Project for successful callbacks, but its transport-failure callback only displayed a generic error. Because an archive or restore may persist before a transport failure is surfaced, the outcome can be unknown. The failure path now identifies the original Project and record, instructs inspection of the WBS hierarchy and `Audit_Logs` before retrying, and reloads the hierarchy only when the initiating Project remains selected. If the user switched Projects, the current WBS view is left untouched. Existing typed response checks, archive/restore permissions, reason capture, persistence and audit semantics are unchanged.

Regression coverage verifies both archive and restore transport failures after switching Project P1→P2, exact captured Project request, no refresh of the new Project, and reconciliation guidance.

**Exact tested source/test head:** `2f0b69d04b4c2b2af7e45a35c31cbc428a48dc9a`.  
**Exact-head CI:** API Dispatcher **180/180**, 0 failed/skipped — run `50728970954`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50728970972`. Both associated workflows succeeded.

F97 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F98 — Controls Registry and Team Workload save workspace isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Controls Registry and Team Workload save handlers previously dispatched the mutable selected Project ID and could reopen/refresh the currently selected workspace after a delayed or uncertain response. Controls Registry also read the active registry key from mutable state after dispatch. Both handlers now capture a nonblank initiating Project ID; the registry handler additionally captures and validates its registry key. The captured values are used for API dispatch and typed response scope validation. A delayed response only reopens/refreshes the original workspace while the original Project (and registry key for Controls Registry) remains active. Confirmed stale outcomes are reported against the original workspace without refreshing the current view. Partial/uncertain responses and transport failures direct inspection of the original registry or Team_Workload plus Audit_Logs before retrying. Missing Project or registry context is rejected before dispatch. Backend locking, permissions, ownership, validation, persistence, rollback, audit and payload contracts remain unchanged.

Regression coverage verifies exact captured request scope, delayed Controls Registry response after registry-key change, Team Workload transport failure after Project switch, and missing-Project fail-closed behavior.

**Exact tested source/test head:** `12c50f79f2570bd504fec162a6fbe7716720d99d`.  
**Exact-head CI:** API Dispatcher **183/183**, 0 failed/skipped — run `50729311699`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729311676`. Both associated workflows succeeded.

F98 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F99 — Gantt quick-edit Project isolation and uncertain-outcome handling — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

The Gantt quick-edit handler previously compared a delayed response to mutable `APP_STATE.selectedProjectId`, passed that mutable Project ID to the leaf-Activity API, and displayed only a generic error for transport failures. It now requires a selected Project before dispatch, captures the initiating Project ID, passes that captured ID to the leaf-Activity update, and validates the returned Activity identity, Project and roll-up against the captured request. A confirmed response arriving after a Project switch is reported against the original Project without closing the current modal or refreshing the new Project. Unconfirmed and transport-failure outcomes preserve the changed workspace and direct inspection of the original schedule and `Audit_Logs` before retrying. Existing measured-progress restrictions, payload fields, backend authorization, update and roll-up behavior remain unchanged.

Regression coverage exercises both leaf-Activity and Task Gantt edit paths after Project switching, exact captured Project for the leaf-Activity API, response scope validation, and uncertain transport failure with no refresh of the switched Project.

**Exact tested source/test head:** `891da5c23993bbe3c11642f38fd3caba761dc941`.  
**Exact-head CI:** API Dispatcher **185/185**, 0 failed/skipped — run `50729600114`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729600125`. Both associated workflows succeeded.

F99 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.

## SI07-F100 — Baseline capture and weighted-progress recalculation Project isolation — CLOSED (2026-12-21)

**Disposition:** Implemented and exact-head source/mock CI verified; closed at source level only.

Baseline capture previously dispatched and validated against mutable `APP_STATE.selectedProjectId`, and its transport-failure path did not reconcile a potentially persisted baseline. It now requires a selected Project, captures the initiating Project ID, validates the returned Baseline_ID and Project_ID against that request, and only refreshes the Gantt/Baseline view while the original Project remains active. Confirmed stale capture is reported against the original Project without refreshing the current view; uncertain or transport-failure outcomes direct inspection of `Project_Baselines` and `Audit_Logs` before retrying.

Weighted-progress recalculation already captured Project identity and guarded rendering after Project switching. Its transport-failure path now explicitly treats the outcome as potentially unknown, directs inspection of the Project progress summary, baseline history and `Audit_Logs`, and refreshes only while the initiating Project remains active. Existing calculation method, API payload, baseline revision and roll-up semantics remain unchanged.

Regression coverage verifies delayed baseline confirmation after Project switch and uncertain weighted-progress transport failure after Project switch. Existing weighted-progress stale-success regression remains in place.

**Exact tested source/test head:** `109dbdbb37274c6291fc8c1a46c2e471d2e5cf13`.  
**Exact-head CI:** API Dispatcher **187/187**, 0 failed/skipped — run `50729921811`; Progress Log Lifecycle **22/22**, 0 failed/skipped — run `50729921762`. Both associated workflows succeeded.

F100 is closed at source/mock level only. Live Apps Script, browser, Google Sheets, Drive, identity and production acceptance remain reserved for the user's final validation. WP-SI07 remains active pending remaining mutation lifecycle review, exact schema-v7 field crosswalk and consolidated source-level exit assessment. PR #109 remains Draft/open/unmerged; main untouched. No merge, deployment, paid service, new branch or live data operation.


## SI07-F112 — Project creation shared-mutation-lock gap — CLOSED (2026-12-22)

The public `apiCreateProject(payload)` previously executed generated-ID allocation and the Project / creator-assignment / primary-audit write sequence without the shared Apps Script script lock. It now delegates through `withWbsExecutionMutationLock_` to `apiCreateProjectLocked_(payload)`; the existing validation, write ordering, partial-failure reconciliation and response contract are unchanged. This serializes Project creation with other mutations using the same script lock. It does not provide atomicity, rollback or exactly-once guarantees.

A focused regression verifies lock acquisition/release and nested lock ownership. Source-inspection tests now target the locked implementation for its existing validation and write-order guarantees. Exact tested head `33dc235d1208b26df4bcd2225119eb9455a7ff6e`: Project Progress suite **38/38**, WP-SI01 consolidated suite **307/307**, and **7/7** associated push/PR workflows successful with zero failures/skips (runs 50841890577, 50841890689, 50841890731, 50841903305, 50841903316, 50841903393, 50841903809).

F112 is CLOSED at source/mock level only. Live concurrent-user and Google Sheets persistence verification remains for the user's final validation. No schema, permission, API payload, UI or business-rule change.


## SI07-F113 — Scheduled Digest Trigger configuration mutation serialization — CLOSED (2026-12-22)

The scheduled Digest Trigger save workflow previously created a replacement trigger, persisted Script Properties, cleaned older triggers and wrote audit history without the shared Apps Script script lock. It now delegates from public `apiSaveDigestTriggerConfig` through `withWbsExecutionMutationLock_` to `apiSaveDigestTriggerConfigLocked_`. Existing validation, replacement-first sequence, UID-based dispatch authority, cleanup and failure semantics remain unchanged. The shared lock prevents concurrent administrator configuration saves from interleaving; no transactionality or exactly-once email-delivery guarantee is claimed.

Existing behavior tests now target the locked implementation; a new wrapper regression verifies lock coverage. F15 source assertion was updated to inspect the locked implementation. Exact tested head `b33d48f4fe1e7d299c3d75bcafe4fde6adfc07c8`: API Dispatcher Contract **209/209**, Progress Log Lifecycle **22/22**, and **6/6** associated push/PR workflows succeeded with zero failures/skips (runs 50842462282, 50842462245, 50842473307, 50842473309, 50842473321, 50842473350).

F113 is CLOSED at source/mock level only. Live trigger/Properties/cleanup/scheduled execution/email verification remains for the user's final validation. No schema, permission, payload or UI change.
