# WP-SI02 — Weekly Reporting, Procurement, Finance and Ancillary Field Contract Inventory
**Status:** Initial source-backed inventory; presentation exposure and snapshot scope findings require separate remediation review  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Scope:** Weekly_Reports (25), Procurement_Logistics (17), Financial_Monitoring (12), System_Settings (6), Audit_Logs (10), Escalations (11), Client_Presentations (13), PMO_Snapshots (13) — 107 fields

## 1. Weekly_Reports — 25 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Report_ID` | Text ID | Generated WKR sequence. | Essential |
| `Project_ID` | Text FK | Required; set from scoped API argument. | Essential relationship |
| `Reporting_Week` | Date/period key | At least Reporting_Week or Reporting_Period is required. | Essential reporting period |
| `Reporting_Period` | Text period label | Alternative to Reporting_Week; at least one must be supplied. | Essential reporting period |
| `Main_WBS_ID` | Text Module ID | Optional; if populated, server verifies it belongs to the same Project. | Operational relationship |
| `Ongoing_Activities` | Text narrative | Canonical write field; legacy fallback from Activities_Completed. | Operational / Compatibility |
| `Accomplishments` | Text narrative | Canonical write field; legacy fallback from Key_Accomplishments. | Operational / Compatibility |
| `Pending_Activities` | Text narrative | Canonical write field; legacy fallback from Pending_Tasks (not a physical header). | Operational / Compatibility |
| `Issues_Encountered` | Text narrative | Canonical write field; fallback combines Major_Concerns and Risks_and_Issues. | Operational / Compatibility |
| `Mitigation_Measures` | Text narrative | Canonical write field. | Operational |
| `Next_Steps` | Text narrative | Canonical write field; legacy fallback from Planned_Activities. | Operational / Compatibility |
| `Responsible_Team_Lead` | Text / person | Defaults to Project_Manager, else authenticated actor name. | Operational identity reference |
| `Overall_Planned_Progress` | Number / percent snapshot | Defaults to current Project Overall_Planned_Progress when omitted; report snapshot only. | Historical snapshot |
| `Overall_Actual_Progress` | Number / percent snapshot | Defaults to current Project Overall_Actual_Progress when omitted; report snapshot only. | Historical snapshot |
| `Management_Support_Required` | Text narrative | Legacy read alias in normalizer; not a physical header in schema v2. | Compatibility |
| `Remarks` | Text | Optional. | Operational |
| `Project_Status` | Text / status snapshot | Set from current Project status when available; otherwise payload fallback. | Historical snapshot |
| `Key_Accomplishments` | Text narrative | Legacy read alias for Accomplishments; current writer does not populate it. | Compatibility |
| `Activities_Completed` | Text narrative | Legacy read alias for Ongoing_Activities; current writer does not populate it. | Compatibility |
| `Planned_Activities` | Text narrative | Legacy read alias for Next_Steps; current writer does not populate it. | Compatibility |
| `Major_Concerns` | Text narrative | Legacy read alias merged into Issues_Encountered. | Compatibility |
| `Risks_and_Issues` | Text narrative | Legacy read alias merged into Issues_Encountered. | Compatibility |
| `Management_Attention_Required` | Text narrative | Canonical write field; read fallback also checks Management_Support_Required and Management_Support_Needed. | Operational / Compatibility |
| `Submitted_By` | Text / actor display | Server-set as authenticated full name and email. | Historical metadata |
| `Submission_Date` | Timestamp | Server-set on each create/update. | Historical metadata |

### Weekly_Reports source contract findings

- Weekly Reports store point-in-time progress snapshots and narrative evidence. They do not update `Projects.Overall_Planned_Progress` or `Projects.Overall_Actual_Progress`.
- The current writer populates canonical narrative fields and does not rewrite legacy alias columns. `normalizeWeeklyReportRecord_` reads historical aliases into canonical response fields.
- `Management_Attention_Required` is the physical canonical header; `Management_Support_Required` and `Management_Support_Needed` are read aliases, not schema-v2 columns.
- `Main_WBS_ID` is optional but, when populated, must resolve to a Module in the same Project. Weekly Reports do not have a Sub_WBS_ID field.
- `Overall_Planned_Progress` and `Overall_Actual_Progress` are converted to numbers but are not clamped to 0–100 in the server writer; direct API/import range validation remains an open check.
- Create/update writes an audit record. Delete physically removes the row after capturing a before-image in Audit_Logs; there is no Is_Archived field.
- Weekly Reports are exposed only when the caller also has Weekly_Reports.view; the shared Progress endpoint independently scopes Team Member Progress_Updates to the submitter.

