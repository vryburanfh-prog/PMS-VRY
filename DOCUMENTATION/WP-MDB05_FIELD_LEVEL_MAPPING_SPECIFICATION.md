# WP-MDB05 — Field-Level Migration Mapping Specification

**Status:** Design baseline — In Progress  
**Authority:** Accepted MDB02 ownership allocation and ADR Sections 18–20; accepted MDB04 role manifests and key/reference contract.  
**Legacy source sample:** V8, 30 tabs / 469 ordered header positions.  
**Owner-directed active target design:** V9 schema 29 tabs / 456 headers; CENTRAL V2 15 tabs / 222 headers; PROJECT V2 21 tabs / 373 headers. The legacy V8 Client_Presentations tab is a known archive-only source tab.

## 1. Default field mapping rule

For every source-defined table included in a target role, map every V8 field by exact header name and preserve the original value and source ordering. Do not rename physical tabs or headers. The target role manifest controls target tab order and ordered headers; source column order is not permission to alter target manifest order.

No normalization is allowed merely for convenience. Dates, timestamps, numeric precision, booleans, strings, formulas, JSON, URLs, line breaks and empty/null distinctions must be preserved or transformed only under an explicit deterministic fixture. Every non-identity transformation must record source value type, target value type, rule/version, reversible representation and before/after checksum.

A source field absent from the target is never silently discarded. It must be assigned one of: retained in source archive, mapped to a documented target field, preserved in a controlled migration evidence artifact, or quarantined pending decision. An unknown source header, target header or schema family mismatch stops the affected mapping.

## 2. Role-specific source table mapping

