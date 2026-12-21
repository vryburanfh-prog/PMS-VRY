# WP-FIN01 B2 — Cost-Account / WBS Ownership and Budget-Authority Design

**Status:** DRAFT FOR PROGRAMME-OWNER REVIEW — design only  
**Date:** 2026-12-20  
**Prerequisite:** Approved WP-FIN01 Workstream B policy baseline  
**Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`  
**Source basis:** Current branch `DatabaseSchema.gs`, `Database.gs`, and `WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md`.

---

## 1. Purpose and decision boundary

Define how authorized project scope, cost ownership, budget, actual cost, commitments and EV measurement should relate to the existing execution hierarchy:

`Project → Module → Activity → Task`

This paper proposes a minimum-sufficient management model. It does not create physical database tabs/columns, change current records, or authorize source implementation. The recommended ownership model must be explicitly approved before B3 data-dictionary and logical-model work is treated as settled.

## 2. Existing source facts

The current schema includes:

- `Projects`: `Project_ID`, `Approved_Budget`, `Currency`, contract values and project dates.
- `Module`: `Main_WBS_ID`, `Project_ID`, `WBS_Weight`, responsible team lead and baseline dates.
- `Activity`: `Sub_WBS_ID`, `Project_ID`, `Parent_Main_WBS_ID`, `WBS_Weight`, `Responsible_Person`, baseline dates, quantity measurement fields.
- `Task`: `Activity_ID`, `Project_ID`, `Main_WBS_ID`, `Sub_WBS_ID`, `Activity_Weight`, target/actual quantity, unit of measure, dates and progress method.
- `Financial_Monitoring`: `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.

The current financial row has Project ownership but no canonical cost-account ID, explicit currency, period, transaction date, WBS identity or actual-cost source provenance. The current WBS hierarchy is therefore not yet a complete cost-accounting structure.

These facts are schema/source observations only. The physical Google Sheet must still be audited before any migration proposal.

## 3. Recommended management ownership model

### 3.1 Hierarchy roles

| Existing hierarchy | Recommended project-controls role | Budget / cost responsibility |
|---|---|---|
| Project | Project-level financial authority and reporting boundary | Project Manager accountable for project-level budget control and reconciliation; approved Project Budget is not automatically the sum of all financial rows until the rule is defined |
| Module | Control-account grouping / management control boundary, where suitable | Accountable Module owner monitors integrated scope, schedule, cost accounts and forecasts within delegated authority |
| Activity | Default work-package / performance-measurement boundary | Named Activity owner is accountable for scope completion, approved budget assignment where cost-loaded, EV earning method and evidence |
| Task | Execution / schedule activity supporting an Activity | Task owner records execution and measurable quantities/milestones; Task is not automatically a separate cost account |

**Recommended default:** use Activity as the default cost-loaded work-package boundary; use Module as the roll-up/control-account management boundary; use Task for execution and evidence. This is a tailored design proposal, not a universal standard rule.

### 3.2 Separate Cost Account identity

A cost account should be a governed financial identity, not merely an implicit interpretation of a WBS name or weight.

Recommended relationship:
- One Cost Account belongs to exactly one Project.
- A Cost Account may be linked to one Activity as its primary work-package scope.
- A Cost Account may be linked to a Module control-account grouping.
- A cost account can cover more than one Task through its Activity scope.
- A Task does not receive a separate Cost Account by default.
- The model must allow a project-level indirect/shared cost account with no Activity link, using an explicit cost classification and accountable owner.
- If a Module-level cost account is needed for legitimate scope that cannot be decomposed into Activities, it must be explicitly classified and must not overlap Activity-level cost budgets.

Avoid one-to-many or many-to-many cost allocations unless the allocation basis, weights, approval and reconciliation controls are explicit. Never silently duplicate the same budget across a Module and its Activities.

### 3.3 Responsibility and segregation

Proposed accountability:
- **Project Manager:** accountable for project financial control, delegated budget authority, forecast review and project-level reconciliation.
- **Module Owner / Control Account Manager:** accountable for integrated scope, schedule, budget, actuals, commitments and forecast within delegated control-account authority.
- **Activity Owner / Work Package Manager:** accountable for scope definition, progress evidence, EV method execution and cost forecast inputs for the assigned work package.
- **Task Owner:** responsible for execution evidence and source quantities/status; does not independently authorize budget or baseline changes solely by updating Task progress.
- **Finance / Cost Controller:** validates cost classification, currency, actual-cost source, period close, reconciliation and financial reporting under organizational delegation.
- **Approver:** authorizes baseline/budget changes according to an explicit delegation-of-authority matrix; requester and approver should be separated where practical.

These are role responsibilities, not new PMS-VRY permission grants. Existing role permissions must be audited separately before any enforcement is designed.

## 4. Budget ownership and reconciliation

### 4.1 Proposed budget layers

1. Project Approved Budget: top-level authorized project financial control value.
2. Control-account budgets: delegated portions of the project budget assigned to control accounts / Modules.
3. Work-package budgets: portions assigned to cost-loaded Activities under a control account.
4. Task-level budget: exception only, where a Task is itself an independently controlled work package with a separately approved budget.

The sum of delegated budgets must be reconciled to the approved project control total under an approved rule. It must not exceed the authorized amount without a separately approved change. Any unallocated balance must be visible as unallocated budget, not hidden or automatically distributed by WBS weights.

### 4.2 No double counting

