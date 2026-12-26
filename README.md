# PMS-VRY

Professional Project Management System — repository workspace.

## Repository layout

| Folder / file | Contents |
|---|---|
| `SOURCE_CODE/` | Google Apps Script application source |
| `DOCUMENTATION/` | Programme plans, decisions, audits, contracts, status records and handoffs |
| `tests/` | Automated Node.js source and regression tests |
| `SAMPLE_DATA/` | Reference/sample database workbooks; not production data |
| `.github/workflows/` | GitHub Actions regression and controlled test workflows |

## Application entry points

- `SOURCE_CODE/Code.gs` — server-side application and API.
- `SOURCE_CODE/index.html` — main web application interface.
- `SOURCE_CODE/Presentation.html` — client presentation template used by the application; not a separate web app.

## Workstream represented by this branch

- **Programme:** PMS-VRY Multi-Database Modernization — One Portfolio / Independent Project Databases.
- **Repository:** `vryburanfh-prog/PMS-VRY`.
- **Branch:** `pms-multidb/project-isolated-databases`.
- **Active package:** WP-MDB07 — Controlled Implementation & Regression.
- **Latest completed increments:** MDB07-06E1 — request normalization/fingerprint (native Node 8/8 PASS); MDB07-06E2 — typed CENTRAL reservation/journal (native Node 14/14 PASS).
- **Current increment:** MDB07-06E3 — PROJECT initializer and read-only verifier (contract/design audit started).
- **Tracking authority:** `DOCUMENTATION/MULTI_DATABASE_DEVELOPMENT_STATUS.md`.
- **Programme controls:** `DOCUMENTATION/MULTI_DATABASE_ROADMAP.md`, `DOCUMENTATION/MULTI_DATABASE_ARCHITECTURE_CHARTER.md`, `DOCUMENTATION/MULTI_DATABASE_SESSION_HANDOFF.md` and `DOCUMENTATION/MULTI_DATABASE_NEXT_SESSION_CONTINUATION_PROMPT.md`.

Other PMS-VRY workstreams remain isolated on their own branches. Their tracking documents are references only and do not override the active branch's Multi-Database controls.

## Development controls

- Keep all Multi-Database work on `pms-multidb/project-isolated-databases`.
- Keep the structural-integrity / UX modernization branch read-only; do not merge, cherry-pick or trigger its workflows.
- Zero-cost tooling only.
- No live Google Sheets/Drive operations, migration execution, production data/schema changes, deployment, merge or cutover without their separate explicit approval gates.
- Source/mock test evidence must not be described as native Node, Apps Script runtime, browser or live Google acceptance.
- Do not expand the approved one-portfolio / independent-project-database scope.

See `DOCUMENTATION/README.md` for the documentation index and the Multi-Database roadmap/status files for the current work-package state.
