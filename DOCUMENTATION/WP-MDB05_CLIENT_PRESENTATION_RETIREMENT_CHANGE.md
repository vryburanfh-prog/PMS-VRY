# WP-MDB05 — Client Presentation Retirement and Target Schema Supersession

**Status:** Owner-directed design change recorded — implementation not yet authorized/performed  
**Date:** 2026-12-25  
**Authority:** Owner direction recorded in `WP-MDB05_OWNER_DECISION_AND_DIRECTION_RECORD.md`  
**Predecessor contracts:** Accepted WP-MDB02 / WP-MDB04 V1 design baseline  
**Target baseline:** V9 source contract, CENTRAL V2, PROJECT V2

## 1. Owner decision

The owner directs complete removal of the Client Presentation / client deck feature and all feature-specific supporting components. The owner already uses the **Client** system role for project stakeholder access to the PPCS. Preserve that role and its existing page/module access policy.

This is a feature-retirement change, not a removal of the Client role or a change to the existing Client role's read-only access.

## 2. Full retirement inventory for the later implementation package

| Area | Feature-specific components to retire | Required protection |
|---|---|---|
| Server module | `SOURCE_CODE/ClientPresentation.gs`, including deck tab helpers, scope options, generation, Gemini AI deck generation, sanitization and public token retrieval | Confirm no remaining non-presentation consumer depends on these functions. |
| Public routes | `doGet` handling for `action=getDeck` and `page=deck`; `apiGetPublishedClientDeckByToken` | Remove unauthenticated public deck route. Ordinary PPCS login and application routes remain. |
| Dashboard UI | Client Deck button; deck modal; WBS scope picker for decks; published deck history; copy/open presentation link; generate/publish controls; client-deck visibility synchronization and state | Keep project overview, report export, PPCS client dashboard and all normal project pages. |
| Dedicated HTML | `SOURCE_CODE/Presentation.html` and its deployment/package inclusion | Do not replace it with another public client portal; Client role already uses PPCS. |
| API/dispatcher | `apiGetPresentationScopeOptions`, `apiGenerateClientPresentation`, `apiGetPublishedClientDeckByToken` and allowlist entries | Keep API dispatcher and all non-presentation endpoints. |
| Authorization | `Client_Presentation_Export` system module, role permission ceiling/seed special-case, aliases and role permission rows for this module | Keep `Client` in `REQUIRED_SYSTEM_ROLES`, role normalization, PPCS page access and its existing read-only module grants. |
| Data schema | PROJECT `Client_Presentations` and CENTRAL `Client_Presentation_Publications` | Remove from new active role manifests. Do not delete data from the source workbook. |
| Primary-key/integrity | `Client_Presentations: Deck_ID` entry and presentation-specific required-table/consumer checks | Remove presentation-only checks while retaining generic schema, key and data integrity verification. |
| Config/secrets | `GEMINI_API_KEY` and `PRESENTATION_SITE_URL` uses dedicated to presentation feature | Remove feature-only code/config documentation. Do not delete a Script Property from any existing deployed project as part of design-only work. Later cleanup must verify no other consumer uses the key/property before deletion. |
| Tests | `client_presentation_generation_integrity.test.js`, `client_presentation_public_sanitization.test.js` and presentation-only assertions in shared contracts | Replace with feature-absence / no-public-route / no-presentation-table / no-permission-module regression assertions. Keep `client_role_access.test.js` and add/retain explicit checks that Client PPCS access is unchanged. |
| CI / packaging | Any workflow, deployment manifest, source-push script or test helper that explicitly requires or packages `Presentation.html` or presentation-only test files | Remove presentation-only requirements, but retain all general HTML source packaging and dispatch/test integrity checks. Inspect actual current workflow consumers before editing. |

## 3. Verified current-source touchpoints

Static repository inspection on `pms-multidb/project-isolated-databases` found:
- `SOURCE_CODE/ClientPresentation.gs` defines the deck generation, storage, public-read and Gemini helper.
- `SOURCE_CODE/Code.gs` `doGet(e)` routes `action=getDeck` and `page=deck`.
- `SOURCE_CODE/index.html` contains the Client Deck button, modal, history, scope selection and generation UI.
- `SOURCE_CODE/Presentation.html` is the public deck page.
- `SOURCE_CODE/Security.gs` includes `Client_Presentation_Export` in `SYSTEM_MODULES`, special permission policy and two private API names in `PMS_API_ALLOWLIST_`.
- `SOURCE_CODE/DatabaseSchema.gs` declares the 13-header optional `Client_Presentations` V8 tab.
- `SOURCE_CODE/DatabaseIntegrityVerification.gs` identifies `Client_Presentations` by `Deck_ID`.
- Dedicated test files exist for generation integrity and public sanitization.
- `tests/client_role_access.test.js` separately checks the Client role's PPCS permissions; it must not be removed.
- `PRESENTATION_SITE_URL` and `GEMINI_API_KEY` were found in the feature server module. Remove code references, but do not remove deployed Script Properties without confirming they have no unrelated consumers.

