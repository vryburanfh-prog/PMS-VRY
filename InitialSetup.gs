/**
 * One-time bootstrap for the trusted Administrator allowlist.
 *
 * Before running from the Apps Script editor as the script owner:
 * 1. Add Script Property PM_INITIAL_ADMIN_EMAILS with approved addresses
 *    separated by commas, semicolons, or newlines.
 * 2. Run initializeFirstAdministrator once.
 * 3. The bootstrap property is deleted after the allowlist is saved.
 *
 * This file intentionally contains no real administrator email addresses.
 */
function initializeFirstAdministrator() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const properties = PropertiesService.getScriptProperties();
    const raw = String(properties.getProperty('PM_INITIAL_ADMIN_EMAILS') || '').trim();
    if (!raw) {
      throw new Error('Set the PM_INITIAL_ADMIN_EMAILS Script Property before running the administrator bootstrap.');
    }

    if (typeof getTrustedAdminEmails_ === 'function' && getTrustedAdminEmails_().length) {
      throw new Error('The trusted Administrator allowlist is already configured. Use the normal administrator-management process instead.');
    }

    const trustedAdminEmails = raw.split(/[;,\\n]/)
      .map(function(email) { return String(email || '').trim().toLowerCase(); })
      .filter(Boolean).filter(function(email, index, all) { return all.indexOf(email) === index; });
    if (!trustedAdminEmails.length || trustedAdminEmails.some(function(email) {
      return !/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email);
    })) {
      throw new Error('PM_INITIAL_ADMIN_EMAILS must contain valid email addresses separated by commas, semicolons, or newlines.');
    }

    // The empty-allowlist check, trusted-list write, and one-time property removal
    // must be serialized to prevent simultaneous bootstrap executions overwriting each other.
    setPMSuperAdminEmails_(trustedAdminEmails);
    properties.deleteProperty('PM_INITIAL_ADMIN_EMAILS');
    Logger.log('Administrator allowlist initialized. Count: ' + trustedAdminEmails.length);
    return { success: true, administratorCount: trustedAdminEmails.length };
  } finally {
    lock.releaseLock();
  }
}
