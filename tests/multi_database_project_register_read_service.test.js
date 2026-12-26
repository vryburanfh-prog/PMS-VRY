'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const codeSource = fs.readFileSync(path.join(__dirname, '..', 'SOURCE_CODE', 'Code.gs'), 'utf8');

function extractTopLevelFunction(source, name) {
  const marker = 'function ' + name + '(';
  const start = source.indexOf(marker);
  if (start < 0) throw new Error('Function not found: ' + name);
  const next = source.indexOf('\nfunction ', start + 10);
  return source.slice(start, next < 0 ? source.length : next);
}

const endpointSource = extractTopLevelFunction(codeSource, 'apiGetProjectRegisterData');

function createRegisterRows(projectId, suffix, actual) {
  const moduleId = 'MOD-001';
  const activityId = 'ACT-001';
  const taskId = 'TSK-001';
  return {
    Module: [{
      Project_ID: projectId, Main_WBS_ID: moduleId, Module_Name: 'Module ' + suffix,
      WBS_Weight: 100, Planned_Progress: actual + 5, Actual_Progress: actual, Is_Archived: 'FALSE'
    }],
    Activity: [{
      Project_ID: projectId, Sub_WBS_ID: activityId, Parent_Main_WBS_ID: moduleId,
      Task_Name: 'Activity ' + suffix, WBS_Weight: 100,
      Planned_Progress: actual + 5, Actual_Progress: actual, Is_Archived: 'FALSE'
    }],
    Task: [{
      Project_ID: projectId, Activity_ID: taskId, Main_WBS_ID: moduleId, Sub_WBS_ID: activityId,
      Activity_Name: 'Task ' + suffix, Activity_Weight: 100, Actual_Progress: actual,
      Progress_Measurement_Method: 'MANUAL_PERCENT', Is_Archived: 'FALSE'
    }],
    Progress_Updates: [{
      Project_ID: projectId, Activity_ID: taskId, Approval_Status: 'Approved',
      Evidence_Reference: 'EVIDENCE-' + suffix, Reported_Progress_Pct: 100
    }]
  };
}

function createRegisterHarness(options) {
  const opts = options || {};
  const calls = [];
  const centralContext = { kind: 'CENTRAL' };
  const contexts = opts.contexts || {};
  const projects = opts.projects || [];
  const rowsByProject = opts.rowsByProject || {};
  const pageAllowed = opts.pageAllowed !== false;
  const userContext = {
    authenticated: true,
    isAdmin: Boolean(opts.isAdmin),
    assignedProjectIds: opts.assignedProjectIds || ['PRJ-A', 'PRJ-B'],
    pageAccess: { Project_Register: pageAllowed },
    permissions: { WBS_Schedule: { view: true } },
    user: { userId: 'USR-001', email: 'pm@example.com' }
  };

  const host = {
    AUTH_CALL_TOKEN_: 'active-rpc-token',
    getOrCreatePmsCentralRequestContext_() {
      const centralContext = this.resolveCentralDatabaseContext_();
      const authenticatedUserContext = this.getPmsCentralAuthenticatedUserContext_(
        centralContext, { token: String(this.AUTH_CALL_TOKEN_ || '') }
      );
      return { centralContext, authenticatedUserContext };
    },
    resolveCentralDatabaseContext_() {
      calls.push({ step: 'central-context' });
      if (opts.centralError) throw opts.centralError;
      return centralContext;
    },
    getPmsCentralAuthenticatedUserContext_(central, authOptions) {
      calls.push({ step: 'authenticate', token: authOptions.token });
      if (opts.authError) throw opts.authError;
      return userContext;
    },
    assertPmsPageAccess_(user, pageName) {
      calls.push({ step: 'page-access', pageName });
      assert.equal(user, userContext);
      if (!user.pageAccess[pageName]) throw new Error('CENTRAL_PAGE_ACCESS_DENIED');
      return user;
    },
    getPmsContextTableRecords_(context, tableName) {
      calls.push({ step: 'read-table', contextKind: context.kind, projectId: context.projectId || '', tableName });
      if (context.kind === 'CENTRAL' && tableName === 'Projects') return projects;
      if (context.kind === 'PROJECT') return (rowsByProject[context.projectId] || {})[tableName] || [];
      throw new Error('UNEXPECTED_TABLE:' + tableName);
    },
    resolveProjectDatabaseContext_(central, user, projectId, moduleName, action) {
      calls.push({ step: 'resolve-project', projectId, moduleName, action });
      if (opts.deniedProjects && opts.deniedProjects.includes(projectId)) {
        throw new Error('PROJECT_MODULE_ACTION_DENIED');
      }
      if (opts.unavailableProjects && opts.unavailableProjects.includes(projectId)) {
        throw new Error('PROJECT_REGISTRY_MISSING_OR_DUPLICATE');
      }
      const context = contexts[projectId];
      if (!context) throw new Error('PROJECT_CONTEXT_NOT_FOUND');
      return context;
    },
    assertPmsDatabaseContext_(context, role) {
      assert.equal(context.kind, role);
      return context;
    },
    isTruthySheetFlag_(value) {
      return value === true || ['TRUE', 'YES', '1'].includes(String(value == null ? '' : value).trim().toUpperCase());
    },
    normalizeProgressMethod_(value) { return String(value || 'Approved Activity Weights'); },
    getProjectRollupWeightBasis_(project) { return project.Rollup_Weight_Basis || 'TECHNICAL_WBS_WEIGHT'; },
    buildProjectWbsProgressProjection_(project, modules, activities, tasks, evidenceRows) {
      calls.push({
        step: 'progress-projection',
        projectId: project.Project_ID,
        evidenceRefs: evidenceRows.map(row => row.Evidence_Reference)
      });
      return {
        rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT',
        mainWeightById: {}, subWeightById: {}, activityWeightById: {},
        activityProgressById: {}
      };
    },
    calculateProjectProgressSummaryFromProjection_(project, modules, activities, tasks, projection) {
      if (opts.unavailableProgressProjects && opts.unavailableProgressProjects.includes(project.Project_ID)) {
        return { available: false, reason: 'PROJECT_PROGRESS_UNAVAILABLE' };
      }
      return {
        available: true,
        overallPlanned: Number(project.Overall_Planned_Progress) || 0,
        overallActual: Number(project.Overall_Actual_Progress) || 0,
        orphanTaskCount: 0,
        rollupWeightBasis: 'TECHNICAL_WBS_WEIGHT'
      };
    },
    stripInternalSheetRowIndex_(row) {
      const copy = Object.assign({}, row);
      delete copy._rowIndex;
      return copy;
    }
  };

  const parameterNames = ['globalThis'].concat(Object.keys(host));
  const parameterValues = [host].concat(Object.keys(host).map(key => host[key]));
  const endpoint = new Function(...parameterNames, endpointSource + '\nreturn apiGetProjectRegisterData;')(...parameterValues);
  return { endpoint, calls, userContext };
}

