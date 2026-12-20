# WP-SI06 — UI/UX, Database & System-Wide Conformance Audit

**Status:** IN PROGRESS — AUDIT / DISCOVERY ONLY  
**Date:** 2026-12-20  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Programme:** Final package of the fixed six-package Structural Integrity & Project Controls milestone  
**Predecessor:** WP-SI05 formally closed at source-development level by owner approval on 2026-12-20  
**Current PR:** #109 — Draft / Open / Unmerged  
**Scope boundary:** This kickoff records source/document/test inventory and inherited conformance questions. No application source, schema, headers, historical records, live data, deployment or runtime configuration was changed.

## 1. Purpose and governing rule

WP-SI06 is the final conformance and handoff package. It must reconcile the approved user-facing UX/UI work, source architecture, database schema and relationships, authorization, project controls, progress/schedule calculations, reporting, data transfer, audit/recovery, regression evidence and known residual risks into one traceable system-wide conformance matrix.

This is a conformance audit, not a redesign or feature-development phase. Do not reopen completed WP-UX01–WP-UX06 or WP-SI01–WP-SI05 merely for cosmetic preference. Reopen only when a concrete material defect or contradictory source contract is evidenced. No new feature, new schema field, header change, migration, historical rewrite, permission change, destructive operation, deployment, merge or paid dependency is authorized by this audit kickoff. Any proposed change requires source evidence, full consumer/compatibility impact analysis, a test plan and separate owner approval before implementation.

## 2. Binding programme invariants

- Preserve hierarchy **Project → Module → Activity → Task**, including the supported direct Module→Task compatibility path.
- Preserve Activity-leaf execution when an Activity has no Tasks; when Tasks exist, Activity progress is derived from its Tasks.
- Preserve existing IDs, physical headers/order, stored records, historical evidence, API contracts, role/permission boundaries, approved progress measurement/roll-up rules and schedule/baseline semantics.
- Google Sheets remains the configured store; Apps Script server APIs remain responsible for validation, authorization and controlled mutations.
- Current effective WBS progress remains distinct from historical Progress Logs and Weekly Report snapshots.
- Preserve zero-cost-only tooling and the single branch `pms-modernization/workspace-actions-and-compact-forms`; keep PR #109 Draft/open/unmerged and `main` untouched.
- No live Sheets/Drive, browser, Apps Script runtime, identity/role, trigger/email or production test may be represented as passed unless actually performed under a separately authorized acceptance session.

## 3. Initial source and artifact inventory

Repository tree at kickoff contains 116 paths. The principal application sources reviewed by metadata and targeted content inspection are:

| Area | Source/artifact | Static inventory |
|---|---|---|
| Main server/API and business rules | `Code.gs` | 10,812 lines; ~558 KB |
| Persistence, normalization and roll-ups | `Database.gs` | 1,324 lines; ~63.5 KB |
| Ordered schema manifest | `DatabaseSchema.gs` | 169 lines; ~13.1 KB |
| Authorization and identity | `Security.gs` | 659 lines; ~38.9 KB |
| Progress measurement contract | `ProgressMeasurement.gs` | 316 lines; ~18.7 KB |
| Main application UI | `index.html` | 9,546 lines; ~590 KB |
| Public presentation surface | `Presentation.html` | 198 lines; ~14.7 KB |
| UX source-level record | `UX_UI_MODERNIZATION.md` | Six approved WP-UX packages recorded Done at source-level scope |
| Database/source contracts | WP-SI01 crosswalk; WP-SI02 field and relationship matrices | 28 application-owned tables; historical schema-v2 inventories must be reconciled with later schema-v5 records |
| SI03/SI04 calculation and schedule contracts | rule matrices, consumer parity audits and exit audits | Source-level closures; operational acceptance excluded |
| SI05 evidence/reporting contract | progress-reporting audit and exit audit | F01–F15 resolved/verified or bounded; owner-approved source-level closure |

Line counts and file sizes are static complexity indicators only. They are not performance measurements, code-quality scores or evidence of a defect by themselves.

## 4. Conformance domains and first-pass status

