# WP-MDB05 — Decision and Risk Register

**Status:** In Progress — Design Only  
**Branch:** pms-multidb/project-isolated-databases  
**Updated:** 2026-12-25  
**Target baseline:** V9 / CENTRAL V2 / PROJECT V2; legacy V8 sample remains the input reference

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
| MDB05-D11 | Replace the legacy stored Project_Health value with the owner-approved PPC_HEALTH_V1 derived read-model. | Owner approved the five-dimensional RAG rule, 5%/10% starting PMO bands, hard stops, baseline/applicability and fail-closed source/completeness controls. Never present the legacy value as a calculated result. |
| MDB05-D12 | Retire Client Presentation and all feature-specific dependencies from active V9/V2 targets. | Owner direction; preserve Client role/PPCS access and retain legacy presentation data in source archive only. |
| MDB05-D13 | Use a controlled source write-freeze and verified retention copy as the future extraction strategy. | Owner selected this recommendation; execution remains separately authorized. |
| MDB05-D14 | Replace the one date-typed Approval_ID only in target migration mapping. | Owner selected replacement-key handling; use APR-#### convention, stable source-row mapping, and full-snapshot next-unused-key scan. |

## 3. Evidence dependency disposition and deferred gates

| ID | Item | Current disposition / required evidence |
|---|---|---|
| MDB05-O01 | Exact live source snapshot identity and cut-off | **EXECUTION PREREQUISITE.** The owner-confirmed XLSX is a static design sample, not the execution snapshot. Under a separately authorized run, capture the native Spreadsheet_ID/Drive file identity, schema/hash, modification metadata, freeze window and Source_Snapshot_ID before extraction. |
| MDB05-O02 | Execution-snapshot anomaly profile and row accounting | **EXECUTION PREREQUISITE.** Recheck duplicate Audit_ID and cross-project Progress_Updates exceptions on the frozen source. Preserve all rows unchanged; quarantine/source-retain any row that violates target unique-key or same-project references. Record all rows once by Source_Row_Identity. Owner-reported manual edits are not independent forensic proof or a backend defect. |
| MDB05-O03 | Type-preserving transformation fixtures | **DESIGN SPECIFIED; EXECUTION EVIDENCE DEFERRED.** Fixture categories and stop rules are defined in reconciliation plan Section 10.5. Compare source/target typed fixtures before any target writes under a separately authorized rehearsal/run; no such fixtures have been executed here. |
| MDB05-O04 | Historical Audit_Logs project attribution | **CLOSED BY DESIGN RULE.** Preserve all source rows and original fields centrally. Populate added project attribution only when contemporaneous evidence proves it; otherwise keep attribution fields unset and classify `LEGACY_UNATTRIBUTED`. |
| MDB05-O05 | Client Presentation retirement | **CLOSED BY OWNER DIRECTION.** No active target tables, permission module, API/route/UI, token hash or public-link transition. Legacy rows remain source-only retained; Client role/PPCS grants are unchanged. |
| MDB05-O06 | Verified source-retention backup | **EXECUTION PREREQUISITE.** Create the native retention copy and export and obtain independent verification under a separately authorized run before extraction or target writes. |
| MDB05-O07 | Snapshot/freeze strategy | **CLOSED AT DESIGN LEVEL.** Owner selected controlled write-freeze plus verified native retention copy/export. Actual freeze enforcement, editor/automation pause and evidence capture are execution prerequisites. Delta capture is not the default and requires separate justification/approval. |
| MDB05-O08 | Post-cutover reverse-delta/recovery proof | **DEFERRED TO MDB07/MDB08.** Rollback boundaries and recovery choices are specified in reconciliation plan Section 5. Source/target write lineage and non-production recovery rehearsal require later implementation and separate authorization. |
| MDB05-O09 | CENTRAL progress projection/provenance | **DESIGN SPECIFIED.** Source-backed read-only calculation, completeness enum mapping and five provenance fields are specified in field mapping Section 10. Implementation and parity fixtures are MDB07/MDB08 gates. |
| MDB05-O10 | PPC_HEALTH_V1 owner policy | **CLOSED BY OWNER APPROVAL (2026-12-25).** The full derivation standard and 5%/10% PMO starting default bands are approved as the target design contract. Implementation/regression evidence remains gated. |
| MDB05-O11 | Approval_ID next-unused key and consumers | **EXECUTION PREREQUISITE.** Full frozen-snapshot key/collision scan and source/consumer scan determine the actual APR-####; APR-0001 remains sample-only. The deterministic Migration_ID + Source_Row_Identity retry mapping is specified. |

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

