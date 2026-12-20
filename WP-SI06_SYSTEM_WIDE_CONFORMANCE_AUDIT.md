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
