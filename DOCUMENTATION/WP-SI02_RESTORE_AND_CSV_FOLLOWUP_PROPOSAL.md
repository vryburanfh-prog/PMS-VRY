# WP-SI02 Follow-up Proposal — Full Restore Scope and Scoped CSV Contract

**Status:** Approved by the user on 2026-12-19. Source/mock implementation pass 01 completed; live acceptance remains excluded.  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Date:** 2026-12-19

## 1. Purpose

This proposal isolates the two remaining source-level decisions after the approved D01–D16 implementation:

- **D17 — Complete the 28-tab application-owned restore design** (follow-up to the partially implemented D10).
- **D18 — Reject unsupported scoped CSV dataset keys and distinguish unavailable reads from valid empty exports** (the deferred SI02-F20).

External/manual workbook consumer uncertainty is not a code decision. It remains Unknown until additional workbook evidence is supplied.

## 2. D17 — Full application-owned restore

### 2.1 Proposed scope

Define a full application-owned restore as replacement of all **28 schema-v2 application-owned tabs / 421 ordered fields**. The three optional/lazy application tabs are included:

- Escalations
- PMO_Snapshots
- Client_Presentations

Workbook-only `Roles` and `Import_Export_History` remain outside the 28-tab application schema and must be preserved, not cleared or rewritten, unless a separate decision explicitly adopts them.

The current 25-table importer must continue to be described as a 25-table import, not a full restore. The existing full spreadsheet backup remains the recovery source; it does not make the 25-table importer a 28-tab restore.

### 2.2 Proposed preflight contract

Before any mutation, require a source and destination classification report that:

1. Identifies all 28 application-owned tabs and their exact ordered schema-v2 headers.
2. Distinguishes a valid empty tab from a missing tab, malformed header, duplicate header, duplicate identifier or unreadable tab.
3. Validates all 421 fields where enforceable, including field types, requiredness, enums, numeric/date constraints and approved canonical/legacy aliases.
4. Validates complete cross-table relationships and the exact Progress_Updates target tuple / parent chain.
5. Validates Project_Assignments paired fields and Phase 10 Procurement/Financial identity/value conflicts using the approved adapters.
6. Reports formulas, unknown tabs and workbook-only tabs without silently deleting or adopting them.
7. Performs no writes and does not create missing tabs during preflight.

**Open policy question:** if one of the three optional application tabs is absent in the source or destination, should restore block pending correction, or should an explicitly approved “absent means empty” mode be available? Default recommendation: **block**; never infer that absence means delete/clear.

### 2.3 Proposed mutation and recovery contract

- Acquire the same cooperative ScriptLock used by the other database mutations.
- Re-run the complete preflight while holding the lock.
- Create and verify a full destination spreadsheet backup before the first mutation.
- Record a restore operation ID and start audit/journal entry.
- Replace only the 28 application-owned tabs, with per-tab start/completion journal entries and exact completed/attempted table reporting.
- Preserve workbook-only tabs and unrelated spreadsheet content.
- Treat the multi-tab operation as sequential and **non-atomic**. Do not claim a transaction or automatic rollback.
- On any uncertain post-mutation failure, return explicit **DO NOT RETRY** state, backup reference, operation ID, stage, and completed/attempted tabs. Recovery must be operator-directed from the verified backup under a separately documented procedure.
- Do not run restore against live Sheets as part of source-level acceptance.

### 2.4 Required source-only tests

- Exact 28-tab coverage and 421-header ordered parity.
- Missing/duplicate/malformed optional tab and absent-versus-empty behavior.
- Workbook-only tab preservation.
- Field type, enum, range, date and alias-conflict validation.
- Progress_Updates target tuple, direct Module→Task, nested Activity→Task and parent-chain checks.
- Permission/authorization and lock contention.
- Failure injection before mutation, at each tab boundary, and at journal/audit stages.
- Backup failure and backup-audit uncertainty.
- DO NOT RETRY response, backup reference and precise partial-state metadata.
- No test may invoke live spreadsheet operations.

## 3. D18 — Scoped CSV dataset-key and read-availability contract

### 3.1 Proposed behavior

- Accept only the explicit dataset keys advertised by the scoped CSV export UI and supported by the server.
- Reject blank, unknown, malformed and case/alias-mismatched keys before any data read. Never fall through to Projects.
- Preserve a valid zero-row export as a successful empty dataset.
- Treat missing tab, invalid header/schema, permission denial, source read exception or unavailable source as a distinct failure; do not return a successful empty CSV.
- Do not write a successful export audit event when no valid export was produced. If audit persistence fails after a file/payload is produced, expose an explicit uncertain result rather than disguising it as a normal success.
- Preserve existing CSV quoting, delimiter/newline escaping and formula-injection protection.

