# PMS-VRY Phase 1 Deployment Handover

**Status:** Source integration complete; deployment not yet configured or executed.  
**Repository:** `vryburanfh-prog/PMS-VRY`  
**Default branch:** `main`

## 1. Source files in the integrated project

The Apps Script source currently consists of:

- `Code.gs`
- `Database.gs`
- `Security.gs`
- `InitialSetup.gs`
- `WbsDiagnostic.gs`
- `index.html`
- `Presentation.html`
- `ClientDeck.html`

The `.github/workflows/pmo-snapshot-insert-integrity-tests.yml` file and `tests/` directory are repository CI assets, not Apps Script project files.

## 2. Configuration still required

The repository does not identify the target Apps Script project or its deployment settings. Before deployment, the maintainer must open the intended container-bound Apps Script project and confirm:

1. The project is bound to the correct PMS-VRY Google Sheets database.
2. The Apps Script project is the intended production or test project.
3. The project timezone and runtime settings are correct.
4. Required Script Properties are present in that project.
5. OAuth scopes have been reviewed and authorized by the project owner.
6. The web-app execution identity and access audience are deliberately selected.
7. The deployment version and rollback version are recorded.

Do not create a new standalone Apps Script project or point the source at a guessed spreadsheet. This application uses spreadsheet-bound services and project Script Properties.

## 3. Script Properties to reconcile

Source inspection confirms use of Script Properties for application configuration and secrets, including:

- `GOOGLE_OAUTH_CLIENT_ID`
- `GEMINI_API_KEY`
- trusted Administrator bootstrap/allowlist properties (see `ADMIN_BOOTSTRAP.md`)
- database and security configuration keys read by the application

The exact required values and existing production values must be reconciled from the intended Apps Script project's current settings. Do not copy secrets into Git, this document, or a deployment archive. A spreadsheet backup does not back up Script Properties.

## 4. Initial Administrator bootstrap

Follow `ADMIN_BOOTSTRAP.md` only when the intended project and spreadsheet have been positively identified. The one-time `PM_INITIAL_ADMIN_EMAILS` property must be configured by the authorized project owner and consumed by `initializeFirstAdministrator`. Do not invent or commit administrator email addresses.

## 5. Backup and recovery prerequisite

Follow `BACKUP_RESTORE_RUNBOOK.md`. The restore rehearsal is explicitly not execution-tested. A spreadsheet copy is not sufficient evidence of a complete application recovery because it does not include Apps Script source/deployments, Script Properties, or installable triggers. Do not run schema migration or destructive reset against production as part of deployment preparation.

## 6. Safe deployment sequence

1. Identify and record the correct Apps Script project and bound spreadsheet.
2. Create and inspect a full spreadsheet backup; verify the backup opens and contains expected tabs.
3. Export or otherwise preserve the current Apps Script source, Script Properties inventory (names only; never values), deployments, and installable trigger inventory.
4. Prepare a separate non-production Apps Script project and spreadsheet copy where available.
5. Transfer the listed Apps Script source files without the GitHub-only tests/workflow files.
6. Configure project manifest/runtime settings and review OAuth scopes in Apps Script.
7. Reconcile required Script Properties securely.
8. Run the trusted Administrator bootstrap only if required and only under the intended owner identity.
9. Execute the Phase 1 runtime test plan against the non-production copy.
10. Deploy a test web-app version; verify login, role permissions, key CRUD flows, client deck access/revocation, email/trigger behavior, and logs.
11. Record test evidence and compare the test deployment with the intended production access policy.
12. Only after runtime acceptance, deploy a versioned production release and retain the prior deployment for rollback.

## 7. Deployment is not performed by this handover

No production Apps Script project, Google Sheet, Script Property, trigger, or web-app deployment has been modified by this repository work. No Script ID, spreadsheet ID, OAuth client secret, API key, administrator address, execution identity, or audience setting has been guessed.

## 8. Current acceptance boundary

- GitHub source integration: complete.
- Consolidated automated regression suite: 135 passed, 0 failed on PR head before merge.
- Live Apps Script runtime/concurrency validation: not performed.
- Live Google Sheets/Drive and restore validation: not performed.
- Browser security and real public-link validation: not performed.
- Production deployment: not performed.

**Release disposition:** Ready for controlled deployment preparation, not certified for immediate production deployment.
