'use strict';

function wholeNumber(value, label) {
  if ((typeof value !== 'number' && typeof value !== 'string') ||
      (typeof value === 'string' && value.trim() === '')) {
    throw new TypeError(label + ' must be a finite whole number');
  }
  const number = Number(value);
  if (!Number.isFinite(number) || !Number.isInteger(number)) {
    throw new TypeError(label + ' must be a finite whole number');
  }
  return number;
}

function normalizeRelationship(value, successorId) {
  const item = typeof value === 'string' ? { id: value } : value;
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new TypeError('predecessor for ' + successorId + ' must be an ID or relationship object');
  }
  const id = String(item.id || item.predecessorId || '').trim();
  if (!id) throw new TypeError('predecessor ID for ' + successorId + ' is required');
  const type = String(item.type || 'FS').trim().toUpperCase();
  if (!['FS', 'SS', 'FF', 'SF'].includes(type)) {
    throw new TypeError('dependency type for ' + successorId + ' must be FS, SS, FF, or SF');
  }
  const lag = item.lag == null ? 0 : item.lag;
  const normalizedLag = wholeNumber(lag, 'lag/lead for ' + successorId);
  return { id, type, lag: normalizedLag };
}

function calculateRelationshipCpm(input) {
  if (!Array.isArray(input) || input.length === 0) {
    throw new TypeError('activities must be a non-empty array');
  }
  const byId = new Map();
  input.forEach((item, index) => {
    if (!item || typeof item.id !== 'string' || !item.id.trim()) {
      throw new TypeError('activity at index ' + index + ' must have a non-empty string id');
    }
    const id = item.id.trim();
    if (byId.has(id)) throw new Error('duplicate activity id: ' + id);
    const duration = wholeNumber(item.duration, 'duration for ' + id);
    if (duration < 0) throw new TypeError('duration for ' + id + ' must be non-negative');
    const raw = item.predecessors == null ? [] : item.predecessors;
    if (!Array.isArray(raw)) throw new TypeError('predecessors for ' + item.id + ' must be an array');
    const relationships = raw.map(value => normalizeRelationship(value, id));
    const seen = new Set();
    relationships.forEach(rel => {
      if (rel.id === id) throw new Error('activity cannot depend on itself: ' + id);
      if (seen.has(rel.id)) throw new Error('duplicate predecessor for activity: ' + id);
      seen.add(rel.id);
    });
    byId.set(id, { id, duration, predecessors: relationships });
  });

  const successors = new Map([...byId.keys()].map(id => [id, []]));
  const indegree = new Map();
  for (const activity of byId.values()) {
    for (const relation of activity.predecessors) {
      if (!byId.has(relation.id)) {
        throw new Error('unknown predecessor ' + relation.id + ' for activity ' + activity.id);
      }
      successors.get(relation.id).push({ successorId: activity.id, relation });
    }
    indegree.set(activity.id, activity.predecessors.length);
  }

  const ready = [...byId.keys()].filter(id => indegree.get(id) === 0);
  const order = [];
  while (ready.length) {
    const id = ready.shift();
    order.push(id);
    for (const edge of successors.get(id)) {
      indegree.set(edge.successorId, indegree.get(edge.successorId) - 1);
      if (indegree.get(edge.successorId) === 0) ready.push(edge.successorId);
    }
  }
  if (order.length !== byId.size) throw new Error('dependency cycle detected');

  const schedule = new Map();
  for (const id of order) {
    const activity = byId.get(id);
    let es = 0;
    for (const relation of activity.predecessors) {
      const predecessor = schedule.get(relation.id);
      const predecessorEvent = relation.type[0] === 'S' ? predecessor.es : predecessor.ef;
      const successorEventOffset = relation.type[1] === 'S' ? 0 : activity.duration;
      es = Math.max(es, predecessorEvent + relation.lag - successorEventOffset);
    }
    es = Math.max(0, es);
    schedule.set(id, { id, duration: activity.duration, es, ef: es + activity.duration });
  }

  const projectDuration = Math.max(...[...schedule.values()].map(item => item.ef));
  for (const id of order.slice().reverse()) {
    const item = schedule.get(id);
    let ls = projectDuration - item.duration;
    for (const edge of successors.get(id)) {
      const successor = schedule.get(edge.successorId);
      const predecessorEventOffset = edge.relation.type[0] === 'S' ? 0 : item.duration;
      const successorLatestEvent = edge.relation.type[1] === 'S'
        ? successor.ls : successor.lf;
      ls = Math.min(ls, successorLatestEvent - edge.relation.lag - predecessorEventOffset);
    }
    item.ls = ls;
    item.lf = ls + item.duration;
    item.totalFloat = item.ls - item.es;
    item.critical = Math.abs(item.totalFloat) < 1e-9;
  }

  return {
    projectDuration,
    activities: order.map(id => ({ ...schedule.get(id) })),
    criticalActivities: order.filter(id => schedule.get(id).critical)
  };
}

module.exports = { calculateRelationshipCpm };