test('Project Register checks trusted central page access before reading Projects', () => {
  const harness = createRegisterHarness({ pageAllowed: false });
  assert.throws(() => harness.endpoint({}), /CENTRAL_PAGE_ACCESS_DENIED/);
  assert.deepEqual(harness.calls.map(call => call.step), [
    'central-context', 'authenticate', 'page-access'
  ]);
  assert.equal(harness.calls.some(call => call.step === 'read-table'), false);
  assert.equal(harness.calls.some(call => call.step === 'resolve-project'), false);
});

test('Project Register resolves each assigned project and reads only its own WBS and evidence rows', () => {
  const harness = createRegisterHarness({
    projects: [
      { Project_ID: 'PRJ-A', Project_Name: 'Project A', Overall_Planned_Progress: 50, Overall_Actual_Progress: 45 },
      { Project_ID: 'PRJ-B', Project_Name: 'Project B', Overall_Planned_Progress: 80, Overall_Actual_Progress: 75 },
      { Project_ID: 'PRJ-C', Project_Name: 'Unassigned Project', Overall_Planned_Progress: 99, Overall_Actual_Progress: 98 }
    ],
    contexts: {
      'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' },
      'PRJ-B': { kind: 'PROJECT', projectId: 'PRJ-B' }
    },
    rowsByProject: {
      'PRJ-A': createRegisterRows('PRJ-A', 'A', 45),
      'PRJ-B': createRegisterRows('PRJ-B', 'B', 75)
    }
  });

  const result = harness.endpoint({});
  assert.deepEqual(result.projects.map(project => project.Project_ID), ['PRJ-A', 'PRJ-B']);
  assert.deepEqual(result.projects.map(project => project.Effective_Overall_Actual_Progress), [45, 75]);
  assert.deepEqual(result.projects.map(project => project.Progress_Data_Quality), ['VALID', 'VALID']);

  const resolutions = harness.calls.filter(call => call.step === 'resolve-project');
  assert.deepEqual(resolutions.map(call => [call.projectId, call.moduleName, call.action]), [
    ['PRJ-A', 'WBS_Schedule', 'view'],
    ['PRJ-B', 'WBS_Schedule', 'view']
  ]);
  const projectReads = harness.calls.filter(call => call.step === 'read-table' && call.contextKind === 'PROJECT');
  assert.equal(projectReads.length, 8);
  assert.deepEqual(projectReads.map(call => [call.projectId, call.tableName]), [
    ['PRJ-A','Module'], ['PRJ-A','Activity'], ['PRJ-A','Task'], ['PRJ-A','Progress_Updates'],
    ['PRJ-B','Module'], ['PRJ-B','Activity'], ['PRJ-B','Task'], ['PRJ-B','Progress_Updates']
  ]);
  assert.equal(harness.calls.some(call => call.projectId === 'PRJ-C'), false);
});

