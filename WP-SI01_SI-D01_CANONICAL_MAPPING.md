# WP-SI01 — SI-D01 Canonical Procurement & Financial Mapping

**Status:** Approved mapping baseline for source-only compatibility work — 2026-12-19  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Evidence:** `DatabaseSchema.gs`, `Code.gs`, `WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md`, sample workbook header inventory.  
**Scope:** Static source mapping and regression design. The sample workbook is not proof of the live workbook's current headers.

## 1. Approved principles

1. Preserve the existing physical headers and all historical identifiers.
2. Expose one canonical Phase 10 API model, with a storage adapter that detects the physical header set and maps only semantically equivalent fields.
3. Never treat a missing physical header as permission to silently drop a required value. Return a clear schema-contract error before mutation if a required canonical field cannot be persisted safely.
4. Do not invent equivalence between operational quantities, costs, statuses or narrative fields. Unmapped values must be reported as unsupported for that physical schema variant, not coerced.
5. Financial identity must round-trip using the physical ID column that exists: prefer canonical `Financial_ID` when present; otherwise use legacy `Financial_Record_ID`. Reads must normalize either to API `Financial_ID`, while retaining the original physical key and detecting duplicates. Do not create a second identity column automatically.
6. Source-level adapters and tests may be implemented on the approved branch. Adding headers, backfilling, rewriting IDs, or migrating live rows remains separately gated.

## 2. Procurement mapping

| Canonical API field | Existing physical field | Classification | Approved behavior |
|---|---|---|---|
| `Procurement_ID` | `Procurement_ID` | Exact identity | Read/write directly. |
| `Project_ID` | `Project_ID` | Exact identity | Read/write directly; retain project ownership checks. |
| `Main_WBS_ID` | `Related_Main_WBS_ID` | Candidate equivalent | Map only after confirming source usage treats both as the same Module reference; until verified in all consumers, expose as compatibility read and do not overwrite a populated legacy value with blank. |
| `PO_Or_Reference` | `Purchase_Order_Number` | Partial semantic equivalent | Read as legacy fallback; write only when canonical field absent and payload is explicit. Preserve original purchase-order number. |
| `Vendor_Or_Carrier` | `Supplier_Or_Vendor` | Partial semantic equivalent | Read as legacy fallback; do not discard distinction between supplier and carrier in historical data. |
| `Item_Description` | `Item_Description` | Exact | Read/write directly. |
| `Expected_Delivery_Date` | `Expected_Delivery_Date` | Exact | Read/write directly. |
| `Remarks` | `Remarks` | Exact | Read/write directly. |
| `Quantity` | `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity` | **Not equivalent** | No single-field mapping. Keep all stage quantities distinct; no aggregation or default selection. |
| `Unit_Cost`, `Total_Cost` | No equivalent field in current manifest | **Unmapped** | Do not silently drop or derive from unrelated fields. Require canonical headers or an explicitly approved additive migration before enabling these writes on a legacy-only sheet. |
| `Delivery_Status` | `Manufacturing_Status`, `Logistics_Status` | **Not equivalent without rule** | Preserve both legacy states; do not map one status to another or collapse manufacturing and logistics status. |
| `Item_Category`, `Related_Sub_WBS_ID`, `Actual_Delivery_Date` | No canonical Phase 10 field | Legacy-only | Preserve on update; adapter must not blank or remove fields not supplied by canonical API. |

## 3. Financial mapping

| Canonical API field | Existing physical field | Classification | Approved behavior |
|---|---|---|---|
| `Financial_ID` | `Financial_Record_ID` | Legacy identity alias | Normalize legacy ID to API `Financial_ID`; update/delete using the actual physical ID header; detect missing/duplicate IDs. |
| `Project_ID` | `Project_ID` | Exact | Read/write directly. |
| `Cost_Category` | `Budget_Category` | Candidate equivalent | Read as legacy fallback; preserve original field. |
| `Budget_Amount` | `Approved_Budget` | Candidate equivalent | Read as legacy fallback; preserve numeric value and zero distinctly from missing. |
| `Actual_Spend` | `Actual_Expenditure` | Candidate equivalent | Read as legacy fallback; preserve numeric value and zero distinctly from missing. |
| `Committed_Amount` | `Committed_Cost` | Candidate equivalent | Read as legacy fallback; do not infer from procurement commitments. |
| `Financial_Status` | `Payment_Status` | **Not equivalent** | Payment progress is not overall financial health; keep separate and do not map. |
| `Main_WBS_ID`, `Line_Item_Description` | No equivalent field in current manifest | **Unmapped** | Do not substitute Payment_Milestone or another field without a confirmed business rule. |
| No direct canonical field | `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone` | Legacy-only | Preserve on update; retain for legacy portfolio/report consumers. |

