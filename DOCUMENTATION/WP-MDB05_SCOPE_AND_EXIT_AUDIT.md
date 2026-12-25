# WP-MDB05 — Existing Data Migration Design

**Status:** In Progress — Design Only
**Start date:** 2026-12-25
**Current evidence checkpoint:** Owner-confirmed static sample; field-level mapping; source-backed progress projection; Client Presentation retirement/V9-V2 manifests; Approval_ID replacement mapping; PPC_HEALTH_V1 proposal; controlled write-freeze strategy. Live source freshness, backup, execution and runtime evidence remain Not Tested / Not Authorized.  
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
- Findings: see MDB05 decision/risk register; Client Presentation feature retirement is accepted at design level; progress projection algorithm is specified; PPC_HEALTH_V1 is proposed for owner review; Approval_ID replacement mapping is defined subject to next-unused key scan
- Tests: Not run; no data movement authorized
- Blockers: verify the exact live execution snapshot and source-retention backup; confirm whether owner-reported manual-deletion exceptions persist in live source and account for every row; scan the full snapshot before assigning the next-unused APR replacement ID; obtain owner approval of PPC_HEALTH_V1 thresholds/baseline/data-completeness rules; complete summary watermark/provenance integration, full type-transformation fixtures and authorized non-production rehearsal. PMO_Snapshots selector is defined but has zero sample rows in the sample.
- Exit audit: Not started
- Owner decision: Item-specific directions recorded; whole WP-MDB05 design acceptance not yet requested


## 8. Opening checkpoint — 2026-12-25

WP-MDB05 was opened in design-only mode after explicit continuation from the accepted MDB04 closure. The first design baseline is recorded in:
- DOCUMENTATION/WP-MDB05_SOURCE_TO_TARGET_MIGRATION_MATRIX.md
- DOCUMENTATION/WP-MDB05_IDENTITY_REFERENCE_AND_HISTORY_PRESERVATION.md
- DOCUMENTATION/WP-MDB05_RECONCILIATION_ROLLBACK_AND_REHEARSAL_PLAN.md
- DOCUMENTATION/WP-MDB05_DECISION_AND_RISK_REGISTER.md

The design covers every source table/record class, CENTRAL/PROJECT/source-retention disposition, scope predicates, identity/reference/history rules, control totals, batch idempotency, recovery boundaries and future rehearsal scenarios. Actual row-level mapping remains conditional on an authorized source snapshot. No data was read, copied, modified or moved. No tests were run. This opening checkpoint is not an exit audit or owner acceptance.


## 9. Static sample evidence boundary — 2026-12-25

The owner confirms CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx is a downloaded copy of the updated Google Sheets database supplied as a sample. It was inspected offline as a static Excel copy, not as a live Sheets read or verified final execution snapshot. It contains 32 tabs (30 application tabs / 469 headers plus Roles and Import_Export_History), 572 application rows, three Projects rows, six Roles rows and zero Import_Export_History rows. Sample findings are detailed in the static profile/exception ledger: two non-identical duplicate Audit_ID groups; fourteen Approved cross-project Progress_Updates references with parent-chain mismatch; one valid Activity-only rejected log and one invalid Module-only rejected log; one date-typed Approval_ID; and three published decks with legacy 32-hex tokens. No data was changed or moved.

The design package may specify how future test-copy rehearsal will prove identity preservation and rollback, but cannot claim that migration integrity or rollback has been proven until an explicitly authorized rehearsal is executed and read back. The sample file's freshness, relation to the live workbook, Drive/Sheets metadata, ACLs and completeness remain Not Tested.


## 10. Field-level mapping and sample exception checkpoint — 2026-12-25

Added:
- DOCUMENTATION/WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md
- DOCUMENTATION/WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md

