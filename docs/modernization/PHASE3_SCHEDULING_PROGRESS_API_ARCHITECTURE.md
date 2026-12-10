# Phase 3 — Scheduling, Progress Standards and API Architecture

**Status:** Phase 3 remains in progress on Draft PR #105. The latest verified source/test head is `a513618f37e85f0a61c8ddb1c131e6a4ad184f98`; all three workflows passed there: Project Controls 413/413, Project Health 171/171, and PMO Snapshot Integrity 177/177. The current PR head contains later documentation-only updates. The branch includes relationship-aware/calendar-aware CPM, method-aware progress, operational EVM APIs, governance workflows, lock-protected change-set transactions, and a V2 request schema registry for 105 endpoints. Both `index.html` and `Presentation.html` dashboard clients route every browser RPC, including login, session bootstrap and logout, through V2; together they reference 93 distinct API endpoints, with 53 used by Presentation and all 53 overlapping the main client set. No direct browser call to legacy `apiDispatch` remains; the server-side dispatcher is retained behind V2 for compatibility. Positive per-domain change-set allowlists restrict generic updates to descriptive/administrative metadata, and generic creates are disabled pending required-field and side-effect validation. Main/Sub and risk Related_Main/Sub WBS references are project/parent validated. Delete preflight protects Main WBS references across WBS, schedule, financial, workload, risk, quality and EVM rows; Activity references across CPM dependencies, EVM evidence, quality inspections/NCRs/acceptance and Unified Actions; Financial Monitoring to EVM Actual Cost links; and Risk to Unified Action links. Matching references with missing project ownership fail closed. Remaining foreign-key families, broader progress/CPM side effects, endpoint-specific nested API schemas, endpoint-wide idempotency/transaction metadata, resource calendars/leveling, and deployed runtime acceptance remain open. No production deployment, live spreadsheet migration, live data mutation, or paid API use has occurred.

**Migration procedure:** See [Phase 3 Schema Migration and Release Runbook](PHASE3_SCHEMA_MIGRATION_RUNBOOK.md). The migration is prepared but not executed.

**Baseline:** `main` at `d1e2c704e7e906d88d9a3a4c29635e2243edc2ca` (2026-12-03).  
**Branch:** `pms-modernization/phase3-scheduling-progress-api-foundation`

## 1. Objective and sequencing

The companion [PHASE3_API_INVENTORY.md](PHASE3_API_INVENTORY.md) records the current Apps Script RPC surface, authorization families, cross-module write paths, and the remaining API contract inventory tasks.

The first Phase 3 workstream establishes a coherent, testable contract across schedule calculation, progress measurement, earned-value inputs, and inter-module APIs. Workflow, change control, approvals, document control, and quality modules must build on these contracts rather than introduce independent calculations or duplicate record identities.

Work sequence:

1. Inventory current source-of-truth fields, Gantt and schedule paths, progress writers/readers, CPM implementations, EVM inputs, API endpoints, permission gates, and tests.
2. Define canonical schedule, progress, baseline, and API contracts without changing live data.
3. Add pure calculation/validation functions and regression fixtures.
4. Adapt existing Apps Script endpoints and UI views to consume shared, versioned contracts.
5. Integrate change/approval/action/quality workflows only after their data ownership and propagation rules are explicit.

## 2. Initial source inventory (verified from current main)

### 2.1 Schedule and CPM

- The repository contains a dependency-free Node module at `src/project-controls.js` exporting `calculateCpm` and `calculateEvm`.
- The Node CPM engine validates unique activity IDs, whole-number non-negative durations, predecessor references, duplicate/self dependencies, and dependency cycles. It computes early/late offsets, total float, and critical activities.
- Its documented unit is whole working-day offsets; it does not itself convert offsets to calendar dates.
- The Apps Script CPM summary in `Code.gs` and the Node reference engine in `src/relationship-cpm.js` both support FS, SS, FF, and SF relationships with signed whole-working-day lead/lag, forward/backward passes, total float, critical activities, and cycle/missing/duplicate dependency validation.
- The Apps Script Gantt endpoint consumes the relationship-aware CPM summary. A new parity regression test compares Apps Script and Node offsets for all four relationship types and signed lag/lead.
- The two engines remain separate implementations rather than one shared runtime engine; parity tests must remain mandatory when either implementation changes.
- An immutable project-calendar catalog and compare-and-set project assignment now define working weekdays, holidays, date exceptions, hours per day, and IANA timezone identity. The Gantt endpoint maps CPM offsets to inclusive dates only when a valid calendar assignment and baseline schedule anchor exist.
- Resource calendars, resource leveling, constraints beyond relationship lag/lead, and timezone conversion of timestamp-based schedule fields are not implemented.

**Phase 3 finding:** the branch now has a tested relationship-aware and explicitly calendar-aware scheduling foundation. It is not yet fully industry-grade because resource calendars/leveling, richer constraints, migration/runtime acceptance, and broader baseline-parity scenarios remain open.

### 2.2 Progress measurement

- A shared progress-method registry now defines Approved Activity Weights, Manually Approved WBS Weights, Quantity-Based Accomplishment, Accepted Quantity-Based Accomplishment, and Duration-Based Weighting.
- Accepted Quantity-Based Accomplishment derives activity actual quantity from project-scoped `Quality_Acceptance` records with `Status=Accepted`; pending/rejected evidence does not earn progress, and the source quantity rows are not rewritten.
- The Apps Script roll-up and Node project-controls adapter both apply the selected method. WBS and presentation views receive accepted quantities only when Quality Management view permission is granted; otherwise the result is unavailable.
- True 0% remains distinct from missing/invalid values. Hierarchy, duplicate IDs, cross-project links, weight denominators, and accepted quantity evidence are validated before roll-up.
- Remaining gaps include method-level configuration at activity/WBS granularity, approved normalization when methods differ across work packages, and live Apps Script/Sheets acceptance.

**Phase 3 finding:** progress is no longer treated as one universal percentage formula. The project method is explicit, and accepted quantity is a separately governed measurement basis.

### 2.3 EVM and financial integration

- The pure EVM calculator exists in `src/project-controls.js`.
- The repository explicitly blocks live PV/EV/SPI/CPI/EAC/ETC/VAC inference from aggregate budget, commitment, and actual-spend totals.
- Live EVM requires a versioned, approved, time-phased cost baseline, earned-value measurement rules, actual-cost mapping, control-period cutoff, currency convention, provenance, and approval ownership.
- Missing or zero denominators remain unavailable.

**Phase 3 finding:** connect progress to EV only through an approved objective measurement method and time-phased budget. Do not relabel progress percentage, budget burn, or commitments as earned value.

### 2.4 API and module integration

