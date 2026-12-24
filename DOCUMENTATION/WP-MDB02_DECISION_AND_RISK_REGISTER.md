# WP-MDB02 — Decision and Risk Register

**Status:** Selected under owner delegation — final package review / acceptance pending. Implementation remains separately gated.  
**Branch:** `pms-multidb/project-isolated-databases`

## 1. Decision register

| ID | Topic | Selected decision | Status / later evidence |
|---|---|---|---|
| MDB02-D01 | Portfolio model | One central portfolio control plane plus one independent database per project, served by one Web App/codebase. | Selected programme architecture |
| MDB02-D02 | Project register | Projects remains central; separate Project_Database_Registry owns database binding/lifecycle. | Selected; exact implementation in MDB03/MDB04 |
| MDB02-D03 | Identity and authorization | Users, credentials, sessions, Role_Permissions and Project_Assignments remain central. | Selected; fail-closed enforcement in MDB03/MDB07 |
| MDB02-D04 | Project operational data | WBS, schedule, progress, project controls, reports, workload, procurement and finance are project-local. | Selected; migration mapping in MDB05 |
| MDB02-D05 | Team_Workload | Assignment records are project-local; portfolio utilization is derived aggregation, never duplicated master data. | Selected; Employee_ID quality must be proven in MDB06 |
| MDB02-D06 | Cross-project entities | Escalations and PMO_Snapshots split by record scope; digest config/dispatch central; deck payload local and publication index central. | Selected |
| MDB02-D07 | IDs and references | Preserve legacy local IDs; cross-database identity is Project_ID + Entity_Type + Record_ID. | Selected; verify legacy references in MDB05 |
| MDB02-D08 | Audit | Central write-ahead operation journal + PREPARED/COMMITTED project-local outbox + idempotent central Audit_Logs ingestion. | Selected; implement/reconcile in MDB07 |
| MDB02-D09 | Registry lifecycle | Explicit idempotent state machine; UNKNOWN requires reconciliation; no blind retry or automatic delete. | Selected |
| MDB02-D10 | Authorization | Central identity/assignment/permission checks precede trusted server-side database resolution; no client Spreadsheet_ID; fail closed. | Selected; security tests in MDB07 |
| MDB02-D11 | Portfolio reporting | Authorized bounded fan-out with explicit per-source coverage, freshness and partial/unavailable status. | Selected; quota/performance thresholds measured in MDB06/MDB08 |
| MDB02-D12 | Triggers/configuration | Central PMO_Digest_Configurations per Project_ID, PMO_Digest_Dispatches idempotency ledger, one bounded global scheduler. | Selected; scheduler ownership/quotas validated later |
| MDB02-D13 | Schema compatibility | Independent CENTRAL/PROJECT contract versions and manifest hashes; writes require supported exact contract; no auto-upgrade on read. | Selected; matrix/manifests frozen in MDB04 |
| MDB02-D14 | Client_Presentations | Project-local payload; central hash-only token/publication/revocation index. | Selected; legacy token transition in MDB05/MDB07 |
| MDB02-D15 | Legacy workbook-only tabs | Exclude Roles and Import_Export_History from active CENTRAL manifest; preserve legacy source tabs unchanged in original/verified backup. | Selected under accepted no-consumer review |
| MDB02-D16 | Backup/restore/migration | Apply backup-first, staging, correlated journal, read-back, UNKNOWN reconciliation and explicit go/no-go; restore into quarantined state before reactivation. | Selected governance; detailed recovery protocol in MDB05/MDB08 |

## 2. Risk register

