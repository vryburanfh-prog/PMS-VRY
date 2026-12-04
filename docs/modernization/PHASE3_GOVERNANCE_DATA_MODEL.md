# Phase 3 Governance and Quality Data Model

**Status:** Phase 3 schema and Apps Script endpoints, including the project meeting register, are implemented on the feature branch; the additive migration has not been executed against a live spreadsheet.  
**Branch:** `pms-modernization/phase3-scheduling-progress-api-foundation`  
**Safety:** no production spreadsheet, tabs, records, triggers, or deployments are changed by this document.

## 1. Design rules

1. Every record has a stable primary ID and a required `Project_ID` except organization-level reference data.
2. Child references are validated against records in the same project; a matching ID in another project is not a valid parent.
3. Approved records are immutable. Corrections create a new revision or a linked correction record.
4. Every state transition records actor, timestamp, previous state, next state, reason/comment, and source record.
5. Multi-module propagation occurs only after approval and inside a lock-protected, compensating transaction.
6. A derived value never overwrites the owning module's source record or an approved baseline.
7. All date-only values use ISO `YYYY-MM-DD`; timestamps use ISO 8601; currency fields require an explicit currency code; percentages use 0–100.
8. Missing, unavailable, empty, false, and numeric zero remain distinct.
9. Evidence document references must resolve uniquely to an Approved `Document_Register` revision in the same project; Drive file IDs are not interchangeable with document record IDs.

## 2. Phase 3 sheets and keys

| Sheet | Primary key | Purpose |
|---|---|---|
| `Project_Calendars` | `Calendar_Version_ID` | Immutable versioned work calendar definitions |
| `Project_Calendar_Assignments` | `Calendar_Assignment_ID` | Project-to-calendar/version assignment history |
| `Change_Requests` | `Change_Request_ID` | Scope/schedule/cost/resource/risk/document/quality change record |
| `Change_Approvals` | `Change_Approval_ID` | Ordered approval-stage decisions |
| `Unified_Actions` | `Action_ID` | Common action register linked to source records |
| `Meetings` | `Meeting_ID` | Project-scoped meeting schedule, agenda, attendees, minutes, decisions, and cancellation reason |
| `Document_Register` | `Document_Record_ID` | Document revision and transmittal register |
| `Quality_Inspections` | `Inspection_ID` | ITP/checklist/inspection request and inspection outcome |
| `Quality_NCR` | `NCR_ID` | Non-conformance record and disposition |
| `Quality_Actions` | `Quality_Action_ID` | Corrective/preventive action with verification |
| `Quality_Acceptance` | `Acceptance_ID` | Punch-list/hold-point/acceptance evidence |
| `Change_Set_Journal` | `Change_Set_ID` | Durable Prepared/Committed/Rolled_Back/Rollback_Failed transaction journal, request fingerprint, before-images, and recovery evidence |

## 3. Core fields

### Project calendars

`Project_Calendars`: `Calendar_Version_ID, Calendar_ID, Version, Time_Zone, Working_Days_JSON, Hours_Per_Day, Holidays_JSON, Exceptions_JSON, Definition_JSON, Created_By, Created_At, Change_Reason, Definition_Hash`.

`Project_Calendar_Assignments`: `Calendar_Assignment_ID, Project_ID, Calendar_ID, Calendar_Version, Assignment_Version, Effective_From, Effective_To, Assigned_By, Assigned_At, Supersedes_Assignment_ID, Status`.

Calendar versions are immutable. Assignment changes append a new assignment version; the previous assignment remains auditable. Approved baselines store the exact calendar ID, version, and definition hash used by the schedule calculation.

### Change requests and approvals

`Change_Requests`: `Change_Request_ID, Project_ID, Title, Description, Rationale, Status, Requested_By, Requested_At, Impact_Assessment_JSON, Supporting_Document_IDs_JSON, Source_Baseline_ID, Source_Baseline_Revision, Approved_Baseline_ID, Approved_Baseline_Revision, Decision, Decision_By, Decision_At, Created_At, Updated_At`.

