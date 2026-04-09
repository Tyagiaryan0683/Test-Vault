import Project from '../models/Project.js';
import TestSuite from '../models/TestSuite.js';
import TestCase from '../models/TestCase.js';
import TestRun from '../models/TestRun.js';
import RunExecutionResult from '../models/RunExecutionResult.js';
import Organization from '../models/Organization.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import AppError from '../utils/AppError.js';
import { createLog } from './activityLog.service.js';
import { ACTIVITY_ACTIONS } from '../utils/constants.js';

// --- PROJECTS ---
export const createProject = async (orgId, data, req) => {
  const org = await Organization.findById(orgId);
  const plan = await SubscriptionPlan.findById(org.subscriptionPlanId);
  if (plan) {
    const count = await Project.countDocuments({ organizationId: orgId });
    if (count >= plan.limits.maxProjects) throw new AppError('Project limit reached. Upgrade plan.', 403, 'LIMIT_EXCEEDED');
  }
  const existing = await Project.findOne({ organizationId: orgId, key: data.key });
  if (existing) throw new AppError('Project key already exists', 409, 'CONFLICT');

  const project = await Project.create({ ...data, organizationId: orgId, createdBy: req.user._id });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.PROJECT_CREATED, entityType: 'PROJECT', entityId: project._id, description: `Project "${project.name}" created`, req });
  return project;
};

export const getProjects = async (orgId, query) => {
  const { page = 1, limit = 20, search, status } = query;
  const filter = { organizationId: orgId };
  if (search) filter.name = { $regex: search, $options: 'i' };
  if (status) filter.status = status;

  const [projects, total] = await Promise.all([
    Project.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('createdBy', 'name email'),
    Project.countDocuments(filter),
  ]);
  return { projects, total, page: +page, limit: +limit };
};

export const getProjectById = async (orgId, projectId) => {
  const project = await Project.findOne({ _id: projectId, organizationId: orgId }).populate('createdBy', 'name email');
  if (!project) throw new AppError('Project not found', 404, 'RESOURCE_NOT_FOUND');
  return project;
};

export const updateProject = async (orgId, projectId, data, req) => {
  const project = await Project.findOneAndUpdate({ _id: projectId, organizationId: orgId }, data, { new: true, runValidators: true });
  if (!project) throw new AppError('Project not found', 404, 'RESOURCE_NOT_FOUND');
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.PROJECT_UPDATED, entityType: 'PROJECT', entityId: projectId, req });
  return project;
};

export const deleteProject = async (orgId, projectId, req) => {
  const project = await Project.findOne({ _id: projectId, organizationId: orgId });
  if (!project) throw new AppError('Project not found', 404, 'RESOURCE_NOT_FOUND');
  await Project.softDelete(projectId, req.user._id);
  await TestSuite.updateMany({ projectId }, { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id });
  await TestCase.updateMany({ projectId }, { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id });
  await TestRun.updateMany({ projectId }, { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.PROJECT_DELETED, entityType: 'PROJECT', entityId: projectId, req });
};

// --- SUITES ---
export const createSuite = async (orgId, projectId, data, req) => {
  const project = await Project.findOne({ _id: projectId, organizationId: orgId });
  if (!project) throw new AppError('Project not found', 404, 'RESOURCE_NOT_FOUND');

  const suite = await TestSuite.create({ ...data, projectId, organizationId: orgId, createdBy: req.user._id });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.SUITE_CREATED, entityType: 'SUITE', entityId: suite._id, req });
  return suite;
};

export const getSuites = async (orgId, projectId, query) => {
  const { page = 1, limit = 50 } = query;
  const filter = { projectId, organizationId: orgId };
  const [suites, total] = await Promise.all([
    TestSuite.find(filter).sort('order').skip((page - 1) * limit).limit(limit),
    TestSuite.countDocuments(filter),
  ]);
  return { suites, total, page: +page, limit: +limit };
};

export const updateSuite = async (orgId, suiteId, data, req) => {
  const suite = await TestSuite.findOneAndUpdate({ _id: suiteId, organizationId: orgId }, data, { new: true });
  if (!suite) throw new AppError('Suite not found', 404, 'RESOURCE_NOT_FOUND');
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.SUITE_UPDATED, entityType: 'SUITE', entityId: suiteId, req });
  return suite;
};

export const deleteSuite = async (orgId, suiteId, req) => {
  const suite = await TestSuite.findOne({ _id: suiteId, organizationId: orgId });
  if (!suite) throw new AppError('Suite not found', 404, 'RESOURCE_NOT_FOUND');
  await TestSuite.softDelete(suiteId, req.user._id);
  await TestCase.updateMany({ suiteId }, { isDeleted: true, deletedAt: new Date(), deletedBy: req.user._id });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.SUITE_DELETED, entityType: 'SUITE', entityId: suiteId, req });
};