The field-level specification covers all 30 V8 source tables, source-only retention tabs, CENTRAL/PROJECT selectors, source primary keys, exact field-preservation defaults, central appended fields and new infrastructure population rules. The static sample report applies the source primary-key map to 572 application rows: no blank keys, two duplicate Audit_ID groups and one date-typed Approval_ID. It also records fourteen approved cross-project Progress_Updates references with parent-chain mismatch, one valid Activity-only rejected log, one invalid Module-only rejected log, and three legacy published-deck tokens requiring controlled hash-only index migration. These findings are sample-only and are not confirmed against the live source.

**Exit status:** Mapping completeness is Partial: table-level and field-level rules are documented, but duplicate audit identity disposition, progress exception disposition, Approval_ID key mapping, source freshness and backup identity remain open. Project_Health is now addressed by proposed PPC_HEALTH_V1, a rules-based multi-dimensional RAG standard. It remains owner-review only: thresholds, baseline precedence, applicability and freshness/data-completeness gates are not yet approved. Legacy V8 health values are preserved only in source-retention evidence. The Overall_Planned_Progress / Overall_Actual_Progress projection algorithm is separately documented; provenance integration and fixture parity remain open. PMO_Snapshots selector is defined from MDB01 (Project_ID=PORTFOLIO for CENTRAL; real Project_ID for PROJECT), but no sample rows exist to exercise it. Owner acceptance is not requested at this checkpoint.


## 11. Reconciliation proof requirement — 2026-12-25

The reconciliation plan now requires migration-evidence-only Source_Row_Identity for each source row and mutually exclusive/exhaustive dispositions MIGRATED, SOURCE_ONLY_RETAINED or QUARANTINED. Exact key-set equality alone is insufficient for duplicate-key source groups. Every migrated row must map to one target locator/checksum; every held row must remain in verified source retention with a reason. These are design acceptance requirements; no reconciliation was executed.


## 12. Existing-project bootstrap sequence — 2026-12-25

The migration design now explicitly distinguishes existing-project migration from new-project Save Project provisioning. It preserves each existing central Projects row and Project_ID, reserves a new Project_Database_ID/operation in CENTRAL, creates one PROJECT workbook through the accepted MDB04 role initializer/verifier, writes one metadata binding row, loads/reconciles project data, and activates only after the separate lifecycle/data-integrity gates pass. No duplicate Projects row, new Project_ID or creator assignment is created. This sequence is not executed or authorized for live/test data movement.


## 13. Source-backed progress projection design checkpoint — 2026-12-25

Static source review identified and documented the current read-only progress projection functions in `SOURCE_CODE/Database.gs` and `SOURCE_CODE/ProgressMeasurement.gs`. The field-level mapping now specifies the exact active-scope, parent-chain, manual/technical/legacy weight, quantity/duration, childless Activity/Module, Task measurement, two-decimal precision and unavailable/degraded rules for CENTRAL Overall_Planned_Progress and Overall_Actual_Progress.

This closes the progress-algorithm definition only. It does not establish runtime parity, live source freshness, project data completeness, watermark capture or successful central aggregation. The five summary provenance fields remain required. Project_Health has since been addressed by the owner-authorized PPC_HEALTH_V1 proposal; owner acceptance of thresholds/baseline/freshness rules and implementation verification remain open. No source or test changes were made; no tests or live operations were performed.


## 14. Project_Health metadata disposition — 2026-12-25

This initial metadata-preservation recommendation is superseded by Section 15. The accepted MDB02 target rule requires Project_Health as a derived read-model; current V8 only stores/updates/filters it and no derivation function was found. Preserve legacy values in source-retention evidence only. MDB05-O10 remains open; no source or data was changed.


## 15. Project_Health contract conflict supersession — 2026-12-25

This section supersedes Section 14's initial metadata-preservation conclusion. The owner later directed introduction of a derived health algorithm; PPC_HEALTH_V1 is documented in the Project Health Derivation Standard. Preserve legacy values in source-retention evidence only; do not publish them as calculated target health. MDB05-O10 now covers owner acceptance of the proposed dimensions, tolerance bands, baseline precedence, applicability and freshness rules; no source/data change occurred.


