import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import Organization from './src/models/Organization.js';
import User from './src/models/User.js';
import Project from './src/models/Project.js';
import TestSuite from './src/models/TestSuite.js';
import TestCase from './src/models/TestCase.js';
import TestRun from './src/models/TestRun.js';
import RunExecutionResult from './src/models/RunExecutionResult.js';
import ActivityLog from './src/models/ActivityLog.js';
import { ROLES, ORG_STATUS, RUN_STATUS, EXECUTION_STATUS, ACTIVITY_ACTIONS } from './src/utils/constants.js';

dotenv.config();

const seed = async () => {
  try {
    console.log('🌱 Starting database seeding...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await Promise.all([
      Organization.deleteMany({}),
      User.deleteMany({}),
      Project.deleteMany({}),
      TestSuite.deleteMany({}),
      TestCase.deleteMany({}),
      TestRun.deleteMany({}),
      RunExecutionResult.deleteMany({}),
      ActivityLog.deleteMany({}),
    ]);
    console.log('Cleared existing data');

    const hashedPassword = await bcrypt.hash('password123', 12);

    // 1. Create Organization
    const org = await Organization.create({
      name: 'Acme Test Corp',
      slug: 'acme-test-corp',
      email: 'admin@acme.com',
      status: ORG_STATUS.ACTIVE,
      ownerId: new mongoose.Types.ObjectId(), // Placeholder, updated below
    });

    // 2. Create Users
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@acme.com',
      password: hashedPassword,
      role: ROLES.ORG,
      organizationId: org._id,
      isEmailVerified: true,
    });

    const tester = await User.create({
      name: 'John Tester',
      email: 'tester@acme.com',
      password: hashedPassword,
      role: ROLES.TESTER,
      organizationId: org._id,
      isEmailVerified: true,
    });

    await Organization.findByIdAndUpdate(org._id, { ownerId: admin._id });

    // 3. Create Projects
    const project1 = await Project.create({
      name: 'Mobile App Revamp',
      key: 'MAR',
      organizationId: org._id,
      createdBy: admin._id,
      description: 'Main project for the new version of our mobile application.',
    });

    const project2 = await Project.create({
      name: 'E-commerce Platform',
      key: 'ECO',
      organizationId: org._id,
      createdBy: admin._id,
      description: 'Web development and API testing for the e-commerce engine.',
    });

    // 4. Create Suites & Cases
    const suite1 = await TestSuite.create({
      name: 'Authentication Features',
      projectId: project1._id,
      organizationId: org._id,
      createdBy: admin._id,
    });

    const cases = await TestCase.insertMany([
      { title: 'Verify login with valid credentials', suiteId: suite1._id, projectId: project1._id, organizationId: org._id, createdBy: admin._id, priority: 'HIGH', type: 'FUNCTIONAL', steps: [{ stepNumber: 1, action: 'Open login page', expectedResult: 'Login page displayed' }] },
      { title: 'Verify password reset flow', suiteId: suite1._id, projectId: project1._id, organizationId: org._id, createdBy: admin._id, priority: 'MEDIUM', type: 'FUNCTIONAL', steps: [{ stepNumber: 1, action: 'Click forgot password', expectedResult: 'Email input shown' }] },
      { title: 'Verify signup validation rules', suiteId: suite1._id, projectId: project1._id, organizationId: org._id, createdBy: admin._id, priority: 'HIGH', type: 'FUNCTIONAL', steps: [{ stepNumber: 1, action: 'Submit empty form', expectedResult: 'Validation errors shown' }] },
      { title: 'Check session timeout after inactivity', suiteId: suite1._id, projectId: project1._id, organizationId: org._id, createdBy: admin._id, priority: 'LOW', type: 'REGRESSION', steps: [{ stepNumber: 1, action: 'Wait 30 minutes', expectedResult: 'Redirected to login' }] },
    ]);

    // 5. Create Test Runs
    const run1 = await TestRun.create({
      name: 'Sprint 24 Regression',
      projectId: project1._id,
      organizationId: org._id,
      createdBy: admin._id,
      assignedTo: tester._id,
      status: RUN_STATUS.COMPLETED,
      totalCases: 4,
      passedCount: 3,
      failedCount: 1,
      skippedCount: 0,
      startedAt: new Date(Date.now() - 86400000),
      completedAt: new Date(Date.now() - 43200000),
    });

    const run2 = await TestRun.create({
      name: 'Smoke Test v1.2',
      projectId: project1._id,
      organizationId: org._id,
      createdBy: admin._id,
      assignedTo: tester._id,
      status: RUN_STATUS.IN_PROGRESS,
      totalCases: 10,
      passedCount: 5,
      failedCount: 0,
      skippedCount: 1,
      startedAt: new Date(),
    });

    // 6. Create Execution Results
    await RunExecutionResult.insertMany([
      { testRunId: run1._id, testCaseId: cases[0]._id, organizationId: org._id, status: EXECUTION_STATUS.PASS, executedBy: tester._id },
      { testRunId: run1._id, testCaseId: cases[1]._id, organizationId: org._id, status: EXECUTION_STATUS.PASS, executedBy: tester._id },
      { testRunId: run1._id, testCaseId: cases[2]._id, organizationId: org._id, status: EXECUTION_STATUS.FAIL, executedBy: tester._id, comment: 'Failed on step 3: loader timed out.' },
      { testRunId: run1._id, testCaseId: cases[3]._id, organizationId: org._id, status: EXECUTION_STATUS.PASS, executedBy: tester._id },
    ]);

    // 7. Create Activity Logs
    await ActivityLog.insertMany([
      { action: ACTIVITY_ACTIONS.USER_SIGNUP, userId: admin._id, organizationId: org._id, entityType: 'USER', entityId: admin._id, metadata: { role: 'ORG' } },
      { action: ACTIVITY_ACTIONS.PROJECT_CREATED, userId: admin._id, organizationId: org._id, entityType: 'PROJECT', entityId: project1._id, metadata: { projectName: 'Mobile App Revamp' } },
      { action: ACTIVITY_ACTIONS.PROJECT_CREATED, userId: admin._id, organizationId: org._id, entityType: 'PROJECT', entityId: project2._id, metadata: { projectName: 'E-commerce Platform' } },
      { action: ACTIVITY_ACTIONS.TESTRUN_CREATED, userId: admin._id, organizationId: org._id, entityType: 'TESTRUN', entityId: run1._id, metadata: { runName: 'Sprint 24 Regression' } },
      { action: ACTIVITY_ACTIONS.TESTRUN_COMPLETED, userId: tester._id, organizationId: org._id, entityType: 'TESTRUN', entityId: run1._id, metadata: { runName: 'Sprint 24 Regression' } },
    ]);

    console.log('✅ Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
};

seed();
