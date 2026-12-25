# WP-MDB05 — Static Sample Profile and Exception Ledger

**Status:** Provisional sample evidence — not a live-source baseline  
**Artifact:** CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx  
**Format/size:** XLSX, 589,572 bytes  
**Inspection:** Offline, read-only; 2026-12-25  
**Authority status:** Owner-confirmed as a downloaded sample of the updated Google Sheets database and accepted static design reference; not confirmed as the exact live execution snapshot/cut-off.

## 1. Structural profile

| Measure | Observed |
|---|---:|
| Visible worksheets | 32 |
| V8 application worksheets | 30 |
| V8 application ordered header positions | 469 |
| Workbook-only legacy worksheets | 2 |
| Additional workbook-only header positions | 16 |
| Non-empty application data rows | 572 |
| Roles rows (source-only) | 6 |
| Import_Export_History rows (source-only) | 0 |
| Projects rows | 3 |
| Formula cells | 0 |
| Merged ranges | 0 |
| Protected worksheets | 0 |
| Worksheets with data validation | 2 |

These are properties of this static XLSX artifact only. Excel worksheet dimensions include formatted blank rows and are not data-row counts. The row counts below count only non-empty data rows after the header.

## 2. Non-empty data rows by source tab

| Source tab | Rows | Source primary key |
|---|---:|---|
| Users | 9 | User_ID |
| PMO_Snapshots | 0 | Snapshot_ID |
| Escalation_Project_Links | 0 | Link_ID |
| Escalations | 2 | Escalation_ID |
| Auth_Credentials | 3 | Credential_ID |
| Auth_Sessions | 8 | Session_ID |
| Client_Presentations | 3 | Deck_ID |
| Role_Permissions | 155 | Permission_ID |
| Project_Assignments | 15 | Assignment_ID |
| Audit_Logs | 138 | Audit_ID |
| System_Settings | 3 | Setting_Key |
| Projects | 3 | Project_ID |
| Module | 21 | Main_WBS_ID |
| Activity | 75 | Sub_WBS_ID |
| Task | 92 | Activity_ID |
| Schedule_Dependencies | 0 | Dependency_ID |
| Progress_Updates | 20 | Log_ID |
| Project_Baselines | 2 | Baseline_ID |
| Milestones | 1 | Milestone_ID |
| Deliverables | 3 | Deliverable_ID |
| Permits | 0 | Permit_ID |
| Risks | 0 | Risk_ID |
| Issues | 3 | Issue_ID |
| Repository_Links | 3 | Repository_ID |
| Weekly_Reports | 7 | Report_ID |
| Team_Workload | 5 | Assignment_ID |
| Approvals | 1 | Approval_ID |
| Procurement_Logistics | 0 | Procurement_ID |
| Financial_Monitoring | 0 | Financial_ID |
| PMO_Digest_Dispatches | 0 | Request_Key |
| **Total application rows** | **572** | |

The workbook contains three data-validation rules across Projects (two rules) and Schedule_Dependencies (one rule). The 30-tab primary-key map matches the source PMS_DATABASE_PRIMARY_KEY_COLUMNS_ contract in SOURCE_CODE/DatabaseIntegrityVerification.gs. In this sample, no blank primary-key values were found. The only duplicate-key groups were in Audit_Logs. One additional type anomaly was found in Approvals (Section 5).

## 3. Project distribution — selected project-owned records

| Table | PRJ-BSCS | PRJ-LFSCS | PRJ-BFHB | Total |
|---|---:|---:|---:|---:|
| Module | 10 | 8 | 3 | 21 |
| Activity | 55 | 8 | 12 | 75 |
| Task | 27 | 14 | 51 | 92 |
| Progress_Updates | 20 | 0 | 0 | 20 |
| Weekly_Reports | 7 | 0 | 0 | 7 |
| Team_Workload (Assigned_Project_ID) | 5 | 0 | 0 | 5 |
| Escalations (Scope_Type=PROJECT) | 2 | 0 | 0 | 2 |
| Project_Baselines | 2 | 0 | 0 | 2 |
| Milestones | 1 | 0 | 0 | 1 |
| Deliverables | 3 | 0 | 0 | 3 |
| Issues | 3 | 0 | 0 | 3 |
| Repository_Links | 2 | 1 | 0 | 3 |
| Approvals | 1 | 0 | 0 | 1 |
| Client_Presentations | 3 | 0 | 0 | 3 |

