# WP-MDB02 — Selected Data Flow and Sequence

**Status:** Draft architecture artifact; no implementation authorization.  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Logical component view

```mermaid
flowchart TB
  UI[PMS-VRY Web App]
  AUTH[Central Identity and Authorization]
  REG[Central Project Register and DB Registry]
  OPS[Central Operation Journal and Audit]
  RES[Trusted Project Context Resolver]
  P1[(Project A Spreadsheet)]
  P2[(Project B Spreadsheet)]
  PN[(Project N Spreadsheet)]
  AGG[Portfolio Aggregation Service]
  UI --> AUTH
  AUTH --> REG
  REG --> RES
  RES --> P1
  RES --> P2
  RES --> PN
  AUTH --> OPS
  RES --> OPS
  P1 --> AGG
  P2 --> AGG
  PN --> AGG
  AGG --> UI
```

The resolver and services are logical target components, not current source modules. The diagram intentionally omits physical implementation choices not yet approved.

## 2. Authorized project request

```mermaid
sequenceDiagram
  participant Browser
  participant API as PMS API Dispatcher
  participant Auth as Central Auth/Assignments
  participant Registry as Central Project Registry
  participant Resolver as Project Context Resolver
  participant DB as Project Spreadsheet
  Browser->>API: Request(Project_ID, business payload)
  API->>Auth: Validate session, actor, role and permission
  Auth-->>API: Authenticated actor / permission result
  API->>Registry: Resolve Project_ID for actor
  Registry-->>API: Registry record and lifecycle/schema state
  API->>Auth: Confirm active project assignment
  Auth-->>API: Allow / deny
  API->>Resolver: Create trusted server-side context
  Resolver->>DB: Open trusted Spreadsheet_ID
  DB-->>Resolver: Verify project binding and schema compatibility
  Resolver-->>API: Typed project context
  API->>DB: Execute scoped operation using context
  DB-->>API: Result and operation evidence
  API-->>Browser: Result with project/source identity
```

Rules:
- Browser never supplies an authoritative Spreadsheet_ID.
- Missing context never falls back to active spreadsheet.
- Permission and assignment checks occur before project data access and are revalidated for sensitive mutations.
- If the registry or source cannot be verified, block the operation.
- All writes require ACTIVE registry state and compatible schema.

## 3. Project provisioning (design-only sequence)

```mermaid
sequenceDiagram
  participant Admin
  participant API
  participant Auth
  participant Registry
  participant Journal
  participant Drive as Spreadsheet Service
  participant Init as Schema Initializer
  Admin->>API: Create project request + idempotency key
  API->>Auth: Verify project-create authority
  API->>Journal: Reserve operation (REQUESTED)
  API->>Registry: Reserve Project_ID (REQUESTED)
  API->>Drive: Create project workbook
  Drive-->>API: Spreadsheet_ID or uncertain outcome
  API->>Journal: Record resource identity / UNKNOWN
  API->>Init: Initialize approved manifest
  Init-->>API: Initialization report
  API->>Drive: Verify headers, keys, project binding, access
  Drive-->>API: Verification evidence
  API->>Registry: Activate only after all gates pass
  API->>Journal: Record ACTIVE / failure / UNKNOWN
  API-->>Admin: Outcome + operation reference
```

No blind retry after uncertain creation. Reconcile resource by operation ID and registry evidence before retry. Failed or partially initialized resources remain non-active; automatic deletion is not the default recovery.

## 4. Portfolio aggregation

```mermaid
sequenceDiagram
  participant UI
  participant API
  participant Auth
  participant Registry
  participant Aggregator
  participant A as Project DB A
  participant B as Project DB B
  UI->>API: Portfolio report request
  API->>Auth: Authenticate and determine authorized projects
  Auth-->>API: Authorized Project_ID set
  API->>Registry: Resolve ACTIVE registry entries
  Registry-->>API: Per-project DB identity and schema state
  API->>Aggregator: Query bounded source set
  par Project A
    Aggregator->>A: Read authorized data
    A-->>Aggregator: Data + source watermark
  and Project B
    Aggregator->>B: Read authorized data
    B-->>Aggregator: Data + source watermark
  end
  Aggregator-->>API: Complete / partial / unavailable source results
  API-->>UI: Totals + coverage + freshness + exclusions
```

