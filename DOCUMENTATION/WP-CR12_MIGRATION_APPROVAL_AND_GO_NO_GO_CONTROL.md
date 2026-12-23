# WP-CR12 — Migration Approval & Go/No-Go Control Package

**Date:** 2026-12-23  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Status:** Fresh live audit Gate 1 passed; backup/staging Gates 2–3 and live migration remain unauthorized  
**Related work:** WP-CR08, WP-CR09, WP-CR10, WP-CR11

## 1. Purpose and decision boundary

This package defines the evidence and decision controls required before the proposed header-only schema-v8 migration can be considered for execution. It is a governance package, not an execution authorization.

The 2026-12-23 owner-run live read-only audit is now current evidence for Gate 1. It confirms the target workbook identity and exactly the 14 approved missing headers, with no duplicates, blanks, unexpected headers or order drift. The migration preflight returned `READY_FOR_STAGING_ONLY`, with no blockers and `liveMutationAuthorized: false`.

**Current decision: PASS for Gate 1 only; NO-GO for live mutation.** Backup integrity/recovery Gate 2 and disposable staging Gate 3 remain outstanding. No production Apps Script adapter is approved, and no explicit authorization for Drive backup/staging operations or the exact live migration has been given.

## 2. Fixed migration scope

The only proposed physical changes are these 14 header additions, at canonical schema-v8 positions, and only if fresh preflight proves that each target tab's existing headers are a unique, nonblank, ordered subsequence of its canonical header list.

| Physical tab | Proposed header additions | Count |
|---|---|---:|
| Projects | `Rollup_Weight_Basis` | 1 |
| Activity | `Progress_Measurement_Method`, `Target_Quantity`, `Actual_Quantity`, `Unit_Of_Measure` | 4 |
| Task | `Progress_Measurement_Method` | 1 |
| Progress_Updates | `Evidence_Reference` | 1 |
| Weekly_Reports | `Report_Status`, `Voided_At`, `Voided_By`, `Void_Reason`, `Corrects_Report_ID`, `Snapshot_Source`, `Snapshot_As_Of` | 7 |
| **Total** | **Exact allowlist only** | **14** |

The canonical source of header order is `SOURCE_CODE/DatabaseSchema.gs` (schema version 8). The live physical tab names and actual header rows must be re-read; do not substitute aliases or the historical sample workbook.

No historical data backfill is included. Existing rows under the new columns remain blank. No existing header may be renamed, deleted, reordered, overwritten, or repurposed. No other schema or workbook change is in scope.

## 3. Evidence required before a go decision

### Gate 1 — Fresh read-only live audit

The audit evidence must include:
- Target spreadsheet name and ID, captured at execution time and reviewed for correctness.
- Audit timestamp and executing account/role.
- All 30 application-owned tabs, required/optional status, actual tab presence and ordered header rows.
- Exact missing, unexpected, duplicate, blank and out-of-order header findings.
- Used row/column dimensions and row counts for the five affected tabs.
- Confirmation that workbook-only `Roles` and `Import_Export_History` remain present and outside application schema mutation scope.
- Confirmation that `PMO_Digest_Dispatches` is treated as optional/lazy-created.
- A comparison against the schema-v8 manifest, not against an assumed or stale baseline.

**Pass rule:** Exactly the 14 approved fields are missing, with no other header or tab anomalies, and every existing header sequence is eligible for canonical insertion. Any variance means STOP and re-baseline; do not expand scope silently.

### Gate 2 — Backup integrity and recovery readiness

Required evidence:
- Full native spreadsheet backup copy ID, URL/location, creation timestamp, source identity and operator.
- Reopened backup inventory compared with a consistent pre-copy source snapshot.
- Comparator result `MATCHED`, zero mismatches, complete snapshot shapes, and explicit coverage statement for every inventoried tab/cell.
- Separate inventory and comparison of supported workbook metadata (such as formatting, validations, protections, named ranges, filters, frozen panes, hidden states, sizing and other relevant features). Any category not captured must be marked NOT VERIFIED, not assumed matched.
- Recovery operator confirms the backup can be opened with appropriate existing access. Do not broaden sharing automatically.
- If copy creation or verification has an uncertain result, record the copy ID if available and reconcile before attempting another copy.

The existing `verifyDatabaseBackupCopy_()` is structural-only. Its `verified` result alone is insufficient for this gate. The pure WP-CR11 comparator is not a collector and does not prove restoreability by itself.

### Gate 3 — Disposable staging rehearsal

Use a separate disposable copy of the verified backup; never rehearse against the live workbook or the sole recovery copy.

Required evidence:
- Staging copy identity and baseline inventory.
- Applied changes exactly match the 14-field allowlist and canonical positions.
- Post-rehearsal schema diagnostics pass for all 30 application-owned tabs (469 ordered schema-v8 headers in total), with required/optional tab semantics unchanged.
- Existing cell values and formulas, row counts, unrelated tabs and supported workbook metadata remain unchanged; the only expected differences are the 14 new header cells and corresponding affected-tab column dimensions.
- `Roles` and `Import_Export_History` remain present and untouched.
- Safe consumer checks pass, including progress measurement/roll-up, `Progress_Updates` evidence contract, Weekly Report schema validation and digest/dashboard source resolution.
- No use of broad `runPMSecurityMigration_()`; no restore operation as a migration shortcut.
- Staging artifact retention/disposal is recorded and follows an explicitly approved handling decision.

