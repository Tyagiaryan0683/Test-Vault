import AppError from '../utils/AppError.js';
import Project from '../models/Project.js';
import TestSuite from '../models/TestSuite.js';
import TestCase from '../models/TestCase.js';
import TestRun from '../models/TestRun.js';
import Notification from '../models/Notification.js';

const modelMap = {
  projectId: Project,
  suiteId: TestSuite,
  caseId: TestCase,
  runId: TestRun,
  notifId: Notification,
};

const ownership = (paramName) => {
  return async (req, res, next) => {
    try {
      const resourceId = req.params[paramName];
      if (!resourceId) return next();

      const Model = modelMap[paramName];
      if (!Model) return next();

      const resource = await Model.findById(resourceId);
      if (!resource) {
        return next(new AppError('Resource not found', 404, 'RESOURCE_NOT_FOUND'));
      }

      if (resource.organizationId.toString() !== req.user.organizationId.toString()) {
        return next(new AppError('Access denied', 403, 'FORBIDDEN'));
      }

      req.resource = resource;
      next();
    } catch (error) {
      next(error);
    }
  };
};

export default ownership;
