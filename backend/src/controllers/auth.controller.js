import catchAsync from '../utils/catchAsync.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/auth.service.js';

export const signup = catchAsync(async (req, res) => {
  const result = await authService.signup(req.body, req);
  sendSuccess(res, 201, 'Account created. Please verify your email.', result);
});

export const verifyEmail = catchAsync(async (req, res) => {
  await authService.verifyEmail(req.body, req);
  sendSuccess(res, 200, 'Email verified successfully. You can now login.');
});

export const login = catchAsync(async (req, res) => {
  const result = await authService.login(req.body, req);
  sendSuccess(res, 200, 'Login successful', result);
});

export const refreshToken = catchAsync(async (req, res) => {
  const result = await authService.refreshTokenService(req.body);
  sendSuccess(res, 200, 'Token refreshed', result);
});

export const logout = catchAsync(async (req, res) => {
  await authService.logout(req.user._id, req.body);
  sendSuccess(res, 200, 'Logged out successfully');
});

export const forgotPassword = catchAsync(async (req, res) => {
  await authService.forgotPassword(req.body, req);
  sendSuccess(res, 200, 'If an account exists with that email, a reset link has been sent.');
});

export const resetPassword = catchAsync(async (req, res) => {
  await authService.resetPassword(req.body, req);
  sendSuccess(res, 200, 'Password reset successfully. Please login with your new password.');
});
