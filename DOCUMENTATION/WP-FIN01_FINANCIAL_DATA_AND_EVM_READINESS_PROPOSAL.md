# WP-FIN01 — Financial Data Integrity & Earned Value Management Readiness

**Status:** PROPOSED — pending programme-owner approval  
**Prepared:** 2026-12-20  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Target branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**Pull request:** #109 — Draft / Open / Unmerged  
**Authority boundary:** Planning and source discovery only. This proposal does not authorize application-code changes, database/schema changes, live data operations, deployment, merge, paid services, or production acceptance.

## 1. Recommendation

Establish **WP-FIN01 — Financial Data Integrity & Earned Value Management Readiness** as the next proposed work package.

The purpose is to resolve the financial data and governance prerequisites before introducing monetary Earned Value Management (EVM). This is not an instruction to immediately implement EVM calculations or change the existing Financial Monitoring/Procurement schema.

The repository's SI04 baseline audit explicitly records that current WBS progress is physical/weighted progress, not monetary Earned Value, and that EVM requires separate decisions about WBS/cost-account mapping, time-phased budget distribution, status dates, actual-cost quality, baseline revision treatment, and EV earning rules.

The current financial/procurement storage contract also needs a deliberate reconciliation. Schema-v5 retains legacy physical headers while some newer UI/API forms expect canonical cost and delivery fields. Existing fail-closed behavior is protective and must not be bypassed by assuming that unlike fields are equivalent.

## 2. Evidence-based current-state findings

### 2.1 Existing project and WBS model

- Approved execution hierarchy remains **Project → Module → Activity → Task**, with the documented direct Module→Task compatibility path.
- The Project record includes `Contract_Value`, `Approved_Budget`, and `Currency`.
- Module, Activity and Task records include schedule, weight and progress fields. Activity and Task records include measurement-related fields, but the WBS schema does not currently establish a monetary cost-account assignment.
- SI04 baseline snapshots cover Project planning/progress configuration, Project schedule fields, Module/Activity/Task structured planning and weighting fields, and active schedule dependencies.
- Separate Financial Monitoring, Procurement, Risk, Issue and Resource collections are not part of the existing progress/schedule baseline snapshot contract.

### 2.2 Current schema-v5 financial and procurement contracts

The inspected `DatabaseSchema.gs` schema-v5 manifest defines:

- `Financial_Monitoring`: `Financial_Record_ID`, `Project_ID`, `Budget_Category`, `Approved_Budget`, `Actual_Expenditure`, `Committed_Cost`, `Remaining_Budget`, `Forecast_Cost`, `Cost_Variance`, `Payment_Milestone`, `Payment_Status`, `Remarks`.
- `Procurement_Logistics`: `Procurement_ID`, `Project_ID`, `Related_Main_WBS_ID`, `Related_Sub_WBS_ID`, `Item_Description`, `Item_Category`, `Supplier_Or_Vendor`, `Purchase_Order_Number`, quantity and delivery/logistics fields.

The current Financial Monitoring physical record does not contain a time-phased budget period, an explicit cost-account identifier, a transaction currency, or an EVM status-date field. The Procurement physical record does not contain the newer canonical `Quantity`, `Unit_Cost`, `Total_Cost`, and `Delivery_Status` fields.

### 2.3 Existing adapter and fail-closed behavior

- `Code.gs` maps only explicitly approved canonical/legacy aliases.
- Unsupported nonblank values, canonical/legacy conflicts, duplicate identities and conflicting identity values are surfaced and can block mutation.
- The UI disables create/edit where the physical layout cannot safely persist the complete canonical form.
- Financial and Procurement access are separately permission-gated.
- These controls must be preserved. No alias expansion or semantic reinterpretation is proposed here.

### 2.4 Existing capability boundary

The current Financial Monitoring feature reports budget, committed amounts, actual expenditure, forecast/variance and burn-related information. The current Project Overview's physical/weighted progress must not be relabelled as monetary Earned Value.

No cost-loaded, time-phased Performance Measurement Baseline (PMB), monetary Planned Value (PV), Earned Value (EV), Actual Cost (AC), or standard EVM indices are established by the reviewed baseline contract.

## 3. Standards and practice alignment

