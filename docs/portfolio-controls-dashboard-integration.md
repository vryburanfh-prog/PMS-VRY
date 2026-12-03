# Portfolio Controls Dashboard Integration

## Purpose

The portfolio dashboard adapter combines the PMS portfolio API response with detailed project-controls reports. It is a read-only presentation model; it does not read Google Sheets, authenticate users, write records, or replace the existing portfolio API.

## Data flow

1. The PMS client calls the existing `apiGetPortfolioData(filters)` Apps Script API using its normal authenticated session.
2. The API applies the user's Portfolio view permission and project assignment/global-viewer scope before returning visible projects and portfolio KPIs.
3. For each visible project for which the user is allowed to view the required modules, the client/server integration obtains the project-scoped records through existing authorized APIs.
4. The integration passes only those already-authorized records to `buildPmsProjectControlsReport({ project, statusDate, activities, dependencies, baselines, milestones, risks, issues, financialItems })`.
5. The integration passes the original portfolio API response and the resulting project reports to `buildPmsPortfolioDashboardModel(portfolioData, projectControlReports)`.
6. The resulting model preserves existing portfolio KPIs and provides project-level controls indicators and warnings.

## Authorization requirements

- Never call this adapter as a substitute for `apiGetPortfolioData` or the PMS permission checks.
- Never pass records from projects that are not present in the authenticated portfolio response.
- Build each detailed report only from records returned by an API that has already enforced the caller's module permission and project assignment.
- If a user cannot view a module (for example, Financial Monitoring), omit that module's records and expose the corresponding metric as unavailable. Do not infer a zero value.
- Do not expose raw risk or issue descriptions in a cross-project dashboard unless the caller has the relevant module permission.
- The adapter rejects any report whose project ID is outside the visible portfolio scope.
- Keep dashboard requests read-only. No save, approval, audit, or deployment action is performed by these functions.

## Important metric limitations

- CPM uses baseline duration in working-day units and supports Finish-to-Start dependencies with zero lag. Calendar and holiday logic must be supplied by a future calendar-aware layer.
- EVM SPI/CPI are intentionally unavailable until approved time-phased Planned Value and Earned Value data are provided. Progress percentages are not substituted for PV/EV.
- Currency is not inferred from the current Financial_Monitoring fields.
- Risk severity follows the existing PMS numeric bands: 15+ Critical, 10–14 High, 5–9 Medium. Unrecognized ratings remain unclassified.
- Project controls reports are optional per visible project. A project with no detailed report remains in the dashboard, with its controls subsection unavailable rather than treated as healthy.

## Example (Node integration layer)

```js
const { buildPmsProjectControlsReport } = require('../src/pms-project-controls');
const { buildPmsPortfolioDashboardModel } = require('../src/pms-portfolio-dashboard');

// portfolioData must be the response from the authenticated PMS API.
const projectReports = authorizedProjectInputs.map(input =>
  buildPmsProjectControlsReport(input)
);

const dashboard = buildPmsPortfolioDashboardModel(portfolioData, projectReports);
```

This Node adapter is not loaded directly by Google Apps Script. A future Apps Script integration must port or bundle compatible pure functions and must preserve the same authorization checks. Do not deploy a new API endpoint until that implementation is separately tested in the Apps Script runtime.


## Apps Script endpoint added on the modernization branch

The branch now contains `apiGetProjectControlsInputs(projectId)` in `Code.gs`. It is a read-only API endpoint that:

- Requires `Projects:view` for the requested project, which also enforces project assignment for non-administrators.
- Checks view permission independently for `WBS_Schedule`, `Milestones`, `Risks`, `Issues`, and `Financial_Monitoring`.
- Returns only rows whose `Project_ID` matches the requested project and excludes archived rows where applicable.
- Returns `null` for a dataset when its module permission is absent, and an empty array when access is granted but there are no records.
- Removes internal `_rowIndex` metadata from returned records.
- Does not write records, create audit entries, or change approvals.

The Node adapter now includes `buildPmsProjectControlsReportFromApi(apiData)`, which preserves module availability. A denied module is represented as unavailable rather than a healthy zero. Risk and issue summaries can still be computed when the schedule module is empty or inaccessible.

## Validation boundary

Static CI checks compile the Apps Script endpoint function and assert its permission gates, project scoping, metadata redaction, and read-only behavior. These checks do not replace deployment-time testing in the Google Apps Script runtime. The endpoint remains on this GitHub branch only; it has not been deployed to the live Apps Script project.


## Portfolio dashboard watchlist

The branch also adds `apiGetPortfolioControlsSummary(filters)`, used by the existing portfolio page in `index.html`. It derives its project set by calling the existing `apiGetPortfolioData(filters)`, so the portfolio's current role and project-assignment scope remains the source of truth.

The endpoint returns aggregate-only indicators (not source risk, issue, schedule, or financial records):
- Open high/critical risks
- Open issues
- Overdue milestones
- Forecast-late activities
- Projects over budget
- Projects over committed budget