| Domain | Existing evidence | Initial WP-SI06 disposition / work remaining |
|---|---|---|
| Product hierarchy and execution | SI02 relationship matrix; WBS leaf regression; SI03/SI04 contracts | **Source contract established.** Verify that every UI/API/report/export consumer uses Project → Module → Activity → Task and preserves direct Module→Task compatibility. |
| UX design system and responsive layout | UX_UI_MODERNIZATION.md WP-UX01 | **Source-level complete.** Browser/theme/responsive/device rendering remains untested. Do not reopen without a material source defect. |
| Navigation and workspace context | WP-UX02 record and source assertions | **Source-level complete.** Role-change runtime, mobile drawer and keyboard acceptance remain untested. |
| Forms, dialogs and focus behavior | WP-UX03 inventory: 13 forms and 15 independent dialog surfaces, plus generated Project forms | **Source-level complete.** Real DOM IDs, focus trap/return, Escape, nested dialog, keyboard and assistive-technology behavior require browser acceptance. |
| Dashboards, charts and tables | WP-UX04 record | **Source-level complete.** Real Chart.js/Gantt rendering, narrow viewport, horizontal keyboard scrolling and screen-reader behavior remain untested. |
| Validation, notifications and accessibility | WP-UX05 record | **Source-level complete with known acceptance risks.** Review current source for material gaps; prior documentation explicitly retains Users & Permissions operational defects for final retest. Do not infer current live status from historical reports. |
| Frontend maintainability/performance | WP-UX06 record | **Bounded source-level review complete.** No measured Lighthouse, network, browser or Apps Script performance evidence exists; do not claim speed gains. |
| Database schema | DatabaseSchema.gs; schema-v5 regression record | **Manifest/test evidence exists.** Reconcile current schema-v5 count (28 tabs / 435 headers per SI05 record) against older schema-v2 artifacts (28 / 421) and sample workbook (27 shared / 408). These are versioned inventories, not automatically a mismatch; identify the current authoritative schema version and exact migration/compatibility mapping. No physical sheet changes. |
| Data relationships and compatibility | WP-SI02 relationship matrix and field contracts | **Source matrix exists.** Revalidate only material cross-consumer uncertainties: Project_Assignments paired-field precedence, legacy Users assignment fallback, Activity predecessor metadata versus canonical Task dependencies, historical/compatibility fields, and direct Module→Task. No coercion or cleanup. |
| Authentication, authorization and project scope | Security.gs; composite permission and scoped export tests | **Source-level controls exist.** Live Google identity, role changes, session behavior and real account/project assignment remain untested. |
| Progress measurement and roll-up | ProgressMeasurement.gs; SI04 calculation/rule/consumer audits | **Source-level contract closed.** Confirm all read/write consumers remain aligned; preserve method-specific quantity/duration/manual weighting, approved weight basis, unavailable state and Activity-leaf rules. |
| Schedule, Gantt and baselines | SI03 schedule matrix and SI04 baseline/change audit | **Source-level contract closed.** Gantt visual interaction, real schedule data, runtime timezone and operational baseline rehearsal remain untested. |
| Progress Logs and Weekly Reports | SI05 audit and exit gate | **Source-level closed.** Preserve evidence/review/application distinction, immutable attribution, ISO week, snapshot provenance and deterministic duplicate handling. |
| Financial, procurement, risk and workload | SI01/SI02 field contracts and SI02 defect register | **Source contract partly bounded.** Recheck canonical/legacy mapping, null-vs-zero availability, assignment and WBS references, output encoding and unsupported-field fail-closed behavior. Do not infer semantic equivalence from similar field names. |
| Import/export/backup/restore | SI01/SI02 transfer audits; preflight/recovery and schema tests | **Source-level safeguards exist.** Import remains sequential/non-atomic with uncertain-state handling. No import, restore, Start Fresh or destructive rehearsal is authorized. Inspect recovery claims and ensure UI warning matches server behavior. |
| Audit trail and uncertain outcomes | mutation recovery crosswalk; SI03/SI04/SI05 recovery tests | **Source-level patterns exist with bounded limits.** Check that no blind retry/speculative compensation is presented; distinguish persisted, failed and uncertain states and best-effort secondary audit limitations. |
| Public/client presentation | Presentation.html; sanitization/security records | **Source-level security controls exist.** No token/browser/public deployment acceptance has been performed. |
| Automated regression and documentation | `tests/`, `.github/workflows/`, roadmap, status, handoff | **Source/mock CI evidence exists.** Build one final cross-package traceability matrix and detect stale historical status statements without erasing the audit trail. |

## 5. Existing regression inventory

The repository contains focused tests for schema/import, ancillary table integrity, audit redaction, presentation generation/public sanitization, composite permissions, dependency/archive reconciliation, PMO snapshot scope/digest dispatch, Progress Log lifecycle, progress measurement, reporting security, WBS permissions/consumer parity/leaf behavior, project progress integrity, schedule-risk schema, scoped CSV, Start Fresh recovery, team workload validation, user-admin mutation integrity, Weekly Report contract and mutation recovery.

The latest four relevant PR-head checks completed successfully on 2026-12-20:
- Weekly Report Contract — run 50580734792.
- Weekly Report Mutation Recovery — run 50580734784.
- Progress Log Lifecycle — run 50580734791.
- Progress Log Lifecycle — run 50580729967.

These are zero-cost GitHub Actions Node/source/mock checks. They do not constitute Apps Script runtime, browser, live Sheets/Drive, Google identity/role, trigger/email, mobile or production acceptance. WP-SI06 must map every critical domain to its actual test(s), workflow(s), tested source SHA and any uncovered paths; a test filename alone is not proof of full coverage.

## 6. Known residual risks carried into WP-SI06

1. Apps Script runtime/deployment execution, browser rendering, keyboard/assistive-technology acceptance, physical mobile-device behavior and real Chart.js/Gantt behavior have not been performed.
2. Live Google Sheets/Drive persistence, actual headers/rows, import/restore and production-like recovery have not been tested.
3. Google identity, account roles, project assignments and live permission changes have not been operationally accepted.
4. Triggers, notifications, email delivery and public/client presentation deployment have not been operationally accepted.
5. Legacy/compatibility semantics and some paired assignment/predecessor fields remain bounded by source evidence; do not silently normalize or delete them.
6. Import and several multi-step mutations have non-atomic or best-effort audit boundaries; uncertain outcomes require inspection, not blind retry.
7. Historical records with absent provenance remain unknown; do not invent or backfill provenance.
8. Performance claims remain unmeasured; source line counts and static inventories are not benchmarks.
9. Prior live Users & Permissions issues must be retested during a separately authorized user acceptance session; this audit does not assert they are fixed or currently reproducible.

## 7. WP-SI06 audit sequence

