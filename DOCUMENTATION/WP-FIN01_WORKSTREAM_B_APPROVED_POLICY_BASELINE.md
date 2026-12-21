# WP-FIN01 — Workstream B Approved Policy Baseline

**Programme:** PMS-VRY Comprehensive Modernization Programme  
**Milestone:** Structural Integrity & Project Controls Standardization  
**Work package:** WP-FIN01 — Financial Data Integrity & EVM Readiness  
**Status:** Workstream B policy baseline APPROVED by programme owner (2026-12-20)  
**Repository / branch:** `vryburanfh-prog/PMS-VRY` / `pms-modernization/workspace-actions-and-compact-forms`  
**Related audit:** `WP-FIN01_SOURCE_TO_CONSUMER_AUDIT.md`  
**Change class:** Governance and design specification only; no application or database mutation is authorized by this document.

---

## 1. Approval record and authority

The programme owner approved all recommendations in the WP-FIN01 Workstream B policy proposal on 2026-12-20.

This approval establishes the design direction for:
1. Budget and cost-account governance.
2. WBS-to-cost-account relationships.
3. Project and portfolio currency controls.
4. Separate treatment of commitments, incurred actual cost, invoices, payments and forecasts.
5. Time-phased, version-controlled financial baselines.
6. Earned Value (EV) earning rules and calculation governance.
7. Common status-date and reporting-period controls.
8. Explicit data-quality and unavailable-value states.

**Approval boundary:** This is approval of policy direction and detailed design. It is not approval to change existing source code, physical Google Sheets headers, historical financial records, permissions, live workbooks, production configuration, or to deploy. Each implementation increment and any physical schema migration still requires its own evidence-based review and approval.

## 2. Design principles

- **Single meaning per measure:** budget, commitment, incurred cost, invoice, payment, forecast and EV must not be conflated.
- **Traceability:** every financial value must be attributable to a project and, where applicable, a cost account, WBS scope, source reference and reporting period.
- **No false zero:** zero, missing, blank, invalid, restricted and not-yet-calculable are distinct states.
- **Baseline control:** approved budgets and revisions are versioned; historical approved periods are not silently overwritten.
- **Status-date consistency:** PV, EV and AC comparisons use the same approved status date and compatible period boundaries.
- **Separation of measures:** physical/weighted WBS progress remains distinct from monetary EV.
- **Fail closed:** ambiguous currency, unsupported schema, invalid source values or incomplete provenance must not produce authoritative financial totals.
- **Minimum sufficient structure:** add no field, tab, workflow or feature unless a documented consumer, control or audit requirement justifies it.
- **Backward compatibility:** inspect existing headers, rows, imports, exports, snapshots and reports before proposing physical schema changes.

## 3. Budget and cost-account governance

### 3.1 Distinct budget concepts

The design must distinguish:
- **Contract value:** commercial/project contract reference; not automatically the cost baseline.
- **Project approved budget:** project-level authorization/control value, subject to an explicit reconciliation rule.
- **Control-account budget / cost-account budget:** authorized budget assigned to a governed scope and accountable owner.
- **Time-phased budget:** distribution of approved budget across reporting periods; the basis for Planned Value.
- **Management reserve / contingency:** separate governance concepts if the organization uses them; do not silently include or exclude them from BAC.

The Project Register's `Approved_Budget` and Financial_Monitoring line-item budgets must not be added together or treated as equivalent until the owner-approved reconciliation policy defines their relationship. The future design must prevent double counting.

### 3.2 Cost account as the bridge

A governed cost account/control account is the financial control point connecting authorized scope, responsible ownership, budget, actual cost, commitments and forecasts. It may reference a Module, Activity or Task where the approved management granularity requires it.

Do not automatically assign a cost account solely from a WBS progress weight or assume that every WBS leaf is a cost account. Define:
- accountable cost owner;
- unique cost-account identity and lifecycle;
- project ownership;
- optional WBS relationship and allocation rule;
- budget authority and change approval;
- mapping for shared, indirect and overhead costs;
- treatment of unallocated costs and controlled reconciliation.

The design must allow legitimate project-level or indirect costs without inventing a false WBS parent.

## 4. Currency policy

- Establish one explicit reporting currency per project as the initial design baseline.
- Every authoritative financial amount must be interpreted in a known currency.
- Currency must not be inferred from a display symbol, locale, user profile or a USD default without an approved organizational rule.
- Portfolio aggregation is allowed only where amounts share a compatible reporting currency, or after a separately approved FX policy defines source, rate, effective date, conversion direction, rounding and audit evidence.
- If project currencies differ and no approved conversion exists, show separate currency totals or an unavailable/not-comparable state; do not sum them into a misleading portfolio total.
- Existing historical amounts must not be reinterpreted or converted as part of this design approval.

