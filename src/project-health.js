'use strict';

/**
 * Configurable, explainable project health classification.
 * Thresholds are intentionally supplied by the organization; no universal
 * green/amber/red policy is silently imposed by the engine.
 */

function validateBands(bands, label) {
  if (!bands || typeof bands !== 'object') throw new TypeError(label + ' thresholds are required');
  const { greenMin, amberMin } = bands;
  if (!Number.isFinite(greenMin) || !Number.isFinite(amberMin) || amberMin > greenMin) {
    throw new TypeError(label + ' requires finite thresholds where amberMin <= greenMin');
  }
}

function classifyRatio(value, bands, label) {
  if (value == null || !Number.isFinite(value)) {
    return { status: 'unavailable', value: null, reason: label + ' metric is unavailable' };
  }
  return {
    status: value >= bands.greenMin ? 'green' : value >= bands.amberMin ? 'amber' : 'red',
    value,
    reason: null
  };
}

function assessProjectHealth(input) {
  if (!input || typeof input !== 'object') throw new TypeError('health input is required');
  const thresholds = input.thresholds || {};
  validateBands(thresholds.schedule, 'schedule');
  validateBands(thresholds.cost, 'cost');

  const schedule = classifyRatio(input.spi, thresholds.schedule, 'SPI');
  const cost = classifyRatio(input.cpi, thresholds.cost, 'CPI');
  const dimensions = { schedule, cost };
  const statuses = Object.values(dimensions).map(item => item.status);
  const overall = statuses.includes('red')
    ? 'red'
    : statuses.includes('amber')
      ? 'amber'
      : statuses.every(status => status === 'green')
        ? 'green'
        : 'incomplete';

  const alerts = [];
  for (const [dimension, result] of Object.entries(dimensions)) {
    if (result.status === 'red' || result.status === 'amber') {
      alerts.push({
        code: dimension.toUpperCase() + '_' + result.status.toUpperCase(),
        severity: result.status,
        dimension,
        metric: dimension === 'schedule' ? 'SPI' : 'CPI',
        value: result.value
      });
    } else if (result.status === 'unavailable') {
      alerts.push({
        code: dimension.toUpperCase() + '_DATA_UNAVAILABLE',
        severity: 'info',
        dimension,
        metric: dimension === 'schedule' ? 'SPI' : 'CPI',
        value: null
      });
    }
  }

  return { overall, dimensions, alerts };
}


/**
 * Weighted, multi-dimension health score.
 * Every dimension, direction, threshold, weight, and status point mapping must be
 * supplied by the organization. The score is withheld when any dimension is
 * unavailable so partial data cannot create a misleading overall score.
 */
function assessWeightedProjectHealth(input) {
  if (!input || typeof input !== 'object') throw new TypeError('weighted health input is required');
  const metrics = input.metrics;
  const thresholds = input.thresholds;
  if (!metrics || typeof metrics !== 'object' || Array.isArray(metrics)) throw new TypeError('health metrics are required');
  if (!thresholds || typeof thresholds !== 'object' || Array.isArray(thresholds)) throw new TypeError('organization thresholds are required');
  const names = Object.keys(thresholds);
  if (!names.length || names.some(name => !Object.prototype.hasOwnProperty.call(metrics, name))) {
    throw new TypeError('each configured health dimension must have a corresponding metric');
  }
  if (Object.keys(metrics).some(name => !Object.prototype.hasOwnProperty.call(thresholds, name))) {
    throw new TypeError('every supplied health metric must have an explicit threshold configuration');
  }

  const totalWeight = names.reduce((sum, name) => sum + Number(thresholds[name] && thresholds[name].weight), 0);
  if (!Number.isFinite(totalWeight) || Math.abs(totalWeight - 1) > 1e-6) {
    throw new TypeError('health dimension weights must be positive and sum to 1');
  }

  const dimensions = {};
  const alerts = [];
  let weightedScore = 0;
  let allAvailable = true;
  for (const name of names) {
    const config = thresholds[name];
    if (!config || typeof config !== 'object') throw new TypeError(name + ' threshold configuration is required');
    const weight = config.weight;
    if (!Number.isFinite(weight) || weight <= 0) throw new TypeError(name + ' weight must be positive and finite');
    if (!['higher-is-better', 'lower-is-better'].includes(config.direction)) {
      throw new TypeError(name + ' direction must be higher-is-better or lower-is-better');
    }
    if (!config.scorePoints || typeof config.scorePoints !== 'object') {
      throw new TypeError(name + ' scorePoints are required');
    }
    const points = config.scorePoints;
    if (![points.red, points.amber, points.green].every(value => Number.isFinite(value) && value >= 0 && value <= 100) ||
        !(points.red <= points.amber && points.amber <= points.green)) {
      throw new TypeError(name + ' scorePoints must be ordered from red to green within 0..100');
    }

    let threshold;
    let status;
    const metric = metrics[name];
    const value = metric && typeof metric === 'object' && Object.prototype.hasOwnProperty.call(metric, 'value')
      ? metric.value : metric;
    if (config.direction === 'higher-is-better') {
      if (!Number.isFinite(config.amberMin) || !Number.isFinite(config.greenMin) || config.amberMin > config.greenMin) {
        throw new TypeError(name + ' requires finite amberMin <= greenMin thresholds');
      }
      threshold = { amberMin: config.amberMin, greenMin: config.greenMin };
      status = !Number.isFinite(value) ? 'unavailable'
        : value >= config.greenMin ? 'green' : value >= config.amberMin ? 'amber' : 'red';
    } else {
      if (!Number.isFinite(config.greenMax) || !Number.isFinite(config.amberMax) || config.greenMax > config.amberMax) {
        throw new TypeError(name + ' requires finite greenMax <= amberMax thresholds');
      }
      threshold = { greenMax: config.greenMax, amberMax: config.amberMax };
      status = !Number.isFinite(value) ? 'unavailable'
        : value <= config.greenMax ? 'green' : value <= config.amberMax ? 'amber' : 'red';
    }

    const dimensionScore = status === 'unavailable' ? null : points[status];
    if (status === 'unavailable') allAvailable = false;
    else weightedScore += weight * dimensionScore;
    dimensions[name] = { status, value: Number.isFinite(value) ? value : null, direction: config.direction, weight, threshold, score: dimensionScore };
    if (status === 'red' || status === 'amber') {
      alerts.push({ code: name.toUpperCase() + '_' + status.toUpperCase(), severity: status, dimension: name, value, threshold });
    } else if (status === 'unavailable') {
      alerts.push({ code: name.toUpperCase() + '_DATA_UNAVAILABLE', severity: 'info', dimension: name, value: null, threshold });
    }
  }

  const statuses = Object.values(dimensions).map(item => item.status);
  const overall = statuses.includes('red') ? 'red'
    : statuses.includes('amber') ? 'amber'
      : statuses.every(status => status === 'green') ? 'green' : 'incomplete';
  return {
    overall,
    score: allAvailable ? Number(weightedScore.toFixed(2)) : null,
    scoreAvailable: allAvailable,
    coverage: { available: statuses.filter(status => status !== 'unavailable').length, total: statuses.length },
    dimensions,
    alerts
  };
}

module.exports = { assessProjectHealth, assessWeightedProjectHealth };
