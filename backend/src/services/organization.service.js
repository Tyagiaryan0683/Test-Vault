import Organization from '../models/Organization.js';
import User from '../models/User.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import AppError from '../utils/AppError.js';
import { hashPassword } from '../utils/hashUtils.js';
import { sendTesterInviteEmail } from './mail.service.js';
import { createLog } from './activityLog.service.js';
import { ROLES, ACTIVITY_ACTIONS } from '../utils/constants.js';
import { generateRandomToken } from '../utils/tokenUtils.js';

export const getMyOrg = async (orgId) => {
  const org = await Organization.findById(orgId).populate('subscriptionPlanId');
  if (!org) throw new AppError('Organization not found', 404, 'RESOURCE_NOT_FOUND');
  return org;
};

export const updateMyOrg = async (orgId, data, req) => {
  const org = await Organization.findByIdAndUpdate(orgId, data, { new: true, runValidators: true });
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.ORG_UPDATED, entityType: 'ORGANIZATION', entityId: orgId, req });
  return org;
};

export const getTesters = async (orgId, query) => {
  const { page = 1, limit = 20, search } = query;
  const filter = { organizationId: orgId, role: ROLES.TESTER };
  if (search) filter.name = { $regex: search, $options: 'i' };

  const [testers, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  return { testers, total, page: +page, limit: +limit };
};

export const inviteTester = async (orgId, data, req) => {
  const existing = await User.findOne({ email: data.email });
  if (existing) throw new AppError('Email already in use', 409, 'CONFLICT');

  const plan = await SubscriptionPlan.findById((await Organization.findById(orgId)).subscriptionPlanId);
  if (plan) {
    const count = await User.countDocuments({ organizationId: orgId, role: ROLES.TESTER });
    if (count >= plan.limits.maxTestersPerOrg) throw new AppError('Tester limit reached. Upgrade your plan.', 403, 'LIMIT_EXCEEDED');
  }

  const tempPassword = generateRandomToken().slice(0, 12);
  const user = await User.create({
    name: data.name, email: data.email, password: await hashPassword(tempPassword),
    role: ROLES.TESTER, organizationId: orgId, isEmailVerified: true, isActive: true,
  });

  const org = await Organization.findById(orgId);
  await sendTesterInviteEmail(data.email, org.name, tempPassword);
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTER_INVITED, entityType: 'USER', entityId: user._id, req });

  return user;
};

export const toggleTesterStatus = async (orgId, testerId, data, req) => {
  const tester = await User.findOne({ _id: testerId, organizationId: orgId, role: ROLES.TESTER });
  if (!tester) throw new AppError('Tester not found', 404, 'RESOURCE_NOT_FOUND');

  tester.isActive = data.isActive;
  await tester.save();
  return tester;
};

export const removeTester = async (orgId, testerId, req) => {
  const tester = await User.findOne({ _id: testerId, organizationId: orgId, role: ROLES.TESTER });
  if (!tester) throw new AppError('Tester not found', 404, 'RESOURCE_NOT_FOUND');

  await User.softDelete(testerId, req.user._id);
  await createLog({ organizationId: orgId, userId: req.user._id, action: ACTIVITY_ACTIONS.TESTER_REMOVED, entityType: 'USER', entityId: testerId, req });
};