## 2. Procurement_Logistics — 17 fields

| Field | Type / shape | Current source contract | Preliminary classification |
|---|---|---|---|
| `Procurement_ID` | Text ID | Exact identity; generated PRC sequence using available physical identity. | Essential |
| `Project_ID` | Text FK | Exact; project ownership enforced. | Essential relationship |
| `Related_Main_WBS_ID` | Text Module ID | Legacy candidate equivalent to canonical Main_WBS_ID; read compatibility only until all consumers confirm equivalence. | Compatibility / Uncertain relationship |
| `Related_Sub_WBS_ID` | Text Activity ID | Legacy-only field; no canonical Sub_WBS mapping approved. | Compatibility |
| `Item_Description` | Text | Exact canonical field; required by server. | Essential |
| `Item_Category` | Text | Legacy-only; preserved on update. | Compatibility / Operational |
| `Supplier_Or_Vendor` | Text | Partial equivalent to canonical Vendor_Or_Carrier; fallback read, preserve distinction from carrier. | Compatibility |
| `Purchase_Order_Number` | Text | Partial equivalent to canonical PO_Or_Reference; fallback read. | Compatibility |
| `Required_Quantity` | Number | Distinct staged quantity; no mapping to one canonical Quantity. | Operational |
| `Ordered_Quantity` | Number | Distinct staged quantity; no aggregation or default selection. | Operational |
| `Delivered_Quantity` | Number | Distinct staged quantity; no aggregation or default selection. | Operational |
| `Outstanding_Quantity` | Number | Distinct legacy quantity; not silently derived from the other stage quantities. | Operational / Uncertain calculation |
| `Manufacturing_Status` | Text / status | Distinct from logistics/delivery status; not mapped to canonical Delivery_Status. | Operational |
| `Expected_Delivery_Date` | Date | Exact canonical field. | Operational schedule |
| `Actual_Delivery_Date` | Date | Legacy-only; preserved on update. | Compatibility / Historical |
| `Logistics_Status` | Text / status | Distinct from Manufacturing_Status; no approved equivalence to Delivery_Status. | Operational |
| `Remarks` | Text | Exact canonical field. | Operational |

### Procurement source contract findings

- The Phase 10 adapter detects actual headers, normalizes approved read aliases, maps writes only to semantically approved physical destinations, and fails closed for unsupported nonblank canonical fields.
- The supplied sample is a legacy-only schema for full Procurement form writes: quantity stages are not collapsed; Unit_Cost/Total_Cost have no physical equivalent; Manufacturing_Status and Logistics_Status remain distinct. The UI disables full create/edit when the actual schema compatibility report says the full form cannot be safely persisted.
- Main_WBS_ID to Related_Main_WBS_ID remains a candidate equivalence and is not silently treated as final. Related_Sub_WBS_ID remains legacy-only.
- No header append, ID backfill, quantity aggregation or status rewrite is authorized.

## 3. Financial_Monitoring — 12 fields

