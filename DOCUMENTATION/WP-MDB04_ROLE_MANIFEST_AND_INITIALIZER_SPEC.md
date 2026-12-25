# WP-MDB04 — Role Manifest and Project Initializer Specification

**Status:** Closed / Accepted — Design Complete by owner acceptance on 2026-12-25  
**Authority:** Accepted WP-MDB02 ADR Sections 18–20  
**Source schema:** V8 only  
**Target of this specification:** Newly created PROJECT database  
**Central database:** Pre-existing control plane; validated as a prerequisite, never created by Save Project

## 1. Manifest identity

V8 is the authoritative source for existing tab names and ordered headers. It is not a full-workbook copy target.

| Role | Contract version | Schema family | Target tabs | Target header positions |
|---|---|---|---:|---:|
| CENTRAL | `PMS_CENTRAL_V1` | V8 | 16 | 236 |
| PROJECT | `PMS_PROJECT_V1` | V8 | 22 | 386 |

The CENTRAL totals are a readiness/reference contract for the existing control plane. Save Project must not create, clone or reinitialize CENTRAL.

The current source `SOURCE_CODE/DatabaseSchema.gs` declares V8, 30 tabs and 469 ordered headers. It marks five ancillary tabs optional for a legacy single-workbook deployment. In a newly provisioned role-specific database, every tab owned by that role is **required**, including the role's ancillary tabs. Optional legacy usage does not mean optional project structure.

## 2. PROJECT manifest — canonical tab order and header counts

The canonical order is fixed here for the project role. Existing V8 header arrays are copied byte-for-byte in their existing order; do not rename physical tabs or headers as part of provisioning.

| Order | Tab | Header count | Source |
|---:|---|---:|---|
| 1 | Escalations | 12 | V8 |
| 2 | Client_Presentations | 13 | V8 |
| 3 | Module | 27 | V8 |
| 4 | Activity | 35 | V8 |
| 5 | Task | 32 | V8 |
| 6 | Schedule_Dependencies | 12 | V8 |
| 7 | Project_Baselines | 8 | V8 |
| 8 | Progress_Updates | 14 | V8 |
| 9 | Milestones | 12 | V8 |
| 10 | Deliverables | 14 | V8 |
| 11 | Permits | 17 | V8 |
| 12 | Risks | 16 | V8 |
| 13 | Issues | 15 | V8 |
| 14 | Repository_Links | 10 | V8 |
| 15 | Weekly_Reports | 32 | V8 |
| 16 | Team_Workload | 15 | V8 |
| 17 | Approvals | 15 | V8 |
| 18 | Procurement_Logistics | 20 | V8 |
| 19 | Financial_Monitoring | 16 | V8 |
| 20 | PMO_Snapshots | 14 | V8 |
| 21 | Project_Database_Metadata | 10 | New accepted MDB02 contract |
| 22 | Project_Event_Outbox | 27 | New accepted MDB02 contract |
| **Total** | **22 tabs** | **386** | **20 V8 tabs / 349 + 2 infrastructure tabs / 37** |

All 22 tabs are required. No central-owned tabs are allowed in a PROJECT workbook.

### 2.1 Project_Database_Metadata ordered headers

`Project_ID, Project_Database_ID, Schema_Family, Schema_Contract_Version, Schema_Manifest_Hash, Initializer_Version, Initialized_At, Initialized_By, Created_At, Created_By`

Exactly one data row is written during provisioning. The values bind the workbook to the reserved Project_ID, Project_Database_ID, `V8`, `PMS_PROJECT_V1`, the exact project manifest hash and initializer version. `Created_By` records the authenticated initiating user; `Initialized_By` records the effective deployment identity. This is identity/schema provenance, not lifecycle authority.

### 2.2 Project_Event_Outbox ordered headers

`Event_ID, Operation_ID, Event_Sequence, Project_ID, Project_Database_ID, Entity_Type, Record_ID, Event_Type, Event_Version, Actor_User_ID, Actor_Email, Occurred_At, Previous_Value_JSON, Updated_Value_JSON, Reason, Event_Hash, Mutation_Status, Prepared_At, Committed_At, Aborted_At, Delivery_Status, Delivery_Attempts, Last_Attempt_At, Delivered_At, Central_Audit_ID, Last_Error_Code, Last_Error_At`

