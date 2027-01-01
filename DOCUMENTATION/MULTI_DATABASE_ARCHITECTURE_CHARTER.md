# PMS-VRY Multi-Database Architecture Modernization


> **Source baseline synchronization — 2026-12-24:** At the owner's explicit direction, the application source snapshot from `pms-modernization/workspace-actions-and-compact-forms` was copied into this branch before the WP-MDB01 audit. Source sync commit: `d6ca91ceec4d8d233280eeb6ecc57335628c3cf9`. It added 11 source files and updated 6 existing files under `SOURCE_CODE/`; the three other shared source files were already identical. No tests were run as part of the copy. This is a baseline synchronization only, not multi-database implementation, and does not authorize live Sheets changes, migration, merge or deployment. The charter's earlier prohibition on source edits is superseded only for this owner-directed baseline sync. From this synchronized baseline onward, WP-MDB01 remains read-only: do not edit application source, tests, schemas or live spreadsheets during the audit. Record and investigate any findings without implementing fixes.


**Status:** Architecture baseline accepted; WP-MDB01–WP-MDB06 Closed / Accepted (design); WP-MDB07 In Progress — Controlled Source/Mock Implementation. See the latest roadmap and development status for current execution state.  
**Date opened:** 2026-12-22  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Dedicated branch:** `pms-multidb/project-isolated-databases`  
**Base branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Base commit:** `a855ea918005c17b302e34f95e41572182eda83b`  
**Portfolio model:** One portfolio, multiple independently stored project databases  
**Implementation status:** WP-MDB07 controlled source/mock implementation is in progress under its approved package gate; no live Google Sheets changes, migration, deployment, merge or production cutover are authorized.

## 1. Purpose

Evaluate and, only after explicit approval, implement a controlled architecture in which PMS-VRY continues to operate as one portfolio application while each project has its own Google Sheets database.

The intent is project-level data separation without creating separate PMS-VRY applications or multiple portfolio systems. The central database remains the portfolio directory and identity/control plane. Each project database stores that project's operational records.

This workstream is intentionally isolated from the active structural-integrity and UX/UI modernization work.

## 2. Confirmed direction

The following high-level direction is recorded from the user's decision:

1. PMS-VRY will continue to represent **one portfolio**.
2. The portfolio may contain multiple projects.
3. Each project is intended to have its own Google Sheets database.
4. Creating a project is intended to trigger creation and initialization of its project database.
5. The same PMS-VRY Web App should route authorized operations to the correct project database.
6. Portfolio-wide views and reports should consolidate information across project databases.
7. Existing project data must be preserved during any future migration.
8. This branch is separate; no merge, deployment, production mutation, or live migration is authorized.

The detailed allocation of every table, field, setting, and permission record remains subject to source audit and an approved architecture decision. The conceptual split below is a starting hypothesis, not a final schema decision.

## 3. Preliminary target model

### 3.1 Central portfolio database

Expected responsibilities to assess:

- Portfolio identity and configuration.
- Project Register / canonical project metadata.
- Project-to-database registry, including Spreadsheet ID and lifecycle state.
- User identities and authentication records.
- Roles, permissions, and project assignments.
- Portfolio-level configuration and system controls.
- Database provisioning and migration status.
- Portfolio reporting indexes or safely derived summaries, where justified.

### 3.2 Individual project databases

Expected responsibilities to assess:

- Project-specific Module, Activity, and Task records.
- Project schedule, dependencies, and baselines.
- Project progress and progress evidence.
- Project risks, issues, milestones, deliverables, permits, and approvals.
- Project team workload and assignments where the source-of-truth audit supports project ownership.
- Procurement, logistics, financial monitoring, and other project-owned records.
- Project-specific audit/history records where required for traceability.

Do not move a table solely because it appears in one of these lists. Confirm actual ownership, consumers, cross-project references, and current source behavior first.

### 3.3 Application

The same Web App should resolve the active Project, authorize the user against the central identity/assignment model, obtain the correct project database context, and execute project operations against that context. Portfolio reporting must use controlled aggregation and must not silently mix records across projects.

## 4. Work-package roadmap

