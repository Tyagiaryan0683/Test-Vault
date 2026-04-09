import catchAsync from '../utils/catchAsync.js';
import { sendSuccess, buildPaginationMeta } from '../utils/apiResponse.js';
import * as coreService from '../services/core.service.js';

// PROJECTS
export const createProject = catchAsync(async (req, res) => {
  const project = await coreService.createProject(req.user.organizationId, req.body, req);
  sendSuccess(res, 201, 'Project created', project);
});
export const getProjects = catchAsync(async (req, res) => {
  const { projects, total, page, limit } = await coreService.getProjects(req.user.organizationId, req.query);
  sendSuccess(res, 200, 'Projects list', projects, buildPaginationMeta(page, limit, total));
});
export const getProjectById = catchAsync(async (req, res) => {
  const project = await coreService.getProjectById(req.user.organizationId, req.params.projectId);
  sendSuccess(res, 200, 'Project details', project);
});
export const updateProject = catchAsync(async (req, res) => {
  const project = await coreService.updateProject(req.user.organizationId, req.params.projectId, req.body, req);
  sendSuccess(res, 200, 'Project updated', project);
});
export const deleteProject = catchAsync(async (req, res) => {
  await coreService.deleteProject(req.user.organizationId, req.params.projectId, req);
  sendSuccess(res, 200, 'Project deleted');
});

// SUITES
export const createSuite = catchAsync(async (req, res) => {
  const suite = await coreService.createSuite(req.user.organizationId, req.params.projectId, req.body, req);
  sendSuccess(res, 201, 'Suite created', suite);
});
export const getSuites = catchAsync(async (req, res) => {
  const { suites, total, page, limit } = await coreService.getSuites(req.user.organizationId, req.params.projectId, req.query);
  sendSuccess(res, 200, 'Suites list', suites, buildPaginationMeta(page, limit, total));
});
export const updateSuite = catchAsync(async (req, res) => {
  const suite = await coreService.updateSuite(req.user.organizationId, req.params.suiteId, req.body, req);
  sendSuccess(res, 200, 'Suite updated', suite);
});
export const deleteSuite = catchAsync(async (req, res) => {
  await coreService.deleteSuite(req.user.organizationId, req.params.suiteId, req);
  sendSuccess(res, 200, 'Suite deleted');
});

// TEST CASES
export const createTestCase = catchAsync(async (req, res) => {
  const tc = await coreService.createTestCase(req.user.organizationId, req.params.suiteId, req.body, req);
  sendSuccess(res, 201, 'Test case created', tc);
});
export const getTestCases = catchAsync(async (req, res) => {
  const { cases, total, page, limit } = await coreService.getTestCases(req.user.organizationId, req.params.suiteId, req.query);
  sendSuccess(res, 200, 'Test cases list', cases, buildPaginationMeta(page, limit, total));
});
export const getTestCasesByProject = catchAsync(async (req, res) => {
  const { cases, total, page, limit } = await coreService.getTestCasesByProject(req.user.organizationId, req.params.projectId, req.query);
  sendSuccess(res, 200, 'Test cases list', cases, buildPaginationMeta(page, limit, total));
});
export const updateTestCase = catchAsync(async (req, res) => {
  const tc = await coreService.updateTestCase(req.user.organizationId, req.params.caseId, req.body, req);
  sendSuccess(res, 200, 'Test case updated', tc);
});
export const deleteTestCase = catchAsync(async (req, res) => {
  await coreService.deleteTestCase(req.user.organizationId, req.params.caseId, req);
  sendSuccess(res, 200, 'Test case deleted');
});

// TEST RUNS
export const createTestRun = catchAsync(async (req, res) => {
  const run = await coreService.createTestRun(req.user.organizationId, req.params.projectId, req.body, req);
  sendSuccess(res, 201, 'Test run created', run);
});
export const getTestRuns = catchAsync(async (req, res) => {
  const { runs, total, page, limit } = await coreService.getTestRuns(req.user.organizationId, req.params.projectId, req.query);
  sendSuccess(res, 200, 'Test runs list', runs, buildPaginationMeta(page, limit, total));
});
export const getTestRunById = catchAsync(async (req, res) => {
  const run = await coreService.getTestRunById(req.user.organizationId, req.params.runId);
  sendSuccess(res, 200, 'Test run details', run);
});
export const updateTestRun = catchAsync(async (req, res) => {
  const run = await coreService.updateTestRun(req.user.organizationId, req.params.runId, req.body, req);
  sendSuccess(res, 200, 'Test run updated', run);
});
export const deleteTestRun = catchAsync(async (req, res) => {
  await coreService.deleteTestRun(req.user.organizationId, req.params.runId, req);
  sendSuccess(res, 200, 'Test run deleted');
});
export const abortTestRun = catchAsync(async (req, res) => {
  const run = await coreService.abortTestRun(req.user.organizationId, req.params.runId, req);
  sendSuccess(res, 200, 'Test run aborted', run);
});

// MY RUNS (TESTER)
export const getMyRuns = catchAsync(async (req, res) => {
  const { runs, total, page, limit } = await coreService.getMyRuns(req.user._id, req.user.organizationId, req.query);
  sendSuccess(res, 200, 'My test runs', runs, buildPaginationMeta(page, limit, total));
});

// EXECUTION
export const startRun = catchAsync(async (req, res) => {
  const run = await coreService.startRun(req.user._id, req.params.runId, req);
  sendSuccess(res, 200, 'Run started', run);
});
export const executeTestCase = catchAsync(async (req, res) => {
  const result = await coreService.executeTestCase(req.user._id, req.user.organizationId, req.params.runId, req.body, req);
  sendSuccess(res, 201, 'Execution recorded', result);
});
export const completeRun = catchAsync(async (req, res) => {
  const run = await coreService.completeRun(req.user._id, req.params.runId, req);
  sendSuccess(res, 200, 'Run completed', run);
});
export const getRunResults = catchAsync(async (req, res) => {
  const results = await coreService.getRunResults(req.user.organizationId, req.params.runId);
  sendSuccess(res, 200, 'Run results', results);
});