The outbox is created with headers only during initialization. No fabricated business event or mutation is inserted merely to prove provisioning. Future project mutations follow the accepted PREPARED/COMMITTED/ABORTED/UNKNOWN and delivery-state rules in MDB02 ADR Section 19.6.

## 3. CENTRAL manifest — readiness contract only

Canonical order and counts:

| Order | Tab | Target headers | Source/extension |
|---:|---|---:|---|
| 1 | Projects | 33 | V8 28 + 5 provenance |
| 2 | Users | 10 | V8 |
| 3 | Auth_Credentials | 10 | V8 |
| 4 | Auth_Sessions | 9 | V8 |
| 5 | Role_Permissions | 10 | V8 |
| 6 | Project_Assignments | 12 | V8 |
| 7 | System_Settings | 6 | V8 |
| 8 | Audit_Logs | 17 | V8 10 + 7 project-aware |
| 9 | Escalations | 12 | V8, PORTFOLIO scope only |
| 10 | Escalation_Project_Links | 6 | V8 |
| 11 | PMO_Snapshots | 18 | V8 14 + 4 provenance |
| 12 | PMO_Digest_Dispatches | 19 | V8 |
| 13 | Project_Database_Registry | 18 | New accepted MDB02 contract |
| 14 | Database_Operation_Journal | 24 | New accepted MDB02 contract |
| 15 | Client_Presentation_Publications | 14 | New accepted MDB02 contract |
| 16 | PMO_Digest_Configurations | 18 | New accepted MDB02 contract |
| **Total** | **16 tabs** | **236** | **12 V8 tabs / 146 + extensions/infrastructure / 90** |

CENTRAL is not created during project provisioning. The provisioning endpoint must resolve the trusted central workbook through `PMS_CENTRAL_SPREADSHEET_ID` and verify this contract is already present and usable. Missing registry/journal or any required central header mismatch blocks Save Project before it creates a Project row or Drive file.

### 3.1 Central extension headers

Projects appends:

`Summary_Source_Database_ID, Summary_As_Of, Summary_Source_Watermark, Summary_Completeness_Status, Summary_Calculation_Version`

Audit_Logs appends:

`Project_ID, Project_Database_ID, Entity_Type, Operation_ID, Event_ID, Outcome, Correlation_ID`

Central PMO_Snapshots appends:

`Source_Coverage_JSON, Source_Watermarks_JSON, Completeness_Status, Calculation_Version`

### 3.2 Central infrastructure ordered headers

Project_Database_Registry:

`Project_ID, Project_Database_ID, Spreadsheet_ID, Lifecycle_State, Schema_Family, Schema_Contract_Version, Schema_Manifest_Hash, Verification_Status, Last_Verified_At, Provisioning_Operation_ID, Last_Operation_ID, Last_Operation_Status, Created_At, Created_By, Updated_At, Updated_By, Suspended_Reason, Archived_At`

Database_Operation_Journal:

`Journal_Entry_ID, Operation_ID, Step_Sequence, Request_Key, Request_Fingerprint, Operation_Type, Project_ID, Project_Database_ID, Spreadsheet_ID, Step_Name, Step_Status, Attempt_Number, Actor_User_ID, Actor_Email, Started_At, Completed_At, Correlation_ID, Result_Code, Error_Code, Error_Message_Redacted, Evidence_Reference, Reconciliation_Status, Reconciled_By, Reconciled_At`

Client_Presentation_Publications:

`Publication_ID, Project_ID, Project_Database_ID, Deck_ID, Token_Hash, Token_Hash_Version, Publication_Status, Published_At, Published_By, Expires_At, Revoked_At, Revoked_By, Created_At, Updated_At`

PMO_Digest_Configurations:

`Schedule_ID, Project_ID, Enabled, Frequency, Hour_Of_Day, Time_Zone, Recipients_JSON, Recipients_Fingerprint, Next_Run_At, Last_Run_At, Last_Dispatch_ID, Config_Version, Config_Status, Config_Error_Code, Created_At, Created_By, Updated_At, Updated_By`

### 3.3 Explicit exclusions

