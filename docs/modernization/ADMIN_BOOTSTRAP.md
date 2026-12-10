# Trusted Administrator Bootstrap

The bootstrap script intentionally contains no administrator email addresses.

## One-time setup

1. Open the TEST Apps Script project attached to the intended TEST spreadsheet.
2. Confirm `PM_DATABASE_BINDING_OWNER_EMAIL` and `PM_TEST_DATABASE_SPREADSHEET_ID` identify the verified owner and the intended TEST spreadsheet. Do not use the WebApp binding property for this step.
3. In Project Settings → Script Properties, add `PM_INITIAL_ADMIN_EMAILS` with the approved initial Administrator address or addresses separated by commas, semicolons, or newlines. Add `PM_INITIAL_ADMIN_NAMES_JSON` as a JSON object mapping every normalized initial Administrator email address to a non-empty display name (maximum 150 characters). The keys must match `PM_INITIAL_ADMIN_EMAILS` exactly.
4. For the explicitly configured TEST spreadsheet, run `initializeConfiguredTestAdministrator` from the Apps Script editor while signed in as the verified owner. For a separate spreadsheet created by the guarded fresh initializer, the explicit-ID `initializeFirstAdministrator` entry point remains available.
5. Confirm the execution succeeds and the temporary `PM_INITIAL_ADMIN_EMAILS` and required `PM_INITIAL_ADMIN_NAMES_JSON` properties are deleted. The persistent `PM_ADMIN_EMAILS` property is then the trusted allowlist.
6. The bootstrap verifies the complete schema, exact tab inventory and ordered headers, empty operational tables, empty Users/Auth_Credentials/Auth_Sessions/Audit_Logs tables, and the seeded Role_Permissions matrix. It serializes the operation with ScriptLock, verifies written user and audit rows, and compensates partial writes on failure.
7. The bootstrap creates Administrator user records and trusted allowlist entries, but **does not create passwords or authentication credentials**, and does not change the WebApp database binding. Complete and test the separate credential setup flow before normal sign-in.
8. Do not rerun the bootstrap after the allowlist is initialized; use normal administrator-management functions for later changes.

The one-time property is a temporary bootstrap input, not a permanent secret store. Do not commit real administrator addresses to source control or include them in screenshots/logs. Current application text sources use generic example.com placeholders. Historical Git commits may still contain previously committed values; changing the current files does not erase Git history. The root PMS_Source Code.zip binary snapshot has not been inspected and must be reviewed separately. A history rewrite would be a separate coordinated repository operation and is not performed by this remediation.
