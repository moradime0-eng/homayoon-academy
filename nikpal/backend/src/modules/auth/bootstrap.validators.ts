import { body } from 'express-validator';
import { passwordPolicyMessage, validatePasswordPolicy } from '../security/password-policy';

export const initialSetupValidator = [
  body('fullName').isString().trim().isLength({ min: 3, max: 120 }).withMessage('نام کامل معتبر نیست.'),
  body('email').isEmail().normalizeEmail().withMessage('ایمیل معتبر نیست.'),
  body('mobile').isString().trim().isLength({ min: 8, max: 20 }).withMessage('شماره موبایل معتبر نیست.'),
  body('username').isString().trim().isLength({ min: 3, max: 50 }).matches(/^[a-zA-Z0-9_.-]+$/).withMessage('نام کاربری معتبر نیست.'),
  body('password').custom(validatePasswordPolicy).withMessage(passwordPolicyMessage),
  body('passwordConfirmation').isString().notEmpty().withMessage('تکرار رمز عبور الزامی است.'),
];
