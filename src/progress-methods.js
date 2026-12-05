'use strict';

const DEFAULT_PROGRESS_METHOD = 'Approved Activity Weights';
const PROGRESS_METHODS = Object.freeze({
  'Approved Activity Weights': Object.freeze({
    key: 'approved-activity-weights',
    weightBasis: 'Activity_Weight',
    measurement: 'recorded-percent-complete',
    actualSource: 'Actual_Progress'
  }),
  'Manually Approved WBS Weights': Object.freeze({
    key: 'manually-approved-wbs-weights',
    weightBasis: 'WBS_Weight-and-Activity_Weight',
    measurement: 'recorded-percent-complete',
    actualSource: 'Actual_Progress',
    requiresCompleteSiblingAllocations: true
  }),
  'Quantity-Based Accomplishment': Object.freeze({
    key: 'quantity-based-accomplishment',
    weightBasis: 'Target_Quantity',
    measurement: 'accepted-or-recorded-quantity-divided-by-target',
    actualSource: 'Actual_Quantity'
  }),
  'Accepted Quantity-Based Accomplishment': Object.freeze({
    key: 'accepted-quantity-based-accomplishment',
    weightBasis: 'Target_Quantity',
    measurement: 'approved-accepted-quantity-divided-by-target',
    actualSource: 'Quality_Acceptance.Accepted_Quantity',
    requiresQualityAcceptance: true
  }),
  'Duration-Based Weighting': Object.freeze({
    key: 'duration-based-weighting',
    weightBasis: 'Baseline_Duration',
    measurement: 'recorded-percent-complete',
    actualSource: 'Actual_Progress'
  })
});

function normalizeProgressMethod(value) {
  const method = String(value == null || String(value).trim() === '' ? DEFAULT_PROGRESS_METHOD : value).trim();
  if (!Object.prototype.hasOwnProperty.call(PROGRESS_METHODS, method)) {
    throw new TypeError('Unsupported Progress_Method: ' + method);
  }
  return { name: method, definition: PROGRESS_METHODS[method] };
}

module.exports = { DEFAULT_PROGRESS_METHOD, PROGRESS_METHODS, normalizeProgressMethod };