Each metric is independently gated by its module view permission. A metric is `null` when the user lacks access or there are no source rows from which to assess it; zero is reserved for an available metric with no matching exceptions. The portfolio page displays unavailable metrics as an em dash. The watchlist is read-only and refreshes with the existing portfolio refresh action.

The portfolio endpoint uses the PMS risk score bands: scores 10–14 are High and 15+ are Critical. This is aligned with `computeRiskRatingLabel_` and the risk registry's stored rating labels.


The existing portfolio KPI response was also tightened so delayed-milestone, critical-risk, and open-issue totals are permission-gated. When a user lacks the relevant module permission, the API returns `null` and the dashboard displays an em dash rather than a misleading zero.

The watchlist now includes a project-level exceptions table alongside the portfolio totals. It shows only aggregate counts and budget/commitment flags for each project in the already-authorized portfolio. It does not expose raw risk descriptions, issue narratives, or financial line items.

## Exception prioritization

The dashboard model now exposes `prioritizedProjects` in addition to the original project ordering. It applies transparent, rule-based exception ordering; it is not a project-health score and does not introduce organization-wide thresholds:

1. **Urgent** — any open High/Critical risk, actual spending above budget, or overdue milestone.
2. **High** — commitments above budget or delayed activities, unless an Urgent condition is present.
3. **Attention** — open issues without a higher-priority exception.
4. **Monitor** — no recorded exceptions in the available controls.
5. **Incomplete / unavailable** — controls are missing or one or more module datasets are unavailable and no higher-priority exception can be established.

Each project includes reason text explaining its priority. Projects with equal priority retain their original portfolio order. The dashboard does not label a project Green/Amber/Red from this prioritizer; configurable health thresholds remain a separate, explicitly configured feature. Unavailable module data is never interpreted as evidence of good health.

## Project-level drill-down model

For each project with an authorized detailed report, the portfolio model now includes a compact `drilldown` object containing status date, planned/actual progress and variance, approved baseline revision/date, critical-activity count and working-day duration, delayed-activity/overdue-milestone counts, risk and issue totals, and financial budget/commitment/spend balances. It includes module availability so consumers can show unavailable sections distinctly. It deliberately excludes raw risk records, issue narratives, and activity/milestone row details from this cross-project model. The detailed project report remains available only to the caller that obtained the corresponding project-scoped, permission-checked API data.

Priority classification also treats missing metric coverage or missing financial data as `Incomplete`, rather than `Monitor`. A higher-priority exception that is positively observed still retains its priority while the reason text notes any unavailable coverage.

## Executive management summary

`buildPmsPortfolioDashboardModel()` now includes `managementSummary` with the number of visible projects, projects with/without detailed controls, project counts by exception-priority level, and per-module available/unavailable project counts for schedule, milestones, risks, issues, and financial monitoring. These are coverage and exception-priority counts, not a replacement for the existing portfolio KPIs or a fabricated overall health score. The summary is calculated only from the authorized project list and supplied project reports.


## Deterministic early-warning output

The native portfolio endpoint now returns an `alerts` array for each visible project and portfolio-wide `warningCounts`, `totalAlerts`, and `totalActionableAlerts` values. Each alert contains a stable `id` (`Project_ID:Rule_Code`), `code`, `severity`, `metric`, `value`, and a short aggregate `message`.

Current rule mapping:
- High: open High/Critical risk, overdue milestone, actual spend above recorded budget, or committed amount above budget.
- Medium: delayed activity, open issue, or baseline snapshot drift/coverage exception.
- Info: source module unavailable to the viewer, no financial records, or no approved baseline snapshot.

The UI displays the first two messages per project and a count of additional alerts. Informational coverage gaps are excluded from `totalActionableAlerts`. Messages contain aggregate indicators only; raw risk/issue narratives and financial line items are not copied into the portfolio alert response.

These are deterministic detection rules, not a persistent alert lifecycle. IDs are stable for deduplication design, but the current API does not store alert state, ownership, acknowledgement, resolution, audit transitions, or notifications. See [PHASE2_ALERT_LIFECYCLE_DESIGN.md](modernization/PHASE2_ALERT_LIFECYCLE_DESIGN.md).

## Configurable health scoring

`src/project-health.js` now also exports `assessWeightedProjectHealth(input)`. The caller must supply every dimension's metric direction, thresholds, positive weight, and red/amber/green score-point mapping. Weights must sum to 1. The model withholds the numeric score if any configured dimension is unavailable and returns an explicit incomplete state/coverage count instead.

No organization threshold policy or weight allocation is assumed by the repository, and the model is not enabled as a production score in the Apps Script UI. The organization must approve the scoring policy before a numeric health score is displayed. The existing exception-priority watchlist remains a separate transparent rule-based view.

## EVM data contract

The EVM calculator is tested, but live PV/EV/SPI/CPI are not calculated from budget, commitment, actual-spend, or progress-percent fields alone. An approved time-phased cost baseline and control-period data contract is required first. See [PHASE2_EVM_DATA_REQUIREMENTS.md](modernization/PHASE2_EVM_DATA_REQUIREMENTS.md).
