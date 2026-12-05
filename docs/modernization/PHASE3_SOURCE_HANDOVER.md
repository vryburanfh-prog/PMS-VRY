# Phase 3 Source Handover and Release Hold

**Checkpoint date:** 2026-12-05  
**Pull request:** #105 — Phase 3 scheduling, progress standards and API architecture foundation  
**Branch:** pms-modernization/phase3-scheduling-progress-api-foundation  
**Status:** Draft / open / unmerged  
**Deployment status:** Not deployed to production; no live spreadsheet data has been changed.

## 1. What this handover covers

This document records the source-level work that can be handed over for review and the conditions that still prevent Phase 3 from being called release-complete. It is not a production deployment authorization.

The current Phase 3 source includes:
- Main WBS → Activity → Sub-Activity → Task hierarchy, with Activity-only execution supported when no Sub-Activities or Tasks are needed
- Weighted progress roll-up, including accepted-quantity leaf execution
- Scheduling, dependencies, baselines, EVM and governed change-set workflows
- Project-scoped ownership and archived-ancestor validation
- Re-parent preflight for Activity, Sub-Activity and Task nodes where governed references retain prior ancestry
- Compensating rollback for shared save/delete transactions, EVM transactions, change sets, execution-child saves, dependencies and progress recalculation
- Versioned API request validation and 89 endpoint-specific response schemas
- Scoped CSV export and source-level parity checks across the main and presentation clients

## 2. Latest source verification

The current PR head after response-contract expansion is `177c094dcf93de10abdade08cd2b0262686beaf9`. It adds 25 read-response contracts to the prior registry, bringing the total from 64 to 89. Exact-head CI: Project Controls 518 passed / 0 failed (run #47452010522); Project Health 175 passed / 0 failed (run #47452010550); PMO Snapshot Integrity 187 passed / 0 failed (run #47452010592). Total: 880 passed / 0 failed.


The latest code checkpoint before the documentation-only handover update is:
- Code/test commit: 708c5d2ab9129275c38b6bc0ba93131fea4466e9
- Project Controls: 516 passed, 0 failed
- Project Health: 175 passed, 0 failed
- PMO Snapshot Integrity: 187 passed, 0 failed
- Total: 878 passed, 0 failed

These are automated repository tests. They do not prove deployed Apps Script behavior, actual Google account permissions, browser acceptance against the deployed app, or migration correctness against a live spreadsheet.

## 3. Release gates still open

Do not remove the Draft/release hold while any of these remain unresolved:
1. Durable idempotency for ordinary legacy mutations. V2 request IDs remain correlation identifiers; they are not universal idempotency keys.
2. Complete cross-module reference and side-effect matrix for all archive, delete, restore and re-parent paths.
3. Exhaustive failure-injection coverage for every individual business transaction. Shared primitives and major transaction families have coverage, but not every endpoint has been independently fault-injected.
4. Remaining meaningful endpoint response schemas beyond the current 64.
5. Full dashboard, Gantt, progress, EVM, report and export parity across both clients.

## 4. Acceptance that must be performed outside this source-only workflow

The following are explicitly **not verified** here:
- Apps Script deployment and execution in the target Google account
- Real-user identity, role and project-assignment checks in the deployed web app
- Browser acceptance of dashboard, Gantt, presentation/deck, reports and CSV exports
- Migration rehearsal against a disposable copy of the actual Google Sheets database
- Restore/recovery rehearsal using a real backup copy

Because live testing is not available in this workflow, these checks are skipped rather than represented as passed.

## 5. Safe handover sequence after source gates close

1. Keep PR #105 unmerged until the source release gates above are closed and the PR head has fresh green CI.
2. Create and verify a separate backup copy of the target Google Sheets database. Do not use the production spreadsheet as a test fixture.
3. Use a disposable spreadsheet copy with the same tab names and headers for migration rehearsal. Verify required headers and optional legacy tabs against the schema migration runbook.
4. Deploy a test version of the Apps Script web app against the disposable spreadsheet and verify execution identity, authorization, hierarchy saves, progress roll-up, dependency changes, EVM, reports and exports.
5. Record the test deployment URL/version, spreadsheet copy identifier in the operator's secure records, test account roles, test results, and any migration warnings. Do not put credentials or secret IDs in this repository.
6. Rehearse the documented restore procedure against the disposable spreadsheet and verify that the backup is usable.
7. Only after those checks pass should the PMO owner authorize production deployment and a controlled production migration.

## 6. Cost and safety constraints

- Continue using the existing free GitHub Actions workflows; do not enable paid runners, paid integrations or spending-limit increases.
- Do not commit source credentials, OAuth tokens, spreadsheet IDs that are intended to remain private, or user data.
- Do not deploy or mutate production data as part of source-only verification.
- Treat missing or inconsistent project ownership, archived ancestry, and uncertain transaction journals as fail-closed conditions requiring reconciliation.

## 7. Related documents

- [Phase 3 Roadmap](ROADMAP.md)
- [Phase 3 API Inventory](PHASE3_API_INVENTORY.md)
- [Phase 3 Schema Migration Runbook](PHASE3_SCHEMA_MIGRATION_RUNBOOK.md)
- [Phase 3 Change Set Contract](PHASE3_CHANGE_SET_CONTRACT.md)