| ID | Risk | Impact | Treatment / evidence required |
|---|---|---|---|
| MDB02-R01 | Central registry becomes unavailable | New project resolution and writes cannot be safely authorized | Fail closed; define recovery/availability expectations; test later |
| MDB02-R02 | Spreadsheet ownership/sharing differs by user or execution identity | Authorized user may not access project DB or may gain unintended access | Define Drive ownership/sharing model; test under deployed execution identity before release |
| MDB02-R03 | Registry points to wrong project workbook | Cross-project data exposure or corruption | Verify immutable project binding; suspend on mismatch; security regression tests |
| MDB02-R04 | Local IDs collide across databases | Incorrect joins, audit attribution and references | Selected composite identity Project_ID + Entity_Type + Record_ID; preserve legacy local IDs and verify references in MDB05 |
| MDB02-R05 | Central audit and project write are not atomic | Missing or duplicated audit evidence | Selected central write-ahead journal + PREPARED/COMMITTED local outbox + idempotent central ingestion; UNKNOWN reconciliation in MDB07 |
| MDB02-R06 | Portfolio fan-out exceeds Apps Script quotas/time limits | Incomplete reports or timeouts | Bounded batching, explicit partial states, measured test-copy limits |
| MDB02-R07 | Schema versions diverge across project DBs | Some projects cannot be safely read/written | Manifest/version registry, compatibility matrix, staged upgrade plan |
| MDB02-R08 | Project creation partially succeeds | Orphan spreadsheet or registry state ambiguity | Idempotent journal, UNKNOWN state and reconciliation; no blind retries |
| MDB02-R09 | Global user assignment changes during active session | Stale authorization permits access | Revalidate sensitive operations and assignment status |
| MDB02-R10 | Portfolio entities are split incorrectly | Duplicate or orphan cross-project records | Selected scope ownership matrix; central/project Escalations and PMO_Snapshots have disjoint populations; verify mapping in MDB05 |
| MDB02-R11 | Public deck token handling leaks or breaks | Unintended public disclosure or broken client presentation | Central SHA-256 token-hash index, registry-bound local payload, expiry/revocation checks and controlled legacy transition |
| MDB02-R12 | Legacy workbook-only tabs are deleted or copied into the active central role | Unnecessary legacy data or accidental loss | Exclude Roles/Import_Export_History from active manifest based on accepted no-consumer review; preserve original/verified backup unchanged; no deletion in MDB02 |
| MDB02-R13 | Operation history remains in Script Properties only | Limited retention, portability and recovery lineage | Central append-only Database_Operation_Journal selected; retention/export policy is later operational design |
| MDB02-R14 | Backup/restore scope ignores central-project relationship | Restored workbook may be mapped to wrong project or inconsistent registry | Coordinated identity checks and correlated recovery records |

## 3. Remaining architecture and evidence gates

The owner delegated central-versus-project allocation and application-driven schema decisions. The selected logical and infrastructure field contracts are recorded in ADR Sections 18–19 and supersede earlier owner-selection blockers about table ownership and individual field allocation.

Remaining work is detailed design/evidence, not owner selection of individual tabs or headers:
- Validate the selected field contracts and recovery semantics against implementation consumers before MDB03/MDB04/MDB07.
- Reconcile the source V8 manifest and stale test/UI assertions before freezing role-specific manifests.
- Test-copy evidence for Drive ownership/access under the intended execution identity.
- Measured Apps Script limits, scheduler ownership, bounded fan-out and resumability.
- Preserve excluded legacy Roles and Import_Export_History source tabs unchanged in the verified source/backup; any later deletion or archival is a separate retention decision.
- Central/project backup correlation, recovery-point semantics and restore activation ordering.
- Existing presentation token migration/revocation reconciliation.

A security, data-ownership or recovery ambiguity blocks the affected implementation. No source implementation or live operation is authorized by this register.

## 4. No authorization effect

This register is design evidence only. It does not authorize source changes, schema changes, project spreadsheet creation, permission changes, backup/restore, Start Fresh, repair, migration, deployment, merge or production cutover.

## 5. Earlier recommendation set — superseded by delegated decisions

| ID | Topic | Refined proposed decision | Status |
|---|---|---|---|
| MDB02-D02 | Registry | Dedicated central `Project_Database_Registry` tab, separate from Projects; app-enforced uniqueness under lock and read-after-write verification. | Proposed |
| MDB02-D06 | Mixed-scope entities | Escalations split by Project_ID/PORTFOLIO; project snapshots local and portfolio snapshots central; digest dispatch ledger central; deck payload local with central publication index. | Proposed |
| MDB02-D07 | Identity | Preserve legacy IDs; cross-project identity is Project_ID + Entity_Type + Record_ID; new central/global records use opaque globally unique IDs. | Proposed |
| MDB02-D08 | Audit consistency | Central write-ahead operation journal + project-local business-event outbox + idempotent central ingestion; UNKNOWN/reconciliation for incomplete steps. | Proposed |
| MDB02-D13 | Schema compatibility | Version + manifest hash in registry; exact supported write contract; explicit read compatibility only; no auto-upgrade. | Proposed |
| MDB02-D14 | Client presentations | Project-local payload; central token/publication/revocation index. | Proposed |
| MDB02-D15 | Legacy tabs | Exclude both from active CENTRAL manifest based on accepted no-consumer review; preserve source tabs unchanged in original/verified backup. | Selected; see ADR Section 19.7 |
| MDB02-D16 | Recovery | Independent backup capture permitted; correlated recovery manifest and coordinated restore activation required. | Proposed |
| MDB02-D17 | Drive ownership | Organization-controlled owner location and deployment identity; least-privilege direct file access; app assignment is not Drive permission. | Proposed |
| MDB02-D18 | Portfolio fan-out | Bounded batches, hard execution budget, resumable cursor and explicit per-source status; thresholds measured later. | Proposed |