| Field | Type / shape | Current source contract | Preliminary classification |
|---|---|---|---|
| `Financial_Record_ID` | Text ID | Legacy physical identity; normalized to API Financial_ID and used for update/delete when canonical Financial_ID is absent. | Essential / Compatibility identity |
| `Project_ID` | Text FK | Exact; project ownership enforced. | Essential relationship |
| `Budget_Category` | Text | Legacy fallback for canonical Cost_Category. | Compatibility / Operational |
| `Approved_Budget` | Number / currency amount | Legacy fallback for canonical Budget_Amount; zero is distinct from missing. | Compatibility / Operational |
| `Actual_Expenditure` | Number / currency amount | Legacy fallback for canonical Actual_Spend; zero is distinct from missing. | Compatibility / Operational |
| `Committed_Cost` | Number / currency amount | Legacy fallback for canonical Committed_Amount; no procurement-derived substitution. | Compatibility / Operational |
| `Remaining_Budget` | Number / currency amount | Legacy-only; preserved for existing report consumers. | Compatibility / Derived candidate |
| `Forecast_Cost` | Number / currency amount | Legacy-only; preserved. | Compatibility / Operational |
| `Cost_Variance` | Number / currency amount | Legacy-only; preserved. | Compatibility / Derived candidate |
| `Payment_Milestone` | Text | Legacy-only; not a substitute for Main_WBS_ID or Line_Item_Description. | Compatibility |
| `Payment_Status` | Text / payment workflow | Not equivalent to canonical Financial_Status. | Operational / Compatibility |
| `Remarks` | Text | Exact canonical field. | Operational |

### Financial source contract findings

- `Financial_Record_ID` is the sample's physical identity. The adapter normalizes it to API `Financial_ID`, retains the physical key and rejects duplicate/conflicting identity values.
- Approved aliases are Cost_Category↔Budget_Category, Budget_Amount↔Approved_Budget, Actual_Spend↔Actual_Expenditure and Committed_Amount↔Committed_Cost. Conflicting populated values are reported and block mutation.
- Payment_Status is not Financial_Status; Payment_Milestone is not a WBS or line-item description. Remaining_Budget, Forecast_Cost and Cost_Variance remain legacy-only.
- Committed-cost aggregation is Financial-only and fails closed when the physical field is absent, invalid or conflicted. Procurement quantities/costs are not substituted.
- No header append, identity rewrite, financial status mapping or historical data migration is authorized.

## 4. System_Settings — 6 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Setting_Key` | Text key | Bootstrap reader selects only the explicitly approved `enable_financial_module` key for browser exposure. | Essential configuration key |
| `Setting_Value` | Polymorphic value | Sample includes text and boolean types; only approved setting keys are exposed. | Operational configuration / Uncertain type |
| `Category` | Text | No current application writer identified in this source pass. | Configuration metadata |
| `Description` | Text | No current application writer identified in this source pass. | Configuration metadata |
| `Updated_At` | Timestamp | No current application writer identified in this source pass. | Historical metadata |
| `Updated_By` | Text / actor | No current application writer identified in this source pass. | Historical metadata |

Only one client-visible setting key is explicitly allowlisted in `apiGetBootstrapData`; the entire settings table is never serialized to the browser. No application write API was identified in the current source pass. Manual/external settings maintenance and per-key value typing remain Uncertain.

## 5. Audit_Logs — 10 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Audit_ID` | Text ID | Generated AUD sequence by `writeAuditLog_`. | Essential |
| `Timestamp` | Timestamp | Server-set at audit write. | Historical metadata |
| `User_Email` | Text / actor identity | Actor email from context, active user fallback or `unknown`. | Historical identity |
| `User_Name` | Text / actor identity | Actor full name or email fallback. | Historical identity |
| `Action` | Text / event key | Event name supplied by mutation caller. | Historical event |
| `Module_Name` | Text / module key | Module label supplied by caller. | Historical event |
| `Record_ID` | Text identity | Target record ID supplied by caller; a few ancillary callers currently pass Project_ID instead of the actual row ID. | Historical relationship / Uncertain caller parity |
| `Previous_Value` | JSON text | JSON.stringify of supplied before-image; blank for create. | Historical snapshot |
| `Updated_Value` | JSON text | JSON.stringify of supplied after-image; blank for delete. | Historical snapshot |
| `Reason_For_Change` | Text | Caller-supplied reason. | Historical context |

### Audit_Logs source contract findings

