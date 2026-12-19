# WP-SI02 — Field Contract Coverage Matrix

**Status:** First-pass source-backed inventory complete; cross-consumer and relationship reconciliation in progress.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Schema manifest:** 28 tabs / 421 ordered fields.  
**Sample workbook:** 27 shared tabs / 408 headers; exact ordered-header comparison found zero mismatches. The optional `PMO_Snapshots` tab is absent from the sample. `Roles` and `Import_Export_History` are workbook-only and remain externally uncertain.

## 1. Coverage by inventory document

| Inventory document | Tabs covered | Field count |
|---|---|---:|
| `WP-SI02_PROJECT_MODULE_FIELD_CONTRACT.md` | Projects, Module | 54 |
| `WP-SI02_ACTIVITY_TASK_FIELD_CONTRACT.md` | Activity, Task | 62 |
| `WP-SI02_DEPENDENCY_PROGRESS_BASELINE_FIELD_CONTRACT.md` | Schedule_Dependencies, Progress_Updates, Project_Baselines | 33 |
| `WP-SI02_USER_AUTH_PERMISSION_FIELD_CONTRACT.md` | Users, Project_Assignments, Auth_Credentials, Auth_Sessions, Role_Permissions | 51 |
| `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md` | Milestones, Deliverables, Permits, Risks, Issues, Repository_Links, Approvals, Team_Workload | 114 |
| `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md` | Weekly_Reports, Procurement_Logistics, Financial_Monitoring, System_Settings, Audit_Logs, Escalations, Client_Presentations, PMO_Snapshots | 107 |
| **Total** | **28 / 28 manifest tabs** | **421 / 421 fields** |

The per-field inventories record physical field position/order, source-backed type/shape, requiredness/default/blank behavior where identifiable, principal writers/readers, calculation or relationship role, preliminary classification, and open compatibility/history questions. Unknown or externally dependent semantics remain explicitly uncertain.

## 2. Sample workbook reconciliation

- 27 shared tabs / 408 headers: exact ordered header names match the schema-v2 manifest; zero mismatches.
- Optional `PMO_Snapshots`: absent from the sample workbook; the application creates it lazily.
- `Roles` and `Import_Export_History`: workbook-only/externally uncertain; not added to the application manifest.
- Sample-only format anomalies:
  - `Projects.WBS_Hierarchy_Depth`: two populated cells are date-typed/date-formatted although source expects numeric depth.
  - `System_Settings.Setting_Value`: heterogeneous text/boolean values without a per-key type registry.
  - `Deliverables.Revision_Number`: mixed text/numeric values; UI treats the field as text, so values such as `Rev 0` must not be numerically coerced.
  - `Task.Sub_Sub_WBS_ID`: historical Audit_Logs JSON evidence exists despite no current literal source/test consumer outside the manifest.

## 3. Cross-table and compatibility findings to carry forward

1. **WBS hierarchy:** Project → Module → Activity → Task. A direct Module→Task link is valid when `Sub_WBS_ID` is blank and the Main WBS is active and same-Project. A nonblank invalid Activity reference is an orphan, not a direct Task. Task `Is_Archived` blank is currently treated as active.
2. **Dependencies:** `Schedule_Dependencies` is canonical; Task predecessor fields are compatibility mirrors. Blank `Is_Active` is legacy-active. Activity predecessor metadata remains separately unresolved.
3. **Progress evidence:** `Progress_Updates` is evidence until separately approved application. Its target key combination depends on Activity-leaf, Task-under-Activity, or direct Module Task. Applying a log changes execution state and is separately audited.
4. **Baselines:** `Project_Baselines.Snapshot_JSON` is historical; it includes archived WBS rows and active dependencies, with no explicit schema-version marker. Do not rewrite historical snapshots.
5. **Project/user assignment:** `Users.Assigned_Project_IDs` is legacy compatibility; `Project_Assignments` is current scope. Paired role/status/timestamp fields have unresolved precedence; `Assignment_Status` and `Is_Active` both affect lifecycle.
6. **Project Controls:** generic save paths currently do not enforce all configured WBS references or UI required/enum/date/numeric rules. Risk Probability/Impact invalid values fall back to 3.
7. **Workload:** optional WBS references are not fully validated by save; per-row allocation above 100 is accepted and aggregate over-allocation is a warning.
8. **Weekly Reports:** canonical fields coexist with historical aliases; percentage snapshot bounds and external historical consumers require further verification.
9. **Procurement/Financial:** preserve the SI-D01 no-guessing mapping and fail-closed behavior; do not collapse unmapped identity, quantity, status or financial fields.
10. **Audit/ancillary:** Audit_Logs snapshots lack a general sensitive-field redaction layer; Escalation/Snapshot audit Record_ID currently uses Project_ID rather than the row's own ID; optional-tab existing-header reconciliation needs review.
11. **Client presentation:** public token output currently exposes rawMetrics through Deck_JSON and presenter notes; blank Status is treated as PUBLISHED. This is a high-priority pre-release source finding; do not generate or publish a deck during audit.
12. **PMO snapshots:** portfolio snapshot reads may expose PORTFOLIO/blank scope to viewers whose current permissions do not establish global assignment scope; verify before release.
13. **Legacy/uncertain fields:** `Projects.WBS_Hierarchy_Depth`, `Task.Actual_Duration`, `Task.Sub_Sub_WBS_ID`, `Users.Assigned_Project_IDs`, paired assignment fields, `System_Settings.Setting_Value`, workbook-only tabs and external/manual uses remain compatibility or uncertain until complete consumer evidence exists.

