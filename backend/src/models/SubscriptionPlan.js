import mongoose from 'mongoose';
import softDeletePlugin from './plugins/softDelete.js';
import toJSONPlugin from './plugins/toJSON.js';

const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    price: { type: Number, required: true, default: 0 },
    currency: { type: String, default: 'USD' },
    limits: {
      maxProjects: { type: Number, required: true, default: 3 },
      maxTestersPerOrg: { type: Number, required: true, default: 5 },
      maxTestCasesPerProject: { type: Number, required: true, default: 100 },
      maxTestRunsPerProject: { type: Number, required: true, default: 10 },
      maxSuitesPerProject: { type: Number, required: true, default: 10 },
    },
    features: [{ type: String }],
    isActive: { type: Boolean, default: true },
    trialDays: { type: Number, default: 14 },
  },
  { timestamps: true }
);

subscriptionPlanSchema.plugin(softDeletePlugin);
subscriptionPlanSchema.plugin(toJSONPlugin);

const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
export default SubscriptionPlan;
