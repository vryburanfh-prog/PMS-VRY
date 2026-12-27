# PMS-VRY Application Source

This folder contains the complete Apps Script project source. All `.gs` files share the Apps Script global namespace; preserve the existing function names, top-level global names, API dispatcher allowlist, and cross-file dependencies when editing or transferring the project.

## Core application and domain modules

- `Code.gs` — core application APIs, project/WBS/schedule/Gantt operations, portfolio and project reporting, financial/procurement operations, system readiness, and database lifecycle orchestration. The project employee directory, Gantt/baseline, WBS/schedule, Project Register and project reference-name read-only services use the CENTRAL auth and PROJECT context resolver. The bootstrap method reads its CENTRAL-owned display/auth tables through the shared request context.
- `ProjectControlsRegistry.gs` — Phase 7 Project Controls registry APIs, validation, WBS scoping, and mutation recovery.
- `PmoDigestTriggers.gs` — Phase 17 scheduled digest trigger configuration and run history.
- `PmoEscalations.gs` — Phase 18 escalation workflow rules, link handling, and shared ancillary-sheet header validation.
- `PmoSnapshots.gs` — Phase 19 PMO snapshot capture, visibility, scope, and metrics.
- `ClientPresentation.gs` — Phase 22 client presentation generation, sanitization, publishing, and public-deck retrieval.

## Data, schema, and integrity modules

- `Database.gs` — shared database access, range conversion, locking, cache boundaries, record operations, and optional explicit progress-evidence row injection for context-bound WBS projections.
- `DatabaseSchema.gs` — legacy V8 single-workbook schema definitions and adapters.
- `MultiDatabaseManifest.gs` — accepted V9 CENTRAL/PROJECT role manifests and deterministic contract-hash validation (pure functions; no spreadsheet or Drive I/O).
- `DatabaseSchemaMigration.gs` — schema migration planning/execution helpers.
- `DatabaseSchemaReadOnlyAudit.gs` — non-mutating schema audit.
- `DatabaseSchemaRepair.gs` — guarded schema repair operations.
- `DatabaseBackupIntegrity.gs` — backup verification and integrity checks.
- `DatabaseIntegrityVerification.gs` — database integrity verification.
- `DatabaseManagementAudit.gs` — database lifecycle operation-history support.

## Security, progress, and digest infrastructure

- `Security.gs` — authentication, authorization, API dispatch, and security helpers.
- `ProgressMeasurement.gs` — progress standards, calculation and roll-up logic, and schema adapters.
- `DigestDispatchLedger.gs` — idempotent digest dispatch ledger and reconciliation.
- `MultiDatabaseManifest.gs` — V9 CENTRAL/PROJECT role manifests and deterministic contract-hash validation.
- `ProjectEventIntegrity.gs` — canonical immutable project-event serialization, SHA-256 hashing and event-set validation.
- `MultiDatabaseContext.gs` — trusted central configuration, read-only V9 role verification, and frozen server-only CENTRAL/PROJECT context factories.
- `MultiDatabaseAuthorization.gs` — CENTRAL-only session/role/assignment/page authorization, private request-context reuse, and the permission-before-registry, registry-before-open PROJECT database resolver.\n- `ProjectProvisioningRequest.gs` — pure Project Register request normalization and idempotency fingerprint contract (MDB07-06E1).\n- `ProjectProvisioningCentral.gs` — typed CENTRAL project reservation and append-only provisioning journal primitives (MDB07-06E2).\n- `ProjectProvisioningProject.gs` — private PROJECT V2 descriptor factory, safe initializer, metadata/read-back and independent read-only verifier (MDB07-06E3).

## HTML templates

- `index.html` — main PPCS web application.
- `Presentation.html` — client-deck presentation template; it is not a separate web application.

Regression tests are in `../tests/`; test source readers and GitHub Actions path filters must include the domain module that owns a moved function. The Apps Script source-push workflow copies all `.gs` and `.html` files from this directory.

**Configuration boundary:** no verified `appsscript.json` or `.clasp.json` is maintained in this repository. Do not invent a Script ID or deploy until the existing Apps Script manifest and project mapping are verified.

