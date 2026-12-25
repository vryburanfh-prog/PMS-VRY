# WP-MDB05 — Field-Level Migration Mapping Specification

**Status:** Design baseline — In Progress  
**Authority:** Accepted MDB02 ownership allocation and ADR Sections 18–20; accepted MDB04 role manifests and key/reference contract.  
**Source:** V8 source contract, 30 tabs / 469 ordered header positions.  
**Target:** CENTRAL 16 tabs / 236 headers; PROJECT 22 tabs / 386 headers.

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
| Role_Permissions | CENTRAL / Role_Permissions | All global policy rows. | Permission_ID | Exact 1:1; preserve policy values and existing Role_Name + Module_Name semantics. Do not substitute legacy Roles tab. |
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
| Approvals | PROJECT / Approvals | Project_ID equals one canonical project. | Approval_ID | Exact 1:1 only after key type/format is valid. Validate Related_Main_WBS_ID and Related_Sub_WBS_ID within same project. Do not stringify a date-formatted key without owner-approved evidence. |
| Procurement_Logistics | PROJECT / Procurement_Logistics | Project_ID equals one canonical project. | Procurement_ID | Exact 1:1; preserve quantities, currency, costs, vendor and status history; do not recalculate financial values. Validate optional WBS references locally. |
| Financial_Monitoring | PROJECT / Financial_Monitoring | Project_ID equals one canonical project. | Financial_ID | Exact 1:1; preserve amount, currency, period and history; do not recalculate or round during transfer. |
| Client_Presentations | PROJECT / Client_Presentations | Project_ID equals one canonical project. | Deck_ID | Preserve local deck payload and all source fields. Existing 32-hex Share_Token values are restricted legacy migration inputs only. Create central publication hash index only after token/deck/project verification; never copy plaintext token to CENTRAL, logs or exception reports. Keep legacy links governed by accepted MDB02 DR-08 transition. |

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
3. Approvals.Approval_ID: sample has a date-typed value where the target primary-key contract expects a stable identifier; obtain evidence/owner disposition before any coercion or migration.
4. PMO_Snapshots: apply the source-contract selector Project_ID=PORTFOLIO for CENTRAL and a canonical real Project_ID for PROJECT; the sample has zero rows, so row-level behavior remains untested. Blank/unknown values are quarantined.
5. Projects summary fields: define a deterministic, versioned first projection and retain the legacy source values as evidence; do not expose unverified legacy summary values as current.
6. Legacy Client_Presentations token transition: verify each token/deck binding in restricted context and produce a hash-only index; no raw token in reports.
7. Actual source snapshot freshness and backup identity remain unconfirmed.

## 7. Stop rule

A field-level mapping is not execution-ready while any required key, owner predicate, value transformation, target header, source snapshot or reference rule is unknown. Stop only the affected row/table/project where safe; never silently omit it or make a guessed correction. Every source row still receives one auditable disposition.


## 8. Workbook-only Roles consumer cross-check

The accepted exclusion of the workbook-only Roles tab was cross-checked against current source. apiGetRoleAccessAdminData() calls resolvePhase12TabName_('roles'); that resolver returns DB_CONFIG.TABS.ROLE_PERMISSIONS / Role_Permissions, not the separate physical workbook-only Roles tab. The global active role policy source remains Role_Permissions. Thus no conflict was found between the accepted MDB02/MDB04 exclusion and the actual Phase 12 resolver. The MDB01 ownership matrix now carries a clarification addendum because its earlier wording was ambiguous. No source code was modified.


## 9. Existing-project identity and initializer binding

For migration, preserve the existing central Projects row and its Project_ID. A migration operation reserves a new Project_Database_ID and binds one new PROJECT workbook to that existing Project_ID through the central registry/journal. Do not invoke the ordinary Save Project path in a way that generates a new Project_ID, duplicate Projects row or duplicate creator assignment. Reuse the accepted MDB04 exact PROJECT manifest/initializer/verifier contracts, but through a distinct, journaled existing-project migration operation. Project_Database_Metadata receives the exact existing Project_ID plus the reserved Project_Database_ID and manifest hash; Project_Event_Outbox starts header-only. This is a design contract only and requires separate execution authorization.
