import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { NOTIFICATION_TYPES } from '../utils/constants.js';

const notificationSchema = new mongoose.Schema(
  {
    organizationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    type: { type: String, required: true, enum: Object.values(NOTIFICATION_TYPES) },
    title: { type: String, required: true },
    message: { type: String, required: true },
    entityType: { type: String, default: null },
    entityId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });

notificationSchema.plugin(softDeletePlugin);
notificationSchema.plugin(toJSONPlugin);

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;
