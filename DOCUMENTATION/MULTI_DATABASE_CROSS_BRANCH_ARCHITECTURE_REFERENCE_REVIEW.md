# Multi-Database Cross-Branch Architecture Reference Review

**Date:** 2026-12-24  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Work branch (exclusive change target):** `pms-multidb/project-isolated-databases`  
**Work branch HEAD before this review update:** `cb02b887ac3d844c463df588280ef5a1530113a6`  
**Read-only reference branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Reference HEAD verified:** `74b7afc3a44b75dd87a93ce7dca4c816714323fa`  
**Approval:** Owner approved this cross-branch documentation review and expressly confirmed that the modernization branch must not be modified.

## 1. Purpose and strict branch boundary

Identify approved modernization decisions and engineering safeguards that should inform the multi-database target design. The modernization branch is a read-only source of reference material. No file, source, test, branch, commit, workflow or other repository state on that branch is to be changed by this workstream. All multi-database documentation and future authorized implementation remain exclusively on `pms-multidb/project-isolated-databases`.

This review approval is **not** acceptance of the WP-MDB01 exit audit and does not unblock WP-MDB02. WP-MDB01 remains pending its separate explicit owner acceptance.

## 2. Documents reviewed

1. `DOCUMENTATION/WP-SI09_DATABASE_TRANSFER_INTEGRITY_HARDENING.md`
2. `DOCUMENTATION/WP-CR08_CONTROLLED_DATABASE_SCHEMA_MIGRATION_PLAN.md`
3. `DOCUMENTATION/WP-CR09_READ_ONLY_SCHEMA_MIGRATION_PREFLIGHT.md`
4. `DOCUMENTATION/WP-CR10_AUTOMATED_SCHEMA_MIGRATION_EXECUTOR_DESIGN.md`
5. `DOCUMENTATION/WP-CR11_BACKUP_INTEGRITY_AND_STAGING_REHEARSAL_DESIGN.md`
6. `DOCUMENTATION/WP-CR12_MIGRATION_APPROVAL_AND_GO_NO_GO_CONTROL.md`
7. `DOCUMENTATION/PMO_TOOLS_DATABASE_MANAGEMENT_SCOPE.md`

These are treated as source-branch documentation snapshots at the verified reference HEAD above. Their individual implementation checkpoints and approval status must be interpreted according to their own text; a design note or implementation checkpoint is not automatically a production approval.

## 3. Approved decisions and mandatory constraints to carry forward

### 3.1 PMO Tools database lifecycle boundary

The six owner-approved responsibilities remain the governing PMO Tools scope:

1. Audit Database.
2. Repair Database.
3. Back Up Current Database.
4. Restore Previous Database.
5. Start Fresh Database.
6. Database Integrity Verification and Operation History.

Schema upgrades, migrations, backfills and physical schema evolution remain separately governed; they are not a seventh routine PMO Tools lifecycle button. Generic import/export is not a substitute for backup/restore. Do not create a second competing schema audit engine when the authoritative Cutover audit is intended to be reused.

**Multi-database application:** MDB02 must identify whether these capabilities are central, per-project, or split by responsibility. It must not assume that one active-workbook implementation is already multi-database capable. Preserve one coherent lifecycle interface and avoid duplicate audit/history systems without an evidence-backed need.

### 3.2 Comprehensive schema audit and repair

The later owner-confirmed WP-CR11 direction supersedes the earlier selective 14-header-only repair description. The intended repair model first audits the complete approved schema manifest and classifies discrepancies. It may correct only safe, unambiguous structural defects; it must preserve records and values, block ambiguous/unknown/destructive mappings, fail closed for missing security-critical structures, and re-audit after changes. Row-level anomalies such as duplicate IDs or broken references are diagnostics, not permission for automatic deletion or rewriting.

**Multi-database application:** Define schema version and manifest ownership, per-project schema compatibility, audit scope across registered databases, and safe handling of one project whose schema is missing, old, incomplete or ambiguous. A portfolio-wide operation must not silently mutate every project database as a side effect.

### 3.3 Backup and restore integrity

The reference material distinguishes structural verification from complete content/workbook verification. A backup must state exactly what was verified, including data coverage and relevant workbook metadata. Restore is a multi-step, non-atomic operation. It needs preflight, authorization, locking, journaling, per-table progress, destination read-back verification, explicit uncertain-state handling and reconciliation. Do not blindly retry an operation whose outcome is uncertain. A successful spreadsheet copy or structural check alone does not prove recoverability.

**Multi-database application:** MDB02 must define backup/recovery boundaries for central control data and each project database, consistency expectations, cross-database recovery ordering, operation IDs, source/destination identity, and how to avoid restoring a project database into the wrong project context. Exact backup implementation remains for later design/approval.

### 3.4 Migration governance