A missing project source is not a zero value. Report source coverage and label PARTIAL or UNAVAILABLE. Do not silently omit failed sources from a total presented as complete.

## 5. Lifecycle state model

```mermaid
stateDiagram-v2
  [*] --> UNREGISTERED
  UNREGISTERED --> REQUESTED
  REQUESTED --> CREATING
  CREATING --> INITIALIZING
  CREATING --> UNKNOWN
  INITIALIZING --> VERIFYING
  INITIALIZING --> FAILED
  VERIFYING --> ACTIVE
  VERIFYING --> FAILED
  VERIFYING --> UNKNOWN
  FAILED --> REQUESTED: reconciled controlled retry
  UNKNOWN --> CREATING: retry only after reconciliation
  ACTIVE --> SUSPENDED
  SUSPENDED --> ACTIVE: re-verified and authorized
  ACTIVE --> RESTORING
  RESTORING --> ACTIVE: verified restore
  RESTORING --> UNKNOWN
  ACTIVE --> MIGRATING
  MIGRATING --> ACTIVE: reconciled and approved
  MIGRATING --> UNKNOWN
  ACTIVE --> ARCHIVED
  ARCHIVED --> [*]
```

State transitions require an operation ID, actor, timestamps, precondition check and journaled outcome. Decommissioning and physical deletion are outside this work package.

## 6. Cross-database failure semantics

| Condition | API/report behavior | Lifecycle / recovery behavior |
|---|---|---|
| Project not assigned | Deny without opening DB | No state change |
| Registry missing/ambiguous | Fail closed | Administrator reconciliation |
| Non-ACTIVE project | Deny ordinary writes | State-specific diagnostic only |
| Wrong spreadsheet/project binding | Block and preserve evidence | Security incident; suspend pending review |
| Unsupported schema | Block writes; controlled diagnostic | Compatibility decision and later approved migration |
| One source unavailable in portfolio read | Partial result with coverage | No false zero; retry under bounded policy |
| Create/restore/migrate outcome uncertain | Do not claim success or retry blindly | UNKNOWN; reconcile operation journal and resource |
| Quota/trigger limit | Explicit deferred/partial status | Resume in idempotent bounded batch |

## 7. Design limitations

- These sequences do not assert Google Apps Script can provide distributed transactions across spreadsheets.
- Concurrency, trigger ownership, quotas, Drive sharing, file ownership and actual latency require later test-copy verification.
- The exact outbox/journal write ordering and audit consistency mechanism remains unresolved.
- No Apps Script, Sheets, Drive, browser or live production operation was performed for these diagrams.

## 8. Project mutation audit and operation correlation

```mermaid
sequenceDiagram
  participant API
  participant Central as Central Operation Journal
  participant Resolver as Trusted Project Context
  participant Local as Project DB / Local Event Outbox
  participant Audit as Central Audit Index
  API->>Central: Reserve operation ID (INTENT)
  Central-->>API: Operation ID / reserved state
  API->>Resolver: Resolve authorized ACTIVE project context
  Resolver-->>API: Trusted project context
  API->>Local: Append PREPARED event (operation ID, target, before-state fingerprint)
  Local-->>API: Prepared marker
  API->>Local: Apply project mutation with operation correlation
  Local-->>API: Mutation result / uncertain outcome
  API->>Local: Finalize local event (COMMITTED or UNKNOWN)
  Local-->>API: Local event evidence
  API->>Audit: Idempotent ingest keyed by operation ID + event identity
  Audit-->>API: Ingest acknowledgement
  API->>Central: Finalize journal (SUCCEEDED / FAILED / UNKNOWN)
```