## 6. Additional design risks

| ID | Risk | Treatment |
|---|---|---|
| MDB02-R15 | Sheets registry uniqueness is application-enforced, not database-enforced | Lock + duplicate scan + immutable key + read-after-write + periodic integrity audit; fail closed on ambiguity. |
| MDB02-R16 | Audit outbox append or central ingestion can fail after a business write | Operation ID, write-ahead journal, local outbox reconciliation and UNKNOWN state; do not report full success until required evidence is reconciled. |
| MDB02-R17 | Drive ownership or sharing differs from the deployment identity | Test actual deployed execution identity and folder/file ACLs in non-production before release; never infer Drive access from Project_Assignments. |
| MDB02-R18 | Mixed schema versions create biased portfolio totals | Explicit compatibility matrix and source coverage; incompatible source makes result PARTIAL/INCOMPATIBLE, never silent omission. |
| MDB02-R19 | Project and central backups represent different recovery points | Correlated recovery manifest, watermarks and coordinated restore activation; no registry rebind before verification. |

## 7. Owner-stated product requirement — Project Register provisioning

**Requirement:** Project Register → Save Project for a new project must create a dedicated Google Sheets database initialized only from the approved PROJECT-role subset derived from V8. The central database retains its own CENTRAL-role subset. The project is not ACTIVE until project-role initialization and verification pass. This requirement is assigned to WP-MDB04 for detailed design and is incorporated into MDB02 architecture constraints. No implementation or live spreadsheet creation is authorized by recording it.

### Additional decision and risk entries

| ID | Topic | Current recommendation / risk treatment | Status |
|---|---|---|---|
| MDB02-D19 | Save Project provisioning | New-project Save Project provisions one dedicated PROJECT-role database from the V8-derived project subset; the central database retains its separate CENTRAL-role subset. Central project lifecycle remains PROVISIONING until verified registry binding and ACTIVE transition. Existing-project edit never reprovisions. | Owner-stated requirement; detailed protocol deferred to MDB04 |
| MDB02-D20 | Canonical V8 initializer | Two independent version-controlled schema manifests/initializers (CENTRAL and PROJECT), each containing only its owned tabs and V8-defined ordered headers, keys/references, baseline rows and role-specific manifest hash. Reconcile stale test assertions against source definitions before freezing either contract. | Required design dependency; no schema change approved |
| MDB02-R20 | Duplicate Save Project or retry creates duplicate DBs | Stable request key/Operation_ID, server-side idempotency, lock and reconciliation before retry. |
| MDB02-R21 | Partial Drive create / schema init leaves orphan or ambiguous file | Non-active quarantined state, operation journal, Drive evidence and explicit reconciliation; no blind second create or automatic delete. |
| MDB02-R22 | Project appears ACTIVE before database is usable | Activation only after structural verification, project binding, registry read-back and access checks. |
| MDB02-R23 | A generic schema label masks role-manifest drift | Exact version + manifest hash + ordered-header validation; fail closed on unsupported or mismatched schema. |


## 8. Delegated central/local architecture decisions — 2026-12-24

The owner delegated technical allocation of central versus project-local data. These selected decisions supersede the earlier unresolved allocation recommendations. They do not authorize source implementation or live operations.