// --- TEST CASES ---
export const createTestCase = async (orgId, suiteId, data, req) => {
  const suite = await TestSuite.findOne({ _id: suiteId, organizationId: orgId });
  if (!suite) throw new AppError('Suite not found', 404, 'RESOURCE_NOT_FOUND');

  const testCase = await TestCase.create({ ...data, suiteId, projectId: suite.projectId, organizationId: orgId, createdBy: req.user._id });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTCASE_CREATED, entityType: 'TESTCASE', entityId: testCase._id, req });
  return testCase;
};

export const getTestCases = async (orgId, suiteId, query) => {
  const { page = 1, limit = 50, priority, type } = query;
  const filter = { suiteId, organizationId: orgId };
  if (priority) filter.priority = priority;
  if (type) filter.type = type;

  const [cases, total] = await Promise.all([
    TestCase.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    TestCase.countDocuments(filter),
  ]);
  return { cases, total, page: +page, limit: +limit };
};

export const getTestCasesByProject = async (orgId, projectId, query) => {
  const { page = 1, limit = 50 } = query;
  const filter = { projectId, organizationId: orgId };
  const [cases, total] = await Promise.all([
    TestCase.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).populate('suiteId', 'name'),
    TestCase.countDocuments(filter),
  ]);
  return { cases, total, page: +page, limit: +limit };
};

export const updateTestCase = async (orgId, caseId, data, req) => {
  const tc = await TestCase.findOneAndUpdate({ _id: caseId, organizationId: orgId }, data, { new: true });
  if (!tc) throw new AppError('Test case not found', 404, 'RESOURCE_NOT_FOUND');
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTCASE_UPDATED, entityType: 'TESTCASE', entityId: caseId, req });
  return tc;
};

export const deleteTestCase = async (orgId, caseId, req) => {
  const tc = await TestCase.findOne({ _id: caseId, organizationId: orgId });
  if (!tc) throw new AppError('Test case not found', 404, 'RESOURCE_NOT_FOUND');
  await TestCase.softDelete(caseId, req.user._id);
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTCASE_DELETED, entityType: 'TESTCASE', entityId: caseId, req });
};

// --- TEST RUNS ---
export const createTestRun = async (orgId, projectId, data, req) => {
  const project = await Project.findOne({ _id: projectId, organizationId: orgId });
  if (!project) throw new AppError('Project not found', 404, 'RESOURCE_NOT_FOUND');

  const tester = await (await import('../models/User.js')).default.findOne({ _id: data.assignedTo, organizationId: orgId, role: 'TESTER', isActive: true });
  if (!tester) throw new AppError('Invalid tester', 400, 'VALIDATION_ERROR');

  const cases = await TestCase.find({ _id: { $in: data.testCaseIds }, projectId, organizationId: orgId });
  if (cases.length !== data.testCaseIds.length) throw new AppError('Some test cases are invalid', 400, 'VALIDATION_ERROR');

  const run = await TestRun.create({ ...data, projectId, organizationId: orgId, createdBy: req.user._id, totalCases: data.testCaseIds.length });

  const Notification = (await import('../models/Notification.js')).default;
  await Notification.create({
    organizationId: orgId, recipientId: data.assignedTo, senderId: req.user._id,
    type: 'TESTRUN_ASSIGNED', title: 'New Test Run Assigned',
    message: `You have been assigned "${run.name}"`, entityType: 'TESTRUN', entityId: run._id,
  });

  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTRUN_CREATED, entityType: 'TESTRUN', entityId: run._id, req });
  return run;
};

export const getTestRuns = async (orgId, projectId, query) => {
  const { page = 1, limit = 20, status } = query;
  const filter = { projectId, organizationId: orgId };
  if (status) filter.status = status;

  const [runs, total] = await Promise.all([
    TestRun.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit)
      .populate('assignedTo', 'name email').populate('createdBy', 'name'),
    TestRun.countDocuments(filter),
  ]);
  return { runs, total, page: +page, limit: +limit };
};

export const getTestRunById = async (orgId, runId) => {
  const run = await TestRun.findOne({ _id: runId, organizationId: orgId })
    .populate('assignedTo', 'name email').populate('createdBy', 'name').populate('testCaseIds');
  if (!run) throw new AppError('Test run not found', 404, 'RESOURCE_NOT_FOUND');
  return run;
};

export const updateTestRun = async (orgId, runId, data, req) => {
  const run = await TestRun.findOneAndUpdate({ _id: runId, organizationId: orgId }, data, { new: true });
  if (!run) throw new AppError('Test run not found', 404, 'RESOURCE_NOT_FOUND');
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTRUN_UPDATED, entityType: 'TESTRUN', entityId: runId, req });
  return run;
};