- `writeAuditLog_` appends an AUD record with before/after JSON snapshots. It is used for WBS, user, Progress Log, Project Controls, Procurement/Financial, workload, escalation and snapshot mutations.
- Previous_Value/Updated_Value are full serialized records supplied by each caller; no general field-redaction layer is present in this writer. Audit_Logs is restricted to Administrator by the role-page policy; retention, redaction and export boundaries remain to be reviewed.
- Historical audit JSON retains old field names even when the current schema/API no longer uses them; this is why `Task.Sub_Sub_WBS_ID` remains a historical compatibility field.
- The Escalation upsert and PMO snapshot capture callers currently use Project_ID as the Audit_Logs Record_ID rather than Escalation_ID/Snapshot_ID. Client Presentation generation currently appends a deck row without calling writeAuditLog_.
- Audit_Logs is append-oriented; no ordinary UI edit/delete path was identified. Some mutation paths write audit after the primary mutation and have dedicated recovery; do not assume all table mutations are atomic with their audit.

## 6. Escalations — 11 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Escalation_ID` | Text ID | Generated timestamp + random suffix; no explicit duplicate preflight. | Essential |
| `Project_ID` | Text Project ID / scope | Project ID or `PORTFOLIO` when no project is selected. | Essential relationship / scope |
| `Source_Type` | Text / category | Defaults MANUAL; generated candidates include BUDGET, RESOURCE and SCHEDULE. No server enum enforcement. | Operational |
| `Severity` | Text / severity | Defaults HIGH; generated candidates include CRITICAL, HIGH and MEDIUM. No server enum enforcement. | Operational |
| `Title` | Text | Required by server. | Essential |
| `Owner_Email` | Text / email | Defaults to actor email; no email-format validation. | Operational identity |
| `Status` | Text / workflow | Defaults OPEN; counts treat only RESOLVED as closed. No server enum enforcement. | Operational workflow |
| `Notes` | Text | Optional. | Operational |
| `Created_By` | Text / actor | Server-set; preserved on update. | Historical metadata |
| `Created_At` | Timestamp | Server-set; preserved on update. | Historical metadata |
| `Updated_At` | Timestamp | Server-set on create/update. | Historical metadata |

Escalations is optional/lazy-created. The reader catches sheet errors and returns an empty list, which can mask schema failures. Existing sheet headers are not reconciled; the helper only creates headers for a missing or empty sheet. The upsert requires a privileged management role and Projects.edit; it writes an audit record but currently supplies Project_ID as the Audit_Logs Record_ID rather than Escalation_ID.

## 7. Client_Presentations — 13 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Deck_ID` | Text ID | Generated from timestamp to seconds; no explicit uniqueness preflight. | Essential |
| `Project_ID` | Text FK | Required; project-scoped generation. | Essential relationship |
| `Deck_Title` | Text | Generated from config/AI/default title; max 200 characters. | Operational |
| `Focus_Scope` | Controlled text | OVERALL, WBS, PERMITTING, MILESTONES_DELIVERABLES or CUSTOM. | Operational configuration |
| `Selected_WBS_JSON` | JSON text | Serialized selected WBS IDs; maximum 200 IDs accepted. | Operational selection snapshot |
| `Audience_Tone` | Text | Defaults Executive Steering Committee. | Operational generation setting |
| `Custom_Prompt` | Text | Maximum 4,000 characters. | Operational generation input |
| `Deck_JSON` | JSON text | Full generated deck payload; current payload includes rawMetrics/factPacket and slide speakerNotes. | Historical external-disclosure snapshot / Security-sensitive |
| `Share_Token` | 32-hex bearer token | UUID without dashes, stored as raw token and used for public read. | Security credential |
| `Created_By` | Text / actor | Set to authenticated actor email. | Historical metadata |
| `Created_At` | Timestamp | Server-set on creation. | Historical metadata |
| `Updated_At` | Timestamp | Server-set on creation; no ordinary update path identified. | Historical metadata |
| `Status` | Text / publish state | New row writes PUBLISHED; public reader currently treats blank status as PUBLISHED. ARCHIVED revokes the public token. | Operational lifecycle / Uncertain default |

### Client presentation exposure findings

