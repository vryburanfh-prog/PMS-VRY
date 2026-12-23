/**
 * Dependency-injected schema migration runner for disposable/test adapters only.
 *
 * This module deliberately has no Apps Script service adapter and is not wired
 * to a production endpoint. A caller must supply every I/O capability.
 * Do not connect this runner to the live database without a separate reviewed
 * integration package and explicit migration authorization.
 */
function executePMSDatabaseSchemaMigrationWithAdapter_(adapter) {
  var required = ['acquireLock', 'releaseLock', 'readHeaders', 'insertHeaderBefore', 'appendJournal'];
  if (!adapter || required.some(function(name) { return typeof adapter[name] !== 'function'; })) {
    return { status: 'BLOCKED', reason: 'MIGRATION_ADAPTER_CONTRACT_INVALID', attemptedWrites: 0 };
  }

  var lockToken = null;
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
    if (lockToken === false || lockToken == null) {
      result = { status: 'BLOCKED', reason: 'MIGRATION_LOCK_NOT_ACQUIRED', attemptedWrites: 0 };\n      return result;
    }

    var actualHeadersByTab = {};
    Object.keys(PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_).forEach(function(tabName) {
      actualHeadersByTab[tabName] = adapter.readHeaders(tabName);
    });

    var plan = buildPMSDatabaseSchemaMigrationPreflight_(actualHeadersByTab);
    if (!plan.readyForStagingOnly) {
      return {
        status: 'BLOCKED',
        reason: 'SCHEMA_PREFLIGHT_FAILED',
        blockers: plan.blockers,
        attemptedWrites: 0,
        liveMutationAuthorized: false
      };
    }

    journal('STARTED', { schemaVersion: plan.schemaVersion, operationCount: plan.operations.length });
    journalStarted = true;

    var schema = getPMSDatabaseSchema_();
    var expectedByTab = {};
    Object.keys(PMS_DATABASE_SCHEMA_MIGRATION_SCOPE_).forEach(function(tabName) {
      expectedByTab[tabName] = schema.tabs.find(function(tab) { return tab.name === tabName; }).headers.slice();
      // Remove only fields that were absent in the initial, validated snapshot.
      var initial = actualHeadersByTab[tabName].map(function(value) { return String(value == null ? '' : value).trim(); });
      expectedByTab[tabName] = expectedByTab[tabName].filter(function(header) {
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
        return {
          status: attemptedWrites ? 'UNCERTAIN' : 'BLOCKED',
          reason: 'TARGET_HEADERS_CHANGED_DURING_MIGRATION',
          tab: operation.tab,
          header: operation.header,
          attemptedWrites: attemptedWrites,
          liveMutationAuthorized: false
        };
      }

      var next = expectedBefore.slice();
      next.splice(operation.canonicalPosition - 1, 0, operation.header);
      journal('HEADER_INSERT_INTENT', {
        tab: operation.tab, header: operation.header,
        insertBeforeColumn: operation.insertBeforeColumn
      });

      // Count the write as attempted before invoking the adapter: a thrown
      // adapter call may have committed remotely despite returning an error.
      attemptedWrites++;
      try {
        adapter.insertHeaderBefore(operation.tab, operation.insertBeforeColumn, operation.header);
      } catch (writeError) {
        journal('UNCERTAIN_WRITE_FAILURE', {
          tab: operation.tab, header: operation.header,
          message: String(writeError && writeError.message || writeError)
        });
        return {
          status: 'UNCERTAIN',
          reason: 'HEADER_INSERT_RESULT_UNCERTAIN',
          tab: operation.tab,
          header: operation.header,
          attemptedWrites: attemptedWrites,
          liveMutationAuthorized: false
        };
      }

      var verified = adapter.readHeaders(operation.tab);
      if (!sameHeaders(verified, next)) {
        journal('UNCERTAIN_POST_WRITE_VERIFICATION', {
          tab: operation.tab, header: operation.header
        });
        return {
          status: 'UNCERTAIN',
          reason: 'HEADER_INSERT_VERIFICATION_FAILED',
          tab: operation.tab,
          header: operation.header,
          attemptedWrites: attemptedWrites,
          liveMutationAuthorized: false
        };
      }
      expectedByTab[operation.tab] = next;
      journal('HEADER_INSERT_VERIFIED', {
        tab: operation.tab, header: operation.header,
        verifiedHeaderCount: next.length
      });
    }

    journal('COMPLETED', { attemptedWrites: attemptedWrites });
    result = {
      status: 'COMPLETED',
      attemptedWrites: attemptedWrites,
      operationCount: plan.operations.length,
      liveMutationAuthorized: false
    };
    return result;
  } catch (error) {
    if (journalStarted) {
      try {
        journal(attemptedWrites ? 'UNCERTAIN_EXECUTION_ERROR' : 'FAILED_BEFORE_WRITE', {
          attemptedWrites: attemptedWrites,
          message: String(error && error.message || error)
        });
      } catch (journalError) {
        // Preserve the primary failure classification; caller must reconcile.
      }
    }
    return {
      status: attemptedWrites ? 'UNCERTAIN' : 'BLOCKED',
      reason: attemptedWrites ? 'EXECUTION_STATE_REQUIRES_RECONCILIATION' : 'EXECUTION_PRECONDITION_FAILED',
      attemptedWrites: attemptedWrites,
      liveMutationAuthorized: false
    };
  } finally {
    if (lockToken !== null && lockToken !== false) {
      try { adapter.releaseLock(lockToken); } catch (releaseError) {
        // A lock-release failure is operationally significant but cannot
        // justify replaying any write; the returned result remains fail-closed.
      }
    }
  }
}