- `Roles` and `Import_Export_History` are excluded from the active CENTRAL manifest and from PROJECT workbooks. Preserve legacy source tabs unchanged in the original/verified backup; this specification authorizes no deletion.
- No central identity, authentication, permission, assignment, registry, journal, portfolio settings or dispatch configuration tabs in PROJECT.
- No project operational tabs in CENTRAL.
- Escalations and PMO_Snapshots appear in both roles only because each role owns a distinct record scope; business records are never duplicated.
- `Escalation_Project_Links`, `PMO_Digest_Dispatches` and `PMO_Digest_Configurations` are central-only.

## 4. Canonical manifest hash

The role manifest hash is SHA-256 over a canonical UTF-8 JSON representation with fixed key order and tab order. The canonical payload contains:

1. `schemaFamily` = `V8`
2. `databaseRole` = `PROJECT` or `CENTRAL`
3. `contractVersion` = the role contract version
4. `tabs` = ordered array of objects, each containing `name`, exact ordered `headers`, and `required: true`

The hash is lowercase hexadecimal. No timestamps, spreadsheet IDs, Project_IDs, dynamic metadata values, row counts or actor values enter the hash. A role change, tab-order change, header change, requiredness change or contract-version change produces a different hash. Semantic key/reference policy changes require a contract-version change even when headers remain identical.

The canonical manifests were constructed from the exact V8 header arrays in `SOURCE_CODE/DatabaseSchema.gs` (source blob SHA `a754afc5e355cfe349435f63f6d9601c57669826`), the accepted MDB02 extension headers, the tab order in Sections 2–3, and `required: true` for every role-owned tab. The canonical JSON uses the fixed property order and tab/header order described above. The independently computed SHA-256 values are:

| Role | Canonical manifest SHA-256 |
|---|---|
| CENTRAL / `PMS_CENTRAL_V1` | `3563d8778e309495439cb1a9a3b8e6657b7e036270708623a6ab83dc1a10c6d8` |
| PROJECT / `PMS_PROJECT_V1` | `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6` |

The hash payload is one of two exact JSON serializations: `JSON.stringify({schemaFamily:"V8",databaseRole:"CENTRAL",contractVersion:"PMS_CENTRAL_V1",tabs:[...]})` or `JSON.stringify({schemaFamily:"V8",databaseRole:"PROJECT",contractVersion:"PMS_PROJECT_V1",tabs:[...]})`. Each tab object has keys in this order: `name`, `headers`, `required`; every required value is boolean true. JavaScript object property order and tab/header array order are fixed as written in this specification. The SHA-256 implementation was checked against the standard `abc` test vector before computing these values. No dynamic IDs, timestamps, row values or initializer actor enter the hash.

These are structural manifest hashes. The role contract version also governs the semantic key/reference rules below; any structural or semantic contract change requires a new contract version and a newly computed hash. MDB07 must independently reproduce both hashes from the implementation's canonical manifest constants and pin them in regression tests before code can be accepted. A mismatch blocks initialization/activation.


### 4.1 Primary-key and uniqueness contract

The source primary-key map in `SOURCE_CODE/DatabaseIntegrityVerification.gs` is retained for all source-defined tables. The role-specific target applies the following keys:

