# WP-SI02 — Complete 28-Table Relationship Matrix

**Status:** Source-observed relationship matrix complete at first-pass level; field-level enforcement and historical/external parity review remains open.  
**Manifest coverage:** 28 schema-v2 tabs / 421 fields.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`

This matrix consolidates the relationship edges described by the six field-contract inventories and the focused cross-consumer audits. “Current enforcement” describes inspected source paths, not proof that all live rows are valid. Where no normalized FK or complete validation exists, the relationship remains a text reference, compatibility mirror or Uncertain.

## 1. Relationship matrix

| # | Table | Primary identity | Parent / reference fields | Relationship semantics | Current enforcement / unresolved parity |
|---:|---|---|---|---|---|
| 1 | `Projects` | `Project_ID` | `Project_Manager` is free-text identity; not a User_ID FK. | Root entity for project-scoped business records. | Project creation/ownership checks exist. Project_Manager identity normalization is not part of the current contract. |
| 2 | `Module` | `Main_WBS_ID` | `Project_ID → Projects.Project_ID`; `Parent_WBS_ID` is blank compatibility metadata. | A Module belongs to one Project. | WBS save validates Project scope; parent WBS field is not the Project link. |
| 3 | `Activity` | `Sub_WBS_ID` | `Project_ID → Projects`; `Parent_Main_WBS_ID → Module.Main_WBS_ID`; `Parent_WBS_ID` mirrors Module ID. | An Activity belongs to one Project and one active Module. | Source validates same-Project active Module; reparent path checks child Tasks. `Predecessor_Activity` is a separate unresolved Activity-level relation. |
| 4 | `Task` | `Activity_ID` (physical key; Task semantic) | `Project_ID → Projects`; `Main_WBS_ID → Module`; optional `Sub_WBS_ID → Activity`; `Predecessor_ID` mirrors Schedule_Dependencies. | Task may be nested Module→Activity→Task, or direct Module→Task when Sub_WBS_ID is blank. | Shared parent-chain validation exists in WBS CRUD/roll-up/Gantt. Blank Is_Archived is treated active. `Sub_Sub_WBS_ID` is historical/compatibility/uncertain. |
| 5 | `Schedule_Dependencies` | `Dependency_ID` | `Project_ID → Projects`; `Predecessor_ID`, `Successor_ID → Task.Activity_ID`. | Canonical directed Task dependency; active relation requires distinct same-Project active Tasks, supported type/lag and acyclic graph. | Source validates edges/cycles and one-active-predecessor editor constraint; Task dependency columns are mirrors. Blank Is_Active is legacy-active. |
| 6 | `Progress_Updates` | `Log_ID` | `Project_ID → Projects`; target tuple `Main_WBS_ID`, optional/required `Sub_WBS_ID`, optional/required `Activity_ID`. | Exactly one target mode: Activity leaf (Module+Activity, no Task), Task under Activity (Module+Activity+Task), or direct Module Task (Module+Task, no Activity). | Save/application paths validate target parent chain and separate evidence from application. Import preflight checks IDs independently but does not fully prove the tuple matches the Task/Activity execution mode. |
| 7 | `Project_Baselines` | `Baseline_ID` | `Project_ID → Projects`; `Snapshot_JSON` embeds Module, Activity, Task and active dependency snapshots. | Immutable Project-scoped historical snapshot; includes archived WBS rows. | Create requires WBS approval. No normal edit path found. Snapshot JSON has no explicit schema-version marker; import/restore/external consumers remain open. |
| 8 | `Users` | `User_ID` | `Assigned_Project_IDs` is a legacy project-ID list; `Role_Name` is supported system role. | Normalized user identity; current project membership is stored in Project_Assignments. | Legacy list is fallback/migration source, not independent current assignment writer. Email may be blank for eligible password-only non-Administrator users. |
| 9 | `Project_Assignments` | `Assignment_ID` | `User_ID → Users.User_ID` preferred; `User_Email → Users.Email` legacy matching; `Project_ID → Projects.Project_ID`. | Normalized user↔Project membership. | Current writer mirrors Project_Role/Assigned_Role, Assigned_At/Assignment_Date and Assignment_Status/Is_Active. Pair precedence/conflict policy remains unresolved. Blank status/flag defaults active. |
| 10 | `Auth_Credentials` | `Credential_ID` | `User_ID → Users.User_ID`; `Username` unique login identity. | One or more password credentials associated with a User. | User create/update/delete and role conversion manage credentials. Password_Salt/Password_Hash are secrets and must never enter ordinary reports/exports. |
| 11 | `Auth_Sessions` | `Session_ID` | `User_ID → Users.User_ID`; Token_Hash is a bearer-token verifier, not a FK. | Session lifecycle belongs to a User; revocation/expiry determines validity. | Logout/deactivation/role/email change/password reset revoke sessions. Token_Hash is secret and must not be exposed. |
| 12 | `Role_Permissions` | `Permission_ID` | Logical composite key `Role_Name + Module_Name`; module key must be canonical. | Configured action flags are intersected with server-side role ceiling. | No normalized FK to workbook-only `Roles` tab. Missing rows inherit server ceiling; blank action flags are seeded; explicit values preserved. Client_Presentation_Export is default-deny. |
| 13 | `Milestones` | `Milestone_ID` | `Project_ID → Projects`; optional `Main_WBS_ID → Module`; optional `Sub_WBS_ID → Activity`. | Project milestone optionally scoped to WBS. | Generic save does not validate WBS links, pairing, archive state or same-Project parent chain. |
| 14 | `Deliverables` | `Deliverable_ID` | `Project_ID → Projects`; optional `Main_WBS_ID → Module`; optional `Sub_WBS_ID → Activity`. | Project deliverable optionally scoped to WBS. | Generic save does not validate WBS links or server-side UI requiredness/enums. Revision_Number is free-form text. |
| 15 | `Permits` | `Permit_ID` | `Project_ID → Projects`; optional `Related_Main_WBS_ID → Module`; optional `Related_Sub_WBS_ID → Activity`. | Project permit optionally associated with WBS scope. | Generic save does not validate WBS links, pairing or archived state. |
| 16 | `Risks` | `Risk_ID` | `Project_ID → Projects`; optional `Related_Main_WBS_ID → Module`; optional `Related_Sub_WBS_ID → Activity`. | Project risk optionally associated with WBS scope. | Generic save does not validate WBS links; invalid Probability/Impact currently falls back to 3. |
| 17 | `Issues` | `Issue_ID` | `Project_ID → Projects`; optional `Related_Main_WBS_ID → Module`; optional `Related_Sub_WBS_ID → Activity`. | Project issue optionally associated with WBS scope. | Generic save does not validate WBS links, pairing, enums or date rules. |
| 18 | `Repository_Links` | `Repository_ID` | `Project_ID → Projects`; optional `Related_Main_WBS_ID → Module`; Repository_URL is external URI, not FK. | Project repository/folder pointer, optionally WBS-scoped. | Generic save does not validate WBS link or URL domain/access. Renderer inserts URL into href without protocol allowlist at the sink. |
| 19 | `Approvals` | `Approval_ID` | `Project_ID → Projects`; optional `Related_Main_WBS_ID → Module`; optional `Related_Sub_WBS_ID → Activity`. | Project approval item optionally associated with WBS scope. | Generic save does not validate WBS links, requiredness, approval enum or date rules. |
| 20 | `Team_Workload` | `Assignment_ID` | `Assigned_Project_ID → Projects`; optional `Main_WBS_ID → Module`; optional `Sub_WBS_ID → Activity`; Employee_ID/Employee_Name are employee identity, not Users FK. | Employee allocation against a Project, optionally WBS-scoped. | Save does not validate WBS parent chain or finite/integer/upper allocation bounds/date order/status enum. Aggregate >100 is a warning, not a save rejection. |
| 21 | `Weekly_Reports` | `Report_ID` | `Project_ID → Projects`; optional `Main_WBS_ID → Module`; Responsible_Team_Lead/Submitted_By are display identities. | Project reporting snapshot, optionally focused on a Module. | Main_WBS_ID checked on save. Canonical-first aliases read in primary reader/Overview; module report export remains raw. Percent bounds are not enforced server-side. |
| 22 | `Procurement_Logistics` | `Procurement_ID` | `Project_ID → Projects`; `Related_Main_WBS_ID` is candidate equivalent to canonical Main_WBS_ID; `Related_Sub_WBS_ID` legacy-only. | Project procurement record; WBS relation is not fully canonicalized. | SI-D01 adapter preserves physical aliases and fails closed on unsupported writes/conflicts. Do not map quantity/status or WBS aliases without explicit evidence. |
| 23 | `Financial_Monitoring` | Physical `Financial_Record_ID`; API projection `Financial_ID` | `Project_ID → Projects`; Payment_Milestone is text, not WBS FK. | Project financial line item. | SI-D01 adapter maps only approved aliases, preserves physical identity and fails closed on conflicts. Committed cost is Financial-only. |
| 24 | `System_Settings` | `Setting_Key` | No declared relational FK; `Setting_Value` is heterogeneous text/boolean in sample. | Global application configuration. | Browser bootstrap exposes only explicitly allowlisted keys; no general writer identified. Per-key value typing/manual consumers remain Uncertain. |
| 25 | `Audit_Logs` | `Audit_ID` | Polymorphic `Module_Name + Record_ID`; actor email/name are historical identity text; Previous_Value/Updated_Value embed JSON snapshots. | Cross-table audit ledger, not a relational FK table. | No general sensitive-field redaction in writeAuditLog_; some audit IDs are module-specific; historical JSON retains old fields. Retention/redaction/export remain open. |
| 26 | `Escalations` | `Escalation_ID` | `Project_ID → Projects` or explicit `PORTFOLIO`; Owner_Email is free text. | Optional/lazy exception record, project or portfolio scope. | Scope/source permissions checked; own-row audit ID verified. Existing header reconciliation, silent read-error handling and append/audit recovery remain open. |
| 27 | `Client_Presentations` | `Deck_ID` | `Project_ID → Projects`; `Selected_WBS_JSON` embeds selected Module/Activity IDs; Share_Token is a bearer token. | Optional/lazy published presentation snapshot, project-scoped. | Generation validates selected WBS IDs belong to Project and checks source-module permissions. Public sanitizer/status gates verified. Existing-header reconciliation, generation audit and Deck_ID uniqueness remain open. |
| 28 | `PMO_Snapshots` | `Snapshot_ID` | `Project_ID → Projects` or explicit `PORTFOLIO`; metric fields are embedded historical aggregates. | Optional/lazy immutable metric snapshot, project or portfolio scope. | Portfolio scope is restricted to global viewers; own-row audit ID verified. Existing header validation, read-error distinction, append/audit recovery and idempotency remain open. |

## 2. Non-FK and compatibility fields that must not be promoted to relationships by assumption

- `Projects.Project_Manager`, WBS `Responsible_Person`, `Responsible_Team_Lead`, `Requesting_Person`, `Approving_Person_Or_Authority`, `Owner_Email`, and audit actor fields are display/free-text identity values unless explicitly normalized elsewhere.
- `Team_Workload.Employee_ID` is not `Users.User_ID`; employee grouping uses Employee_ID or Employee_Name fallback.
- `Users.Assigned_Project_IDs` is a legacy list, not a second active membership writer.
- `Project_Assignments.Project_Role/Assigned_Role`, `Assigned_At/Assignment_Date`, `Assignment_Status/Is_Active` are paired mirrors with unresolved canonical precedence.
- `Task.Predecessor_ID/Dependency_Type/Lag_Or_Lead_Days` mirror `Schedule_Dependencies`; they are not an independent relation authority.
- `Activity.Predecessor_Activity/Dependency_Type/Lag_Or_Lead` remains a separate unresolved Activity-level relation; do not merge with Task dependency semantics.
- `Module.Parent_WBS_ID` is blank; `Activity.Parent_WBS_ID` mirrors `Parent_Main_WBS_ID`.
- Procurement `Related_Main_WBS_ID` is only a candidate equivalent; `Related_Sub_WBS_ID` remains legacy-only. Financial `Payment_Milestone` is not a WBS key.
- `Audit_Logs.Record_ID` is polymorphic; interpret only with Module_Name and preserve historical JSON.
- `Client_Presentations.Selected_WBS_JSON` and `Project_Baselines.Snapshot_JSON` are embedded historical references, not normalized FK columns.
- `System_Settings.Setting_Value` is polymorphic; do not coerce values without a per-key type contract.
- Workbook-only `Roles` and `Import_Export_History` are not part of the 28-tab application manifest. The logical Role_Permissions key is not proof of a physical Roles FK.

## 3. Enforcement parity summary

| Relationship domain | Current source status | Import parity | Export/report/snapshot parity | Remaining risk |
|---|---|---|---|---|
| WBS Project→Module→Activity→Task | Shared WBS validators cover core save/roll-up/Gantt paths; direct Module→Task is valid. | Import checks key parent links; not every semantic edge case. | Baselines/report/Gantt/client deck consume WBS in different projections. | Archive/blank semantics, Progress tuple, Activity predecessor, embedded snapshots. |
| Task dependencies | Canonical Schedule_Dependencies + Task mirrors; source diagnostics and journal. | Checks active edges/type/lag/multiple predecessors/cycles. | Gantt and WBS reports use canonical/compatibility projections; external readers uncertain. | One predecessor rule and Activity predecessor semantics. |
| Progress evidence/application | Save and apply are separate; supported target modes validated in API. | Checks IDs independently, not full target tuple/execution mode. | Project progress roll-up, executive digest and Weekly Report snapshots differ intentionally. | Import tuple mismatch and WBS permission gate on Progress reader. |
| Project/user membership | Project_Assignments normalized; Users list legacy fallback. | Checks User/Project references but not every paired-field conflict. | Access control, User admin, portfolio dashboards. | Paired field precedence and email/ID conflict behavior. |
| Auth/permissions | Auth tables reference Users; Role_Permissions logical role/module key. | User/auth references checked for required User_ID. | User admin and role access UI; secrets redacted in role admin output. | Secret redaction, lifecycle recovery and workbook-only Roles. |
| Project Controls / workload | Project_ID scoped; optional WBS fields not fully validated by generic save. | Some populated WBS references checked, but not all field semantics/paired constraints. | Alerts, cross-module views, dashboards, digest, client deck. | WBS pairing/archive state, employee identity, allocation/date/status validation. |
| Procurement / Financial | SI-D01 adapter and fail-closed mappings. | Header gate; Phase 10 identity/alias diagnostics not explicitly part of generic import preflight. | Dashboard, alert, report and CSV projections use canonical aliases. | Legacy workbook identity conflicts and field-specific semantics. |
| Weekly Reports | Canonical-first dual-read; canonical-only write. | Generic import has no field-specific alias/range contract. | Primary reader/Overview normalized; generic module report export raw; digest uses counts. | Percent range, export parity, audit recovery. |
| Audit / ancillary / snapshot | Polymorphic and embedded references. | Optional ancillary tabs excluded from import. | Public token, Digest, Snapshot, Escalation, Audit history. | Header validation, redaction, partial failure, idempotency, external/manual retention. |

## 4. Closure gates still open

1. Complete all remaining writer/reader traces for the 421 fields, including dynamic field registries, report exports, JSON snapshots, digest, client/public output, and manual/external workbook uses.
2. Reconcile import preflight against the matrix; decide whether full field-semantic validation is required before any future import.
3. Define backup/restore and Start Fresh scope for optional ancillary tabs and workbook-only tabs; do not execute them.
4. Produce a defect-to-field-to-consumer trace with severity, evidence, compatibility impact, test coverage and proposed decision.
5. Prepare a separate remediation decision package. No schema, header, source behavior, field enum, relationship, retention, permission or historical data change is authorized by this matrix.

## 5. Validation boundary

This is a source-observed first-pass relationship matrix based on repository code, source tests, the schema-v2 manifest and the supplied sample workbook. It does not assert live-row validity or external/manual consumer completeness. No live Sheet, runtime, browser, identity, import, restore, public token, migration, deployment, merge, paid service or destructive test occurred.

## 6. Additional consumer-parity findings

The first-pass relationship matrix has been reconciled with the Schedule Risk/aggregate reader paths:
- Schedule Risk date/status field names do not align with current Activity, Milestones, Deliverables and Permits schema contracts; Task is not included as a source table.
- Procurement open-item alert uses Delivery_Status, while the physical schema retains distinct Manufacturing_Status and Logistics_Status; no alias is approved.
- Phase 11/14/15/18/19/12 safe readers turn read/schema exceptions into empty arrays, which can create false zero-count aggregate outputs.
- Project Overview and Portfolio use the current schema names and source permissions; their direct read failures generally propagate.
Detailed evidence and proposed decisions are in `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

## 7. Defect-to-relationship trace

Created `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md` to connect the relationship matrix to 20 provisional source findings. It highlights WBS links not validated by generic Project Controls/Team_Workload APIs, Progress lookup permission scope, Progress_Updates import target tuple parity, assignment mirror precedence, Procurement status non-equivalence, Schedule Risk field mapping, and embedded snapshot/restore limitations.

The register records proposed decisions without approving or implementing them.

