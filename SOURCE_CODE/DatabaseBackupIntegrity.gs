/**
 * Pure comparison helpers for backup-integrity rehearsal fixtures.
 * These functions make no platform service calls and create no backup.
 * Formula cells are compared by formula text; non-formula cells by typed value.
 */
function normalizeBackupIntegrityValue_(value) {
  if (value instanceof Date) return { type: 'date', value: value.toISOString() };
  if (value === null) return { type: 'null', value: null };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { type: 'number', value: String(value) };
    return { type: 'number', value: Object.is(value, -0) ? '-0' : String(value) };
  }
  if (typeof value === 'boolean') return { type: 'boolean', value: value };
  if (typeof value === 'string') return { type: 'string', value: value };
  if (value === undefined) return { type: 'undefined', value: '' };
  return { type: typeof value, value: String(value) };
}

function stableBackupIntegritySerialize_(value) {
  if (Array.isArray(value)) return '[' + value.map(stableBackupIntegritySerialize_).join(',') + ']';
  if (value && typeof value === 'object') {
    return '{' + Object.keys(value).sort().map(function(key) {
      return JSON.stringify(key) + ':' + stableBackupIntegritySerialize_(value[key]);
    }).join(',') + '}';
  }
  return JSON.stringify(normalizeBackupIntegrityValue_(value));
}

function comparePMSDatabaseBackupSnapshots_(sourceSnapshot, backupSnapshot) {
  var report = {
    verified: false, status: 'BLOCKED', verification: 'TYPED_STATIC_VALUES_AND_FORMULA_TEXT',
    tabCount: 0, comparedCellCount: 0, staticCellCount: 0, formulaCellCount: 0,
    mismatches: [], blockers: [], metadataComparison: 'NOT_SUPPLIED'
  };
  function block(reason) { report.blockers.push(reason); return report; }
  if (!sourceSnapshot || !backupSnapshot || !Array.isArray(sourceSnapshot.tabs) || !Array.isArray(backupSnapshot.tabs)) {
    return block('SOURCE_AND_BACKUP_TAB_SNAPSHOTS_REQUIRED');
  }
  if (sourceSnapshot.tabs.length !== backupSnapshot.tabs.length) return block('TAB_COUNT_MISMATCH');
  for (var t = 0; t < sourceSnapshot.tabs.length; t++) {
    var sourceTab = sourceSnapshot.tabs[t], backupTab = backupSnapshot.tabs[t];
    if (!sourceTab || !backupTab || sourceTab.name !== backupTab.name) {
      report.mismatches.push({ type: 'TAB_ORDER_OR_NAME', index: t + 1 });
      continue;
    }
    report.tabCount++;
    if (sourceTab.lastRow !== backupTab.lastRow || sourceTab.lastColumn !== backupTab.lastColumn) {
      report.mismatches.push({ type: 'DIMENSIONS', tab: sourceTab.name });
      continue;
    }
    var rows = Number(sourceTab.lastRow) || 0, cols = Number(sourceTab.lastColumn) || 0;
    if (rows < 0 || cols < 0 || !Array.isArray(sourceTab.values) || !Array.isArray(backupTab.values) ||
        !Array.isArray(sourceTab.formulas) || !Array.isArray(backupTab.formulas) ||
        sourceTab.values.length < rows || backupTab.values.length < rows ||
        sourceTab.formulas.length < rows || backupTab.formulas.length < rows ||
        sourceTab.values.some(function(row) { return !Array.isArray(row) || row.length < cols; }) ||
        backupTab.values.some(function(row) { return !Array.isArray(row) || row.length < cols; }) ||
        sourceTab.formulas.some(function(row) { return !Array.isArray(row) || row.length < cols; }) ||
        backupTab.formulas.some(function(row) { return !Array.isArray(row) || row.length < cols; })) {
      report.mismatches.push({ type: 'SNAPSHOT_SHAPE', tab: sourceTab.name });
      continue;
    }
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var sourceFormula = sourceTab.formulas[r] && sourceTab.formulas[r][c] || '';
        var backupFormula = backupTab.formulas[r] && backupTab.formulas[r][c] || '';
        report.comparedCellCount++;
        if (sourceFormula || backupFormula) {
          report.formulaCellCount++;
          if (sourceFormula !== backupFormula) report.mismatches.push({
            type: 'FORMULA', tab: sourceTab.name, row: r + 1, column: c + 1
          });
        } else {
          report.staticCellCount++;
          var sourceValue = sourceTab.values[r] && sourceTab.values[r][c];
          var backupValue = backupTab.values[r] && backupTab.values[r][c];
          if (JSON.stringify(normalizeBackupIntegrityValue_(sourceValue)) !==
              JSON.stringify(normalizeBackupIntegrityValue_(backupValue))) {
            report.mismatches.push({ type: 'STATIC_VALUE', tab: sourceTab.name, row: r + 1, column: c + 1 });
          }
        }
      }
    }
  }
  if (sourceSnapshot.workbookMetadata !== undefined || backupSnapshot.workbookMetadata !== undefined) {
    report.metadataComparison = stableBackupIntegritySerialize_(sourceSnapshot.workbookMetadata) === stableBackupIntegritySerialize_(backupSnapshot.workbookMetadata)
      ? 'MATCHED' : 'MISMATCHED';
    if (report.metadataComparison === 'MISMATCHED') report.mismatches.push({ type: 'WORKBOOK_METADATA' });
  }
  if (report.mismatches.length) {
    report.status = 'MISMATCH';
    report.blockers.push('BACKUP_CONTENT_OR_STRUCTURE_DIFFERENCES_FOUND');
  } else if (report.tabCount !== sourceSnapshot.tabs.length) {
    report.status = 'BLOCKED';
    report.blockers.push('ONE_OR_MORE_TABS_COULD_NOT_BE_COMPARED');
  } else {
    report.status = 'MATCHED';
    report.verified = true;
  }
  return report;
}

function comparePMSDatabaseBackupMetadata_(sourceMetadata, backupMetadata) {
  if (sourceMetadata === undefined || backupMetadata === undefined) {
    return { status: 'NOT_VERIFIABLE', matched: false, reason: 'BOTH_METADATA_INVENTORIES_REQUIRED' };
  }
  var source = stableBackupIntegritySerialize_(sourceMetadata);
  var backup = stableBackupIntegritySerialize_(backupMetadata);
  return { status: source === backup ? 'MATCHED' : 'MISMATCH', matched: source === backup };
}