## 16. Owner direction and revised scope checkpoint — 2026-12-25

The owner confirms the supplied Version12.23.2026.xlsx is a downloaded sample of the updated Google Sheets DB and is accepted as the static design reference. The native live-source identity/cut-off remains to be verified before migration.

The owner attributes duplicate Audit_ID and fourteen cross-project Progress_Updates findings to manual deletion/edit activity and states backend programming should be working normally. No backend defect/fix is assigned from these sample findings. This owner context is recorded as an attribution, not independent forensic proof. Preserve original rows and do not deduplicate/rewrite/reassign/replay. Recheck full live snapshot and keep invalid target rows outside active target structures unless a separate evidence-based owner-approved mapping is selected.

The owner approved generating a replacement Approval_ID for the date-typed sample key. Migration-only mapping candidate APR-0001 follows the source APR/four-digit convention, but execution must scan the full snapshot and reserve a deterministic next-unused key. Original source cell is untouched.

Client Presentation is retired from future active source/target design: remove all presentation APIs, routes, UI, module permission, project/central presentation tables and dedicated packaging. The Client system role and existing PPCS read-only access remain unchanged. Three legacy sample deck rows remain restricted source-only retained; no hash index is created. The prior token transition is removed from MDB05 blockers.

The owner authorized a proposed Project_Health algorithm. PPC_HEALTH_V1 is documented separately with multidimensional worst-dimension RAG and proposed 5%/10% schedule/cost bands. These default bands and baseline/applicability rules remain owner-review items; no code implementation or calculated target health is approved yet.

The controlled source write-freeze plus verified retention copy is selected as the future extraction method. No live source freeze, backup, live read or row movement occurred. MDB05 remains In Progress — Design Only; exit audit not started and owner has not accepted the whole package.


## 17. V9 / V2 target baseline and health proposal — 2026-12-25

Owner-directed Client Presentation retirement supersedes the MDB04 V1 manifest for future implementation. Active source target is V9 (29 tabs / 456 headers), CENTRAL V2 (15 / 222) and PROJECT V2 (21 / 373), with hashes recorded in the retirement change document. Legacy V8 Client_Presentations is recognized archive-only input; the three sample deck rows are source-retained and are not migrated or hashed. The Client role and PPCS access remain unchanged.

The owner's sample confirmation, exception explanation, Approval_ID replacement instruction and write-freeze selection are recorded in the owner decision record. Duplicate Audit_ID and cross-project Progress_Updates causes are owner-reported, not independently proven; they are not assigned as backend defects. Preserve affected rows and validate exact live snapshot before any target load. Approval_ID replacement must use a deterministic Source_Row_Identity mapping and a full-snapshot next-unused APR-#### scan; APR-0001 is a sample candidate only.

PPC_HEALTH_V1 is a proposed integrated health model, not approved implementation policy. The 5%/10% bands are proposed starting tolerances, not universal industry thresholds. Owner acceptance is still required before code. No source/test changes, tests, backup, live source freeze, Drive/Sheets access or data movement have been performed.


## 18. Project_Health proposal review gate — 2026-12-25

The owner has directed the introduction of an industry-aligned Project_Health algorithm. The proposed PPC_HEALTH_V1 multidimensional RAG standard is now documented separately. It resolves the design direction for the MDB02 derived read-model but is not yet an approved implementation rule. The 5%/10% tolerance bands are PMO starting proposals, not universal standards. Owner approval is required for the dimensions, schedule/cost thresholds, baseline precedence, project applicability, hard-stop conditions, freshness and minimum evidence coverage before implementation. No calculation code or live project-health values have been changed/generated.


## 19. Source freeze and retention protocol completed at design level — 2026-12-25