| Source table | Target role / tab | Record selector | Primary key | Field mapping and special rule |
|---|---|---|---|---|
| Projects | CENTRAL / Projects | Every canonical source project row; Project_ID must be unique and nonblank. | Project_ID | Preserve 28 V8 fields. Append five summary provenance fields. Overall_Planned_Progress, Overall_Actual_Progress and Project_Health are derived projections in target: do not present unverified legacy values as current target projections; preserve legacy values in source evidence and populate target projection only after verified project-data read-back/calculation. |
| Users | CENTRAL / Users | All global identity rows. | User_ID | Exact 1:1 V8 fields; preserve User_ID and email identity. Do not create users from assignment-only references. |
| Auth_Credentials | CENTRAL / Auth_Credentials | All global credential rows. | Credential_ID | Exact 1:1; preserve User_ID relationship and credential status. Never copy credential rows to PROJECT. Do not expose credential material in reports/logs. |
| Auth_Sessions | CENTRAL / Auth_Sessions | All session-history rows. | Session_ID | Exact 1:1; preserve expiry/revocation evidence. Migration must not create a live session or reactivate a revoked/expired session. |
| Role_Permissions | CENTRAL / Role_Permissions | All global policy rows except the retired `Module_Name=Client_Presentation_Export` feature rows. | Permission_ID | Preserve all remaining role/module policy rows 1:1; retain source rows for the removed module in restricted source-retention evidence. Do not alter the separate Client role or its PPCS page/module grants. Do not substitute legacy Roles tab. |
| Project_Assignments | CENTRAL / Project_Assignments | All canonical user/project assignment rows. | Assignment_ID | Exact 1:1; validate User_ID → Users and Project_ID → Projects. Preserve active/inactive/status fields; do not infer or consolidate assignments by email. |
| System_Settings | CENTRAL / System_Settings | Portfolio-wide settings only. | Setting_Key | Preserve exact keys/values/types. Project-specific or unknown settings are not silently centralized; classify separately. |
| Audit_Logs | CENTRAL / Audit_Logs | All legacy audit rows, subject to duplicate-key disposition. | Audit_ID | Preserve ten V8 fields and append seven target fields. For legacy rows, new project-aware fields remain blank unless independently proven. Do not infer Project_ID from Record_ID alone; do not create historical outbox events. |
| Escalations | CENTRAL or PROJECT / Escalations | Scope_Type=PORTFOLIO → CENTRAL; Scope_Type=PROJECT with a real Project_ID → that PROJECT. Scope_Type and Project_ID must agree. | Escalation_ID | Exact 1:1 fields. Exactly one target owner. Unknown scope, invalid Project_ID or contradictory fields are quarantined. |
| Escalation_Project_Links | CENTRAL / Escalation_Project_Links | Links only for portfolio-scope central Escalations; each Project_ID must resolve centrally. | Link_ID | Exact 1:1; validate Escalation_ID and Project_ID. Do not migrate project-local escalation links into this central table. |
| PMO_Snapshots | CENTRAL or PROJECT / PMO_Snapshots | Project snapshot with Project_ID equal to a canonical real Project_ID → that PROJECT. Portfolio snapshot with Project_ID exactly PORTFOLIO → CENTRAL. Blank, unknown or conflicting Project_ID → quarantine. | Snapshot_ID | Project target retains 14 V8 fields; central target appends four provenance fields. Do not infer portfolio scope from blank Project_ID, label text or row order. The reserved PORTFOLIO marker is grounded in the accepted MDB01 source-scope matrix (Project_ID / PORTFOLIO scope). The sample contains zero PMO_Snapshots rows, so the selector is defined by source contract but not empirically exercised in this sample. |
| PMO_Digest_Dispatches | CENTRAL / PMO_Digest_Dispatches | All dispatch/idempotency history rows. | Request_Key | Exact 1:1; preserve dispatch outcomes and UNKNOWN states. Never resend, replay or trigger an email as a migration side effect. |
| Module | PROJECT / Module | Project_ID equals one canonical Projects.Project_ID. | Main_WBS_ID | Exact 1:1; preserve Module identity, weight, schedule and progress values. Parent/child references must remain same-project. |
| Activity | PROJECT / Activity | Project_ID equals one canonical Projects.Project_ID. | Sub_WBS_ID | Exact 1:1; preserve Activity ID and Parent_Main_WBS_ID. Validate parent Module in same project; do not re-parent. |
| Task | PROJECT / Task | Project_ID equals one canonical Projects.Project_ID. | Activity_ID | Exact 1:1; preserve Task key and Module/Activity parents, predecessor and progress fields. Validate strict same-project Task → Activity → Module chain. |
| Schedule_Dependencies | PROJECT / Schedule_Dependencies | Project_ID equals one canonical project. | Dependency_ID | Exact 1:1; both dependency endpoints must resolve to valid Task records in the same project; preserve direction/type/lag. |
| Project_Baselines | PROJECT / Project_Baselines | Project_ID equals one canonical project. | Baseline_ID | Exact 1:1; preserve snapshot JSON, revision, approval and timestamps. Never regenerate snapshots. |
| Progress_Updates | PROJECT / Progress_Updates | Project_ID equals one canonical project. | Log_ID | Exact 1:1; preserve approved/rejected/submitted history, evidence and correction context. Activity_ID, when populated, references Task.Activity_ID and must match Project_ID plus Main_WBS_ID/Sub_WBS_ID parent chain. The migration-specific validator must enforce this independently; do not rely on the existing restore/import preflight progress block, which does not visibly enforce these same-project/parent-chain comparisons for legacy rows. A blank Activity_ID is not automatically invalid: a valid Sub_WBS_ID with no active Tasks may be an Activity-level log. Module-only legacy rows are not valid new progress-log scope but must remain preserved as historical exceptions. |
| Milestones | PROJECT / Milestones | Project_ID equals one canonical project. | Milestone_ID | Exact 1:1; validate optional WBS references within same project. |
| Deliverables | PROJECT / Deliverables | Project_ID equals one canonical project. | Deliverable_ID | Exact 1:1; preserve revision/submission/status history; validate optional WBS references locally. |
| Permits | PROJECT / Permits | Project_ID equals one canonical project. | Permit_ID | Exact 1:1; preserve dates, status, evidence and approval history. |
| Risks | PROJECT / Risks | Project_ID equals one canonical project. | Risk_ID | Exact 1:1; preserve assessment values, owners, mitigations and history. |
| Issues | PROJECT / Issues | Project_ID equals one canonical project. | Issue_ID | Exact 1:1; preserve status, resolution and correction history. |
| Repository_Links | PROJECT / Repository_Links | Project_ID equals one canonical project. | Repository_ID | Exact 1:1; preserve URL and access classification. Optional WBS references must resolve locally. |
| Weekly_Reports | PROJECT / Weekly_Reports | Project_ID equals one canonical project. | Report_ID | Exact 1:1; preserve every report version and void/correction fields. Corrects_Report_ID must resolve within same project and preserve chronology; never collapse to latest report. |
| Team_Workload | PROJECT / Team_Workload | Assigned_Project_ID equals one canonical Projects.Project_ID. | Assignment_ID | Exact 1:1; ownership is Assigned_Project_ID, not Project_ID. Validate optional WBS references within that assigned project. Do not merge identities by display name. |
| Approvals | PROJECT / Approvals | Project_ID equals one canonical project. | Approval_ID | Preserve all valid identifiers exactly. For the single owner-confirmed sample date-typed primary key, assign a deterministic replacement APR-#### only in the migration target using Section 13; preserve the original typed date in source retention. Validate Related_Main_WBS_ID and Related_Sub_WBS_ID within the same project. Do not stringify the date or mutate source. |
| Procurement_Logistics | PROJECT / Procurement_Logistics | Project_ID equals one canonical project. | Procurement_ID | Exact 1:1; preserve quantities, currency, costs, vendor and status history; do not recalculate financial values. Validate optional WBS references locally. |
| Financial_Monitoring | PROJECT / Financial_Monitoring | Project_ID equals one canonical project. | Financial_ID | Exact 1:1; preserve amount, currency, period and history; do not recalculate or round during transfer. |
| Client_Presentations (legacy V8) | SOURCE_ONLY_RETAINED | All original legacy rows retained in restricted source-retention artifact; no active target selector. | Deck_ID (source) | Owner-directed feature retirement. Do not migrate deck payload/metadata, raw Share_Token or token hashes to CENTRAL or PROJECT V2. No new publication index and no legacy token transition. Existing public links cease resolving after later source decommission deployment. |

