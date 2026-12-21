# PMS-VRY Application Source

This folder contains the application files. Keep the filenames unchanged when transferring them into the existing Google Apps Script project.

- `Code.gs` — server-side application and API implementation.
- `Database.gs` — database operations.
- `DatabaseSchema.gs` — schema definitions and adapters.
- `DigestDispatchLedger.gs` — digest dispatch ledger and reconciliation.
- `ProgressMeasurement.gs` — progress measurement calculations.
- `Security.gs` — authentication, authorization and security helpers.
- `index.html` — main web application interface.
- `Presentation.html` — client-deck presentation template, not a separate web app.

The root source files were moved here without changing their contents. Regression tests are in `../tests/`; their source readers are configured to read this folder. GitHub Actions workflow path filters are also aligned with this folder.

**Configuration boundary:** no verified `appsscript.json` or `.clasp.json` was present in the repository. Do not invent a Script ID or deploy until the existing Apps Script manifest and project mapping are verified.