| ID | Selected decision | Status |
|---|---|---|
| MDB02-D21 | One persistent central control-plane workbook and one Web App/codebase; each new project Save Project creates only one dedicated project workbook. | Selected under owner delegation |
| MDB02-D22 | Central owns Projects, identity/auth/session, role permissions, assignments, portfolio settings, registry, operation journal, audit, portfolio-scope records and public presentation token index. | Selected under owner delegation |
| MDB02-D23 | Project DB owns the 17 project core V8 tables plus project-scope Escalations, PMO_Snapshots and Client_Presentations payload. | Selected under owner delegation |
| MDB02-D24 | New project DB adds Project_Database_Metadata and Project_Event_Outbox; no central identity/registry/credential tables are copied into project workbooks. | Selected technical design |
| MDB02-D25 | Each database role has its own V8-derived subset; neither database receives the full source schema. The PROJECT role contains 22 defined tabs; optional ancillary tabs are created empty. The CENTRAL role contains only its separately enumerated central-owned tabs and headers. | Selected technical design; V8 reconciliation remains a blocker |
| MDB02-D26 | Central registry lifecycle, not Projects.Project_Status, governs PROVISIONING/ACTIVE. Effective activation requires verified ACTIVE registry and SUCCEEDED matching journal operation. | Selected technical design |
| MDB02-D27 | Project workbook creation runs server-side under the deploying identity in a controlled Drive location; Project_Assignments do not imply direct Drive sharing. | Selected target; runtime verification later |
| MDB02-D28 | Presentation payload stays local; central publication index stores token hash and routing/publication metadata only. | Selected technical design |

### Additional risks and controls

| ID | Risk | Control / evidence required |
|---|---|---|
| MDB02-R24 | Copying all V8 tabs into every project DB duplicates central identity or portfolio data. | Role-specific manifest; assert forbidden central tabs are absent from project workbooks. |
| MDB02-R25 | Central DB ID is inferred from active spreadsheet context and resolves incorrectly in Web App execution. | Explicit central ID configuration; no active spreadsheet fallback; resolver regression tests. |
| MDB02-R26 | Project DB contains a mismatched Project_ID or copied/altered schema. | Project_Database_Metadata binding plus central registry match and manifest hash verification before activation and access. |
| MDB02-R27 | Direct Drive sharing is confused with application assignment. | Keep project files restricted to deployment identity/custodians; separately test Drive ACLs and app authorization. |
| MDB02-R28 | Public presentation token or payload is duplicated across central and local stores. | Central hash-only publication index; local payload only; controlled migration of legacy Share_Token values. |
| MDB02-R29 | Central registry and operation journal disagree after partial activation. | Effective ACTIVE requires both verified registry ACTIVE and matching journal SUCCEEDED; otherwise fail closed and reconcile. |

### Design status clarification

The owner has delegated the central-versus-project technical allocation and fixed the Save Project outcome. The selected allocation is the working architecture baseline, not a request for the owner to choose individual tabs. The complete WP-MDB02 ADR still needs an integrated final review before WP-MDB02 closes. Implementation remains gated by WP-MDB03/WP-MDB04 design and the WP-MDB07 approval gate. No schema or code changes are authorized here.


## 9. Application-driven schema contract checkpoint — 2026-12-24

Under the owner's explicit delegation, the ADR now defines ordered infrastructure headers for central Project_Database_Registry, Database_Operation_Journal, Audit_Logs extension, Client_Presentation_Publications and project-local Project_Database_Metadata and Project_Event_Outbox. These are selected technical design contracts, not pending per-tab owner choices.

The central Audit_Logs target extends the ten V8 legacy columns with Project_ID, Project_Database_ID, Entity_Type, Operation_ID, Event_ID, Outcome and Correlation_ID (17 columns total). The project outbox is immutable event content plus controlled delivery-state fields; central ingestion is idempotent on Project_ID + Event_ID. Presentation publication stores only a one-way token hash centrally; raw tokens remain out of the central index and new local Share_Token cells remain blank. Exact contract versions, keys, requiredness, baseline rows and manifest hashes are to be frozen in WP-MDB04 after source/test reconciliation.

Remaining WP-MDB02 work is integrated consistency review, residual-risk disposition and package exit audit. Source/test implementation, non-production initialization, live spreadsheet operations and production changes remain gated as defined in the programme charter.



## 10. Additional source-grounded risks resolved in the selected design