- Generation requires a privileged management role, Projects.edit, explicit `Client_Presentation_Export.export`, and view permission for every selected source module. The public token route is an intentional bearer-token exception.
- **The stored Deck_JSON currently includes `rawMetrics: factPacket`.** `apiGetPublishedClientDeckByToken` returns the entire parsed Deck_JSON to anyone with the token, so the raw fact packet is exposed through the public API even if the presentation renderer does not visibly display it.
- **Presentation.html currently exposes slide speakerNotes through a public “Presenter notes” toggle.** This is not restricted to the deck creator; anyone with the public token can reveal them.
- The public reader accepts a matching token when `Status` is blank because it defaults blank to PUBLISHED. This is fail-open; only an explicit PUBLISHED state should be treated as published unless a separate legacy policy is approved.
- No expiry/revocation timestamp exists in the 13-field schema; current revocation is via Status. The Share_Token is stored in the sheet as the raw bearer token.
- Generation appends a row but does not currently call `writeAuditLog_`. The Client_Presentations sheet helper creates headers only when the sheet is absent; it does not verify/reconcile the ordered headers of an existing sheet, while deck rows are appended positionally.
- These are source-level exposure and integrity findings. No deck was generated or publicly accessed during WP-SI02.

## 8. PMO_Snapshots — 13 fields

| Field | Type / shape | Current source behavior | Preliminary classification |
|---|---|---|---|
| `Snapshot_ID` | Text ID | Timestamp + random suffix. | Essential |
| `Project_ID` | Text Project ID / scope | Project ID or PORTFOLIO when no project is selected. | Essential relationship / scope |
| `Label` | Text | Defaults to a timestamped Snapshot label. | Historical label |
| `Captured_By` | Text / actor | Authenticated actor email. | Historical metadata |
| `Captured_At` | Timestamp | Server-set ISO timestamp. | Historical metadata |
| `Total_Budget` | Number / currency | Point-in-time metric from authorized executive data. | Historical snapshot |
| `Total_Committed` | Number / currency or null | Null when committed amount is unavailable. | Historical snapshot |
| `Total_Actual` | Number / currency | Point-in-time actual expenditure. | Historical snapshot |
| `Budget_Variance` | Number / currency | Snapshot budget less actual. | Derived historical snapshot |
| `Open_Escalations` | Number | Snapshot count. | Derived historical snapshot |
| `Overdue_Items` | Number | Snapshot count. | Derived historical snapshot |
| `High_Alerts` | Number | Snapshot count. | Derived historical snapshot |
| `Notes` | Text | Optional. | Historical note |

### PMO_Snapshots source contract findings

- PMO_Snapshots is optional/lazy-created. Capture validates source-module permissions through the executive dashboard, alert, schedule-risk and escalation data paths before appending.
- Project-scoped metrics must resolve the exact authorized Project row; the source explicitly prevents a missing project from falling back to portfolio totals.
- A portfolio snapshot stores Project_ID = PORTFOLIO. The snapshot read filter currently returns blank/PORTFOLIO snapshot rows unconditionally after the current metrics permission checks, rather than filtering them to global viewers only. This requires an explicit assignment-scope review; do not assume Portfolio.view alone authorizes all-project aggregates.
- The snapshot row is append-only in the current source. Its audit call currently uses Project_ID as Record_ID rather than Snapshot_ID.
- The helper creates headers only for a missing/empty sheet and does not reconcile an existing header mismatch. The schema has no explicit snapshot schema-version or captured-project-scope field.

## 9. Confirmed findings and remediation boundary

1. **Client presentation public data exposure:** Deck_JSON includes rawMetrics and public endpoint returns it; Presentation.html exposes speakerNotes to any bearer-token holder. This conflicts with the earlier approved presentation hardening boundary to keep raw metrics and presenter notes out of client output. Treat as a high-priority pre-release finding.
2. **Client presentation fail-open publication state:** blank Status is treated as PUBLISHED by public token lookup.
3. **Client presentation audit gap:** generation does not write an Audit_Logs record; Deck_ID timestamp-only uniqueness and positional append without existing-header verification also need review.
4. **PMO snapshot scope:** portfolio-level saved snapshots are returned without global-viewer filtering, subject to source permission gates; verify assignment scoping before any release.
5. **Escalation audit identity:** audit Record_ID is Project_ID, not Escalation_ID; Escalation_ID collision/enum validation and optional-tab header reconciliation remain open.
6. **PMO snapshot audit identity:** audit Record_ID is Project_ID, not Snapshot_ID; optional-tab header reconciliation remains open.
7. **System_Settings type:** Setting_Value is heterogeneous and only one key is browser-visible; no current app writer was identified.
8. **Audit log snapshots:** Previous_Value/Updated_Value serialize caller-supplied records without a general redaction layer; review sensitive-field allowlists and retention/export policy.
9. **Weekly report snapshots:** progress percentages are converted to numbers but not server-clamped; report snapshots remain distinct from Project progress.
10. **Procurement/Financial:** retain the SI-D01 no-guessing adapter contract; no unmapped quantity/status/identity fields are collapsed.