- A Module budget that is a roll-up of Activity budgets must not be added to those Activity budgets.
- A project total must be calculated from one designated authoritative budget level only.
- Cost-account budgets should be authoritative at the lowest approved cost-loaded level; parent totals are derived roll-ups.
- Shared/indirect cost budgets must be separately identified and included exactly once.
- Contract value is not added to project approved budget or cost-account BAC.

### 4.3 Budget authority

Each budget assignment/change should identify:
- requesting owner;
- approving authority and delegation level;
- amount, currency and period distribution;
- Project and Cost Account scope;
- reason/change reference;
- effective date/status date;
- baseline revision affected;
- prior and approved values;
- audit identity/time.

Exact monetary thresholds and approval tiers are organizational policy decisions and remain unresolved. Do not invent approval limits in the application.

## 5. Shared, indirect and unallocated costs

The model must support costs that cannot fairly or reliably be assigned to one Activity, such as project management, site overhead, shared resources or common logistics.

Recommended treatment:
- use an explicitly classified Project-level indirect/shared Cost Account;
- assign an accountable cost owner;
- record the source and reporting period;
- define whether the cost is included in BAC and which reporting views include it;
- allocate to Activities only when a defensible, approved allocation basis exists;
- preserve the original unallocated/shared source amount and allocation trail;
- do not allocate using WBS weights by default.

Possible allocation bases (such as measured usage, labor hours, resource units or a fixed approved rate) must be selected per cost category and approved before implementation. Revenue, contract value or arbitrary WBS percentage must not be used as a proxy without an approved rationale.

## 6. EV and progress boundary

- WBS progress remains the physical/schedule progress projection governed by the existing progress policy.
- EV is earned against the budget of the applicable approved Cost Account/work package using its approved measurement method.
- Quantity-based EV requires a valid target quantity, accepted actual quantity and unit consistency.
- Weighted-milestone EV requires approved milestone weights and completion evidence.
- Manual assessment requires objective criteria, accountable assessment, evidence and approval.
- Task progress may supply evidence to the parent Activity work package; it does not automatically create separate EV budget.
- A no-Task Activity can still be a work package and earn EV directly if its scope and earning method are defined.
- Parent Module and Project EV are sums of unique child cost-account EV values plus eligible separately controlled indirect accounts. Never multiply parent WBS physical progress by project budget to derive EV.

## 7. Proposed relationship cardinality

| Relationship | Recommended cardinality | Control |
|---|---|---|
| Project → Cost Account | 1 to many | Cost Account must belong to one Project |
| Module → Cost Account | 1 to many / optional | Control-account grouping; no duplicated parent budget |
| Activity → Cost Account | 0 or 1 primary cost account by default | Project and Module ownership must match; exceptions require approved allocation design |
| Activity → Task | 1 to many or zero | Existing execution hierarchy; Activity may be executable directly if no Tasks exist |
| Cost Account → Period Budget | 1 to many | Unique account/period/baseline revision and currency |
| Cost Account → Actual Cost | 1 to many | Dated, periodized and source-traceable |
| Cost Account → Commitment | 1 to many | Distinct from AC; source/PO identity and change history |
| Cost Account → EV measurement | 1 to many by status date/period | Approved earning method and evidence |

This is a logical relationship proposal. It is not a physical table design or authorization to add IDs to existing sheets.

## 8. Exception handling and hard controls

Reject or flag:
- cost account linked to a different Project than its Module/Activity;
- WBS parent mismatch or archived/invalid scope;
- duplicate budget assignment for the same controlled scope and baseline revision;
- duplicate transaction/source reference without explicit correction/reversal semantics;
- missing currency or incompatible project reporting currency;
- budget allocations exceeding delegated/approved control totals;
- Task budget and Activity budget overlap;
- a parent budget counted in addition to child budgets;
- shared costs allocated without an approved basis;
- EV earned without a valid approved baseline and measurement evidence.

Unknown or incomplete states must remain explicit; they must not be converted into zero or silently omitted from authoritative totals.

## 9. Decisions required before B2 can be closed

Programme owner review is requested for these recommendations:

1. **Default cost-loaded level:** Activity as work-package/cost-account boundary; Module as control-account grouping; Task as execution/evidence level.
2. **Cost Account identity:** separate governed identity, not simply a WBS ID alias.
3. **Parent roll-up:** Module and Project budgets/actuals/EV are derived from unique child cost accounts plus explicitly controlled indirect accounts; never double-count parent and child.
4. **Indirect/shared costs:** separate Project-level cost account by default; allocation to WBS only under an approved allocation basis.
5. **Task-level cost account:** exception only, not default.
6. **Authority:** Project Manager / delegated approver / Finance-Cost Controller responsibilities as proposed, with monetary thresholds to be defined by the organization.
7. **No automatic allocation:** WBS weights, progress percentages, elapsed duration and contract value do not automatically allocate cost budgets.

If any recommendation is not approved, record the alternative and its impact before proceeding to B3.

## 10. Next gate

After B2 approval, prepare B3:
- financial data dictionary;
- logical entity/relationship model;
- field-level definitions and validation rules;
- measure lineage and aggregation rules;
- availability/error contract;
- role/approval matrix;
- report/export consumer mapping.

B3 remains design-only. Physical headers, tab count, migration plan and source changes remain subsequent gates.

---

**Review status:** Awaiting programme-owner disposition.  
**Operational status:** No Apps Script runtime, browser, live Sheets/Drive, financial row, schema, trigger or production operation performed.