These are source-audit findings, not approved remediation decisions. Do not alter API behavior, enums, schema, header order, retention, lifecycle, permissions, or historical data as part of inventory work.

## 4. Next audit sequence

1. Reconcile all 421 fields against source writers/readers and the import/export/backup/restore paths, including dynamic registry configuration, alias normalization, JSON snapshots, report builders, client presentation, PMO Digest/Snapshot and manually consumed workbook-only tabs.
2. Build a relationship matrix for Project, Module, Activity, Task, Schedule_Dependencies, Progress_Updates, Project_Baselines, Project_Assignments, Project Controls, Team_Workload, Procurement, Financial, Weekly Reports, Escalations, Client Presentations and PMO Snapshots.
3. Record each unresolved item with source location, affected field(s), writer, reader, failure mode, severity rationale, compatibility/historical exposure, test evidence and proposed decision. Preserve `Uncertain` when external/manual evidence is unavailable.
4. Only after the cross-consumer audit, prepare a separate evidence-backed remediation decision package. No code or schema change is implied by this coverage matrix.

## 5. Validation boundary

- Source-level and supplied-sample workbook analysis only.
- No live Sheet, Apps Script runtime, browser, identity/role, import, restore, public token, external presentation, or production test.
- No source code, schema, headers, formulas, IDs, historical rows, permissions, or sample workbook data changed.
- No migration, template generation, deployment, merge, paid service, or destructive operation performed.

**Disposition:** First-pass field contract inventory is complete at 28/28 tabs and 421/421 fields. WP-SI02 remains In Progress pending the cross-consumer, relationship, import/export/restore and compatibility reconciliation gates.

## 6. Cross-consumer audit — first focused pass (2026-12-19)

### Project Controls / Team_Workload

Source reinspection confirms that the seven generic Project Controls registries and Team_Workload share several unresolved integrity risks:

- WBS parent columns are declared in registry configuration but not enforced by generic save.
- Generic save copies caller-supplied fields without a server-owned field allowlist; UI form field lists do not constrain direct API callers.
- Save looks up existing record and checks ownership before permission authorization; delete authorizes first.
- Generic create/update/delete do not use the Phase 10-style lock/compensation path; delete happens before audit write.
- Required fields, enums, date/numeric bounds and status semantics are not comprehensively validated server-side; invalid Risk Probability/Impact falls back to 3.
- Team_Workload allocation accepts values above 100 and lacks finite/integer/date-order/status validation.
- Registry and Team_Workload table renderers interpolate data fields into HTML without consistent text encoding; Repository URL is inserted directly into href. Treat as static untrusted-data sinks requiring security review.
- No dedicated Project Controls or Team_Workload regression test file exists in the current test inventory.

See the appended source audit in `WP-SI02_PROJECT_CONTROLS_WORKLOAD_FIELD_CONTRACT.md`. No remediation was implemented.

### Corrections to preliminary Client Presentation / PMO Snapshot findings

The following source-level controls were verified and have regression coverage:
- Client Presentation payload sanitizer recursively removes rawMetrics and speaker/presenter notes; generation and public token read both sanitize.
- Public deck lookup rejects blank/non-PUBLISHED states; current Presentation.html has no presenter-notes UI.
- PMO Snapshot portfolio/blank records are restricted to global viewers; project snapshots are filtered by visible Project_ID.
- Snapshot and Escalation audit records use their own IDs.