- Phase 2 added read-only Apps Script endpoints `apiGetProjectControlsInputs(projectId)` and `apiGetPortfolioControlsSummary(filters)`.
- Those endpoints are permission-aware and project-scoped; their new names are registered in the authenticated API allowlist.
- Node adapters remain separate from Apps Script runtime code. Adapters own mapping from source rows to calculation inputs.
- Phase 2 reports preserve unavailable values and suppress schedule/finance-derived fields when the relevant module permission is denied.

**Phase 3 finding:** a common API contract is not yet demonstrated across all legacy and newer modules. The API inventory must cover endpoint name, request schema, response envelope, source modules, record key, permission, read/write behavior, transaction boundary, and tests.

## 3. Required canonical standards

### 3.1 Schedule contract

Every schedule activity must have a stable project-scoped identity and explicit source fields for duration, duration unit, schedule calendar, relationship references, actual dates, forecast dates, and baseline revision. The contract must distinguish:

- Working-day duration from calendar-day duration and elapsed hours.
- Calculated CPM offsets from calendar dates.
- Baseline dates from current forecast and actual dates.
- Approved baseline revisions from working/reforecast data.
- Missing/invalid dates from genuine zero-duration milestones.

Relationship support is explicit: the activity CPM engines currently support FS, SS, FF, and SF relationships with signed whole-working-day lead/lag, validated project-scoped links, cycle detection, and cross-runtime conformance fixtures. Legacy predecessor strings remain FS/zero-lag. Resource calendars/resource leveling and richer constraints beyond the four relationship types are not implemented; they must not be inferred from calendar-day display dates.

A project calendar must be versioned and identify timezone, workweek, workday hours, holidays, exceptions, and calendar precedence. If no valid calendar is assigned, date conversion and date-based forecasts are unavailable. The schedule engine must not silently assume Monday–Friday or a generic holiday set.

#### Project-calendar data contract (implemented in source; live migration not executed)

The new pure calendar module accepts this explicit versioned definition:

| Field | Rule |
|---|---|
| `calendarId` | Required stable calendar identity |
| `version` | Required positive integer; calendar versions are immutable once referenced by an approved baseline |
| `timeZone` | Required valid IANA timezone identifier |
| `workingDays` | Required unique weekday numbers, Sunday = 0 through Saturday = 6 |
| `hoursPerDay` | Required positive value no greater than 24; retained as calendar metadata, not converted into fractional-day CPM duration |
| `holidays` | Optional array of valid ISO `YYYY-MM-DD` dates |
| `exceptions` | Optional array of unique date overrides with explicit `isWorkingDay` booleans; overrides the weekly pattern and holiday list |

The pure calendar module validates this definition and maps whole-working-day CPM offsets to inclusive Gantt date ranges. Both the Node adapter and Apps Script Gantt CPM path support FS, SS, FF, and SF relationships with signed whole-working-day lead/lag, forward/backward passes, float, critical-path membership, and cycle/dependency validation. Cross-runtime fixtures cover all relationship types and positive/negative lag. Apps Script calendar catalog and project assignment APIs are implemented; the Gantt endpoint applies calendar dates only when a valid assigned version and schedule anchor are available. Legacy predecessor strings remain FS/zero-lag. Sub-WBS legacy predecessor fields remain outside the activity-level CPM network. Date-only values use strict ISO dates and UTC date arithmetic; the IANA timezone is validated and retained as calendar metadata.

A pure repository-backed store contract remains as a deterministic test adapter. The Apps Script implementation now persists immutable calendar definitions in `Project_Calendars`, appends compare-and-set project assignments in `Project_Calendar_Assignments`, validates SHA-256 definition hashes, and exposes permission-gated APIs. The additive sheet/header definitions are part of `runPMSecurityMigration_()`; this migration has not been executed. New schedule baseline snapshots use schema version 3 and preserve the assigned calendar ID, version, assignment revision, and definition hash, or an explicit unassigned state. No default workweek or holiday set is invented.

### 3.2 Progress contract

Each measurable WBS/activity item must identify its method, measurement unit, weight basis, source evidence, status date/control period, and responsible update path. Supported methods may include:

- Weighted milestones / weighted steps.
- Units completed (quantity installed or accepted divided by approved total quantity).
- Physical percent complete based on objective field measurement.
- Effort-based completion only where effort is a valid measure of deliverable completion.
- Earned-value credit only under the approved EVM rules and time-phased baseline.

The selected method must be configured per work package/activity where appropriate; methods must not be mixed in a roll-up unless an explicit normalization and governance rule exists. Roll-ups must validate scope membership, duplicate IDs, weight completeness, denominator positivity, project ownership, and as-of date. They must avoid double counting parent and child progress. Missing/invalid inputs make the dependent roll-up unavailable; true 0% is a valid measurement.

Planned progress, actual physical progress, earned progress (EV), and schedule performance (SPI) are separate metrics with separate definitions and provenance.

### 3.3 API contract

New and revised endpoints must use a documented common envelope with:

- Explicit success/failure state and stable machine-readable error code.
- Data payload and data-coverage/unavailable metadata.
- Request/response schema version.
- Project-scoped stable record IDs and declared parent/foreign-key relationships.
- ISO calendar-date and timezone semantics; explicit currency code; percentages in a documented 0–100 convention.
- Distinction among absent, null/unavailable, empty collection, and genuine zero/false.
- Server-side authorization for every source module; no client-supplied permission claims.
- Defined read/write behavior, idempotency strategy where retries are possible, and transaction/rollback boundary for mutations.
- Audit provenance for changes and source references for derived calculations.
- Backward-compatibility and deprecation rules.

Avoid a speculative event bus or external integration platform. Use existing Apps Script/Sheets capabilities and explicit in-process orchestration. Cross-module derived values must be read-only until approved change workflows explicitly authorize baseline/source updates.

## 4. Cross-module relationship map

| Source / owning module | Consumers | Required integration rule |
|---|---|---|
| Project Register | All modules | Canonical Project_ID, ownership, lifecycle, access scope |
| WBS / Activities / Dependencies | Gantt, CPM, progress, EVM, reports | Stable hierarchy, schedule links, baseline revision |
| Progress Monitoring / Daily Logs | WBS roll-ups, Gantt, dashboard, EV, reports | Method-specific evidence, status date, approval state |
| Financial Monitoring | EVM, cost dashboard, forecasts | Currency, control period, actual-cost provenance |
| Risk / Issue / Action | Schedule and portfolio alerts, reports | Project/record link, owner, due date, state |
| Procurement / Resources | Schedule, cost, workload, forecasts | Project/activity allocation and period mapping |
| Change Management | WBS, Gantt, financial baseline, risk, documents | Approved change only; linked impact assessment and immutable prior baseline |
| Quality / Inspection / NCR | Progress evidence, action register, acceptance | Accepted quantities/hold points drive credit only by approved method |
| Document Control | Change, quality, progress, approvals | Stable document/revision identity and access checks |
| Approval Workflow | Change, baseline, document, quality, progress | Authorized decision, immutable decision history, transition guard |

