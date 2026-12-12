import { body } from 'express-validator';
import { passwordPolicyMessage, validatePasswordPolicy } from '../security/password-policy';

export const loginValidator = [
  body('identifier').isString().trim().isLength({ min: 3 }).withMessage('شناسه ورود معتبر نیست.'),
  body('password').isString().notEmpty().withMessage('رمز عبور الزامی است.'),
  body('totpCode').optional().isString().isLength({ min: 6, max: 8 }).withMessage('کد امنیتی معتبر نیست.'),
];

export const changePasswordValidator = [
  body('currentPassword').isString().notEmpty().withMessage('رمز عبور فعلی الزامی است.'),
  body('newPassword').custom(validatePasswordPolicy).withMessage(passwordPolicyMessage),
];

export const forgotPasswordValidator = [
  body('identifier').isString().trim().isLength({ min: 3 }).withMessage('شناسه کاربری معتبر نیست.'),
];

export const resetPasswordValidator = [
  body('identifier').isString().trim().isLength({ min: 3 }).withMessage('شناسه کاربری معتبر نیست.'),
  body('token').isString().isLength({ min: 32 }).withMessage('توکن بازیابی معتبر نیست.'),
  body('newPassword').custom(validatePasswordPolicy).withMessage(passwordPolicyMessage),
];
