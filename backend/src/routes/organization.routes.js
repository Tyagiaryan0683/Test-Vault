import { Router } from 'express';
import auth from '../middlewares/auth.middleware.js';
import roleCheck from '../middlewares/role.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import * as orgCtrl from '../controllers/organization.controller.js';
import { updateOrgSchema, inviteTesterSchema } from '../validators/core.validator.js';

const router = Router();

router.get('/me', auth, roleCheck('ORG'), orgCtrl.getMyOrg);
router.put('/me', auth, roleCheck('ORG'), validate(updateOrgSchema), orgCtrl.updateMyOrg);
router.get('/me/testers', auth, roleCheck('ORG'), orgCtrl.getTesters);
router.post('/me/testers/invite', auth, roleCheck('ORG'), validate(inviteTesterSchema), orgCtrl.inviteTester);
router.patch('/me/testers/:testerId/status', auth, roleCheck('ORG'), orgCtrl.toggleTesterStatus);
router.delete('/me/testers/:testerId', auth, roleCheck('ORG'), orgCtrl.removeTester);

export default router;
