# Fresh Phase 1–3 Database Initialization Specification

## Status
Implementation specification. This document does not authorize clearing, resetting, or migrating any live spreadsheet.

## Objective
Provision a genuinely fresh PMO database that retains the complete Phase 1, Phase 2, and Phase 3 application architecture and modules while containing no inherited project execution data or historical operational transactions.

The initializer is separate from the additive `runPMSecurityMigration()` function. It must not repurpose or weaken that migration.

## Required safety model
- Provision a new, dedicated, container-bound Google Spreadsheet. Do not clear or repurpose the user's existing database.
- The initializer must fail closed if the target spreadsheet contains non-empty business data, unexpected tabs, or an existing initialization marker.
- It must be explicit, owner-run, and idempotent only after a verified successful initialization. A repeat run must report the existing initialized state and must not erase or reseed user data.
- Do not create a Drive backup as a substitute for the empty-target check. The target is new and the existing source database remains untouched.
- No automatic production deployment, web-app deployment, or modification of the existing live spreadsheet.
- No paid services, paid APIs, or billing activation. Use native Apps Script and Sheets services only.

## Architecture to retain
- Preserve every canonical database module and schema required by the combined Phase 1–3 source, including authentication/RBAC, projects, WBS and scheduling, progress, reports, portfolio controls, risks/issues, milestones/deliverables/permits, repository links, workload, approvals, procurement, financial monitoring, calendars, change management, meetings/actions, document control, quality, EVM, change-set journal, audit, and system settings.
- Preserve the execution hierarchy: Project > Main WBS > Activity > Sub-Activity > Task.
- Retain `Sub_WBS` only as a legacy compatibility/archive table where required by the source; it is not an active hierarchy level and must not be populated with migrated historical records.
- Preserve all module names, field names, identifiers, and source contracts. Do not silently rename, omit, or consolidate tabs as part of initialization.

## Initial data state
- Zero Projects, Main WBS records, Activities, Sub-Activities, Tasks, dependencies, baselines, and project assignments.
- Zero project-specific financial, EVM, procurement, quality, governance, change, meeting, action, document, risk, issue, milestone, deliverable, permit, workload, progress, and weekly-report records.
- Zero inherited audit events, sessions, credentials, user accounts, or trusted-admin sheet records.
- Seed only the minimum non-transactional system configuration and role-permission matrix required for the application to operate.
- Establish the first Administrator through the existing trusted owner-controlled bootstrap flow; never infer administrator identity from sheet data or an editable email field.
- No fake/demo project, transaction, or history rows.

## Schema source of truth
The implementation must derive and verify the complete canonical tab/header inventory from the Phase 1–3 repository source and migration definitions. A partial list copied from the Phase 3 migration is insufficient because that migration expects several pre-existing Phase 1/2 tabs.

## Required implementation behavior
1. Preflight target spreadsheet identity, emptiness, ownership/context, required Apps Script scopes, and absence of an initialization marker.
2. Validate the full schema manifest before the first write.
3. Create every required tab with its exact ordered header row; do not modify the source/live spreadsheet.
4. Seed only required static role-permission and system-setting defaults, with deterministic IDs and duplicate protection.
5. Leave all operational tables with headers only.
6. Set an initialization/version marker only after all schema and seed checks pass.
7. On failure, report exactly which steps completed. Do not attempt unsafe partial deletion or pretend rollback succeeded; provide a safe retry/recovery path.
8. Run post-initialization assertions: required tabs present, headers match, no unexpected business records, no inherited operational history, required static configuration present, first-admin bootstrap pending/verified as appropriate.
9. Provide a read-only audit function that reports tab names, row counts, header hashes, and record counts without exposing credentials or personal data.

## Test requirements
- Unit tests for empty-target guard, populated-target refusal, repeat-run safety, schema completeness, header order, static seed idempotency, and failure-state reporting.
- Static/source tests proving the initializer never calls the destructive Start Fresh/reset routine and never targets a hard-coded production spreadsheet ID.
- Runtime acceptance on a disposable, newly created test spreadsheet before any real rollout.
- The existing Phase 3 migration must remain additive and separate.

## Acceptance criteria
A fresh database is accepted only when all Phase 1–3 canonical modules and headers are present, only approved static configuration is seeded, all operational/history tables contain zero records, first Administrator setup is securely controlled, and the source-level tests pass. Live Apps Script execution and Google Sheets runtime acceptance must be reported separately from source-level CI.
