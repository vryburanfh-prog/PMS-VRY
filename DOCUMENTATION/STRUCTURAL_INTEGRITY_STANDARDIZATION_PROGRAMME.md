# PMS-VRY Structural Integrity & Project Controls Standardization Programme

**Programme status:** WP-SI01 CLOSED; WP-SI02 CLOSED; WP-SI03 IN PROGRESS — approved progress measurement/schema implementation  
**Approval date:** 2026-12-19  
**Repository:** https://github.com/vryburanfh-prog/PMS-VRY  
**Only development branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope decision:** WP-SI01/WP-SI02 strict structural hardening; WP-SI03 limited to the separately approved integrated Project Controls and seven-field schema/API contract  
**Google Sheets decision:** Schema v3 source design approved on 2026-12-20 for seven additive fields; live migration/restore remains excluded and requires separate operational authorization

## 1. Purpose and intended outcome

Establish one coherent, reliable and maintainable structural baseline across WBS, scheduling, Gantt, progress calculation, progress logs, reporting, UI/UX and the Google Sheets data contract.

The programme addresses the user's concern that fields, columns, rows and overlapping representations may have accumulated without clear purpose. It will determine what is essential, operational, derived, historical, compatibility-only, redundant, unused or uncertain. It will not equate a large schema with a bad schema, nor assume that an apparently unused field is safe to remove.

The target is a controlled system in which each important value has one authoritative owner, one defined calculation or persistence rule, and consistent consumers across the application.

## 2. Binding decisions and non-negotiable controls

1. **No unapproved scope expansion.** WP-SI01/WP-SI02 remain strict structural hardening. WP-SI03 may implement only the explicitly approved integrated progress-measurement, roll-up and baseline controls; no new modules, dashboards, hierarchy levels or unrelated capabilities.
2. **No speculative cleanup.** Every proposed source or data change must cite a reproducible defect, duplication, inconsistency, integrity risk or demonstrable maintenance burden.
3. **Google Sheets audit and compatibility first.** The seven-field schema-v3 proposal and migration/restore plan were explicitly approved on 2026-12-20. Source implementation is permitted; no live sheet/header migration, import, restore, deletion, renaming, reordering or data modification is included in this workstream.
4. **Preserve approved hierarchy:** Project → Module → Activity → Task. Preserve the existing direct Module→Task compatibility path.
5. **Preserve existing IDs, records, history, API contracts, role boundaries, audit controls, weighting methods, status semantics and user workflows** unless a confirmed defect requires a narrowly scoped correction and the change is within the approved strict-hardening scope.
6. **Preserve Activity execution behavior:** an Activity with no active Tasks is the executable leaf and owns its progress; an Activity with active Tasks derives its progress from those Tasks.
7. **No automatic Activity ID regeneration; no automatic weight normalization; no silent calculation-method substitution.**
8. **Gantt is a schedule representation**, not a separate source of schedule or progress truth.
9. **Progress Logs are evidence/history.** Review/approval is a decision; application to current execution records is a separate controlled operation. Historical log totals must not be mistaken for current accomplishment.
10. **No claims of database transactions or runtime behavior** that are not supported by Apps Script/Sheets and actual test evidence.
11. **One branch only:** `pms-modernization/workspace-actions-and-compact-forms`. Do not create or switch to another development branch. Protect `main`; no merge or modification of `main`.
12. **Zero cost:** use existing GitHub/free local tools and existing repository capabilities only. No paid services, subscriptions, dependencies, hosting, billing changes or infrastructure.
13. No production deployment, live Google Sheets mutation, account/role changes, destructive tests or production-data rollback. Browser acceptance, Apps Script runtime verification and live Sheets/identity checks remain reserved for the user's final stage.

## 3. Programme work packages — fixed at six

| ID | Work package | Main audit / hardening responsibility | Exit evidence |
|---|---|---|---|
| WP-SI01 | System Architecture & Source-of-Truth Audit | Map end-to-end source ownership, APIs, readers/writers, calculations, data flows, dependencies and cross-module mutation paths. Reconcile documentation/status conflicts. | Source map, ownership matrix, dependency map, defect/evidence register, agreed target principles. |
| WP-SI02 | WBS & Database Structural Integrity | Audit WBS relationships, IDs, headers, fields, data types, required/optional rules, blank behavior, row relationships, legacy compatibility and schema consumers. Classify every in-scope field. | Field/header inventory, relationship rules, field classification, orphan/duplicate/uncertain findings, schema-change proposals (if any), no schema mutation. |
| WP-SI03 | Scheduling & Gantt Standardization | Reconcile baseline/forecast/actual dates, durations, dependencies, calendars/working-day assumptions, schedule status and Gantt mapping. Identify divergent calculations and unsupported assumptions. | Scheduling rule matrix, Gantt-to-record mapping, edge-case register, source-level parity evidence. |
| WP-SI04 | Progress Measurement & Calculation Governance | Trace planned and actual progress, weights, quantity/duration/manual methods, leaf/parent behavior, status rules, rounding, caps/fallbacks and roll-ups. | One calculation specification and consumer parity matrix; preserved approved semantics; regression evidence. |
| WP-SI05 | Progress Logs, Reporting & Performance Reconciliation | Reconcile log submission/review/application, audit history, project/portfolio summaries, reports, exports and any EVM outputs to the same authoritative values. | Evidence-versus-current-state rules, reporting lineage, reconciliation matrix and regression evidence. |
| WP-SI06 | UI/UX, Database & System-Wide Conformance | Verify each UI surface displays and edits only the values allowed by the contracts; confirm API, database, calculation and report consumers conform. Close documented exceptions and issue final structural baseline. | System-wide conformance matrix, residual risk register, final handoff and acceptance checklist. |

**Sequencing:** WP-SI01 → WP-SI02 → WP-SI03 → WP-SI04 → WP-SI05 → WP-SI06. Do not begin a later package until its predecessor's evidence and exit decision are recorded. Package boundaries are fixed; do not invent WP-SI07 or split packages merely to extend the programme.

## 4. Field and record classification standard

Every in-scope sheet header/field must be classified using the following definitions:

- **Essential:** required to identify, relate, authorize, persist or correctly execute a business record.
- **Operational:** actively used to support a current workflow, validation, approval or operational decision.
- **Derived:** calculated from authoritative inputs; should not be independently edited or persisted unless a documented compatibility/performance reason exists.
- **Historical:** retained as audit/evidence/snapshot data and must not be treated as current state.
- **Compatibility:** retained for legacy records, integrations, API contracts or backward compatibility.
- **Redundant:** duplicates another field/value without a distinct business or technical purpose; candidate for a proposal only.
- **Unused:** no verified current reader/writer or workflow use found in the inspected source; not automatically safe to remove.
- **Uncertain:** evidence is incomplete or conflicting; retain and investigate.

For each field record: physical sheet/table, header and position, data type/format, required/optional status, blank/null/default behavior, authoritative owner, writers, readers, validation, calculation role, API/UI/report consumers, history/compatibility implications, evidence references and recommendation. Record fields with no known consumer as **Unused** or **Uncertain**, not as permission to delete.

For rows/records, distinguish active, archived, historical, orphaned, duplicate, invalid and compatibility records. Do not inspect or mutate live production rows during this source-level programme; runtime data-quality validation belongs to the user's final acceptance stage or a separately authorized safe test copy.

## 5. Target architecture principles

- Google Sheets remains the configured persistence layer; this programme does not replace it.
- Server-side APIs own validation, authorization, mutation guards and persistence rules.
- A central calculation contract owns schedule/progress semantics. UI, Gantt, overview, portfolio, reports and exports consume the same defined outputs rather than independently reimplementing business rules.
- Persisted input, derived output, historical evidence and presentation-only values must be distinguishable.
- Every mutation that affects WBS relationships or progress must have defined validation, audit behavior and affected-parent recalculation.
- Data ownership and lineage must be traceable from field → API/function → calculation → UI/report consumer.
- Existing contracts remain until evidence demonstrates a specific inconsistency and a separately approved correction is recorded.

This is a target principle, not authorization to build a new service, add a calculation module, or restructure the schema merely to make the architecture look cleaner.

## 6. Cross-system acceptance criteria

The programme is complete only when evidence demonstrates:

