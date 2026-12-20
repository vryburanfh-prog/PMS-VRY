# WP-SI04 — Baseline & Change Governance Audit

**Status:** Source-level governance implemented; final exit review in progress  
**Date:** 2026-12-20  
**Branch:** pms-modernization/workspace-actions-and-compact-forms

## 1. Current baseline contract

Baseline snapshot schema v2 records:
- Project progress method and roll-up weight basis.
- Capture timestamp and status date.
- Project Module, Activity and Task rows, including archived WBS rows.
- Active schedule dependencies.
- Baseline identity, revision and audit metadata.

Baseline creation is a new revision record; it is not a live database migration or deployment.

## 2. Approval and revision triggers

| Change | Required control | Current source behavior |
|---|---|---|
| Project Progress_Method / Rollup_Weight_Basis | WBS approval, recalculation, audit and baseline revision | Implemented; previous policy is restored if recalculation fails. |
| Module / Activity / Task weight-only edit | WBS approval and audit | Manual weighting defers recalculation and baseline capture until explicit approved Project recalculation; other bases recalculate and capture after successful save. |
| Activity moved to another Module | WBS approval before persistence; roll-up; new baseline revision | Implemented in apiSaveSubWbsLocked_. Child Task Module references are synchronized with compensation/audit safeguards. |
| Task moved to another Module or Activity | WBS approval before persistence; manual allocation preflight; roll-up; new baseline revision | Implemented in apiSaveActivityLocked_. |
| Structural reparent combined with manual weight change | Structural change takes precedence; validate allocations, recalculate and capture revision | Implemented. Manual weight-only edits retain their existing deferral. |
| Explicit weighted recalculation with no policy change | Existing behavior creates a baseline checkpoint | Retained; whether every recalculation should create a new baseline remains a policy question. |

## 3. Structural reparent protections

- Activity reparent detects the Module parent change and requires WBS_Schedule approval before persistent mutation.
- Child Tasks must have consistent Project and old Module references before the move.
- Manual sibling allocations are simulated and validated before Activity reparent.
- Child Task Module references are synchronized with compensating recovery if the parent update fails.
- Task reparent detects changes to Main_WBS_ID and/or Sub_WBS_ID and requires WBS_Schedule approval before mutation.
- Task reparent preflight simulates the target assignment and validates Module allocation, Module child Activity/direct-Task allocation, and Activity Task allocation under manual weighting. Invalid allocation is rejected before the Task row is changed.
- Both structural paths execute Project roll-up and then capture a baseline revision. A structural reparent forces roll-up even when a manual weight change is bundled into the same save.

## 4. Uncertain and partial outcomes

- Baseline capture is separately reported in the API response.
- If baseline persistence/audit has an uncertain outcome, the response does not claim success; a failure audit directs inspection of Project_Baselines and Audit_Logs.
- The approved structural save is not silently rolled back solely because baseline capture failed after a successful roll-up. The persisted parent, roll-up and baseline state require controlled reconciliation.
- Activity/Task partial-write and child-reference compensation paths remain in place. Roll-up failure is separately audited and does not produce a false successful baseline response.

## 5. Known governance limitations

1. Manual weight-only edits intentionally remain deferred until an approved recalculation. Operators must not treat the save response as a completed baseline revision.
2. Explicit weighted recalculation currently creates a baseline checkpoint even if the method is unchanged. A future policy decision may distinguish recalculation from baseline revision.
3. Weekly Report edits are permission-checked and audited but overwrite the same Report_ID; they are not immutable revision snapshots.
4. The baseline snapshot includes active dependencies; inactive dependency history remains in the dependency/audit records, not as active baseline relationships.
5. Baseline capture is not a single atomic transaction with every WBS row mutation. Its uncertainty state and reconciliation instructions are therefore material controls.

## 6. Verification

- Code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349.
- Regression commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity 136/136 (run 50568709029).
- WP-SI01 Consolidated 266/266 (run 50568708973).
- WP-SI03 Progress Measurement 11/11 (run 50568691254).
- WP-SI02 Source Integrity 151/151 (run 50568691334).
- Additional suites: Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

All are zero-cost Node source/mock tests. No Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance is claimed.