The current source audit found currency-blind aggregation and currency stored only at Project level. These are design constraints to resolve before enabling authoritative cross-project financial totals.

## 5. Financial measure definitions

| Measure | Policy meaning | Must not be treated as |
|---|---|---|
| Budget / BAC | Approved cost budget for the defined scope and baseline | Contract value by default |
| Commitment | Authorized obligation such as an approved PO/contract commitment, net of governed changes | Actual cost or payment |
| Incurred actual cost (AC) | Cost recognized as incurred for work/resources in a defined period, under the organization's accounting rule | Cash paid or an undated cumulative amount |
| Invoice | Supplier claim/billing document with invoice identity, date, amount, currency and matching status | Proof that all invoiced value is incurred or paid |
| Payment | Cash settlement/disbursement against an obligation or invoice | Automatic evidence of period AC |
| Forecast / ETC | Estimate of remaining cost to complete defined scope | Remaining budget unless formally equivalent |
| EAC | Forecast total cost at completion under an identified method and assumptions | Approved budget |
| EV | Budgeted value of completed authorized scope under an approved earning rule | Physical progress percentage multiplied by project budget without control-account rules |

Commitment, invoice, payment and actual-cost states must remain separately traceable. Procurement data must not be automatically added to Financial actual or commitment totals without an explicit matching/reconciliation rule that prevents duplication.

## 6. Actual-cost and period provenance

A reliable EVM model requires actual cost by period and status date. A single undated aggregate `Actual_Expenditure` value cannot reconstruct historical AC, late postings, accruals or period performance.

The design specification must define the minimum evidence for an actual-cost record:
- stable transaction identity;
- Project and applicable cost-account identity;
- amount and currency;
- incurred/posting date and reporting period;
- source document/reference and source type;
- accounting/approval status;
- correction/reversal linkage where applicable;
- created/updated audit provenance.

Whether invoice and payment records are stored as separate first-class registers or referenced from an accounting source remains a detailed design choice, not a pre-approved tab count. Avoid duplicating an external accounting ledger if a controlled source reference and reconciliation interface is sufficient.

Historical aggregate values may be retained as legacy summaries, but must not be represented as periodized AC unless evidence supports the conversion.

## 7. Financial baseline and period governance

- A financial baseline is approved, versioned and immutable in its historical form.
- Baseline revisions record reason, authority, approval, effective date/status date and the affected scope/periods.
- Approved budget is distributed into reporting periods at the governed cost-account level.
- PV is derived from the approved time-phased baseline through the selected status date.
- Revisions must not silently rewrite prior-period planned values; the design must preserve the originally approved baseline and the authorized revised baseline.
- Define reporting calendar, period close, cut-off, late-posting treatment, correction/reversal and restatement policy.
- Schedule/WBS baseline and financial performance measurement baseline are related but distinct controlled baselines. A schedule baseline is not automatically a time-phased cost baseline.

No financial baseline revision is to be created from an ordinary WBS progress update unless an explicitly approved governance rule requires it.

## 8. Earned Value measurement policy

### 8.1 Separate physical progress and EV

The current PMS-VRY WBS progress model remains a scope/schedule progress measure. Monetary EV is calculated from the approved budget assigned to scope and the approved earning method. Do not relabel a WBS percentage as EV.

### 8.2 Permitted earning-method design

Select the method at the work package/control-account level based on the nature of work, with documented rationale and approval:

1. **Physical quantity / units complete:** for measurable production with defined units, approved total quantity, verified completed quantity and acceptance/evidence controls. EV is earned against the budget assigned to the measured scope.
2. **Weighted milestones / deliverables:** for discrete work with objectively verifiable milestones and approved weights summing to 100% of the defined scope budget.
3. **0/100 or 50/50 fixed formula:** only for suitable short-duration discrete work where the chosen rule is approved and resistant to subjective progress inflation.
4. **Level of Effort (LOE):** only for genuinely time-driven support work whose value is earned through the passage of the approved performance period; it must not be used to disguise discrete deliverables.
5. **Manual weighted assessment:** only where objective quantity or milestone evidence is unsuitable, with predefined criteria, accountable assessor, evidence, approval and audit trail. It must not become an unrestricted free-form percentage.

Elapsed duration alone, expenditure/spend, invoice/payment, procurement commitment, or subjective status labels do not earn EV for discrete production work.

### 8.3 Core EVM measures

For a common status date and approved baseline:
- **PV (Planned Value):** time-phased budgeted value of work planned by the status date.
- **EV (Earned Value):** budgeted value of authorized work actually completed under its approved earning rule by the status date.
- **AC (Actual Cost):** recognized actual cost incurred for the same scope and period cut-off.
- **BAC:** Budget at Completion for the defined baseline scope.

Where inputs are valid and comparable:
- CV = EV − AC
- SV = EV − PV
- CPI = EV / AC, only when AC is valid and greater than zero
- SPI = EV / PV, only when PV is valid and greater than zero