- WBS parent/child relationships, unique identifiers, active/archive behavior and compatibility paths are consistently validated.
- Scheduling inputs and outputs have one documented meaning; Gantt accurately represents the same schedule records.
- Planned and actual progress remain separate and use the same approved weighting/fallback/status semantics across all consumers.
- Activity leaf and Task-bearing execution modes are consistently enforced.
- Progress Logs remain traceable evidence; approval and application are controlled, scoped and idempotent as specified.
- Reports, exports, dashboards and portfolio roll-ups reconcile to the authoritative project values.
- Every field/header has a documented classification and ownership/consumer trail.
- UI controls expose only authorized, valid actions and clearly distinguish editable inputs from derived or historical values.
- Source-level regression tests cover changed behavior and relevant unchanged compatibility behavior.
- No unapproved schema change, feature addition, identifier change, history loss, role expansion, paid dependency or production operation occurred.
- All unverified browser, Apps Script runtime, live Sheets, identity/role and end-to-end checks are explicitly marked **Not Tested / Pending User Acceptance**, never passed by inference.

## 7. Evidence and change-control gates

For every WP:

1. Re-read the latest tracking and handoff documents and verify branch/HEAD.
2. Inspect all relevant current source files and tests before editing.
3. Record baseline behavior and exact evidence before proposing a change.
4. Classify each finding as confirmed defect, inconsistency, risk, intentional compatibility, unused/uncertain field, or future enhancement (out of scope).
5. State the smallest safe correction and its affected contracts/consumers.
6. Do not implement ambiguous business-rule or schema changes. Record them for user decision.
7. Make incremental source changes only after the evidence supports them.
8. Run zero-cost, offline, deterministic regression checks where possible; distinguish static checks from runtime tests.
9. Update roadmap, development status, session handoff and continuation prompt after each substantive session.
10. Record commit SHA, exact test result, limitations and one next action.

### Schema change gate

A schema change is **not approved** by this programme charter. If WP-SI02 finds a necessary candidate, document:
- exact field/header and affected sheets/records;
- current and proposed meaning/type/requiredness;
- evidence of the defect or irreducible incompatibility;
- all code/API/UI/report readers and writers;
- legacy/history and integration impact;
- migration sequence, validation, backup and rollback approach;
- zero-cost implementation/test plan;
- risks of retaining the current structure.

Stop at the proposal and request explicit user approval. No approval means no schema change.

## 8. Explicit exclusions

New features or modules; new dashboards/reports; new hierarchy levels; new IDs or automatic ID regeneration; new Activity quantity columns; automatic weight normalization; replacement of Google Sheets; broad UI redesign; broad code refactoring without evidence; paid tools/services/dependencies; live production data cleanup; live browser/runtime acceptance before the user's final stage; deployment; merge to main.

## 9. Baseline and transition into WP-SI01

The preceding WBS-LEAF workstream is documented as complete at source-level scope (WBS-LEAF-01 through WBS-LEAF-06); its final source regression record is 93 passed, 0 failed, 0 skipped, GitHub Actions run 50425550417 on checkout SHA `bfc4c6351aa94694d52e59a5379e459f4dc81cbb`. This does not establish operational acceptance. WP-UX01 through WP-UX06 remain source-level complete and frozen. Final browser, keyboard/mobile, Apps Script runtime, live Sheets and identity/role acceptance remains user-owned and pending.

Historical tracking entries contain older intermediate counts/statuses. WP-SI01 must reconcile the current authoritative status before relying on any historical “next action”; do not silently rewrite historical records.

**First action:** WP-SI01 — read the current complete tracking documents again, verify branch/HEAD and main comparison, then produce the full source-of-truth map and evidence register. No source/schema change is authorized merely by starting WP-SI01.

---
End of approved programme charter.


## WP-SI01 user-requested investigation — code-defined database schema and PMO Tools

The user requested an audit of the existing PMO Tools Database Import/Export capability and its possible alignment with a dedicated `.gs` file that defines and generates the database structure. WP-SI01 will inspect this existing capability and assess whether a complete source-controlled schema manifest can safely drive blank-template generation and database validation. The existing PMO Tools entry should be reused if an eventual implementation is approved; no parallel transfer feature is authorized by this investigation.

This is an **audit and architecture proposal only**. It does not approve a new schema, new fields, a new sheet, a live database migration, import/export execution, Start Fresh, or source implementation. The initial source review found that `DB_CONFIG.TABS` names the physical tabs but does not define their full headers/field metadata; current blank-template generation copies physical-sheet headers; and current import preflight does not validate full schema coverage or row-level integrity. The complete field/consumer/compatibility audit and failure-recovery design must precede any implementation decision. Preserve the schema-change approval gate in Section 7.


## WP-SI01 correction and controlled initial implementation

The current source maps the WBS logical constants to physical tabs `Module`, `Activity`, and `Task`; the uploaded sample workbook includes all 25 configured tabs and four additional tabs not declared in `DB_CONFIG.TABS`. Any earlier finding that those three WBS tabs were missing is superseded.

Following the user's explicit instruction to proceed after rechecking source, a bounded first implementation was made: a provisional header-only schema manifest and read-only validator in `DatabaseSchema.gs`, plus template generation from that manifest through the existing PMO Tools template API. This does not authorize live database reconciliation, header migration, import behavior changes, or deletion/renaming of the four additional workbook tabs. Field-level semantics and import failure recovery remain subject to WP-SI01 evidence and testing.

## WP-SI01 follow-up correction — application-owned ancillary tabs and test isolation (2026-12-19)

The 29-tab workbook comparison was refined against the actual source callers:
- `Escalations` is application-owned: `Code.gs` defines its header contract and lazy sheet creation/read paths; `Security.gs` exposes related access.
- `Client_Presentations` is application-owned: `Code.gs` defines its header contract and sheet creation/read paths.
- These two tabs are included in `DatabaseSchema.gs` so generated blank templates represent all 27 source-supported application tables (25 `DB_CONFIG.TABS` entries plus two ancillary application-owned tabs).
- `Roles` and `Import_Export_History` have no confirmed source reader/writer/creation path in the reviewed application files; they remain excluded pending further evidence.

**Import safety boundary:** the two ancillary tabs were deliberately not added to `DB_CONFIG.TABS` at this stage. That avoids silently expanding the existing destructive import replacement loop before its full impact/recovery design is complete. The existing import scope and Start Fresh allowlist remain unchanged.