| ID | Work package | Required outcome | Gate |
|---|---|---|---|
| WP-MDB01 | Current-State Database Dependency Audit | Complete inventory of spreadsheet access, tables, readers/writers, project scoping, IDs, imports/exports, triggers, reports, and tests. | Evidence review |
| WP-MDB02 | Target Architecture & Data Ownership Design | Approved central-versus-project table allocation, registry contract, access model, lifecycle, error/recovery model, and reporting strategy. | User approval |
| WP-MDB03 | Database Context / Access Layer Design | Design a single safe project-database resolution boundary and migration path away from implicit active-spreadsheet assumptions. | Design approval |
| WP-MDB04 | Provisioning & Initialization Design | Idempotent project spreadsheet creation, schema initialization, validation, registry activation, and failure recovery. | Design approval |
| WP-MDB05 | Existing Data Migration Design | Reversible project-by-project extraction, mapping, transfer, identity preservation, reconciliation, and rollback plan. | Explicit migration approval |
| WP-MDB06 | Portfolio Aggregation & Security Design | Cross-database reporting, authorization boundaries, query strategy, quota/performance handling, and information isolation. | Design approval |
| WP-MDB07 | Controlled Implementation & Regression | Incremental source implementation and automated regression, only after the relevant designs are approved. | Per-package approval |
| WP-MDB08 | Runtime, Migration & Final Acceptance | Test-copy Apps Script/Sheets verification, user acceptance, migration rehearsal, and final operational authorization. | Explicit final approval |

Work-package sequencing may be adjusted only when the dependency evidence supports it. No production migration should occur as part of ordinary source implementation.

## 5. Required architecture controls

- **Central registry is authoritative** for the mapping between Project_ID and project Spreadsheet_ID.
- **No client-supplied Spreadsheet_ID trust.** The server resolves the database from an authorized Project_ID and central registry.
- **Project isolation is enforced server-side** on every read, write, export, import, background job, and report path.
- **Provisioning is idempotent.** Retries must not create duplicate project databases or duplicate registry entries.
- **Lifecycle is explicit.** Provisioning, active, suspended, migration, archived, and failed states must be defined before implementation.
- **No partially initialized project is marked active.**
- **Cross-project reporting is deliberate and bounded.** It must handle unavailable databases, partial results, quota limits, and stale summaries transparently.
- **Audit lineage is preserved.** Project and record identifiers, timestamps, actors, and historical evidence must remain traceable.
- **Schema versions are explicit.** Initialization and future upgrades must be versioned, validated, and recoverable.
- **Concurrency and duplicate project creation are controlled.**
- **Drive ownership and access are designed.** The creator/execution identity, file location, sharing model, and access revocation behavior must be established.
- **No claim of transactional guarantees** beyond what Apps Script and Google Sheets actually provide.
- **Zero-cost constraint.** Use existing GitHub/free tooling and Google Apps Script/Sheets capabilities; do not introduce paid services, subscriptions, hosting, or billing changes.

## 6. Mandatory audit questions

WP-MDB01 must answer at minimum:

1. Where does the code use `getActiveSpreadsheet()`, `openById()`, active sheet/range access, or spreadsheet IDs?
2. Which operations implicitly assume that all project records share one spreadsheet?
3. Which tables are global, project-owned, shared-reference, derived, historical, or uncertain?
4. How are Project_ID, record IDs, foreign references, uniqueness, and audit events scoped?
5. Which import/export, backup/restore, reset, migration, scheduled, trigger, email, and background processes access the database?
6. How do authentication, roles, Project_Assignments, and user administration interact with project data?
7. How are portfolio KPIs, dashboards, project lists, reports, and exports currently aggregated?
8. What are the practical Apps Script execution, Sheets read/write, Drive, and spreadsheet-size constraints for the intended usage?
9. How should project creation recover from failures between spreadsheet creation, initialization, validation, and registry activation?
10. How will existing records be reconciled and rollback be proven before any cutover?

## 7. Non-goals and restrictions

Until separately approved, this branch must not:

- Modify application source code or current production behavior.
- Change the existing Google Sheets database or its headers/data.
- Create, copy, move, rename, or delete live project databases.
- Run production migrations or alter user permissions.
- Change the current portfolio model into multiple portfolios.
- Add new business modules or unrelated product features.
- Introduce paid services, dependencies, infrastructure, or billing.
- Merge this branch into the active modernization branch or `main`.
- Deploy or publish a new Web App version.

The first work is audit and design, not implementation.

## 8. Branch and integration policy

- Keep all multi-database work on `pms-multidb/project-isolated-databases`.
- Keep the active structural-integrity / UX/UI work on its existing branch.
- Do not cherry-pick multi-database changes into the active branch during the audit/design stage.
- Do not merge or deploy without explicit user approval.
- Re-read this charter and the latest branch history before each continuation.
- Record every substantive session in a dedicated handoff/continuation record once implementation work begins.

## 9. Initial status