## 5. Acceptance criteria for this workstream

- [ ] One authoritative scheduling contract and consistent results across Node, Apps Script, Gantt, and reports.
- [ ] Dependency validation covers project ownership, duplicates, cycles, unsupported types, lag units, and calendar compatibility.
- [ ] Calendar-based date calculations use an explicitly versioned project calendar and timezone.
- [ ] Baseline/current/forecast/actual schedule values remain distinct and traceable to baseline revision and status date.
- [ ] One configurable progress framework supports approved measurement methods without conflating physical progress, planned progress, and EV.
- [ ] Parent/child roll-ups are complete, non-duplicative, and preserve unavailable versus genuine zero.
- [ ] Progress values reconcile across WBS, Gantt, dashboards, EVM inputs, weekly reports, presentation, and exports.
- [ ] PV/EV/AC and EVM ratios are available only when their approved time-phased source contract is satisfied.
- [ ] API endpoints have documented schemas, common error semantics, stable IDs, permissions, and transaction boundaries.
- [ ] Cross-module synchronization tests prove project scoping, authorization, rollback, and no unintended baseline mutation.
- [ ] Regression tests include hand-calculated fixtures and incomplete/invalid data cases.

## 6. Non-goals and release safeguards

This charter does not authorize a schema migration, production deployment, live spreadsheet writes, new triggers, notifications, external services, paid APIs, or automatic baseline changes. Implementation remains source-level and automated-test driven. Runtime behavior in Apps Script, real Google identities, live Sheets, and deployed browsers remains unverified unless separately and safely tested.

## 7. Initial audit tasks

- [ ] Inventory all Gantt renderers and schedule date calculations in `index.html` and `Presentation.html`.
- [ ] Inventory all progress calculations and writes in `Code.gs`, `index.html`, and `Presentation.html`.
- [ ] Compare native Apps Script CPM with `src/project-controls.js` using identical fixtures.
- [ ] Enumerate API functions, allowlist entries, source sheets, permission checks, and response shapes.
- [ ] Map all project/WBS/activity/dependency/baseline/progress/financial foreign keys and ownership validation.
- [ ] Identify duplicated calculations and drift between legacy and Phase 2 surfaces.
- [ ] Produce a findings register with severity, evidence, safe remediation, and regression coverage before broad refactoring.


## 8. Initial audit findings — 2026-12-03

The following findings come from source inspection of the baseline commit, not live execution.

### Historical P1 finding — Progress roll-up converted unavailable inputs to zero (resolved)

**Evidence:** `Database.gs`, `recalculateProjectProgressEngine_` (baseline lines 524–763).

- The `Manually Approved WBS Weights` path validates weight completeness, but its local percentage helper clamps `Number(value) || 0` into 0–100. Missing or invalid progress can therefore contribute as 0%.
- The other methods use `parseFloat(progress) || 0`, clamp to 0–100, and use a fallback weight of 1 when the configured weight/quantity/duration basis is absent or invalid.
- Quantity-based accomplishment falls back to zero for missing quantity values. The current roll-up can therefore produce a numeric result when source progress/weight coverage is incomplete.
- This conflicts with the intended unavailable-versus-zero reporting contract and can affect persisted Main WBS, Sub WBS, and Project roll-ups.

**Resolution on the current branch:** the persisted progress engine now uses the five explicit methods (Approved Activity Weights, Manually Approved WBS Weights, Quantity-Based Accomplishment, Accepted Quantity-Based Accomplishment, Duration-Based Weighting), rejects unsupported methods and invalid/incomplete required inputs, removes implicit weight 1, preserves genuine 0%, and withholds dependent roll-ups when required child data is unavailable. Partial multi-level writes are compensated. Regression tests cover each method and hierarchy behavior. Live Apps Script/Sheets acceptance remains unperformed.

### Historical P1 finding — Gantt rendering was not driven by the CPM result (resolved)

**Evidence:** `index.html` `renderInteractiveGantt()` and `Presentation.html` `renderInteractiveGantt()`; server endpoint `apiGetGanttAndBaselines()`; CPM summary `buildAppsScriptCpmSummary_()`.

- Both Gantt renderers construct bars from stored WBS/activity baseline and actual/forecast date fields.
- Activity critical styling reads the persisted `Is_Critical` flag; the renderer does not consume the calculated critical activity IDs or float from `buildAppsScriptCpmSummary_()`.
- The Gantt endpoint returns schedule rows and baseline snapshots but does not return the CPM summary. The project-controls endpoint calculates CPM separately for the portfolio/project-controls view.
- Consequently, the Gantt can display a stored/manual critical flag that differs from the CPM calculation. It is not yet one authoritative schedule result across Gantt and controls views.

**Required remediation:** make the validated schedule result an explicit read-only field in the Gantt data contract, use its critical/float outputs consistently, and keep user-entered critical classification separate from calculated critical-path membership. Add fixtures proving identical schedule results across Node and Apps Script.

**Resolution on the current branch (2026-12-03):** `apiGetGanttAndBaselines()` returns the server CPM summary; both `index.html` and `Presentation.html` use CPM-derived forecast offsets, critical membership, and total float. `apiGetProjectWbsAndSchedule()` now returns the same CPM summary, and the WBS tree/export derive CP membership from calculated critical activity IDs rather than the stored `Is_Critical` flag. The manual flag remains separately identified in the Gantt UI. The Apps Script endpoint regression test verifies the CPM contract. This source-level correction does not yet constitute live Apps Script/Sheets acceptance.

### P2 — Two CPM implementations require parity protection

**Evidence:** `src/project-controls.js` and `Code.gs` `buildAppsScriptCpmSummary_()`.

- Both currently support FS/zero-lag and whole-number non-negative duration values.
- Node topological ordering preserves input order among ready nodes; Apps Script sorts ready IDs alphabetically. The numeric CPM values should remain equivalent, but output order may differ.
- Neither implementation applies a project calendar, holidays, timezone conversion, advanced relationship types, or constraints.

**Required remediation:** establish shared conformance fixtures and compare normalized per-activity results, not incidental array order. Do not expand dependency semantics until both implementations and Gantt consumers pass the same test vectors.

### P2 — Gantt date rendering has its own date arithmetic contract

**Evidence:** `index.html` and `Presentation.html` `parseGanttDate()` and `renderInteractiveGantt()`.