These findings are documented for prioritization after WP-SI02 inventory completion. No code fix, token revocation, sheet creation, migration, or public-deck operation was performed.

## 10. Validation status

- Header names/order: exact match to supplied sample for all eight tables (107 fields).
- Weekly report, Phase 10 adapter, System_Settings bootstrap, Audit_Logs writer, Escalations, PMO snapshot and Client Presentation source paths inspected.
- No credential/token/deck/sample row values were reproduced in this report.
- No application source, schema, workbook header, row, formula, snapshot or deck was changed/generated.
- No live Sheet, runtime/browser, identity/role, public token, external AI generation, migration, deployment, merge or paid service was used.

**Disposition:** Initial source-backed field contract is documented. WP-SI02 remains In Progress; high-priority Client Presentation exposure and PMO snapshot scope findings require a separate remediation decision after complete inventory and test design.

## 11. Superseding source verification — Client Presentation and PMO Snapshot scope (2026-12-19)

A fresh source and regression-test inspection supersedes several preliminary findings in Section 9:

### Client Presentations

- **Resolved at source level:** `sanitizeClientPresentationPayload_` recursively removes normalized `rawMetrics`, `speakerNotes` and `presenterNotes` keys. Generation sanitizes before persistence/return, and the public token endpoint sanitizes again when reading legacy stored decks.
- **Resolved at source level:** public lookup requires an explicit `Status = PUBLISHED` (case-insensitive); blank, DRAFT, PENDING and ARCHIVED states are rejected.
- **Resolved at source level:** current `Presentation.html` has no presenter-notes control or renderer.
- Evidence: `tests/client_presentation_public_sanitization.test.js` covers recursive sanitization, blank/non-published rejection, legacy deck sanitization, generation sanitization and absence of a notes UI.
- **Still open:** `ensureClientPresentationsSheet_` only writes headers when the sheet is absent; it does not validate an existing ordered header row before positional `appendRow`. `apiGenerateClientPresentation` does not write an Audit_Logs entry after append. Deck IDs are second-resolution timestamps, so concurrent same-second creation uniqueness should be evaluated. No deck was generated during this audit.

### PMO Snapshots

- **Resolved at source level:** `isPhase19SnapshotVisibleToContext_` returns PORTFOLIO/blank snapshots only to global viewers and project snapshots only when their Project_ID is in the caller's visible project set. Capture separately blocks portfolio-scope capture for non-global viewers.
- **Resolved at source level:** snapshot and escalation audit entries use their own row IDs (`Snapshot_ID` / `Escalation_ID`), not Project_ID.
- Evidence: `tests/pmo_snapshot_scope.test.js` covers assigned-project visibility, exclusion of portfolio snapshots for non-global viewers, global viewer behavior, capture guard and own-row audit IDs.
- **Still open:** `ensurePhase19Sheet_` header creation/reconciliation behavior and snapshot append/audit partial-failure handling need a source-level cross-consumer check; the current capture path appends before writing Audit_Logs. No snapshot was captured.

The earlier Section 9 bullets claiming rawMetrics/presenter notes are returned publicly, blank Status defaults to PUBLISHED, portfolio snapshots are returned unconditionally, and snapshot/escalation audit IDs use Project_ID are superseded and must not be repeated as current defects.

No source code, data, schema or presentation/snapshot record was changed. No live Sheet, runtime, browser, token, import, restore or production operation was performed.