This sample is highly uneven: most project-control history belongs to PRJ-BSCS, while the three projects have WBS records. Empty PMO_Snapshots, Schedule_Dependencies, permits, risks, procurement, financial and digest tables do not establish that other authoritative sources or future records are empty.

## 4. Exception ledger

| Exception ID | Source locator | Finding | Severity / disposition |
|---|---|---|---|
| MDB05-EX-001 | Audit_Logs rows 9–10, Audit_ID AUD-00008 | Duplicate primary key. The rows match on action/module/record/payload/reason but timestamps differ by one second (10:57:50 and 10:57:51). They are not exact duplicates. | High — recommended: source-retain/quarantine both rows until an owner-approved legacy identity disposition exists. Do not deduplicate or regenerate Audit_ID; do not load into a target table that requires unique Audit_ID while unresolved. |
| MDB05-EX-002 | Audit_Logs rows 34–35, Audit_ID AUD-00032 | Duplicate primary key at the same timestamp. Updated_Value JSON differs in boolean representation (false versus string "FALSE"); exact row values differ. | High — recommended: source-retain/quarantine both rows until an owner-approved legacy identity disposition exists. Do not normalize away the difference or load into a unique-Audit_ID target while unresolved. |
| MDB05-EX-003 | Progress_Updates rows 4–16 and 19; Log_IDs LOG-0003–LOG-0015 and LOG-0018 | Fourteen rows have Project_ID PRJ-BSCS but Activity_ID points to Task records in PRJ-BFHB (13 rows) or PRJ-LFSCS (1 row). The source task's Module/Activity parent chain also conflicts with the progress row's Main_WBS_ID/Sub_WBS_ID. All fourteen sample records have Approval_Status=Approved. The normal apiSaveProgressLogLocked_ path checks same-project ownership and the exact parent chain. The inspected restore/import preflight progress-specific block resolves Activity_ID to a Task for measurement checks but does not visibly enforce the log's Project_ID or Main_WBS_ID/Sub_WBS_ID against that Task; do not rely on that preflight block as the migration integrity validator. | Critical — preserve approved history; never move to another project, rewrite IDs or apply/replay these logs to another project's Task. Keep affected records out of active progress roll-up until owner-approved evidence-backed disposition. |
| MDB05-EX-004 | Progress_Updates row 20; Log_ID LOG-0019 | Activity_ID is blank; Sub_WBS_ID ACT-075 and Main_WBS_ID MOD-009 belong to PRJ-BSCS. ACT-075 has no Task children in the sample. Current apiSaveProgressLogLocked_ permits Activity-only logs only when the Activity has no active Tasks. Status is Rejected. | No blocker by itself — if the source snapshot is confirmed, migrate unchanged as valid historical Activity-level scope; keep Activity_ID blank and do not force a Task ID. |
| MDB05-EX-005 | Progress_Updates row 21; Log_ID LOG-0020 | Both Sub_WBS_ID and Activity_ID are blank; only Main_WBS_ID is set. Status is Rejected. Current progress-log API rejects Module-only progress logs and directs Module-only progress to Update WBS Progress. | Medium — recommended: source-retain/quarantine from active Progress_Updates as invalid legacy scope; preserve exact rejected row and do not convert into a Task/Activity progress log or delete. |
| MDB05-EX-006 | Approvals row 2; Approval_ID | Primary key cell is a native Excel date value (2001-04-01), not a string identifier. Project_ID is PRJ-BSCS; Related_Main_WBS_ID MOD-001 and Related_Sub_WBS_ID ACT-030 resolve to the same project and parent chain. | Owner-authorized target key replacement — preserve the native date exactly in source retention; assign a deterministic next-unused APR-#### key only in the target migration map after full execution snapshot scan. APR-0001 is the static-sample candidate only. Do not stringify or change the source cell. |
| MDB05-EX-007 | Client_Presentations rows 2–4 | Three PUBLISHED decks in PRJ-BSCS have 32-character hexadecimal Share_Token values. Raw token values are intentionally not reproduced here. | Owner-directed SOURCE_ONLY_RETAINED — preserve all three original rows only in the verified restricted source-retention artifact. Do not migrate payloads, Deck_IDs, raw Share_Token values or hashes into active target databases. No token transition/index is required. Existing public links cease resolving after later decommission deployment. |
| MDB05-EX-008 | PMO_Snapshots | No rows in sample; the source-contract selector Project_ID=PORTFOLIO (CENTRAL) / canonical real Project_ID (PROJECT) cannot be empirically exercised. | Informational — selector is defined from MDB01; blank/unknown/conflicting Project_ID remains quarantined. |
| MDB05-EX-009 | Weekly_Reports rows 2–8 | Seven reports; Corrects_Report_ID is blank for all sample rows. | No blocker — if source snapshot is confirmed, migrate all seven rows unchanged; preserve the empty correction fields and do not infer that other sources have none. |