### 3.2 Required source-only tests

- Every supported dataset key maps to exactly one intended dataset.
- Unknown, blank, whitespace, malformed and differently-cased keys are rejected.
- A valid empty dataset produces a zero-row result.
- Missing tab, header mismatch, denied permission and thrown read errors are unavailable/error states, not empty exports.
- No Projects fallback occurs for an unknown key.
- CSV formula escaping and existing export permissions/audit behavior do not regress.

## 4. Shared constraints

- No schema/header change, historical rewrite, data cleanup or alias deletion.
- No live Google Sheets reads/writes, backup/import/restore/Start Fresh, trigger execution, email dispatch, browser/identity acceptance or production operation.
- No deployment, merge, paid service, billing change or destructive test.
- Keep implementation on the existing approved branch and use free source/mock tests only.
- D17 and D18 must be approved independently or together by an explicit user decision before implementation.

## 5. Approval record

| Decision | Current state | Required action |
|---|---|---|
| D17 — 28-tab full restore | Approved and implemented at source/mock level | Source/mock regression passed; live restore not executed |
| D18 — scoped CSV key/read contract | Approved and implemented at source/mock level | Source/mock regression passed; no live export executed |
| External/manual workbook consumers | Unknown | Supply additional workbook evidence if this is to be resolved |

**Implementation outcome:** D17 and D18 are implemented without schema/header changes. WP-SI02 remains In Progress because external/manual workbook consumers remain Unknown and live/runtime acceptance is excluded.

## 6. Implementation pass 01 — 2026-12-19

### D17 delivered
- The restore plan is derived from all 28 schema-v2 application-owned tabs / 421 ordered fields, not only DB_CONFIG's 25 core tabs.
- Escalations, PMO_Snapshots and Client_Presentations are included. If any of the 28 source or destination application tabs is absent, preflight blocks; absence is not interpreted as an empty tab.
- Roles, Import_Export_History and unrelated destination tabs are not included in the write plan and remain preserved.
- Preflight remains read-only and checks exact ordered headers, duplicate/blank headers, duplicate primary IDs, formulas, known required fields, supported enumerations, machine-checkable numeric/date fields, Project/WBS/dependency/Progress target relationships and known workload/assignment/report semantics.
- A full spreadsheet backup is created and re-opened through Drive before the first destination mutation. Each application tab receives start/completion audit journal events. The 28-tab operation remains sequential and non-atomic; partial failures return RST operation ID, backup reference, exact completed/attempted tab, stage and DO NOT RETRY instruction.
- Added explicit apiRestoreDatabaseFromGoogleSheet and apiPreviewDatabaseRestoreFromGoogleSheet endpoints. Former Import API names remain backward-compatible aliases.
- Database transfer UI now describes a full 28-tab restore and explicitly states the workbook-only preservation and missing-tab blocking rules.

### D18 delivered
- Only exact portfolio, workload, procurement, and financials keys are accepted. Blank, whitespace-padded, unknown and differently-cased keys are rejected before data reads.
- Unknown keys cannot fall through to Projects. Valid zero-row results remain successful.
- Source read/schema/permission failures propagate as errors rather than becoming successful empty exports. CSV serialization completes before success audit; audit failure returns an explicit uncertain non-download response.
- Existing CSV escaping and formula-injection protections remain unchanged.

### Source/mock CI evidence at checkpoint 606693af12dc5ecf1a526373c57b32ac4e19664d
- WP-SI02 Source Integrity Regression — run 50493238453: success (126/126 tests).
- Database Import Preflight and Recovery Regression — run 50493238509: success (14/14 tests).
- WP-SI01 Consolidated Source Regression — run 50493238477: success (230/230 tests).
- Project Progress and Client Presentation Security Regression — run 50493238441: success.
- WBS Consumer Parity Regression — run 50493238408: success.
- WBS Leaf Regression — run 50493238375: success.
- Dependency and Archive Recovery Regression — run 50493238366: success.
- Weekly Report Contract Regression — run 50493238473: success.

These are free GitHub Actions source/mock tests only. No live Google Sheets, Drive backup, import, restore, Start Fresh, Apps Script runtime, browser, identity, trigger, email, deployment or merge operation was performed. D17/D18 are source-level complete, not production-accepted.