Impact assessment JSON must explicitly cover `scope, schedule, cost, resources, risk, documents, quality`. Each area contains an `affected` boolean, a summary, and supporting record references. An unassessed area is not equivalent to “no impact”.

`Change_Approvals`: `Change_Approval_ID, Project_ID, Change_Request_ID, Stage_Key, Stage_Order, Required_Role, Assigned_To, Status, Decision, Decision_By, Decision_At, Comments, Delegated_From, Due_At, Skip_Reason`.

Approval stages are ordered and unique. Each stage must have a named active user assigned to the same project and an explicit required role. Approved/rejected decisions require actor attribution and are immutable. Skipping a stage requires a reason and authorized Administrator. A later approval cannot be recorded while an earlier stage is pending or rejected. Pending stages may be delegated only by the current assignee or an Administrator; the original assignee is retained in `Delegated_From`. A date-only `Due_At` is validated and overdue status is derived at read time in the Apps Script timezone, without a scheduled trigger. A change is not approved until every required stage is approved or explicitly and validly skipped. Approval references a new immutable baseline revision; it never edits the source baseline.

### Unified actions

`Unified_Actions`: `Action_ID, Project_ID, Source_Module, Source_Record_ID, Action_Type, Title, Description, Owner_User_ID, Owner_Email, Priority, Due_Date, Status, Escalation_Level, Evidence_Document_IDs_JSON, Created_By, Created_At, Updated_By, Updated_At, Closed_By, Closed_At`.

The source module/record pair provides traceability to the currently supported Risks, Issues, Change Requests, Change Approval stages, Meetings, Document Control, Quality Management (inspection/NCR/CAPA/acceptance), WBS activities, and Weekly Reports. Additional source modules require an explicit owning record and validation mapping before they are offered. The unified action row is a tracking projection, not a replacement for the source module's owning record.

### Meetings

`Meetings`: `Meeting_ID, Project_ID, Meeting_Type, Title, Meeting_Date, Chair_Email, Attendees_JSON, Agenda_JSON, Minutes, Decisions_JSON, Status, Cancellation_Reason, Created_By, Created_At, Updated_By, Updated_At, Held_By, Held_At, Closed_By, Closed_At`.

Meeting records are project-scoped. A chair, when supplied, must be an active registered user assigned to the project. Attendees are capped at 100 entries. The supported lifecycle is Scheduled → Held → Closed or Scheduled → Cancelled; Held/Closed requires minutes and cancellation requires a reason. Each transition records the actor and timestamp. Meeting records can be linked to unified actions using the `Meetings` source module and `Meeting_ID`.

### Document control

`Document_Register`: `Document_Record_ID, Project_ID, Document_Number, Title, Document_Type, Revision, Status, Transmittal_Number, Transmittal_Issued_By, Transmittal_Issued_At, Transmittal_Received_By, Transmittal_Received_At, Transmittal_Receipt_Comments, Reviewer_Comments, Submitted_By, Submitted_At, Reviewed_By, Reviewed_At, Approved_By, Approved_At, Expiry_Date, Drive_File_ID, Supersedes_Document_Record_ID, Created_By, Created_At, Updated_At`.

A document number may have multiple revision records, but a revision number is unique within the project/document number. Approved revisions are immutable. A new revision must increment sequentially and link to the superseded record. Submitting a Draft revision for review issues a deterministic project-unique transmittal number and records issuer/issue time. Receipt can be acknowledged once by the authenticated, active project recipient; recipient, receipt time, and comments are retained and the acknowledgement is immutable. Drive file IDs are references; file access must still be checked by the caller's authorization policy.

### Quality

