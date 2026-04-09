import { Router } from 'express';
import auth from '../middlewares/auth.middleware.js';
import roleCheck from '../middlewares/role.middleware.js';
import * as ctrl from '../controllers/dashboard.controller.js';

const router = Router();

// DASHBOARD
router.get('/dashboard/org', auth, roleCheck('ORG'), ctrl.getOrgDashboard);
router.get('/dashboard/project/:projectId', auth, roleCheck('ORG'), ctrl.getProjectDashboard);
router.get('/dashboard/tester', auth, roleCheck('TESTER'), ctrl.getTesterDashboard);
router.get('/dashboard/run/:runId', auth, ctrl.getRunDashboard);

// NOTIFICATIONS
router.get('/notifications', auth, ctrl.getNotifications);
router.get('/notifications/unread-count', auth, ctrl.getUnreadCount);
router.patch('/notifications/:notifId/read', auth, ctrl.markAsRead);
router.patch('/notifications/read-all', auth, ctrl.markAllAsRead);

export default router;
