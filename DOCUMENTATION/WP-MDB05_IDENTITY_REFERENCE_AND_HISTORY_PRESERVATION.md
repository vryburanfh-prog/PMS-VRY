# WP-MDB05 — Identity, Reference and History Preservation

**Status:** Design baseline — In Progress

## 1. Identity rules

- Preserve every existing Project_ID and valid source primary-key value exactly. Shared-workbook uniqueness does not justify ID regeneration after separation. The one owner-authorized exception is the sample date-typed Approvals.Approval_ID: retain the exact original typed value in source evidence and assign a deterministic APR-#### target key under the approved migration mapping; do not edit source.
- The stable cross-database record identity is Project_ID + Entity_Type + Record_ID. A PROJECT-local Record_ID is never globally meaningful without its project and entity type.
- Do not prepend Project_ID to legacy IDs or rewrite keys. New-record ID generation is a separate MDB07 implementation decision.
- Preserve Team_Workload.Assigned_Project_ID semantics; do not rename or rewrite it as Project_ID.
- Project_ID remains central-authoritative. A PROJECT database is accessed only through the accepted MDB03 context and MDB04 verified registry binding.

## 2. Relationship preservation

- Resolve every project-local reference only inside the same Project_ID database.
- Preserve Module → Activity → Task identifiers and parent fields, including legacy compatibility columns. No automatic re-parenting or hierarchy inference.
- Schedule dependency endpoints must both resolve in the same project; preserve direction and Dependency_ID.
- Weekly_Reports.Corrects_Report_ID must resolve within the same project and preserve correction/void/recovery chronology.
- Progress, controls, procurement, financial and approval references must resolve against the same project's records where required by source semantics.
- Portfolio Escalation_Project_Links remain central and resolve to central portfolio Escalations and Projects.
- Users, credentials, sessions, role policy and assignments remain central.
- Presentation payload is project-local; central publication index stores token hash and minimal routing metadata only. Raw Share_Token must not enter central storage or logs.

## 3. Audit and historical attribution

Legacy Audit_Logs has no Project_ID column. Preserve all original rows and fields centrally. Populate added project-aware fields only where reliable evidence proves attribution. Record_ID alone is insufficient. Otherwise leave new attribution fields unset and classify the row as LEGACY_UNATTRIBUTED in the exception ledger. Never fabricate Project_ID, Project_Database_ID, Event_ID or Operation_ID.

Do not convert historical audit rows into Project_Event_Outbox events. The outbox is for future committed mutations, not historical replay. Preserve Audit_ID, actor, action, old/new value representation and timestamp.

Preserve history-bearing records as first-class data: Progress_Updates, Project_Baselines snapshots, Weekly_Reports correction chains, PMO_Snapshots and PMO_Digest_Dispatches. Do not collapse to latest state, recalculate historical progress/financial values, resend notifications or discard superseded/voided records.

## 4. Exception ledger

Every exception records Migration_ID, source tab, source key/row locator, proven Project_ID if any, Entity_Type, field/reference, exception code, evidence, severity, proposed disposition, reviewer and approval. Do not log secrets or raw presentation tokens. Unresolved records remain in source and are excluded from target activation.

Minimum exception codes: MISSING_PROJECT_ID, UNKNOWN_PROJECT_ID, CONFLICTING_PROJECT_SCOPE, BLANK_PRIMARY_KEY, DUPLICATE_PRIMARY_KEY, ORPHAN_REFERENCE, CROSS_PROJECT_REFERENCE, AMBIGUOUS_LEGACY_AUDIT, MIXED_SCOPE_AMBIGUOUS, UNSUPPORTED_COLUMN_OR_VALUE, UNVERIFIED_PRESENTATION_TOKEN, UNKNOWN_DISPATCH_OUTCOME.

## 5. Verification assertions

For every migrated record verify exact key preservation and correct owner scope. Verify all declared references exist and satisfy same-project constraints. Compare source/target values using only approved deterministic normalization. Verify chronology and history-chain completeness. Verify no record has multiple authoritative targets. Every source row must be accounted for as CENTRAL, one PROJECT, source-only retained or quarantined with a reason. These are future rehearsal assertions, not tests performed here.


## 6. Provisional sample findings — 2026-12-25

Offline reinspection found two duplicate Audit_ID groups, and neither pair is exact: AUD-00008 rows differ by one second in Timestamp; AUD-00032 rows differ in Updated_Value JSON boolean representation (native false versus text FALSE). Preserve both rows without deduplication, normalization or ID rewrite. Both collide with the target Audit_ID uniqueness contract and require a controlled legacy-key disposition.

Fourteen approved Progress_Updates rows (LOG-0003–LOG-0015 and LOG-0018) belong to PRJ-BSCS but reference Task keys in PRJ-BFHB/PRJ-LFSCS, with conflicting Module/Activity parent chains. The source apiSaveProgressLogLocked_ logic validates same-project ownership and exact Task → Activity → Module parent chain. These rows remain historical evidence; do not transfer them to another project, apply them to foreign Tasks, or include them in active roll-up until disposition is approved.

Two blank Activity_ID rows have different semantics. LOG-0019 is a Rejected Activity-level log with a valid Sub_WBS_ID whose Activity has no active Tasks; the source permits this leaf-Activity mode. LOG-0020 is a Rejected Module-only row with no Sub_WBS_ID or Activity_ID; the current API rejects new Module-only Progress Logs. Preserve both without forcing a Task key or deleting historical evidence.

Approvals row 2 has a native Excel date value (2001-04-01) in Approval_ID, where the target primary-key contract expects an identifier. Its project and WBS references resolve in the sample, but the key's type/meaning must be resolved before loading. These observations are provisional to the static Excel copy, not live-source findings. Full row-level details are in WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md.


## 7. Owner-authorized Approval_ID mapping exception — 2026-12-25

The owner selected replacement-key handling for the sample date-typed Approvals primary key. Only the target migration row receives a new key, using the existing APR-#### contract and a full execution-snapshot next-unused key scan. Bind the key to Migration_ID + Source_Row_Identity; retain original date value/type and checksums in the restricted source mapping. A retry reuses the same key. The sample-derived APR-0001 candidate is not final until the full snapshot is scanned.
