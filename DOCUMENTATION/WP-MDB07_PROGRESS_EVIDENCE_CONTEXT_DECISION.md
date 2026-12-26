# WP-MDB07 — Explicit Progress Evidence Context Contract

**Status:** Implemented and compatibility verified  
**Date:** 2026-12-26  
**Source:** `SOURCE_CODE/Database.gs`  
**Regression:** `tests/progress_evidence_context.test.js`

## Decision

Progress projection functions may receive an explicit `Progress_Updates` row array from the caller that owns the storage context. This is required for multi-database consumers so binary milestone evidence is evaluated only against the authorized PROJECT database.

The optional argument is propagated through:
- `hasApprovedProgressEvidenceForTask_(task, progressEvidenceRows)`
- `getEffectiveTaskActualProgress_(task, method, progressEvidenceRows)`
- `buildProjectWbsProgressProjection_(project, mainWbsList, subWbsList, activities, progressEvidenceRows)`

## Behavior

- If the argument is an array, it is authoritative. An empty array means no approved evidence exists. No generic reader is called.
- If an explicit non-array is supplied, throw `PROGRESS_EVIDENCE_ROWS_INVALID`; do not silently fall back.
- If the argument is omitted (`undefined`), retain the prior legacy generic-table fallback so existing single-workbook callers do not break.
- Matching remains constrained to both Project_ID and Activity_ID, Approval_Status exactly `Approved`, a nonblank Evidence_Reference or Notes value, and Reported_Progress_Pct equal to 100.

## Scope

This is a dependency-injection compatibility change only. It does not change measurement formulas, status values, schema, headers, log retention, evidence approval policy or writer workflows. The first context-bound consumer is `apiGetGanttAndBaselines`, which passes PROJECT-local `Progress_Updates` rows to the WBS projection.

## Verification

Six checked-in tests passed in the isolated compatibility harness. They prove that explicit evidence does not invoke the legacy reader, empty/mismatched evidence is not accepted, omitted arguments preserve legacy behavior, invalid explicit input fails closed, milestone Task progress uses the passed rows, and the WBS projection forwards the same evidence snapshot to Task evaluation.

This is mocked compatibility evidence only. Native Node and Apps Script runtime remain unverified; no live Google resource was accessed.