| Item | Status |
|---|---|
| Dedicated branch created | Complete |
| Branch base identified | Complete |
| One-portfolio / per-project-database direction recorded | Complete |
| Current-state database dependency audit | Not started |
| Target data ownership and registry design | Not started |
| Source implementation | Not started |
| Live Sheets migration | Not authorized |
| Deployment / merge | Not authorized |

**Next action:** Start WP-MDB01 by inspecting the complete current source and test set on this branch, then produce a cited database-access inventory and dependency map. Do not modify application source during that audit.


## 10. Programme tracking, monitoring and exit governance

The following dedicated records are mandatory and are maintained on this branch:

- `MULTI_DATABASE_ROADMAP.md` — approved sequence, scope register and dependencies.
- `MULTI_DATABASE_DEVELOPMENT_STATUS.md` — authoritative live status, progress evidence, decision log, risks, blockers and test register.
- `MULTI_DATABASE_SESSION_HANDOFF.md` — session-to-session handoff.
- `MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md` — exact continuation steps.
- `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md` — required audit and forward-decision format.
- `WP-MDB01_SCOPE_AND_EXIT_AUDIT.md` through `WP-MDB08_SCOPE_AND_EXIT_AUDIT.md` — individual work-package boundaries and acceptance controls.

### Binding work-package controls

1. Each WP has a fixed objective, included scope, explicit exclusions, required deliverables, measurable acceptance/exit criteria and a forward gate.
2. Scope changes require a written change proposal identifying rationale, impact, affected WPs, risks and explicit owner approval before work proceeds.
3. Every WP ends with an evidence-based exit audit. The audit must record exact branch/commit, criterion-level results, deliverable paths, test evidence, scope compliance, unresolved findings and residual risks.
4. Every exit audit must conclude with one decision: Close / Close with accepted residual risks / Rework / Block / Hold.
5. The moving-forward conclusion must state what is established, what remains uncertain, what was not changed, whether the next WP is safe to begin and what approval is required.
6. A WP is not closed by elapsed time, number of commits, code volume or documentation creation. Progress is based on deliverables accepted and criteria passed.
7. Source/static/mock test results must never be described as Apps Script runtime, live Google Sheets, browser or operational acceptance.
8. Update the dedicated status, decision/risk/dependency logs, handoff and continuation prompt after each substantive session.
9. No successor WP begins until its predecessor's required exit decision and owner gate are satisfied.
10. No production migration, live data mutation, merge or deployment is authorized by an exit audit alone; those actions require separate explicit authorization.

The first active work package is MDB01, a read-only source/test audit. No application source changes are permitted during MDB01.


## 11. Mandatory post-work-package integrated live-validation gate

After WP-MDB01 through WP-MDB08 have individually passed their exit gates, the programme must complete **PG-01 — Integrated Live Validation & Operational Acceptance**, defined in `DOCUMENTATION/POST_WORK_PACKAGE_INTEGRATED_LIVE_VALIDATION.md`.

PG-01 is a mandatory programme-level gate, not a ninth WP. WP-MDB08 covers controlled test-environment runtime checks, migration rehearsal, rollback evidence and cutover-readiness assessment. PG-01 then validates the integrated solution under actual Apps Script, Google Sheets and browser conditions using an explicitly approved validation environment and protocol.

The programme must not be declared operationally complete until PG-01 has an evidence-backed exit decision accepted by the user. PG-01 does not authorize production migration, deployment, production data/schema/permission changes, source-database retirement or merge. Each such action requires separate explicit owner authorization. Live validation itself must also have an approved target and scope; no production mutation is implied.


## Current programme checkpoint — 2026-12-25

WP-MDB01, WP-MDB02 and WP-MDB03 are Closed / Accepted. The owner explicitly accepted WP-MDB03 formal exit; Gates 1–10 passed and DR-01–DR-07 remain binding. DR-08 Option A was historically accepted but is superseded by the 2026-12-25 owner-directed Client Presentation retirement addendum recorded in this charter and MDB05 change record.

WP-MDB04 — Provisioning & Initialization Design — has started in design-only mode on `pms-multidb/project-isolated-databases`. Its scope is new-project Save Project provisioning, exact PROJECT-role initialization, verification, activation, idempotency and failure recovery. No source/test changes or test execution are authorized in MDB04. No live spreadsheet/Drive/permission/Script Property/trigger/email/deployment operation, migration, merge, cutover or production use is authorized.

