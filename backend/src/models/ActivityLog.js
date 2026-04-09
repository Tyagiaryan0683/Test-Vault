import mongoose from 'mongoose';
import toJSONPlugin from './plugins/toJSON.js';
import { ACTIVITY_ACTIONS } from '../utils/constants.js';

const activityLogSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, required: true, enum: Object.values(ACTIVITY_ACTIONS), index: true },
    entityType: {
      type: String, required: true,
      enum: ['USER', 'PROJECT', 'SUITE', 'TESTCASE', 'TESTRUN', 'EXECUTION', 'ORGANIZATION'],
    },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    description: { type: String, default: '' },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    ipAddress: { type: String, default: '' },
    userAgent: { type: String, default: '' },
  },
  { timestamps: true }
);

activityLogSchema.index({ organizationId: 1, createdAt: -1 });
activityLogSchema.index({ userId: 1, createdAt: -1 });
activityLogSchema.index({ entityType: 1, entityId: 1 });

activityLogSchema.plugin(toJSONPlugin);

const ActivityLog = mongoose.model('ActivityLog', activityLogSchema);
export default ActivityLog;