The central journal is the write-ahead control record; the project-local outbox is the durable evidence of the project business event. The central audit index is a searchable, idempotently ingested projection, not a second independently edited source of truth. Because Google Sheets does not provide a transaction spanning these writes, a timeout or missing acknowledgement remains UNKNOWN. Reconciliation compares the central intent, local prepared/committed event, target record identity and before/after evidence. Do not claim full success or blindly replay a mutation while evidence is unresolved. Exact row-level correlation fields, event retention and recovery semantics are design inputs for MDB03/MDB07, not schema changes authorized here.

## 9. Public presentation token resolution

```mermaid
sequenceDiagram
  participant Visitor
  participant PublicAPI as Public Token Endpoint
  participant Index as Central Publication Index
  participant Resolver as Server-side Project Resolver
  participant ProjectDB as Project Database
  Visitor->>PublicAPI: Opaque presentation token
  PublicAPI->>Index: Resolve token hash and publication state
  Index-->>PublicAPI: Project_ID + Deck_ID + expiry/revocation state
  PublicAPI->>Resolver: Resolve published project context
  Resolver->>ProjectDB: Read project-owned deck payload
  ProjectDB-->>PublicAPI: Sanitized published payload
  PublicAPI-->>Visitor: Public presentation data only
```

The token index must not expose Spreadsheet_ID or grant general project access. Validate token, PUBLISHED state, expiry/revocation and Project_ID/Deck_ID binding on every public retrieval. The public endpoint remains a narrow capability boundary separate from private authenticated project APIs.

## 10. Explicit no-transaction boundary

No diagram or sequence in this package implies an atomic transaction across the central spreadsheet, project spreadsheets, Drive or Apps Script services. The operation ID and journal/outbox protocol makes partial progress detectable and reconcilable; it does not make distributed writes atomic. Any unresolved outcome blocks blind retry, automatic resource deletion and success reporting.

## 11. Owner-stated Project Register provisioning flow — Save Project

**Target requirement:** a new-project Save Project action provisions a dedicated project spreadsheet from the approved PROJECT-role subset derived from V8. The central database retains its independent CENTRAL-role subset. Activate the project only after project-role verification. This is a design flow, not current application behavior.

```mermaid
sequenceDiagram
  participant UI as Project Register UI
  participant API as Authorized Project API
  participant Journal as Central Provisioning Journal
  participant Projects as Central Projects Register
  participant Drive as Organization-controlled Drive
  participant Schema as Approved PROJECT-role Manifest
  participant DB as New Project Spreadsheet
  participant Registry as Central Project DB Registry
  UI->>API: Save Project (project fields, request key)
  API->>API: Authenticate and authorize create-project
  API->>Journal: Reserve Operation_ID / idempotency key
  API->>Projects: Create/update project as PROVISIONING
  API->>Journal: Record provisioning intent
  API->>Drive: Create dedicated spreadsheet (server identity)
  Drive-->>API: Spreadsheet_ID
  API->>DB: Initialize only the approved PROJECT-role tabs, V8-defined ordered headers and project metadata
  Schema-->>API: PROJECT-role manifest/version/hash
  API->>DB: Verify structure, project binding and baseline data
  DB-->>API: Verification evidence
  API->>Registry: Persist verified Project_ID ↔ Spreadsheet_ID binding
  API->>Journal: Record verification and activation evidence
  API->>Projects: Transition to ACTIVE
  API-->>UI: Confirm success and project identity
```

### 11.1 Save Project failure and retry behavior

