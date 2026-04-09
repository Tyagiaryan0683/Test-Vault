import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';
import { ORG_STATUS, SUBSCRIPTION_STATUS } from '../utils/constants.js';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    logo: { type: String, default: null },
    website: { type: String, default: null },
    subscriptionPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
    subscriptionStatus: { type: String, enum: Object.values(SUBSCRIPTION_STATUS), default: SUBSCRIPTION_STATUS.TRIAL },
    subscriptionExpiresAt: { type: Date, default: null },
    status: { type: String, enum: Object.values(ORG_STATUS), default: ORG_STATUS.PENDING, index: true },
    settings: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

organizationSchema.plugin(softDeletePlugin);
organizationSchema.plugin(toJSONPlugin);

const Organization = mongoose.model('Organization', organizationSchema);
export default Organization;
