# WP-MDB04 — Role Manifest and Project Initializer Specification

**Status:** Design baseline in progress; manifest hashes and final exit review pending  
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

Exactly one data row is written during provisioning. The values bind the workbook to the reserved Project_ID, Project_Database_ID, `V8`, `PMS_PROJECT_V1`, the exact project manifest hash and initializer version. This is identity/schema provenance, not lifecycle authority.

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

The exact hash constants are **not yet frozen** in this design checkpoint. They must be generated from the complete canonical manifest in the implementation/test package and independently checked against the source arrays before WP-MDB04 exit. Do not publish guessed hash values.

## 5. Initial data policy

- All business tabs are header-only at creation.
- `Project_Database_Metadata` has exactly one identity/provenance row.
- `Project_Event_Outbox` has zero event rows.
- No sample, placeholder or demo project records.
- No copied Project row, user, role, credential, assignment, global setting, audit, digest, publication or central registry data.
- Project_ID is carried in the local metadata row; project-local business rows are subsequently validated by the server context and local schema rules.
- No new default row is inserted into PMO_Snapshots, Escalations, Client_Presentations or any other optional-in-source table.

## 6. Initializer contract

The future initializer must accept only a trusted server-created provisioning descriptor containing the reserved Project_ID, Project_Database_ID, Operation_ID, exact Spreadsheet object/ID, approved manifest and initializer version. The descriptor must be factory-authentic under MDB03 DR-02. The client cannot provide or override the Spreadsheet_ID, role, manifest, hash, initializer or target folder.

Initializer behavior:

1. Validate descriptor authenticity and role = PROJECT.
2. Validate the target file is the exact reserved, newly created Google Sheets resource.
3. Confirm the workbook is empty except for the default blank sheet expected from spreadsheet creation.
4. Rename the default blank sheet to the first canonical tab; create remaining tabs in exact order. Do not delete unexpected nonblank tabs or overwrite existing data.
5. Write each exact header row and freeze row 1.
6. Write exactly one metadata row and no other business rows.
7. Flush pending spreadsheet writes before read-back.
8. Return a structured stage result with counts and manifest hash; do not mark ACTIVE.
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

- Exact role manifest JSON/constants and independently reproduced SHA-256 values.
- Exact semantic key/reference validation contract versioned alongside the manifest.
- Proof that every target tab's ordered headers match the V8 source and accepted extensions.
- Explicit forbidden-tab and no-central-data assertions.
- Deterministic initializer and independent read-only verifier contract.
- Failure-injection matrix and test cases.
- Cross-review against WP-MDB03 typed descriptor, resolver, registry and journal decisions.