- **Duplicate submit / retry:** same request key resolves to the same Operation_ID and outcome; it must not create another project or spreadsheet.
- **Timeout after Drive create:** search/reconcile by recorded Operation_ID, Project_ID and Drive evidence. If file creation cannot be conclusively established, set UNKNOWN and stop. Do not blindly create a second file.
- **Schema initialization failure:** keep project non-active; record per-stage evidence. Retry only a proven idempotent initialization step against the same verified file, or route to controlled recovery.
- **Verification failure:** do not register/activate the file. Preserve the file and evidence in a quarantined/non-active state for reconciliation.
- **Registry write uncertainty:** read back and reconcile exact Project_ID/Spreadsheet_ID binding before continuing. Conflicting bindings fail closed.
- **Activation uncertainty:** re-read central project and registry state; never tell the UI success until both are consistent and verified.
- **Existing project edit:** update metadata only. Never provision a new database or change an established binding through the ordinary edit action.

### 11.2 V8 schema source of truth

The V8 source definitions must feed two separately version-controlled role manifests and initializers: CENTRAL and PROJECT. Each role manifest contains only its owned tabs and exact V8-defined ordered headers, required/optional classification, primary-key rules, required baseline/reference rows and its own manifest hash. The audited source contains 30 tabs and 469 ordered headers, but neither database receives that full schema. Reconcile stale test expectations against the source definitions and both role contracts. Formally baseline the CENTRAL and PROJECT manifests independently before WP-MDB04 specifies production-safe initializers. The source/test reconciliation is a required pre-implementation gate; selected role-specific infrastructure contracts are documented in ADR Section 19.

### 11.3 Asynchronous completion contract

The Web App may receive a pending result if the Apps Script execution budget cannot safely complete the whole provisioning workflow in one request. In that case the central operation status is authoritative, and the UI must poll/reopen to retrieve it. A pending response is not success. The design must use existing free Apps Script capabilities and respect execution/quota limits; no paid queue or service is assumed.


## 12. Selected Save Project architecture — one central control plane, one project database per new project

This section records the selected architecture following the owner's delegation of central/local allocation. It supersedes any earlier implication that a new project workbook should contain all 30 V8 tabs.

### 12.1 Database topology

- One central portfolio/control-plane spreadsheet persists across all projects.
- One PMS-VRY Web App and one authoritative Apps Script codebase serve the portfolio.
- Each newly created project receives one separate project spreadsheet.
- Save Project does not create a new central workbook, a new script project or a copy of the full V8 workbook.
- Existing projects keep their current data until the separately approved WP-MDB05 migration.

The central spreadsheet ID must be explicit server configuration. The project spreadsheet ID is resolved only from Project_Database_Registry after authentication and authorization. No project operation may use active-spreadsheet fallback.

### 12.2 New-project save sequence

1. Browser submits project fields and a stable request key; it does not submit a Spreadsheet_ID.
2. Server authenticates and checks create-project permission.
3. Server normalizes the payload and computes a request fingerprint. A reused request key with a different fingerprint is rejected.
4. Under a central lock, reserve Project_ID, Operation_ID, a central Projects row, registry row and operation-journal intent.
5. Create exactly one project spreadsheet using the deployment identity and designated owner-controlled Drive location.
6. Initialize the project-role manifest on that same spreadsheet.
7. Verify spreadsheet ID, project binding, ordered tab names/headers, metadata, manifest hash, required baseline/reference rows and access.
8. Persist and read back the registry binding and final journal outcome.
9. Treat the project as ACTIVE only when registry state is ACTIVE, verification is current and the matching provisioning operation is SUCCEEDED. Otherwise it remains pending/non-active.
10. Return the verified project identity and outcome. On pending/uncertain result, Project Register can reopen the operation status without resubmitting.

### 12.3 State ownership and idempotency

Project_Status remains a business status and is not overloaded with database provisioning. The registry owns database Lifecycle_State; the operation journal owns step/outcome history. The Project Register UI derives the provisioning indicator from these authoritative records.

A request key is stable across duplicate browser submissions. Server-side idempotency binds it to one Operation_ID and request fingerprint. A duplicate returns the same project/operation; it never creates a second spreadsheet. If a timeout occurs after Drive creation, mark UNKNOWN and reconcile the journal, registry, Project_ID and Drive evidence. No blind retry, auto-delete or success response is permitted.