## 4. Storage adapter requirements

- Determine available headers once per operation and build an explicit physical-field map; do not depend on column positions.
- For updates, merge the canonical payload with the existing physical record so legacy-only fields not represented by the API are preserved.
- Select the physical identity column using the exact available header (`Financial_ID` first, else `Financial_Record_ID`). Never generate an ID against a nonexistent header.
- Read paths return canonical aliases without deleting the physical legacy keys; consumers must use the canonical projection while reports/exports retain raw legacy fields where compatibility requires it.
- Validate that all required fields for the requested operation have a safe physical destination before the first write. If not, fail closed with the missing canonical fields and detected schema variant.
- Use no automatic header append, rename, reorder, ID backfill, or data migration.
- Audit records should include the actual physical tab and physical identity value; canonical API response may additionally return the normalized ID.

## 5. Required regression matrix

| Physical schema variant | Expected behavior |
|---|---|
| Canonical-only Phase 10 headers | Canonical create/read/update/delete round-trip. |
| Legacy workbook headers | Read aliases; preserve legacy-only columns; permit only operations whose required fields have approved physical destinations; fail closed for unmapped required values. |
| Mixed canonical + legacy headers | Canonical field wins when populated; legacy is fallback only; conflicting populated values are surfaced as a reconciliation discrepancy, never silently overwritten. |
| Financial legacy identity only | Create, read, update and delete use `Financial_Record_ID`; API normalizes to `Financial_ID`. |
| Both financial identity headers | Detect conflicting IDs; do not guess which identity is authoritative. |
| Missing or duplicate identity header/value | Fail closed; no create/update/delete. |
| Duplicate canonical/legacy alias values | Report mismatch; do not silently choose a winner where both are populated and differ. |
| Historical raw report/export | Preserve access to all physical legacy fields; no historical row rewrite. |

## 6. Unresolved semantic decisions

The mapping above deliberately leaves quantity aggregation, status equivalence, WBS reference equivalence, procurement unit/total cost representation, and financial status/description fields unmapped pending source-wide consumer confirmation. The approved rule is to preserve rather than guess. A later additive schema proposal may address these fields, but it must include a dry-run reconciliation report, backup/restore plan and separate explicit approval.

## 7. Acceptance boundary

This document authorizes source-only adapter implementation and automated tests on the approved development branch. It does not authorize a live spreadsheet read/write, header change, migration, deployment, merge, or production action.

## 8. Source adapter implementation checkpoint — 2026-12-19

The first source-only adapter slice is implemented in Code.gs and covered by tests/phase10_schema_adapter.test.js. It detects headers, normalizes the approved aliases, supports the legacy Financial identity column, rejects duplicate/conflicting identities, and fails closed for unsupported nonblank write fields. The updater receives only mapped fields, leaving untouched legacy columns unchanged. CI passed: Database Schema Regression #29/#30 and WBS Leaf Regression #113. This does not complete SI-D01: legacy UI behavior, reconciliation reporting, mixed/canonical CRUD matrix and downstream consumer parity remain open. The physical 28-tab / 421-header manifest and all workbook data remain unchanged.

## SI-D01 schema-aware UI checkpoint — 2026-12-19 06:42 UTC