The remaining Client Presentation risks are existing-header validation before positional append, missing generation Audit_Logs entry, and second-resolution Deck_ID collision risk. Snapshot header reconciliation and append/audit partial-failure behavior remain to be traced. See the superseding section in `WP-SI02_REPORTING_FINANCIAL_ANCILLARY_FIELD_CONTRACT.md`.

## 7. Import / export / backup / restore audit — first pass (2026-12-19)

See `WP-SI02_IMPORT_EXPORT_BACKUP_RESTORE_AUDIT.md`.

Key source findings:
- Import is 25 configured core tabs only; 3 optional ancillary and 2 workbook-only tabs are excluded.
- Preflight validates exact ordered headers and selected relationships but is not a complete per-field validator. Progress_Updates target tuple, Project Controls/Team_Workload semantics, assignment pairs, field types/enums/ranges and Phase 10 identity conflicts are not fully checked.
- Import is sequential/non-atomic; it backs up first, journals each table and returns a DO NOT RETRY uncertain state after mutation failure, but does not auto-restore.
- Full spreadsheet backup is not matched by a full restore path; importer leaves optional ancillary and workbook-only tabs untouched.
- Start Fresh clears 19 configured operational tabs but leaves optional ancillary tabs untouched and lacks per-table partial-failure journaling/recovery.
- Scoped CSV export formula-escapes cells; Phase 10 reconciliation export is metadata-only. A helper can silently convert read errors into successful empty exports, and unknown dataset keys default to Projects.

CI at source checkpoint `a62e9a53c86ca9c516fc04cb565cb508cb3c85ad`: Consolidated Source Regression #11 223/223; Composite Permission #63 16/16. No live operation was performed.

## 8. Weekly Report / Digest / Snapshot cross-consumer audit — first pass

See `WP-SI02_WEEKLY_REPORT_DIGEST_SNAPSHOT_CONSUMER_AUDIT.md`.

- Weekly Report primary reader and Project Overview normalize legacy aliases; module report export reads raw rows. Server percentage bounds and mutation recovery remain incomplete.
- Progress & Weekly Reports endpoint returns WBS lookup rows without an explicit WBS_Schedule.view gate.
- Digest builder propagates source permission denials, but direct email dispatch accepts caller-supplied text without source-module revalidation; send precedes audit. Trigger config/send recovery and audit gaps remain.
- PMO Snapshot scope/own-ID audit behavior is verified, but header reconciliation, silent read-error-to-empty behavior, append/audit recovery and idempotency remain open.
- Escalation optional-tab header/recovery behavior needs the same review.

## 9. Complete first-pass relationship matrix

Created `WP-SI02_RELATIONSHIP_MATRIX.md` for all 28 manifest tabs. It records primary identity, Project/User/WBS/Task relations, optional and polymorphic references, current source enforcement, import parity, report/export/snapshot consumers and unresolved compatibility rules.

The matrix explicitly preserves direct Module→Task, canonical Task dependency relations, three Progress_Updates target modes, legacy User assignment fallback, paired Project_Assignments fields, free-text employee/person identity, SI-D01 Procurement/Financial no-guessing rules, immutable embedded baseline snapshots, polymorphic Audit_Logs Record_ID, and explicit PORTFOLIO scope for Escalations/PMO_Snapshots.

This is source-observed first-pass coverage only. External/manual workbook consumers and full writer/reader parity remain open.

## 10. Portfolio / Schedule Risk consumer findings

See `WP-SI02_PORTFOLIO_REPORT_SCHEDULE_RISK_CONSUMER_AUDIT.md`.

- Project Overview and Portfolio use current schema-v2 status/date names and source permission gates.
- Schedule Risk reads date/status names that do not match current Activity, Milestones, Deliverables and Permits contracts; it reads Activity but not Task. It can miss actual forecast/baseline dates and Task-level deadlines.
- Alert Thresholds uses Delivery_Status for open procurement while current Procurement fields keep Manufacturing_Status and Logistics_Status distinct; do not infer equivalence.
- Phase 11/14/15/18/19/12 safe readers swallow source/schema errors as empty arrays, allowing successful “zero alerts/risks/snapshots” responses on unavailable data.
- No dedicated Schedule Risk field mapping, Task coverage or safe-reader error-state regression test exists.

## 11. Consolidated defect register

Created `WP-SI02_DEFECT_TO_FIELD_CONSUMER_REGISTER.md`. It maps 20 provisional findings to affected fields/tables, writer/reader consumers, priority, evidence, proposed decisions and test gaps. It distinguishes confirmed source defects from policy/compatibility uncertainties and records controls already verified plus superseded preliminary findings.

This register is the starting point for the separate remediation decision package; it does not authorize code/schema changes.