## 3. Source-only retention

| Source tab | Active target | Required treatment |
|---|---|---|
| Roles | None | Preserve unchanged in verified source-retention artifact. Do not initialize in CENTRAL or PROJECT. |
| Import_Export_History | None | Preserve unchanged in verified source-retention artifact. Do not initialize in CENTRAL or PROJECT. |

## 4. New target infrastructure — no fabricated history

| Target table | Creation/population rule |
|---|---|
| Project_Database_Registry (CENTRAL) | One verified binding per migrated Project_ID only after the exact target workbook, role manifest, metadata and independent verification are evidenced. Never invent Spreadsheet_ID or mark ACTIVE from row-copy completion. |
| Database_Operation_Journal (CENTRAL) | Append real migration operation steps with stable Operation_ID/Request_Key and evidence. Do not backfill fake provisioning/migration events or mark historical steps as executed. |
| Client_Presentation_Publications (CENTRAL) | One verified publication index entry per retained published deck only after the legacy token hash and exact Project_ID/Deck_ID binding are verified. Store hash only. |
| PMO_Digest_Configurations (CENTRAL) | Create only from an approved current configuration decision; do not infer active schedules/recipients from dispatch history. |
| Project_Database_Metadata (PROJECT) | Exactly one row per project DB, populated from verified central reservation/binding and exact PROJECT manifest hash. |
| Project_Event_Outbox (PROJECT) | Header-only at migration start. Do not turn historical audit rows into new outbox events. |

## 5. Value-type and transformation register

