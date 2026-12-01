# Trusted Administrator Bootstrap

The bootstrap script intentionally contains no administrator email addresses.

## One-time setup

1. Open the Apps Script project attached to the intended PMS-VRY spreadsheet.
2. In Project Settings → Script Properties, add PM_INITIAL_ADMIN_EMAILS with the approved initial Administrator addresses separated by commas, semicolons, or newlines.
3. From the Apps Script editor, run initializeFirstAdministrator while signed in as the script owner. The existing setPMSuperAdminEmails_ helper independently verifies that the active and effective users match.
4. Confirm the execution succeeds and the PM_INITIAL_ADMIN_EMAILS property is deleted. The persistent PM_ADMIN_EMAILS property is then the trusted allowlist.
5. The bootstrap serializes the initial allowlist check and write with ScriptLock, normalizes addresses to lowercase, removes duplicate entries, and deletes the temporary property only after the allowlist save succeeds.\n6. Do not rerun the bootstrap after the allowlist is initialized. It refuses to overwrite an existing non-empty allowlist; use the normal administrator-management process for later changes.

The one-time property is a temporary bootstrap input, not a permanent secret store. Do not commit real administrator addresses to source control or include them in screenshots/logs. Current application text sources use generic example.com placeholders. Historical Git commits may still contain previously committed values; changing the current files does not erase Git history. The root PMS_Source Code.zip binary snapshot has not been inspected and must be reviewed separately. A history rewrite would be a separate coordinated repository operation and is not performed by this remediation.
