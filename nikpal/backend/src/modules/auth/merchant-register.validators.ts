import { body } from 'express-validator';

export const merchantRegisterValidator = [
  body('businessName')
    .trim()
    .notEmpty().withMessage('نام کسب‌وکار الزامی است.')
    .isLength({ min: 2, max: 200 }).withMessage('نام کسب‌وکار باید بین ۲ تا ۲۰۰ کاراکتر باشد.'),
  body('ownerFullName')
    .trim()
    .notEmpty().withMessage('نام مالک الزامی است.')
    .isLength({ min: 3, max: 150 }).withMessage('نام مالک باید بین ۳ تا ۱۵۰ کاراکتر باشد.'),
  body('nationalId')
    .optional()
    .trim()
    .isLength({ min: 10, max: 11 }).withMessage('کد ملی باید ۱۰ یا ۱۱ رقم باشد.'),
  body('mobile')
    .trim()
    .notEmpty().withMessage('شماره موبایل الزامی است.')
    .matches(/^09\d{9}$/).withMessage('شماره موبایل معتبر نیست (مثال: 09123456789).'),
  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('ایمیل معتبر نیست.'),
  body('username')
    .trim()
    .notEmpty().withMessage('نام کاربری الزامی است.')
    .isLength({ min: 3, max: 50 }).withMessage('نام کاربری باید بین ۳ تا ۵۰ کاراکتر باشد.')
    .matches(/^[a-zA-Z0-9._-]+$/).withMessage('نام کاربری فقط شامل حروف انگلیسی، اعداد و ._- مجاز است.'),
  body('password')
    .notEmpty().withMessage('رمز عبور الزامی است.')
    .isLength({ min: 8 }).withMessage('رمز عبور باید حداقل ۸ کاراکتر باشد.'),
  body('confirmPassword')
    .notEmpty().withMessage('تکرار رمز عبور الزامی است.')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('رمز عبور و تکرار آن مطابقت ندارند.');
      }
      return true;
    }),
];
