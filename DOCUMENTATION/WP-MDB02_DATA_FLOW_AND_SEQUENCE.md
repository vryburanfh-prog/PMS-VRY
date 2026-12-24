# WP-MDB02 — Proposed Data Flow and Sequence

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

## 8. Project mutation audit and operation correlation (proposed)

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

## 9. Public presentation token resolution (proposed)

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

**Target requirement:** a new-project Save Project action provisions a dedicated project spreadsheet from the canonical V8 schema and activates the project only after verification. This is a design flow, not current application behavior.

```mermaid
sequenceDiagram
  participant UI as Project Register UI
  participant API as Authorized Project API
  participant Journal as Central Provisioning Journal
  participant Projects as Central Projects Register
  participant Drive as Organization-controlled Drive
  participant Schema as Canonical V8 Schema Manifest
  participant DB as New Project Spreadsheet
  participant Registry as Central Project DB Registry
  UI->>API: Save Project (project fields, request key)
  API->>API: Authenticate and authorize create-project
  API->>Journal: Reserve Operation_ID / idempotency key
  API->>Projects: Create/update project as PROVISIONING
  API->>Journal: Record provisioning intent
  API->>Drive: Create dedicated spreadsheet (server identity)
  Drive-->>API: Spreadsheet_ID
  API->>DB: Initialize exact V8 tabs, ordered headers and metadata
  Schema-->>API: Canonical manifest/version/hash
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

The V8 schema must be sourced from one version-controlled canonical manifest and initialization implementation, with exact ordered headers, required/optional tab classification, primary-key rules, required baseline/reference rows and a manifest hash. The currently audited source contains a 30-tab canonical schema with 469 headers, while some tests assert 462 headers and schema version 7. Therefore **do not assume that “V8” is already a single consistent initializer contract**. The V8 source must be reconciled and formally baselined before WP-MDB04 can specify a production-safe initializer. The existing mismatch is a design dependency, not permission to change the schema in MDB02.

### 11.3 Asynchronous completion contract

The Web App may receive a pending result if the Apps Script execution budget cannot safely complete the whole provisioning workflow in one request. In that case the central operation status is authoritative, and the UI must poll/reopen to retrieve it. A pending response is not success. The design must use existing free Apps Script capabilities and respect execution/quota limits; no paid queue or service is assumed.