| Role | Tab | Primary key | Additional uniqueness / scope rule |
|---|---|---|---|
| CENTRAL | Projects | Project_ID | Unique across portfolio |
| CENTRAL | Users | User_ID | Email normalization/uniqueness remains governed by auth contract |
| CENTRAL | Auth_Credentials | Credential_ID | User_ID relationship to Users |
| CENTRAL | Auth_Sessions | Session_ID | Token_Hash unique |
| CENTRAL | Role_Permissions | Permission_ID | Role_Name + Module_Name unique |
| CENTRAL | Project_Assignments | Assignment_ID | Project_ID + User_ID canonical active assignment rule |
| CENTRAL | System_Settings | Setting_Key | Unique key |
| CENTRAL | Audit_Logs | Audit_ID | Unique audit event |
| CENTRAL | Escalations | Escalation_ID | PORTFOLIO scope only |
| CENTRAL | Escalation_Project_Links | Link_ID | Escalation_ID + Project_ID unique |
| CENTRAL | PMO_Snapshots | Snapshot_ID | PORTFOLIO scope only; Request_Key idempotency where supplied |
| CENTRAL | PMO_Digest_Dispatches | Request_Key | Existing idempotency key |
| CENTRAL | Project_Database_Registry | Project_ID | Project_Database_ID and Spreadsheet_ID also unique |
| CENTRAL | Database_Operation_Journal | Journal_Entry_ID | Operation_ID + Step_Sequence unique; Request_Key unique within operation type/scope |
| CENTRAL | Client_Presentation_Publications | Publication_ID | Token_Hash unique |
| CENTRAL | PMO_Digest_Configurations | Schedule_ID | One current row per Project_ID, including at most one PORTFOLIO row |
| PROJECT | Escalations | Escalation_ID | Real Project_ID scope only |
| PROJECT | Client_Presentations | Deck_ID | Project_ID must equal metadata Project_ID |
| PROJECT | Module | Main_WBS_ID | Unique within this project DB |
| PROJECT | Activity | Sub_WBS_ID | Unique within this project DB |
| PROJECT | Task | Activity_ID | Unique within this project DB |
| PROJECT | Schedule_Dependencies | Dependency_ID | Both endpoints local to same project |
| PROJECT | Project_Baselines | Baseline_ID | Unique within this project DB |
| PROJECT | Progress_Updates | Log_ID | Unique within this project DB |
| PROJECT | Milestones | Milestone_ID | Unique within this project DB |
| PROJECT | Deliverables | Deliverable_ID | Unique within this project DB |
| PROJECT | Permits | Permit_ID | Unique within this project DB |
| PROJECT | Risks | Risk_ID | Unique within this project DB |
| PROJECT | Issues | Issue_ID | Unique within this project DB |
| PROJECT | Repository_Links | Repository_ID | Unique within this project DB |
| PROJECT | Weekly_Reports | Report_ID | Corrects_Report_ID references same-project Report_ID when populated |
| PROJECT | Team_Workload | Assignment_ID | Assigned_Project_ID must equal metadata Project_ID |
| PROJECT | Approvals | Approval_ID | Unique within this project DB |
| PROJECT | Procurement_Logistics | Procurement_ID | Unique within this project DB |
| PROJECT | Financial_Monitoring | Financial_ID | Unique within this project DB |
| PROJECT | PMO_Snapshots | Snapshot_ID | Project scope only |
| PROJECT | Project_Database_Metadata | Project_Database_ID | Exactly one row; Project_ID also unique |
| PROJECT | Project_Event_Outbox | Event_ID | Operation_ID + Event_Sequence unique |

These are structural/semantic contracts, not Google Sheets-enforced constraints. Services and read-only verification must detect duplicates and fail closed; they must not silently rewrite or delete records.

### 4.2 Project-local reference and scope rules

- Every project-owned row carrying `Project_ID` must equal the single Project_ID in Project_Database_Metadata. The exception is Team_Workload, where `Assigned_Project_ID` must equal metadata Project_ID.
- Activity.Parent_Main_WBS_ID references Module.Main_WBS_ID in the same project workbook.
- Task.Main_WBS_ID and Task.Sub_WBS_ID reference Module.Main_WBS_ID and Activity.Sub_WBS_ID respectively in the same project workbook.
- Schedule_Dependencies predecessor/successor endpoints must resolve within the same project workbook and Project_ID; no cross-project dependency is permitted.
- Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues and Approvals WBS references, when populated, resolve to same-project Module/Activity/Task identities according to their field semantics.
- Team_Workload.Main_WBS_ID and Sub_WBS_ID, when populated, resolve to same-project Module/Activity; Assigned_Project_ID is the ownership field.
- Weekly_Reports.Corrects_Report_ID, when populated, resolves to a prior report in the same project workbook.
- Project Escalations and project PMO_Snapshots contain the owning Project_ID and never a PORTFOLIO record.
- Project Client_Presentations rows bind to metadata Project_ID. New publications leave the legacy Share_Token cell blank; token lookup uses the central hash-only publication index.
- Project_Event_Outbox.Project_ID and Project_Database_ID must match local metadata. Central ingestion identity is Project_ID + Event_ID.
- No foreign key may resolve by Record_ID alone across project databases.

At initial provisioning these references are vacuously satisfied because business tabs are empty. The verifier still checks metadata/outbox cardinality and exact role structure. Runtime mutation services enforce the same rules on subsequent records.

### 4.3 CENTRAL reference and scope rules