| Risk | Current source evidence | Selected design control | Owner package |
|---|---|---|---|
| Single-project digest configuration cannot scale to independent project DBs | PmoDigestTriggers.gs stores one JSON Script Properties object with one projectId, recipient list and trigger UID | Central PMO_Digest_Configurations row per project; PMO_Digest_Dispatches remains separate occurrence ledger; one bounded global scheduler | MDB02 design; MDB04/MDB07 implementation |
| Project outbox can be dispatched despite uncertain business mutation | Initial outbox proposal had only delivery state and did not represent business mutation commit | Separate Mutation_Status and Delivery_Status; PREPARED before write, COMMITTED only after read-back, UNKNOWN requires reconciliation | MDB02 design; MDB07 implementation |
| Public presentation resolution assumes active workbook and raw local token | apiGetPublishedClientDeckByToken reads active workbook and compares raw Share_Token | Central hash-only publication index, registry-bound local payload lookup, controlled legacy-token transition | MDB02 design; MDB03/MDB07 implementation |
| Read paths can create optional snapshot schema | PMO snapshot reader invokes ensurePhase19Sheet_ and may create/write headers | Role initializer creates owned tabs explicitly; readers fail on missing required schema and never create tabs | MDB04/MDB07 implementation |

These are architecture controls, not claims that current source has been corrected. No source or live database changes were made.



## 11. Finalized identity, legacy-tab and portfolio-projection decisions

- **Cross-database project record key:** Project_ID + Entity_Type + Record_ID. Existing local IDs are preserved; do not add a global ID allocator or regenerate legacy IDs. Central-owned IDs remain unique within the central control plane.
- **Roles / Import_Export_History:** excluded from the active CENTRAL role manifest because the accepted consumer-integrity review found no application or external consumer. Preserve legacy source tabs unchanged in the original workbook/verified backup; no deletion is authorized.
- **Central Projects:** canonical portfolio register; Overall_Planned_Progress, Overall_Actual_Progress and Project_Health are derived read-model fields, with five appended provenance/freshness fields. Stale/unavailable source data is labeled, not converted to zero.
- **Central portfolio PMO_Snapshots:** 14 V8 fields plus four source-coverage/watermark/completeness/calculation fields. Project-local PMO_Snapshots remains the V8 14-field contract.
- **Team_Workload aggregation:** never join people by display name. Employee_ID is a portfolio-wide person key only if MDB06 verifies stability/uniqueness; otherwise report unresolved/project-scoped identity.

Selected target totals: CENTRAL 16 tabs / 236 ordered headers; PROJECT 22 tabs / 386 ordered headers. These are field-contract totals, not frozen initializer manifests; exact hashes and test coverage remain WP-MDB04.


## 12. External email dispatch delivery guarantee

A successful ledger reservation cannot make Gmail/email delivery exactly-once across Apps Script and the external mail service. If a send request times out after the provider may have accepted it, the dispatch must become UNKNOWN and must not be automatically resent. Reconcile using provider/message evidence where available; if the outcome cannot be established, retain UNKNOWN and require an explicit controlled disposition. The default is at-most-once behavior under uncertainty, accepting a possible missed dispatch rather than silently sending duplicates. The existing dispatch ledger remains the durable idempotency/control record; it cannot create a distributed transaction with the mail provider.


## 13. Residual risk ownership and closure criteria

| Residual area | MDB02 design disposition | Required later evidence / owner WP |
|---|---|---|
| Drive ownership and file ACLs | Deployment identity and least-privilege custodian model selected; no direct sharing from app assignment | Test-copy verification under actual deployment identity — MDB04/MDB08 |
| Execution quotas and fan-out | Bounded, resumable batch architecture selected; no invented batch thresholds | Measured execution/time/quota tests — MDB06/MDB08 |
| Role-specific manifest hash/initializer | Exact target field contracts and arithmetic selected; implementation contract not yet frozen | Deterministic manifest/hash tests and stale-test reconciliation — MDB04 |
| Existing project data and public tokens | Preserve IDs/history; legacy tokens remain a controlled transition | Per-project mapping, backup, token reconciliation and rollback — MDB05 |
| Central/project restore consistency | Correlated operation/recovery identity and quarantined reactivation selected | Recovery-point semantics, restore rehearsal and go/no-go — MDB05/MDB08 |
| Employee identity across Team_Workload | No display-name joins; Employee_ID only if globally stable | Source evidence and aggregation tests — MDB06 |
| Email delivery uncertainty | UNKNOWN is not blindly resent; at-most-once default under uncertainty | Adapter-specific provider evidence and recovery tests — MDB07/MDB08 |