## 5. Primary-key and relationship scan

The 30-tab source primary-key map was applied to non-empty records. Results:
- 572 application rows examined.
- Zero blank primary-key values.
- Two duplicate primary-key groups, both in Audit_Logs.
- One primary-key type anomaly: Approvals.Approval_ID is a date-typed Excel value.
- No other duplicate/blank primary-key group was found in this static sample.

The Progress_Updates scope/reference findings are listed separately in EX-003 through EX-005. The Approvals WBS references resolve within PRJ-BSCS in this sample. The sampled Project_Assignments User_ID/Project_ID links, Activity→Module parents, Task→Activity→Module parent chains and Team_Workload Assigned_Project_ID/WBS references passed the checks performed. Additional target uniqueness checks found no duplicate Role_Permissions Role_Name + Module_Name pairs, Project_Assignments Project_ID + User_ID pairs, Auth_Sessions Token_Hash values, Project_Baselines Project_ID + Revision_Number pairs, or Client_Presentations Share_Token values in this sample. This is not a complete application-integrity proof.

## 6. Additional table-specific observations

- Escalations: both sample rows have Scope_Type=PROJECT and Project_ID=PRJ-BSCS. No portfolio-scope row is present to test central partitioning.
- System_Settings: three sample keys describe default currency, financial-module enablement and workweek days; they appear portfolio-wide in this sample.
- Auth_Sessions: all eight sample session rows have a Revoked_At timestamp. Preserve history; do not create or reactivate sessions.
- Client_Presentations: all three sample decks are PUBLISHED and carry 32-hex legacy token values. No token value is printed in this report.
- Project_Assignments: 15 rows across the three projects; preserve every assignment row and status.
- Weekly_Reports: seven rows in PRJ-BSCS; no correction reference is populated in this sample.
- PMO_Snapshots, Schedule_Dependencies, Escalation_Project_Links, Permits, Risks, Procurement_Logistics, Financial_Monitoring and PMO_Digest_Dispatches have zero rows in this sample. Empty sample tables are not a waiver of required target tabs or future record validation.

## 7. Evidence limits

This profile describes one static XLSX file only. It does not establish:
- That the file is the current or authoritative live source.
- Live Google Sheets row values, formula behavior, protections, named ranges, sharing or ACLs.
- Drive ownership, workbook access by Apps Script execution identity, concurrent-write consistency or source freeze capability.
- A verified immutable backup or retention copy.
- Actual target workbook bindings, role manifest hashes in live Sheets, migration runtime, browser behavior or rollback.
- That the sample exceptions are present in the live workbook today.

No workbook or source data was modified. No data was moved. No test, migration rehearsal, live Sheets/Drive operation, deployment, merge or cutover was performed.


## 8. Recommended sample-only row disposition

Subject to confirmation that this workbook is the authoritative migration snapshot, the conservative row treatment is:
- Migrate all valid unique-key records unchanged under the field-level mapping.
- Keep the four Audit_Logs rows in the two duplicate-key groups source-retained/quarantined until an owner-approved unique-identity representation is selected; do not drop one row from either pair.
- Keep the fourteen approved cross-project Progress_Updates rows source-retained/quarantined; do not let them update or roll up against foreign Tasks.
- Migrate LOG-0019 unchanged as valid Activity-only historical evidence.
- Keep LOG-0020 source-retained/quarantined as a rejected Module-only legacy scope; do not convert it.
- Keep the Approvals row source-retained/quarantined until Approval_ID's intended identifier is proven.
- Do not migrate the three Client_Presentations records. Retain the entire legacy tab/rows only in the verified restricted source-retention artifact under the owner's feature-retirement direction; do not hash or reproduce tokens.
- Migrate the seven Weekly_Reports rows unchanged; no correction chain exists in this sample.

This is a design recommendation, not a data movement instruction or an owner-approved exception disposition. No source row has been changed or moved.


## 9. JSON payload profile — 2026-12-25