No transformation is approved by default. Before execution, profile and fixture-test:
- Dates/timestamps: date-only versus timestamp, workbook timezone, serial-date handling and empty values.
- Numeric values: precision, decimal scale, percentages, quantities, currency and negative/zero semantics.
- Boolean values: native boolean versus text such as TRUE/FALSE; do not silently coerce legacy audit JSON.
- JSON/text: parseability, canonicalization, unknown properties, escaped strings and payload size.
- Formulas: preserve formula and calculated value separately if any source formula exists; do not replace formulas with cached values silently.
- Hyperlinks/URLs: preserve exact target and display text; classify access restrictions.
- Data validation, named ranges, hidden/protected sheets and workbook metadata: inventory separately; Excel observations do not establish Google Sheets behavior.
- Null/blank: preserve distinction where source semantics require it; never replace missing foreign keys with defaults.

## 6. Explicit unresolved mapping dependencies

1. Audit_Logs duplicate Audit_ID policy: preserve every row; determine whether the conflicting duplicate-key groups remain source-only retained or can be represented under an owner-approved legacy identity policy without rewriting historical Audit_ID.
2. Progress_Updates cross-project and invalid-scope historical rows: preserve original records and decide whether to keep them outside active target tables in the verified source archive/exception package until disposition.
3. Approvals.Approval_ID: owner has authorized a migration-only replacement APR-#### key for the sample date-typed primary key; the full execution snapshot must determine the next unused collision-free key. See Section 13.
4. PMO_Snapshots: apply the source-contract selector Project_ID=PORTFOLIO for CENTRAL and a canonical real Project_ID for PROJECT; the sample has zero rows, so row-level behavior remains untested. Blank/unknown values are quarantined.
5. Projects summary fields: calculate Overall_Planned_Progress and Overall_Actual_Progress from the verified WBS projection; treat Project_Health according to the accepted MDB02 derived-read-model rule, with the unresolved source/target contract recorded in Section 11.
6. Client_Presentations: owner has directed complete feature retirement. Preserve the legacy source tab/rows only in verified source retention; no target mapping, token hashing or publication index.
7. Actual source snapshot freshness and backup identity remain unconfirmed.

## 7. Stop rule

A field-level mapping is not execution-ready while any required key, owner predicate, value transformation, target header, source snapshot or reference rule is unknown. Stop only the affected row/table/project where safe; never silently omit it or make a guessed correction. Every source row still receives one auditable disposition.


## 8. Workbook-only Roles consumer cross-check

The accepted exclusion of the workbook-only Roles tab was cross-checked against current source. apiGetRoleAccessAdminData() calls resolvePhase12TabName_('roles'); that resolver returns DB_CONFIG.TABS.ROLE_PERMISSIONS / Role_Permissions, not the separate physical workbook-only Roles tab. The global active role policy source remains Role_Permissions. Thus no conflict was found between the accepted MDB02/MDB04 exclusion and the actual Phase 12 resolver. The MDB01 ownership matrix now carries a clarification addendum because its earlier wording was ambiguous. No source code was modified.


## 9. Existing-project identity and initializer binding

For migration, preserve the existing central Projects row and its Project_ID. A migration operation reserves a new Project_Database_ID and binds one new PROJECT workbook to that existing Project_ID through the central registry/journal. Do not invoke the ordinary Save Project path in a way that generates a new Project_ID, duplicate Projects row or duplicate creator assignment. Reuse the accepted MDB04 exact PROJECT manifest/initializer/verifier contracts, but through a distinct, journaled existing-project migration operation. Project_Database_Metadata receives the exact existing Project_ID plus the reserved Project_Database_ID and manifest hash; Project_Event_Outbox starts header-only. This is a design contract only and requires separate execution authorization.


## 10. Source-backed CENTRAL project progress projection — 2026-12-25

### 10.1 Authority and inputs

Current V8 source contains a shared read-only calculation path:
- `SOURCE_CODE/Database.gs`: `buildProjectWbsProgressProjection_()`
- `SOURCE_CODE/ProgressMeasurement.gs`: `calculateProjectProgressSummaryFromProjection_()`