The reference migration workflow uses fresh read-only preflight, exact scope manifests, verified backup, disposable staging rehearsal, reconciliation, rollback/recovery evidence and explicit go/no-go approval. A passed preflight is not execution authorization. Uncertain outcomes require stopping and reconciling before any retry. Historical data must not be backfilled or transformed merely because a destination column exists.

**Multi-database application:** MDB05 must define project-by-project migration manifests, identity/reference preservation, control totals, source retention, staging copies, reconciliation, rollback and separate authorization. No migration is authorized by this review.

### 3.5 Operation history and audit lineage

The approved PMO Tools scope requires an Administrator-only operation history with operation, timestamp, actor where available, outcome, backup/recovery reference and unresolved/uncertain state. It must capture audit, repair, backup, restore and Start Fresh outcomes. Integrity verification reports anomalies; it does not silently rewrite records.

**Multi-database application:** MDB02 must determine the authoritative central operation ledger versus project-local business audit history, correlation IDs, project/database identity, actor and event ownership, retention, and how history remains available if a project workbook is unavailable or restored. This is especially important given the MDB01 finding that current Audit_Logs lacks Project_ID and IDs are workbook-local.

## 4. Additional engineering patterns relevant to design

- Deterministic preflight and explicit mutation manifests.
- Idempotency keys and duplicate-operation prevention.
- Locking and serialized lifecycle transitions where concurrent operations could conflict.
- Read-after-write verification before reporting success.
- Per-step journals and explicit partial/uncertain outcomes; no claim of transaction atomicity across multiple spreadsheets.
- Dependency-injected adapters and testable orchestration boundaries.
- Exact-head regression evidence, while distinguishing mock/source tests from Apps Script runtime and live Sheets verification.
- Fail-closed behavior for unknown datasets, missing security structures, invalid references and incomplete reads.

These are patterns to evaluate and adapt, not blanket authorization to port source code or add new scope.

## 5. Design questions for WP-MDB02

1. Which records are portfolio-global and must live in the central database (identity, roles/permissions, project registry, global operation history, portfolio configuration)?
2. Which records are strictly project-owned and should live only in that project's database?
3. Are any records intentionally cross-project, and if so, should they be centrally owned or represented by references rather than duplicated?
4. What is the authoritative project-to-spreadsheet registry contract, including stable project identity, spreadsheet ID, lifecycle state, schema version, ownership and verification state?
5. How are central authorization and project membership enforced before resolving/opening a project database?
6. How are IDs unique across databases, and how are foreign references represented and validated across the central/project boundary?
7. Which audit events are central control-plane events versus project-local business events, and how are they correlated?
8. How are project lifecycle operations (provision, activate, suspend, backup, restore, migrate, archive) made idempotent, journaled and recoverable?
9. How do portfolio reports aggregate multiple databases, distinguish partial/unavailable sources, and preserve data lineage?
10. How are script-wide triggers, Script Properties, quotas and concurrent operations coordinated across projects?
11. What is the minimum safe schema compatibility policy when project databases are at different schema versions?
12. How do the six approved PMO Tools responsibilities operate over one central database and N project databases without duplicate or misleading controls?

## 6. Applicability and non-applicability register

| Reference decision/pattern | Treatment in multi-database programme |
|---|---|
| Six PMO Tools database-management functions | Preserve as approved scope; allocate central/project responsibility in MDB02. |
| Schema upgrade separate from ordinary lifecycle | Preserve separation; MDB05/migration governance remains distinct. |
| Full-manifest audit/repair | Carry forward; define safe multi-database scope and per-database reporting. |
| Backup content/workbook verification distinction | Mandatory; never overstate verification level. |
| Restore is sequential/non-atomic | Mandatory; journal and reconcile uncertain outcomes. |
| Fresh preflight, staging and go/no-go | Mandatory for migration and risky lifecycle changes. |
| Operation history | Preserve; design central correlation and project-specific lineage. |
| Existing active-spreadsheet helpers and current single-project trigger assumptions | Current-state evidence only; not a target architecture to copy. |
| Existing schema version/header counts and selective migration manifests | Version-specific reference; do not assume they define the final multi-DB schema policy. |
| Source/mock CI results | Useful regression evidence only; not runtime/live acceptance. |

## 7. Boundaries and verification

- Read modernization documentation only; no modernization branch files were modified.
- All new documentation from this review is written only to the multi-database branch.
- No application source, tests, schemas, workbook data, permissions, backups, restores, repairs, resets or migrations were changed or executed.
- No workflow, deployment, merge, production cutover or paid service was triggered.
- This is a documentation and design-input review, not a target architecture approval.

## 8. Decision

**Cross-branch reference review: completed and documented under the owner's approval.**

**WP-MDB01:** Exit Audit Prepared — pending separate explicit owner acceptance.  
**WP-MDB02:** Not Started / gated.  
**Next permitted action:** obtain explicit WP-MDB01 acceptance; then use this review and the MDB01 evidence package as inputs to WP-MDB02 Target Architecture & Data Ownership Design.
