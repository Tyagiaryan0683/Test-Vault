import ActivityLog from '../models/ActivityLog.js';

export const createLog = async ({ organizationId, userId, action, entityType, entityId, description, metadata, req }) => {
  return ActivityLog.create({
    organizationId,
    userId,
    action,
    entityType,
    entityId,
    description: description || '',
    metadata: metadata || {},
    ipAddress: req?.ip || '',
    userAgent: req?.headers?.['user-agent'] || '',
  });
};