This closes the progress-algorithm definition portion of MDB05-O09 at design level; it does not prove runtime parity or live source completeness. Deterministic fixture comparison of read-only summary versus persisted recalculation is deferred to separately authorized MDB08 rehearsal. Project_Health now has an owner-authorized proposed derivation standard (PPC_HEALTH_V1). MDB05-O10 is limited to owner acceptance of the dimension policy, tolerance bands, baseline/input precedence and freshness/completeness gates; preserve legacy values in source evidence and do not publish them as derived target health until those rules are approved and implemented/tested.

| R05-20 | CENTRAL progress summary diverges from source WBS roll-up or silently uses stale/partial data. | Reuse the source-backed read-only projection contract, bind exact PROJECT database and watermark, publish completeness/calculation provenance, and prove parity with fixtures during authorized rehearsal. |
| R05-21 | Legacy Project_Health is incorrectly treated as a verified target-derived value or silently discarded. | Preserve exact legacy value in source-retention evidence; keep target projection unavailable until an owner-approved derivation/source contract satisfies MDB02. |


## 10. Project_Health source/target contract conflict — superseded decision

The earlier recommendation to preserve Project_Health as ordinary target metadata is superseded by accepted MDB02 ADR Section 19.11. Current V8 stores/updates/filters Project_Health but no health derivation function was located. The accepted target requires a derived read-model. Preserve the exact legacy value in verified source-retention evidence only; do not publish it as target-derived health or invent a formula. MDB05-O10 remains open for owner acceptance of the proposed PPC_HEALTH_V1 dimensions/tolerances/baseline/data-freshness rules and later deterministic implementation verification.


## 11. Owner decision checkpoint — 2026-12-25

The owner confirmed the supplied Version12.23.2026.xlsx is a downloaded sample of the updated Google Sheets database. Accept it as the static reference sample for design; do not claim it is the final execution snapshot. A new owner decision record is DOCUMENTATION/WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md.

The owner attributes the duplicate Audit_ID groups and fourteen cross-project Progress_Updates references to manual database deletion/edit activity and states backend programming should be working normally. This is an owner-reported explanation, not independent proof of the historical edit sequence; do not open a source bug or change backend code on this evidence. Preserve all rows and do not normalize, deduplicate, reassign, re-parent or replay them. Any row that violates active target unique-key or same-project reference constraints remains source-retained/quarantined unless a separate approved evidence-based representation is adopted.

The owner selected replacement-key migration handling for the date-typed Approval_ID. Candidate sample mapping is APR-0001 using the existing APR / four-digit prefix contract, pending full execution snapshot scan for next-unused collision-free key. Preserve original typed value in source archive and restricted key map; do not edit the source.

The owner directed complete Client Presentation retirement. The three sampled rows are source-only retained, no token hash/publication index is created. Retire the feature and permission module but keep Client role/PPCS access. MDB05-O05 is closed at design level; implementation and tests are assigned to the later source implementation gate.

The owner authorized a Project_Health algorithm proposal. PPC_HEALTH_V1 is documented in DOCUMENTATION/WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md. It proposes worst-dimension RAG (schedule, cost, scope/deliverables/quality, risks/issues, resources/prerequisites), with 5%/10% initial tolerances as PMO policy proposals rather than universal standards. MDB05-O10 is reframed as owner approval of thresholds/baseline/input rules, not as an unresolved claim that V8 derives health.

The owner selected the controlled source write-freeze and verified-retention-copy approach for future migration. This is a design decision only; live freeze, backup and data extraction are still separately authorized execution operations.