1. Reconcile current authoritative programme statuses across ROADMAP.md, DEVELOPMENT_STATUS.md, SESSION_HANDOFF.md, UX_UI_MODERNIZATION.md and all six SI exit audits. Preserve historical notes but label superseded instructions.
2. Build a source-to-contract-to-consumer matrix for every major API/UI/report/export/transfer surface. Record source file/function, data owner, reader/writer, permission gate, validation, persistence/transaction behavior, error/uncertain-state behavior and test evidence.
3. Reconcile schema-v5 manifest and tests against prior schema-v2 field/relationship matrices; identify additions/compatibility adapters without changing physical data.
4. Cross-check hierarchy, progress, schedule, baseline, financial/procurement, reporting and presentation consumers against their approved contracts.
5. Audit security/output boundaries: authorization, project scope, HTML/CSV escaping, public presentation sanitization, sensitive audit data, and no-data versus unavailable-data states.
6. Audit import/export/backup/restore and uncertain mutation paths against the current UI warnings and documented non-atomic behavior. No destructive execution.
7. Produce a severity-ranked conformance register: Conformant, Conformant with limitation, Uncertain, or Non-conformant. Every finding needs exact source evidence, affected consumers, risk, regression gap and a proposed disposition. No code changes until the matrix demonstrates a material defect and the owner approves a bounded remediation.
8. Run the relevant zero-cost source/mock regression suites after any approved remediation; record exact tested source/test commit SHAs and workflow run IDs.
9. Prepare final programme conformance summary, residual-risk register, frozen scope and user-led operational acceptance checklist. WP-SI06 cannot claim production readiness.

## 8. Immediate next task

Complete Step 1 and Step 2: reconcile current documentation/status and build the first source-to-contract-to-consumer map from the current branch. Prior documents contain historical snapshots and occasional superseded status lines; use their latest dated authoritative section and exact source/test evidence rather than blindly treating every historical paragraph as current.

**No application source, schema, physical sheet header, historical record or live data has been changed by this kickoff.**


## 9. First source-to-contract-to-consumer findings — 2026-12-20

### 9.1 Private API dispatcher allowlist parity — SI06-F01

**Severity:** High — functional availability / integration  
**Disposition:** Confirmed source-level mismatch; remediation proposed, not yet approved or implemented.

Evidence:
- `index.html` blob `b7639ee8bcfbbba1a1edebdbe3f1a7bac458c10b` defines `PMS_SERVER_RUN`, a Proxy adapter that sends application calls to `apiDispatch(prop, args, token)` (around lines 895–909). This is the normal dashboard RPC path.
- `Security.gs` blob `5148805b14133cbabb9cbe1e7800676fea49f784` defines a 66-entry `PMS_API_ALLOWLIST_` (line 517). `apiDispatch` rejects any non-login/logout method not present in this list.
- A source comparison found 68 distinct API methods invoked by `index.html` (excluding the dispatcher itself); five called methods are absent from the allowlist:
  1. `apiUpdateLeafActivityProgress` — UI call at index.html line 3122; server definition Code.gs line 1806.
  2. `apiVoidWeeklyReport` — UI call at index.html line 5025; server definition Code.gs line 5254.
  3. `apiExportPhase10ReconciliationReport` — UI call at index.html line 5649; server definition Code.gs line 5809.
  4. `apiPreviewDatabaseRestoreFromGoogleSheet` — UI call at index.html line 6635; server definition Code.gs line 10629.
  5. `apiRestoreDatabaseFromGoogleSheet` — UI call at index.html line 6632; server definition Code.gs line 10639.
- The dispatcher therefore returns “API method is not available” for these calls through the standard UI RPC path. The affected UI flows are Activity-leaf progress save, Weekly Report void, Phase 10 reconciliation CSV export, and both stages of full database restore.
- Source inspection confirms each affected server function has its own operation-level authorization: privileged WBS role for leaf Activity progress, Weekly_Reports delete permission for void, Procurement and Financial view permissions for reconciliation export, and Administrator-only database transfer guard for restore preview/execution. No authorization bypass is established by this mismatch; the confirmed effect is that the normal UI dispatcher blocks the calls.
- Existing tests cover leaf Activity logic, Weekly Report void behavior and database restore behavior, but the inspected focused tests do not assert parity between all UI-dispatched API names and the allowlist. The existing checks can therefore pass while these UI paths remain unreachable.

**Proposed bounded correction:** add exactly these five UI-invoked endpoints to `PMS_API_ALLOWLIST_`, after verifying their existing server authorization remains intact; add a static parity regression that extracts `PMS_SERVER_RUN` UI API calls and fails when any are missing from the allowlist (with explicit documented exceptions for login/logout and the separately tokenized public presentation route). Add/extend dispatcher tests for allowed invocation and rejected unknown methods. Do not add unused/legacy APIs merely because they are declared in Code.gs.

### 9.2 Database transfer UI schema disclosure — SI06-F02

**Severity:** Medium — user-facing contract accuracy  
**Disposition:** Confirmed stale static copy; remediation proposed, not yet approved or implemented.

- Current `DatabaseSchema.gs` blob `39b72dd07cbc8639585f2421be6aa22106eaa72a` declares schema version 5.
- SI05's schema-v5 regression record documents 28 application-owned tabs / 435 ordered headers.
- `index.html` line 6635 still describes the restore as “schema-v2 / 421 ordered fields.” The actual restore preflight/confirmation response is dynamic, but the static explanatory paragraph is stale and may mislead an Administrator.
- Older WP-SI02 v2 inventories (28 / 421 and sample workbook 27 shared / 408) are historical/versioned evidence; they must remain in the audit trail and must not be rewritten as if they were schema-v5 results.

