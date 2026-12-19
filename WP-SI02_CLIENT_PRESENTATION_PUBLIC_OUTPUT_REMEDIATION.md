# WP-SI02 — Client Presentation Public Output Remediation
**Status:** Source-level remediation complete; live legacy rows and public acceptance remain pending  
**Branch:** `pms-modernization/workspace-actions-and-compact-forms`  
**CI:** Project Progress and Client Presentation Security Regression #89 / run 50483765461 — 31 passed, 0 failed

## 1. Finding

The prior public client-deck path exposed more than the approved presentation content:
- New `Deck_JSON` included `rawMetrics: factPacket`.
- The public bearer-token endpoint returned the entire parsed Deck_JSON.
- `Presentation.html` exposed each slide's `speakerNotes` through a public Presenter notes toggle.
- Blank Status was treated as PUBLISHED in both public lookup and the privileged deck list.

This conflicted with the approved boundary that client output must not expose raw fact packets or presenter notes and that publication must fail closed.

## 2. Implemented source corrections

1. Added recursive `sanitizeClientPresentationPayload_`. It removes `rawMetrics`, `speakerNotes` and `presenterNotes` keys (case- and punctuation-insensitive) at any object/array depth.
2. New presentation generation sanitizes the payload before persistence and before returning it to the creator. New Deck_JSON no longer stores rawMetrics or presenter notes.
3. `apiGetPublishedClientDeckByToken` sanitizes stored JSON before returning it. This protects legacy deck rows already containing those fields without rewriting their stored values.
4. Public token lookup now requires an explicit `Status = PUBLISHED` (case-insensitive). Blank, DRAFT, PENDING and ARCHIVED rows are not public.
5. `apiGetPresentationScopeOptions` now lists only explicitly PUBLISHED decks; blank legacy status is not presented as a published link.
6. Removed the Presenter notes control, details element, state and rendering code from `Presentation.html`.

## 3. Regression coverage

New test file: `tests/client_presentation_public_sanitization.test.js`.

Coverage includes:
- recursive removal of rawMetrics/speakerNotes/presenterNotes;
- blank status rejection;
- rejection of ARCHIVED, DRAFT and PENDING statuses;
- sanitization of previously stored legacy deck JSON on public read;
- generation-time sanitization before persistence/return;
- no presenter-notes control or renderer in Presentation.html;
- privileged deck list requires explicit PUBLISHED status.

CI run #89: **31 passed / 0 failed**. The same workflow also runs the Project Progress Integrity tests.

## 4. Remaining boundaries and follow-up

- Existing stored `Client_Presentations.Deck_JSON` rows were not rewritten. Their rawMetrics/presenterNotes remain in stored sheet JSON, but the public API now strips them on read. A future authorized data migration is not required for public-output protection and must not be run without separate approval.
- No live Google Sheet or published token was accessed. No presentation was generated. No Apps Script deployment or browser acceptance was performed.
- The timestamp-only Deck_ID, absence of expiry/revocation timestamp, generation Audit_Logs gap and optional-sheet header reconciliation remain separate WP-SI02 findings.
- This correction is source/CI complete, not production operational acceptance.