Use **ISO 21508:2026 — Project, programme and portfolio management — Earned value management** as the current primary EVM guidance reference. It is the second edition published in February 2026 and replaces ISO 21508:2018. It provides guidance on EVM purpose, integration with project/programme/portfolio management, processes, system needs and use. It is guidance, not a ready-made application data schema or software formula specification.

Relevant supporting concepts to apply during design:

- Integrate scope, schedule, budget, actual cost and governance at an explicitly selected control-account/work-package level.
- Establish an approved performance measurement baseline and a controlled status-date/reporting-period process.
- Define how physical work completion earns budgeted value; do not equate elapsed duration, stored WBS percentage, cash paid, procurement commitment or invoice amount automatically with EV.
- Maintain traceable source data, baseline revisions, actual-cost provenance, data-quality exceptions and authorization.
- Tailor the level of EVM detail to the organization's operating needs; do not add unnecessary enterprise complexity or paid dependencies.

This proposal does not claim ISO certification or conformity. It proposes a design review aligned with the guidance and the actual project controls context.

Reference: [ISO 21508:2026 official publication](https://www.iso.org/standard/87899.html).

## 4. Proposed work package scope

### WP-FIN01-A — Financial and procurement source-to-consumer audit

Inspect and document:

- Project budget and contract-value sources.
- Financial Monitoring records, adapters, calculations and permission checks.
- Procurement commitments, purchase-order values, delivery and receipt states.
- WBS hierarchy links and any existing cost allocation/forecast logic.
- Executive Dashboard, Portfolio, Project Overview, PMO snapshots, reports, exports and CSV consumers.
- Baseline capture/revision, audit history, schema compatibility, import/restore and uncertain mutation recovery contracts.

Deliverable: a field-level source → storage → API → UI/report → export lineage matrix, with confirmed defects separated from design gaps and operational risks.

### WP-FIN01-B — Cost structure and WBS mapping decision

Produce a proposed cost breakdown/control-account mapping that is compatible with Project → Module → Activity → Task.

Decisions to document, not assume:

- Which WBS level owns a control account and budget.
- Whether a control account may cover more than one execution leaf.
- Whether costs can be assigned directly to an Activity leaf, a Task, or both under mutually exclusive rules.
- How indirect/shared costs are represented without distorting physical WBS weights.
- How the model avoids counting the same commitment or expenditure in multiple records.

Deliverable: a governed WBS-to-cost-account relationship contract and mapping examples.

### WP-FIN01-C — Budget, commitment and actual-cost data contract

Define:

- Budget at Completion (BAC) and the approved cost baseline.
- Time-phased budget distribution and reporting-period granularity.
- Status date, cut-off, late postings and period-close/reopen rules.
- Distinction among approved budget, purchase-order commitment, accrued/incurred actual cost, invoice/payment and forecast cost.
- Procurement-to-finance reconciliation and prevention of commitment/actual double counting.
- Currency, exchange-rate source/date and rounding rules if multiple currencies are possible.
- Null/unavailable versus true zero, incomplete records and reconciliation exceptions.
- Record identity, provenance, audit and correction/reversal behavior.

Deliverable: a canonical field dictionary, lifecycle/state model and reconciliation rules. No physical headers are changed in this work package without a separate explicit approval.

### WP-FIN01-D — Earned-value measurement and calculation policy

Define and approve how budgeted value is earned for each applicable work type. Candidate methods to evaluate include:

- Weighted milestone / milestone achievement.
- Physical quantity completed against an approved budgeted quantity or budget allocation.
- Evidence-backed physical percent complete.
- 0/100 or 50/50 rules for suitable discrete work packages.
- Level-of-effort only for work where that technique is appropriate and explicitly governed.

Duration-based progress may remain a schedule/physical progress measure where already approved, but elapsed time alone must not be treated as earned value for discrete deliverables. Existing WBS weight and progress percentages must not automatically become monetary EV.

Define PV, EV and AC, then the applicable indicators:

- SV = EV − PV
- CV = EV − AC
- SPI = EV / PV, where PV is nonzero and available
- CPI = EV / AC, where AC is nonzero and available
- EAC, ETC, VAC and TCPI using explicitly selected forecast assumptions and formulas

All zero-denominator, missing-data, stale-status-date and incomplete-baseline cases must return explicit unavailable/not-calculable states with reasons, not fabricated zero or 100% values.

Deliverable: an approved measurement-method matrix, formula dictionary, calculation examples and exception contract.

### WP-FIN01-E — Baseline, change and reporting governance

Define how the financial performance baseline relates to the existing WBS/schedule baseline:

- Whether the PMB is a separate controlled baseline or a governed extension of the existing baseline snapshot.
- Which cost, scope, schedule and allocation changes require approval and a baseline revision.
- How historical status-date results remain reproducible after approved revisions.
- How actual progress, actual cost and operational timestamps are excluded from baseline-defining comparisons where appropriate.
- Which users may view, approve, revise and export financial/EVM data.
- How dashboards distinguish physical progress, schedule performance and cost performance.

Deliverable: baseline governance decision record, permissions matrix and report-consumer contract.

## 5. Explicit exclusions

Unless separately approved after WP-FIN01 decisions, do not:

- Add EVM calculations, dashboards or schema fields.
- Modify the schema-v5 headers or existing financial/procurement rows.
- Change current WBS progress methods, weights, hierarchy, IDs or baseline semantics.
- Convert committed procurement amounts into actual cost without an approved accounting rule.
- Infer currency, exchange rates, cost-account assignments, status dates or missing values.
- Reconcile or rewrite historical financial records.
- Connect accounting/ERP systems or introduce paid services.
- Run live Google Sheets/Drive operations, deploy, merge PR #109 or modify `main`.

## 6. Acceptance criteria

WP-FIN01 can be considered complete at source/design level only when:

1. The financial/procurement source-to-consumer matrix is complete for the bounded scope.
2. Each relevant canonical field has a physical source, alias rule, data type, unit/currency, owner and unavailable-state behavior.
3. Budget, commitment, actual cost, forecast and payment are explicitly distinguished with no double-counting ambiguity.
4. WBS-to-cost-account ownership and allocation rules are documented.
5. Time-phased budget, status-date and period-close rules are approved.
6. EV earning methods are approved for applicable work types and are not conflated with elapsed duration or ordinary WBS weights.
7. EVM formulas, forecast assumptions, denominator handling and data-quality exceptions are specified.
8. Financial baseline revision, history and approval rules are documented.
9. Permission and reporting/export consumer impacts are mapped.
10. Any proposed implementation is separated into a follow-on work package with its own scope, tests and owner approval.

Source/mock tests may validate a later implementation. They cannot establish live accounting accuracy, Apps Script runtime behavior, browser acceptance, live Sheets/Drive integrity, identity/role acceptance or production readiness.

## 7. Proposed sequence and decision gates

| Gate | Work | Exit decision |
|---|---|---|
| A | Source audit and lineage matrix | Confirmed defects, gaps and residual risks are evidenced. |
| B | Cost structure, financial data and EVM policy design | Programme owner approves or rejects the business/data rules. |
| C | Follow-on implementation proposal | A separately scoped implementation package is presented; no automatic implementation authority. |
| D | Source/mock regression and documentation | Only approved implementation is verified at source level. |
| E | Owner-led operational acceptance | Remains a separate, explicitly authorized final-stage activity. |

## 8. Residual risks carried forward

The WP-SI01–WP-SI06 closure decisions remain source-development closures only. The following remain open and are not replaced by WP-FIN01:

- Apps Script runtime and concurrency behavior.
- Browser, responsive, keyboard and assistive-technology acceptance.
- Live Google Sheets/Drive schema and data validation.
- Google identity, roles and permission acceptance.
- Live import/restore and operator recovery.
- Trigger, notification and email execution.
- Live exports, rendered reports and production/operator acceptance.

## 9. Programme controls

- Continue only on `pms-modernization/workspace-actions-and-compact-forms`.
- Keep PR #109 Draft/Open/Unmerged and `main` untouched.
- Zero-cost tools only.
- No deployment, live data mutation, destructive testing, paid service or production operation.
- Preserve the approved Project → Module → Activity → Task hierarchy, existing IDs and current fail-closed schema compatibility protections.
- This document is a proposal. It does not mark WP-FIN01 as active or approved.