The calculation accepts one canonical project configuration (Project_ID, Progress_Method and Rollup_Weight_Basis) plus that project's active Modules (Main_WBS), Activities (Sub_WBS), and Tasks (Activities). The migration/aggregation layer must load only rows whose Project_ID matches the canonical CENTRAL Projects.Project_ID and whose parent chain passes `validateTaskParentChain_()`. Approved Progress_Updates evidence may be consulted by the existing task measurement helper for milestone-binary evidence. Do not use rows from another project or unvalidated/orphan Tasks in the roll-up.

### 10.2 Deterministic calculation contract

1. **Active scope:** exclude archived Modules, Activities and Tasks. Validate Task → Activity → Module parent chain against the same Project_ID. Count orphan Tasks separately; they do not contribute to valid roll-up and make data quality DEGRADED.
2. **Project-level Module weights:** for MANUAL_WBS_WEIGHT, use approved Module WBS_Weight percentages and require valid sibling allocation totaling 100% (tolerance 0.01). For TECHNICAL_WBS_WEIGHT, use non-negative approved weights normalized by their sum; a non-empty Module set with zero total is unavailable. LEGACY_COMPATIBILITY uses the existing Progress_Method fallback rules below.
3. **Activity-level weights:** within each Module, allocate its project weight across active Activities using Activity WBS_Weight (or the legacy/technical weight basis); manual sibling percentages must total 100%. A Module with no Activities uses its own valid Module execution progress and Planned_Progress.
4. **Task-level weights:** within each Activity that has active Tasks, allocate that Activity's share across valid Tasks using Activity_Weight; manual Task sibling percentages must total 100%. An Activity with no active Tasks is itself the execution/progress-bearing unit and uses its own effective execution progress and Planned_Progress. Do not manufacture a Task.
5. **Legacy weight fallback:** `getProjectRollupWeight_()` uses manual WBS weights for Manually Approved WBS Weights; Target_Quantity for Quantity-Based Accomplishment when positive; Baseline_Duration for Duration-Based Weighting when positive; otherwise positive WBS_Weight / Activity_Weight, falling back to 1 where the legacy rule requires a non-zero default. Preserve the configured Rollup_Weight_Basis and Progress_Method; do not silently switch methods.
6. **Task actual progress:** use the existing `getEffectiveTaskActualProgress_()` contract, including explicit measurement methods, approved evidence for milestone-binary completion, quantity-based calculation where applicable, and the existing Completed-with-zero fallback. Planned progress is bounded to 0–100. Do not overwrite the source Task value merely to calculate a projection.
7. **Aggregation and precision:** calculate Task → Activity → Module → Project. Mirror the source's persisted intermediate Activity precision (two decimal places) before higher-level aggregation; output overall planned and actual progress rounded to two decimal places. A missing active Module set or zero project-weight denominator yields UNAVAILABLE, not a fabricated zero.
8. **Provenance:** write the result only to the CENTRAL Projects row after independent PROJECT read-back and reconciliation. Populate `Summary_Source_Database_ID`, `Summary_As_Of`, `Summary_Source_Watermark`, `Summary_Completeness_Status` and `Summary_Calculation_Version` together with the summary values. No stale/partial result may be represented as current or complete.

### 10.3 Projection result and quality