export const deleteTestRun = async (orgId, runId, req) => {
  const run = await TestRun.findOne({ _id: runId, organizationId: orgId });
  if (!run) throw new AppError('Test run not found', 404, 'RESOURCE_NOT_FOUND');
  await TestRun.softDelete(runId, req.user._id);
  await RunExecutionResult.updateMany({ testRunId: runId }, { isDeleted: true, deletedAt: new Date() });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTRUN_DELETED, entityType: 'TESTRUN', entityId: runId, req });
};

export const abortTestRun = async (orgId, runId, req) => {
  const run = await TestRun.findOneAndUpdate(
    { _id: runId, organizationId: orgId, status: { $in: ['PENDING', 'IN_PROGRESS'] } },
    { status: 'ABORTED' },
    { new: true }
  );
  if (!run) throw new AppError('Test run not found or already completed', 404, 'RESOURCE_NOT_FOUND');
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTRUN_ABORTED, entityType: 'TESTRUN', entityId: runId, req });
  return run;
};

// --- MY RUNS (TESTER) ---
export const getMyRuns = async (userId, orgId, query) => {
  const { page = 1, limit = 20, status } = query;
  const filter = { assignedTo: userId, organizationId: orgId };
  if (status) filter.status = status;

  const [runs, total] = await Promise.all([
    TestRun.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit)
      .populate('projectId', 'name key').populate('createdBy', 'name'),
    TestRun.countDocuments(filter),
  ]);
  return { runs, total, page: +page, limit: +limit };
};

// --- EXECUTION ---
export const startRun = async (userId, runId, req) => {
  const run = await TestRun.findOne({ _id: runId, assignedTo: userId, status: 'PENDING' });
  if (!run) throw new AppError('Run not found or not assigned to you', 404, 'RESOURCE_NOT_FOUND');
  run.status = 'IN_PROGRESS';
  run.startedAt = new Date();
  await run.save();
  await createLog({ organizationId: run.organizationId, userId, action: ACTIVITY_ACTIONS.TESTRUN_STARTED, entityType: 'TESTRUN', entityId: runId, req });
  return run;
};

export const executeTestCase = async (userId, orgId, runId, data, req) => {
  const run = await TestRun.findOne({ _id: runId, assignedTo: userId, organizationId: orgId, status: 'IN_PROGRESS' });
  if (!run) throw new AppError('Run not found, not in progress, or not assigned to you', 400, 'VALIDATION_ERROR');
  if (!run.testCaseIds.map(id => id.toString()).includes(data.testCaseId)) throw new AppError('Test case not part of this run', 400, 'VALIDATION_ERROR');

  const existing = await RunExecutionResult.findOne({ testRunId: runId, testCaseId: data.testCaseId });
  if (existing) throw new AppError('Test case already executed in this run', 409, 'CONFLICT');

  const result = await RunExecutionResult.create({
    testRunId: runId, testCaseId: data.testCaseId, organizationId: orgId,
    executedBy: userId, status: data.status, comment: data.comment || '',
    attachments: data.attachments || [], duration: data.duration, stepResults: data.stepResults || [],
  });

  // Update denormalized counts
  const incField = data.status === 'PASS' ? 'passedCount' : data.status === 'FAIL' ? 'failedCount' : 'skippedCount';
  await TestRun.findByIdAndUpdate(runId, { $inc: { [incField]: 1 } });

  await createLog({ organizationId: orgId, userId, action: ACTIVITY_ACTIONS.EXECUTION_SUBMITTED, entityType: 'EXECUTION', entityId: result._id, req });
  return result;
};

export const completeRun = async (userId, runId, req) => {
  const run = await TestRun.findOne({ _id: runId, assignedTo: userId, status: 'IN_PROGRESS' });
  if (!run) throw new AppError('Run not found or not in progress', 400, 'VALIDATION_ERROR');

  const executedCount = await RunExecutionResult.countDocuments({ testRunId: runId });
  if (executedCount < run.totalCases) throw new AppError(`${run.totalCases - executedCount} test cases remaining`, 400, 'VALIDATION_ERROR');

  run.status = 'COMPLETED';
  run.completedAt = new Date();
  await run.save();

  const Notification = (await import('../models/Notification.js')).default;
  await Notification.create({
    organizationId: run.organizationId, recipientId: run.createdBy, senderId: userId,
    type: 'TESTRUN_COMPLETED', title: 'Test Run Completed',
    message: `"${run.name}" has been completed`, entityType: 'TESTRUN', entityId: run._id,
  });

  await createLog({ organizationId: run.organizationId, userId, action: ACTIVITY_ACTIONS.TESTRUN_COMPLETED, entityType: 'TESTRUN', entityId: runId, req });
  return run;
};

export const getRunResults = async (orgId, runId) => {
  return RunExecutionResult.find({ testRunId: runId, organizationId: orgId })
    .populate('testCaseId', 'title priority').populate('executedBy', 'name');
};
