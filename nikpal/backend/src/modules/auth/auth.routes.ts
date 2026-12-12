import { Router } from 'express';
import { asyncHandler } from '../../shared/async-handler';
import { validateRequest } from '../../shared/validation';
import { authController } from './auth.controller';
import { authGuard } from './auth.middleware';
import { changePasswordValidator, forgotPasswordValidator, loginValidator, resetPasswordValidator } from './auth.validators';
import { bootstrapController } from './bootstrap.controller';
import { initialSetupValidator } from './bootstrap.validators';
import { merchantRegisterValidator } from './merchant-register.validators';

export const authRouter = Router();

authRouter.get('/setup/status', asyncHandler((req, res) => bootstrapController.status(req, res)));
authRouter.post('/setup', initialSetupValidator, validateRequest, asyncHandler((req, res) => bootstrapController.create(req, res)));
authRouter.post('/login', loginValidator, validateRequest, asyncHandler((req, res) => authController.login(req, res)));
authRouter.post('/logout', authGuard, asyncHandler((req, res) => authController.logout(req, res)));
authRouter.post('/refresh', asyncHandler((req, res) => authController.refresh(req, res)));
authRouter.post('/change-password', authGuard, changePasswordValidator, validateRequest, asyncHandler((req, res) => authController.changePassword(req, res)));
authRouter.post('/forgot-password', forgotPasswordValidator, validateRequest, asyncHandler((req, res) => authController.forgotPassword(req, res)));
authRouter.post('/reset-password', resetPasswordValidator, validateRequest, asyncHandler((req, res) => authController.resetPassword(req, res)));
authRouter.get('/me', authGuard, asyncHandler((req, res) => authController.me(req, res)));
authRouter.post('/merchant-register', merchantRegisterValidator, validateRequest, asyncHandler((req, res) => authController.merchantRegister(req, res)));