- `Overall_Planned_Progress` and `Overall_Actual_Progress` are derived from the validated project WBS projection; do not copy legacy Projects values as if they were verified target values.
- `Summary_Completeness_Status` must use the accepted MDB02 ADR Section 19.11 values: `CURRENT`, `STALE`, `PARTIAL`, `UNAVAILABLE` and `INCOMPATIBLE_SCHEMA`. Do not introduce `COMPLETE`, `DEGRADED` or another new enum for this field. Map source progress quality (`VALID`, `DEGRADED`, `UNAVAILABLE`) to central summary completeness only through an explicitly versioned rule: valid complete read-back may be CURRENT; incomplete coverage or validated orphan/partial data is PARTIAL; a failed read with a prior verified projection is STALE; no verified projection is UNAVAILABLE; incompatible headers/manifest are INCOMPATIBLE_SCHEMA. The source progress quality field remains a separate diagnostic.
- If any required WBS data, source watermark, database binding, calculation input or validation is missing/uncertain, do not publish a complete current summary. Retain the last verified value only with its original as-of/watermark and a non-current completeness state, or clear the projection if no verified prior result exists, as required by the accepted contract.
- `Project_Health` is not produced by `calculateProjectProgressSummaryFromProjection_()`. Current V8 source stores it as an editable Projects field: the update API accepts it and portfolio views read/filter it, but no source health-derivation function was found. However, accepted MDB02 ADR Section 19.11 classifies target `Project_Health` as a derived read-model field refreshed from the owning PROJECT database, and MDB04 keeps it blank until a verified project-source projection exists. These are materially different contracts. Therefore do not copy the legacy stored value into target CENTRAL `Project_Health` as if it were a verified derived value, and do not invent a health formula from progress/status. Preserve the exact legacy value (including blank/null/type) in the immutable source-retention artifact and row-level migration evidence. Keep target `Project_Health` unavailable/blank until a separate approved health derivation/source contract is defined and verified. This is an open MDB05 mapping dependency and blocks claiming the complete Projects projection contract; it does not block documenting the progress percentage algorithm.

### 10.4 Evidence boundary and remaining dependency

This contract is a static source-code interpretation, not a new calculation implementation or runtime result. Source inspected: `SOURCE_CODE/Database.gs` functions `buildProjectWbsProgressProjection_()`, `validateTaskParentChain_()`, `recalculateProjectProgressEngine_()`; `SOURCE_CODE/ProgressMeasurement.gs` functions `calculateProjectProgressSummaryFromProjection_()`, `getProjectRollupWeight_()`, `getEffectiveTaskActualProgress_()`. No source or tests were changed/run.

The read-only projection function and persisted recalculation engine must be compared with deterministic fixtures during a separately authorized MDB08 rehearsal to prove parity for manual, technical, legacy, quantity, duration, childless Activity, childless Module, archived and orphan-Task cases. Do not execute the persisted recalculation engine during migration merely to obtain a summary: it writes roll-ups back into the source project workbook.


## 11. Project_Health derived model — owner-authorized proposal pending policy acceptance

**Accepted target rule:** MDB02 ADR Section 19.11 requires `Project_Health` to be a derived read-model refreshed from the owning PROJECT database. MDB04 leaves the initial central value unavailable until a verified project-source projection exists.

**Observed V8 source behavior:** Project_Health is stored on the shared Projects row, accepted by the ordinary project update API, and read/filtered by portfolio views. Static source review did not locate a V8 function that derives health from WBS, schedule, cost, risk, issue, scope, quality or resource data.

**Owner direction:** introduce a health algorithm following industry practice and propose its criteria/principles. The owner authorized the proposal, DOCUMENTATION/WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md, rule-set `PPC_HEALTH_V1`. It uses multidimensional evidence and worst-dimension RAG precedence, rather than a simple progress percentage or average score. This resolves the design direction for the former source/target conflict; the policy parameters still await owner acceptance before implementation. Legacy V8 Project_Health values remain unchanged in source-retention evidence and are not copied into target CENTRAL as calculated values.

The proposed standard covers schedule/milestones, cost/commercial, scope/deliverables/quality, risks/issues and resources/prerequisites. It uses the existing output values `On Track`, `At Risk`, `Critical` and the accepted five summary provenance fields; no new schema field is introduced. Its 5%/10% schedule/cost tolerances are proposed initial PMO defaults, not universal standards. The owner must accept/adjust dimensions, threshold bands, baseline precedence and data-quality/freshness gates before MDB07 implementation.