- `Quality_Inspections`: `Inspection_ID, Project_ID, Activity_ID, WBS_ID, ITP_Reference, Checklist_Revision, Inspection_Type, Requested_By, Requested_At, Inspection_Date, Inspector, Result, Evidence_Document_IDs_JSON, Status`.
- `Quality_NCR`: `NCR_ID, Project_ID, Inspection_ID, Activity_ID, WBS_ID, Description, Severity, Containment_Status, Root_Cause, Disposition, Status, Raised_By, Raised_At, Verified_By, Verified_At, Closure_Evidence_JSON`.
- `Quality_Actions`: `Quality_Action_ID, Project_ID, NCR_ID, Action_Type, Description, Owner_User_ID, Owner_Email, Due_Date, Status, Verification_Method, Verified_By, Verified_At, Evidence_Document_IDs_JSON`. The owner email is retained for clear accountability and paired with the internal user ID. The API resolves the email to an active registered user and requires an active assignment to the same project before creating the quality action.
- `Quality_Acceptance`: `Acceptance_ID, Project_ID, Activity_ID, WBS_ID, Acceptance_Type, Accepted_Quantity, Unit, Accepted_By, Accepted_At, Evidence_Document_IDs_JSON, Status`.

Optional WBS references on inspection, NCR, and acceptance records must resolve uniquely to a Main WBS or Sub WBS record in the same project. Activity references are independently checked against the same project. Only approved, accepted quality evidence may contribute to progress where the project's configured measurement method explicitly allows it. Inspection completion, NCR closure, and accepted quantity are separate facts.

## 4. Cross-module transaction boundary

For an approved change:

1. Re-authenticate and re-check project ownership/permission inside the script lock.
2. Re-read the change request, ordered approval stages, source/target baselines, and affected records while locked.
3. Verify all approval stages and impact areas; reject overlapping uncommitted approved requests.
4. Require the target baseline snapshot to exist already as an approved immutable schema-v3 record. Verify source and target IDs/revisions are the latest consecutive approved project baselines, including calendar ID/version/hash provenance. Baseline creation/approval is a separate operation and is not part of the change-set transaction.
5. Apply only explicitly approved scope/schedule/cost/resource/risk/document/quality operations through the seven-domain allowlist.
6. Write audit events and link each affected record to the change request, change-set ID, and approved target baseline.
7. If any write fails, compensate affected source rows in reverse order and record Rolled_Back or Rollback_Failed in the durable journal. The approved baseline remains immutable; it is not deleted or rolled back by the source-record transaction.
8. Release the lock in `finally`.

No email, notification, or external integration is required for the core workflow. Notification dispatch is a later configurable action.

## 5. Migration and rollout plan

- Preflight all existing required tabs, headers, duplicate IDs, project references, and permission configuration.
- Produce a backup and a dry-run report before adding any new sheet or column.
- Add new sheets/headers only; never rewrite or reorder existing columns.
- Do not expose or deploy new APIs until their sheets and permissions are verified; the feature branch remains source-only until migration and runtime acceptance.
- Seed no default calendar, holiday list, approval chain, quality checklist, or organization policy. These require organization-owned values.
- Run mocked adapter tests and static checks first; live spreadsheet migration and Apps Script runtime acceptance remain separate deployment gates.

## 6. Current implementation boundary

The pure state/validation rules in `src/governance-contracts.js` and Apps Script endpoints in `Governance.gs` cover project meeting records and minutes, change-request creation and transitions, approval-stage recording, unified actions, document revision creation/approval, quality inspection requests and evidence-backed inspection results, NCR creation/transition, corrective/preventive quality actions with verification, and evidence-backed quantity acceptance. The Apps Script change-set adapter in `ChangeSet.gs` now applies approved scope/schedule/cost/resource/risk/document/quality source-record mutations through a lock-protected, journaled, compensating transaction. An Approved change request is not considered applied until its single change-set journal entry reaches Committed. Source/target baselines must be the latest consecutive approved snapshots at submission, approval, and execution; a second pending approved request or a new schedule baseline is blocked until the prior request commits or is reconciled. Document/quality creation and workflow decisions remain on their dedicated APIs; generic change sets reject those workflow fields. Known derived/workflow/financial fields are blocked; Main/Sub and risk Related_Main/Sub WBS references are project/parent validated. Delete preflight prevents WBS/Activity dependency orphans and EVM Actual Cost source loss, and generic document/quality deletion is restricted. Complete positive field allowlists, remaining foreign-key families and broader cross-module side-effect validation remain open. The migration has not been executed, and the automated adapter tests are source/mock checks only. Full approval-policy configuration, complete transmittal UX, quality checklist authoring, and complete record-level UI actions remain incomplete. No live records or tabs have been changed.


