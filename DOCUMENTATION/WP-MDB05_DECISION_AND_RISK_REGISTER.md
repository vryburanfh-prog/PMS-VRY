# WP-MDB05 — Decision and Risk Register

**Status:** In Progress — Design Only  
**Branch:** pms-multidb/project-isolated-databases  
**Updated:** 2026-12-25

## 1. Binding inherited decisions

One portfolio, one Web App, one CENTRAL control plane and one PROJECT database per project. Accepted MDB02 ownership, MDB03 trusted context and MDB04 exact manifests/lifecycle govern target placement and access. Preserve Project_ID, primary keys, references, audit lineage and history. Team_Workload uses Assigned_Project_ID. Escalations and PMO_Snapshots split by explicit scope. Roles and Import_Export_History remain source-retained, not active manifests. No raw presentation token in CENTRAL. No email/digest side effects. No source mutation, data movement, rehearsal, production cutover, merge or deployment is authorized.

## 2. Design decisions

| ID | Decision | Rationale / evidence |
|---|---|---|
| MDB05-D01 | Preserve all Project_ID and source primary-key values exactly. | Avoid broken references and loss of identity. |
| MDB05-D02 | Cross-database identity is Project_ID + Entity_Type + Record_ID. | Local keys are not globally unique after separation. |
| MDB05-D03 | Partition Team_Workload by Assigned_Project_ID. | Source uses this distinct ownership field. |
| MDB05-D04 | Split Escalations and PMO_Snapshots by explicit scope. | Accepted MDB02 mixed-scope allocation. |
| MDB05-D05 | Preserve legacy Audit_Logs centrally; mark unproven attribution LEGACY_UNATTRIBUTED. | Legacy audit schema has no Project_ID; Record_ID alone is ambiguous. |
| MDB05-D06 | Retain Roles and Import_Export_History unchanged in source archive. | Accepted no-consumer decision; excluded from active manifests. |
| MDB05-D07 | Do not replay digest dispatches or fabricate historical outbox events. | Prevent external side effects and false history. |
| MDB05-D08 | Keep source authoritative until separately approved cutover; no automatic deletion. | Reversibility and evidence retention. |
| MDB05-D09 | Require exact key-set/checksum reconciliation and complete row disposition. | Row counts alone do not prove integrity. |
| MDB05-D10 | After target-only writes, rollback requires controlled reverse-delta or recover-forward. | A simple routing flip would lose/fork data. |
| MDB05-D11 | Do not migrate legacy Project_Health into target CENTRAL as a verified derived value until its derivation contract is defined. Preserve legacy values in source-retention evidence. | MDB02 ADR 19.11 requires a derived read-model; current V8 only stores/updates/filters a value and contains no located derivation function. |

## 3. Open evidence dependencies

| ID | Open item | Required evidence |
|---|---|---|
| MDB05-O01 | Confirm authoritative source snapshot and current per-project volumes | A dated static Excel sample was inspected, but it is not confirmed as the authoritative/fresh migration source. |
| MDB05-O02 | Full live-source anomaly profile and disposition | Static sample found two non-identical duplicate Audit_ID groups, 14 approved cross-project Progress_Updates references with mismatched WBS parents, one valid Activity-only rejected log, one invalid Module-only rejected log and a date-typed Approvals primary key; live confirmation and complete profiling remain required. |
| MDB05-O03 | Formula, date/timezone, currency, JSON, hyperlink and validation transformations | Static sample has no formula cells and three data-validation rules across two worksheets (Projects and Schedule_Dependencies). All populated Client_Presentations JSON fields and populated Audit_Logs Previous_Value/Updated_Value cells parse syntactically; Project_Baselines Snapshot_JSON is blank in both rows. Semantic transformation fixtures and broader value profiling remain required. |
| MDB05-O04 | Historical Audit_Logs project attribution | Reliable contemporaneous evidence; otherwise unattributed. |
| MDB05-O05 | Legacy Client_Presentations token transition | Exact Deck_ID/token binding review in restricted context. |
| MDB05-O06 | Source backup and retention verification | Separately authorized backup verification. |
| MDB05-O07 | Snapshot/freeze versus delta-capture approach | Write-rate and operational-window evidence. |
| MDB05-O08 | Post-cutover reverse-delta procedure | MDB07 write lineage plus MDB08 rehearsal evidence. |
| MDB05-O09 | First CENTRAL project progress projection and completeness semantics | Source-backed progress algorithm is specified in field mapping Section 10; exact provenance publication/integration and fixture parity remain for MDB07/MDB08. |
| MDB05-O10 | Project_Health source/target semantic conflict | MDB02 defines target Project_Health as a derived read-model field, while V8 stores an editable value and has no located derivation function. Preserve legacy value in source retention; do not publish as derived until owner-approved calculation/source contract is defined. |

## 4. Risks

