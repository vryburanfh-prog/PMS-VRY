# WP-SI02 Follow-up Proposal — Full Restore Scope and Scoped CSV Contract

**Status:** Draft for explicit approval. No implementation is authorized by this document.  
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
| D17 — 28-tab full restore | Draft proposal only | Explicit approval before implementation |
| D18 — scoped CSV key/read contract | Draft proposal only; SI02-F20 remains unchanged | Explicit approval before implementation |
| External/manual workbook consumers | Unknown | Supply additional workbook evidence if this is to be resolved |

**No code or schema change is made by this proposal. WP-SI02 remains In Progress.**
