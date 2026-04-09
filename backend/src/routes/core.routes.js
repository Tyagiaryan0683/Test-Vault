import { Router } from 'express';
import auth from '../middlewares/auth.middleware.js';
import roleCheck from '../middlewares/role.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import * as ctrl from '../controllers/core.controller.js';
import { createProjectSchema, updateProjectSchema, createSuiteSchema, updateSuiteSchema, createTestCaseSchema, updateTestCaseSchema, createTestRunSchema, updateTestRunSchema, executeTestCaseSchema } from '../validators/core.validator.js';

const router = Router();

// PROJECTS
router.post('/projects', auth, roleCheck('ORG'), validate(createProjectSchema), ctrl.createProject);
router.get('/projects', auth, ctrl.getProjects);
router.get('/projects/:projectId', auth, ctrl.getProjectById);
router.put('/projects/:projectId', auth, roleCheck('ORG'), validate(updateProjectSchema), ctrl.updateProject);
router.delete('/projects/:projectId', auth, roleCheck('ORG'), ctrl.deleteProject);

// SUITES
router.post('/projects/:projectId/suites', auth, roleCheck('ORG'), validate(createSuiteSchema), ctrl.createSuite);
router.get('/projects/:projectId/suites', auth, ctrl.getSuites);
router.put('/suites/:suiteId', auth, roleCheck('ORG'), validate(updateSuiteSchema), ctrl.updateSuite);
router.delete('/suites/:suiteId', auth, roleCheck('ORG'), ctrl.deleteSuite);

// TEST CASES
router.post('/suites/:suiteId/cases', auth, roleCheck('ORG'), validate(createTestCaseSchema), ctrl.createTestCase);
router.get('/suites/:suiteId/cases', auth, ctrl.getTestCases);
router.get('/projects/:projectId/cases', auth, ctrl.getTestCasesByProject);
router.put('/cases/:caseId', auth, roleCheck('ORG'), validate(updateTestCaseSchema), ctrl.updateTestCase);
router.delete('/cases/:caseId', auth, roleCheck('ORG'), ctrl.deleteTestCase);

// TEST RUNS
router.post('/projects/:projectId/runs', auth, roleCheck('ORG'), validate(createTestRunSchema), ctrl.createTestRun);
router.get('/projects/:projectId/runs', auth, roleCheck('ORG'), ctrl.getTestRuns);
router.get('/runs/:runId', auth, ctrl.getTestRunById);
router.put('/runs/:runId', auth, roleCheck('ORG'), validate(updateTestRunSchema), ctrl.updateTestRun);
router.patch('/runs/:runId/abort', auth, roleCheck('ORG'), ctrl.abortTestRun);
router.delete('/runs/:runId', auth, roleCheck('ORG'), ctrl.deleteTestRun);

// MY RUNS (TESTER)
router.get('/my-runs', auth, roleCheck('TESTER'), ctrl.getMyRuns);

// EXECUTION
router.patch('/runs/:runId/start', auth, roleCheck('TESTER'), ctrl.startRun);
router.post('/runs/:runId/execute', auth, roleCheck('TESTER'), validate(executeTestCaseSchema), ctrl.executeTestCase);
router.patch('/runs/:runId/complete', auth, roleCheck('TESTER'), ctrl.completeRun);
router.get('/runs/:runId/results', auth, ctrl.getRunResults);

export default router;
