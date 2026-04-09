import User from '../models/User.js';
import Organization from '../models/Organization.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import AppError from '../utils/AppError.js';
import { hashPassword, comparePassword } from '../utils/hashUtils.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, generateOTP, hashToken, generateRandomToken } from '../utils/tokenUtils.js';
import { sendVerificationEmail, sendPasswordResetEmail } from './mail.service.js';
import { createLog } from './activityLog.service.js';
import { ROLES, ORG_STATUS, ACTIVITY_ACTIONS } from '../utils/constants.js';
import config from '../config/index.js';

const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

export const signup = async (data, req) => {
  const { name, email, password, role, organizationName, organizationId } = data;

  const existingUser = await User.findOne({ email });
  if (existingUser) throw new AppError('Email already in use', 409, 'CONFLICT');

  const hashedPassword = await hashPassword(password);
  let orgId = organizationId;

  if (role === ROLES.ORG) {
    // Create free plan if doesn't exist
    let freePlan = await SubscriptionPlan.findOne({ code: 'FREE' });
    if (!freePlan) {
      freePlan = await SubscriptionPlan.create({
        name: 'Free', code: 'FREE', price: 0,
        limits: { maxProjects: 3, maxTestersPerOrg: 5, maxTestCasesPerProject: 50, maxTestRunsPerProject: 10, maxSuitesPerProject: 5 },
        features: [], trialDays: 14,
      });
    }

    const org = await Organization.create({
      name: organizationName,
      slug: slugify(organizationName) + '-' + Date.now().toString(36),
      ownerId: '000000000000000000000000', // temp, updated below
      email,
      subscriptionPlanId: freePlan._id,
      status: ORG_STATUS.PENDING,
    });
    orgId = org._id;

    const user = await User.create({ name, email, password: hashedPassword, role, organizationId: orgId });
    await Organization.findByIdAndUpdate(orgId, { ownerId: user._id });

    const otp = generateOTP();
    const hashedOtp = hashToken(otp);
    await User.findByIdAndUpdate(user._id, {
      emailVerificationToken: hashedOtp,
      emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000),
    });

    await sendVerificationEmail(email, otp);
    await createLog({ organizationId: orgId, userId: user._id, action: ACTIVITY_ACTIONS.USER_SIGNUP, entityType: 'USER', entityId: user._id, description: `Organization "${organizationName}" registered`, req });

    return { userId: user._id, email: user.email };
  }

  // TESTER signup
  const org = await Organization.findById(orgId);
  if (!org || org.status !== ORG_STATUS.ACTIVE) throw new AppError('Invalid or inactive organization', 400, 'VALIDATION_ERROR');

  const plan = await SubscriptionPlan.findById(org.subscriptionPlanId);
  if (plan) {
    const testerCount = await User.countDocuments({ organizationId: orgId, role: ROLES.TESTER });
    if (testerCount >= plan.limits.maxTestersPerOrg) throw new AppError('Organization tester limit reached', 403, 'LIMIT_EXCEEDED');
  }

  const user = await User.create({ name, email, password: hashedPassword, role, organizationId: orgId });
  const otp = generateOTP();
  await User.findByIdAndUpdate(user._id, {
    emailVerificationToken: hashToken(otp),
    emailVerificationExpires: new Date(Date.now() + 15 * 60 * 1000),
  });

  await sendVerificationEmail(email, otp);
  await createLog({ organizationId: orgId, userId: user._id, action: ACTIVITY_ACTIONS.USER_SIGNUP, entityType: 'USER', entityId: user._id, req });

  return { userId: user._id, email: user.email };
};

export const verifyEmail = async (data, req) => {
  const user = await User.findOne({ email: data.email }).select('+emailVerificationToken +emailVerificationExpires');
  if (!user) throw new AppError('User not found', 404, 'RESOURCE_NOT_FOUND');
  if (user.isEmailVerified) throw new AppError('Email already verified', 400, 'VALIDATION_ERROR');

  const hashed = hashToken(data.token);
  if (user.emailVerificationToken !== hashed) throw new AppError('Invalid verification code', 400, 'VALIDATION_ERROR');
  if (user.emailVerificationExpires < new Date()) throw new AppError('Verification code expired', 400, 'VALIDATION_ERROR');

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  if (user.role === ROLES.ORG) {
    await Organization.findByIdAndUpdate(user.organizationId, { status: ORG_STATUS.ACTIVE });
  }

  await createLog({ organizationId: user.organizationId, userId: user._id, action: ACTIVITY_ACTIONS.EMAIL_VERIFIED, entityType: 'USER', entityId: user._id, req });
};