Forecast formulas such as EAC, ETC, VAC and TCPI must be selected only after the organization approves the applicable method, assumptions, scope of calculation and treatment of atypical performance. The design must not silently choose one forecast formula or imply that one is universally correct.

### 8.4 EVM readiness gate

Do not publish authoritative CPI/SPI/EAC or claim EVM readiness until the applicable scope has:
- an approved, time-phased cost baseline and BAC;
- approved cost-account and WBS ownership/mapping;
- an approved earning method and evidence for EV;
- actual cost with period/date and currency provenance;
- a common status date and period-close rule;
- valid, comparable PV/EV/AC values;
- defined handling of change control, actual corrections and unavailable data.

If any prerequisite is absent, return a clear not-ready/unavailable state with reasons rather than a fabricated KPI.

## 9. Data-quality and availability contract

Every financial calculation and consumer must distinguish at least:
- valid numeric zero;
- valid non-zero amount;
- missing/not supplied;
- blank legacy value;
- invalid/non-numeric value;
- currency unknown or incompatible;
- source restricted by permission;
- stale or outside reporting period;
- not applicable;
- not calculable because prerequisites are missing.

A missing or invalid amount must not be coerced to zero. Aggregations must disclose excluded/unavailable rows and must not report a complete total when source coverage is incomplete. Read models, dashboards, reports, snapshots and exports must preserve the same availability semantics.

## 10. Proposed logical data domains — not a physical schema approval

The design may require logical records for:
- Cost Accounts / Control Accounts;
- Financial Baseline and Baseline Revisions;
- Period Budget Distribution (time-phased PV);
- Actual Cost Transactions (periodized AC);
- Commitments and commitment changes;
- Invoice references/status;
- Payment references/status;
- Forecast / ETC / EAC snapshots and assumptions;
- EV measurement records or evidence links.

These are conceptual domains, not a direction to create nine spreadsheet tabs. Consolidation, references to existing authoritative systems, and the minimum number of physical tables must be evaluated against actual consumers, permissions, import/export, reporting, retention, audit and operator burden. The existing schema-v5 mismatch must be handled by explicit compatibility policy; do not rename or reinterpret `Payment_Status` as `Financial_Status` without evidence and owner approval.

## 11. Standards alignment and tailoring

The policy discussion is aligned in intent with recognized project-controls and Earned Value Management practice, including ISO 21508 guidance and established EVM concepts. This is not a claim of ISO certification or formal conformity. Standards do not prescribe this repository's spreadsheet tabs, field names, formulas or organizational delegations. The final procedures must be tailored to the organization's governance, contract/accounting environment and data maturity, and any formal compliance claim requires a separate assessment.

## 12. Approved work sequence and gates

| Stage | Deliverable | Gate |
|---|---|---|
| B1 | Approved policy baseline (this document) | Owner approved — complete |
| B2 | Cost-account/WBS ownership and budget authority model | Review and explicit owner approval |
| B3 | Financial data dictionary, measure definitions and logical relationship model | Review and explicit owner approval |
| B4 | Existing Google Sheets physical-schema and historical-data compatibility audit | Evidence first; no writes |
| B5 | Minimum physical schema proposal, migration/backup/recovery plan and import/export compatibility | Explicit owner approval before schema change |
| B6 | API, calculation and availability contracts; frontend/report/export consumer mapping | Explicit owner approval before implementation |
| B7 | Source implementation and focused zero-cost regression tests | Exact-head verification |
| B8 | Final source-level readiness and residual-risk assessment | Owner review |
| Final acceptance | Apps Script runtime, browser and live Google Sheets/Drive checks | User-led final stage, separately authorized |

## 13. Explicit exclusions and safeguards

- No change to Google Sheets headers, row data, historical amounts or workbook tabs.
- No source-code implementation in this policy-baseline increment.
- No live schema migration or invocation of the existing schema-v7 migration workflow.
- No deployment, merge, production operation, email/trigger execution or destructive test.
- No paid services or billing changes.
- WP-SI07 remains paused in its original scope; the separately approved frontend/API/process-flow alignment work and its deferral to WP-SI08 remain as previously recorded. This WP-FIN01 work does not silently restart WP-SI07 or WP-SI08.
- Final live runtime and spreadsheet acceptance remains reserved for the user-led final stage.

## 14. Next action

Proceed to **B2 — Cost-account / WBS ownership and budget-authority model**. This is a design-only increment: map ownership, permissible WBS granularity, indirect/shared cost handling, budget authority, reconciliation and change control. Do not create physical schema or implementation code until B2–B5 are reviewed and approved.

---

**Approval record:** Programme owner approved all proposed Workstream B policy directions on 2026-12-20.  
**Interpretation:** Approved policy baseline for design progression; not a blanket authorization for code, schema, historical-data or production changes.
