'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const code = [fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoEscalations.gs'), 'utf8'), fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'PmoSnapshots.gs'), 'utf8')].join('\n');

function loadPhase19ScopeHelpers() {
  const start = code.indexOf('function isPhase19SnapshotVisibleToContext_(');
  const end = code.indexOf('function apiGetSnapshotsAndTemplatesData(', start);
  assert.notEqual(start, -1);
  assert.notEqual(end, -1);
  const sandbox = {};
  vm.createContext(sandbox);
  vm.runInContext(code.slice(start, end), sandbox);
  return sandbox;
}

test('non-global viewers see only snapshots for their assigned projects', () => {
  const sandbox = loadPhase19ScopeHelpers();
  const ctx = { isGlobalViewer: false };
  const visible = new Set(['PRJ-ASSIGNED']);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PRJ-ASSIGNED' }, ctx, visible), true);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PRJ-OTHER' }, ctx, visible), false);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PORTFOLIO' }, ctx, visible), false);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: '' }, ctx, visible), false);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({}, ctx, visible), false);
});

test('global viewers may see portfolio and project snapshots', () => {
  const sandbox = loadPhase19ScopeHelpers();
  const ctx = { isGlobalViewer: true };
  const visible = new Set(['PRJ-ASSIGNED']);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PORTFOLIO' }, ctx, visible), true);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: '' }, ctx, visible), true);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PRJ-ASSIGNED' }, ctx, visible), true);
  assert.equal(sandbox.isPhase19SnapshotVisibleToContext_({ Project_ID: 'PRJ-OTHER' }, ctx, visible), false);
});

test('portfolio snapshot capture requires global viewer access', () => {
  const sandbox = loadPhase19ScopeHelpers();
  assert.throws(
    () => sandbox.assertPhase19PortfolioSnapshotScope_('', { isGlobalViewer: false }),
    /global viewer access/i
  );
  assert.doesNotThrow(() => sandbox.assertPhase19PortfolioSnapshotScope_('', { isGlobalViewer: true }));
  assert.doesNotThrow(() => sandbox.assertPhase19PortfolioSnapshotScope_('PRJ-ASSIGNED', { isGlobalViewer: false }));
});

test('snapshot API uses the scope filter and capture guard before writing', () => {
  const getStart = code.indexOf('function apiGetSnapshotsAndTemplatesData(');
  const captureStart = code.indexOf('function apiCapturePmoSnapshot(', getStart);
  const parseStart = code.indexOf('function parsePhase20DateSafe_(', captureStart);
  const getSource = code.slice(getStart, captureStart);
  const captureSource = code.slice(captureStart, parseStart);
  assert.match(getSource, /isPhase19SnapshotVisibleToContext_\(r, ctx, visibleIds\)/);
  assert.doesNotMatch(getSource, /if \(!rPid \|\| rPid === 'PORTFOLIO'\) return true/);
  assert.ok(captureSource.indexOf('assertPhase19PortfolioSnapshotScope_(targetPid, ctx)') < captureSource.indexOf('computePhase19CurrentMetrics_(targetPid)'));
});

test('snapshot and escalation audit records use their own row IDs', () => {
  assert.match(code, /'PMO_Snapshots',\s*record\.Snapshot_ID/);
  assert.match(code, /'Escalations',\s*record\.Escalation_ID/);
});
