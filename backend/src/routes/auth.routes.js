import { Router } from 'express';
import * as authCtrl from '../controllers/auth.controller.js';
import auth from '../middlewares/auth.middleware.js';
import validate from '../middlewares/validate.middleware.js';
import { signupSchema, loginSchema, verifyEmailSchema, refreshTokenSchema, logoutSchema, forgotPasswordSchema, resetPasswordSchema } from '../validators/auth.validator.js';

const router = Router();

router.post('/signup', validate(signupSchema), authCtrl.signup);
router.post('/verify-email', validate(verifyEmailSchema), authCtrl.verifyEmail);
router.post('/login', validate(loginSchema), authCtrl.login);
router.post('/refresh-token', validate(refreshTokenSchema), authCtrl.refreshToken);
router.post('/logout', auth, validate(logoutSchema), authCtrl.logout);
router.post('/forgot-password', validate(forgotPasswordSchema), authCtrl.forgotPassword);
router.post('/reset-password', validate(resetPasswordSchema), authCtrl.resetPassword);

export default router;
