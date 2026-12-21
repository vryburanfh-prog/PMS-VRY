# PMS-VRY

Professional Project Management System — repository workspace.

## Repository layout

| Folder / file | Contents |
|---|---|
| [`SOURCE_CODE/`](SOURCE_CODE/) | Application source files used by the Google Apps Script web app |
| [`DOCUMENTATION/`](DOCUMENTATION/) | Programme plans, decisions, audits, contracts, status records and handoffs |
| [`tests/`](tests/) | Automated Node.js source and regression tests |
| [`SAMPLE_DATA/`](SAMPLE_DATA/) | Reference/sample database workbooks; not production data |
| [`.github/workflows/`](.github/workflows/) | GitHub Actions regression workflows |

## Application entry points

- `SOURCE_CODE/Code.gs` — server-side application and API.
- `SOURCE_CODE/index.html` — main web application interface.
- `SOURCE_CODE/Presentation.html` — client presentation template used by the application; not a separate web app.

## Development controls

- Work on `pms-modernization/workspace-actions-and-compact-forms`.
- Keep `main` untouched unless explicitly authorized.
- Keep PR #109 Draft/open/unmerged until separately approved.
- Zero-cost tools and workflows only.
- WP-SI07 is complete at source level; live Apps Script, browser and Google Sheets operational validation remains the next owner-led stage.

See [`DOCUMENTATION/README.md`](DOCUMENTATION/README.md) for the document index and [`SOURCE_CODE/README.md`](SOURCE_CODE/README.md) for the source inventory.