- Date-only strings are parsed at local midnight, while timeline tick labels are emitted through UTC ISO conversion.
- Bar width is derived with inclusive calendar-day arithmetic and a minimum one-day visual span; this is a display convention, not the CPM working-day duration.
- The visual schedule currently uses stored date fields and browser-local date arithmetic rather than a versioned project calendar/timezone contract.

**Required remediation:** centralize date-only parsing and rendering semantics, explicitly label inclusive visual spans, and test timezone boundary cases. Do not infer working-day schedule duration from bar width.

### P2 — API contract inventory and migration remain incomplete

**Historical evidence (2026-12-03 initial audit):** `Code.gs` exposed 68 `api*` functions at that baseline. This count is superseded by the current 103 application endpoint declarations across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`; see the 2026-12-04 API inventory checkpoint.

**Current position:** the 108-declaration signature inventory and V2 response envelope exist. V2 validates top-level argument arity/types for 105 endpoints, covering all 93 distinct endpoints referenced across the main `index.html` and `Presentation.html` clients (53 are used by Presentation, all overlapping the main client set). Both clients route every browser RPC, including authentication/session bootstrap/logout, through V2 while preserving legacy callback behavior. No direct browser call to legacy `apiDispatch` remains; the server-side dispatcher is retained as V2's compatibility execution layer. The approved change-set endpoint validates its nested request after project authorization; the V2 pre-auth gateway validates top-level argument shape only. Other endpoint-specific nested request/response schemas, delegated authorization mapping outside these clients, and endpoint-wide idempotency/transaction metadata remain open.

## 9. Prioritized engineering sequence

1. Add direct test coverage for the persisted progress engine and reproduce the unavailable-to-zero issue before patching.
2. Correct progress roll-ups with explicit method semantics, valid denominators, no double counting, and rollback-preserving behavior.
3. Add a Gantt schedule-summary contract and make calculated critical-path/float data consistent across the two Gantt views and project-controls view.
4. Add cross-runtime CPM conformance fixtures for Node and Apps Script.
5. Normalize date-only display semantics without introducing calendar forecasts prematurely.
6. Complete API/permission/record-key inventory and then define a backwards-compatible shared contract.


## 10. Implementation checkpoint — 2026-12-03

The first remediation slice is now implemented on this Phase 3 branch:

### Progress engine correction

- Reworked `recalculateProjectProgressEngine_` to validate method-specific weight bases and progress values.
- Missing, invalid, negative, or out-of-range required inputs now propagate as unavailable in derived Sub WBS, Main WBS, and Project progress instead of being converted to zero.
- Removed implicit fallback weight `1`; an all-zero or incomplete weight basis is unavailable.
- Preserved genuine 0% and removed the status-only override that previously turned an explicit 0% into 100% when Status was Completed.
- Quantity-based actual progress uses Actual_Quantity / Target_Quantity for activities, including direct Main WBS activities; missing actual quantity remains unavailable.
- Preserved the existing ScriptLock and compensating rollback pattern for the multi-level write operation.

### Gantt/CPM integration

- `apiGetGanttAndBaselines()` now includes the server-calculated CPM summary only when WBS Schedule view permission is present; otherwise CPM is explicitly unavailable.
- Both `index.html` and `Presentation.html` now use the calculated CPM critical-path membership and total float for activity labels and critical styling.
- The existing `Is_Critical` field remains visible as a separate manual marker; it no longer masquerades as calculated CPM critical-path membership.
- CPM float labels are in working-day units. Calendar-aware forecast dates now use the project's explicitly assigned immutable calendar version when a valid baseline anchor exists; stored actual/forecast dates retain their defined precedence.

### Automated validation on this branch

All three affected existing workflows passed on the same PR head:

- Project Controls: **135 passed / 0 failed** — run [#47090639397](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47090639397).
- PMO Snapshot Insert Integrity: **172 passed / 0 failed** — run [#47090639421](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47090639421).
- Project Health: **136 passed / 0 failed** — run [#47090639495](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47090639495).

The new tests include direct progress-engine fixtures, Gantt endpoint permission gating, both Gantt template render paths, and normalized CPM parity between the Node and Apps Script implementations. Workflow suites overlap; their totals must not be represented as unique test counts.

**Remaining at this checkpoint:** resource calendars/leveling, richer schedule constraints, method configuration/normalization at finer activity/WBS granularity, nested API schemas/caller migration, domain-specific change-set field/reference validation, and live Apps Script/Sheets acceptance. The earlier project-calendar, advanced relationship/lag and date-conversion gaps have since been implemented at source level.


## 11. Progress-method alignment checkpoint — 2026-12-03

A second inconsistency was found while tracing the Phase 2 controls adapter: it calculated progress using only `Activity_Weight`, even when the project's selected `Progress_Method` was quantity-based, duration-based, or manually approved WBS weights. Its API input also lacked Main/Sub WBS hierarchy rows. The published Presentation overview used a different weighting helper from the main app.

The following corrections are now on the Phase 3 branch:

- `apiGetProjectControlsInputs()` returns the project's `Progress_Method` and project-scoped Main WBS/Sub WBS rows, only when WBS Schedule view permission is granted.
- The Node project-controls adapter now calculates progress through the Main WBS → Sub WBS → Activity hierarchy when hierarchy rows are supplied.
- The adapter supports the same four current method names: Approved Activity Weights, Manually Approved WBS Weights, Quantity-Based Accomplishment, and Duration-Based Weighting.
- Manual allocations require complete 100% sibling weights; quantity-based actual progress uses actual/target quantity for activities; duration-based weighting uses baseline duration; invalid or incomplete parent/child links and inputs produce unavailable results.
- The adapter keeps the activity-only fallback for older direct callers with no WBS hierarchy, except that manually approved WBS weights require the hierarchy.
- The published Presentation overview now uses the same method-aware WBS weighting helper as the main application.
- Regression tests compare hierarchical roll-ups across methods and verify the API only supplies WBS rows to authorized schedule readers.

### Latest automated validation

- Project Controls: **142 passed / 0 failed** — run [#47092798260](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47092798260).
- PMO Snapshot Insert Integrity: **173 passed / 0 failed** — run [#47092798434](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47092798434).
- Project Health: **143 passed / 0 failed** — run [#47092798145](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47092798145).

These suites overlap. Their combined totals are not unique test cases. Runtime acceptance in the live Apps Script deployment and real Google Sheets remains unverified.


## 12. Explicit project-calendar foundation

A dependency-free `src/project-calendar.js` module now defines the minimum explicit calendar contract:

- Calendar identity and positive version.
- IANA timezone identifier.
- Explicit weekly working-day numbers (Sunday = 0 through Saturday = 6); no assumed Monday–Friday default.
- Hours per working day.
- Explicit holiday dates and date-specific working/non-working exceptions.
- Exception dates override both the weekly pattern and holiday list.
- Strict ISO `YYYY-MM-DD` date-only inputs and whole working-day offsets.

Date mapping convention is explicit:

- CPM early/late finish offsets are end boundaries (`ES + duration`).
- Gantt finish dates are inclusive; positive-duration finish dates map from `EF - 1`.
- Zero-duration milestones map their finish date to their start date.
- Offset zero normalizes a non-working project start date to the first working date on or after it.
- Date-only arithmetic uses UTC date components to avoid browser/server local-time drift; the timezone is retained and validated for future timestamp conversion.

The Node controls adapter reports calendar-date forecasts only when an explicit versioned calendar and project start date are supplied. The Apps Script Gantt endpoint resolves the assigned immutable calendar version and maps CPM offsets to inclusive early/late dates using the earliest valid baseline activity start as its anchor. Both Gantt renderers consume the derived dates only as fallback forecast dates; actual dates, stored forecasts, and approved baseline dates retain precedence.

**Integration limit:** the additive schema migration is implemented but has not been executed against a live spreadsheet. No live calendar records or deployments have been changed.


### Calendar module automated validation

- Project Controls: **152 passed / 0 failed** — run [#47094295593](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47094295593).
- Project Health: **146 passed / 0 failed** — run [#47094295558](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47094295558).
- PMO Snapshot Insert Integrity: **173 passed / 0 failed** — run [#47094295452](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47094295452).

The new calendar tests cover explicit calendar validation, weekly workdays, holidays, exception overrides, date-only handling, inclusive Gantt finish dates, zero-duration milestones, and unavailable/invalid float. These remain source-level tests; no live calendar sheet or deployment was changed.


## 13. Relationship-aware CPM integration checkpoint — 2026-12-03

The advanced relationship engine is no longer isolated to a Node-only module:

- The Node project-controls adapter now passes normalized dependency objects into `calculateRelationshipCpm()` instead of rejecting SS/FF/SF or non-zero lag/lead.
- The Apps Script `buildAppsScriptCpmSummary_()` now applies the same precedence relationship event rules for FS, SS, FF, and SF, including signed whole-working-day lag/lead. Its Gantt endpoint remains behind the existing WBS Schedule permission gate.
- Legacy `Activity.Predecessor_ID` records remain backward-compatible: absent type defaults to FS and absent lag defaults to zero. A normalized dependency-table record remains authoritative for a successor, including when that record is inactive.
- Added adapter and Apps Script regression tests for SS/FF, FS lead, invalid relationship types, and fractional lag/lead rejection.

Node and Apps Script CPM implementations now share conformance fixtures for FS, SS, FF, and SF, including positive lag and negative lead. Latest CI results are recorded against the current branch head below; live Apps Script execution remains unverified. Calendar date conversion remains conditional on a real, explicitly assigned immutable calendar version.


## 14. Cross-runtime CPM and governance-contract checkpoint — 2026-12-03

### CPM parity

- The Node and Apps Script relationship-aware CPM implementations now share conformance fixtures for FS, SS, FF, and SF relationships, positive lag, and negative lead.
- Latest CI on commit `20b0ec1cef4efee249e85e2c3ae2589d1385bf76` passed: Project Controls **187/187**, Project Health **159/159**, and PMO Snapshot Integrity **173/173**. Suites overlap and these counts are not unique test totals.
- The project progress engine now rejects an unknown `Progress_Method` before any roll-up writes; it no longer silently falls through to activity weighting.

### Governance contracts (source-level foundation only)

A dependency-free `src/governance-contracts.js` module and `tests/governance-contracts.test.js` now define/test:

- Explicit impact assessment across scope, schedule, cost, resources, risk, documents, and quality before a change request can be submitted.
- Ordered approval stages and a controlled Draft → Submitted → InReview → Approved/Rejected lifecycle; approval requires completed approval stages and a new immutable baseline reference.
- A unified action record with project/source-record linkage, accountable owner, priority, due date, status, and evidence references.
- Immutable document revisions with sequential revision numbers and explicit supersession links.
- NCR progression through containment, corrective action, verification, and evidence-backed closure.

These pure contracts have been extended with sheet-backed Apps Script endpoints, additive schema definitions in `runPMSecurityMigration_()`, project-scoped permission checks, lock-protected mutations, audit-linked persistence, and an initial project workspace UI. The migration remains unexecuted and no live tabs or records have been changed.


## 15. Apps Script project-calendar repository/API checkpoint — 2026-12-03

- Added additive `Project_Calendars` and `Project_Calendar_Assignments` sheet definitions to the existing schema migration routine. The migration is source code only and has not been executed against a live spreadsheet.
- Added Apps Script calendar definition validation, SHA-256 definition-hash verification, and a read-only assignment resolver. Missing schema or assignment remains explicitly unassigned; missing/duplicate catalog versions or hash mismatch fail closed.
- Added lock-protected immutable calendar version creation with sequential versions, SHA-256 definition hash, idempotent identical saves, conflict rejection, and the existing save/audit compensation helper.
- Added lock-protected project calendar assignment using expected assignment version compare-and-set; assignment history is appended with a supersession link rather than rewriting old assignment records.
- Added authenticated APIs: `apiGetProjectCalendar` (WBS Schedule view), `apiAssignProjectCalendar` (WBS Schedule edit), and `apiCreateProjectCalendarVersion` (Administrator only). Added them to the private API allowlist.
- `apiGetGanttAndBaselines` now reports explicit calendar assignment metadata and applies the assigned calendar to CPM working-day offsets when a valid baseline schedule anchor exists. The anchor is the earliest valid activity `Baseline_Start_Date` in the authorized project schedule. Calendar-derived inclusive early start/finish dates are added to CPM activities, and both Gantt renderers use them as fallback forecast dates without overwriting actual dates, stored forecasts, or approved baseline dates. `calendarApplied` is true only when this mapping succeeds.

**Calendar integration follow-up:** automated fixtures now cover two projects assigned to different immutable versions of the same calendar, preservation of superseded assignment history, and resolution of each project's active historical version without cross-project leakage. The Gantt schedule-date anchor is the earliest valid `Baseline_Start_Date` among the authorized project's activities; it is a date-only schedule anchor, not a timestamp or inferred project start. CPM offsets are mapped using the assigned calendar's explicit working days, holidays, exceptions, and inclusive finish convention. The IANA timezone is validated and retained as calendar metadata; date-only arithmetic remains timezone-neutral UTC arithmetic. The administrator calendar configuration panel is present. The additive schema migration remains unexecuted; no live spreadsheet records or tabs have been changed.


### Calendar-aware Gantt date mapping follow-up — 2026-12-03

The calendar assignment is now consumed by the Apps Script Gantt endpoint. The mapping uses UTC date-only arithmetic after validating the IANA timezone metadata, explicit weekly working days, holidays, and exception overrides. CPM end boundaries map to inclusive Gantt finish dates; zero-duration activities remain same-day milestones. Actual dates and stored forecast dates retain precedence, and derived calendar dates are only a fallback before baseline dates. Automated tests cover holiday/exception mapping, zero-duration milestones, calendar assignment compare-and-set, definition hash integrity, and both Gantt renderer fallbacks. Live Apps Script/Sheets acceptance remains unverified.


## 16. Approved time-phased EVM input contract — 2026-12-03

A new pure adapter at `src/evm-period.js` gates EVM calculation on a specific approved time-phased cost baseline and control-period inputs. Required provenance includes baseline ID/revision/status, currency code, BAC, a non-overlapping time-phased planned-value schedule whose period values sum to BAC, EV, AC, control-period dates, as-of date, measurement method, earned-value evidence IDs, and actual-cost source mapping. PV is derived from the selected approved baseline period rather than trusted as a user-entered value; any supplied PV must match. PV/EV above BAC are rejected unless a new approved baseline revision exists. The project-controls adapter reports EVM unavailable when the contract is missing or invalid, and only accepts the period when both schedule and Financial Monitoring permissions are granted.

This does not fabricate EVM from aggregate project budget, commitments, actual spend, or overall progress. The later Phase 3 implementation added ten authenticated Apps Script EVM endpoints, separate approved time-phased cost baselines, EV evidence, AC ledger and period controls, exact baseline/revision provenance, independent period-close reconciliation, and cumulative period-end snapshots. These APIs are implemented at source level; migration and deployed-runtime acceptance remain outstanding.


## 17. Governance and quality Apps Script API checkpoint — 2026-12-03

- Added additive schema definitions for project calendar catalogs/assignments, Change Requests, Change Approvals, Unified Actions, Meetings, Document Register (including transmittal issuance/receipt audit fields), Quality Inspections, Quality NCR, Quality Actions, and Quality Acceptance. The existing migration routine is not executed; no live tabs or records are created.
- Added permission-aware governance APIs for change request creation/transitions, ordered assigned approval-stage decisions and delegation, unified action upsert with project-scoped source/owner validation, project meeting creation/minutes/decision/cancellation lifecycle, document revision creation/submission/approval/rejection and authenticated transmittal receipt acknowledgement, inspection requests/results, NCR creation/transitions, corrective/preventive action lifecycle, verification, and accepted quantity evidence.
- New APIs are included in the private authenticated API allowlist; the then-current static inventory contained 92 declarations across `Code.gs` and `Governance.gs`; this historical count is superseded by the 108-declaration manifest described in the 2026-12-04 API inventory checkpoint.
- Source-level state/validation tests cover impact assessment, assigned-approver separation of duties and stage ordering, delegation, document revision sequencing and transmittal receipt, action status transitions and owner membership, meeting ownership/minutes/cancellation, and evidence-backed quality lifecycles. Governance evidence references now require a unique Approved document revision in the same project; arbitrary Drive/photo IDs and cross-project/draft documents are rejected.

**Current governance integration:** a lock-protected compensating change-set transaction now applies allowlisted source-record operations across scope, schedule, cost, resources, risk, documents and quality, with approval/baseline rechecks, journaled before-images, one transaction ID per request, request fingerprints and reverse-order compensation. Document/quality creation and workflow decisions stay on their dedicated APIs. The target baseline is already approved before execution and remains immutable. Domain-specific field allowlists and foreign-key validation for scope/schedule/cost/resources/risk, especially dependency/CPM side effects, remain incomplete. The 20 governance write endpoints and calendar mutations reauthorize under ScriptLock. Quality acceptance remains an explicit selected progress method.


## 18. Quality acceptance to progress integration — 2026-12-03

Added the explicit `Accepted Quantity-Based Accomplishment` progress method. It derives each activity's actual quantity from project-scoped `Quality_Acceptance` records with `Status=Accepted`, sums accepted quantities by `Activity_ID`, and divides by the activity's approved `Target_Quantity`. Pending/rejected records do not earn progress; duplicate/missing acceptance IDs, cross-project/missing activities, invalid quantities, or unavailable Quality Management permission make the roll-up unavailable. An empty accepted-record set is a genuine zero accepted quantity. The Apps Script roll-up derives quantities in memory and does not overwrite activity source quantities. The controls API returns acceptance rows only with Quality Management view permission; the progress-method change endpoint also requires that permission.

The method is available in the project progress-method selectors and both the Apps Script and Node calculation paths. The WBS schedule RPC and the main/published-presentation client calculations receive accepted quantities only when Quality Management view permission is granted; otherwise activity quantities are withheld and the calculation is unavailable rather than falling back to unapproved/manual quantities. This makes accepted inspection/quantity evidence a governed progress source, but it does not automatically convert all physical progress to accepted quantity: the method must be explicitly selected for the project. The schema migration remains unexecuted.


## 19. Calendar history and multi-project isolation regression — 2026-12-04

- Added an Apps Script adapter regression fixture with two projects assigned to different versions of the same immutable calendar catalog entry.
- Verified that each project resolves only its own latest active assignment and the exact referenced calendar version; the superseded assignment remains unchanged and the earlier calendar definition remains available for historical baseline reproduction.
- The fixture also guards against a cross-project assignment leak when projects use the same `Calendar_ID` but different versions.
- Project Controls workflow passed **260/260** and PMO Snapshot Integrity passed **174/174** on commit `66e8b6038c49944e085854a6d6dcafee8744b0f9`. Project Health was unchanged by this calendar-only test update and last passed **170/170** on the immediately preceding branch head. Workflow suites overlap; counts are not unique test totals.
- This remains source/mock evidence. The schema migration and Apps Script/Sheets runtime acceptance have not been performed.


## 20. Change-approval baseline provenance and approver-role hardening — 2026-12-04

- Change approval now rejects a baseline snapshot unless it is valid JSON with schema version 3 and explicit `mainWbs`, `subWbs`, `activities`, and `dependencies` arrays.
- The snapshot must preserve an explicit assigned/unassigned calendar state. Assigned calendars require calendar ID/version, assignment revision, SHA-256 definition hash, and `applied: true`; unassigned snapshots must contain no inferred calendar identity or version.
- Approval-stage configuration now requires the assigned user's registered project role to match `Required_Role`, including when an Administrator configures the stage. The assigned approver remains the only non-Administrator who may decide that stage; an Administrator may skip only with a reason.
- Regression tests cover malformed/incomplete baseline snapshots, calendar provenance, requester/approver separation, and Administrator-configured role mismatch.
- Latest PR CI on `507f8411e25bd50ca0a4af454fcce7c920a30aaa`: Project Controls **267/267**, Project Health **170/170**, and PMO Snapshot Integrity **174/174**. Suites overlap and counts are not unique test totals.
- These are source/mock checks. No live Apps Script/Sheets migration or deployment was performed.


## 21. Current integration and CI checkpoint — 2026-12-04

This section supersedes earlier statements in this document that the API inventory contained only 68 or 92 declarations, that approved change propagation was not implemented, or that operational EVM source APIs were not connected.

- **Current source inventory:** 103 application RPC declarations across `Code.gs`, `Governance.gs`, `EVM.gs`, and `ChangeSet.gs`, plus five security/dispatch declarations in `Security.gs` (108 total). The machine-readable signature manifest is the complete signature index; the human-readable appendix is not a substitute for it.
- **V2 RPC boundary:** `apiDispatchV2` provides a version-1 `success/data/error/meta` envelope, stable error codes, request IDs (correlation only, not idempotency keys), retryability metadata, and top-level schemas for 105 endpoints. Both dashboard clients (`index.html` and `Presentation.html`) use V2 for all browser RPCs, including authentication/session bootstrap/logout, while preserving legacy callbacks. No direct browser call to legacy `apiDispatch` remains. Endpoint-specific nested schemas and endpoint-wide idempotency remain incomplete.
- **Controlled change:** `ChangeSet.gs` contains the lock-protected, approval-validated, revision-preflighted transaction adapter with durable journal, audit, reverse-order compensation, and recovery blocking for uncertain rollback. Main/Sub and risk Related_Main/Sub WBS references are checked for project ownership and parent linkage. Delete preflight protects WBS child links, active CPM dependencies and EVM Actual Cost source links; generic document/quality deletes are restricted. Positive field allowlists and broader side-effect validation remain release gates.
- **EVM:** the Apps Script source now contains authenticated cost-baseline, EV evidence, AC, period-control, snapshot, and retrieval endpoints, with baseline-revision provenance and permission-gated project-controls integration. Live data readiness and runtime acceptance are separate and remain unverified.
- **Current PR CI:** all three workflows passed on source/test head `963627b642e4d355938201ba50117fce598087db`: Project Controls 409/409 (run `47251295768`), Project Health 171/171 (run `47251295722`), and PMO Snapshot Integrity 177/177 (run `47251295712`). The PR head now contains subsequent documentation-only updates. These are source-level automated validations; they do not prove Apps Script deployed-runtime or live spreadsheet acceptance.
- **Remaining:** complete positive change-set field allowlists and broader foreign-key/CPM/progress side-effect validation; complete endpoint-level nested schemas and migrate remaining authentication/bootstrap exceptions; extend idempotency/transaction metadata across legacy mutation paths; finish cross-module authorization/rollback audit and prepare final handover/release documentation.
- **Release boundary:** PR #105 remains Draft and unmerged. No production deployment, spreadsheet migration, or live data mutation has been performed. Phase 3 is not complete until source-level work and the agreed acceptance gates are clearly separated and all source gates are satisfied.


### Phase 3 implementation checkpoint — 2026-12-04 (post-CI integrity hardening)

This checkpoint supersedes the previous note that all follow-up commits were documentation-only. New source and regression-test changes were committed after the verified CI checkpoint, and fresh CI has not yet run on the latest head.

- **Change-set idempotency:** committed transaction IDs are now bound to a canonical SHA-256 fingerprint of the normalized request. Replays with the same request remain idempotent; a changed payload or legacy journal row without a verifiable fingerprint is rejected. The additive migration adds `Request_Fingerprint` to `Change_Set_Journal`.
- **Change-set compensation:** partial create/update/delete writes now attempt immediate local compensation. Failed local compensation is explicitly marked as rollback failure so the journal cannot incorrectly claim a clean rollback. Rollback deletion of a just-created quality inspection is allowed only for the same change-set ID and never for an accepted inspection.
- **Baseline integrity:** change-set execution revalidates the schema-version-3 baseline snapshot and explicit calendar provenance at execution time, not only when the change request is approved.
- **EVM period close:** approval now revalidates the period against the approved baseline, status date, and currency; it scans all EV/AC rows for that baseline period and rejects out-of-period dates rather than silently excluding malformed rows.
- **API V2:** pre-wrapped envelopes now receive endpoint/request-ID metadata when missing; reused change-set fingerprints map to CONFLICT and uncertain rollback/recovery states map to TRANSACTION_FAILED.
- **Database reset/runbook:** the migration runbook now documents 17 additive Phase 3 tabs, including EVM ledgers/controls/snapshots and the change-set journal. Start Fresh reset regression coverage includes the EVM and journal tabs while preserving the organization-level calendar catalog.
- **Verification boundary:** latest verified source-code CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). Current branch head `66930f44a516e260075d5cc7356ba82a0ce75a41` includes the newer source/test changes and has no fresh workflow runs attached. Do not treat the older green CI as validation of these newer changes.
- **Remaining:** obtain fresh CI on the current source head; continue endpoint-specific schema/idempotency adoption and cross-module authorization/foreign-key/side-effect audit; complete final handover documentation. Live Apps Script/Sheets runtime acceptance and migration rehearsal remain unperformed. No production deployment or paid service has been used.

Phase 3 remains **in progress**.


### Phase 3 implementation checkpoint — 2026-12-04 (EVM baseline integrity)

- EVM cost-baseline definitions now receive a canonical SHA-256 hash over project identity, revision, currency, BAC, exact time-phased period JSON, source change request, superseded baseline, creator and creation timestamp. The hash is rechecked before approval and whenever the latest approved baseline is consumed.
- Approved EVM baseline revisions must form a unique, contiguous sequence beginning at revision 1; gaps, duplicates, or hash mismatches fail closed rather than selecting an arbitrary baseline.
- The additive EVM cost-baseline schema now includes `Definition_Hash`; migration tests and source tests cover the field, canonical hash behavior, tamper detection, and revision-sequence validation.
- Latest verified source-code CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). Current head is newer and has no fresh workflow runs attached. The new EVM hash/revision work and other post-checkpoint source changes remain unverified by CI.
- Phase 3 remains in progress; no live migration, production deployment, or paid service has been used.


### Phase 3 implementation checkpoint — 2026-12-04 (governance and baseline sequencing)

- All 20 governance write endpoints now refresh module permission and project assignment after acquiring the shared Apps Script ScriptLock. Document transmittal receipt also rechecks that the authenticated actor is the named recipient inside the lock.
- Project baseline history is validated as a complete, consecutive sequence of approved schema-v3 snapshots. Change requests must submit against the latest source baseline and can be approved only against the immediately following latest target baseline; execution rechecks the same pair.
- A new schedule baseline or another change request is blocked while an earlier approved change request lacks a Committed journal entry. One request is bound to one change-set transaction ID; duplicate journal rows, multiple transaction IDs, missing/invalid SHA-256 fingerprints, and uncommitted states fail closed.
- The governance data model and change-set contract were corrected: the target baseline is already approved before change-set execution and is not created or rolled back inside the source-record transaction. The transaction applies the allowlisted source-record changes and journals compensation status.
- Regression coverage was added for locked permission refresh, baseline history, request gating, one-transaction-per-request, and change-set journal integrity.
- **Verification:** latest verified CI remains commit `8fd2833ab2ddaceca49620b7a970b75388cd17e1` (Project Controls 367/367, Project Health 171/171, PMO Snapshot Integrity 174/174). The current source/test head is newer and has no fresh workflow runs attached. These latest changes are not yet CI-verified. No live migration, production deployment, or paid service has been used.


### Zero-cost presentation and authorization hardening — 2026-12-04

- Client presentation generation now defaults to a deterministic local slide-deck builder. Gemini API calls are disabled unless both PMS_ENABLE_GEMINI_PRESENTATION_GENERATION=true and PMS_ALLOW_BILLABLE_GEMINI_USAGE=true are explicitly set in Script Properties. Existing GEMINI_API_KEY presence alone does not trigger an external request.
- Client presentation generation rechecks project permission, privileged role, and project assignment immediately before any opted-in external call and again after acquiring the deck-write lock.
- Deterministic fallback preserves genuine 0% and displays missing/invalid progress as Unavailable; it does not invent dates, statuses, or project metrics.
- This protects the zero-budget constraint by preventing default external API usage. No Gemini API request has been made during this repository work.


## Current authoritative status — 2026-12-04

This section supersedes older checkpoint statements above wherever they conflict. Earlier dated sections preserve the audit trail and should be read as historical snapshots, not current status.

- **Repository:** Draft PR #105, branch pms-modernization/phase3-scheduling-progress-api-foundation; no merge or production deployment.
- **Latest source/test head:** `a513618f37e85f0a61c8ddb1c131e6a4ad184f98`. All three workflows passed on this head.
- **CI:** Project Controls passed **413/413** (run [#47254153058](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254153058)), Project Health passed **171/171** (run [#47254153054](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254153054)), and PMO Snapshot Integrity passed **177/177** (run [#47254152963](https://github.com/vryburanfh-prog/PMS-VRY/actions/runs/47254152963)) on source/test head `a513618f37e85f0a61c8ddb1c131e6a4ad184f98`.
- **Scheduling:** Node and Apps Script CPM support FS/SS/FF/SF and signed whole-working-day lag/lead, cycle/ownership checks, float and critical path. Explicit immutable project calendars, continuous assignment history and calendar-aware Gantt date mapping are implemented. Resource calendars/leveling and richer constraints remain outside current scope.
- **Progress:** five method-specific calculation paths preserve genuine 0%, reject missing/invalid required inputs, remove implicit weights and compensate partial roll-up writes. Finer method configuration/normalization across all activity/WBS combinations remains open.
- **EVM:** ten authenticated Apps Script endpoints, approved time-phased cost baselines, EV/AC ledgers, independent period completeness controls, exact baseline/revision/source linkage, SHA-256 baseline definition integrity and cumulative period-end snapshots are implemented at source level.
- **Governance/change:** governance write endpoints and calendar mutations reauthorize under lock. Approved requests require the latest consecutive baseline pair; pending approved requests block new schedule baselines/requests; each request has one fingerprinted journal transaction. The target baseline is pre-approved and immutable. Positive per-domain allowlists restrict generic change-set updates to descriptive/administrative metadata; generic creates are disabled until required-field and side-effect validation is complete. Main/Sub and risk Related_Main/Sub WBS references are project/parent validated. Delete preflight protects Main WBS references across WBS, schedule, financial, workload, risk, quality and EVM rows; Activity references across CPM dependencies, EVM evidence, quality inspections/NCRs/acceptance and Unified Actions; Financial Monitoring to EVM Actual Cost links; and Risk to Unified Action links. Matching references with missing project ownership fail closed. Generic document/quality deletes remain restricted. Remaining foreign-key families and broader dependency/CPM/progress side-effect validation remain release gates.
- **API:** V2 has a common envelope, stable errors, safe request IDs (correlation only, not idempotency keys) and top-level argument schemas for 105 endpoints. Both dashboard clients use V2 for all browser RPCs; together they reference 93 distinct API endpoints, with 53 used by Presentation and all overlapping the main client. No direct browser call to legacy `apiDispatch` remains. The approved change-set endpoint validates its nested request only after project authorization; the V2 pre-auth gateway validates top-level argument shape only. Other nested payload/response schemas and endpoint-wide idempotency/transaction metadata remain open.
- **Zero-cost controls:** deterministic local client-deck generation is the default. Gemini calls require both explicit Script Properties PMS_ENABLE_GEMINI_PRESENTATION_GENERATION=true and PMS_ALLOW_BILLABLE_GEMINI_USAGE=true; no Gemini call was made during this work.
- **Acceptance boundary:** the additive migration and disposable-copy rehearsal have not been executed. Deployed Apps Script, real-identity and browser acceptance remain unperformed. No live data changes, paid runner, paid API or spending-limit change has been initiated.

**Phase 3 remains in progress.** Source-level implementation is substantially advanced. Remaining foreign-key families and broader dependency/CPM/progress side-effect validation, endpoint-specific nested API schemas, remaining legacy mutation idempotency, final handover documentation, and deployed-runtime/migration acceptance remain open; generic change-set creates remain disabled until their domain-specific validation is complete. No production deployment or live data mutation has occurred.


## Phase 4 hierarchy standard — 2026-12-10

The approved execution hierarchy is **Project → Module → Activity → Task → Sub-Task**. Physical storage identifiers remain stable for compatibility: `Main_WBS` stores Modules, `Sub_Activities` stores Tasks, and `Tasks` stores Sub-Tasks. A Module may contain Activities; an Activity may contain Tasks; a Task may contain Sub-Tasks. Lower levels are optional, so Activities and Tasks remain executable leaves when they have no children. A Task cannot be parented directly to a Module, and a Sub-Task cannot be parented directly to an Activity. Each child has exactly one immediate parent. Progress rolls up Sub-Task → Task → Activity → Module → Project, using immediate children only and never counting a parent and its descendants twice at the same aggregation level. Scheduling, dependencies, baselines, progress, EVM, quality, reports, exports, schema audit, and fresh-database generation must follow this semantic hierarchy.
