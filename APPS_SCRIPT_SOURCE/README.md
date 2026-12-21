# PMS-VRY — Apps Script User Source Package

This directory is the isolated application-source set for controlled user review and eventual Apps Script transfer.

## Source files

- `Code.gs`
- `Database.gs`
- `DatabaseSchema.gs`
- `DigestDispatchLedger.gs`
- `ProgressMeasurement.gs`
- `Security.gs`
- `index.html`
- `Presentation.html`

These eight files are copied by Git object identity from the repository-root application files at source baseline `6cfda773ff022378e4ae34983dac6b6e6c5ea33e`. The root files remain the development/CI canonical copies; this directory is a clean handoff snapshot, not a second independent development line.

## File roles

- `Code.gs`: primary server-side application/API implementation.
- `Database.gs`, `DatabaseSchema.gs`: database access and schema definitions/adapters.
- `DigestDispatchLedger.gs`: digest dispatch ledger/reconciliation logic.
- `ProgressMeasurement.gs`: progress measurement rules and calculations.
- `Security.gs`: authentication, authorization and security helpers.
- `index.html`: main web application interface.
- `Presentation.html`: client-deck presentation template; it is not a separate web app.

## Important: source-only, not yet deployment-ready

The repository branch does not contain a tracked `appsscript.json` manifest, a `.clasp.json` project mapping, or verified deployment configuration. Those must be obtained from the existing Apps Script project and checked against its current settings before transfer/deployment. Do not invent a Script ID, overwrite the live project, or deploy from this package yet.

When preparing the Apps Script project, preserve the exact file names above. Keep `Presentation.html` as the presentation template used by the app, not as a standalone web app. The source set does not include tests, GitHub workflows, programme/audit documents, or the sample Excel workbook.

## Baseline and controls

- Repository: `vryburanfh-prog/PMS-VRY`
- Branch: `pms-modernization/workspace-actions-and-compact-forms`
- Source baseline commit: `6cfda773ff022378e4ae34983dac6b6e6c5ea33e`
- WP-SI07 status: complete at source level only; live Apps Script, browser, Sheets/Drive, identity/role, trigger/email and operator acceptance remain outstanding.
- Schema v7 remains unchanged (30 tabs / 462 ordered headers).

For any subsequent source fix, update the root canonical source, run the relevant regressions, and deliberately refresh this handoff snapshot so the two sets do not drift.
