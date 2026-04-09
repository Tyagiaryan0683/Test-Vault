import Joi from 'joi';

const objectId = Joi.string().hex().length(24);

export const createProjectSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('').default(''),
  key: Joi.string().trim().uppercase().min(2).max(10).required(),
  tags: Joi.array().items(Joi.string().trim()).max(20).default([]),
});

export const updateProjectSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200),
  description: Joi.string().max(2000).allow(''),
  tags: Joi.array().items(Joi.string().trim()).max(20),
}).min(1);

export const createSuiteSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().max(2000).allow('').default(''),
  order: Joi.number().integer().min(0).default(0),
});

export const updateSuiteSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200),
  description: Joi.string().max(2000).allow(''),
  order: Joi.number().integer().min(0),
}).min(1);

export const createTestCaseSchema = Joi.object({
  title: Joi.string().trim().min(2).max(500).required(),
  description: Joi.string().allow('').default(''),
  preconditions: Joi.string().allow('').default(''),
  steps: Joi.array().items(Joi.object({
    stepNumber: Joi.number().integer().min(1).required(),
    action: Joi.string().required(),
    expectedResult: Joi.string().required(),
  })).min(1).required(),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL').default('MEDIUM'),
  type: Joi.string().valid('FUNCTIONAL', 'REGRESSION', 'SMOKE', 'INTEGRATION', 'PERFORMANCE', 'SECURITY').default('FUNCTIONAL'),
  tags: Joi.array().items(Joi.string().trim()).max(20).default([]),
  estimatedTime: Joi.number().integer().min(1).allow(null),
});

export const updateTestCaseSchema = Joi.object({
  title: Joi.string().trim().min(2).max(500),
  description: Joi.string().allow(''),
  preconditions: Joi.string().allow(''),
  steps: Joi.array().items(Joi.object({
    stepNumber: Joi.number().integer().min(1).required(),
    action: Joi.string().required(),
    expectedResult: Joi.string().required(),
  })).min(1),
  priority: Joi.string().valid('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'),
  type: Joi.string().valid('FUNCTIONAL', 'REGRESSION', 'SMOKE', 'INTEGRATION', 'PERFORMANCE', 'SECURITY'),
  tags: Joi.array().items(Joi.string().trim()).max(20),
  estimatedTime: Joi.number().integer().min(1).allow(null),
}).min(1);

export const createTestRunSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200).required(),
  description: Joi.string().allow('').default(''),
  testCaseIds: Joi.array().items(objectId).min(1).required(),
  assignedTo: objectId.required(),
  dueDate: Joi.date().iso().allow(null),
  environment: Joi.string().allow('').default(''),
  buildVersion: Joi.string().allow('').default(''),
});

export const updateTestRunSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200),
  description: Joi.string().allow(''),
  assignedTo: objectId,
  dueDate: Joi.date().iso().allow(null),
  environment: Joi.string().allow(''),
  buildVersion: Joi.string().allow(''),
}).min(1);

export const executeTestCaseSchema = Joi.object({
  testCaseId: objectId.required(),
  status: Joi.string().valid('PASS', 'FAIL', 'SKIP').required(),
  comment: Joi.when('status', { is: 'FAIL', then: Joi.string().trim().min(1).required(), otherwise: Joi.string().allow('').default('') }),
  attachments: Joi.array().items(Joi.string().uri()).max(10).default([]),
  duration: Joi.number().integer().min(0).allow(null),
  stepResults: Joi.array().items(Joi.object({
    stepNumber: Joi.number().integer().min(1).required(),
    status: Joi.string().valid('PASS', 'FAIL', 'SKIP').required(),
    actualResult: Joi.string().allow('').default(''),
    comment: Joi.string().allow('').default(''),
  })).default([]),
});

export const inviteTesterSchema = Joi.object({
  email: Joi.string().email().trim().lowercase().required(),
  name: Joi.string().trim().min(2).max(100).required(),
});

export const updateOrgSchema = Joi.object({
  name: Joi.string().trim().min(2).max(200),
  website: Joi.string().uri().allow('', null),
}).min(1);
