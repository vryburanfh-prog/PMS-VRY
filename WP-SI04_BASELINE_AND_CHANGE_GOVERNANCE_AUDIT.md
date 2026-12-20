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
2. Explicit weighted recalculation now creates a revision only when baseline-defining state differs from the latest approved baseline. Unchanged recalculations do not create duplicate revisions.
3. Weekly Report edits are permission-checked and audited but overwrite the same Report_ID; they are not immutable revision snapshots.
4. The baseline snapshot includes active dependencies; inactive dependency history remains in the dependency/audit records, not as active baseline relationships.
5. Baseline capture is not a single atomic transaction with every WBS row mutation. Its uncertainty state and reconciliation instructions are therefore material controls.

## 6. Earlier verification history

- Code commit: 60d9c65f36e016099f60cf4a3860d41fecd52349.
- Regression commit: b8ad8fb7e18ab715d59975a6531bb7dbaaaaa671.
- WBS Consumer Parity 136/136 (run 50568709029).
- WP-SI01 Consolidated 266/266 (run 50568708973).
- WP-SI03 Progress Measurement 11/11 (run 50568691254).
- WP-SI02 Source Integrity 151/151 (run 50568691334).
- Additional suites: Database Schema 49/49; Database Import 17/17; WBS Leaf 104/104; Weekly Report 7/7; Composite Permission 16/16; Dependency/Archive 9/9; Project Progress/Presentation Security 36/36.

All are zero-cost Node source/mock tests. No Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance is claimed.


## 7. Approved change-aware revision policy — 2026-12-20

The programme owner approved the recommendation that a weighted recalculation must not create a duplicate baseline revision when baseline-defining state is unchanged.

Implemented on the active branch:
- Compare latest approved baseline against current Project progress configuration, project baseline/planned schedule dates, Module/Activity/Task structural and weighting fields, target/method fields, and active dependency definitions.
- Normalize object key order and row ordering before comparison.
- Exclude operational actual/progress/status/timestamp/audit fields so normal execution progress does not trigger a baseline revision.
- Detect deferred manual WBS weight edits because weight fields remain part of baseline-defining state.
- Create the initial baseline if none exists; create a revision on a detected baseline-defining difference; otherwise return unchanged/no-new-revision.
- If latest stored snapshot is malformed, fail closed and require inspection rather than silently creating another revision.
- Explicit manual baseline capture remains unchanged and can still create a revision.

New baseline snapshots store project-level schedule baseline/planned dates. Existing snapshots without this field cause a one-time refresh revision on the next approved weighted recalculation because their project-schedule baseline state cannot be proven from the older snapshot.

Implementation commits: d903efe252ef1bd1e2404ddb810ca2ebd3285d5e; d3f686ad4c18ef11d453258d4bdbd7051ab709ab. Regression tests commit: acd52b01127b3321d3afee0ccc21abd76eb499bd. Exact-head CI passed on the initial SI04-F13 test set; expanded edge-case CI is recorded below.


## SI04-F13 final source review and expanded regression — 2026-12-20

The final source review confirms that `DB_CONFIG.TABS.ACTIVITIES` maps to the `Task` sheet and `SUB_WBS` maps to the `Activity` sheet; the comparison therefore covers the approved Project → Module → Activity → Task hierarchy. `apiCreateProjectBaselineLocked_` snapshots exactly the Project's Module, Activity and Task rows plus active `Schedule_Dependencies`; it does not snapshot separate financial, risk, change, resource or procurement collections, so those are not part of this progress/schedule baseline comparison contract.

The normalizer compares complete WBS row records after excluding operational actual/progress/status/timestamp/audit fields and free-text notes/comments/remarks. It retains identity, parent links, weights, target quantities, measurement methods, dates/durations and other structured planning fields. Dependency comparison is limited to active dependency rows. New tests additionally cover measurement method/target changes, roll-up basis changes, row-order invariance and malformed latest snapshots (fail-closed).

## SI04-F13 exact-head verification — 2026-12-20

Code commit: `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`. Regression test commit: `b1368e4b00527fc66baff0265e4bbac0db7e8f37`.
- WP-SI01 Consolidated Source Regression: 270/270 passed, run `50570765697`.
- WBS Consumer Parity Regression: 140/140 passed, run `50570765686`.
- WP-SI02 Source Integrity: passed, run `50570755038`.
- WP-SI03 Progress Measurement Contract: passed, run `50570755054`.
- Project Progress / Client Presentation Security: passed, run `50570755004`.
- WBS Leaf, Database Schema, Database Import, Weekly Report and Dependency/Archive Recovery: passed, runs `50570755006`, `50570755052`, `50570755030`, `50570755044`, `50570755179` respectively.

All are zero-cost GitHub Actions Node source/mock tests. They do not constitute Apps Script runtime, browser, live Sheets/Drive, identity/role or production acceptance.


## Expanded SI04-F13 regression verification — 2026-12-20

Expanded regression test commit: `ece1bcd3cece4c3b86b930b9f4f818258de136b6`.
- WP-SI01 Consolidated Source Regression: **270/270 passed**, 0 failed, 0 skipped — run `50571309424`.
- WBS Consumer Parity Regression: **140/140 passed**, 0 failed, 0 skipped — run `50571309429`.

Expanded cases include measurement-method/target changes, roll-up-basis changes, WBS row-order normalization and malformed latest snapshot fail-closed behavior. The tested production source remains commit `4e3e6ad19a7e6ef813248ea5f9f80712d414adce`; the additional commit changes tests only. Earlier affected suite passes remain listed above.
