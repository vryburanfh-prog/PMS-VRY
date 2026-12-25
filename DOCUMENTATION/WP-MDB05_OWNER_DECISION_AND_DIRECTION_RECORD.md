# WP-MDB05 — Owner Decision and Direction Record

**Date:** 2026-12-25  
**Repository:** vryburanfh-prog/PMS-VRY  
**Branch:** pms-multidb/project-isolated-databases  
**Work package:** WP-MDB05 — Existing Data Migration Design  
**Status:** Owner directions recorded; implementation and live-operation gates remain separate.

This record captures the owner's directions in the 2026-12-25 continuation. It supersedes earlier provisional recommendations only where stated below. It does not authorize code changes, data movement, live Google Sheets/Drive operations, migration rehearsal, merge, deployment or production cutover.

## 1. Source workbook identity and authority

**Owner direction:** `CENTRAL PROJECT REPORTING DATABASE_Version12.23.2026.xlsx` is a downloaded copy of the updated Google Sheets database and is supplied as a sample.

**Recorded disposition:** accept it as the current reference sample for static structure/value profiling and migration-design examples. Do not label it the authoritative live migration snapshot or assume its contents still match the live Google Sheet. Before execution, independently identify the native source Spreadsheet_ID, owner, file identity, modification/snapshot time, current schema/header hash, row totals and source-retention backup.

## 2. Duplicate Audit_ID groups

**Owner explanation:** the duplicate Audit_ID groups and differences are attributed by the owner to manual database deletions/edits. The owner does not consider these evidence of a backend-programming defect and does not request a backend repair.

**Recorded response and safe migration control:** no backend code defect/fix is assigned from this sample finding. Do not deduplicate, merge, normalize, regenerate or delete any of the four rows in the two duplicate groups. Preserve all original values and row identities. If the exact execution snapshot still contains the duplicate keys, they cannot be loaded together into the active CENTRAL table while it requires unique Audit_ID; retain/quarantine those rows with explicit accounting until a valid representation is separately approved. This conservative migration treatment is not a request to repair the backend. The owner-reported cause is an attribution, not independent proof of the exact edit sequence.

## 3. Fourteen cross-project Progress_Updates references

**Owner explanation:** the fourteen approved cross-project references and mismatched WBS parents are attributed by the owner to manual database deletions/edits. The owner does not consider this evidence of a backend-programming defect and does not request a backend repair.

**Recorded response and safe migration control:** do not change the normal save/roll-up code on the basis of this static sample. Preserve all fourteen approved source rows exactly, including Project_ID, Activity_ID, WBS references and approval history. Do not reassign them to another project, re-parent them, replay them, or let them affect active project progress roll-up. If the exact execution snapshot still contains these cross-project references, keep them source-retained/quarantined unless contemporaneous evidence supports a separately approved mapping. The migration-specific same-project/parent-chain validator remains mandatory. The owner-reported cause is not a substitute for migration integrity validation.

The valid Activity-only LOG-0019 remains eligible for unchanged migration if confirmed in the execution snapshot. Rejected Module-only LOG-0020 remains historical source-retained evidence and must not be converted.

## 4. Approval_ID anomaly — replacement key authorized

**Owner direction:** proceed with Option C, generating a replacement Approval_ID.

**Accepted migration rule:** preserve the native date-typed original cell exactly in the immutable source-retention copy and exception mapping. Assign a new key only in the migration target and record a deterministic, restricted mapping from Source_Row_Identity to the new Approval_ID, including original typed value, new value, reason, algorithm version and checksum. Never edit the source row.

The supplied sample contains one Approvals record and the existing V8 controls-registry contract uses prefix `APR` with four-digit padding. Accordingly, the sample-derived candidate is **APR-0001**, subject to the full authoritative snapshot scan confirming that this is the next unused target key. On a different execution snapshot, reserve the next unused `APR-####` value after scanning all valid existing Approval_IDs. The mapping must be stable for a given Migration_ID and Source_Row_Identity; a retry must reuse the same assigned replacement rather than generate another ID. No incoming Approval_ID foreign-key field was identified in the current V8 table header contract; recheck the full source/consumer inventory before execution.

## 5. Client Presentation feature — owner-directed retirement

**Owner direction:** remove the Client Presentation feature and everything dedicated to it because the existing Client role already provides PPCS access.

**Accepted scope:** retire the Client Presentation/deck-generation/public-token feature completely from the active application and target database design. Keep the separate **Client** system role and its existing authorized read-only PPCS workspace access unchanged.

Retire these feature elements in the later source implementation package:
- project-local `Client_Presentations` table and its generation/storage/read functions;
- central `Client_Presentation_Publications` table and token-hash publication lifecycle;
- `Client_Presentation_Export` permission module and its role/module permission rows;
- `apiGetPresentationScopeOptions`, `apiGenerateClientPresentation` and `apiGetPublishedClientDeckByToken`;
- `doGet` public deck/token routes, `Presentation.html`, dashboard Client Deck button/modal/history/generation UI;
- feature-only Gemini generation dependency and `PRESENTATION_SITE_URL` configuration use;
- dedicated source/test/workflow/package references.

The three sample legacy deck rows and raw tokens are **not migrated** and are not hashed. Keep them only in the verified, access-restricted source-retention archive as historical records; they are excluded from active target databases. Once the decommissioned code is deployed, legacy public deck links cease to resolve. No source route, token or row has been changed in this design session. If permanent erasure from all backups/archives is desired, that is a separate destructive retention decision.