The owner selected controlled source write-freeze plus two retained artifacts (native Google Sheets/Drive copy and export) with independent, cell-type-aware verification. The reconciliation plan now specifies pre-freeze authorization, editor/automation pause, freeze evidence, snapshot identity/watermark, independent backup checks, transformation fixtures and failure/thaw rules. No live freeze, copy, export, access change or backup verification has occurred; those actions remain separately authorized.


## 20. Current verified MDB05 continuation checkpoint — 2026-12-25

**Repository HEAD:** `9869aea488d2635ec394ff3abe6311aeb0b5fe45` on `pms-multidb/project-isolated-databases` at this checkpoint.

Current deliverables:
- owner decision/direction record;
- Client Presentation retirement impact/change specification and superseding V9/CENTRAL V2/PROJECT V2 manifest counts/hashes;
- PPC_HEALTH_V1 proposed derived Project_Health standard;
- field-level V9/V2 mapping, including Role_Permissions exclusion for the retired Client_Presentation_Export module and source-only Client_Presentations retention;
- owner-authorized deterministic target Approval_ID replacement mapping using APR-#### and full snapshot next-unused scan;
- owner-selected controlled source-freeze, native retention-copy/export, independent backup verification, watermark and transformation-fixture protocol;
- updated MDB02/MDB04 supersession addenda and programme tracking/handoff documents.

Compare from prior recorded checkpoint `8f95f5cf7b54eb9ed70e4ae3d611760da5201b6b`: 70 commits ahead / 0 behind; 18 changed files, all under DOCUMENTATION/. No SOURCE_CODE, tests, workflow or deployment file changed. No tests were run. No live Sheets/Drive access, source freeze, backup creation, data movement, migration rehearsal, merge, deployment or cutover occurred.

WP-MDB05 remains In Progress — Design Only. The exit audit has not been started and the entire package has not been presented for owner acceptance.


## 21. Final documentation-only verification — 2026-12-25

**Verified HEAD:** `33e204ffeefc771e9e13ba3f46c9a977c98189e2` on `pms-multidb/project-isolated-databases`. Compare from `8f95f5cf7b54eb9ed70e4ae3d611760da5201b6b`: 77 commits ahead / 0 behind; 18 changed files, all within DOCUMENTATION/. No non-documentation files changed.

The final review added explicit data-coverage limits for PPC_HEALTH_V1 (baseline snapshots, quality inspection evidence, resource availability, and PV/EV/AC limitations), kept historical Audit_Logs presentation actions for audit lineage, and reconciled the Approval_ID replacement-key rule in the field mapping, migration matrix, sample ledger and identity rules.

This checkpoint is documentation-only. No source/test/manifest code, tests, live Sheets/Drive operations, write freeze, backup, data movement, migration rehearsal, merge, deployment or cutover occurred. WP-MDB05 remains In Progress — Design Only; package exit audit not started.

## 16. PPC_HEALTH_V1 owner approval and MDB05-O10 closure — 2026-12-25

The owner approved PPC_HEALTH_V1 as the starting PMO Project_Health policy, including the 5%/10% schedule-slippage and cost-overrun default bands. The approval includes the documented five dimensions, worst-dimension severity precedence, hard-stop overrides, baseline and applicability rules, same-source/watermark freshness controls, fail-closed completeness behavior and explicit data-coverage limitations. MDB05-O10 is closed at the design/owner-policy level.

The approved defaults remain subject to stricter formally approved project/contract/funding/milestone/compliance tolerances. Missing or stale mandatory evidence cannot produce On Track. No fixed universal freshness duration is inferred; CURRENT requires a consistent verified source read and watermark/as-of context as specified in the standard.

**Exit-audit impact:** the Project_Health owner-policy dependency is resolved. This does not pass the MDB05 package exit audit. The exact live source snapshot, write-freeze/retention backup verification, complete execution-snapshot exception accounting, transformation fixtures, migration manifest/reconciliation proof and rehearsal evidence remain outstanding or not authorized. No source/test implementation, live operation, migration, merge, deployment or cutover occurred.

