import Project from '../models/Project.js';
import TestSuite from '../models/TestSuite.js';
import TestCase from '../models/TestCase.js';
import TestRun from '../models/TestRun.js';
import RunExecutionResult from '../models/RunExecutionResult.js';
import User from '../models/User.js';
import ActivityLog from '../models/ActivityLog.js';
import mongoose from 'mongoose';

export const getOrgDashboard = async (orgId) => {
  const [projectCount, testerCount, runStats, executionStats, recentActivity] = await Promise.all([
    Project.countDocuments({ organizationId: orgId }),
    User.countDocuments({ organizationId: orgId, role: 'TESTER' }),
    TestRun.aggregate([
      { $match: { organizationId: new mongoose.Types.ObjectId(orgId), isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 }, totalCases: { $sum: '$totalCases' }, passed: { $sum: '$passedCount' }, failed: { $sum: '$failedCount' }, skipped: { $sum: '$skippedCount' } } },
    ]),
    RunExecutionResult.aggregate([
      { $match: { organizationId: new mongoose.Types.ObjectId(orgId), isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    ActivityLog.find({ organizationId: orgId }).sort({ createdAt: -1 }).limit(20).populate('userId', 'name'),
  ]);

  const totalCases = await TestCase.countDocuments({ organizationId: orgId });

  return { projectCount, testerCount, totalCases, runStats, executionStats, recentActivity };
};

export const getProjectDashboard = async (orgId, projectId) => {
  const oid = new mongoose.Types.ObjectId(orgId);
  const pid = new mongoose.Types.ObjectId(projectId);

  const [suiteCount, caseCount, runStats, executionStats] = await Promise.all([
    TestSuite.countDocuments({ projectId, organizationId: orgId }),
    TestCase.countDocuments({ projectId, organizationId: orgId }),
    TestRun.aggregate([
      { $match: { projectId: pid, organizationId: oid, isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RunExecutionResult.aggregate([
      { $lookup: { from: 'testruns', localField: 'testRunId', foreignField: '_id', as: 'run' } },
      { $unwind: '$run' },
      { $match: { 'run.projectId': pid, 'run.isDeleted': false, isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
  ]);

  return { suiteCount, caseCount, runStats, executionStats };
};

export const getTesterDashboard = async (userId, orgId) => {
  const uid = new mongoose.Types.ObjectId(userId);

  const [runStats, executionStats, upcomingRuns] = await Promise.all([
    TestRun.aggregate([
      { $match: { assignedTo: uid, isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    RunExecutionResult.aggregate([
      { $match: { executedBy: uid, isDeleted: false } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    TestRun.find({ assignedTo: userId, status: { $in: ['PENDING', 'IN_PROGRESS'] } })
      .sort({ dueDate: 1 }).limit(5).populate('projectId', 'name key'),
  ]);

  return { runStats, executionStats, upcomingRuns };
};

export const getRunDashboard = async (orgId, runId) => {
  const run = await TestRun.findOne({ _id: runId, organizationId: orgId })
    .populate('assignedTo', 'name email').populate('projectId', 'name');
  if (!run) return null;

  const results = await RunExecutionResult.find({ testRunId: runId })
    .populate('testCaseId', 'title priority').populate('executedBy', 'name');

  const executedCount = run.passedCount + run.failedCount + run.skippedCount;
  const executionPercentage = run.totalCases > 0 ? Math.round((executedCount / run.totalCases) * 100 * 10) / 10 : 0;

  return { run, results, executedCount, executionPercentage };
};