- Auth_Credentials.User_ID and Auth_Sessions.User_ID reference central Users.User_ID.
- Project_Assignments.User_ID references Users.User_ID and Project_Assignments.Project_ID references Projects.Project_ID; assignment status remains the canonical application authorization source.
- Central Escalations contain `Scope_Type=PORTFOLIO` only. Escalation_Project_Links.Escalation_ID references a central portfolio Escalations row and Project_ID references Projects.Project_ID.
- Central PMO_Snapshots contain portfolio-derived records only; their coverage/watermark metadata describes authorized project sources.
- Project_Database_Registry.Project_ID references Projects.Project_ID. Project_Database_ID and Spreadsheet_ID are unique infrastructure bindings.
- Database_Operation_Journal.Project_ID references Projects.Project_ID when the operation is project-scoped; Project_Database_ID and Spreadsheet_ID must match the registry binding. Portfolio/global operations may leave project identity blank only where the operation type genuinely has no project target.
- Client_Presentation_Publications.Project_ID and Project_Database_ID must match one ACTIVE registry binding. Deck_ID is verified against the local Client_Presentations row only after token hash, publication status, expiry/revocation and registry checks pass.
- PMO_Digest_Configurations.Project_ID references Projects.Project_ID, except the one reserved `PORTFOLIO` scope. PMO_Digest_Dispatches.Project_ID must be a valid project or the explicitly reserved portfolio scope.
- New project business events in Audit_Logs carry Project_ID, Project_Database_ID, Entity_Type, Record_ID, Operation_ID and Event_ID; central ingestion deduplicates by Project_ID + Event_ID.
- A CENTRAL row must never reference a PROJECT record by Record_ID alone.

## 5. Initial data policy

- All business tabs are header-only at creation.
- `Project_Database_Metadata` has exactly one identity/provenance row.
- `Project_Event_Outbox` has zero event rows.
- No sample, placeholder or demo project records.
- No copied Project row, user, role, credential, assignment, global setting, audit, digest, publication or central registry data.
- Project_ID is carried in the local metadata row; project-local business rows are subsequently validated by the server context and local schema rules.
- No new default row is inserted into PMO_Snapshots, Escalations, Client_Presentations or any other optional-in-source table.


### 5.1 Central Project row created during reservation

The central Projects row remains the portfolio record; it is not copied into the project workbook. At initial reservation:
- `Project_Status` retains the existing business default (Planning unless the approved project form explicitly selects another permitted business status); it is never set to PROVISIONING.
- `Overall_Planned_Progress`, `Overall_Actual_Progress` and `Project_Health` remain blank until a verified project-source projection exists.
- `Summary_Completeness_Status` is `UNAVAILABLE` until the first verified projection; `Summary_Source_Database_ID` is populated from the reserved Project_Database_ID once available; `Summary_As_Of`, `Summary_Source_Watermark` and `Summary_Calculation_Version` remain blank until a verified projection is written.
- Project_ID is server-generated from the central namespace. A caller-supplied Project_ID is rejected; the browser submits only business fields and Request_Key.
- The creator Project_Assignments row is central. It permits the creator to monitor the pending operation, but the registry/journal gate blocks ordinary project operations until effective ACTIVE.

## 6. Initializer contract

The future initializer must accept only a trusted server-created provisioning descriptor containing the reserved Project_ID, Project_Database_ID, Operation_ID, exact Spreadsheet object/ID, approved manifest and initializer version. The descriptor must be factory-authentic under MDB03 DR-02. The client cannot provide or override the Spreadsheet_ID, role, manifest, hash, initializer or target folder.

Initializer behavior:

1. Validate descriptor authenticity and role = PROJECT.
2. Validate the target file is the exact reserved, newly created Google Sheets resource.
3. Confirm the workbook is empty except for the default blank sheet expected from spreadsheet creation.
4. Rename the default blank sheet to the first canonical tab; create remaining tabs in exact order. Do not delete unexpected nonblank tabs or overwrite existing data.
5. Write each exact header row and freeze row 1.
6. Write exactly one metadata row and no other business rows.
7. Flush pending spreadsheet writes. Read back the exact metadata row and record the `PROJECT_METADATA_WRITTEN` journal step only after its identity and manifest fields match the reservation.
8. Complete a read-back of all 22 tabs and ordered headers together with the metadata row; only then record `PROJECT_MANIFEST_INITIALIZED` and return a structured stage result with counts and manifest hash. Do not mark ACTIVE.