| ID | Risk | Control |
|---|---|---|
| R05-01 | Ambiguous ownership causes leakage or loss. | Fail closed; quarantine. |
| R05-02 | ID rewrite or collision breaks references/audit. | Preserve keys; use tuple identity; exact key-set checks. |
| R05-03 | Broken WBS/dependency/control references. | Same-project validation; no re-parenting. |
| R05-04 | Mixed-scope duplication or omission. | Explicit scope partition; one-owner invariant. |
| R05-05 | False historical audit attribution. | Preserve original fields; unattributed when unproven. |
| R05-06 | Value transformation alters meaning. | Profile values; deterministic fixtures; source retention. |
| R05-07 | Lost acknowledgement duplicates batches. | Stable batch keys/fingerprint/read-back. |
| R05-08 | Concurrent source edits invalidate snapshot. | Approved freeze or delta method; watermark. |
| R05-09 | Rollback loses target-only writes. | Freeze, reconcile and recover forward/reverse-delta. |
| R05-10 | Secrets/tokens exposed in staging/logs. | Restricted artifacts, redaction, no raw tokens. |
| R05-11 | Legacy-only tabs are discarded. | Verified source retention, no deletion. |

## 5. Verification boundary

Static/documentary design only. No live data, row counts, formulas, access controls, backup artifact, target workbook, migration script, tests, Apps Script runtime, Drive ACL or browser workflow was inspected or executed. Those remain Not Tested or Not Authorized.


## 6. Static sample evidence addendum — 2026-12-25

The uploaded workbook CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx was inspected offline as a static sample. It contains 32 tabs (30 application tabs / 469 headers plus Roles and Import_Export_History), 572 application data rows, three Projects rows, six Roles rows and zero Import_Export_History rows. The file is not yet confirmed as the authoritative/fresh migration source.

**Known sample findings:** two duplicate Audit_ID groups, neither exact (one differs by one second in Timestamp; one differs in Updated_Value JSON boolean representation); fourteen Approved Progress_Updates rows reference Tasks in other projects and mismatch WBS parent chains; one blank Activity_ID is valid Activity-only rejected history; one is invalid Module-only rejected history; one Approval_ID is a native date value; and three published decks contain legacy 32-hex tokens. No rows were edited, deleted, deduplicated, re-parented or migrated. See WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md. All observations are provisional to the static sample.


## 7. Mapping specification checkpoint — 2026-12-25

Added WP-MDB05_FIELD_LEVEL_MAPPING_SPECIFICATION.md, which binds all 30 source tables to exact target roles, ownership predicates, source primary keys, field-preservation rules and special handling for split/extended/new infrastructure records. Added WP-MDB05_STATIC_SAMPLE_PROFILE_AND_EXCEPTION_LEDGER.md with exact sample row counts, primary-key scan, relationship findings and restricted-token handling. The mapping remains design-level; live-source freshness, backup, and row-level execution evidence are not established.


## 8. Reconciliation control strengthening — 2026-12-25

The reconciliation plan now requires a stable migration-evidence-only Source_Row_Identity for every extracted row, built from source snapshot identity, tab, physical row locator and type-preserving checksum. This preserves multiplicity for duplicate-key groups without rewriting business IDs. Source rows must be exhaustively and mutually exclusively accounted as MIGRATED, SOURCE_ONLY_RETAINED or QUARANTINED. Key-set equality is used only for unique-key rows; duplicate-key groups require multiplicity-aware identity/checksum comparison. This is a design requirement, not an executed reconciliation.


## 9. Source-backed projection decision candidate — 2026-12-25

The source-level calculation contract for CENTRAL `Projects.Overall_Planned_Progress` and `Overall_Actual_Progress` is now specified in Section 10 of the field-level mapping. It reuses the existing read-only projection/summary functions and their exact project weight, execution measurement, childless Activity/Module, parent validation and rounding semantics. It explicitly excludes stale legacy summary values and requires source database/as-of/watermark/completeness/calculation-version provenance.

This closes the progress-algorithm definition portion of MDB05-O09 at design level; it does not prove runtime parity or live source completeness. Deterministic fixture comparison of read-only summary versus persisted recalculation is deferred to separately authorized MDB08 rehearsal. Project_Health remains a distinct unresolved source/target conflict under MDB05-O10: preserve its legacy value in source-retention evidence only; do not publish it as derived target health until an approved source/derivation contract exists.

| R05-20 | CENTRAL progress summary diverges from source WBS roll-up or silently uses stale/partial data. | Reuse the source-backed read-only projection contract, bind exact PROJECT database and watermark, publish completeness/calculation provenance, and prove parity with fixtures during authorized rehearsal. |
| R05-21 | Legacy Project_Health is incorrectly treated as a verified target-derived value or silently discarded. | Preserve exact legacy value in source-retention evidence; keep target projection unavailable until an owner-approved derivation/source contract satisfies MDB02. |


## 10. Project_Health migration disposition — superseded by source/target conflict

Source review confirms `Project_Health` is a separately stored Projects metadata field: the existing project update API accepts it, portfolio views read/filter by it, and the WBS progress summary function does not calculate or return it. Therefore the MDB05 migration mapping preserves each existing project's exact source `Project_Health` value without deriving it from Overall_Planned_Progress or Overall_Actual_Progress. Blank/null distinctions remain preserved. The accepted MDB04 initial blank state for newly provisioned projects is unchanged; subsequent values must come through an authorized business update. This is a data-preservation rule, not a new health-scoring feature.

Update D11: Preserve existing Project_Health as source-owned project metadata; never infer it from progress. Keep the MDB04 new-project initial blank state.