**Proposed bounded correction:** update only the static Database Transfer explanatory copy to identify the current schema-v5 baseline and the dynamic preflight as the authoritative table/header count. Keep the source/destination validation and restore semantics unchanged.

### 9.3 Blank-template action is intentionally gated but appears available — SI06-F03

**Severity:** Medium — workflow clarity  
**Disposition:** Confirmed UI/server availability mismatch; intentional server safeguard must remain.

- `DatabaseSchema.gs` sets `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false` while field/API contract differences remain unresolved.
- `Code.gs` `apiCreateDatabaseTemplateCopy` (around line 9887) rejects the request before creating a spreadsheet while this gate is false.
- `index.html` still presents an enabled “Create Blank Template” action and describes the operation as available; the server returns an explanatory error only after the user clicks it.

**Proposed bounded correction:** preserve the server-side gate; change the UI to show the template action as unavailable/paused with the same reason, or otherwise prevent an actionable click while the gate is false. Do not set the schema readiness flag to true or generate a template as part of this correction.

### 9.4 Deliberate exceptions and scope boundaries

- `apiGetPublishedClientDeckByToken` is a separate public, tokenized presentation retrieval path in `Presentation.html`; it is intentionally outside the private dashboard dispatcher and has public-payload sanitization. Do not add it to the private API allowlist.
- `apiPreviewDatabaseImportFromGoogleSheet` is a legacy alias and was not found as a current `index.html` caller. Do not add it merely because its declaration is public.
- `apiCreateDatabaseTemplateCopy` is allowlisted but intentionally disabled by the schema-readiness flag; its UI availability, not its server gate, is the finding.
- No source code, API allowlist, UI behavior, database schema, physical header or data was changed during this inspection.

### 9.5 Source/API inventory snapshot

| File | Blob at inspection | Static count / responsibility |
|---|---|---|
| `Code.gs` | `920e9d7ecad62401cbf28d5d55b0fbabbf8207fd` | 10,812 lines; 236 function declarations; 92 `api*` declarations including locked/internal helpers; `doGet` routing and application API implementations |
| `Security.gs` | `5148805b14133cbabb9cbe1e7800676fea49f784` | 659 lines; authentication/session context, role ceiling, page/module/project authorization, 66-name dispatcher allowlist and audit redaction |
| `Database.gs` | `be8dbefac85ecdf0a993c59350a2890528294056` | 1,324 lines; 31 function declarations; spreadsheet persistence/cache, ID, WBS parent validation, roll-up and schedule helpers |
| `DatabaseSchema.gs` | `39b72dd07cbc8639585f2421be6aa22106eaa72a` | 169 lines; schema version 5 ordered header manifest |
| `ProgressMeasurement.gs` | `4aa13498bcc8b6a65d2e4a49a050cfdd85435b13` | 316 lines; pure measurement/roll-up validation and schema compatibility helpers |
| `index.html` | `b7639ee8bcfbbba1a1edebdbe3f1a7bac458c10b` | 9,546 lines; dashboard UI and authenticated dispatcher proxy |
| `Presentation.html` | `ecc74e4ac5077826b04035fa630c73cd641a622d` | 198 lines; separate tokenized public presentation client |

**Current source audit result:** three concrete conformance findings are recorded (one High, two Medium). They are proposed source-level corrections, not yet approved or implemented. The wider SI06 conformance inventory remains open.


## 10. Programme status reconciliation — 2026-12-20

The current authoritative closure evidence was checked against the latest dated sections of the programme roadmap, development status, session handoff and individual exit artifacts.

| Work package | Current disposition | Authority / interpretation |
|---|---|---|
| WP-SI01 | **Closed — source-level exit** | `WP-SI01_EXIT_GATE_AUDIT.md` records the source-level exit decision. Operational acceptance remains separate. |
| WP-SI02 | **Closed — source/mock level** | Section 11 of `WP-SI02_EXIT_GATE_AUDIT.md` records the owner-approved closure dated 2026-12-19. Earlier sections saying In Progress or awaiting external workbook evidence are historical and superseded by the later D17/D18 completion and closure decision. |
| WP-SI03 | **Closed — source-level; operational validation outstanding** | `WP-SI03_EXIT_GATE_AUDIT.md` records the owner-approved conditional closure dated 2026-12-20. |
| WP-SI04 | **Closed — source-development level** | Final owner decision in `WP-SI04_EXIT_GATE_AUDIT.md` records closure dated 2026-12-20. Earlier paragraphs that still say WP-SI04 remains open are historical checkpoints and superseded by the final decision. |
| WP-SI05 | **Closed — source-development level** | `WP-SI05_EXIT_GATE_AUDIT.md` records owner-approved closure dated 2026-12-20. |
| WP-SI06 | **In Progress — audit/discovery only** | Current final fixed package. No application code/schema correction is authorized by the audit kickoff; the three findings in Section 9 remain pending owner disposition. |
| WP-UX01–WP-UX06 | **Done — source-level scope** | `UX_UI_MODERNIZATION.md` summary and final WP-UX06 closure record all six approved UX packages as source-level complete. Earlier In Progress entries in that document are chronological work notes, not current status. Browser/device/assistive-technology/runtime acceptance remains deferred. |

### 10.1 Status-document interpretation

