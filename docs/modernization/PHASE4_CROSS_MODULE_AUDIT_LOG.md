# Phase 4 — Cross-Module Integration Audit Log

## Scope and verification boundary

This log records source-level findings and regression coverage on the Phase 4 branch. It is not a runtime acceptance report. No production deployment, live database mutation, or disposable-spreadsheet rehearsal was performed.

## Transaction and rollback safeguards

- Change Set journal lookup and writes reject duplicate Change_Set_ID rows and project/change-request ownership mismatches.
- The execution path verifies that an existing journal row is bound to the same Project_ID and Change_Request_ID before replay.
- Change Set target reads reject duplicate domain record IDs rather than silently selecting the first matching row.
- Before-image restoration validates that the snapshot's domain record ID and project owner match the requested rollback target. If a target row already exists, duplicate IDs are rejected and its current project owner must match before restoration can update it.
- The regression suite asserts these snapshot identity and ownership checks.
- Uncertain final commit-journal writes remain intentionally non-compensating: after business operations and audit have been written, the code does not guess whether the final journal write persisted. Such cases remain blocked for Administrator reconciliation.
- The read-only journal reconciliation procedure is documented in PHASE4_CHANGE_SET_JOURNAL_RECONCILIATION_RUNBOOK.md. No automated repair endpoint or live recovery rehearsal is claimed.

## Authorization and reporting consistency

- Project overview, Gantt, progress/weekly report, schedule-risk, cross-module, executive dashboard, financial fallback, and portfolio export checks use explicit Boolean permission/global-viewer flags where reviewed.
- Governance reads now require explicit Boolean module view permission; Administrator approval/delegation/skip exceptions require isAdmin === true.
- Financial/procurement permission fallback and portfolio CSV export now require an explicit Boolean global-viewer flag.
- Regression coverage was added for truthy non-Boolean global-viewer and Administrator flags in reporting and governance paths.
- The executive dashboard's latest-progress selection was previously corrected to use the newest dated progress log and the persisted Reported_Progress_Pct field, with legacy fallbacks.
- These checks are source-level contracts; actual Google account identity, permission propagation, and UI behavior remain unverified.

## Reference and archive consistency

- Main WBS and legacy Sub WBS archive/delete protections include Deliverables and Milestones.
- Execution-node archive checks retain historical progress, quality, acceptance, EVM, Unified Action, and schedule-dependency references; restore paths validate project and parent ancestry.
- Generic Change Set deletion continues to block Main WBS and Activity deletion in favor of the dedicated workflow, preserving project progress recalculation and compensation.
- The audit is still open for additional cross-module reference families and all transaction side effects. No blanket claim of complete referential-integrity coverage is made.

## Legacy schema evidence

- The original repository import commit contains Database.gs.txt and InitialSetup.gs.txt. The former defines legacy tab names but does not provide complete ordered header inventories; the latter is an Administrator bootstrap only.
- The earlier fresh-phase1-3-database-initialization branch contains the same legacy Database.gs tab configuration and a fresh-install specification, but no authoritative full header manifest.
- The historical repository tree includes the previously removed PMS_Source Code.zip artifact, but it is not restored to the active branch. The current source-accessible evidence does not establish exact ordered headers for the 18 required tables.
- PHASE1_5_DATABASE_SCHEMA_MANIFEST.json therefore remains DRAFT_INCOMPLETE. Do not infer missing headers from current record properties or additive migration fields.

## Current CI evidence

At commit bdf92380fdc5e50f6031cb8e0f7052839536685f, the latest push and pull-request workflow jobs completed successfully:
- Project Controls: 634 passed, 0 failed.
- Project Health: 216 passed, 0 failed.
- PMO Snapshot Integrity: 190 passed, 0 failed.
- Total: 1,040 passed, 0 failed.

## Outstanding release limitations

1. Continue auditing all remaining cross-module references, side effects, and rollback compensation.
2. Design and test controlled Administrator reconciliation for uncertain Change Set journal states.
3. Recover authoritative ordered headers for the 18 required legacy tables or formally retain the schema evidence gap.
4. Real Apps Script runtime, real identity/role authorization, browser acceptance, and disposable Google Sheets migration/restore rehearsal remain unverified and are excluded from this source-only work.

## Rollback compare-before-restore guard

- Change Set rollback now carries the originating Change_Set_ID and operation type into the adapter restore path.
- An existing row is treated as already restored only when its complete stored record matches the before-image. A delete rollback will not overwrite a replacement row that appeared after deletion.
- An update rollback restores an existing row only when its Change_Set_ID still identifies the transaction being reversed and its Record_Revision is exactly the expected post-update revision. A changed or foreign replacement row is blocked for Administrator reconciliation instead of being overwritten.
- Missing rows are still restored from the validated before-image, preserving compensation for a partially persisted delete.
- Added regression coverage for the compare-before-restore contract. Exact-head CI is pending; no runtime or live-sheet recovery test is claimed.

## Exact-head validation after rollback guard

At code head `67757cb23b68c7bf164a200c4fd81e2712e1ee0a`, all three required source-level workflows passed:
- Project Controls: 635 passed, 0 failed.
- Project Health: 216 passed, 0 failed.
- PMO Snapshot Integrity: 190 passed, 0 failed.
- Total: 1,041 passed, 0 failed.

The first validation attempt exposed two stale source-test selectors after the adapter restore signature changed; those selectors were updated and the exact-head rerun passed. The final PR head may include a later documentation-only commit; code tested above is unchanged by that documentation update.

## Financial KPI field parity correction

- The Project Register portfolio API previously aggregated `Approved_Budget` and `Actual_Expenditure` from Financial_Monitoring, while the dedicated Financial Monitoring save API and UI persist `Budget_Amount` and `Actual_Spend`.
- Portfolio financial KPI aggregation now uses `Budget_Amount` and `Actual_Spend`, matching the actual record contract. Nullable aggregation remains in place so empty or incomplete financial coverage is not converted to zero.
- Regression coverage checks parity between the portfolio aggregation and Financial Monitoring write fields, and the related executive portfolio contract assertion was updated.
- Exact-head validation at `fa9e1cfbb307260b58a791828fb7d9302286e6e4`: Project Controls 636/636, Project Health 217/217, PMO Snapshot Integrity 190/190; total 1,043 passed, 0 failed.

## Portfolio currency comparability guard

- Executive dashboard, executive report text, PMO digest, and Project Register portfolio financial KPIs now require every visible project to declare the same non-empty currency before presenting a summed portfolio financial total.
- Mixed or missing project currencies cause portfolio-level budget, committed, actual, and variance totals to remain unavailable rather than summing unlike currencies without an exchange-rate policy. Per-project financial values remain visible in their own project context.
- The executive dashboard labels the portfolio currency; the PMO digest states when currency is mixed or missing.
- Added regression coverage for mixed-currency totals and updated source-level test harnesses to include the shared currency helper.
- Exact-head validation at `c5e20e7dd2d316a52038e5f0dcdad02061ecb6c0`: Project Controls 638/638, Project Health 219/219, PMO Snapshot Integrity 191/191; total 1,048 passed, 0 failed.