### Superseding schema/manifest baseline

The previous MDB04 V1 role manifests remain the historical accepted baseline but are superseded for future implementation by this owner-directed removal:

| Contract | Previous V1 | New design baseline |
|---|---:|---:|
| Active source schema | V8 · 30 tabs · 469 headers | V9 · 29 tabs · 456 headers |
| CENTRAL role | V1 · 16 tabs · 236 headers | V2 · 15 tabs · 222 headers |
| PROJECT role | V1 · 22 tabs · 386 headers | V2 · 21 tabs · 373 headers |

New canonical hashes, recomputed from the unchanged remaining ordered headers, accepted extensions and `required: true` role manifests:

- CENTRAL / `PMS_CENTRAL_V2` / V9: `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`
- PROJECT / `PMS_PROJECT_V2` / V9: `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`

The SHA-256 procedure was checked against the standard `abc` test vector and reconstructed the former V1 hashes exactly before removing the two presentation-specific contracts. MDB07 must independently reproduce the V2 values from implementation constants and pin them in tests. No schema or source code was changed here.

## 6. Project_Health derivation — PPC_HEALTH_V1 approved

**Owner decision:** APPROVED on 2026-12-25. The complete `PPC_HEALTH_V1` standard in `WP-MDB05_PROJECT_HEALTH_DERIVATION_STANDARD.md` is the approved target derivation contract. It covers schedule/milestones, cost/commercial, scope/deliverables/quality, risks/issues and resources/prerequisites; applies non-compensatory worst-dimension severity precedence and hard-stop overrides; and requires an approved, internally consistent baseline, evidenced applicability, same-project source binding and current consistent watermark/completeness.

The owner approved 5%/10% schedule-slippage and cost-overrun bands as starting PMO defaults. They are not universal industry mandates; stricter formally approved project, contract, funding, milestone, safety or compliance tolerances prevail. Missing, stale, inconsistent, unavailable or incompatible mandatory evidence cannot produce `On Track`.

This closes the owner-policy/design decision only. Legacy V8 Project_Health values remain source-retention evidence and are not migrated as calculated output. Implementation, test and runtime verification remain subject to the MDB07/MDB08 gates and separate authorization.

## 7. Snapshot, backup and transformation approach

**Owner direction:** proceed with the recommended controlled write-freeze and verified retention approach.

**Accepted design:** use a bounded, controlled source write freeze for the future extraction window; capture an identified read-only snapshot; preserve a separate native source-retention copy and a verified export; compare identities/schema/row counts/checksums; maintain complete row-disposition accounting; and use type-preserving transformation fixtures. A change-capture alternative is not the default.

**Execution boundary:** this approves the design choice only. The actual source freeze, live Google Sheets/Drive reads, backup creation/verification and data movement still require a separate written execution authorization naming the source, environment, window, operators and recovery authority.

## 8. Work-package effect

The sample's duplicate Audit_ID and cross-project progress findings are owner-attributed to manual delete/edit activity; this explanation is not independently proven and is not assigned as a backend defect. Preserve the source rows unchanged and apply the documented unique-key/same-project quarantine controls if the exceptions remain in the execution snapshot. The target-only Approval_ID replacement mapping, complete Client Presentation retirement, V9/CENTRAL V2/PROJECT V2 contracts and PPC_HEALTH_V1 policy are accepted design decisions. The source snapshot identity/cut-off, verified retention backup, execution-snapshot exception totals, APR next-unused allocation and transformation fixtures remain execution-time checks. No live source reads, freeze, backup, migration, tests or runtime verification have occurred.

No application source or test file was changed, no tests were run, and no live Sheets/Drive operation or data movement was performed.

## 9. Owner approval — PPC_HEALTH_V1 policy accepted — 2026-12-25

**Owner decision:** APPROVED. The owner approves PPC_HEALTH_V1 as the starting PMO Project_Health policy, including the proposed 5%/10% default schedule-slippage and cost-overrun tolerance bands.

**Approved policy contract:** adopt the five documented assessment dimensions (schedule/milestones; cost/commercial; scope/deliverables/quality; risks/issues; resources/prerequisites), non-compensatory worst-dimension severity precedence, hard-stop overrides, approved-baseline precedence, project applicability controls, and fail-closed evidence freshness/completeness rules. Any applicable RED/hard stop produces Critical; otherwise any AMBER produces At Risk; On Track is permitted only when every mandatory/applicable dimension is verified GREEN with current, valid inputs and an approved, internally consistent baseline. Missing, stale, inconsistent, unavailable or incompatible mandatory evidence must not produce On Track.

The 5%/10% values are approved as initial PMO defaults, not universal industry requirements. A stricter, formally approved project/contract/baseline tolerance, funding ceiling, milestone commitment or compliance requirement takes precedence. Do not silently tune thresholds per project.

**Implementation boundary:** this approval closes the owner-policy decision in MDB05 at the design level and authorizes PPC_HEALTH_V1 to be used as the approved design contract for a later, separately governed implementation package. It does not itself authorize source-code changes, schema changes, tests, live Sheets/Drive reads, backup/freeze, data movement, migration, runtime validation, deployment, merge or production cutover. The documented source-coverage limitations remain binding; unavailable quality, resource-capacity or time-phased EVM evidence must not be inferred or fabricated.

The legacy V8 Project_Health value remains source-retention evidence only. A target health value must be produced from the verified project source and same current summary watermark under the approved rule-set, with completeness status and reasons exposed.

