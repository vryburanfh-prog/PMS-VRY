# WP-MDB05 — Reconciliation, Rollback and Rehearsal Plan

**Status:** Design baseline — In Progress  
**Execution:** No data movement or rehearsal authorized/performed.

## 1. Run control envelope

A future run must bind Migration_ID, mapping/manifest version, exact source workbook identity/schema hash/snapshot timestamp, CENTRAL and per-project PROJECT target identities, MDB04 manifest hashes and registry binding, actor/approval reference, time window, journal correlation and control-total reports. Changed source snapshot, mapping or target binding is not an invisible continuation.

## 2. Future execution sequence — separately authorized

1. Obtain written execution authorization naming environment, project set, source/target IDs, allowed tables, snapshot/freeze window, operators and rollback authority.
2. Verify immutable source-retention backup and read-only snapshot; record identity, schema hash and source control totals.
3. Verify CENTRAL and every PROJECT target role manifest, binding metadata, lifecycle and access. Never use the full V8 template builder.
4. Freeze source writes for the approved window, or use an explicitly designed delta-capture method. Do not assume an atomic multi-tab Sheets snapshot.
5. Extract to isolated staging without source mutation. Assign deterministic per-table/project batch manifests and checksums.
6. Validate ownership, key uniqueness, references, data types, unknown fields and exception policy before target writes.
7. Load CENTRAL and each PROJECT row set with stable Migration_ID and batch identity. Record journal intent and verified completion; retries reconcile exact keys/checksums.
8. Independently read back target data; recompute totals, key sets, checksums, references and history chains.
9. Account for every source row as CENTRAL, one PROJECT, source-only retained or quarantined.
10. Produce per-project reconciliation reports and resolve activation-blocking exceptions.
11. Obtain explicit go/no-go before registry activation or routing change.
12. Retain source read-only through the approved observation period. No source deletion or retirement is implied.

## 3. Measurable control totals

Per table/project and CENTRAL scope calculate source rows, non-empty/blank/duplicate keys, eligible rows, migrated rows, quarantined rows by code, source-only retained rows, target rows/keys, key-set equality, per-record checksum equality, reference resolution, history-chain integrity and mixed-scope counts.

Mandatory assertions:
- source_rows = migrated_rows + source_only_retained_rows + quarantined_rows, with mutually exclusive dispositions.
- eligible_rows = migrated_rows + eligible_quarantined_rows.
- migrated_source_keys = target_keys (exact set equality, not count-only).
- required tables have zero blank or duplicate target keys.
- project-local cross-project references = 0.
- unaccounted_source_rows = 0.
- each business record has exactly one authoritative target.

A row-count match without key-set equality and reference validation is insufficient.

## 4. Idempotency and uncertain outcomes

Stable batch key: Migration_ID + database role + Project_ID (for PROJECT) + source table + batch sequence. Fingerprint covers source snapshot, ordered keys, mapping version and normalized payload checksum. Same key/same fingerprint replays only after read-back reconciliation; same key/different fingerprint is rejected. Timeout/lost acknowledgement is UNKNOWN until exact target keys/checksums and journal evidence are inspected. Never blindly append. Migration must not trigger email, digest dispatch, publication or other external side effects.

## 5. Rollback and recovery boundaries

Rollback is not an assumed cross-spreadsheet transaction. Preserve source and do not delete it.

**Before routing/cutover:** stop, journal paused/failed/unknown with evidence, leave source authoritative, preserve partial target rows for controlled reconciliation. No automatic cleanup.

**After routing but before target writes are accepted:** freeze affected writes. Restore routing to the last verified source/registry state only if no target-only business writes occurred and the separate recovery approval is obtained. Re-verify binding and source state.

**After target-only writes exist:** do not simply switch back to the old source. Freeze affected operations and reconcile every target-only write. Recover forward or perform a separately designed and approved reverse-delta procedure; account for key, actor, time and event lineage. A restore or reverse migration is itself a separately journaled operation.

## 6. Future rehearsal scenarios — MDB08 / separate authorization

Use disposable non-production copies and synthetic or explicitly approved sanitized data. Rehearse clean partitioning; duplicate/blank IDs; orphan/cross-project references; mixed-scope rows; Team_Workload ownership; legacy audit attribution; weekly-report correction chains; baselines; presentation token compatibility without plaintext leakage; PENDING/UNKNOWN digest states without sending; timeout/lost acknowledgement/duplicate retry/fingerprint mismatch; partial project migration; interrupted cutover; rollback before/after target-only writes; schema/binding mismatch and inaccessible targets.

Record expected state, read-back, control totals, exception ledger and recovery decision for each scenario. Rehearsal does not authorize production migration.

## 7. Go/no-go gates

No execution until owner approves a separate migration execution plan and environment; source snapshot and verified retention backup are identified; schemas/hashes are exact; mappings and transformations frozen; ownership and identity anomalies dispositioned; thresholds approved; operator identity/access/window/recovery authority confirmed; rollback rehearsed in authorized non-production; and project-by-project acceptance plus explicit routing decision recorded.

Production migration, deployment, merge, source retirement and permission changes remain separate approvals.
