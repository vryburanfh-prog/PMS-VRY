# WP-MDB05 — Source-to-Target Migration Matrix

**Status:** Design baseline — In Progress  
**Branch:** pms-multidb/project-isolated-databases  
**Evidence basis:** Accepted MDB01 source inventory, MDB02 ownership allocation, MDB03 context boundary and MDB04 role manifests.

## 1. Binding migration invariants

- Preserve the original shared workbook as authoritative until a separately approved cutover.
- Preserve every Project_ID, primary key, foreign key, report correction chain, audit identifier and historical timestamp. No silent ID regeneration, renumbering or automatic re-parenting.
- A project-owned row is selected only by its authoritative scope field and written to that project's PROJECT database. Missing, malformed, conflicting or unknown ownership is quarantined; never guessed.
- Central-owned rows migrate once to CENTRAL. Mixed-scope tables are partitioned by explicit scope. One authoritative owner per business record; derived central summaries are not second sources of truth.
- Preserve values unless a deterministic, reversible transformation is documented and approved.
- A run is bound to Migration_ID, source snapshot identity and mapping version. Retries reconcile exact keys/checksums; they do not blindly append.
- A project cannot become operationally ACTIVE merely because rows were copied. Schema, binding, references, reconciliation and lifecycle gates must pass.
- This design authorizes no source mutation, test-copy data movement, production migration or cutover.

## 2. Table / record disposition

Schema totals are contracts, not live data counts. Owner-directed active target contracts supersede MDB04 V1: target schema V9 = 29 tabs / 456 headers; CENTRAL V2 = 15 tabs / 222 headers; PROJECT V2 = 21 tabs / 373 headers. The downloaded source sample remains V8; its legacy Client_Presentations tab is archive-only.