The journal order is therefore `PROJECT_MANIFEST_INITIALIZATION_STARTED` → `PROJECT_METADATA_WRITTEN` → `PROJECT_MANIFEST_INITIALIZED`. A metadata row that may have been written but cannot be read back is an uncertain initialization outcome; preserve the same file, mark/reconcile UNKNOWN and never create a replacement workbook.
9. A separate read-only verifier performs independent checks; the initializer's own success return is not verification evidence.

Do not call the existing `createPMSDatabaseTemplateFromSchema_()` or `validatePMSDatabaseSchema_()` as the role initializer/verifier. The former creates the full 30-tab V8 workbook; the latter validates the legacy full-workbook schema and defaults to the active workbook when no argument is passed. A new explicit role-aware initializer/verifier is required in MDB07.

## 7. Verification rules

The verifier must check exact tab count, tab order, tab names, exact header counts/order/content, no blank/duplicate headers, exact role manifest hash, metadata cardinality and values, no unexpected initial business rows, and no forbidden central-only tabs. It must accept the PROJECT metadata row and reject a second metadata row.

The CENTRAL readiness verifier must independently check the 16-tab/236-header target contract and required registry/journal structures. It must not create or repair missing tabs. It must reject V7 as a target and never use the full 30-tab schema as the project target.

## 8. Current source/test evidence and limitations

- `SOURCE_CODE/DatabaseSchema.gs`: source declares V8, 30 tabs, 469 ordered headers; legacy optional list includes Escalations, Escalation_Project_Links, PMO_Snapshots, Client_Presentations and PMO_Digest_Dispatches.
- `createPMSDatabaseTemplateFromSchema_()` creates a full 30-tab template; not suitable for PROJECT initialization.
- `validatePMSDatabaseSchema_()` defaults to `getMasterSpreadsheet_()` and accepts missing legacy optional tabs; not suitable for role verification.
- `PMS_DATABASE_SCHEMA_TEMPLATE_READY_ = false`; this gate is not changed here.
- `tests/database_schema.test.js` currently asserts V7 / 462 headers, stale against source V8 / 469.
- `tests/database_import_preflight.test.js` contains stale V7 destination/462-header expectations as well as historical V2/V6 restore compatibility scenarios. Preserve valid historical compatibility tests; do not use those versions as target schema.
- Tests were inspected, not executed or edited.

## 9. Exit evidence still required

- Design-level canonical role manifests, exact ordered tab/header definitions and SHA-256 values are recorded in Sections 2–4; MDB07 must independently reproduce these values from implementation constants and tests.
- Semantic key/reference validation contract is documented in Sections 4.1–4.3 and requires final cross-review/version confirmation.
- Proof that every target tab's ordered headers match the V8 source and accepted extensions.
- Explicit forbidden-tab and no-central-data assertions.
- Deterministic initializer and independent read-only verifier contract.
- Failure-injection matrix and test cases.
- Cross-review against WP-MDB03 typed descriptor, resolver, registry and journal decisions.


## 10. Initial workbook precondition and independent verifier detail — 2026-12-25

### 10.1 Exact new-workbook precondition

The initializer accepts only the exact spreadsheet returned by the current provisioning operation and bound to its trusted server-created descriptor. Before renaming or creating tabs, it must confirm the new workbook contains exactly the one platform-created blank sheet expected from spreadsheet creation. That sheet must contain no values, formulas or user-entered content and must not be hidden or protected. The initializer may rename that one verified blank sheet to the first canonical PROJECT tab; it must not delete, clear, overwrite or repurpose any additional or nonblank sheet.

Any extra sheet, unexpected content, hidden/protected state, identity mismatch or uncertain creation result blocks initialization. Preserve the exact file and evidence for reconciliation. Do not create a replacement workbook.

### 10.2 Deterministic initialization

- Create the remaining 21 tabs in the exact canonical order from Section 2; never rely on alphabetical order or an unordered object enumeration.
- Write each exact header array to row 1 without renaming/reordering source headers; freeze the first row.
- Write the single metadata row only after the role tab/header structure exists. Flush and read back the row before recording `PROJECT_METADATA_WRITTEN`.
- The initializer's complete result is not `PROJECT_MANIFEST_INITIALIZED) until all 22 tab names/order, all row-1 header values and the exact metadata row have been read back from the same Spreadsheet_ID.
- A partial/uncertain sheet or header write is reconciled against the same file. Never delete an unexpected tab or clear a nonblank range to make a manifest pass.

