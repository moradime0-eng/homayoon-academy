import { body, param, query } from 'express-validator';

export const listMerchantsValidator = [
  query('q').optional().isString().trim().isLength({ max: 100 }),
  query('code').optional().isString().trim(),
  query('status').optional().isIn(['pending','kyc_pending','active','suspended','rejected','archived']),
  query('riskLevel').optional().isIn(['low','medium','high','critical']),
  query('tags').optional().isArray(),
  query('createdBy').optional().isString(),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('page').optional().toInt().isInt({ min: 1 }),
  query('pageSize').optional().toInt().isInt({ min: 1, max: 100 }),
  query('sortBy').optional().isString(),
  query('sortDir').optional().isIn(['asc','desc']),
];

export const createMerchantValidator = [
  body('businessName').isString().trim().notEmpty().withMessage('نام کسب و کار الزامی است.'),
  body('legalName').isString().trim().notEmpty().isLength({ max: 180 }).withMessage('نام حقوقی الزامی است.'),
  body('ownerFullName').isString().trim().notEmpty().isLength({ max: 120 }).withMessage('نام مالک الزامی است.'),
  body('nationalId').isString().trim().matches(/^\d{10,11}$/).withMessage('شناسه ملی باید ۱۰ یا ۱۱ رقم باشد.'),
  body('registrationNumber').isString().trim().notEmpty().withMessage('شماره ثبت الزامی است.'),
  body('economicCode').optional().isString().trim(),
  body('contactPerson').isString().trim().notEmpty().withMessage('نام مسئول الزامی است.'),
  body('mobile').isString().trim().matches(/^09\d{9}$/).withMessage('شماره موبایل باید با ۰۹ شروع و ۱۱ رقم باشد.'),
  body('email').isEmail().normalizeEmail().withMessage('ایمیل معتبر نیست.'),
  body('website').optional({ values: 'falsy' }).isURL({ require_protocol: true }).withMessage('آدرس وب‌سایت باید با http یا https شروع شود.'),
  body('description').optional().isString().trim(),
  body('riskLevel').optional().isIn(['low','medium','high','critical']),
  body('tags').optional().isArray(),
];

export const updateMerchantValidator = [
  param('id').isString().notEmpty(),
  body('businessName').optional().isString().trim().notEmpty(),
  body('legalName').optional().isString().trim().notEmpty(),
  body('ownerFullName').optional().isString().trim().notEmpty().isLength({ max: 120 }),
  body('nationalId').optional().isString().trim().matches(/^\d{10,11}$/),
  body('registrationNumber').optional().isString().trim().notEmpty(),
  body('economicCode').optional().isString().trim(),
  body('contactPerson').optional().isString().trim().notEmpty(),
  body('mobile').optional().isString().trim().matches(/^09\d{9}$/),
  body('email').optional().isEmail().normalizeEmail(),
  body('website').optional({ values: 'falsy' }).isURL({ require_protocol: true }),
  body('description').optional().isString().trim(),
  body('riskLevel').optional().isIn(['low','medium','high','critical']),
  body('tags').optional().isArray(),
  body('defaultGatewayId').optional({ values: 'falsy' }).isString().trim(),
  body('defaultTerminalId').optional({ values: 'falsy' }).isString().trim(),
];

export const statusPatchValidator = [
  param('id').isString().notEmpty(),
  body('status').isIn(['pending','kyc_pending','active','suspended','rejected','archived']),
  body('reason').optional().isString().trim(),
];

export const notesValidators = {
  list: [param('id').isString().notEmpty()],
  create: [param('id').isString().notEmpty(), body('title').isString().trim().notEmpty(), body('content').isString().trim().notEmpty()],
  update: [param('id').isString().notEmpty(), param('noteId').isString().notEmpty(), body('title').optional().isString().trim(), body('content').optional().isString().trim()],
  remove: [param('id').isString().notEmpty(), param('noteId').isString().notEmpty()],
};