| Source table / class | Target | Selection and preservation rule |
|---|---|---|
| Projects | CENTRAL | One canonical row per Project_ID; preserve Project_ID and metadata. Provisioning state comes from registry/journal, not Project_Status. |
| Users | CENTRAL | Global identity once; preserve User_ID and identity semantics. |
| Auth_Credentials | CENTRAL | Preserve Credential_ID/User_ID and security fields; never copy to PROJECT. Orphan user references block affected records. |
| Auth_Sessions | CENTRAL | Preserve Session_ID, token hash, timestamps and revocation state. Migration must not create valid sessions. |
| Role_Permissions | CENTRAL | Global role/module policy once; preserve Permission_ID and policy values. |
| Project_Assignments | CENTRAL | Preserve Assignment_ID and User_ID/Project_ID relationship; resolve ambiguous active status before cutover. |
| System_Settings | CENTRAL | Portfolio-wide settings only. Unknown or project-specific settings require explicit disposition. |
| Audit_Logs | CENTRAL | Preserve all legacy rows and original fields. Populate added project-aware fields only where attribution is proven; otherwise classify LEGACY_UNATTRIBUTED. Record_ID alone is insufficient. |
| Escalations | Split | PORTFOLIO rows to CENTRAL; real Project_ID rows to exactly one PROJECT database. Invalid or ambiguous scope is quarantined. |
| Escalation_Project_Links | CENTRAL | Preserve Link_ID; validate central portfolio Escalation_ID and Project_ID endpoints. |
| Client_Presentations (legacy V8 source tab) | SOURCE_ONLY_RETAINED | Owner-directed feature retirement. Keep the three sampled deck rows and all source values only in the restricted source-retention artifact. Do not migrate payloads, Deck_IDs, raw tokens or hashes into active target databases. No central publication index or public link transition is required. Existing links will cease to resolve after later decommission deployment. |
| Module | PROJECT | Filter by Project_ID; preserve Main_WBS_ID and all values. |
| Activity | PROJECT | Filter by Project_ID; preserve Sub_WBS_ID, Parent_Main_WBS_ID and legacy fields; validate parent Module in same project. |
| Task | PROJECT | Filter by Project_ID; preserve Activity_ID primary key and Module/Activity/predecessor references; validate parent chain locally. |
| Schedule_Dependencies | PROJECT | Filter by Project_ID; preserve Dependency_ID and endpoints; both endpoints must exist in same project. |
| Project_Baselines | PROJECT | Filter by Project_ID; preserve Baseline_ID, Snapshot_JSON, revision and timestamps. Invalid snapshots are quarantined, not rewritten. |
| Progress_Updates | PROJECT | Filter by Project_ID; preserve Log_ID and evidence/history; validate WBS references locally. |
| Milestones | PROJECT | Filter by Project_ID; preserve Milestone_ID; validate optional WBS references. |
| Deliverables | PROJECT | Filter by Project_ID; preserve Deliverable_ID and history; validate optional WBS references. |
| Permits | PROJECT | Filter by Project_ID; preserve Permit_ID and evidence/status history. |
| Risks | PROJECT | Filter by Project_ID; preserve Risk_ID and assessment history. |
| Issues | PROJECT | Filter by Project_ID; preserve Issue_ID and status/correction history. |
| Repository_Links | PROJECT | Filter by Project_ID; preserve Repository_ID, URL and access classification. |
| Weekly_Reports | PROJECT | Filter by Project_ID; preserve Report_ID and Corrects_Report_ID chain; validate same-project chronology and references. |
| Team_Workload | PROJECT | Partition by Assigned_Project_ID, not Project_ID. Preserve Assignment_ID and WBS references. |
| Approvals | PROJECT | Filter by Project_ID; preserve valid Approval_ID values. Apply the owner-authorized target-only APR-#### replacement for the one date-typed sample key using the full snapshot next-unused key scan and deterministic Source_Row_Identity mapping. Preserve the original typed source value in the retention archive. |
| Procurement_Logistics | PROJECT | Filter by Project_ID; preserve Procurement_ID and vendor/status/financial history; validate optional WBS references. |
| Financial_Monitoring | PROJECT | Filter by Project_ID; preserve Financial_ID, amounts, currency, period and history; do not recalculate. |
| PMO_Snapshots | Split | Project_ID=PORTFOLIO → CENTRAL; canonical real Project_ID → matching PROJECT DB; blank/unknown/conflicting scope → quarantine. Preserve Snapshot_ID, Request_Key and source watermarks. |
| PMO_Digest_Dispatches | CENTRAL | Preserve Request_Key, Dispatch_ID and outcomes. Never resend or replay email as a migration side effect. |
| Roles (legacy workbook-only) | Source retention only | Excluded from active manifests under accepted consumer review; preserve unchanged in verified source archive. |
| Import_Export_History (legacy workbook-only) | Source retention only | Excluded from active manifests; preserve unchanged in verified source archive. |
| Project_Database_Registry, Database_Operation_Journal, Client_Presentation_Publications, PMO_Digest_Configurations | CENTRAL infrastructure | Initialize under MDB04 contract; do not fabricate historical provisioning events. |
| Project_Database_Metadata, Project_Event_Outbox | PROJECT infrastructure | Initialize under MDB04 contract; metadata receives exact binding row, outbox starts header-only. Do not backdate events. |

## 3. Required source snapshot evidence

Before any future execution, an authorized read-only inventory must record source workbook identity, schema family/hash, ordered headers, extraction time and consistency marker; per-tab row/key/duplicate/blank counts; Project_ID and Assigned_Project_ID populations; mixed-scope counts; formulas, validations, hidden/protected tabs and workbook-only tabs; owner/location/access; and verified source-retention backup identity.

Partition projects using canonical Project_ID in CENTRAL Projects. A project row whose ID is absent from Projects, or whose ownership conflicts with its parent/reference, is quarantined. Do not use row order, UI selection, creator identity or text labels as ownership evidence.

## 4. Field-level mapping contract

Each mapping must define source and target header hashes, role/tab, key, ownership predicate, every field transformation, null/default rules, reference checks, expected row counts and exception policy. Unknown source columns must not be silently dropped: stop and classify them as approved extension, source-only retention or blocking incompatibility. Dates/time zones, numeric precision, currency, formulas, hyperlinks, validations and serialized JSON require explicit fixtures and approved deterministic handling.