- `ROADMAP.md` and `DEVELOPMENT_STATUS.md` contain many chronological checkpoints. Older “blocked”, “in progress”, and “pending” statements must be interpreted in date/order context and not treated as current when a later explicit closure decision exists.
- The latest roadmap and development-status entries identify WP-SI06 as the active package and preserve the three pending findings. The session handoff is consistent with WP-SI06 audit/discovery as the next action.
- PR #109 is currently **Open / Draft / Unmerged**, on `pms-modernization/workspace-actions-and-compact-forms`. Its GitHub title still says “WP-SI04 — Progress Measurement & Calculation Governance”, a historical label that does not reflect the current active WP-SI06 scope. No PR metadata change was made during this audit checkpoint; do not use that title as the authority for current package status.
- The active PR head at this check is `c7683cc285e3649d43912f2428ee10b730cd6386`. `main` remains the base branch and was not modified.

### 10.2 Operational boundary

All closures above are limited to their documented source/mock or source-development criteria. Apps Script runtime, browser and device behavior, live Sheets/Drive persistence, Google identity/roles, triggers/email, and production acceptance remain outstanding wherever identified by the package exit audits. This status reconciliation does not convert any of those limitations into passed tests and does not authorize deployment, merge, live data changes or paid services.


## 11. Database transfer and schema-compatibility trace — 2026-12-20

### 11.1 Current schema and restore path

- DatabaseSchema.gs declares schema version **5** and is the current ordered-header manifest. Its source comment distinguishes the application-owned manifest from workbook-only tabs and optional lazy-created application tabs.
- Code.gs apiPreviewDatabaseRestoreFromGoogleSheet builds a read-only preflight against the current schema-v5 destination and checks the complete 28-tab application-owned restore scope. Missing required application tabs and destination ordered-header mismatches block preflight.
- The restore path does not treat every older workbook as interchangeable. It accepts exact versioned header layouts and maps only documented additive compatibility cases; mixed/incompatible versioned source layouts are rejected.
- apiRestoreDatabaseFromGoogleSheet follows the preflight path and carries the source-schema mapping plan into the controlled restore. The source documents sequential/non-atomic behavior and uncertain-outcome handling; this audit does not execute restore or claim atomicity.

### 11.2 Compatibility map observed in source and tests

| Source layout | Mapping behavior | Evidence / limitation |
|---|---|---|
| Schema v5 | Exact current ordered headers | Current schema manifest and restore preflight compare source/destination header count and order. |
| Schema v4 | Weekly_Reports receives blank Snapshot_Source and Snapshot_As_Of fields when the exact v4 Weekly Report header sequence matches. | Historical provenance remains unknown; it is not inferred or backfilled. |
| Schema v3 | Exact v3 Weekly_Reports layout maps additively through the v4 shape, then to v5; retention fields and provenance fields are left blank/defaulted under documented legacy semantics. | Legacy Weekly Reports default to Submitted; unknown provenance remains unknown. |
| Schema v2 | Exact v2 progress/measurement and Weekly Report layouts map additively to the v4 shape, then to v5. | Post-v2 values and snapshot provenance are blank; historical report state is not silently reclassified as Draft. |
| Mixed/inexact versions | Rejected during preflight. | Regression covers mixed schema-v2 and schema-v4 versioned tabs; unrecognized header order/count fails closed. |

The compatibility helpers in ProgressMeasurement.gs and Code.gs use legacy function names that reflect their original version-transition history; the actual preflight sets the effective source and destination versions and validates the exact header sequence. This naming history is not, by itself, evidence of a runtime defect.

### 11.3 Regression evidence found

The tests/database_import_preflight.test.js file contains explicit cases for:
- Exact schema-v2 source mapping to schema-v5.
- Exact schema-v3 Weekly Reports mapping to schema-v5.
- Exact schema-v4 Weekly Reports mapping to schema-v5 with unknown provenance left blank.
- Rejection of mixed schema-v2/schema-v4 source tabs.

The tests/database_schema.test.js file covers the ordered schema manifest. The source audit has not rerun these suites in this documentation-only checkpoint; the recorded test definitions establish intended coverage, not a new CI pass.

### 11.4 Conformance disposition

**Conformant with limitation** at source level: additive compatibility is explicit and fail-closed for mismatched headers; historical provenance remains unknown by design; restore remains non-atomic/sequential with uncertain-state recovery rather than a transaction guarantee. The five missing dispatcher allowlist entries recorded as SI06-F01 currently prevent the standard UI from reaching restore preflight and execution. That availability defect remains proposed for bounded remediation and is not changed by this schema compatibility review.

No database schema, physical header, workbook, historical row or live data was changed or accessed.


## 12. Owner-approved bounded remediation — 2026-12-20

The programme owner approved implementation of the three bounded corrections in Section 9. The following changes were made on the existing modernization branch:

### 12.1 SI06-F01 — dashboard dispatcher parity

- Added exactly five UI-invoked methods to `Security.gs` `PMS_API_ALLOWLIST_`: `apiUpdateLeafActivityProgress`, `apiVoidWeeklyReport`, `apiExportPhase10ReconciliationReport`, `apiPreviewDatabaseRestoreFromGoogleSheet`, and `apiRestoreDatabaseFromGoogleSheet`.
- No unused legacy methods were added. The tokenized public presentation route remains outside the private dispatcher allowlist.
- Existing operation-level authorization checks were preserved: privileged WBS edit; Weekly_Reports delete; both Procurement_Logistics and Financial_Monitoring view; Administrator-only database transfer guard.
- Added `tests/api_dispatch_contract.test.js` to compare dashboard-dispatched methods against the allowlist, verify allowlisted server implementations, exercise allowed/unknown dispatcher calls, and assert the five operation-level guards.
- Added `.github/workflows/api-dispatch-contract.yml` for zero-cost Node.js regression execution on the approved branch.

