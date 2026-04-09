import catchAsync from '../utils/catchAsync.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta } from '../utils/apiResponse.js';
import * as orgService from '../services/organization.service.js';

export const getMyOrg = catchAsync(async (req, res) => {
  const org = await orgService.getMyOrg(req.user.organizationId);
  sendSuccess(res, 200, 'Organization details', org);
});

export const updateMyOrg = catchAsync(async (req, res) => {
  const org = await orgService.updateMyOrg(req.user.organizationId, req.body, req);
  sendSuccess(res, 200, 'Organization updated', org);
});

export const getTesters = catchAsync(async (req, res) => {
  const { testers, total, page, limit } = await orgService.getTesters(req.user.organizationId, req.query);
  sendSuccess(res, 200, 'Testers list', testers, buildPaginationMeta(page, limit, total));
});

export const inviteTester = catchAsync(async (req, res) => {
  const tester = await orgService.inviteTester(req.user.organizationId, req.body, req);
  sendSuccess(res, 201, 'Tester invited successfully', tester);
});

export const toggleTesterStatus = catchAsync(async (req, res) => {
  const tester = await orgService.toggleTesterStatus(req.user.organizationId, req.params.testerId, req.body, req);
  sendSuccess(res, 200, 'Tester status updated', tester);
});

export const removeTester = catchAsync(async (req, res) => {
  await orgService.removeTester(req.user.organizationId, req.params.testerId, req);
  sendSuccess(res, 200, 'Tester removed');
});