### 12.4 Separate CENTRAL and PROJECT role manifests derived from V8

The source workbook defines 30 tab contracts / 469 ordered header positions. The architecture does not copy all 30 into either database. It partitions the source-defined contracts by ownership and repeats only the physical structure of mixed-scope tables where their record populations are disjoint.

**CENTRAL role — 12 source-defined tab contracts / 146 ordered header positions:**
- Projects, Users, Auth_Credentials, Auth_Sessions, Role_Permissions, Project_Assignments, System_Settings and Audit_Logs.
- Portfolio-scope Escalations, Escalation_Project_Links, portfolio-scope PMO_Snapshots and PMO_Digest_Dispatches.

**PROJECT role — 20 source-defined tab contracts / 349 ordered header positions:**
- 17 project-owned core tabs: Module, Activity, Task, Schedule_Dependencies, Project_Baselines, Progress_Updates, Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Weekly_Reports, Team_Workload, Approvals, Procurement_Logistics and Financial_Monitoring.
- 3 project-owned ancillary tabs: project-scope Escalations, project-scope PMO_Snapshots and Client_Presentations.
- 2 new project-local infrastructure tabs: Project_Database_Metadata and Project_Event_Outbox. These bring the project database to 22 defined tabs; their exact ordered headers are a new contract to be finalized in the assigned design gate.

Escalations and PMO_Snapshots have a physical tab instance in both roles because their record scopes differ. The CENTRAL instance contains PORTFOLIO records only; each PROJECT instance contains records for its own Project_ID only. This duplicates the table structure, not business records. No record is mastered in both locations.

The central database additionally retains Roles and Import_Export_History as compatibility/history tabs under the selected transition decision; these are not part of the source-defined 30-tab manifest. Project_Database_Registry, Database_Operation_Journal and Client_Presentation_Publications are new central logical records whose physical tab/header contracts remain to be designed and approved.

Each role's manifest must independently specify exact tab names, V8-defined ordered headers, requiredness, keys/references, required baseline rows, role, contract version and deterministic hash. The allocation matrix provides the source header counts for each source-defined tab. Neither role may be initialized or verified against the full source schema. The three project ancillary tabs are created up front even when empty; optional business usage does not mean omitting their structure.

Do not use the existing full-workbook template creator for either role-specific database. Reconcile stale test expectations against the audited source definitions and both role manifests, then align regression tests to each role before either initializer is frozen. No schema/test change is made in MDB02.

### 12.5 Audit and presentation consistency

Project mutations reserve a central operation/audit intent and append a project-local outbox event using the same Operation_ID. The central Audit_Logs ledger ingests the event idempotently using Project_ID + Event_ID. Project writes and central writes are not a distributed transaction. Missing acknowledgements remain UNKNOWN and require reconciliation before retry or full success reporting.

Presentation content remains project-local. A central Client_Presentation_Publications record stores a token hash and minimal routing/publication state. The raw token is not stored in the central index. Public retrieval resolves the hash centrally, validates publication/expiry/revocation and then reads only the bound project deck payload. The existing Share_Token field in the legacy local schema must not be used to persist plaintext tokens for new publications; legacy tokens require controlled migration/reconciliation.

### 12.6 Drive and execution boundary

The design uses the deploying identity for server-side spreadsheet creation and access. Project files are kept in a designated owner-controlled location with least-privilege Drive access; app Project_Assignments are not translated into direct spreadsheet sharing. Script Properties may hold the central spreadsheet ID and folder/configuration identifiers, but not per-project registry truth or user credentials. Actual ownership, file movement, sharing and execution behavior must be verified in the later non-production runtime gate.

### 12.7 Current versus target behavior

