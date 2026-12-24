/**
 * PMO Tools database completeness audit adapter.
 * Reuses the existing Cutover/system-readiness audit; it does not maintain
 * a second schema inventory or mutate spreadsheet data.
 */
function apiAuditDatabaseCompleteness(activeProjectId) {
  assertDatabaseTransferAdmin_();
  var result = apiGetSystemReadinessStatus(activeProjectId);
  if (!result || result.success !== true) {
    throw new Error('The existing Cutover audit did not return a verified result.');
  }
  var historyWarning = '';
  try {
    appendDatabaseLifecycleHistory_({
      operationId:'AUD-' + Utilities.getUuid(),
      operation:'AUDIT',
      outcome:result.schemaValid === true ? 'COMPLETED' : 'ISSUES_FOUND',
      completedAt:new Date().toISOString(),
      tabCount:Number(result.totalSchemaTabs || 0),
      headerCount:Number(result.headerIssueTabs || 0),
      error:result.schemaValid === true ? '' : 'Cutover schema audit reported missing tabs or header contract issues.'
    });
  } catch (historyError) {
    historyWarning = 'Audit completed, but operation history could not be updated. Inspect the audit result and Script Properties.';
  }
  result.databaseAuditHistoryWarning = historyWarning;
  return result;
}