export const login = async (data, req) => {
  console.log('Login attempt for email:', data.email);
  const user = await User.findOne({ email: data.email }).select('+password +failedLoginAttempts +lockUntil');
  if (!user) throw new AppError('Invalid credentials', 401, 'UNAUTHENTICATED');
  if (!user.isEmailVerified) throw new AppError('Please verify your email first', 403, 'FORBIDDEN');
  if (user.isDeleted) throw new AppError('Account deactivated', 403, 'FORBIDDEN');
  if (!user.isActive) throw new AppError('Account suspended', 403, 'FORBIDDEN');

  if (user.lockUntil && user.lockUntil > new Date()) {
    throw new AppError('Account locked. Try again later', 423, 'FORBIDDEN');
  }

  const isMatch = await comparePassword(data.password, user.password);
  if (!isMatch) {
    const attempts = (user.failedLoginAttempts || 0) + 1;
    const update = { failedLoginAttempts: attempts };
    if (attempts >= 5) update.lockUntil = new Date(Date.now() + 30 * 60 * 1000);
    await User.findByIdAndUpdate(user._id, update);
    throw new AppError('Invalid credentials', 401, 'UNAUTHENTICATED');
  }

  const tokenPayload = { userId: user._id, email: user.email, role: user.role, organizationId: user.organizationId };
  const accessToken = generateAccessToken(tokenPayload);
  const refreshToken = generateRefreshToken({ userId: user._id });

  await User.findByIdAndUpdate(user._id, {
    failedLoginAttempts: 0, lockUntil: null, lastLoginAt: new Date(),
    refreshToken: hashToken(refreshToken),
  });

  await createLog({ organizationId: user.organizationId, userId: user._id, action: ACTIVITY_ACTIONS.USER_LOGIN, entityType: 'USER', entityId: user._id, req });

  return {
    user: { id: user._id, name: user.name, email: user.email, role: user.role, organizationId: user.organizationId },
    accessToken,
    refreshToken,
  };
};

export const refreshTokenService = async (data) => {
  const decoded = verifyRefreshToken(data.refreshToken);
  const user = await User.findById(decoded.userId).select('+refreshToken');
  if (!user) throw new AppError('Invalid refresh token', 401, 'UNAUTHENTICATED');

  const storedHash = user.refreshToken;
  if (!storedHash || storedHash !== hashToken(data.refreshToken)) {
    await User.findByIdAndUpdate(user._id, { refreshToken: null });
    throw new AppError('Invalid refresh token', 401, 'UNAUTHENTICATED');
  }

  const tokenPayload = { userId: user._id, email: user.email, role: user.role, organizationId: user.organizationId };
  const newAccessToken = generateAccessToken(tokenPayload);
  const newRefreshToken = generateRefreshToken({ userId: user._id });

  await User.findByIdAndUpdate(user._id, { refreshToken: hashToken(newRefreshToken) });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
};

export const logout = async (userId, data) => {
  await User.findByIdAndUpdate(userId, { refreshToken: null });
};

export const forgotPassword = async (data, req) => {
  const user = await User.findOne({ email: data.email });
  if (!user) return; // Always return success to prevent enumeration

  const resetToken = generateRandomToken();
  await User.findByIdAndUpdate(user._id, {
    passwordResetToken: hashToken(resetToken),
    passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
  });

  const resetUrl = `${config.frontendUrl}/reset-password?token=${resetToken}&email=${user.email}`;
  await sendPasswordResetEmail(user.email, resetUrl);

  await createLog({ organizationId: user.organizationId, userId: user._id, action: ACTIVITY_ACTIONS.PASSWORD_RESET_REQUESTED, entityType: 'USER', entityId: user._id, req });
};

export const resetPassword = async (data, req) => {
  const user = await User.findOne({ email: data.email }).select('+passwordResetToken +passwordResetExpires +password');
  if (!user) throw new AppError('Invalid reset request', 400, 'VALIDATION_ERROR');

  const hashedToken = hashToken(data.token);
  if (user.passwordResetToken !== hashedToken) throw new AppError('Invalid reset token', 400, 'VALIDATION_ERROR');
  if (user.passwordResetExpires < new Date()) throw new AppError('Reset token expired', 400, 'VALIDATION_ERROR');

  user.password = await hashPassword(data.newPassword);
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.refreshToken = undefined;
  await user.save();

  await createLog({ organizationId: user.organizationId, userId: user._id, action: ACTIVITY_ACTIONS.PASSWORD_RESET_COMPLETED, entityType: 'USER', entityId: user._id, req });
};