## 5. Evidence status

| Item | Status |
|---|---|
| Source schema inventory | Pass — source contract only |
| Accepted ownership allocation | Pass — MDB02 |
| Target role manifest totals/hashes | Pass — MDB04 design |
| Per-table disposition and ownership predicates | Design baseline complete |
| Actual source row counts / project volumes | Not Tested — no live data inspected |
| Actual duplicate keys / orphan references | Not Tested |
| Formula/value transformations | Partial — require source snapshot profiling |
| Source backup/retention verification | Not Tested |
| Test-copy rehearsal | Not Authorized / Not Tested |
| Production migration / cutover | Not Authorized |

## 6. Stop conditions

Stop before moving any row if source identity/schema differs, unknown tabs/columns appear, ownership is ambiguous, target hash/binding mismatches, duplicate keys exist, required references fail, mixed-scope discriminator is missing, source changes during extraction, or reconciliation totals do not match. Preserve evidence and request a bounded decision; do not repair the source or infer missing values.


## 7. Provisional static workbook sample profile — 2026-12-25

A previously uploaded Library artifact was located and inspected offline: **CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx** (Excel file, uploaded/modified 2026-12-23; 589,572 bytes). This is a static workbook copy, not a live Google Sheets inspection and not yet owner-confirmed as the authoritative migration snapshot. It must not be treated as a production row-count baseline or migration authorization.

Structural observations:
- 32 visible worksheets: the 30 V8 application tabs plus the two workbook-only tabs Roles and Import_Export_History.
- The 30 application tabs contain 469 ordered header positions, matching the MDB01 V8 source-schema baseline. The two workbook-only tabs contain 16 additional header positions.
- The workbook contains 572 non-empty data rows across the 30 application tabs, six rows in Roles and zero rows in Import_Export_History. It contains three Projects rows. These are sample-file counts only.
- No formula cells, merged ranges or protected worksheets were found in this Excel artifact. Three worksheets contain data validations. This does not establish live Google Sheets protections, named ranges, sharing, Drive ACLs or Apps Script behavior.
- All 30 application tabs are present. The workbook-only tabs are present and must remain preserved in the source-retention artifact under the accepted disposition.

Static data-integrity exceptions requiring controlled disposition before any migration:
1. Audit_Logs contains two duplicated Audit_ID groups, and neither pair is an exact duplicate. AUD-00008 rows differ by one second in Timestamp; AUD-00032 rows have the same timestamp but differ in Updated_Value JSON boolean representation (native false versus text FALSE). Preserve both rows and do not delete, merge, normalize or regenerate IDs. See WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md.
2. Fourteen Progress_Updates rows (LOG-0003–LOG-0015 and LOG-0018) have Project_ID PRJ-BSCS while Activity_ID resolves to Task records in PRJ-BFHB (13) or PRJ-LFSCS (1); their Module/Activity parent chain also conflicts. All fourteen are marked Approved in the sample. The current apiSaveProgressLogLocked_ source logic validates Task project ownership and exact Main_WBS_ID/Sub_WBS_ID parent chain. Preserve these approved historical records, but do not apply/replay them to foreign-project Tasks or include them in active progress roll-up until an evidence-backed owner disposition is approved.
3. The two blank Activity_ID rows have different meanings. LOG-0019 has a valid Sub_WBS_ID and a leaf Activity with no active Tasks; the current source permits this Activity-only progress-log mode, and the row is Rejected. LOG-0020 has neither Sub_WBS_ID nor Activity_ID and is Module-only; the current API rejects new Module-only Progress Logs, and the sample row is Rejected. Preserve both historical records; do not classify every blank Activity_ID as an error or force a Task ID.
4. Approvals contains one row whose Approval_ID cell is a native Excel date (2001-04-01), not a string identifier. Its Project_ID and Related_Main_WBS_ID / Related_Sub_WBS_ID references resolve to the same project and parent chain. The owner has authorized a replacement key in the target only; preserve the original typed source cell and apply the deterministic APR-#### mapping defined in the field-level specification.
3. Other sampled checks found no missing/unknown Project_ID in the principal project-scoped tables, no invalid Activity→Module parent, no invalid Task→Module/Activity parent, no invalid Project_Assignment user/project reference, no invalid Team_Workload Assigned_Project_ID or WBS link, and no invalid project-control WBS links in the checks performed. These results are limited to this static file and the checks listed; they are not a complete application-integrity verification.
4. The two Escalations rows are project-scoped in this sample. PMO_Snapshots, Escalation_Project_Links and PMO_Digest_Dispatches contain no data rows in this sample; their empty state is not evidence that future/other sources have no records.

