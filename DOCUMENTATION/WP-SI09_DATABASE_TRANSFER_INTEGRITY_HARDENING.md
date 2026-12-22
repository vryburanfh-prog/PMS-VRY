# WP-SI09 — Database Transfer Integrity & Export Hardening

**Status:** Source implementation and final regression verification completed; live acceptance deferred.  
**Branch:** pms-modernization/workspace-actions-and-compact-forms  
**Workstream:** Structural Integrity & Project Controls Standardization  
**Implementation mode:** Strict hardening only — no feature additions, no schema/header changes.

## 1. Objective

Harden the existing Database Backup, Full Restore and scoped CSV Export workflows so that their operational guarantees, business rules, recovery evidence and interface wording agree. Preserve the current 30-tab schema-v8 application restore contract and the four existing CSV dataset keys.

## 2. Scope and boundaries

### In scope
1. Full database backup:
   - Acquire the cooperative Apps Script ScriptLock before creating the copy.
   - Reopen the copied spreadsheet and compare tab count/order, each tab's row/column dimensions and header row.
   - Return a structural verification manifest (schema version, tab count, data-row count and per-tab dimensions).
   - Keep audit-write failure explicit without hiding a successfully verified backup.
2. Full restore:
   - Enforce Procurement and Financial Monitoring API business rules during read-only preflight.
   - Reject missing/invalid Procurement descriptions, negative quantity/cost values, delivered quantity greater than ordered quantity, and inconsistent Outstanding Quantity / Total Cost.
   - Reject missing Financial Cost Category, negative monetary values, and inconsistent Remaining Budget / Cost Variance.
   - Check derived values as supplied; never silently rewrite historical source records.
   - Persist an independent restore-operation journal in Script Properties so the restore-start and per-table events remain available even when the destination Audit_Logs table is replaced by restore.
   - Track schema and data mutation uncertainty from before the first destination write, including tab creation, legacy-column insertion/header write, data clear and row expansion/write.
3. Scoped CSV export:
   - Preserve typed negative numeric values.
   - Apply formula-injection neutralization to text values, including text beginning with a minus sign.
   - Use canonical schema headers for valid zero-row exports.
4. Interface:
   - Rename the copy action to **Create Full Database Backup**.
   - Require the returned structural manifest before the UI reports backup verification.
   - State that Full Restore replaces application data values, not spreadsheet presentation settings such as formatting, column widths, validations, protections and filter views.
   - Surface independent-journal status in uncertain restore messaging.
5. Regression tests for the above contracts.

### Explicitly out of scope
- No database schema, tab, column, header, row, record, ID or historical-data changes.
- No new user-facing export datasets or backup/restore features.
- No automatic rollback or claim of transactional/atomic multi-tab restore.
- No Start Fresh behavior changes.
- No live Google Sheets/Drive backup, restore, CSV export or Start Fresh operation.
- No Apps Script deployment, merge, production operation or paid service.

## 3. Implementation record

| Area | Implementation |
|---|---|
| Backup | Shared script lock; reopen copy; verify tab order, dimensions and headers; return structural manifest. |
| Restore validation | Procurement and Financial semantic checks added to buildDatabaseImportPreflight_; source values are validated, not rewritten. |
| Restore journal | Per-operation Script Properties journal records start, table start/completion, completion and failure events independently of Audit_Logs. |
| Mutation uncertainty | Schema and data mutation flags are set before destination mutations. |
| CSV | Typed numeric values bypass text formula escaping; schema headers are supplied for zero-row exports. |
| UI | Backup wording, verification requirements and restore presentation-scope disclosure aligned to backend behavior. |

### Source and test commits
- Backend backup/journal: eba729040ee27184714e9cee52f7af62de3a2f9a
- Restore semantic validation: 3ae39263a1ff207120dd54533222279a6555e2b4
- CSV implementation: cfaca69a7f2fe826222f8fda3477a268bfa80089
- Backup/restore UI disclosure: c84fd0fe6f4a3447141729d8660555c6f7833160, f94d854e6e48496874d3aec1cdbdcb4f6e888b7e
- Final backup endpoint implementation: 335a980a0315617bcdc558a52792689d7331cf0f
- Additional restore semantic and backup/journal tests: 519787834e22cb4e6f95065c08779ccad419321e, e24669c76541a2929c697a39712ebecb2d0d8446
- Backup API contract test alignment: fd1286b449d25ea0d3231276c85ee14b2756087d
- CSV tests: af5b158477e5d9973d5f6449bd7231b0f560333a, f3ef7160dbf027ff62842db4cedb399b5ac8e957
- Restore preflight tests: 1f3cfae8d6a0f6fec026735126557455a6eb56f9
- Backup/restore hardening tests: f545ebacaa8823e42511cd69772980da96085e0f

## 4. Acceptance criteria

- [x] Focused database preflight, CSV contract and database transfer hardening tests pass.
- [x] Relevant consolidated source/API regression workflows pass on the exact resulting branch head.
- [x] Initial failures were traced to missing test mocks and journal event-size growth; the source/test corrections were applied. The final exact-head run passed.
- [x] Source review confirms the complete Code.gs file, backup verifier, restore API, restore journal and downstream API sections remain present.
- [x] UI copy and backend response contract are consistent.
- [x] Exit audit records residual limitations and separates source/mock evidence from live acceptance.

## 5. Known limitations and operational cautions

- Backup verification is structural (tab order, dimensions and headers), not a full cell-by-cell checksum. It does not prove spreadsheet presentation settings or every cell value independently.
- Script Properties journal entries are compact and bounded per operation. They are independent of the restored Audit_Logs table but remain subject to Apps Script property quotas and retention limits.
- Restore remains sequential and non-atomic. On an uncertain post-write failure, operators must not retry blindly; use the identified backup and inspect the independent journal and destination state.
- Restore copies application data values and schema headers; it does not restore formatting, column widths, data validation rules, protections or filter views.
- Source/mock CI cannot certify actual Apps Script runtime, Drive permissions, live Google Sheets behavior, browser rendering or identity/role acceptance.

## 6. Exit audit

**Current disposition:** Source-level WP-SI09 exit criteria are met. All 15 triggered workflows passed across final source commit 335a980a0315617bcdc558a52792689d7331cf0f and backup-contract test follow-up fd1286b449d25ea0d3231276c85ee14b2756087d; key suites: Database Import 31/31, WP-SI02 197/197 and WP-SI01 344/344. See DOCUMENTATION/WP-SI09_EXIT_AUDIT.md. No live operation has been performed. PR #109 remains Draft/Open/Unmerged; no deployment or merge is authorized by this work package.
