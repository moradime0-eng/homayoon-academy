import { Router } from 'express';
import {
  // Applicant endpoints
  getMyApplication,
  updatePersonalInfo,
  uploadProfilePhoto,
  updateExpertise,
  addEducation,
  updateEducation,
  deleteEducation,
  addProfessionalExperience,
  updateProfessionalExperience,
  deleteProfessionalExperience,
  addActivity,
  updateActivity,
  deleteActivity,
  uploadSupportingDocument,
  deleteSupportingDocument,
  submitApplication,
  resubmitApplication,

  // Admin endpoints
  getApplicationsForAdmin,
  getApplicationStats,
  getApplicationById,
  approveApplication,
  rejectApplication,
  requestCorrections,
  deleteApplication,

  // Utility
  validateNationalId,
} from '../controllers/instructorApplicationController';
import { authenticate } from '../middlewares/auth';
import { adminOnly } from '../middlewares/authorize';
import { validate } from '../middlewares/validate';
import { body, param, query } from 'express-validator';

const router = Router();

// ==================== Validation Middleware ====================

const personalInfoValidator = [
  body('fullName').optional({ checkFalsy: true, nullable: true }).isString().trim().isLength({ min: 3, max: 100 }).withMessage('نام باید بین ۳ تا ۱۰۰ کاراکتر باشد'),
  body('nationalId').optional({ checkFalsy: true, nullable: true }).isString().trim().isLength({ min: 10, max: 10 }).withMessage('کد ملی باید ۱۰ رقم باشد'),
  body('dateOfBirth').optional({ checkFalsy: true, nullable: true }).isISO8601().withMessage('تاریخ تولد معتبر نیست'),
  body('gender').optional({ checkFalsy: true, nullable: true }).isIn(['male', 'female', 'other']).withMessage('جنسیت نامعتبر است'),
];

const expertiseValidator = [
  body('expertise').isArray().withMessage('تخصص‌ها باید یک آرایه باشند'),
  body('expertise.*').isString().trim().isLength({ min: 1, max: 100 }).withMessage('هر تخصص باید بین ۱ تا ۱۰۰ کاراکتر باشد'),
];

const educationValidator = [
  body('institution').isString().trim().isLength({ min: 1, max: 200 }).withMessage('نام موسسه الزامی است'),
  body('degree').isString().trim().isLength({ min: 1, max: 100 }).withMessage('مدرک الزامی است'),
  body('fieldOfStudy').isString().trim().isLength({ min: 1, max: 150 }).withMessage('رشته تحصیلی الزامی است'),
  body('startDate').isISO8601().withMessage('تاریخ شروع معتبر نیست'),
  body('endDate').optional({ checkFalsy: true, nullable: true }).isISO8601().withMessage('تاریخ پایان معتبر نیست'),
  body('isCurrent').optional().isBoolean().withMessage('isCurrent باید boolean باشد'),
  body('description').optional({ checkFalsy: true, nullable: true }).isString().trim().isLength({ max: 1000 }).withMessage('توضیحات حداکثر ۱۰۰۰ کاراکتر'),
];

const professionalExperienceValidator = [
  body('organization').isString().trim().isLength({ min: 1, max: 200 }).withMessage('نام سازمان الزامی است'),
  body('position').isString().trim().isLength({ min: 1, max: 150 }).withMessage('سمت شغلی الزامی است'),
  body('startDate').isISO8601().withMessage('تاریخ شروع معتبر نیست'),
  body('endDate').optional({ checkFalsy: true, nullable: true }).isISO8601().withMessage('تاریخ پایان معتبر نیست'),
  body('isCurrent').optional().isBoolean().withMessage('isCurrent باید boolean باشد'),
  body('description').optional({ checkFalsy: true, nullable: true }).isString().trim().isLength({ max: 1000 }).withMessage('توضیحات حداکثر ۱۰۰۰ کاراکتر'),
];

const activityValidator = [
  body('title').isString().trim().isLength({ min: 1, max: 200 }).withMessage('عنوان الزامی است'),
  body('description').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('توضیحات الزامی است'),
  body('type').isIn(['teaching', 'research', 'project', 'publication', 'professional', 'educational', 'other']).withMessage('نوع فعالیت نامعتبر است'),
  body('startDate').optional({ checkFalsy: true, nullable: true }).isISO8601().withMessage('تاریخ شروع معتبر نیست'),
  body('endDate').optional({ checkFalsy: true, nullable: true }).isISO8601().withMessage('تاریخ پایان معتبر نیست'),
  body('isCurrent').optional().isBoolean().withMessage('isCurrent باید boolean باشد'),
];