### 12.2 SI06-F02 — schema disclosure

- Updated the Database Transfer explanatory text from schema-v2 / 421 fields to schema-v5 / 435 ordered headers.
- The text now explains that the destination must match the current schema-v5 ordered-header manifest and that legacy source mapping is governed by preflight compatibility rules.
- Dynamic preflight remains authoritative; no import/restore behavior was changed.

### 12.3 SI06-F03 — blank template readiness

- Kept `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` false and retained the server-side Administrator guard and rejection.
- Replaced the apparently actionable UI button with a visibly disabled control and a reason explaining that template generation remains paused pending resolution of Procurement and Financial Monitoring field-contract differences and template approval.
- No template was generated and no readiness flag was changed.

### 12.4 Validation boundary and disposition

The regression workflow was added and automatically queued on push. Its final result must be checked before recording the test as passed. Source inspection confirms the five endpoint guards remain in place; this does not substitute for execution of the new regression. No Apps Script runtime, browser, live Sheets/Drive, identity, restore, template generation, deployment, merge, paid service or production operation was performed.

**Disposition:** SI06-F01, F02 and F03 are implemented at source level; source/mock CI acceptance remains pending the workflow result. Operational acceptance remains outstanding.


### 12.5 Regression results — 2026-12-20

- **API Dispatcher Contract Regression:** PASS — run `50582501639`; all job steps completed successfully.
- **Database Schema Regression:** PASS — run `50582441250`.
- **Composite Permission Regression:** PASS — run `50582441220`.
- **WBS Leaf Regression:** PASS — run `50582441242`.
- **Progress Reporting Output Security Regression:** PASS — run `50582445599`.
- **WP-SI02 Source Integrity Regression:** initial run failed only because `tests/start_fresh_scope_recovery.test.js` still asserted the superseded schema-v2 / 421-field UI wording. The assertion was updated to schema-v5 / 435 ordered headers. Rerun PASS — run `50582583123`.
- **Weekly Report Contract Regression:** PASS — run `50582586575`.
- **Weekly Report Mutation Recovery Regression:** PASS — run `50582586583`.
- **Progress Log Lifecycle Governance Regression:** PASS — run `50582586572`.

All listed runs are free GitHub Actions source/mock checks. These results do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role, or production acceptance.

**Updated disposition:** SI06-F01, F02 and F03 are implemented and source/mock regression-verified. Their operational acceptance limitations remain outstanding.


## 13. Financial and procurement consumer contract — additional finding

### SI06-F04 — Low: procurement delivery-status availability omitted from API summary

**Evidence:** `Code.gs` `summarizePhase10ProcurementStatus_` returns `deliveryStatusFieldAvailable`, `openShipmentsCount`, `unclassifiedDeliveryStatusCount` and `delayedLogisticsCount`. `apiGetProcurementFinancialData` places the latter three values into its returned `summary`, but does not include `deliveryStatusFieldAvailable`. `index.html` `renderProcurementAndFinancialsView` reads `sum.deliveryStatusFieldAvailable` to decide whether to display the open-delivery count or the message “delivery status not in schema”. Because the API omits the property, it is always undefined/false in the UI, even when the physical Procurement_Logistics sheet has a Delivery_Status column.

**Impact:** In a database whose physical schema contains Delivery_Status, the KPI incorrectly reports that the field is unavailable and suppresses the open-delivery count. The detailed procurement table may still show Delivery_Status where physically present. The current schema-v5 manifest does not include Delivery_Status, so the current standard schema happens to show the unavailable message correctly; the defect appears in supported/dynamic physical layouts where that field is present.

**Existing coverage:** `tests/phase10_schema_adapter.test.js` tests the helper's availability detection and counts, but does not assert that `apiGetProcurementFinancialData` propagates `deliveryStatusFieldAvailable` into the response consumed by the UI. No test currently protects this API-to-UI summary property contract.

**Proposed bounded correction:** Add `deliveryStatusFieldAvailable: procurementStatusSummary.deliveryStatusFieldAvailable` to the API `summary` object and add a regression asserting the helper-derived value is included in the response contract. Do not change delivery-state classification, schema headers, procurement data, or historical rows.

**Disposition:** Owner approved the bounded correction on 2026-12-20. `Code.gs` now includes `deliveryStatusFieldAvailable: procurementStatusSummary.deliveryStatusFieldAvailable` in the API `summary`. `tests/phase10_schema_adapter.test.js` now asserts that the API response contract exposes the helper-derived flag. No delivery classification, schema header, procurement data or historical row was changed. Focused CI validation passed.

### 13.1 Procurement and financial legacy-schema handling — conformant with accepted limitation