No code was edited and no tests were run.

## 4. Historical data and existing public links

The sample contains three PUBLISHED rows in the legacy `Client_Presentations` tab, each with a 32-character legacy Share_Token. Under the owner's direction:
- Do not migrate those rows into PROJECT V2.
- Do not create hash-index entries in CENTRAL.
- Do not copy, display, log or otherwise reproduce raw token values.
- Preserve the legacy tab and records in the verified source-retention archive only.
- The original source workbook is not modified or stripped of those rows as part of migration.
- Once the decommissioned source code is implemented and deployed, the `page=deck` and token routes will no longer be available, and existing public deck URLs will cease to resolve. That is an intentional consequence of the owner decision, not a migration failure.

If the owner later asks to erase the legacy data from source-retention archives/backups, treat that as a separate destructive data-retention decision with its own approval. This retirement direction alone does not authorize deletion of historical source data.

## 5. Superseding schema and manifest contracts

The accepted MDB04 V1 contracts included the Client Presentation feature. The new owner-directed target baseline removes its project-local tab and central publication-index tab. The remaining ordered headers are otherwise unchanged in this recalculation.

| Contract | Accepted V1 baseline | Owner-directed V2 baseline |
|---|---:|---:|
| Source schema family | V8 · 30 tabs · 469 headers | V9 · 29 tabs · 456 headers |
| CENTRAL | V1 · 16 tabs · 236 headers | V2 · 15 tabs · 222 headers |
| PROJECT | V1 · 22 tabs · 386 headers | V2 · 21 tabs · 373 headers |

Canonical hashes (SHA-256 over the exact ordered role manifest payload, all tabs required):
- CENTRAL / `V9` / `PMS_CENTRAL_V2`: `e9dc0ad81c35d6c17e650172b5788f05bc5690e06e4d789207429b258e5832f7`
- PROJECT / `V9` / `PMS_PROJECT_V2`: `984a0da1b4d7df2fe466ffdc59c7b32b30c0bf9835ccbccc54b616309e0dac51`

The SHA-256 routine was checked against the standard `abc` vector and reconstructed both accepted V1 hashes exactly before applying the two-tab removal. MDB07 must independently reproduce the new hashes from its implementation constants and pin them in tests. The V1 hashes remain historical acceptance evidence; V2 supersedes them for future implementation and target initialization.

Legacy V8 source workbook parsing must still recognize the 13-column Client_Presentations tab as a known archive-only source table. It must not be treated as an unknown extra tab or loaded into active V9 targets.

## 6. Migration behavior after feature retirement

1. Extract and verify the legacy Client_Presentations tab only as part of the restricted source-retention snapshot/checksum evidence, if it exists in the authoritative source.
2. Assign each of the three sampled rows a row-level disposition of SOURCE_ONLY_RETAINED.
3. Never put deck JSON, tokens or presentation payloads into CENTRAL, PROJECT V2, logs, normal exception reports or test fixtures.
4. Do not create `Client_Presentation_Publications`, do not hash the legacy tokens and do not generate new tokens.
5. Reconciliation must still account for every source row, including these source-only records, so no record is silently lost.
6. The verified source-retention artifact remains restricted to authorized custodians and retained for the approved observation/retention period.

## 7. Acceptance / implementation boundary

The owner has authorized the design direction and the corresponding architecture/migration-plan supersession. It does not authorize this WP to edit application source, tests, manifests in executable code, live Sheets, deployed Apps Script, public routes, Script Properties, backups or historical records.

The actual code and test removal belongs in the controlled source-implementation package (MDB07 or an owner-approved bounded implementation task). It must include Client role regression tests, dispatcher/API parity, public-route removal tests, role-manifest V2 hash tests, source V8 archive-only handling and no-token-leak assertions. Non-production deployment/rehearsal and public-link shutdown verification remain separate gates.

**Current outcome:** Client Presentation feature retirement is accepted as the target design. Client PPCS access remains in scope and unchanged. Source implementation, tests, live route shutdown and data erasure have not been performed.