### 10.3 Independent read-only verifier

The verifier is a separate read-only stage and must not trust the initializer's return object, Drive marker, local metadata row or registry status in isolation. It independently reads the exact file and checks:

1. Exact Spreadsheet_ID, Google Sheets file type and configured-folder membership.
2. Exactly 22 tabs, exact canonical order and exact names; no extra, missing or duplicate tab.
3. Exact row-1 header values and counts for every tab; no blank or duplicate header.
4. First row frozen on each tab.
5. All project business tabs and Project_Event_Outbox contain headers only; no unexpected business rows or formulas.
6. Project_Database_Metadata contains exactly one data row, with every identity/role/version/hash/initializer field matching the reserved operation and accepted manifest.
7. No central-only tables or central identity, authentication, assignment, registry, journal, portfolio settings or publication-index data are present.
8. The canonical PROJECT manifest hash recomputes to `4e171762f3ca9bcc7e4fc758d3fe88a1ca7e5bf7eff1832709df646441a6fef6`.
9. The CENTRAL registry and journal have unique, consistent, fresh read-back evidence for the same Operation_ID and Spreadsheet_ID.
10. The effective deployment identity and Drive folder/file access are within the approved server/custodian boundary; Project_Assignments does not create or imply Drive access.

The verifier performs no repair, tab creation/deletion, header rewrite, row clearing, permission grant or activation write. Any mismatch is a failed or uncertain verification outcome, not an invitation to self-heal.

### 10.4 Verification limits

Repository design can define the expected identity, manifest, folder and access predicates. It cannot prove actual Apps Script execution identity, Drive owner, inherited folder ACL, custodian visibility, file movement behavior or effective permissions. These remain **Not Tested** until the explicitly authorized MDB08 non-production runtime rehearsal. If runtime evidence cannot establish the effective identity/access boundary, provisioning must remain non-active.

## 11. Initial baseline/reference data reconciliation — 2026-12-25

MDB02 ADR Section 17.1 refers generically to required baseline/reference data. The current V8 source, ownership allocation and consumer review provide no evidence of a mandatory project-role seed/reference row at creation. Therefore the frozen MDB04 initial-data contract is: one Project_Database_Metadata row; zero Project_Event_Outbox events; all project business tabs header-only.

If MDB07 source mapping identifies a genuinely required seed row, stop before implementation/manifest freeze and document the exact consumer, value, ownership and contract-version impact. Do not invent or silently add sample/default rows.


## 12. Acceptance status supersession — 2026-12-25

This specification is part of the WP-MDB04 design package formally accepted by the owner on 2026-12-25. The manifest hashes and role contracts in this document are the accepted design baseline. Earlier references in Sections 8–9 to pending final exit review are historical checkpoints superseded by DOCUMENTATION/WP-MDB04_EXIT_GATE_AUDIT.md. Acceptance is design-only and does not authorize implementation, tests, live database operations, migration, merge, deployment or cutover.


## Owner-directed V2 role manifest supersession — 2026-12-25

The owner has directed complete retirement of Client Presentation and all feature-specific components. The V1 manifests accepted with MDB04 remain preserved as historical acceptance evidence, but their active target use is superseded by V2:
- CENTRAL V2 / V9 / PMS_CENTRAL_V2: 15 tabs / 222 ordered headers; SHA-256 `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`.
- PROJECT V2 / V9 / PMS_PROJECT_V2: 21 tabs / 373 ordered headers; SHA-256 `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`.

The only removed role-owned structures are PROJECT Client_Presentations (13 ordered headers) and CENTRAL Client_Presentation_Publications (14 ordered headers). No other ordered headers, tab definitions, requiredness or lifecycle decisions are changed by this supersession. All remaining role-owned tabs remain required.

MDB07 must reproduce the exact hashes from canonical implementation constants and test the V2 tab counts, ordered header arrays, absence of presentation tables and absence of the Client_Presentation_Export module. The Client system role and its existing PPCS read-only page/module grants must remain intact. The V8 legacy Client_Presentations tab is archive-only input and must not cause a schema mismatch when the authorized source reader handles it. Preserve it in source retention; do not migrate or erase the three sample deck rows/tokens.

No source, test, target spreadsheet, initializer or deployment was changed as part of this addendum.