- The current schema-v5 physical Procurement_Logistics headers retain legacy procurement fields (including `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, `Logistics_Status`) and do not provide the newer canonical `Quantity`, `Unit_Cost`, `Total_Cost`, `Delivery_Status` form fields.
- The current Financial_Monitoring headers retain legacy physical fields (`Financial_Record_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`) rather than all canonical UI fields.
- `getPhase10StorageContract_`, `normalizePhase10Record_` and `buildPhase10PhysicalRecord_` map only explicitly approved aliases. Unsupported nonblank values fail closed. Canonical/legacy conflicts, duplicate identities and conflicting identity values are reported and block mutation rather than selecting a winner silently.
- The UI uses `getPhase10WriteCompatibility_` to disable create/edit when the physical layout cannot safely persist all required form fields; it keeps existing records visible and allows separately permission-gated deletion. The read-only legacy state is disclosed with unsupported field names.
- This preserves data rather than pretending that legacy procurement quantity/status fields are equivalent to newer quantity/cost/delivery fields. Resolving the field-contract gap requires a separately approved schema/semantic decision; no schema or data migration is proposed by this audit.


## 14. Reporting, export and executive-consumer cross-check

The reporting/export source trace was cross-checked against the existing WP-SI04/WP-SI05 evidence and current regression suites:

| Surface | Source contract / consumer | Existing regression evidence | SI06 disposition |
|---|---|---|---|
| Scoped CSV exports | `apiExportScopedDatasetCsv` accepts only the four exact dataset keys, applies dataset-specific project/permission scope, serializes before recording successful export audit, and withholds `csvContent` when the audit outcome is uncertain. | `tests/scoped_csv_contract.test.js` covers exact keys, zero-row exports, unavailable reads, audit failure, permission denial and source mapping. | Conformant at source/mock level for the reviewed contract. |
| Phase 10 reconciliation CSV | Project-scoped Procurement and Financial Monitoring view permissions are both required. Export rows contain issue metadata/field names and omit underlying cell values; CSV cells are escaped and formula-safe. | `tests/phase10_schema_adapter.test.js` covers metadata redaction, CSV escaping and permission scope. | Conformant at source/mock level; F01 dispatcher availability correction separately applied and verified. |
| Portfolio / Executive Dashboard | Financial fields are permission-scoped; unavailable committed amounts remain null/unavailable rather than being coerced to zero. Current WBS progress uses the effective execution-leaf projection and is not presented as monetary Earned Value. | WP-SI04 consumer parity evidence and WP-SI05 reporting reconciliation tests; current source/mock CI recorded in package audits. | Existing package evidence retained; no new defect confirmed in this bounded cross-check. |
| PMO digest / scheduled dispatch | Digest content is rebuilt server-side; caller-supplied body is ignored. Permission failure prevents sending; sent-but-audit-failed outcome is explicit; trigger replacement preserves old configuration on failed replacement. | `tests/pmo_digest_dispatch_integrity.test.js` covers dispatch, permissions, uncertain audit outcome and trigger replacement. | Conformant at source/mock level for the reviewed contract; actual email/trigger execution remains untested. |
| Project Overview / Module reports / Weekly Reports | Current WBS progress is kept distinct from historical report snapshots; Module/report consumers and legacy aliases are covered in the closed WP-SI04/WP-SI05 audits. | `WP-SI04_CONSUMER_PARITY_AUDIT.md`, `WP-SI05_PROGRESS_LOG_REPORTING_RECONCILIATION_AUDIT.md` and their recorded suites. | Reuse the completed package evidence; browser/report visual acceptance remains outstanding. |

This is a cross-check of documented source contracts and test coverage, not a claim that every report column, chart, print layout, or real-world export has been independently revalidated in a browser. No live email, trigger, file export, spreadsheet, or production operation was performed.

### 14.1 Remaining conformance item

SI06-F04 remains the only newly identified reporting/financial/procurement response-shape mismatch in this pass. It is not part of the three previously approved corrections and remains unimplemented pending a separate owner decision.


## 15. WBS hierarchy, scheduling relationships and mutation recovery cross-check

### 15.1 Hierarchy and execution ownership

The source and existing regression evidence remain aligned with the approved **Project → Module → Activity → Task** model, while retaining direct Module→Task compatibility:

- `DatabaseSchema.gs` and `Database.gs` preserve the existing physical Module, Activity and Task tables/headers; the Task identity remains `Activity_ID` and its optional Activity parent is represented by `Sub_WBS_ID`.
- `WBS_LEAF_EXECUTION_CONTRACT.md` defines Activity-leaf mode when there are no active Tasks, Task-bearing mode when one or more active Tasks exist, and direct Module Tasks when the Activity parent is blank. A nonblank invalid/archived/cross-Module Activity parent is an orphan, not a direct Module Task.
- `getActivityExecutionState_`, `validateTaskParentChain_` and the shared WBS progress projection exclude archived and orphan Tasks from normal execution/roll-up and expose orphan diagnostics. The existing minimum-weight and approved progress-method rules remain in force.
- The last active Task archive retains the Activity's last calculated leaf snapshot; first-Task and last-Task transitions are audited. Activity reparenting synchronizes child Task Module references and has a compensating recovery path.

### 15.2 Scheduling and dependency authority

- `Schedule_Dependencies` remains the canonical dependency relation; Task predecessor fields are compatibility mirrors. Conflicts are surfaced read-only before an explicit reconciliation action.
- Task save journals dependency synchronization stages, checks relation-set drift before dependency writes, and rejects archived predecessors. The UI blocks editing unresolved dependency conflicts and sends one relation payload.
- Existing SI03 schedule rules and SI04 consumer-parity evidence remain authoritative; no new CPM/date-propagation behavior is inferred by this audit.

### 15.3 Mutation serialization and recovery

- WBS create/update, Activity-leaf progress, Gantt quick update, archive/restore and delete entry points use the shared WBS execution mutation lock.
- Locked mutation functions enforce privileged WBS role, project ownership, WBS approval permission for governed weight/reparent changes, and parent-chain validation as applicable.
- Delete/archive operations check child records, progress logs and dependencies before allowing structural removal; archive/restore retains execution-mode state and audit history.
- Existing source/mock suites cover shared lock usage, Activity execution-mode transitions, child Task reparent compensation, dependency synchronization journals, archive/restore status recovery, orphan handling and cross-project/parent-chain validation.

### 15.4 Disposition

**Conformant with existing source-level controls and regression evidence** for the reviewed hierarchy, scheduling relationship and mutation-recovery contracts. No additional defect was confirmed in this cross-check. It does not establish runtime atomicity or live operational recovery: script locks serialize application calls but do not make multi-tab writes transactional and do not serialize manual spreadsheet edits. Apps Script runtime, live Sheets/Drive, browser interaction and operator-led recovery remain outstanding acceptance risks.


## 16. SI06 finding disposition and current exit position — 2026-12-20

| Finding | Severity | Current disposition | Evidence |
|---|---|---|---|
| SI06-F01 — private dispatcher allowlist parity | High | **Implemented and source/mock regression-verified** | Five methods added; operation-level authorization retained; dedicated dispatcher test and workflow passed. |
| SI06-F02 — stale schema-v2 / 421-field restore disclosure | Medium | **Implemented and source/mock regression-verified** | UI now states schema-v5 / 435 ordered headers; dependent stale assertion updated; WP-SI02 rerun passed. |
| SI06-F03 — blank-template action appears enabled while server gate is false | Medium | **Implemented and source/mock regression-verified** | UI control visibly disabled with reason; server readiness flag and Administrator guard remain unchanged; schema regression passed. |
| SI06-F04 — procurement delivery-status availability omitted from API summary | Low | **Implemented and source/mock regression-verified** | One response property propagated from the existing helper; regression asserts API contract. No schema/data change. |

### 16.1 Cross-domain source-level position

- UI/API authorization and dispatcher parity: corrected and regression-verified for the five identified methods.
- Database schema/restore compatibility: schema-v5 disclosure corrected; explicit v2/v3/v4 additive source mapping and fail-closed header validation documented; restore remains sequential/non-atomic.
- Template readiness: server gate preserved; unavailable UI state corrected.
- Procurement/Financial: approved aliases, conflict diagnostics, fail-closed writes and legacy read-only behavior are documented; SI06-F04 response propagation is implemented with a focused regression, source/mock regression-verified.
- Reporting/export/Portfolio/Executive Dashboard/PMO: existing source/mock package evidence cross-checked; no additional defect confirmed in this pass.
- WBS hierarchy/scheduling/dependencies/archive/reparent/delete/recovery: existing source/mock package evidence cross-checked; no additional defect confirmed in this pass.

### 16.2 Exit recommendation

The four owner-approved corrections are implemented at source level. SI06-F04 adds one API summary property and a regression assertion, with no schema or data impact. Confirm the focused and affected CI runs, then seek owner approval for source-level closure after the final exit review. Do not claim runtime/browser/live database/identity/trigger/email/production acceptance. Those limitations remain residual risks and require a separately authorized operational acceptance stage.


## 17. Final source-level exit review — 2026-12-20

### 17.1 Finding closure

- SI06-F01 (High): private dispatcher allowlist parity — implemented; operation-level authorization retained; dedicated dispatcher regression passed (run `50582501639`).
- SI06-F02 (Medium): stale schema-v2 / 421-field disclosure — corrected to schema-v5 / 435 ordered headers; dependent source-integrity regression passed (run `50582583123`).
- SI06-F03 (Medium): blank-template action state — visibly disabled with reason; server-side readiness gate remains false; related schema regression passed (run `50582441250`).
- SI06-F04 (Low): procurement delivery-status availability propagation — implemented and regression-verified; Database Schema Regression 49/49 (run `50584387208`), WP-SI01 Consolidated Source Regression passed (run `50584387231`), Progress Log Lifecycle Governance Regression passed (run `50584387200`).

### 17.2 Exit assessment

All four findings are resolved at source/mock level. The scoped reporting/export, portfolio/PMO, WBS hierarchy, schedule/dependency, permission, restore compatibility and mutation-recovery reviews found no additional confirmed defect in the audited paths. This is a bounded source-level conformance result, not certification that the entire live application is operationally accepted.

### 17.3 Residual operational acceptance risks

The following remain explicitly unverified and must be carried into a separately authorized operational acceptance stage: Apps Script runtime behavior; browser and responsive/assistive-tech UX; live Google Sheets/Drive schemas and data; Google identity, roles and permissions; live import/restore and recovery; trigger/email execution; exports and rendered reports in the live app; production deployment and operator acceptance. Script locks do not provide multi-tab transactions and do not serialize manual spreadsheet edits.

### 17.4 Recommendation

**CLOSED — WP-SI06 Structural Integrity & Project Controls / System-Wide Conformance is formally closed at source-development level**, approved by the programme owner on 2026-12-20. All four findings F01–F04 are resolved at source/mock level. All residual risks in Section 17.3 remain OPEN for a separately authorized operational acceptance stage. This closure does not authorize merge, deployment, live Sheets/Drive modification or production-readiness claims.


### 17.5 Formal closure record

**Status:** CLOSED — source-development scope only.

**Owner decision:** Approved 2026-12-20.

**Closure basis:** SI06-F01 through SI06-F04 implemented; associated source/mock regression evidence recorded in Sections 16–17; no additional confirmed defect in the bounded cross-domain audit paths.

**Carry-forward:** Operational acceptance risks listed in Section 17.3 remain OPEN and must be addressed in a separately authorized work package. Closure does not imply live operational acceptance, production readiness, merge or deployment.
