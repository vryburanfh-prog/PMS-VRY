/**
 * Dependency-injected schema migration runner for disposable/test adapters only.
 *
 * No production Apps Script adapter or API endpoint is provided. All I/O
 * capabilities are injected and must not be connected to the live database
 * without a separately reviewed package and explicit migration authorization.
 */
function executePMSDatabaseSchemaMigrationWithAdapter_(adapter) {
  var required = ['acquireLock', 'releaseLock', 'readHeaders', 'insertHeaderBefore', 'appendJournal'];
  if (!adapter || required.some(function(name) { return typeof adapter[name] !== 'function'; })) {
    return { status: 'BLOCKED', reason: 'MIGRATION_ADAPTER_CONTRACT_INVALID', attemptedWrites: 0 };
  }

  var lockToken = null;
  var lockAcquired = false;
  var attemptedWrites = 0;
  var journalStarted = false;
  var operationId = 'SCHEMA-MIGRATION-ADAPTER';
  var result = null;

  function journal(event, details) {
    adapter.appendJournal({
      operationId: operationId,
      event: event,
      timestamp: new Date().toISOString(),
      details: details || {}
    });
  }

  function sameHeaders(actual, expected) {
    return Array.isArray(actual) && actual.length === expected.length &&
      actual.every(function(value, index) {
        return String(value == null ? '' : value).trim() === expected[index];
      });
  }

  try {
    lockToken = adapter.acquireLock();
    lockAcquired = lockToken !== false && lockToken != null;
    if (!lockAcquired) {
      result = { status: 'BLOCKED', reason: 'MIGRATION_LOCK_NOT_ACQUIRED', attemptedWrites: 0 };
    } else {
      var actualHeadersByTab = {};
      Object.keys(PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_).forEach(function(tabName) {
        actualHeadersByTab[tabName] = adapter.readHeaders(tabName);
      });

      var plan = buildPMSDatabaseSchemaMigrationPreflight_(actualHeadersByTab);
      if (!plan.readyForStagingOnly) {
        result = {
          status: 'BLOCKED',
          reason: 'SCHEMA_PREFLIGHT_FAILED',
          blockers: plan.blockers,
          attemptedWrites: 0,
          liveMutationAuthorized: false
        };
      } else {
        journal('STARTED', { schemaVersion: plan.schemaVersion, operationCount: plan.operations.length });
        journalStarted = true;

        var schema = getPMSDatabaseSchema_();
        var expectedByTab = {};
        Object.keys(PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_).forEach(function(tabName) {
          var canonical = schema.tabs.find(function(tab) { return tab.name === tabName; }).headers;
          var initial = actualHeadersByTab[tabName].map(function(value) {
            return String(value == null ? '' : value).trim();
          });
          expectedByTab[tabName] = canonical.filter(function(header) {
            return initial.indexOf(header) !== -1;
          });
        });

        for (var i = 0; i < plan.operations.length; i++) {
          var operation = plan.operations[i];
          var expectedBefore = expectedByTab[operation.tab];
          var current = adapter.readHeaders(operation.tab);
          if (!sameHeaders(current, expectedBefore)) {
            journal('STOPPED_PRECONDITION_CHANGED', {
              tab: operation.tab, header: operation.header, attemptedWrites: attemptedWrites
            });
            result = {
              status: attemptedWrites ? 'UNCERTAIN' : 'BLOCKED',
              reason: 'TARGET_HEADERS_CHANGED_DURING_MIGRATION',
              tab: operation.tab,
              header: operation.header,
              attemptedWrites: attemptedWrites,
              liveMutationAuthorized: false
            };
            break;
          }

          var next = expectedBefore.slice();
          next.splice(operation.canonicalPosition - 1, 0, operation.header);
          journal('HEADER_INSERT_INTENT', {
            tab: operation.tab, header: operation.header,
            insertBeforeColumn: operation.insertBeforeColumn
          });

          // A thrown adapter call may have committed remotely despite an error response.
          attemptedWrites++;
          try {
            adapter.insertHeaderBefore(operation.tab, operation.insertBeforeColumn, operation.header);
          } catch (writeError) {
            journal('UNCERTAIN_WRITE_FAILURE', {
              tab: operation.tab, header: operation.header,
              message: String(writeError && writeError.message || writeError)
            });
            result = {
              status: 'UNCERTAIN',
              reason: 'HEADER_INSERT_RESULT_UNCERTAIN',
              tab: operation.tab,
              header: operation.header,
              attemptedWrites: attemptedWrites,
              liveMutationAuthorized: false
            };
            break;
          }

          var verified = adapter.readHeaders(operation.tab);
          if (!sameHeaders(verified, next)) {
            journal('UNCERTAIN_POST_WRITE_VERIFICATION', {
              tab: operation.tab, header: operation.header
            });
            result = {
              status: 'UNCERTAIN',
              reason: 'HEADER_INSERT_VERIFICATION_FAILED',
              tab: operation.tab,
              header: operation.header,
              attemptedWrites: attemptedWrites,
              liveMutationAuthorized: false
            };
            break;
          }

          expectedByTab[operation.tab] = next;
          journal('HEADER_INSERT_VERIFIED', {
            tab: operation.tab, header: operation.header,
            verifiedHeaderCount: next.length
          });
        }

        if (!result) {
          journal('COMPLETED', { attemptedWrites: attemptedWrites });
          result = {
            status: 'COMPLETED',
            attemptedWrites: attemptedWrites,
            operationCount: plan.operations.length,
            liveMutationAuthorized: false
          };
        }
      }
    }
  } catch (error) {
    if (journalStarted) {
      try {
        journal(attemptedWrites ? 'UNCERTAIN_EXECUTION_ERROR' : 'FAILED_BEFORE_WRITE', {
          attemptedWrites: attemptedWrites,
          message: String(error && error.message || error)
        });
      } catch (journalError) {
        // The returned state remains fail-closed; reconcile against the actual adapter state.
      }
    }
    result = {
      status: attemptedWrites ? 'UNCERTAIN' : 'BLOCKED',
      reason: attemptedWrites ? 'EXECUTION_STATE_REQUIRES_RECONCILIATION' : 'EXECUTION_PRECONDITION_FAILED',
      attemptedWrites: attemptedWrites,
      liveMutationAuthorized: false
    };
  } finally {
    if (lockAcquired) {
      try {
        adapter.releaseLock(lockToken);
      } catch (releaseError) {
        if (result) {
          result.lockReleaseError = String(releaseError && releaseError.message || releaseError);
          if (result.status === 'COMPLETED') {
            result.status = 'UNCERTAIN';
            result.reason = 'MIGRATION_LOCK_RELEASE_FAILED';
          }
        }
      }
    }
  }

  return result || {
    status: attemptedWrites ? 'UNCERTAIN' : 'BLOCKED',
    reason: 'MIGRATION_RESULT_UNAVAILABLE',
    attemptedWrites: attemptedWrites,
    liveMutationAuthorized: false
  };
}
