# WP-MDB05 — Existing Data Migration Design

**Status:** In Progress — Design Only
**Start date:** 2026-12-25
**Current evidence checkpoint:** Source/target and field-level mapping design assembled; provisional static XLSX profile and exception ledger recorded; source-backed progress projection algorithm specified; live-source freshness and execution evidence remain Not Tested / Not Authorized  
**Branch:** `pms-multidb/project-isolated-databases`  
**Predecessor:** WP-MDB01–MDB04 Closed / Accepted
**Current branch HEAD at design baseline:** 8e117af27994e15e6e5b3e2b67504180726a8321  
**Successor:** Next authorized WP only  

## 1. Objective

Create a reversible project-by-project migration plan from the current shared spreadsheet structure into independent project databases while preserving record identity, history and references.

## 2. Included scope

- Inventory source rows and project ownership
- define per-table filtering and transformation
- map IDs and foreign keys
- handle global/shared rows
- preserve audit/history
- define control totals and checksums
- sequence writes and cutover
- rollback and source retention
- rehearsal plan and operator checklist.

## 3. Explicit exclusions

- Production migration
- deleting or modifying source rows
- automatic re-parenting
- changing business rules
- dropping history
- silent ID regeneration
- execution without explicit migration approval.

## 4. Required deliverables

- Evidence-backed work-package report and decision record.
- Traceable source/data-flow diagrams or matrices appropriate to this WP.
- Findings, assumptions, dependencies, risks and unresolved decisions.
- Test/verification plan and results, clearly distinguishing static, mock, runtime and live evidence.
- Updated development status, handoff and continuation prompt.
- Completed exit audit using `MULTI_DATABASE_WORK_PACKAGE_EXIT_AUDIT_TEMPLATE.md`.

## 5. Acceptance / exit criteria

- Every table/record class has a migration disposition
- source-to-target mapping is complete
- control totals and reconciliation rules are measurable, multiplicity-aware and account for every source row exactly once
- ID/reference preservation rules and measurable rehearsal assertions fully specified; actual proof is deferred to a separately authorized test-copy rehearsal
- existing-project migration reuses the MDB04 role initializer/verifier without creating duplicate Projects rows or Project_IDs; rollback and recovery paths are specified with explicit pre-/post-cutover write boundaries; actual restoration proof is deferred to a separately authorized rehearsal
- duplicate/partial/retry behavior defined
- owner explicitly approves migration plan.

## 6. Exit audit and moving-forward decision

The exit audit must record exact branch and commit, each criterion as Pass / Fail / Partial / Not Tested / N/A, evidence paths, tests and limitations, scope compliance, open risks, and an explicit decision: Close / Close with accepted residual risks / Rework / Block / Hold.

**Forward gate:** This WP can produce a plan only. Any actual test-copy or production migration requires a separately authorized execution plan; production cutover always needs explicit approval.

## 7. Monitoring

- Start date: 2026-12-25
- Current status: In Progress — Design Only
- Evidence produced: source-to-target disposition matrix; field-level mapping specification; static sample profile and exception ledger; identity/reference/history preservation rules; reconciliation/rollback/rehearsal plan; decision and risk register
- Findings opened / closed: 8 mapping/evidence dependencies plus 9 sample exception/information entries / 0 closed by live-source evidence
- Tests: Not run; no data movement authorized
- Blockers: confirm authoritative source snapshot/freshness; resolve two duplicate Audit_ID groups, fourteen approved cross-project progress references, Approval_ID date-type anomaly, legacy token transition; PMO_Snapshots has a defined selector but zero sample rows for empirical verification; backup verification and full transformation profiling remain Not Tested
- Exit audit: Not started
- Owner decision: Design package not yet presented for acceptance


## 8. Opening checkpoint — 2026-12-25

WP-MDB05 was opened in design-only mode after explicit continuation from the accepted MDB04 closure. The first design baseline is recorded in:
- DOCUMENTATION/WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
- DOCUMENTATION/WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
- DOCUMENTATION/WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
- DOCUMENTATION/WP-MDB05_DECISION_AND_RISK_REGISTER.md

The design covers every source table/record class, CENTRAL/PROJECT/source-retention disposition, scope predicates, identity/reference/history rules, control totals, batch idempotency, recovery boundaries and future rehearsal scenarios. Actual row-level mapping remains conditional on an authorized source snapshot. No data was read, copied, modified or moved. No tests were run. This opening checkpoint is not an exit audit or owner acceptance.


## 9. Static sample evidence boundary — 2026-12-25

The Library workbook CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx was inspected offline. It is a static uploaded Excel copy, not a live Sheets read and not confirmed as the final migration source. It contains 32 tabs (30 application tabs / 469 headers plus Roles and Import_Export_History), 572 application rows, three Projects rows, six Roles rows and zero Import_Export_History rows. Sample findings are detailed in the static profile/exception ledger: two non-identical duplicate Audit_ID groups; fourteen Approved cross-project Progress_Updates references with parent-chain mismatch; one valid Activity-only rejected log and one invalid Module-only rejected log; one date-typed Approval_ID; and three published decks with legacy 32-hex tokens. No data was changed or moved.