The active target remains V8-derived CENTRAL 16 tabs / 236 headers and PROJECT 22 tabs / 386 headers. The existing full V8 template builder must not be reused as the project initializer. Existing-project migration remains MDB05; portfolio aggregation/security remains MDB06; controlled implementation remains MDB07; runtime/rehearsal remains MDB08; PG-01 remains the mandatory final integrated live-validation gate.


## Current programme checkpoint — 2026-12-25 (supersedes earlier status notes)

WP-MDB01, WP-MDB02, WP-MDB03 and WP-MDB04 are Closed / Accepted. WP-MDB04 was explicitly accepted by the owner as Design Complete on 2026-12-25. WP-MDB05 Existing Data Migration Design is now In Progress — Design Only. Its initial source-to-target disposition, identity/history, reconciliation/rollback/rehearsal and decision/risk artifacts are recorded in the four WP-MDB05 documents. No live source data was inspected; row counts, anomalies, backup verification and value-level transformation evidence remain Not Tested. No source/test changes, test execution, live Sheets/Drive operations, data movement, migration rehearsal, production migration, merge, deployment, cutover or source retirement are authorized. Any execution requires a separate explicit authorization.


## MDB05 detailed mapping checkpoint — 2026-12-25

WP-MDB05 now has a field-level mapping specification and a detailed static sample profile/exception ledger in addition to its initial design artifacts. The sample review refined the earlier provisional findings: both duplicate Audit_ID groups differ at stored-value level; fourteen Approved progress logs cross project boundaries and mismatch WBS parent chains; one Activity-only rejected log is structurally valid, one Module-only rejected log is not a valid new progress-log scope; Approvals has a date-typed primary key; and three published decks require controlled legacy token hashing. These are static XLSX observations, not confirmed live-source findings. WP-MDB05 remains In Progress — Design Only; no source/test changes, live Sheets/Drive operations, data movement, rehearsal, migration, merge, deployment or cutover are authorized.


## Owner-directed Client Presentation decommission supersession — 2026-12-25

The owner has explicitly superseded the prior DR-08 Option A / Client Presentation publication-index design. The Client Presentation feature is to be removed completely from the future active application and database architecture because the existing Client system role already gives clients PPCS access.

Remove PROJECT Client_Presentations, CENTRAL Client_Presentation_Publications, the Client_Presentation_Export permission module, deck-generation/public-token APIs, public Presentation page/route, feature UI and feature-only configuration. Keep the Client role and existing read-only PPCS workspace access unchanged. Legacy source deck records/tokens are retained only in restricted source-retention archives; no tokens are hashed/indexed or migrated. Existing public deck links will cease to resolve after the future decommission implementation is deployed. Do not erase archives/backups without a separate destructive retention decision.

The future target manifest baseline is V9 / CENTRAL V2 / PROJECT V2 with 29/456 source schema tabs/headers, CENTRAL 15/222 and PROJECT 21/373. Exact V2 manifest hashes are recorded in the MDB05 owner decision/change documents. MDB07 must implement and verify these contracts; this charter addendum does not authorize source edits, live data operations, test execution, deployment or cutover in MDB05.


## Current programme checkpoint — 2027-01-01 (supersedes all earlier dated status snapshots)

The active branch is `pms-multidb/project-isolated-databases`. WP-MDB01 through WP-MDB06 are Closed / Accepted at their documented design/architecture gates. WP-MDB07 Controlled Implementation & Regression is In Progress. MDB07-06E1 and MDB07-06E2 are recorded as completed source/mock increments; MDB07-06E3 PROJECT V2 initializer/verifier is implemented but remains In Progress pending journal-integrity hardening, exact-committed-blob native Node execution, integrated real-manifest/E1/E2 regression and exit audit. MDB07-06E4 Drive orchestration/recovery and E5 API/UI integration have not started and remain gated on E3 closure. WP-MDB08 is Not Started; PG-01 is Not Started and not authorized.

The active target supersedes the older V8-derived 16/236 CENTRAL and 22/386 PROJECT wording elsewhere in this charter: V9 / CENTRAL V2 / PROJECT V2; 29/456 combined source schema, CENTRAL 15/222 and PROJECT 21/373; PROJECT manifest hash `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`. Client Presentation retirement remains the owner-directed target; Client role access remains.

E3's current review findings and test-evidence limitations are recorded in `WP-MDB07_PROJECT_INITIALIZER_VERIFIER_AUDIT.md` Section 12. The prior dated checkpoint paragraphs in this charter are historical records, not current programme status. No live Sheets/Drive, production data, migration, deployment, merge, cutover or paid service was used or authorized by this checkpoint.
