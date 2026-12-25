# WP-MDB05 — Reconciliation, Rollback and Rehearsal Plan

**Status:** Design baseline — In Progress  
**Execution:** No data movement or rehearsal authorized/performed.

## 1. Run control envelope

A future run must bind Migration_ID, mapping/manifest version, exact source workbook identity/schema hash/snapshot timestamp, CENTRAL and per-project PROJECT target identities, the owner-directed V9 `PMS_CENTRAL_V2` / `PMS_PROJECT_V2` manifest hashes, MDB04 lifecycle/initializer-verifier contracts and registry binding, actor/approval reference, time window, journal correlation and control-total reports. V1 manifest hashes remain historical acceptance evidence only. Changed source snapshot, mapping or target binding is not an invisible continuation.

## 2. Future execution sequence — separately authorized

1. Obtain written execution authorization naming environment, project set, source/target IDs, allowed tables, snapshot/freeze window, operators and rollback authority.
2. Verify immutable source-retention backup and read-only snapshot; record identity, schema hash and source control totals.
3. Verify CENTRAL V2 and every PROJECT V2 target role manifest, binding metadata, lifecycle and access against the approved V9/V2 contracts. Use the MDB04 lifecycle and independent-verification pattern with the superseding V2 manifests; never use the full V8 template builder.
4. Use the owner-selected controlled write-freeze for the approved window. Pause application writes and coordinate a no-manual-edit window with every source editor/custodian. Record freeze start/end, authorized operators and confirmation that in-app and manual edits are stopped. Delta capture is not the default; it requires a separate evidenced and approved exception. Do not assume an atomic multi-tab Sheets snapshot.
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

Use disposable non-production copies and synthetic or explicitly approved sanitized data. Rehearse clean partitioning; duplicate/blank IDs; orphan/cross-project references; mixed-scope rows; Team_Workload ownership; legacy audit attribution; weekly-report correction chains; baselines; PPC_HEALTH_V1 threshold boundaries and false-green prevention; source-only retention of legacy Client_Presentations with assertions that no presentation payload/token/hash reaches active targets or logs; PENDING/UNKNOWN digest states without sending; timeout/lost acknowledgement/duplicate retry/fingerprint mismatch; partial project migration; interrupted cutover; rollback before/after target-only writes; schema/binding mismatch and inaccessible targets.

Record expected state, read-back, control totals, exception ledger and recovery decision for each scenario. Rehearsal does not authorize production migration.

## 7. Go/no-go gates

No execution until owner approves a separate migration execution plan and environment; source snapshot and verified retention backup are identified; schemas/hashes are exact; mappings and transformations frozen; ownership and identity anomalies dispositioned; thresholds approved; operator identity/access/window/recovery authority confirmed; rollback rehearsed in authorized non-production; and project-by-project acceptance plus explicit routing decision recorded.

Production migration, deployment, merge, source retirement and permission changes remain separate approvals.


## 8. Row-level reconciliation strengthening — 2026-12-25

### 8.1 Stable source-row identity

A primary key alone is not sufficient to account for duplicate-key source rows. Each extracted source row must receive a migration-evidence-only Source_Row_Identity derived from the immutable Source_Snapshot_ID, source tab name, physical source row locator and type-preserving source-row checksum. This locator is not a replacement business key and must never be written into an existing primary-key field. It distinguishes two source rows that share an Audit_ID and allows every row to receive exactly one disposition. Keep the row locator and checksum in the restricted migration manifest/exception ledger; do not expose secrets or raw presentation tokens.

### 8.2 Reconciliation by row disposition and key multiplicity

For each source table/scope, account for every non-empty source row exactly once as MIGRATED, SOURCE_ONLY_RETAINED or QUARANTINED. The three dispositions are mutually exclusive and exhaustive. A quarantined row remains in the verified source-retention artifact and exception ledger until its disposition is approved. A source row must never disappear merely because its primary key is duplicated or its foreign reference is invalid.

For rows with unique valid business keys, compare exact source-to-target key sets and per-record checksums. For duplicate-key source groups, compare row multiplicity and Source_Row_Identity, not a set of Audit_ID values; a set comparison would hide lost duplicates. Every MIGRATED row maps to one exact target role/project/tab/key and target checksum. Every SOURCE_ONLY_RETAINED or QUARANTINED row has a reason, source locator, checksum and approval/disposition state. Target unique-key constraints remain mandatory; unresolved duplicate keys cannot be loaded as if valid.

