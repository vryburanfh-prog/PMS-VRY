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

Schema totals are contracts, not live data counts. Target contracts are CENTRAL 16 tabs / 236 headers and PROJECT 22 tabs / 386 headers.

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
| Client_Presentations | PROJECT payload; CENTRAL hash index | Preserve Deck_ID/Project_ID. Payload stays local; central publication index contains only token hash and minimal routing metadata. Never centralize plaintext Share_Token. |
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
| Approvals | PROJECT | Filter by Project_ID; preserve Approval_ID, actor, decision and timestamps. |
| Procurement_Logistics | PROJECT | Filter by Project_ID; preserve Procurement_ID and vendor/status/financial history; validate optional WBS references. |
| Financial_Monitoring | PROJECT | Filter by Project_ID; preserve Financial_ID, amounts, currency, period and history; do not recalculate. |
| PMO_Snapshots | Split | PORTFOLIO snapshots to CENTRAL; project snapshots to matching PROJECT DB. Preserve Snapshot_ID, Request_Key and source watermarks. |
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