**Updated evidence classification:** The schema/header baseline and this sample's row-level profile are now partially observed from a static Excel artifact. Actual live-source counts, freshness, concurrent-write consistency, live workbook metadata/ACL and exact execution cut-off remain Not Tested. The owner attributes the two duplicate Audit_ID groups and fourteen cross-project progress references to manual deletion/edit activity and states backend programming should be working normally. Treat this as owner-reported cause only, not independent forensic proof or a backend defect. Preserve every affected source row unchanged and keep rows that violate target key/reference constraints out of active target tables unless a separate evidence-based representation is approved. No source or backend fix is made in MDB05.


## 8. Corrected exception classification — 2026-12-25

The detailed offline reinspection supersedes the earlier shorthand description of sample exceptions. Both duplicate Audit_ID groups differ at the stored-value level; no exact duplicate pair was found. One blank Activity_ID row is a valid Activity-level historical scope, while the other is an invalid Module-only historical progress-log scope. A separate Approval_ID native-date key anomaly was also identified. The complete source locators, field-level evidence and conservative dispositions are in WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md and WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md.


## 9. PMO_Snapshots scope selector clarification — 2026-12-25

The accepted MDB01 table ownership/reference matrix records PMO_Snapshots scope as Project_ID / PORTFOLIO. Therefore the design selector is explicit: Project_ID exactly PORTFOLIO routes to CENTRAL; a canonical real Project_ID routes to that PROJECT database; blank, unknown or conflicting scope is quarantined. The uploaded sample has zero PMO_Snapshots rows, so this selector is source-contract evidence, not an empirical row-level test. No row was moved.


## 10. Owner-directed Client Presentation retirement — 2026-12-25

The owner has superseded the accepted V1 Client Presentation allocation. The feature is removed from the active target and application design because the Client role already provides PPCS access. PROJECT V2 has no Client_Presentations tab; CENTRAL V2 has no Client_Presentation_Publications table. The Client_Presentation_Export module is retired. Keep the Client role and its read-only PPCS permissions unchanged.

The legacy V8 Client_Presentations tab remains a known source archive-only tab. The three sample deck rows receive SOURCE_ONLY_RETAINED dispositions; no payload, public token or hash is loaded to active target. The original source/archive is not edited. Do not expose raw tokens. The exact new V2 manifests/counts/hashes are recorded in WP-MDB05_CLIENT_PRESENTATION_RETIREMENT_CHANGE.md and WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md.


## 11. Owner-directed migration strategy and approval key mapping — 2026-12-25

The owner selected the controlled source write-freeze and verified source-retention copy strategy for future extraction. The freeze, live read, backup creation/verification and data movement remain separately authorized operations.

The date-typed Approval_ID exception will use a migration-only replacement key. The source cell remains unchanged in the retention copy. Use the existing APR + four digit key convention. Scan the full execution snapshot for the next unused key; APR-0001 is only the sample-derived candidate if no collision exists. Map the replacement deterministically to Migration_ID + Source_Row_Identity in the restricted migration manifest and reuse it on retries.

The two duplicate Audit_ID groups and fourteen approved cross-project Progress_Updates references are owner-attributed to manual deletion/edit activity. No backend defect is inferred. Preserve all rows and re-check against the exact execution snapshot. Invalid rows cannot be forced into active CENTRAL unique-key or PROJECT same-project parent relations.