Offline parsing of populated JSON-bearing fields found:
- Client_Presentations: all three non-empty Selected_WBS_JSON values and all three non-empty Deck_JSON values parse as JSON. Payload contents are not reproduced in this report.
- Audit_Logs: all 60 non-empty Previous_Value cells and all 120 non-empty Updated_Value cells parse as JSON. The duplicate AUD-00032 pair remains a value-level conflict because its Updated_Value uses different boolean representations (native false versus text FALSE), even though both payloads are syntactically parseable.
- Project_Baselines: two rows exist, but Snapshot_JSON is blank in both; no baseline JSON payload was available to validate in this sample.

These results establish syntax only for the sampled non-empty values; they do not establish semantic compatibility, canonicalization equivalence, payload completeness or live-source behavior. No token or presentation payload was printed.


## 10. Workbook data-validation detail — 2026-12-25

The three Excel data-validation rules are:
- Projects!T2:T500: list values Planning, Active, On Hold, Completed, Delayed, Archived (Project_Status).
- Projects!U2:U500: list values On Track, At Risk, Critical (Project_Health).
- Schedule_Dependencies!E2:E500: list values FS, SS, FF, SF (Dependency_Type).

These are Excel workbook validations only. They do not establish Google Sheets data validation, Apps Script server-side enum enforcement, named ranges, hidden/protected range behavior or deployed UI constraints. Do not use them as a replacement for the accepted source/API validation contract.


## 11. Import-preflight limitation for legacy Progress_Updates — 2026-12-25

Source review of SOURCE_CODE/Code.gs distinguishes two paths:
- apiSaveProgressLogLocked_ validates the selected Task's Project_ID and exact Task → Activity → Module parent chain before accepting a new progress log.
- The inspected restore/import preflight block resolves Progress_Updates.Activity_ID to a Task (or Sub_WBS_ID to an Activity) for progress-measurement checks, but the block does not visibly compare that target's Project_ID and parent chain with the Progress_Updates row. Legacy-method rows can bypass the measurement-specific check.

Therefore the fourteen approved cross-project sample rows must be caught by the MDB05 migration-specific row validator; existing restore/import preflight must not be assumed to catch them. This is a static source review, not a test run, and no source code was changed.


## 12. Owner-directed Client Presentation disposition — 2026-12-25

The owner has directed complete removal of the Client Presentation feature because the existing Client role provides PPCS access. This supersedes EX-007's former token/hash-index migration recommendation. All three observed rows remain SOURCE_ONLY_RETAINED in the restricted original/source-retention artifact; none are loaded to PROJECT V2 or CENTRAL V2, no hash index is created and raw token values remain undisclosed. The legacy source tab must be retained unchanged unless the owner separately approves destructive erasure. The Client system role is unaffected.


## 13. Owner explanation and migration treatment — 2026-12-25

The owner attributes the two duplicate Audit_ID groups and fourteen approved cross-project Progress_Updates references to manual deletion/edit activity in the database and states that backend programming should be working normally. This is an owner-reported explanation, not independent forensic evidence of the exact changes. These findings are not assigned as backend code defects. Do not repair source code, delete/deduplicate audit rows, rewrite IDs, reassign progress records, change WBS parents or replay approvals on the basis of this sample.

Preserve all four duplicate Audit_Logs rows and all fourteen approved cross-project Progress_Updates rows exactly. At authorized migration execution, verify whether each anomaly still exists in the exact source snapshot. Any remaining row that violates the active CENTRAL unique-Audit_ID rule or PROJECT same-project/WBS parent rule cannot be loaded into an invalid target relationship; retain/quarantine it with row identity/checksum and owner-visible exception disposition. No historical row is silently dropped.

## 14. Client Presentation owner-directed source-only retention — 2026-12-25

The owner has directed complete retirement of Client Presentation. The three PUBLISHED rows (including their payloads and raw Share_Token values) are not migrated or hashed. Their sole disposition is SOURCE_ONLY_RETAINED in the restricted verified source-retention artifact. The active target V9/V2 manifests have no Client_Presentations or Client_Presentation_Publications tables. This changes no Client role/PPCS access. Do not reproduce raw token values in reports. The current source workbook itself is not modified by this design direction.


## 15. Approval_ID owner-authorized mapping — 2026-12-25

The owner explicitly selected replacement-key migration for EX-006. The source date-typed cell is preserved unchanged in source retention. The target receives a deterministic APR-#### replacement bound to Migration_ID + Source_Row_Identity; the full execution snapshot scan determines the actual next-unused value. APR-0001 is only the candidate suggested by the one-row sample. A retry must reuse the same mapping, not allocate a second ID.