The schema tests were separated into their own GitHub Actions workflow so the schema implementation can be evaluated independently of the existing WBS regression suite. The first combined run (#100) showed all four new schema tests passing, but the overall workflow failed on an unrelated existing WBS test 96 (`Task authorization allows only privileged roles or assigned Project Team Members editing their own Tasks`): 97 passed, 1 failed. Do not attribute that failure to the schema changes without further evidence. A dedicated Database Schema Regression run was queued separately (run ID `50431972884`) and its final result must be checked before declaring CI green.

The schema now covers 27 application-owned tabs and 408 headers. This remains a header-only provisional baseline; field semantics and full consumer reconciliation are pending.

## WP-SI01 final checkpoint for this session — 2026-12-19

- Corrected physical workbook inventory: 29 sheets total. All 25 current `DB_CONFIG.TABS` sheets are present, including logical WBS mapping `MAIN_WBS → Module`, `SUB_WBS → Activity`, and `ACTIVITIES → Task`.
- Two additional sheets have confirmed application-owned source paths and are included in the schema manifest: `Escalations` (Phase 18 headers and lazy creation/read path) and `Client_Presentations` (Phase 22 headers and creation/read path).
- `Roles` and `Import_Export_History` remain unconfigured and have no confirmed reader/writer/creation path in the reviewed source files.
- `DB_CONFIG.TABS` remains at 25 entries. The two ancillary tabs were intentionally **not** added to DB_CONFIG, to avoid expanding the current destructive import replacement loop before its full safety/recovery review.
- The code-defined manifest therefore covers **27 application-owned tabs and 408 ordered headers**, following the workbook's tab order. The template API uses this manifest and does not copy data from the active spreadsheet.
- Automated tests cover parsing, 27-tab manifest/defensive-copy behavior, validator pass/fail reporting, and blank-template generation. Test corrections were made for final ordering and missing-tab selection by name.
- CI evidence: the earlier combined run #100 passed all four schema tests but failed the existing WBS regression test 96 (97 passed / 1 failed). Dedicated schema workflow run #3 (ID `50431972884`, head SHA `2f2651f03ca9ef04788094a48547e229de964fae`) was still in progress at last inspection and predates the final manifest-order/test corrections. **Do not mark the final schema implementation CI-verified yet.**
- No live database mutation, template creation, import, export, Start Fresh, Apps Script runtime, browser, deployment or production operation was performed.

Repository state immediately before this documentation checkpoint: approved branch `pms-modernization/workspace-actions-and-compact-forms`; HEAD `8ce50f84e509c562c77cb5f61ecd8f57900f1c82`; `main` baseline `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; 713 ahead / 0 behind. No new development branch was created.

**Next action:** verify a dedicated schema regression run against the final manifest/test content; then complete source-to-sheet field/reader/writer/API reconciliation, including migration arrays and import/export impact. Keep the live database and current import replacement behavior unchanged until that review is complete.

## WP-SI01 continuation checkpoint — corrected 28-tab source inventory (2026-12-19)

This checkpoint supersedes the preceding 27-tab / 408-header baseline. A deeper scan of every direct `insertSheet()` and source-defined ancillary header array found a third lazy-created application table: `PMO_Snapshots` (Phase 19, `PHASE19_HEADERS_`, `ensurePhase19Sheet_`, `readPhase19RowsSafe_`). The earlier audit had omitted this table.

**Current source-owned schema:**
- 25 configured `DB_CONFIG.TABS` tables.
- Three source-owned ancillary tables: `Escalations` (Phase 18), `PMO_Snapshots` (Phase 19), and `Client_Presentations` (Phase 22).
- Total: **28 application-owned tabs / 421 ordered headers**.
- The three ancillary tabs are lazy-created and marked optional by schema version 2 for existing-database validation. A new blank template includes all 28.
- Workbook-only `Roles` and `Import_Export_History` remain unclassified legacy/reference candidates; no reviewed source reader/writer/creation path was found. Do not delete or rename them.

**Implementation updates:**
- `DatabaseSchema.gs` schema version 2 adds `PMO_Snapshots` and optional-tab metadata.
- Read-only validation now separates missing required tabs from missing lazy-created optional tabs.
- Tests now cover the 28-tab manifest, 421 headers, optional missing ancillary tabs, required missing tabs, header mismatches, duplicate/blank headers and template generation.
- Added `WP-SI01_DATABASE_SCHEMA_AUDIT.md` with the source-to-sheet inventory, migration and transfer findings, workbook validation/formatting evidence, reset boundaries and unresolved decisions.

**Exact-head CI:** Database Schema Regression run #15, ID `50432657025`, commit `fd6232e262d9549400dd09e666c23b46671df1ef`: **6 passed / 0 failed**. This is Node.js source-level regression evidence only; no Apps Script runtime or Google Sheets operation was performed.

**Workbook evidence:** 29 tabs; no formula cells; three data-validation rules (Project_Status, Project_Health, and Schedule_Dependencies.Dependency_Type); existing styles and column widths are present. The current template generator writes ordered headers and freezes row 1 only. It does not yet reproduce validations, formatting, widths, protections, filters or named ranges; call it a blank header-structure template, not a fully formatted operational database.

**Confirmed transfer/reset boundaries (unchanged):**
- Export makes a whole-spreadsheet Drive copy.
- Import still loops only the 25 `DB_CONFIG.TABS` entries, silently skips missing source/destination tabs, checks exact header order on matched tabs, backs up, then clears/writes; no row-level integrity validation or compensating rollback exists.
- Import does not transfer the three ancillary tables.
- Start Fresh resets its existing 19-tab operational allowlist and does not clear the three ancillary tables. Their desired reset policy remains unresolved.
- No change was made to import scope, `DB_CONFIG.TABS`, Start Fresh allowlist, or live data.

**Current status:** WP-SI01 remains In Progress. Next: complete field-level readers/writers/record-builder/UI consumer reconciliation; compare migration arrays and workbook validations with actual server/UI accepted values; decide field metadata and import failure-recovery contract; resolve ancillary Start Fresh policy and workbook-only tabs. Do not begin WP-SI02 until WP-SI01 exit criteria and decision are recorded.

Browser acceptance, Apps Script runtime, live Google Sheets integration, identity/role checks and end-to-end acceptance remain Not Tested / Pending User Acceptance.

## WP-SI01 source-contract verification and enum finding — 2026-12-19

- The source inventory is now 28 application-owned tables / 421 ordered headers: 25 `DB_CONFIG.TABS` tables plus lazy-created `Escalations`, `PMO_Snapshots`, and `Client_Presentations`. These three ancillary tabs are optional in existing databases but included in new blank templates.
- `WP-SI01_DATABASE_SCHEMA_AUDIT.md` contains the detailed source-to-sheet matrix, migration/transfer/reset boundaries and workbook metadata.
- Added a source-contract regression that verifies all 25 configured table names and exact ordered header parity for Phase 18, Phase 19, Phase 22, Auth_Credentials and Auth_Sessions.
- Exact-head Database Schema Regression run #19 (`50432857138`, SHA `27110a767e24b336f7c9e40af9d5bf1881aba5ba`): **7 passed / 0 failed**.
- Cross-layer discrepancy recorded: workbook Project_Status validation includes `Archived`; archive API writes `Project_Status='Archived'`; Project Register dropdown omits it. Project_Health and dependency-type options match. Server project create/update paths do not enforce a canonical enum. Decision is pending; no status or archive behavior changed.
- Template generation remains header-only and does not reproduce workbook formatting or the three Excel data-validation rules.
- Import still covers only 25 configured tabs; Start Fresh remains its existing 19-tab allowlist and does not clear ancillary tables. No live DB, import, reset, deployment or runtime operation was performed.
- WP-SI01 remains In Progress. Continue field-level record-builder/UI/server consumer tracing and define the field-semantic contract. Do not start WP-SI02 until WP-SI01 exit decision is recorded.

## WP-SI01 critical field-contract discovery and template safety hold — 2026-12-19

The Phase 10 Procurement and Financial Monitoring UI/API record contracts materially conflict with the workbook-derived headers. This is not just an order mismatch:
- Procurement API/UI expects `Main_WBS_ID`, `PO_Or_Reference`, `Vendor_Or_Carrier`, `Quantity`, `Unit_Cost`, `Total_Cost`, and `Delivery_Status`; these are absent from the workbook's `Procurement_Logistics` headers.
- Financial API/UI expects `Financial_ID`, `Main_WBS_ID`, `Cost_Category`, `Line_Item_Description`, `Budget_Amount`, `Committed_Amount`, `Actual_Spend`, and `Financial_Status`; these are absent from the workbook's `Financial_Monitoring` headers. The workbook's `Financial_Record_ID` is not the API's `Financial_ID`.
- Older portfolio summary consumers still read workbook-style fields such as `Logistics_Status`, `Approved_Budget`, and `Actual_Expenditure`. The codebase therefore contains competing field contracts for the same physical tables.
- Generic persistence writes only fields present in the physical header row. With workbook headers, several Phase 10 fields are not persisted; notably Financial_ID is absent even though later Phase 10 lookups use it.

**Safety action:** `PMS_DATABASE_SCHEMA_TEMPLATE_READY_` is now false, and the PMO Tools `apiCreateDatabaseTemplateCopy()` endpoint refuses template creation with a clear error while these contracts remain unresolved. The internal template helper remains unit-tested; no spreadsheet was created. No live headers, record builders, import scope or reset allowlist were changed.

Additional candidate mismatch: Users code contains `Role_ID` and `Department_Or_Team` compatibility aliases not present in the workbook Users headers. Task `Sub_Sub_WBS_ID` and Weekly_Reports `Management_Support_Required` had no direct source references in the static scan. Treat these as audit candidates, not deletions.

Project_Status enum discrepancy also remains open: workbook validation and archive API include `Archived`, while the Project Register dropdown omits it. The separate `Is_Archived` flag is also written.

**CI / regression note:** WBS Leaf Regression run #107 (ID `50433074937`, commit `37b9022626736bf8cbefb04b36b9f092140690a7`) reported 92 passed / 1 failed. The failing test was `Task authorization allows only privileged roles or assigned Project Team Members editing their own Tasks` with `Schedule permission denied`. The change in that commit only added the schema-template safety gate; it did not change WBS authorization code. Keep this suite failure visible and do not mark WBS CI green based on the database-schema workflow.

Continue WP-SI01 by reconciling both procurement/financial contracts and every remaining table's record builders, readers, writers and UI/report consumers. A canonical field contract and any schema migration require an explicit evidence-based decision. WP-SI02 remains Not Started.

## Latest schema regression checkpoint — 2026-12-19

Database Schema Regression run #22, ID `50433078140`, exact tested commit `2d4d92fb5070ca3217d03b5798e76c454a605862`: **7 passed / 0 failed**. This run includes the 28-tab / 421-header manifest, DB_CONFIG and source-header parity checks, optional-tab behavior, and the template-readiness safety flag. The PMO Tools template endpoint is gated while the field-contract conflicts remain open.

WBS Leaf Regression run #107 remains separately failed at the Task authorization test (92 passed / 1 failed); do not treat the database schema workflow as a substitute for WBS regression evidence.

## WP-SI01 latest checkpoint — template gate and Phase 10 persistence risk (2026-12-19)

- Exact-head Database Schema Regression run #23 (`50433255326`, SHA `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`): **8 passed / 0 failed**, including a static assertion that the PMO Tools template endpoint remains gated until the schema contracts are ready.
- `apiCreateDatabaseTemplateCopy()` now blocks creation while `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`. The internal helper remains tested, but no Google spreadsheet was created.
- The Phase 10 workbook/API mismatch has a concrete conditional impact: `insertRecord_()` silently omits record properties without matching physical headers; `generateNextId_()` does not verify ID-column presence; `findRecordRowById_()` and `updateRecordById_()` throw when the ID column is missing. If the live Financial_Monitoring tab uses the uploaded workbook headers, Phase 10 `Financial_ID` can be generated but not persisted, causing subsequent lookup/update/delete failures and possible repeated IDs. This remains conditional until actual live sheet verification.
- Procurement's shared `Procurement_ID` can persist, but the Phase 10 quantity/cost/vendor/PO/delivery fields are absent from the workbook layout and would be dropped on insert/update. The UI/API then reads missing fields.
- Full evidence and field lists are in `WP-SI01_DATABASE_SCHEMA_AUDIT.md`. No physical schema, record builder, import or reset behavior was changed.
- WBS Leaf Regression run #107 remains failed at one Task authorization test (92 passed / 1 failed); keep this separate from the passing database-schema workflow.
- Continue WP-SI01 field-level source contract mapping. Do not create templates, modify live tabs, migrate columns, or start WP-SI02 until the source contracts and schema-change boundary are resolved and documented.


## WP-SI01 field-contract reconciliation checkpoint — 2026-12-19

Static record-builder comparison has now confirmed exact manifest-key parity for Module, Activity, Task, Progress_Updates, Project_Baselines, and Team_Workload. It also identified a further Weekly_Reports mismatch: the API/UI uses `Management_Support_Needed`, while the workbook-derived header is `Management_Support_Required`. The Users create builder also supplies `Department_Or_Team` and `Role_ID`, which are absent from the workbook-derived Users headers. Procurement and Financial Monitoring conflicts remain as previously recorded.

Detailed field counts, exact absent keys, conditional persistence effects, and next audit steps are recorded in [WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md](WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md). This is source-level evidence only. No record builder, schema header, live database, or production behavior was changed. Template creation remains gated; WP-SI01 remains In Progress and WP-SI02 remains Not Started.


## WP-SI01 UI/API/header reconciliation checkpoint — 2026-12-19

A deeper static comparison of the actual Project Controls UI schemas, server registry configuration, and manifest corrected the prior audit's incomplete count: there are **seven** generic registries (Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals). Every UI form field and every configured table display key in those seven registries exists in its matching manifest; each server registry points to the expected physical tab and ID column. No field/header change is indicated by this comparison.

Additional exact parity: `apiCreateProject()` builds 27 Project fields matching the 27 Projects headers, and its initial Project_Assignments record contains 12 keys matching 12 headers.

Users create/update objects include `Department_Or_Team` and `Role_ID` compatibility aliases not persisted by the 10-column Users schema; canonical persisted values are `Department` and `Role_Name`. Bootstrap responses expose both aliases as compatibility fields.

**New confirmed Weekly Reports UI/API defect:** the UI submits and reads `Ongoing_Tasks` and `Pending_Tasks`, while `apiSaveWeeklyReport()` reads/persists `Ongoing_Activities` and `Pending_Activities`. Those server fields therefore receive empty values from the current UI payload. In addition, UI/API `Management_Support_Needed` is absent from the workbook-derived header (`Management_Support_Required`); the API duplicates the value into persisted `Management_Attention_Required`, but the UI currently reads the non-persisted name without that fallback. These findings and the full seven-registry parity matrix are in `WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md`.

No application source, manifest header, live spreadsheet or record was changed. No schema migration, template generation, import/export, deployment, or destructive operation occurred. Database Schema Regression remains 8/8 on its last verified test SHA; this documentation-only checkpoint was not represented as a new test run. WBS Leaf Regression #107 remains 92/93 with the Task authorization failure. WP-SI01 remains In Progress; WP-SI02 remains Not Started.


## WP-SI01 governance and ancillary-table audit checkpoint — 2026-12-19

Completed another static source pass across Security.gs, Code.gs, DatabaseSchema.gs and the registry UI. Confirmed:
- Role_Permissions writer fields (Permission_ID, Role_Name, Module_Name, Can_View/Create/Edit/Delete/Approve/Import/Export) match all 10 manifest headers.
- Audit_Logs writer fields match all 10 manifest headers.
- Project_Assignments initial-create record matches all 12 headers; assignment synchronization writes the canonical assignment fields and bootstrap/user-list APIs derive assigned project IDs from active assignment rows.
- WBS Task save creates Schedule_Dependencies records using all 12 manifest fields.
- Escalations (11), PMO_Snapshots (13), and Client_Presentations (13) source header arrays match the manifest in ordered form and have confirmed lazy-create/read/write paths.
- Phase 12 Role & Access Admin resolves its role data to physical Role_Permissions, not the workbook-only Roles tab. No direct Code.gs/Security.gs reference to Import_Export_History was found.
- System_Settings is read in bootstrap for the approved enable_financial_module preference; no general application writer for arbitrary settings was found in the reviewed source.

The detailed matrix and remaining gaps are in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md. The seven Project Controls registry forms remain confirmed field/header parity. The Weekly Reports UI/API mismatch, Users aliases, Procurement/Financial conflict, Project_Status Archived discrepancy, and import/Start Fresh policy remain open.

No app source or manifest field was changed; no live Sheet or production data was accessed. No template/import/export/reset/deployment/merge was performed. WP-SI01 remains In Progress; WP-SI02 remains Not Started. This was static inspection and documentation only; no new CI run is claimed.


## WP-SI01 Users/authentication mutation-path checkpoint — 2026-12-19

Static inspection of current Code.gs and Security.gs confirms Users, Auth_Credentials and Auth_Sessions use the manifest's canonical fields. The two Users properties `Department_Or_Team` and `Role_ID` are compatibility/response aliases; the persisted canonical fields are `Department` and `Role_Name`. `ensureHybridAuthTables_()` can lazily create Auth_Credentials/Auth_Sessions and append missing headers at runtime; it was not executed.

New mutation-path risk recorded: user create/update/deactivate/delete and password reset span Users, Auth_Credentials, Auth_Sessions, Project_Assignments and Audit_Logs in multiple sequential writes. Script locks serialize selected operations but do not make these cross-tab sequences atomic; no complete compensating rollback path was found for the user create/update/delete sequences. These are source-level partial-state risks, not confirmation of live failures. The detailed flow and boundaries are in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.

No app source, schema, live sheet or data was changed. No Apps Script runtime or live integration test was run. WP-SI01 remains In Progress; WP-SI02 remains Not Started. Existing historical Users acceptance cases remain open for final user-led verification.


## WP-SI01 continuation checkpoint — cross-consumer trace (2026-12-19)

The latest audit has extended beyond record-builder/header parity to downstream consumers and lifecycle paths. Newly confirmed:
- Weekly Reports Ongoing/Pending UI payload keys do not match API input keys, and raw read/list/edit/print consumers do not normalize the canonical persisted fields. The management-support value is duplicated into a persisted canonical field and is available to Project Overview, but not consistently to the Weekly Reports UI.
- Phase 10 Procurement/Financial consumers and legacy Portfolio KPI consumers read different field sets. Executive Dashboard and Alert Thresholds use Phase 10 fields; Portfolio uses legacy workbook fields. No single authoritative cross-surface calculation contract is yet established.
- Project restore unconditionally sets Project_Status to Active; the pre-archive status is not retained. This requires a lifecycle policy decision.
- Project_Assignments synchronization, user deactivation/deletion, import and Start Fresh boundaries have been traced. Import is limited to 25 configured tabs and sequential writes have no compensating multi-tab rollback. Start Fresh clears 19 operational tabs and leaves three ancillary application-owned tables untouched.

The detailed source evidence and impact are appended to WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md and WP-SI01_DATABASE_SCHEMA_AUDIT.md. No code or schema behavior changed. WP-SI01 remains In Progress; WP-SI02 remains Not Started.


## WP-SI01 permission-consumer parity finding — 2026-12-19

A further static security trace found that `apiGetExecutiveDashboardData()` respects effective Financial_Monitoring and Procurement_Logistics view permissions, but `apiGetAlertThresholdsData()` reads both datasets after only privileged-role / project / Projects.view checks. Because Role_Permissions can further restrict a role, the alert API and its PMO digest/snapshot consumers may expose information that the Executive Dashboard correctly withholds. This is a high-priority source-level authorization consistency gap; no runtime permission configuration was inspected and no code was changed. Detailed evidence is in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.


## Critical Phase 10 data-contract blocker — 2026-12-19

Direct source/schema comparison now confirms that Phase 10 Procurement and Financial record builders do not match the manifest's legacy workbook headers. Generic header serialization silently omits nonmatching fields. Procurement retains only five of twelve API properties; Financial retains only Project_ID and Remarks, including loss of its generated Financial_ID because the schema key is Financial_Record_ID. Read/edit/delete round-trip is consequently incomplete. Legacy Portfolio reads legacy fields while Executive Dashboard/Alert Thresholds read Phase 10 fields absent from the manifest. Digest/snapshot consumers inherit these inconsistencies, and snapshot committed amount is not supplied by the executive project-row shape. This is a critical structural data-integrity blocker. Full field mapping and migration/recovery proposal required; no code or schema change made.


## Progress Log and WBS calculation flow traced — 2026-12-19

Source trace confirms the approved separation: Progress Log submission is evidence only; review requires Progress.approve; applying an Approved log is a separate explicit operation; and only then does the authoritative WBS roll-up update Project planned/actual progress. Activity-only logs apply only while an Activity has no active Tasks. Duplicate and stale cumulative snapshots are guarded through Audit_Logs. The roll-up engine supports standard quantity/duration/weight methods and strict manual sibling allocations without normalization. Partial failures have stage-specific audit breadcrumbs but no multi-sheet transaction/automatic rollback. Details and regression coverage inventory are recorded in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.


## Gantt / baseline / dependency source map — 2026-12-19

Gantt reads active WBS records, active Schedule_Dependencies and saved baseline snapshots. Baselines are revisioned immutable JSON snapshots; Gantt uses them for baseline date comparison only. Quick Gantt edits write authoritative Task records then recalculate through the same WBS/Project engine. Schedule dependencies have two persisted representations (Task predecessor fields and Schedule_Dependencies); the Task save path synchronizes them, but multi-write partial failures can leave them temporarily divergent. Stage-aware audit breadcrumbs capture the Task/dependency state; no automatic transaction or general repair endpoint was identified. Detailed trace is in WP-SI01_SOURCE_CONTRACT_RECONCILIATION.md.


## Project progress second-writer finding — 2026-12-19

Project Register currently permits direct edits to Projects.Overall_Planned_Progress and Projects.Overall_Actual_Progress. The API writes these values without invoking the WBS engine unless Progress_Method changes and lacks server-side range validation. Multiple downstream consumers then treat these stored fields as current Project progress. This is a high-priority source-of-truth breach against the approved single WBS roll-up contract. Decide read-only presentation versus an explicitly governed override before correction; no change made.

## Progress-method naming normalization — 2026-12-19

The Project Register select's first option submits `Approved Task Weights`, while server defaults and several API/read-model fallbacks use `Approved Activity Weights`. The roll-up engine treats both values through the same default WBS/Activity-weight branch (only Quantity-Based, Duration-Based and Manually Approved are explicit branches), so this is currently a stored-label/contract inconsistency rather than a distinct calculation formula. It can nevertheless cause unnecessary `methodChanged` detection and recalculation when a project changes between the two strings. A canonical enum/legacy alias decision belongs in the progress-method contract; do not rewrite historical Project values silently.


## WP-SI01 consolidated register and CI evidence — 2026-12-19

The consolidated source-of-truth, reader/writer, calculation, mutation/recovery, defect and uncertainty register is now `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`. Schema version 2 CI evidence is valid: run #23 (ID `50433255326`) at `827be5896d39b92aa4c08652f5eb68e24ca6b7f0`, 8 passed / 0 failed; current manifest, test and workflow blob SHAs are identical to the tested checkout. Earlier wording that current-version CI was pending is superseded. WP-SI01 remains In Progress due to unresolved critical/high source-contract and policy items.


## Latest programme control checkpoint — 2026-12-19

WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started. Latest branch checkpoint: `0913831e19f62a93dd478cf8883476bd192704c4`, 847 ahead / 0 behind main; one approved branch only. Current schema v2 CI is verified (run #23, 8/8, current manifest/test/workflow blobs identical). The consolidated register `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md` is the current defect/uncertainty and data-flow authority. WP-SI01 cannot close until critical/high contracts and recovery decisions are resolved or explicitly dispositioned.

## Latest continuation checkpoint — 2026-12-19 06:12 UTC

- Latest verified commit: `c19acbb9dccde9f0c5552b8f9ce1486cf5e137c0`.
- Branch comparison: approved branch is **861 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only main and the approved branch.
- Defect register now includes **SI-D01–SI-D10**. New SI-D10 records Quantity-Based Task progress display divergence: server roll-up derives actual progress from quantities, but Project Overview and Gantt display the unchanged stored Task Actual_Progress; Project Overview also omits the engine's minimum weight fallback for zero-basis rows.
- Consolidated register: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No application source/schema changes, CI run, live Sheet, runtime, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Latest continuation checkpoint — 2026-12-19 06:14 UTC

- Latest verified commit: `6a4bc5a2e7b80012486ebce3b0fde2563bc6094f`.
- Approved branch comparison: **873 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`. Paginated branch discovery returned only `main` and the approved branch.
- Consolidated defect register now contains **SI-D01–SI-D11**: one Critical, five High, four Medium and one Low source-level findings. SI-D10 covers Quantity-Based Task display/weight divergence; SI-D11 covers Gantt rendering/weighting of orphan or mismatched Task parent references that the server roll-up excludes.
- Consolidated audit: `WP-SI01_SOURCE_OF_TRUTH_AND_DEFECT_REGISTER.md`.
- WP-SI01 remains In Progress and not ready to close. No source/schema change, CI run, live Sheets/runtime operation, import/reset, deployment, merge or production mutation in this documentation-only continuation.

## Superseding final checkpoint — 2026-12-19

This section supersedes the immediately preceding 873-ahead checkpoint. Fresh verification before this update found commit `4e129b41231dc9ab7e5a4c3fde239a305f8e473b`, branch **878 ahead / 0 behind** main `0f1439266b090af71eee4bc06fc8c67f4da7bce7`, and only the two expected branches after full pagination. Defect register is SI-D01–SI-D11 (one Critical, five High, four Medium, one Low). SI-D10 and SI-D11 are both high-priority progress display/hierarchy conformance findings. WP-SI01 remains In Progress and not ready to close.


## WP-SI01 progress update — reporting and snapshot consumers (2026-12-19)

The latest review covers Executive Dashboard, Alert Thresholds, PMO Snapshot capture/read/calculation, module reports and scoped CSV export. SI-D03 is reconfirmed: Alert Thresholds reads Financial_Monitoring and Procurement_Logistics without their respective view checks; snapshot calculations inherit the endpoint. SI-D08 remains confirmed because Executive Dashboard does not return committed totals. New SI-D12 (Medium) records a project snapshot fallback that can replace a selected project's legitimate zero budget/actual with portfolio-wide totals.

Module reports enforce dataset view permission and project scope; CSV exports use dataset export permissions and formula-injection mitigation. Weekly Report UI/API aliases remain mismatched. Defect total is 12 (1 Critical, 5 High, 5 Medium, 1 Low). WP-SI01 remains In Progress; no WP-SI02 work may begin before formal exit decision.


## Composite endpoint permission conformance — 2026-12-19

Added SI-D13 (High): composite Project/PMO read endpoints do not consistently apply source-module view permissions. The Executive Dashboard exposes workload-derived employee allocation details without Team_Workload.view; Alert Thresholds, Schedule Risk, Cross-Module Work and Project Overview similarly read selected source modules after Projects.view/privileged-role checks without a complete per-module gate. Individual Project Module Reports enforce module view. Live role rows remain uninspected. Defect register now has 13 findings (1 Critical, 6 High, 5 Medium, 1 Low). WP-SI01 remains In Progress.

## Superseding repository checkpoint — 2026-12-19 06:19 UTC

This checkpoint supersedes earlier same-day branch counts and defect totals. Verified branch HEAD is `bb8e331c57f718878936125cd396bb0cb31d4d07` (2026-12-19T06:19:36Z); main baseline remains `0f1439266b090af71eee4bc06fc8c67f4da7bce7`; comparison is **897 ahead / 0 behind**. Branch inventory remains only `main` and the approved `pms-modernization/workspace-actions-and-compact-forms` branch. Comparison from prior verified HEAD `5657087256414efafcd72f4e8955ef6dcbd5004a` shows documentation-only changes; no application source or schema files changed in these continuation commits.

Consolidated source-level defect register: **SI-D01–SI-D13; 1 Critical, 6 High, 5 Medium, 1 Low**. WP-SI01 remains In Progress. WP-SI02–WP-SI06 remain Not Started. No new CI, Apps Script runtime, browser, live Sheets, identity/role, import/reset, deployment, merge or production mutation was performed.

## Decision and recovery proposal added — 2026-12-19

Created `WP-SI01_DECISION_AND_RECOVERY_PLAN.md` as a draft proposal covering SI-D01–SI-D13, canonical field/identity mapping, progress ownership, module permission enforcement, dependency/import/archive recovery, snapshot correctness, regression evidence and WP-SI01 exit criteria. It is explicitly **not approved for implementation** and authorizes no schema/data/source change. Use it as the next review artifact; resolve remaining decisions and approval boundaries before WP-SI01 closure.


## API authorization inventory expansion — 2026-12-19

Static review enumerated 79 Code.gs `api*` endpoints and traced module guards, custom auth/page/admin/transfer guards and locked-wrapper delegation. No additional unguarded endpoint was identified in this pass. SI-D13's expanded examples include Project Reference Names, Project Overview, Portfolio KPI aggregates and Client Presentation options/generation, in addition to Executive Dashboard, Alerts, Schedule Risk and Cross-Module Work. A proposed endpoint-by-endpoint permission matrix is recorded in Section 7 of `WP-SI01_DECISION_AND_RECOVERY_PLAN.md`. Defect count remains 13 (1 Critical, 6 High, 5 Medium, 1 Low); no runtime or live role verification is claimed.


## SI-D14 — Task permission catalogue conformance (2026-12-19)

Added High finding: Task save/UI paths use permission key `Task`, but Security.gs defines only `Task` for this capability. Non-Administrator server Task create/edit is denied and UI capability flags are false for every role. Proposed mapping Task → Task is subject to policy approval and all-role regression. Defect total: 14 (1 Critical, 7 High, 5 Medium, 1 Low). No source/schema change.

## Canonical Task permission key adopted — 2026-12-19

The permission catalogue, role ceilings, Management view policy, Task server authorization and Task UI capability checks now use **Task** as the single canonical module key. The prior SI-D14 key mismatch is resolved in source; SI-D14 is closed as a code-contract defect, while regression validation remains pending. The defect register returns to **13 open findings: 1 Critical, 6 High, 5 Medium, 1 Low**.

Important deployment boundary: no live Google Sheet was inspected or changed. Existing Role_Permissions rows in any deployed workbook may still use the former module key. Those rows would not match the new canonical key and could cause their per-action restrictions to be ignored in favor of role ceilings. Before deployment, inspect the actual rows and perform a controlled, backed-up data-key migration (or confirm no legacy rows exist). Do not assume this repository source change migrated any workbook.


## WP-SI01 decision approval — 2026-12-19

The user approved the decision and recovery plan for implementation. Source-only corrections and regression tests may proceed on the single approved branch, starting with SI-D01. No physical schema/header changes, live data migration, live Sheets access/mutation, deployment, merge or paid services are authorized. The canonical Procurement/Financial mapping and no-guess rules are recorded in `WP-SI01_SI-D01_CANONICAL_MAPPING.md`. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.
## SI-D01 source adapter checkpoint — 2026-12-19 06:39 UTC

Implemented on the approved development branch:
- Added schema-aware Phase 10 header contract detection without creating or changing headers.
- Added canonical read normalization for the approved Financial legacy aliases (Financial_Record_ID, Budget_Category, Approved_Budget, Committed_Cost, Actual_Expenditure) and the limited Procurement aliases (Purchase_Order_Number, Supplier_Or_Vendor). Physical legacy fields remain available in the returned object.
- Financial create/read/update/delete now resolve the actual physical identity header; legacy Financial_Record_ID is supported when Financial_ID is absent. Duplicate identity rows and conflicting dual identity values fail closed.
- Canonical writes map only approved aliases. Unsupported nonblank fields fail before the row write; updates omit untouched legacy-only columns so the generic updater does not rewrite them (including formulas/date cells). A supplied ID that does not exist no longer silently becomes a new create.
- Added tests/phase10_schema_adapter.test.js; extended Database Schema Regression workflow to execute it.
- GitHub Actions: Database Schema Regression #29 and #30 passed; WBS Leaf Regression #113 passed. #30 ran on HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80.

This is **partial SI-D01 remediation**, not closure. The current legacy workbook contract cannot safely store Phase 10 Procurement Quantity, Unit_Cost, Total_Cost, Delivery_Status, or Financial Main_WBS_ID, Line_Item_Description, Financial_Status; writes containing these unsupported values intentionally fail closed. UI handling for the detected legacy schema, read-only discrepancy reporting, full CRUD round-trip coverage for canonical-only and mixed schemas, and downstream consumer parity remain to be completed. No live Sheets test or physical schema/data change occurred.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD 2b5a50553ad06d3d2c1bac2b6389897b1d6ded80 (2026-12-19T06:39:19Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 960 ahead / 0 behind; complete branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D01 schema-aware UI checkpoint — 2026-12-19 06:42 UTC

- Added a server-side write-compatibility report for Procurement and Financial forms based on the actual physical headers. No headers are created or modified.
- The module UI now displays a legacy-schema warning and hides create/edit forms and per-row Edit actions when the full form cannot be safely persisted. View and permitted Delete actions remain available. This prevents the UI from inviting writes that the adapter must reject.
- Added regression assertions for canonical/legacy capability evaluation, warning display and hidden Edit actions. Database Schema Regression #31, #32 and #33 passed; WBS Leaf Regression #114, #115 and #116 passed. The latest validation commit is e6f695b245a4b0844619bb2070859196e10fa209.
- This remains partial SI-D01 remediation. The legacy physical schema is intentionally read-only for full Phase 10 create/edit until a separately approved additive schema plan or a complete, semantically safe mapping exists. Read-only discrepancy reporting, mixed-schema conflict review, and broader consumer parity remain open.

Verified repository checkpoint: branch pms-modernization/workspace-actions-and-compact-forms, HEAD e6f695b245a4b0844619bb2070859196e10fa209 (2026-12-19T06:42:03Z), main 0f1439266b090af71eee4bc06fc8c67f4da7bce7, 976 ahead / 0 behind. Full branch pagination returned only main and the approved branch. WP-SI01 remains In Progress; WP-SI02–WP-SI06 remain Not Started.

## SI-D10 / SI-D11 source-level implementation closeout — 2026-12-19

SI-D10 and SI-D11 are source-level complete. The Project Overview and Gantt consumers now use server-assigned project weights and effective Task progress from the shared projection. The projection reuses the authoritative roll-up weight/progress helpers and the canonical parent-chain validator. Invalid parent-chain Tasks are listed as diagnostics and excluded from valid progress totals. No Task progress or weight is persisted from the projection; no orphan repair/reparenting or baseline JSON mutation occurs.

Passing CI at source/test checkpoint `046d98cc73e4ef2af821834fb6b838e360d4543f`: WBS Leaf #184 95/95; WBS Consumer Parity #2 102/102; Project Progress Integrity #27 11/11; Database Schema #105 48/48; Composite Permission #22 15/15.

WP-SI01 remains In Progress. Next approved work is SI-D04 Weekly Report mapping. Remaining findings: SI-D04, SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12 (0 Critical, 1 High, 5 Medium, 0 Low).

## SI-D04 source-level closeout — 2026-12-19

SI-D04 is source-level complete. Weekly Report writes use canonical fields only; a shared canonical-first dual-read adapter supports historical aliases for API reads and Project Overview narratives. Form submission, cards, editing, print and CSV export use canonical fields. Pending Activities remains distinct from Next Steps. No physical schema change or historical row rewrite occurred.

Passing CI at source/test checkpoint `dd8c2ecb9503b9a5b16333406ba0b01ed81688ea`: Weekly Report Contract #5 5/5; WBS Leaf #189 95/95; WBS Consumer Parity #8 102/102; Project Progress Integrity #33 11/11; Database Schema #109 48/48; Composite Permission #27 15/15.

WP-SI01 remains In Progress. Remaining findings are SI-D05, SI-D06, SI-D07, SI-D08 and SI-D12 (0 Critical, 0 High, 5 Medium, 0 Low). Next approved slice: SI-D05 and SI-D06 together.

## SI-D07 closeout — 2026-12-19

SI-D07 is source-level complete. The import workflow has strict 25-table read-only preflight, explicit exclusions, full pre-mutation backup, sequential per-table journaling, uncertain-state reporting and a controlled operator recovery route. Standard Google Sheets ID parsing was corrected. Regression #5 passed 9/9, including injected failure at every table boundary and audit failure stages. Dedicated evidence is in `WP-SI01_SI-D07_IMPORT_PREFLIGHT_AND_RECOVERY.md`.

WP-SI01 remains In Progress. SI-D08 and SI-D12 remain open (both Medium); SI-D12 is the next item in the approved Section 4 sequence. SI-D08 must still be explicitly dispositioned before WP-SI01 exit. Live Sheets/runtime/browser acceptance remains reserved for the user.

## SI-D12 closeout — 2026-12-19

SI-D12 is source-level complete: project snapshot zero values remain project-scoped, portfolio totals are only used for explicit portfolio scope, and missing project rows block snapshot capture. Regression coverage is 16/16 Project Progress and 16/16 Composite Permission; the eight current suites total 302 passed / 0 failed.

SI-D08 is the only remaining SI-D finding. Its SI-D01 dependency is resolved, but the permission-gated committed-cost aggregation from the canonical Financial source remains outstanding. Next: SI-D08, then consolidated source-level regression. WP-SI01 remains In Progress; runtime/browser/live Sheets acceptance remains user-reserved.

## SI-D08 complete — source-level finding closure (2026-12-19)

All SI-D01–SI-D13 source-level findings are complete; SI-D14 is closed as the Task permission-key mismatch. Consolidated WP-SI01 regression passed 215/215. SI-D08 now provides canonical/legacy Financial committed aggregation, permission gating and unavailable-versus-zero semantics across Executive, Financial, PMO Digest and snapshot consumers.

WP-SI01 remains In Progress only for exit-gate evidence: exhaustive reader/writer/consumer crosswalk for 28 source-owned tabs and a concise Progress Log apply/User CRUD multi-tab recovery crosswalk. WP-SI02 remains Not Started until the formal WP-SI01 exit decision. Live Sheets/runtime/browser acceptance remains user-reserved.

## WP-SI01 final source-level exit and WP-SI02 kickoff — 2026-12-19

WP-SI01 is **Complete at source level**. The full exit checklist is satisfied by the 28-tab source consumer crosswalk, mutation/recovery crosswalk, SI-D01–SI-D13 dispositions and consolidated CI evidence. SI-D14 is closed. Consolidated Source Regression #2 passed 223/223 (run 50480503649).

WP-SI02 is now the next package in the approved six-package sequence: **WBS & Database Structural Integrity**. Scope: complete field/header/relationship audit and classification only. No schema/header changes, data migration, live workbook mutation, historical rewrite or deployment. Any schema proposal requires separate evidence and explicit approval.

WP-SI03–WP-SI06 remain Not Started. No WP-SI07 is introduced. Live Sheets/runtime/browser/identity/operational acceptance remains user-reserved.

## WP-SI02 kickoff — WBS & Database Structural Integrity (2026-12-19)

**WP-SI01 source-level exit is complete. WP-SI02 is now In Progress.** This supersedes earlier charter baseline statements that WP-SI01 was not started or still pending exit.

- Scope: field/header/relationship audit and classification only.
- New working record: `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`.
- Baseline code manifest: schema v2, 28 tabs, 421 ordered headers; `DB_CONFIG.TABS` contains 25 required core tabs plus three optional/lazy-created application-owned tabs in the manifest.
- User sample workbook: 29 visible tabs and 424 nonblank header cells. All 25 configured core tabs are present; Escalations and Client_Presentations are present; optional PMO_Snapshots is absent; Roles and Import_Export_History remain workbook-only/externally uncertain.
- Shared-tab header counts align; exact ordered header-name comparison remains pending. No assumption of exact parity from counts alone.
- Initial source scan identifies `Task.Sub_Sub_WBS_ID` as an Uncertain candidate (no literal reference outside the manifest in current app source/tests), `Projects.WBS_Hierarchy_Depth` semantics for reconciliation, and several legacy/dual-representation fields for further classification.
- No schema/header/data change, template generation, migration, backfill, live Sheet access, runtime/browser acceptance, deployment, merge or paid service occurred.

**Next:** exact ordered-header comparison and 421-field contract inventory, starting with Projects, Module, Activity, Task, Schedule_Dependencies, Progress_Updates and Project_Baselines. Preserve all fields until each consumer and compatibility path is evidenced.

## WP-SI02 sample-header reconciliation checkpoint — 2026-12-19

The supplied sample workbook has now been compared against the current schema-v2 manifest by exact ordered header names, not just column counts:
- 27 shared tabs / 408 headers compared.
- **Zero header-name or column-order mismatches.**
- Optional `PMO_Snapshots` is absent from the sample.
- Workbook-only `Roles` and `Import_Export_History` remain outside the application manifest and are preserved as externally uncertain.

Additional sample-only type/format observations:
- `Projects.WBS_Hierarchy_Depth` has two populated cells parsed as date-typed with date/time formatting and one numeric cell, while source treats it as a numeric 1–3 configuration.
- `System_Settings.Setting_Value` contains both text and boolean types; the key/value schema has no explicit per-key type metadata.
- `Deliverables.Revision_Number` mixes text and numeric storage, but the current UI explicitly treats it as text (including labels such as `Rev 0`), so no numeric coercion is proposed.
- `Task.Sub_Sub_WBS_ID` has no current literal application/test reference outside the schema manifest, but the sample's Audit_Logs before/after JSON retains it in historical WBS snapshots. Classify it Historical + Compatibility / current use Uncertain, not Unused.

Evidence is recorded in `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`. These findings apply to the supplied sample only; no live Sheet, source schema or historical data was changed. Continue with the WBS core field contract inventory.

## WP-SI02 WBS field-contract refinement — 2026-12-19

The WBS core audit has identified two additional Task-field compatibility candidates and a legacy hierarchy setting whose semantics are not aligned cleanly with the current model:
- `Projects.WBS_Hierarchy_Depth` is not an active UI control. Project creation clamps it to 1–3, Module/Activity creation use threshold checks, but the retained save-depth endpoint always reports fixed depth 2 and the active dashboard is documented as fixed two-tier. Treat it as Compatibility / Uncertain pending a clear contract.
- `Task.Actual_Duration` is present in the physical Task schema and has a populated sample cell, but the current Task save builder does not write it and current Task/Gantt consumers use date fields. Module and Activity have separate Actual_Duration save paths. Preserve it pending historical/external consumer review.
- `Task.Sub_Sub_WBS_ID` is blank in the sample Task rows and has no current literal app/test reference outside the manifest, but is retained in historical Audit_Logs before/after JSON snapshots. It remains Historical + Compatibility / Uncertain.
- The WBS execution contract's internal mapping has been corrected to identify the physical Task sheet as `Task` (not the former `Activities_Schedule` label).

Detailed source evidence is in `WP-SI02_FIELD_HEADER_RELATIONSHIP_AUDIT.md`. No field was removed, renamed or rewritten; no application source code changed.

## WP-SI02 WBS core inventory checkpoint — 2026-12-19

Initial source-backed field-contract inventories are now documented for 7 of 28 manifest tabs / 149 of 421 fields:
- `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md`: Projects + Module (54 fields).
- `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md`: Activity + Task (62 fields).
- `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md`: Schedule_Dependencies + Progress_Updates + Project_Baselines (33 fields).

Important confirmed semantics include: direct Module→Task with blank Sub_WBS_ID is valid; invalid nonblank Activity references are orphans; Task Is_Archived blank is treated active; Schedule_Dependencies is the authoritative Task predecessor table and blank Is_Active is legacy-active; Progress_Updates is evidence until approved application; Project_Baselines preserves archived WBS rows and active dependency snapshots. Task.Actual_Duration and Task.Sub_Sub_WBS_ID remain Historical/Compatibility/Uncertain; WBS_Hierarchy_Depth remains a legacy/compatibility field pending decision.

This is an initial source-backed inventory, not final WP-SI02 closure. Next, classify the remaining 21 tabs / 272 fields, beginning with Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions. No schema/source code change or live data operation occurred.

## WP-SI02 user/authentication/permission inventory checkpoint — 2026-12-19

The first source-backed field-contract inventory now covers 12/28 manifest tabs and 200/421 fields. Five additional tabs (51 fields) are documented in `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md`: Users, Project_Assignments, Auth_Credentials, Auth_Sessions and Role_Permissions.

Key findings: Users.Assigned_Project_IDs is legacy compatibility input; Project_Assignments contains paired role/status/timestamp fields with unresolved canonical pairs; Role_ID and Department_Or_Team are API aliases rather than physical Users headers; Auth_Credentials/Auth_Sessions contain sensitive verifier material (not reproduced); Role_Permissions is capped by server ceilings, Task is canonical and Client_Presentation_Export remains default-deny. User deletion is a multi-table destructive path and was only inspected, never executed.

Combined inventory documents: Project/Module (54), Activity/Task (62), dependency/progress/baseline (33), user/auth/permission (51). Remaining: 16 tabs / 221 fields. Next: Project Controls, reporting, finance/procurement and ancillary tables. WP-SI02 remains In Progress.

## WP-SI02 Project Controls and workload inventory checkpoint — 2026-12-19

Initial source-backed inventory now covers 20/28 manifest tabs / 314/421 fields. Eight additional tabs (114 fields) are documented in `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md`: Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals and Team_Workload.

The audit identified confirmed source-level validation gaps for separate remediation consideration: generic Project Controls save does not validate configured WBS references or enforce UI-required/enum/date/numeric constraints; invalid Risk Probability/Impact defaults to 3; Team_Workload save does not validate WBS parent chains and accepts per-row allocations above 100; Project Controls/Team_Workload deletes physically remove rows after Audit_Logs capture. No fixes were made.

Remaining: 8 tabs / 107 fields — Weekly_Reports, Procurement_Logistics, Financial_Monitoring, System_Settings, Audit_Logs, Escalations, Client_Presentations and PMO_Snapshots. Continue inventory before remediation prioritization.

## WP-SI02 complete first-pass field inventory checkpoint — 2026-12-19

The six source-backed field-contract inventories now cover **28/28 schema-v2 manifest tabs and 421/421 fields**. Consolidated coverage, sample workbook reconciliation and cross-table findings are in `WP-SI02_FIELD_CONTRACT_COVERAGE_MATRIX.md`.

The supplied sample workbook has exact ordered-header parity across 27 shared tabs / 408 headers, zero mismatches. Optional `PMO_Snapshots` is absent from the sample; `Roles` and `Import_Export_History` remain workbook-only/externally uncertain.

WP-SI02 is not closed. The next audit gate is a complete cross-consumer writer/reader trace across all fields, including dynamic registry paths, import/export/backup/restore, JSON snapshots, reports, client presentation and PMO digest/snapshot. A relationship matrix and evidence-backed remediation decision package follow. Existing uncertainty must remain explicit; field inventory completion does not authorize code/schema changes.

No live Sheet, runtime/browser/identity, import/restore, public token, migration, deployment, merge, paid service or destructive operation occurred.



## 2026-12-19 — WP-SI02 formal exit and WP-SI03 kickoff

The programme owner approved formal WP-SI02 closure at the documented source/mock acceptance level. WP-SI02 is **CLOSED**; the exit evidence and acceptance boundary are recorded in WP-SI02_EXIT_GATE_AUDIT.md. Live Sheets/Drive, Apps Script runtime, browser, identity/role and production acceptance are not implied.

WP-SI03 — Scheduling & Gantt Standardization is now **IN PROGRESS**. Its kickoff source map, fixed scope, initial verified observations, unresolved semantic questions and work sequence are recorded in WP-SI03_SCHEDULING_GANTT_AUDIT.md. Initial work is source discovery and rule mapping only. Do not begin implementation until the cross-consumer schedule rule matrix and evidence-backed gap register are prepared. WP-SI04 remains blocked until WP-SI03 formal exit. The fixed six-package programme sequence and single approved branch remain unchanged.

## WP-SI03 progress implementation and final consumer checkpoint — 2026-12-20

The seven-field Project Controls progress-measurement/API increment is approved and implemented at source level on the existing single branch. Schema v3 has 28 application-owned tabs and 428 ordered headers; the restore preview maps exact schema-v2 inputs to v3 by appending blank values, blocks mixed/unknown source versions and keeps destination validation strict. No live migration, restore or baseline capture was run.

Effective WBS progress is now used by Project Overview, weekly narrative Module outputs, Project Register, Portfolio, Executive Dashboard, WBS, Gantt, Progress Log target reads, Client Presentation (OVERALL/WBS/CUSTOM scopes), WBS hierarchy print/export and Project Progress report export. Final corrections SI03-G41–G43 removed three remaining raw-progress report paths.

Latest regression suite evidence is recorded in ROADMAP.md and SESSION_HANDOFF.md; all listed source/mock suites passed (including WP-SI01 238/238, WP-SI02 129/129, WBS Consumer 108/108 and Progress Measurement 11/11). WP-SI03 remains In Progress until the separate scheduling findings G01–G10 and G12–G17 receive final rule reconciliation and the formal exit gate is approved. WP-SI04 remains blocked.

No live Sheets/Drive, runtime/browser/identity acceptance, production deployment, merge, paid service, trigger/email or destructive test occurred.


## 2026-12-20 — Owner-directed WP-SI07 / WP-SI08 scope amendment

**Owner decision:** The programme owner directed that the Frontend–API–Process Flow Alignment Audit be executed first under WP-SI07 and that the original WP-SI07 scope be deferred unchanged to WP-SI08.

This decision supersedes earlier charter wording that capped the programme at WP-SI06 or stated that no WP-SI07 should be introduced. That wording remains as historical programme history and is no longer the governing sequence.

**Current order:** WP-SI01 through WP-SI06 remain closed at their recorded source-development level; **WP-SI07 — Frontend–API–Process Flow Alignment Audit is now IN PROGRESS**; **WP-SI08 — original WP-SI07 scope is DEFERRED and NOT STARTED**.

The current repository charter does not contain a separate detailed definition for the original WP-SI07 scope. Therefore WP-SI08 is not reinterpreted or expanded here; the original owner-approved scope must be carried forward intact from its prior owner scope record at WP-SI08 kickoff.

WP-SI07 is audit-first. It maps frontend forms and interactions to API signatures, dispatcher/permissions, server validation, database schemas, response handling and end-to-end process flow. It does not authorize application code changes, schema changes, EVM policy decisions, live Sheets/Drive operations, deployment, merge or paid services. The audit artifact is WP-SI07_FRONTEND_API_PROCESS_FLOW_ALIGNMENT_AUDIT.md.

The initial source baseline is ebb092de9b8c2072eacdb6360b1acc110e2024b3 on the existing branch pms-modernization/workspace-actions-and-compact-forms / PR #109. PR #109 remains Draft/Open/Unmerged; the main branch is unchanged.