## 12. Owner authorization and retirement addendum — 2026-12-25

The owner confirms the supplied Version12.23.2026.xlsx is a download of the updated Google Sheets database and accepts it as the static reference sample. It is not independently verified as the exact live execution snapshot; source ID/freshness/cut-off must be checked before an execution approval.

The owner attributes duplicate Audit_ID and fourteen cross-project Progress_Updates findings to manual delete/edit activity and states backend programming should be working normally. This is recorded as owner-reported context only; no backend defect is assigned and no code correction is proposed on these findings. Preserve every affected row unchanged. Do not deduplicate, rewrite, re-parent, reassign or replay. Any row still violating active target key/reference constraints must remain source-retained/quarantined until a separate valid owner-approved disposition exists. No claim is made that the reported historical cause has been independently proven.

Approval_ID: owner selected replacement-key mapping. Use the existing APR four-digit convention. APR-0001 is only the sample candidate; full snapshot scan and stable Source_Row_Identity mapping determine the execution key. Preserve the original native date value in the source archive. No source edit.

Client Presentation: owner-directed complete feature retirement closes MDB05-O05. Remove both V1 target tables, APIs/routes/UI/permission and package dependencies in the later implementation package. Do not migrate or hash the three sample deck rows. Keep Client role/PPCS access unchanged. Active target V9/V2 role counts and hashes are recorded in the owner decision/retirement change files.

Project_Health: owner authorized an algorithm proposal. PPC_HEALTH_V1 exists as a multi-dimensional, evidence-driven RAG standard. It is not yet accepted for implementation; owner review of thresholds, baselines and completeness gates remains MDB05-O10.

Snapshot strategy: owner selected a controlled write-freeze and verified retention-copy approach. This closes strategy selection at design level; live freeze, source read, backup creation, backup verification and data movement remain separately authorized.


| R05-22 | Project_Health shows a false GREEN because baselines or mandatory evidence are missing/stale. | Implement the owner-approved PPC_HEALTH_V1 fail-closed completeness gates; On Track only when every mandatory/applicable dimension is current and GREEN under an approved consistent baseline and source watermark; prove in MDB08 tests. |
| R05-23 | PMO default health tolerances may be unsuitable for a specific contract/project. | Owner approved 5%/10% as starting PMO defaults; stricter formally approved project/contract/funding/milestone/compliance tolerances and hard stops take precedence. Prove threshold boundaries in MDB08 tests. |
| R05-24 | Retired Client_Presentation_Export permission rows or APIs remain active after feature retirement. | Exclude those module rows from target Role_Permissions; remove feature APIs/routes/UI/package consumers in MDB07; retain Client role PPCS grants and regression tests. |

## 13. Owner approval — PPC_HEALTH_V1 policy gate closed — 2026-12-25

The owner approved PPC_HEALTH_V1 as the starting PMO policy, including the 5%/10% default schedule-slippage and cost-overrun bands and the complete policy controls in the Project Health Derivation Standard. **MDB05-O10 is CLOSED at the owner-policy/design level.** The dimensions, worst-dimension precedence, hard stops, baseline precedence, project applicability and fail-closed completeness/freshness rules are accepted as the implementation design contract.

Use 5%/10% as starting PMO defaults. A stricter formally approved contract/project tolerance, funding ceiling, critical milestone or compliance obligation takes precedence. Do not silently tune the defaults. Missing, stale, inconsistent or incomplete mandatory evidence must never yield On Track. CURRENT health must use the same verified source identity, read context and watermark/as-of basis as the central summary. The source coverage limitations in PPC_HEALTH_V1 remain binding.

This closes the policy decision only. Implementation, source/schema changes, tests, live reads, write freeze, backup, data movement, migration, runtime validation, merge, deployment and cutover remain separately gated. Update R05-22/R05-23 controls accordingly: R05-22 is controlled by approved fail-closed evidence rules; R05-23 is controlled by owner-approved defaults plus stricter project/contract override precedence. Residual implementation and runtime verification risk remains open until tested.