Required equations:
- source_nonempty_rows = migrated_rows + source_only_retained_rows + quarantined_rows.
- eligible_source_rows = migrated_rows + eligible_quarantined_rows (where eligible_quarantined_rows is explicitly defined as the subset of quarantined rows that otherwise satisfy ownership selection but fail a separate integrity gate).
- target_business_rows = migrated_rows for the same role/table/scope, excluding approved infrastructure rows created by the migration operation itself.
- unaccounted_source_rows = 0.
- migrated_source_row_identities = target_mapping_manifest_source_row_identities (exact multiplicity-aware equality).
- For each unique-key target table: target blank keys = 0 and target duplicate keys = 0.

### 8.3 Conditional activation impact of known sample exceptions

If the static sample findings are confirmed in the authoritative source snapshot, the fourteen approved cross-project Progress_Updates rows and the date-typed Approval_ID affect PRJ-BSCS, while both duplicate Audit_ID groups affect CENTRAL audit completeness. These are not reasons to rewrite the records. The legacy Client_Presentations rows are source-only retained under the owner's retirement decision; no token-hash index or public-link migration is created. Under the fail-closed design, affected project/central migration acceptance remains blocked until each target-invalid row is migrated validly or is explicitly source-retained/quarantined with its owner-visible impact and no false completeness/activation claim. No automatic partial activation state is invented by this plan.

The valid Activity-only LOG-0019 is not a blocker by itself. The rejected Module-only LOG-0020 is historical evidence and must not be converted into a new Activity/Task progress record.


## 9. Existing-project bootstrap and migration sequence

Existing-project migration must not reuse the new-project Save Project flow in a way that generates a second Project_ID, inserts a duplicate Projects row or creates a second creator assignment. The canonical Project_ID and existing central Projects row are preserved.

For each existing project, the future separately authorized migration orchestrator must:
1. Verify the existing central Projects row and canonical Project_ID; reject missing/duplicate Project_ID before any target creation.
2. Reserve a unique Project_Database_ID and migration binding in CENTRAL, with stable Migration_ID, Operation_ID, Request_Key and Request_Fingerprint; append the operation intent to Database_Operation_Journal before slow Drive operations.
3. Create exactly one new PROJECT workbook for that existing Project_ID. Use the accepted MDB04 provisioning lifecycle and independent-verification pattern with the superseding PROJECT V2 / V9 manifest; do not call the ordinary Save Project API to create a new business project. The superseded V1 manifest is not the target schema for this migration.
4. Reconcile Drive-create uncertainty by the exact reservation marker and same file; never create a second workbook or clean up a possibly valid file automatically.
5. Initialize exactly 21 PROJECT V2 tabs / 373 ordered headers under `PMS_PROJECT_V2` / V9, and one Project_Database_Metadata row bound to the existing Project_ID, reserved Project_Database_ID and exact V2 manifest hash (`984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`). Project_Event_Outbox starts header-only. CENTRAL initialization/verification must use CENTRAL V2: 15 tabs / 222 headers, hash `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`.
6. Run the independent read-only PROJECT manifest verifier. A success response from the initializer is not sufficient.
7. Load only that project's eligible, approved rows using the frozen field mapping and Migration_ID batch manifest. Preserve original primary keys; do not write central identity, credentials, assignments, global settings or central-only tables into the PROJECT workbook.
8. Read back and reconcile every migrated row, key, checksum, reference and history chain. Quarantined/source-retained rows remain accounted for and cannot be silently omitted.
9. Update the central registry/journal with verified migration state. The project remains non-active until the accepted MDB04 activation predicate and the approved migration data-integrity gates pass.
10. Repeat independently for the next project. A failed/unknown project migration does not authorize retry by new file creation or imply that other projects are complete. Portfolio completeness remains PARTIAL until all required project and central scopes are reconciled.

The central source-owned tables are migrated once to the CENTRAL role under the same Migration_ID and reconciliation controls. The canonical Projects rows and Project_Assignments remain central and are not copied to PROJECT databases. Central summary projections are refreshed only after project read-back using the accepted calculation/version contract. Historical Audit_Logs rows do not create Project_Event_Outbox events; new migration operation steps are recorded in Database_Operation_Journal as actual migration actions, not fabricated historical business events.

This sequence is design-only. It does not authorize Drive file creation, test-copy initialization, live spreadsheet changes, data movement or production migration.


## 10. Owner-selected source freeze, backup and snapshot protocol — 2026-12-25