The design package may specify how future test-copy rehearsal will prove identity preservation and rollback, but cannot claim that migration integrity or rollback has been proven until an explicitly authorized rehearsal is executed and read back. The sample file's freshness, relation to the live workbook, Drive/Sheets metadata, ACLs and completeness remain Not Tested.


## 10. Field-level mapping and sample exception checkpoint — 2026-12-25

Added:
- DOCUMENTATION/WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
- DOCUMENTATION/WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md

The field-level specification covers all 30 V8 source tables, source-only retention tabs, CENTRAL/PROJECT selectors, source primary keys, exact field-preservation defaults, central appended fields and new infrastructure population rules. The static sample report applies the source primary-key map to 572 application rows: no blank keys, two duplicate Audit_ID groups and one date-typed Approval_ID. It also records fourteen approved cross-project Progress_Updates references with parent-chain mismatch, one valid Activity-only rejected log, one invalid Module-only rejected log, and three legacy published-deck tokens requiring controlled hash-only index migration. These findings are sample-only and are not confirmed against the live source.

**Exit status:** Mapping completeness is Partial: table-level and field-level rules are documented, but duplicate audit identity disposition, progress exception disposition, Approval_ID key mapping, source freshness and backup identity remain open. Project_Health is an additional open contract conflict: MDB02 requires a derived read-model, while V8 only stores/updates/filters a value and no derivation function was located. Legacy values are retained in source evidence only pending an approved derivation contract. The source-backed Overall_Planned_Progress / Overall_Actual_Progress calculation is now documented from the current read-only WBS projection functions; provenance enum/integration and fixture parity remain open. PMO_Snapshots selector is defined from MDB01 (Project_ID=PORTFOLIO for CENTRAL; real Project_ID for PROJECT), but no sample rows exist to exercise it. Owner acceptance is not requested at this checkpoint.


## 11. Reconciliation proof requirement — 2026-12-25

The reconciliation plan now requires migration-evidence-only Source_Row_Identity for each source row and mutually exclusive/exhaustive dispositions MIGRATED, SOURCE_ONLY_RETAINED or QUARANTINED. Exact key-set equality alone is insufficient for duplicate-key source groups. Every migrated row must map to one target locator/checksum; every held row must remain in verified source retention with a reason. These are design acceptance requirements; no reconciliation was executed.


## 12. Existing-project bootstrap sequence — 2026-12-25

The migration design now explicitly distinguishes existing-project migration from new-project Save Project provisioning. It preserves each existing central Projects row and Project_ID, reserves a new Project_Database_ID/operation in CENTRAL, creates one PROJECT workbook through the accepted MDB04 role initializer/verifier, writes one metadata binding row, loads/reconciles project data, and activates only after the separate lifecycle/data-integrity gates pass. No duplicate Projects row, new Project_ID or creator assignment is created. This sequence is not executed or authorized for live/test data movement.


## 13. Source-backed progress projection design checkpoint — 2026-12-25

Static source review identified and documented the current read-only progress projection functions in `SOURCE_CODE/Database.gs` and `SOURCE_CODE/ProgressMeasurement.gs`. The field-level mapping now specifies the exact active-scope, parent-chain, manual/technical/legacy weight, quantity/duration, childless Activity/Module, Task measurement, two-decimal precision and unavailable/degraded rules for CENTRAL Overall_Planned_Progress and Overall_Actual_Progress.

This closes algorithm definition only. It does not establish runtime parity, live source freshness, project data completeness, watermark capture, or successful central aggregation. The target's five summary provenance fields remain required. Project_Health is a separately stored source metadata field and is not calculated by the progress summary function; its existing-project preservation policy must be made consistent with MDB04's new-project initialization rule before execution. No source or test changes were made; no tests or live operations were performed.


## 14. Project_Health metadata disposition — 2026-12-25

The source API accepts Project_Health as a separately stored project metadata field and portfolio views read/filter it. The source WBS progress summary function does not calculate Project_Health. The field-level mapping therefore preserves existing Project_Health values exactly during migration (including blank/null distinction) and prohibits deriving it from planned/actual progress. MDB04's accepted blank initial state for newly provisioned projects remains unchanged. This resolves the mapping-policy ambiguity at design level; no source or data was changed.


## 15. Project_Health contract conflict supersession — 2026-12-25

This section supersedes Section 14's initial metadata-preservation conclusion. Cross-review against the accepted MDB02 ADR Section 19.11 found that target Project_Health is explicitly a derived read-model field. Current V8 source only stores/updates/filters Project_Health and no derivation function was found. Accordingly, preserve legacy values in source-retention evidence only; do not publish them in target CENTRAL as verified health. MDB05-O10 is open and blocks complete Projects-field mapping until a derivation/source contract is evidenced and approved. No source/data change occurred.