**Pass rule:** No unexplained differences, missing evidence category, failed consumer check or uncertain outcome. Otherwise NO-GO.

## 4. Production execution prerequisites

Even if Gates 1–3 pass, live execution remains prohibited until all of the following are true:

1. A production-specific adapter has been separately reviewed for exact target identity, lock acquisition/release, read-only revalidation, header insertion, journaling, post-write verification, error handling and authorization.
2. The adapter's tests prove it cannot target another spreadsheet, cannot add fields outside the allowlist, cannot perform backfill, and fails closed on drift or uncertainty.
3. A final execution manifest lists every insertion with physical tab, header, canonical 1-based column position and expected pre/post header sequence.
4. A recovery operator, recovery window, backup identity and incident stop procedure are confirmed.
5. The user explicitly authorizes the exact target spreadsheet and exact 14-header-only operation after reviewing all evidence.

WP-CR10's dependency-injected runner is a testable adapter contract, not an approved production adapter. Its `liveMutationAuthorized: false` invariant remains in force. No live adapter or endpoint may be inferred from this approval package.

## 5. Explicit decision record

Complete this record only after the evidence package is presented. Blank fields mean no authorization.

| Decision field | Required entry |
|---|---|
| Target spreadsheet name and ID | **Not yet supplied / revalidated** |
| Fresh audit evidence reference and timestamp | **Pending** |
| Backup ID and integrity result | **Pending** |
| Staging copy ID and rehearsal result | **Pending** |
| Exact migration manifest reviewed | **Pending** |
| Recovery operator and recovery window | **Pending** |
| Decision | **NO-GO — default until all gates pass** |
| Authorized operation | **None** |
| Authorization date/time | **Not authorized** |
| Authorizing user confirmation | **Not provided** |

The final approval request must be a separate, direct confirmation after presenting the evidence. General instructions such as “continue”, “okay”, or approval of this document do not authorize a live spreadsheet write.

## 6. Stop conditions

Stop without further writes if any of the following occurs:
- Target identity cannot be independently confirmed.
- Fresh live audit differs from the 14-field historical baseline or reveals any duplicate, blank, unexpected, reordered or additional missing header.
- Backup is not fully reopened and reconciled, or an inventory category is unavailable.
- Staging produces any unexplained difference or consumer test failure.
- Lock cannot be acquired/released with a known outcome.
- Header state changes between preflight and an insertion.
- A write or journal result is uncertain.
- Production adapter behavior or recovery readiness is not proven.
- Explicit authorization is absent, ambiguous or does not name the exact target and scope.

On uncertainty, preserve evidence and journal, stop, and perform read-only reconciliation. Never blindly retry, automatically delete inserted columns, or invoke full restore as an automatic rollback.

## 7. Out-of-scope actions

This package does not authorize or perform:
- Live Google Sheets reads or writes, backup creation, staging-copy creation or deletion.
- Apps Script runtime execution or production adapter installation.
- Any historical data backfill or change beyond the 14 headers.
- `runPMSecurityMigration_()`, full restore, import/export execution or workbook redesign.
- Trigger changes, digest dispatch, email, deployment, merge or paid services.

## 8. Exit criteria and disposition

- [x] Current migration design and exact 14-field scope consolidated.
- [x] Historical evidence explicitly distinguished from a fresh live audit.
- [x] Backup and staging evidence requirements defined.
- [x] Production adapter and explicit authorization prerequisites defined.
- [x] Stop conditions and uncertainty handling defined.
- [x] Decision record left blank / NO-GO by default.
- [x] Fresh read-only live audit completed; exact 14-field allowlist confirmed; preflight `READY_FOR_STAGING_ONLY` with no blockers.
- [ ] Full backup integrity evidence accepted.
- [ ] Disposable staging rehearsal accepted.
- [ ] Production adapter separately reviewed and approved.
- [ ] Exact live migration explicitly authorized.
- [ ] Live migration and post-migration acceptance completed.

**Disposition: GATE 1 PASSED — GATES 2–3 PENDING — LIVE EXECUTION NOT AUTHORIZED.** The fresh audit does not create or imply approval for a backup copy, staging copy, or production write.


## 9. Latest live audit addendum — 2026-12-23 11:33 AM local

The owner supplied a further read-only audit after manually inserting and repositioning the 14 approved headers and after the optional digest-dispatch tab appeared.

- Audit timestamp: `2026-12-23T03:33:58.731Z`.
- Target workbook identity confirmed: `CENTRAL PROJECT REPORTING DATABASE` / `1pjhm_CfPMlFgXdiV79gCCBVL8uBalOE1F1IbJu78SVo`.
- All 30 expected application tabs are present; no required or optional application tab is missing.
- `Roles` and `Import_Export_History` remain present as workbook-only tabs.
- No header mismatches; all five migration-target tabs report canonical ordering and exact header counts.
- Preflight is `READY_FOR_STAGING_ONLY`, with no blockers and no proposed operations because the 14 headers are already present.
- Audit was read-only; no migration was performed or authorized.

This is a Gate 1 pass only. Gate 2 full backup integrity/recovery, Gate 3 disposable staging rehearsal, production adapter review and explicit target-specific authorization remain outstanding. The independent digest schedule status is not certified by this schema audit.