The owner selected a controlled source write-freeze and verified retention-copy approach. The protocol below defines the future procedure but does not authorize its execution.

### 10.1 Pre-freeze readiness

Before the freeze window, an execution authorization must identify:
- exact native source Spreadsheet_ID, Drive file ID, owner/custodian, container-bound Apps Script project/deployment identity and source schema version;
- all application/manual editors and the authority responsible for declaring the source frozen;
- freeze start/end window, time zone, read-only operators and recovery/thaw authority;
- allowed source/target environments, project set, retention location/access list and backup verifier;
- the Migration_ID, mapping version, target V2 manifest hashes and approved exception dispositions.

Notify all editors and integrations to stop writing for the window. Disable/pause scheduled or automated writes only under the authorized run plan. Confirm no manual spreadsheet edits, imports, triggers or external automations can update source tabs. If the freeze cannot be enforced or an edit is observed, abort the snapshot and restart under a new Snapshot_ID after re-freeze; do not stitch together tabs from different time states.

### 10.2 Two independent retention artifacts

Create and preserve:
1. a native Google Sheets/Drive retention copy that preserves workbook structure, hidden tabs, formulas, formatting, validations and native cell types; and
2. a dated XLSX export (or other explicitly approved read-only extraction representation) used for offline profiling and checksum comparison.

Record both artifacts' exact file IDs, names, owners, creation timestamps, size, checksum, access restrictions and relation to the frozen source Spreadsheet_ID. The native copy is the preservation/restoration candidate; the export is an analysis/extraction artifact. Neither is accepted solely because Drive reports a successful copy.

Do not modify the source or retention copy to make validation pass. Preserve both through the approved observation and retention period. Source retirement/deletion is a separate decision.

### 10.3 Independent backup verification

A verifier who did not perform the copy must:
- reopen both artifacts using read-only access;
- compare exact worksheet names/order and ordered headers;
- compare per-tab non-empty row counts and primary-key/blank/duplicate counts;
- compare cell-type-aware row checksums and critical data values;
- inspect formulas, calculated values, data validation, hidden/protected sheets/ranges, named ranges, time zones/locale and external references;
- compare the export against the native copy and the frozen source's manifest/control totals;
- record any unsupported features, formula evaluation differences or lossy export behavior.

A failed verification means there is no verified backup/snapshot; stop before extraction or target writes. A second copy or another export is not considered verified until it passes the same independent checks.

### 10.4 Snapshot identity and watermark

Assign one immutable Source_Snapshot_ID only after the freeze is confirmed. Bind it to native Spreadsheet_ID/file ID, schema family and ordered-header hash, source time zone/locale, freeze interval, Drive modification metadata, native-copy identity, export identity and per-tab row/key/checksum control totals. Capture row-level typed checksums and Source_Row_Identity for all source rows, including rows routed to source-only retention or quarantine.

Because Google Sheets does not provide a transactionally atomic multi-tab snapshot, the run must prove the freeze remained in force across every tab extraction. Record a final post-extraction comparison/verification and thaw only after evidence is captured. Any unverified write or changing tab invalidates the snapshot and the run must stop.

### 10.5 Transformation fixture gate

Before any target write, compare type-preserving source/target fixtures for:
- date/time and time-zone values, native Excel/Sheets date serials and blank versus null;
- strings, numbers, precision, currency and formula/cached-value distinctions;
- Boolean false versus text "FALSE";
- JSON parseability, canonicalization, escaped content and payload completeness;
- URLs, hyperlinks, line breaks, validations, hidden/protected state and unknown headers;
- deterministic Approval_ID replacement and its stable retry mapping;
- source-only Client_Presentations row retention and removal of Client_Presentation_Export permission rows.

No convenience normalization is allowed. Each non-identity transform needs a rule/version, original typed value, reversible mapping where applicable and source/target checksums. Unknown/unverified behavior stops the affected rows/table.

### 10.6 Freeze/thaw and failure handling

If freeze confirmation, backup verification, source watermark, row control totals or transformation fixtures fail:
- do not begin migration writes;
- preserve partial artifacts and evidence under a failed/unknown journal state;
- retain the source as authoritative;
- do not auto-delete a target, source or retention copy;
- obtain a new authorization and a new Snapshot_ID before another attempt.

Thaw the source only after the approved snapshot/export/backup evidence passes independent verification. Source writes may resume only when the run controller records the end-of-freeze time and confirms the next source baseline. No live freeze, backup copy, export, verification or data movement has been performed in MDB05.
