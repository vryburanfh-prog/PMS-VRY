# WP-MDB05 — Identity, Reference and History Preservation

**Status:** Design baseline — In Progress

## 1. Identity rules

- Preserve every existing Project_ID and source primary-key value exactly. Shared-workbook uniqueness does not justify ID regeneration after separation.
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

Offline inspection of the Library artifact CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx found two duplicated Audit_ID values in Audit_Logs: one duplicate pair contains identical row values and one pair contains conflicting row values. Both groups remain preserved; no deduplication or row repair was performed. A conflicting duplicate primary key is a central audit identity blocker until a controlled disposition is approved.

The same sample contains 20 Progress_Updates rows. Fourteen nonblank Activity_ID references resolve to Task primary keys in a different Project_ID than the progress row. The source Code.gs import preflight maps Activity_ID to Task.Activity_ID and validates project ownership, so these are confirmed cross-project reference exceptions against the source contract. Two progress rows have blank Activity_ID. The intended target of those rows must be determined from their complete record context and approved semantics. Do not change either ID or Project_ID by inference.

Other sampled relationship checks described in the migration matrix passed within their tested scope. All these observations are provisional to the dated static Excel copy; they do not prove the live workbook is unchanged or that the sample is the final migration source. Record the anomalies in the future Migration_ID exception ledger, retain source rows, and do not activate affected migrated records until resolved.