## 7. Earned Value Management source model

| Sheet | Primary key | Required integrity fields |
|---|---|---|
| `EVM_Cost_Baselines` | `Cost_Baseline_ID` | Project, sequential baseline revision, status, currency, BAC, time-phased periods JSON, SHA-256 definition hash, source change request, superseded baseline, approver and record revision |
| `EVM_Earned_Value_Evidence` | `EV_Evidence_ID` | Project, exact cost-baseline ID/revision, activity/WBS/accepted-quality source, control period/date, measurement method, EV amount/currency, approved document evidence, independent review state |
| `EVM_Actual_Costs` | `Actual_Cost_ID` | Project, exact cost-baseline ID/revision, cost date/period, category, AC amount/currency, optional unique Financial Monitoring source link, approved document evidence, independent review state |
| `EVM_Period_Controls` | `EVM_Control_ID` | Project, exact cost-baseline ID/revision, period dates/status date, currency/method, declared EV/AC counts and totals, independent completeness approval |
| `EVM_Period_Snapshots` | `EVM_Period_ID` | Project, exact cost-baseline ID/revision, period-end status date, cumulative PV/EV/AC, SPI/CPI/EAC/ETC/VAC, currency, source record IDs and calculation provenance |

The cost-baseline definition hash covers the project ID, revision, currency, BAC, exact time-phased period definition, source change request, superseded baseline ID, creator and creation timestamp. The approved baseline is re-hashed before use; a missing/mismatched hash, duplicate/gapped approved revision sequence, or corrupted period definition fails closed. Approval metadata and mutable record revision are intentionally excluded from the definition hash.

EV and AC are independent source ledgers. Every submitted source is bound to the exact approved cost-baseline ID and revision. EV may reference an accepted Quality Acceptance record, but accepted quality is not silently substituted for other progress methods. Actual Cost may reference a Financial Monitoring row for traceability, but aggregate Financial Monitoring actual spend is not copied into period AC. The optional source link is unique within a baseline revision.

A control period closes only after an independent approver reconciles all EV and AC rows for that exact baseline/period, verifies dates, currency, measurement method, review state, declared counts and totals. Rejected rows remain in the audit trail and are excluded from the approved calculation basis; unreviewed rows block close. Late entries into a closed period are blocked and require a controlled adjustment path.

Snapshots are cumulative-to-date at approved period-end status dates. PV is summed from the approved time-phased baseline; EV and AC are summed from approved and reconciled source rows. SPI/CPI and EAC/ETC/VAC are unavailable when their required denominators are zero or undefined. No daily/weekly PV curve is inferred from period-level planned values.


## 8. Revised execution hierarchy — additive schema foundation

The target hierarchy is **Project → Main WBS → Activity → Sub-Activity → Task**. Existing `Activities_Schedule` records remain the stable Activity-level records in the first additive migration step. `Sub_Activities` is keyed by `Sub_Activity_ID` and carries `Project_ID`, `Main_WBS_ID`, and `Activity_ID`; `Tasks` is keyed by `Task_ID` and carries `Project_ID`, `Main_WBS_ID`, `Activity_ID`, and `Sub_Activity_ID`. These parent keys are intentionally explicit to support project-ownership and hierarchy-consistency validation. Legacy `Sub_WBS` is optional for migration, is not an active hierarchy level, and its rows are not automatically converted, deleted, or overwritten. Before enabling child-level writes, APIs must validate all parent links within the same project, unique IDs/codes, parent sequence, and deletion/update references. Progress must roll up Task → Sub-Activity → Activity → Main WBS → Project without counting both a parent and its descendants as separate earned progress. Scheduling must define whether dependencies attach to Activity, Sub-Activity, or Task and ensure CPM consumes one non-duplicated leaf set. The first UI correction hides legacy Sub WBS management and places existing Activity rows directly under Main WBS; Sub-Activity and Task editors remain gated until their APIs and roll-up behavior are implemented.