- Added a server-side write-compatibility report for Procurement and Financial forms based on the actual physical headers. No headers are created or modified.
- The module UI now displays a legacy-schema warning and hides create/edit forms and per-row Edit actions when the full form cannot be safely persisted. View and permitted Delete actions remain available. This prevents the UI from inviting writes that the adapter must reject.
- Added regression assertions for canonical/legacy capability evaluation, warning display and hidden Edit actions. Database Schema Regression #31, #32 and #33 passed; WBS Leaf Regression #114, #115 and #116 passed. The latest validation commit is e6f695b245a4b0844619bb2070859196e10fa209.
- This remains partial SI-D01 remediation. The legacy physical schema is intentionally read-only for full Phase 10 create/edit until a separately approved additive schema plan or a complete, semantically safe mapping exists. Read-only discrepancy reporting, mixed-schema conflict review, and broader consumer parity remain open.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD e6f695b245a4b0844619bb2070859196e10fa209 (2026-12-19T06:42:03Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 976 ahead / 0 behind. Full branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 fail-closed UI and compatibility refinement — 2026-12-19 08:14 UTC

- Refined the server-side schema capability calculation so optional WBS association and Financial line-item description columns do not unnecessarily disable create/edit. The actual write adapter still rejects any nonblank field without an approved physical destination before writing.
- Changed the Procurement/Financial UI fallback to **fail closed** when the schema compatibility report is missing or unavailable. Previously, a missing report could default the UI to write-enabled; that unsafe fallback is removed.
- Added regression assertions for optional-field treatment and missing-report fail-closed behavior.
- CI passed: Database Schema Regression #34 and #35; WBS Leaf Regression #117 and #118. #35 ran against current branch HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a`; #118 validated the UI commit `8194d853cc0d828c2e8596041c4d2afb729833ad`.
- The earlier SI-D01 UI safeguard remains: legacy schema create/edit and row Edit are disabled when required canonical fields cannot be safely stored; view and permission-authorized delete remain available.
- Still open: read-only alias-conflict and duplicate-identity discrepancy reporting; expanded canonical-only, legacy-only and mixed-schema CRUD round-trip tests; cross-module finance/procurement consumer parity; confirmation of actual sample workbook headers for every optional field. No live spreadsheet or deployment test occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `5d42e3b05bd3b9ccd4c9b31a4f575a6d2352ec3a` (2026-12-19T08:14:18Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 986 commits ahead / 0 behind. No open PR was present at verification. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No merge, deployment, live Sheets change, schema migration or paid service was used.


## SI-D01 read-only discrepancy diagnostics — 2026-12-19 08:15 UTC

Implemented:
- Added a pure, read-only project-scoped diagnostics builder for approved canonical/legacy alias conflicts, conflicting Financial identity values, and duplicate identity groups.
- The Procurement/Financial data API now returns separate `schemaDiagnostics` for each module. Diagnostics include counts and a bounded list of examples; they do not select a winning value or mutate records.
- Both module panels surface a reconciliation warning when discrepancies are detected. The warning explicitly states that no values were automatically changed.
- Added regression coverage for alias conflicts, conflicting IDs, duplicate IDs, project scoping, and non-mutation.
- CI passed: Database Schema Regression #36 and #37; WBS Leaf Regression #119 and #120. #37 validated HEAD `091f73d8616df163031f01cbb6383bc5167537b2`; #120 validated UI commit `4399e9d9b764853d4f45413dd2be0b4a3d187616`.

Remaining SI-D01 work: expanded canonical-only / legacy-only / mixed-schema CRUD round trips, broader duplicate identity coverage for all record types, consumer parity review across dashboards/reports/exports, and a documented read-only reconciliation output that can be reviewed before any future migration. This is not SI-D01 closure.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `091f73d8616df163031f01cbb6383bc5167537b2` (2026-12-19T08:15:46Z); base `main` `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 998 commits ahead / 0 behind; no open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. No live Sheets read/write, physical schema change, deployment, merge, or paid service.


## SI-D01 mixed-schema alias synchronization — 2026-12-19 08:16 UTC

A source review identified a mixed-schema edge case: when both a canonical column and its approved legacy alias exist, writing only the canonical column could leave the legacy mirror stale and cause a new read conflict. The adapter now synchronizes both physical columns for approved aliases when both are present. Existing conflicting values are still rejected before the update; no value is selected or overwritten automatically during conflict handling.

Regression tests cover:
- Mixed-schema Financial writes synchronizing canonical and legacy columns for the approved aliases.
- Pre-existing alias conflicts blocking the write.
- Existing legacy-only normalization and unmapped-field fail-closed behavior.

CI passed: Database Schema Regression #38 and #39; WBS Leaf Regression #121. #39 validated test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; #121 validated implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`.

Remaining: full CRUD round-trip coverage, schema-wide consumers, and review of optional legacy columns. SI-D01 remains In Progress. No live Sheets test or data/schema mutation occurred.

Verified checkpoint: approved branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `f85f0b63db46bc9a70edcaa49b8ce53908110777`; regression-test commit `f9e2d55ae5698f7678fd79df6d68157f6f4b5601`; base main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; branch comparison remains 998 ahead / 0 behind before this documentation checkpoint. No open PR. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 downstream consumer parity checkpoint — 2026-12-19 08:20 UTC

Implemented on the approved branch:
- Phase 12 safe row retrieval now detects Procurement and Financial tabs and applies the canonical read projection while retaining physical legacy fields. This covers scoped CSV exports without removing historical columns.
- Phase 14 safe row retrieval now applies the same canonical projection, so financial alert/burn calculations can consume approved legacy aliases and canonical-only records consistently.
- Project module reports now normalize Phase 10 rows before returning them, while preserving the original physical fields for historical report visibility.
- Portfolio financial aggregation now prefers canonical `Budget_Amount` / `Actual_Spend`, falls back to approved legacy `Approved_Budget` / `Actual_Expenditure`, and distinguishes an explicit zero from a missing canonical value.
- Added source regression coverage for Phase 12/14/report normalization and canonical-first portfolio totals.

CI passed:
- Database Schema Regression #40 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.
- Database Schema Regression #41 on test commit `0a165014d3869a4545fc98600a0c4413b05333bb`.
- WBS Leaf Regression #122 on implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`.

Important mapping boundary: legacy `Logistics_Status` and canonical `Delivery_Status` remain separate because the approved mapping explicitly says they are not equivalent. Legacy manufacturing/logistics status fields, staged procurement quantities, and legacy financial-only fields are not collapsed into canonical fields. The adapter continues to preserve raw physical fields and does not infer equivalence.

Remaining SI-D01: add deeper runtime-style CRUD round-trip tests for canonical-only, legacy-only and mixed schemas; audit all remaining Phase 10 field consumers and UI displays; review the portfolio procurement status KPI so it does not imply a false equivalence; prepare a read-only discrepancy export/reconciliation artifact. No live Sheets test, physical schema/data change, deployment, merge or paid service occurred.

Verified checkpoint: branch `pms-modernization/workspace-actions-and-compact-forms`; implementation commit `704cb3227b5cca43ab07321c773a508556bc2c03`; test commit `0a165014d3869a4545fc98600a0c4413b05333bb`; both database regression runs and WBS run passed. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.


## SI-D01 continuation checkpoint — 2026-12-19 (latest; supersedes earlier SI-D01 next-action notes)

**Scope and controls**
- Continued only WP-SI01 / SI-D01 on the approved branch `pms-modernization/workspace-actions-and-compact-forms`.
- Starting HEAD for this continuation: `b3a9bb718a28e3ea02598fc1035d022074a7a2d7`.
- No new branch, PR, merge, deployment, paid service, live Google Sheets read/write, physical schema change, or production operation.

**Implementation**
1. Corrected procurement status semantics across the server summary, PMO alerts, and Procurement panel. Missing `Delivery_Status` is now counted as unclassified rather than silently treated as Pending. `Logistics_Status` remains a separate operational field and produces a separate logistics-delay signal; it is never mapped to `Delivery_Status`.
2. The Procurement panel now displays Delivery Status and Logistics Status in separate columns. Its summary separately reports open deliveries, records without a delivery status, and logistics delays.
3. Added canonical-only, legacy-only, and mixed-schema round-trip regression coverage for Financial and Procurement adapters. Tests cover valid zero values, physical legacy field preservation, stage quantities, approved alias mirroring, unsupported-field fail-closed behavior, duplicate Procurement identities, and project-scoped diagnostics.
4. Added a permission-scoped, read-only Phase 10 reconciliation CSV API. The artifact contains project/tab/row references, issue types, identity-column names, field names, and recommended actions. It deliberately excludes cell values and financial amounts; it does not write a file or modify records.

**Verification**
- Database Schema Regression #45 passed on source implementation commit `c0508a31f59593848f93aa178be488060c402fd2`.
- WBS Leaf Regression #126 passed on the same source implementation commit.
- Database Schema Regression #46 passed on test commit `2ffa5fc061a8b9dad57f586bce8faa789c25e132`; 32 tests passed, 0 failed.
- The reconciliation export tests confirm project scoping, CSV escaping, permission checks, and omission of sample sensitive identity values from the export rows.
- These are GitHub automated source/regression checks. They are not Apps Script runtime, browser, live Google Sheets, or operational acceptance tests.

**Current disposition**
- SI-D01 remains **In Progress**; do not start SI-D02.
- WP-SI01 remains **In Progress**; WP-SI02–WP-SI06 remain **Not Started**.
- Remaining SI-D01 work: inspect all remaining UI/server consumers against the actual sample workbook header set; validate API/adapter create-read-update-delete orchestration through isolated runtime-style mocks (not live Sheets); decide whether to add a user-facing download control for the redacted reconciliation CSV; complete final security review of diagnostics/export permissions and bounded output.
- The repository sample workbook is not evidence of the current live workbook schema. No claim is made that the actual live spreadsheet has these headers.
- Preserve all existing project IDs, physical headers, stage-specific quantities, financial-only fields, and distinct status meanings. Do not automatically reconcile, migrate, backfill, rename, or append headers.

**Latest known source/test commit:** `2ffa5fc061a8b9dad57f586bce8faa789c25e132` (2026-12-19). Subsequent commits in this documentation update sequence only update tracking/handoff documents. Recheck the actual branch HEAD and CI before the next implementation step.


## SI-D01 continuation checkpoint — sample workbook alignment and read-only presentation (2026-12-19)

### Sample workbook header inspection (actual uploaded file)
Inspected `CENTRAL PROJECT REPORTING DATABASE - SAMPLE.xlsx` from its workbook bytes, not inferred from prior notes.
- Physical WBS tab names in the workbook are `Module`, `Activity`, and `Task`; source `DB_CONFIG.TABS` maps `MAIN_WBS` → `Module`, `SUB_WBS` → `Activity`, and `ACTIVITIES` → `Task`. The workbook has no separate `Main_WBS`, `Sub_WBS`, or `Activities_Schedule` tabs.
- The Phase 10 sample `Procurement_Logistics` tab has 17 physical headers: `Procurement_ID`, `Project_ID`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Item_Description`, `Item_Category`, `Supplier_Or_Vendor`, `Purchase_Order_Number`, `Required_Quantity`, `Ordered_Quantity`, `Delivered_Quantity`, `Outstanding_Quantity`, `Manufacturing_Status`, `Expected_Delivery_Date`, `Actual_Delivery_Date`, `Logistics_Status`, `Remarks`.
- The Phase 10 sample `Financial_Monitoring` tab has 12 physical headers: `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.
- Both Phase 10 sample tabs contain header rows but zero non-empty data rows. This validates the sample's header contract only; it is not evidence of the current live Google Sheet schema or its data.

### Source/UI changes
1. Phase 10 write compatibility now returns the exact available physical headers as read-only metadata; it does not add, rename, or mutate columns.
2. Procurement read view now derives columns from the physical headers. For the sample legacy schema it displays the staged required/ordered/delivered/outstanding quantities, manufacturing status, expected/actual delivery dates, and logistics status. It does not fabricate a single `Quantity`, `Unit_Cost`, `Total_Cost`, or `Delivery_Status` value.
3. Financial read view now displays physical legacy fields when present, including remaining budget, forecast cost, stored cost variance, payment milestone, and payment status. Calculated Budget − Actual variance is labeled separately from stored `Cost_Variance`.
4. Procurement summary now states that delivery status is not in the schema when the physical `Delivery_Status` header is absent. It does not count every row as a missing delivery status. `Logistics_Status` remains independent.
5. Added a user-facing **Download Redacted Reconciliation CSV** control. The export remains permission-scoped to both Procurement and Financial Monitoring view access, project-scoped, metadata-only, and read-only. It omits record IDs and cell values/financial amounts, exports at most 50 examples per issue type, and returns truncation metadata with a user notice.

### Test coverage and CI
- Added isolated mocked API create → update → delete round-trip tests for both canonical Procurement and Financial schemas.
- Added cross-project update rejection coverage.
- Added tests proving the sample legacy physical schemas reject both create and update attempts before any row write or audit event, because required canonical fields are not physically supported.
- Added sample-header contract and schema-driven UI tests, including distinct delivery/logistics status handling and redacted CSV download/truncation tests.
- Database Schema Regression #55 passed on test commit `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`: 39 tests passed, 0 failed.
- WBS Leaf Regression #134 passed on UI/source commit `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`.
- Source change commits in this checkpoint: compatibility header metadata `8ff4992bbff902babc0983f63d35f0fc697f57dd`; physical-header Procurement table `8ae30db3da33e49d57bbd6cf5f2b0ff9d19d4538`; physical-header Financial table `ff666bb4f4eb64e731d65bc940bfb499fe4a60a9`; status-schema semantics `c1ef0e934d673dab565c03854b07b121620a84af`; reconciliation export truncation metadata `37d3744589d55a5d61e0133d69d729d6e2d1cc05`; CSV download UI `d5e30f7c9b233780e8eefb4915262f235d0f92f6`; delivery-status blank-state refinement `7cfb7b84d5378fa942a2df6d26e4eb3a7776e2b8`; final tests `fc1ec244805d2f64d4940a9201b40d2d7c3f9cb7`.

### Current disposition and controls
- SI-D01 remains **In Progress**. WP-SI01 remains **In Progress**. Do not start SI-D02.
- Approved branch only: `pms-modernization/workspace-actions-and-compact-forms`.
- No merge, deployment, paid service, live Google Sheets read/write, browser acceptance test, schema migration, data migration, automatic reconciliation, or physical header changes were performed.
- Continue next with API permission/identity/transaction consistency review, adapter edge cases against the sample's physical fields, and audit remaining direct Phase 10 consumer reads. Do not infer semantics for stage quantities or map `Logistics_Status` to `Delivery_Status`.


## SI-D01 continuation checkpoint — Phase 10 CRUD/audit consistency and authorization (2026-12-19)

### Source-level integrity changes
- Added `withPhase10MutationLock_` so Procurement/Financial create, update, and delete serialize the identity read, primary row mutation, and audit write under one Apps Script script lock. Database write helpers detect an already-held lock and do not release the caller's lock.
- The project-scoped Procurement/Financial read API and redacted reconciliation export use the same lock so they do not observe an intermediate Phase 10 mutation while its audit write/compensation is in progress.
- Create: if audit insertion fails after the data row is inserted, the code attempts to delete the just-created row by its physical identity. If rollback cannot be confirmed, it raises an explicit manual-reconciliation error.
- Update: captures the prior values only for the physical columns being changed. If audit insertion fails, it attempts to restore those columns; unrelated columns/formulas remain untouched. Rollback uncertainty is surfaced explicitly.
- Delete: captures the original row values and formulas, deletes under the lock, and restores the row at its original position if audit insertion fails. The restoration helper rewrites the original formulas after values. Rollback uncertainty is surfaced explicitly.
- These are lock-serialized operations with compensating rollback, not a claim of an ACID transaction across Google Sheets. Manual/external edits outside the Apps Script lock are not serialized by this mechanism.
- Save endpoints now authorize create/edit permission before looking up a supplied record ID. Unauthorized callers cannot use the endpoint to distinguish an existing ID from a missing one. Project ownership is still checked after the authorized lookup and before mutation.
- Delete endpoints already authorize before identity lookup and now use the same serialized/compensating mutation path.

### Regression evidence
- Isolated canonical-schema mocked API tests exercise Procurement and Financial create → update → delete, verify lock ownership remains held through audit writes, and verify lock release afterward.
- Failure-injection tests verify create rollback, update rollback, delete restoration, and formula restoration when audit insertion fails.
- Cross-project update protection and permission-before-identity-lookup behavior are tested.
- Sample legacy physical schemas still reject create and update before any physical write or audit event.
- Database Schema Regression #66 passed on commit `5f6b576c5698a7981d46d814d406723c038b6794`: 43 tests passed, 0 failed.
- WBS Leaf Regression #138 passed on commit `fdb0a3563df79393e57d5de15b9648ddaad705cf`.
- The previous unsuccessful CI attempts were test harness/expectation issues during development; the current head's database and WBS runs are green.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. Do not start SI-D02.
- Continue with a final source audit of other Phase 10 read consumers and review compensation edge cases (especially a failure after the primary write but before audit insertion). No live Google Sheets validation, browser acceptance, deployment, merge, or physical schema/data change was performed.
- Current working branch remains `pms-modernization/workspace-actions-and-compact-forms`; do not create another branch.


## SI-D01 continuation checkpoint — downstream consumer lock coverage (2026-12-19)

### Remaining Phase 10 consumer audit completed
A repository-wide source scan of `Code.gs`, `Database.gs`, `DatabaseSchema.gs`, `Security.gs`, `Presentation.html`, and `index.html` found no remaining `Schedule_Activities` references. All WBS schedule references use the current `Task` tab configuration.
- Portfolio dashboard reads Procurement and Financial records together under one Phase 10 read lock and normalizes both before aggregation.
- Executive dashboard, Phase 12 CSV export, and Phase 14 alerts use the safe Phase 11/12/14 readers; those readers now take the Phase 10 lock when the requested tab is Procurement or Financial Monitoring.
- The project module report now locks its Procurement/Financial read and normalizes the physical rows before returning report data.
- The project-scoped Procurement/Financial UI read and redacted reconciliation export were already locked in the prior checkpoint.
- The Phase 10 safe sheet reader also uses the lock for all downstream callers.
- All inspected Phase 10 downstream consumers use canonical normalization with original physical fields preserved. `Logistics_Status` remains separate from `Delivery_Status`; legacy stage quantities and financial-only fields are not reinterpreted.

### Transaction and authorization review
- The CRUD lock spans identity lookup, permission/project checks, physical mutation, and audit write.
- Reads that can observe Phase 10 records now share the lock, including the portfolio dashboard and project report.
- Save permission checks precede identity lookup; cross-project ownership checks remain before mutation.
- Create/update/delete audit-failure compensation remains best-effort with explicit error reporting if rollback cannot be confirmed. This is not an ACID transaction and does not serialize manual/external edits made outside the Apps Script lock.

### Latest verification
- Database Schema Regression #72 passed on source commit `3b34fc4675a92d667f67d7d15f347359108cdfa3`: 44 tests passed, 0 failed.
- WBS Leaf Regression #141 passed on the same source commit.
- Test coverage includes canonical/legacy/mixed adapter round trips, sample workbook write rejection, isolated CRUD round trips, lock ownership, audit-failure rollback and formula restoration, authorization-before-lookup, cross-project rejection, downstream consumer locking, and redacted reconciliation export.

### Current disposition
- SI-D01 remains **In Progress**; WP-SI01 remains **In Progress**. SI-D02–SI-D06 remain **Not Started**.
- Remaining SI-D01 work is acceptance/evidence review of the source-level safeguards and a final check of reconciliation export limits/permissions. No live spreadsheet, browser, or production acceptance was performed; no schema/data changes, merge, deployment, or paid service occurred.
- Continue on the existing single branch `pms-modernization/workspace-actions-and-compact-forms` only.

## SI-D01 source-level closeout — 2026-12-19 09:15 UTC

**Disposition: Source-level implementation complete; live/runtime acceptance remains pending and outside this approval.**

The approved mapping boundary has been implemented and regression-checked:
- Canonical Procurement/Financial read normalization and physical identity selection support canonical-only, legacy-only and mixed header sets. Ambiguous semantics remain intentionally unmapped; the adapter preserves the legacy columns and fails closed when a required canonical value has no safe physical destination.
- The sample workbook's legacy-only schema is surfaced as read-only for unsupported full-form create/edit; unsupported writes are rejected before physical mutation. No headers, IDs or historical rows are migrated.
- Downstream dashboard, alert, report and CSV readers use canonical normalization while retaining physical legacy fields. `Logistics_Status` remains distinct from `Delivery_Status`; staged quantities are not collapsed.
- Reconciliation diagnostics/export are project-scoped, require both source-module view permissions, exclude cell values/record IDs/financial amounts, cap examples and disclose truncation. CSV formula markers are neutralized.
- CRUD mutation/read locking and audit-failure compensation are supplemented by read-back recovery when the primary create/update/delete helper itself throws after a possible partial/persisted write. Unexpected third-party update values fail closed for manual reconciliation.
- Database Schema Regression #79/#82 passed (48/48); WBS Leaf Regression #145/#148 passed (93/93). The latest relevant Phase 10 source/test evidence includes primary-write failure recovery and CSV formula-safety coverage.

**Known limits:** Compensation is best-effort under the Apps Script script lock, not ACID; manual/external edits are outside that lock. The sample workbook is not proof of the live sheet's schema. Live Sheets, Apps Script runtime, browser, identity/role and production acceptance remain Not Tested. No migration, deployment, merge or live data mutation occurred.

The source-level SI-D01 disposition is complete under the approved preserve-rather-than-guess policy. The remaining semantic non-equivalences are documented and intentionally not mapped; they are not silently inferred.