The accepted MDB01 audit found the current apiCreateProject path writes the central project record, creator assignment and audit event sequentially; it does not create a project spreadsheet. The current getMasterSpreadsheet_() uses the active container-bound spreadsheet. The above Save Project flow is a target design and must be implemented only under WP-MDB07 after MDB03/MDB04 designs and gates are satisfied.


## 13. Selected infrastructure field contracts and event lifecycle

The exact ordered field contracts for Project_Database_Registry, Database_Operation_Journal, the extended central Audit_Logs, Client_Presentation_Publications, Project_Database_Metadata and Project_Event_Outbox are defined in WP-MDB02 ADR Section 19. This section records the operational relationship:

1. Central provisioning reserves Project_ID, request key/fingerprint and Operation_ID; appends journal intent and creates/updates the registry in a non-active state.
2. The project workbook is initialized with its PROJECT-role manifest and one Project_Database_Metadata row. The metadata binds Project_ID, Project_Database_ID, V8-derived schema contract version and manifest hash.
3. After the business record write, append a project-local event envelope with Event_ID and the same Operation_ID. The central write-ahead intent precedes the project mutation, but the business row and outbox append are not an atomic Sheets transaction; if either outcome is uncertain, retain UNKNOWN and reconcile the business record, outbox and central journal before retry or success reporting. Event content is redacted, canonicalized and hashed before append.
4. The dispatcher submits the event to central Audit_Logs using Project_ID + Event_ID as idempotency identity. It reads back the central audit record before marking the outbox event DELIVERED and storing Central_Audit_ID.
5. Any lost acknowledgement, duplicate, hash mismatch or central write uncertainty remains UNKNOWN/RECONCILIATION_REQUIRED. Never blindly replay a non-idempotent business mutation; only replay the audit ingestion using the stable event identity.
6. Central registry lifecycle and append-only journal remain distinct: the registry is the current binding/state projection; the journal is durable step history. The project metadata is identity/schema provenance, not a local lifecycle override.
7. Presentation publication creates a random public token, stores only its one-way hash in Client_Presentation_Publications, and stores deck payload locally. Public lookup validates publication state, expiry, revocation and exact project/deck binding before reading the local payload.

No distributed transaction is assumed across Google Sheets files. A project mutation is not reported as fully audited until the event is durably staged and central ingestion is verified. Recovery must reconcile project record, outbox, central audit and operation journal by stable IDs.



## 14. Multi-project digest scheduling and public presentation resolution

### Digest scheduler

1. An authorized project administrator saves schedule settings for one Project_ID; the server validates central project assignment/permission and writes one versioned PMO_Digest_Configurations row.
2. The single script-wide time trigger invokes a bounded scheduler. The scheduler reads eligible configuration rows, revalidates each project's ACTIVE registry state and dispatch permission, and processes a bounded batch.
3. Each occurrence derives a stable request key from Schedule_ID + Config_Version + scheduled occurrence. PMO_Digest_Dispatches reserves/deduplicates the occurrence before sending; an uncertain send becomes UNKNOWN and must be reconciled rather than resent blindly.
4. The scheduler updates Last_Run_At/Next_Run_At only after the dispatch ledger has a durable outcome. Quota exhaustion leaves remaining due schedules eligible for a later batch.
5. Script Properties contain only global trigger identity and bounded scheduler cursor/lock metadata, never project-specific recipients or schedule state.

### Public client presentation

1. New publication generates a high-entropy random token and stores only its one-way hash in central Client_Presentation_Publications.
2. The deck payload remains in the owning project database. The central index binds Publication_ID, Project_ID, Project_Database_ID and Deck_ID, and enforces status, expiry and revocation.
3. Public lookup hashes the supplied token, requires exactly one matching active publication, validates the registry binding, then reads only the exact project-local deck. No active spreadsheet fallback is permitted.
4. Existing raw Share_Token links remain a controlled legacy path until verified migration/reconciliation; do not store raw tokens centrally or invalidate existing links without an approved transition.