This resolves the earlier source/target design ambiguity with a proposed derivation contract; policy approval and deterministic test/rehearsal evidence remain open. Do not claim a calculated value until source inputs, baseline, same-project binding, as-of watermark and completeness are verified.


## 12. Owner-directed retirement and source archive rule — 2026-12-25

The previous Client_Presentations PROJECT mapping and central token-index transition are superseded by the owner direction. No Client Presentation payload, Deck_ID, Share_Token or token hash is mapped into active target V2. Each legacy source row receives SOURCE_ONLY_RETAINED, with its exact source-row identity/checksum captured in the restricted retention manifest. The old V8 tab is recognized as an explicitly excluded legacy source table, not treated as an unexplained/unexpected tab. The Client role and its PPCS access are not part of this feature retirement.


## 13. Owner-authorized Approval_ID replacement mapping

The owner selected replacement-key handling for the sample Approvals row whose V8 Excel cell is a native date (2001-04-01) instead of a stable identifier. This is a narrowly authorized migration transformation, not permission to edit the source cell or rewrite other valid Approval_IDs.

### 13.1 Allocation rule

- Preserve the original date-typed cell and its exact native value/type in the immutable source-retention copy and restricted migration mapping.
- During an authorized execution snapshot, scan the complete authoritative Approvals table and all candidate target keys. Validate existing `APR-####` values and identify the highest valid numeric suffix and any gaps/collisions. Do not infer the next number from the three-project static sample alone.
- Allocate the next unused key using the existing source key convention `APR-` plus four-digit zero padding. For the current one-row sample, `APR-0001` is the candidate only if the full execution snapshot proves that no collision exists. The authoritative execution mapping may therefore use a different next-unused key.
- Bind the allocation to Migration_ID + Source_Row_Identity and record a deterministic replacement in the migration manifest before target write. A retry with the same migration identity must reuse the already assigned key; it must never generate another key.
- If the proposed key is already in use, invalid, non-monotonic under the generator contract or otherwise ambiguous, stop and reserve a collision-free value through the central migration operation journal. Do not blindly append or reuse an unrelated record key.

### 13.2 Mapping evidence

For the affected row, the restricted mapping record must contain: Source_Snapshot_ID, source tab and physical row locator, Source_Row_Identity, original typed Approval_ID value, replacement Approval_ID, mapping rule/version, allocation evidence, Project_ID, source row checksum and target checksum. Raw source values remain restricted; exception reports should identify the source row by opaque locator and redacted evidence, not expose sensitive approval payload.

The current V8 Approvals headers contain no separate foreign-key field referencing Approval_ID. Nevertheless, MDB07 must re-run the source/consumer reference inventory and the complete target key/reference scan before execution. If a consumer or external reference to the original identifier is discovered, stop for an explicit mapping extension rather than silently breaking it.

### 13.3 Reconciliation

The source row receives one exact disposition (MIGRATED with approved key transformation, SOURCE_ONLY_RETAINED or QUARANTINED). Reconcile the row through its Source_Row_Identity and value checksums, not by expecting the target Approval_ID to equal the invalid date-typed source cell. The restricted mapping must prove one-to-one source-to-target identity. The source workbook itself is never changed.

## Owner-approved Project_Health derivation contract — 2026-12-25

PPC_HEALTH_V1 is owner-approved as the starting PMO policy, including the 5%/10% schedule and cost default bands. Treat the complete Project Health Derivation Standard as the approved target derivation contract: five dimensions, non-compensatory severity precedence, hard-stop overrides, approved baseline/project applicability rules, same-project verified source and same-watermark requirements, fail-closed freshness/completeness and explicit coverage limitations. Stricter formally approved project/contract tolerances take precedence. This supersedes any earlier wording in this mapping that says owner approval of the policy or default bands is still pending.

Do not produce On Track if mandatory evidence is missing, stale, inconsistent, unavailable or incompatible. The value is a derived CENTRAL read-model with the existing provenance/completeness fields; legacy V8 values remain source-retention evidence only. Policy approval does not itself authorize implementation or operational migration.

