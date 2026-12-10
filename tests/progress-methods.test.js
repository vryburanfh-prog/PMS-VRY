'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { DEFAULT_PROGRESS_METHOD, PROGRESS_METHODS, normalizeProgressMethod } = require('../src/progress-methods');

test('progress method registry defines the five supported measurement bases', () => {
  assert.equal(DEFAULT_PROGRESS_METHOD, 'Approved Activity Weights');
  assert.deepEqual(Object.keys(PROGRESS_METHODS), [
    'Approved Activity Weights', 'Manually Approved WBS Weights',
    'Quantity-Based Accomplishment', 'Accepted Quantity-Based Accomplishment', 'Duration-Based Weighting'
  ]);
  assert.equal(PROGRESS_METHODS['Quantity-Based Accomplishment'].weightBasis, 'Target_Quantity');
  assert.equal(PROGRESS_METHODS['Accepted Quantity-Based Accomplishment'].requiresQualityAcceptance, true);
  assert.equal(PROGRESS_METHODS['Duration-Based Weighting'].weightBasis, 'Baseline_Duration');
  assert.equal(PROGRESS_METHODS['Manually Approved WBS Weights'].requiresCompleteSiblingAllocations, true);
});

test('blank progress method uses the documented default and unsupported values fail closed', () => {
  assert.equal(normalizeProgressMethod('').name, DEFAULT_PROGRESS_METHOD);
  assert.equal(normalizeProgressMethod('Quantity-Based Accomplishment').definition.actualSource, 'Actual_Quantity');
  assert.throws(() => normalizeProgressMethod('Elapsed Time Guess'), /Unsupported Progress_Method/);
});

test('Apps Script progress engine and Node registry use the same supported method names', () => {
  const source = fs.readFileSync(path.join(__dirname, '..', 'Database.gs'), 'utf8');
  const match = source.match(/const supportedMethods = \[([\s\S]*?)\];/);
  assert.ok(match, 'Apps Script progress engine must declare its supported method registry');
  const appsScriptMethods = [...match[1].matchAll(/'([^']+)'/g)].map(item => item[1]);
  assert.deepEqual(appsScriptMethods, Object.keys(PROGRESS_METHODS));
});


test('both client Gantt selectors expose all five supported progress methods', () => {
  const expected = Object.keys(PROGRESS_METHODS).sort();
  for (const filename of ['index.html', 'Presentation.html']) {
    const html = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
    const selectors = [...html.matchAll(/<select\b(?=[^>]*\bid="gantt-weight-method")[^>]*>([\s\S]*?)<\/select>/g)];
    assert.ok(selectors.length > 0, filename + ' must render the Gantt progress-method selector');
    for (const selector of selectors) {
      const options = [...selector[1].matchAll(/<option\s+value="([^"]+)"/g)].map(match => match[1]).sort();
      assert.deepEqual(options, expected, filename + ' Gantt selector must match the shared progress-method registry');
    }
  }
});