test('Project Register preserves explicit per-project permission denial instead of returning zero progress', () => {
  const harness = createRegisterHarness({
    projects: [{ Project_ID: 'PRJ-A', Project_Name: 'Project A', Overall_Planned_Progress: 0, Overall_Actual_Progress: 0 }],
    deniedProjects: ['PRJ-A']
  });
  const result = harness.endpoint({});
  assert.equal(result.projects.length, 1);
  assert.equal(result.projects[0].Progress_Data_Quality, 'PERMISSION_DENIED');
  assert.equal(result.projects[0].Effective_Overall_Actual_Progress, null);
  assert.equal(result.projects[0].Effective_Overall_Planned_Progress, null);
  assert.equal(result.projects[0].Progress_Unavailable_Reason, 'PROJECT_MODULE_ACTION_DENIED');
  assert.equal(harness.calls.some(call => call.step === 'read-table' && call.contextKind === 'PROJECT'), false);
});

test('Project Register preserves unavailable project binding and progress sources as null values', () => {
  const unavailableBinding = createRegisterHarness({
    projects: [{ Project_ID: 'PRJ-A', Project_Name: 'Project A', Overall_Planned_Progress: 0, Overall_Actual_Progress: 0 }],
    unavailableProjects: ['PRJ-A']
  });
  const bindingResult = unavailableBinding.endpoint({});
  assert.equal(bindingResult.projects[0].Progress_Data_Quality, 'UNAVAILABLE');
  assert.equal(bindingResult.projects[0].Effective_Overall_Actual_Progress, null);

  const unavailableProgress = createRegisterHarness({
    projects: [{ Project_ID: 'PRJ-B', Project_Name: 'Project B', Overall_Planned_Progress: 0, Overall_Actual_Progress: 0 }],
    contexts: { 'PRJ-B': { kind: 'PROJECT', projectId: 'PRJ-B' } },
    rowsByProject: { 'PRJ-B': createRegisterRows('PRJ-B', 'B', 0) },
    unavailableProgressProjects: ['PRJ-B']
  });
  const progressResult = unavailableProgress.endpoint({});
  assert.equal(progressResult.projects[0].Progress_Data_Quality, 'UNAVAILABLE');
  assert.equal(progressResult.projects[0].Effective_Overall_Actual_Progress, null);
  assert.equal(progressResult.projects[0].Effective_Overall_Planned_Progress, null);
});

test('Project Register honors archived filter and preserves complete response shape', () => {
  const harness = createRegisterHarness({
    projects: [
      { Project_ID: 'PRJ-A', Project_Name: 'Project A', Overall_Planned_Progress: 10, Overall_Actual_Progress: 5, Is_Archived: 'FALSE' },
      { Project_ID: 'PRJ-B', Project_Name: 'Archived Project', Overall_Planned_Progress: 20, Overall_Actual_Progress: 15, Is_Archived: 'TRUE' }
    ],
    contexts: { 'PRJ-A': { kind: 'PROJECT', projectId: 'PRJ-A' } },
    rowsByProject: { 'PRJ-A': createRegisterRows('PRJ-A', 'A', 5) }
  });
  const filtered = harness.endpoint({ includeArchived: false });
  assert.deepEqual(filtered.projects.map(project => project.Project_ID), ['PRJ-A']);
  assert.equal(filtered.includeArchived, false);
  const all = harness.endpoint({ includeArchived: true });
  assert.deepEqual(all.projects.map(project => project.Project_ID), ['PRJ-A', 'PRJ-B']);
  assert.equal(all.includeArchived, true);
  assert.deepEqual(Object.keys(all).sort(), ['success','projects','includeArchived'].sort());
});

test('Project Register rejects duplicate central Project_ID and contains no legacy database reads', () => {
  const duplicate = createRegisterHarness({
    projects: [
      { Project_ID: 'PRJ-A', Project_Name: 'Project A' },
      { Project_ID: 'PRJ-A', Project_Name: 'Duplicate A' }
    ]
  });
  assert.throws(() => duplicate.endpoint({}), /CENTRAL_PROJECT_ID_DUPLICATE/);

  assert.doesNotMatch(endpointSource, /assertPageAccess_|assertPermission_|getTableRecords_|findRecordRowById_|getMasterSpreadsheet_|SpreadsheetApp\.openById/);
  assert.match(endpointSource, /assertPmsPageAccess_\(ctx, 'Project_Register'\)/);
  assert.match(endpointSource, /resolveProjectDatabaseContext_/);
  assert.match(endpointSource, /buildProjectWbsProgressProjection_\(/);
});
