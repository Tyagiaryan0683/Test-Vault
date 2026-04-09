import catchAsync from '../utils/catchAsync.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as dashboardService from '../services/dashboard.service.js';
import Notification from '../models/Notification.js';

export const getOrgDashboard = catchAsync(async (req, res) => {
  const data = await dashboardService.getOrgDashboard(req.user.organizationId);
  sendSuccess(res, 200, 'Organization dashboard', data);
});

export const getProjectDashboard = catchAsync(async (req, res) => {
  const data = await dashboardService.getProjectDashboard(req.user.organizationId, req.params.projectId);
  sendSuccess(res, 200, 'Project dashboard', data);
});

export const getTesterDashboard = catchAsync(async (req, res) => {
  const data = await dashboardService.getTesterDashboard(req.user._id, req.user.organizationId);
  sendSuccess(res, 200, 'Tester dashboard', data);
});

export const getRunDashboard = catchAsync(async (req, res) => {
  const data = await dashboardService.getRunDashboard(req.user.organizationId, req.params.runId);
  sendSuccess(res, 200, 'Run dashboard', data);
});

// NOTIFICATIONS
export const getNotifications = catchAsync(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;
  const filter = { recipientId: req.user._id };
  const [notifications, total] = await Promise.all([
    Notification.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(+limit),
    Notification.countDocuments(filter),
  ]);
  sendSuccess(res, 200, 'Notifications', notifications, { page: +page, limit: +limit, totalDocs: total, totalPages: Math.ceil(total / limit) });
});

export const getUnreadCount = catchAsync(async (req, res) => {
  const count = await Notification.countDocuments({ recipientId: req.user._id, isRead: false });
  sendSuccess(res, 200, 'Unread count', { count });
});

export const markAsRead = catchAsync(async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.notifId, recipientId: req.user._id }, { isRead: true, readAt: new Date() });
  sendSuccess(res, 200, 'Marked as read');
});

export const markAllAsRead = catchAsync(async (req, res) => {
  await Notification.updateMany({ recipientId: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
  sendSuccess(res, 200, 'All marked as read');
});