const adminActionValidator = [
  body('reason').optional().isString().trim().isLength({ min: 1, max: 2000 }).withMessage('دلیل باید بین ۱ تا ۲۰۰۰ کاراکتر باشد'),
  body('feedback').optional().isString().trim().isLength({ min: 1, max: 2000 }).withMessage('بازخورد باید بین ۱ تا ۲۰۰۰ کاراکتر باشد'),
];

const objectIdParamValidator = [
  param('id').isMongoId().withMessage('شناسه نامعتبر است'),
  param('entryId').optional().isMongoId().withMessage('شناسه مورد نامعتبر است'),
  param('documentId').optional().isMongoId().withMessage('شناسه مدرک نامعتبر است'),
];

const adminListQueryValidator = [
  query('status').optional().isIn(['NOT_APPLIED', 'DRAFT', 'PENDING_REVIEW', 'APPROVED', 'REJECTED', 'REQUIRES_CORRECTION']).withMessage('وضعیت نامعتبر است'),
  query('search').optional().isString().trim().isLength({ max: 100 }).withMessage('جستجو حداکثر ۱۰۰ کاراکتر'),
  query('page').optional().isInt({ min: 1 }).withMessage('صفحه باید عدد مثبت باشد'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('محدودیت باید بین ۱ تا ۱۰۰ باشد'),
  query('sortBy').optional().isIn(['createdAt', 'updatedAt', 'submittedAt', 'fullName', 'email']).withMessage('فیلد مرتب‌سازی نامعتبر است'),
  query('sortOrder').optional().isIn(['asc', 'desc']).withMessage('جهت مرتب‌سازی نامعتبر است'),
];

const nationalIdValidator = [
  body('nationalId').isString().trim().notEmpty().withMessage('کد ملی الزامی است'),
];

// ==================== Applicant Routes (Authenticated) ====================

// All applicant routes require authentication
router.use(authenticate);

// Get my application
router.get('/me', getMyApplication);

// Personal info
router.put('/me/personal-info', validate(personalInfoValidator), updatePersonalInfo);

// Profile photo
router.post('/me/profile-photo', uploadProfilePhoto);

// Expertise
router.put('/me/expertise', validate(expertiseValidator), updateExpertise);

// Education
router.post('/me/education', validate(educationValidator), addEducation);
router.put('/me/education/:entryId', validate([...objectIdParamValidator, ...educationValidator]), updateEducation);
router.delete('/me/education/:entryId', validate(objectIdParamValidator), deleteEducation);

// Professional experience
router.post('/me/professional-experience', validate(professionalExperienceValidator), addProfessionalExperience);
router.put('/me/professional-experience/:entryId', validate([...objectIdParamValidator, ...professionalExperienceValidator]), updateProfessionalExperience);
router.delete('/me/professional-experience/:entryId', validate(objectIdParamValidator), deleteProfessionalExperience);

// Activities
router.post('/me/activities', validate(activityValidator), addActivity);
router.put('/me/activities/:entryId', validate([...objectIdParamValidator, ...activityValidator]), updateActivity);
router.delete('/me/activities/:entryId', validate(objectIdParamValidator), deleteActivity);

// Supporting documents
router.post('/me/supporting-documents', uploadSupportingDocument);
router.delete('/me/supporting-documents/:documentId', validate(objectIdParamValidator), deleteSupportingDocument);

// Submit / Resubmit
router.post('/me/submit', submitApplication);
router.post('/me/resubmit', resubmitApplication);

// ==================== Admin Routes (Admin Only) ====================

// All admin routes require admin role
router.use('/admin', authenticate, adminOnly);

// Stats
router.get('/admin/stats', getApplicationStats);

// List with filters
router.get('/admin', validate(adminListQueryValidator), getApplicationsForAdmin);

// Get by ID
router.get('/admin/:id', validate(objectIdParamValidator), getApplicationById);

// Approve
router.post('/admin/:id/approve', validate([...objectIdParamValidator]), approveApplication);

// Reject
router.post('/admin/:id/reject', validate([...objectIdParamValidator, ...adminActionValidator]), rejectApplication);

// Request corrections
router.post('/admin/:id/request-corrections', validate([...objectIdParamValidator, ...adminActionValidator]), requestCorrections);

// Delete
router.delete('/admin/:id', validate(objectIdParamValidator), deleteApplication);

// ==================== Utility Routes (Public) ====================

// Validate national ID
router.post('/validate-national-id', validate(nationalIdValidator), validateNationalId);

export default router;