/**
 * Pure execution-hierarchy progress calculator.
 * Input rows are project-scoped active records. It never writes to Sheets.
 * Parent progress is derived from immediate children; leaf progress remains
 * sourced from the preserved Reported_* input fields.
 */
function calculateExecutionHierarchyProgress_(projectId, methodValue, mainWbs, activities, subActivities, tasks, acceptedActualByActivity) {
  const pid = String(projectId || '').trim();
  const method = String(methodValue || 'Approved Activity Weights').trim();
  const supported = ['Approved Activity Weights', 'Manually Approved WBS Weights',
    'Quantity-Based Accomplishment', 'Accepted Quantity-Based Accomplishment', 'Duration-Based Weighting'];
  if (!pid) throw new Error('Project_ID is required.');
  if (supported.indexOf(method) < 0) throw new Error('Unsupported Progress_Method: ' + method);
  const mains = (mainWbs || []).slice();
  const acts = (activities || []).slice();
  const subs = (subActivities || []).slice();
  const taskRows = (tasks || []).slice();
  const accepted = acceptedActualByActivity || {};

  function idOf(row, field) { return String(row && row[field] || '').trim(); }
  function assertUnique(rows, field, label) {
    const map = new Map();
    rows.forEach(row => {
      const id = idOf(row, field);
      if (!id || map.has(id)) throw new Error(label + ' IDs are missing or duplicated.');
      if (idOf(row, 'Project_ID') !== pid) throw new Error(label + ' ' + id + ' has missing or cross-project Project_ID ownership.');
      map.set(id, row);
    });
    return map;
  }
  const mainById = assertUnique(mains, 'Main_WBS_ID', 'Main WBS');
  const activityById = assertUnique(acts, 'Activity_ID', 'Activity');
  const subById = assertUnique(subs, 'Sub_Activity_ID', 'Sub-Activity');
  const taskById = assertUnique(taskRows, 'Task_ID', 'Task');

  const activitiesByMain = new Map();
  const directTasksByMain = new Map();
  const subsByActivity = new Map();
  const directTasksByActivity = new Map();
  const tasksBySub = new Map();
  const add = (map, key, row) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(row);
  };
  acts.forEach(activity => {
    const mid = idOf(activity, '__Effective_Main_WBS_ID') || idOf(activity, 'Main_WBS_ID');
    if (!mainById.has(mid)) throw new Error('Activity ' + idOf(activity, 'Activity_ID') + ' has a missing or cross-project Main WBS parent.');
    add(activitiesByMain, mid, activity);
  });
  subs.forEach(sub => {
    const aid = idOf(sub, 'Activity_ID');
    const activity = activityById.get(aid);
    if (!activity) throw new Error('Sub-Activity ' + idOf(sub, 'Sub_Activity_ID') + ' has a missing or cross-project Activity parent.');
    const mid = idOf(activity, '__Effective_Main_WBS_ID') || idOf(activity, 'Main_WBS_ID');
    const storedMid = idOf(sub, 'Main_WBS_ID');
    if (!storedMid || storedMid !== mid) throw new Error('Sub-Activity ' + idOf(sub, 'Sub_Activity_ID') + ' has missing or inconsistent Main WBS ancestry.');
    add(subsByActivity, aid, sub);
  });

  const parentRows = { MAIN_WBS: mainById, ACTIVITY: activityById, SUB_ACTIVITY: subById };
  taskRows.forEach(task => {
    const taskId = idOf(task, 'Task_ID');
    let parentType = idOf(task, 'Parent_Type').toUpperCase();
    let parentId = idOf(task, 'Parent_ID');
    if (!parentType) {
      parentType = idOf(task, 'Sub_Activity_ID') ? 'SUB_ACTIVITY' :
        idOf(task, 'Activity_ID') ? 'ACTIVITY' : 'MAIN_WBS';
      parentId = parentType === 'SUB_ACTIVITY' ? idOf(task, 'Sub_Activity_ID') :
        parentType === 'ACTIVITY' ? idOf(task, 'Activity_ID') : idOf(task, 'Main_WBS_ID');
    } else if (!parentId) {
      throw new Error('Task ' + taskId + ' has Parent_Type but no explicit Parent_ID.');
    }
    if (parentType !== 'SUB_ACTIVITY') {
      throw new Error('Sub-Task ' + taskId + ' must have an immediate Task parent; direct Module and Activity parents are invalid.');
    }
    if (parentId !== idOf(task, 'Sub_Activity_ID')) {
      throw new Error('Sub-Task ' + taskId + ' must reference exactly one Task parent through Sub_Activity_ID.');
    }
    const parentMap = parentRows[parentType];
    if (!parentMap || !parentMap.has(parentId)) {
      throw new Error('Task ' + taskId + ' has an invalid, missing, or cross-project immediate parent.');
    }
    const parent = parentMap.get(parentId);
    if (String(parent.Is_Archived || '').toUpperCase() === 'TRUE') throw new Error('Task ' + taskId + ' cannot have an archived parent.');
    const expectedMain = parentType === 'MAIN_WBS' ? parentId :
      parentType === 'ACTIVITY' ? (idOf(parent, '__Effective_Main_WBS_ID') || idOf(parent, 'Main_WBS_ID')) :
      (idOf(parent, 'Main_WBS_ID') || idOf(activityById.get(idOf(parent, 'Activity_ID')), '__Effective_Main_WBS_ID') || idOf(activityById.get(idOf(parent, 'Activity_ID')), 'Main_WBS_ID'));
    const expectedActivity = parentType === 'SUB_ACTIVITY' ? idOf(parent, 'Activity_ID') :
      parentType === 'ACTIVITY' ? parentId : '';
    const expectedSub = parentType === 'SUB_ACTIVITY' ? parentId : '';
    if (!idOf(task, 'Main_WBS_ID') || idOf(task, 'Main_WBS_ID') !== expectedMain) throw new Error('Task ' + taskId + ' has missing or inconsistent Main WBS ancestry.');
    if (expectedActivity && idOf(task, 'Activity_ID') !== expectedActivity) throw new Error('Task ' + taskId + ' has missing or inconsistent Activity ancestry.');
    if (!expectedActivity && idOf(task, 'Activity_ID')) throw new Error('Task ' + taskId + ' has unexpected Activity ancestry.');
    if (expectedSub && idOf(task, 'Sub_Activity_ID') !== expectedSub) throw new Error('Task ' + taskId + ' has missing or inconsistent Sub-Activity ancestry.');
    if (!expectedSub && idOf(task, 'Sub_Activity_ID')) throw new Error('Task ' + taskId + ' has unexpected Sub-Activity ancestry.');
    if (parentType === 'MAIN_WBS') add(directTasksByMain, parentId, task);
    else if (parentType === 'ACTIVITY') add(directTasksByActivity, parentId, task);
    else add(tasksBySub, parentId, task);
  });



  const progressValue = value => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 && number <= 100 ? number : null;
  };
  const positiveValue = value => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
  };
  const nonNegativeValue = value => {
    if (value === null || value === undefined || String(value).trim() === '') return null;
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : null;
  };
  const reported = (row, field) => row && (row.Progress_Input_Initialized === true || String(row.Progress_Input_Initialized || '').toUpperCase() === 'TRUE')
    ? row['Reported_' + field] : row && row[field];
  const weight = (row, type) => {
    if (method === 'Quantity-Based Accomplishment' || method === 'Accepted Quantity-Based Accomplishment') return positiveValue(row.Target_Quantity);
    if (method === 'Duration-Based Weighting') return positiveValue(row.Baseline_Duration);
    if (type === 'MAIN_WBS') return nonNegativeValue(row.WBS_Weight);
    if (type === 'TASK') return nonNegativeValue(row.Task_Weight);
    return nonNegativeValue(row.Activity_Weight);
  };
  const leafProgress = (row, field, type) => {
    if (field === 'Actual_Progress' && method === 'Accepted Quantity-Based Accomplishment' &&
        (type === 'ACTIVITY' || type === 'SUB_ACTIVITY' || type === 'TASK')) {
      const idField = type === 'ACTIVITY' ? 'Activity_ID' : type === 'SUB_ACTIVITY' ? 'Sub_Activity_ID' : 'Task_ID';
      const key = type + ':' + idOf(row, idField);
      const qty = nonNegativeValue(accepted[key] == null ? 0 : accepted[key]);
      const target = positiveValue(row.Target_Quantity);
      return qty === null || target === null ? null : Math.min(100, Number((qty / target * 100).toFixed(2)));
    }
    if (field === 'Actual_Progress' && method === 'Quantity-Based Accomplishment') {
      const target = positiveValue(row.Target_Quantity);
      const actual = nonNegativeValue(row.Actual_Quantity);
      return target === null || actual === null ? null : Math.min(100, Number((actual / target * 100).toFixed(2)));
    }
    return progressValue(reported(row, field));
  };
  function assertManualWeights(rows, type, label) {
    if (!rows.length) return;
    let total = 0;
    rows.forEach(row => {
      const rowType = typeof type === 'function' ? type(row) : type;
      const value = weight(row, rowType);
      if (value === null || value > 100) throw new Error(label + ': weights must be numeric values between 0 and 100%.');
      total += value;
    });
    if (!Number.isFinite(total) || Math.abs(total - 100) > 0.01) {
      throw new Error(label + ': manually assigned sibling weights total ' + total.toFixed(2) + '%. They must total exactly 100%. No automatic normalization was applied.');
    }
  }
  function average(rows, field, typeForRow, label) {
    if (!rows.length) return null;
    if (method === 'Manually Approved WBS Weights') assertManualWeights(rows, typeForRow, label);
    let totalWeight = 0, earned = 0;
    for (const row of rows) {
      const rowType = typeof typeForRow === 'function' ? typeForRow(row) : typeForRow;
      const rowWeight = weight(row, rowType);
      const value = row.__CalculatedProgress && row.__CalculatedProgress[field] !== undefined
        ? row.__CalculatedProgress[field] : leafProgress(row, field, rowType);
      if (rowWeight === null || value === null) return null;
      totalWeight += rowWeight;
      earned += rowWeight * value;
    }
    if (!Number.isFinite(totalWeight) || totalWeight <= 0 || !Number.isFinite(earned)) return null;
    return Number((earned / totalWeight).toFixed(2));
  }
  function derived(row, children, childTypeResolver, label, leafType) {
    if (!children.length) return {
      Planned_Progress: leafProgress(row, 'Planned_Progress', leafType),
      Actual_Progress: leafProgress(row, 'Actual_Progress', leafType)
    };
    return {
      Planned_Progress: average(children, 'Planned_Progress', childTypeResolver, label),
      Actual_Progress: average(children, 'Actual_Progress', childTypeResolver, label)
    };
  }

  if (method === 'Manually Approved WBS Weights') assertManualWeights(mains, 'MAIN_WBS', 'Main WBS allocation');
  const subUpdates = [];
  const subProgress = new Map();
  subs.forEach(sub => {
    const sid = idOf(sub, 'Sub_Activity_ID');
    const children = tasksBySub.get(sid) || [];
    const values = derived(sub, children, 'TASK', 'Tasks of Sub-Activity ' + sid, 'SUB_ACTIVITY');
    subProgress.set(sid, values);
    sub.__CalculatedProgress = values;
    subUpdates.push({ id: sid, updates: values });
  });

  const activityUpdates = [];
  const activityProgress = new Map();
  acts.forEach(activity => {
    const aid = idOf(activity, 'Activity_ID');
    const children = (subsByActivity.get(aid) || []).concat(directTasksByActivity.get(aid) || []);
    const values = derived(activity, children, row => row.Task_ID ? 'TASK' : 'SUB_ACTIVITY',
      'Children of Activity ' + aid, 'ACTIVITY');
    activityProgress.set(aid, values);
    activity.__CalculatedProgress = values;
    activityUpdates.push({ id: aid, updates: values });
  });

  const mainUpdates = [];
  const mainProgress = new Map();
  mains.forEach(main => {
    const mid = idOf(main, 'Main_WBS_ID');
    const children = (activitiesByMain.get(mid) || []).concat(directTasksByMain.get(mid) || []);
    const values = children.length ? {
      Planned_Progress: average(children, 'Planned_Progress', row => row.Task_ID ? 'TASK' : 'ACTIVITY', 'Children of Main WBS ' + mid),
      Actual_Progress: average(children, 'Actual_Progress', row => row.Task_ID ? 'TASK' : 'ACTIVITY', 'Children of Main WBS ' + mid)
    } : { Planned_Progress: null, Actual_Progress: null };
    mainProgress.set(mid, values);
    main.__CalculatedProgress = values;
    mainUpdates.push({ id: mid, updates: values });
  });
  const overallPlanned = mains.length
    ? average(mains, 'Planned_Progress', 'MAIN_WBS', 'Project Main WBS allocation')
    : average(acts, 'Planned_Progress', 'ACTIVITY', 'Project Activity allocation');
  const overallActual = mains.length
    ? average(mains, 'Actual_Progress', 'MAIN_WBS', 'Project Main WBS allocation')
    : average(acts, 'Actual_Progress', 'ACTIVITY', 'Project Activity allocation');
  return {
    projectId: pid, method: method, overallPlanned: overallPlanned, overallActual: overallActual,
    mainUpdates: mainUpdates, activityUpdates: activityUpdates, subActivityUpdates: subUpdates,
    mainUpdated: mainUpdates.length, activityUpdated: activityUpdates.length,
    subActivityUpdated: subUpdates.length, taskCount: taskRows.length
  };
}
