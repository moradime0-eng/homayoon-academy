import { Request, Response } from 'express';
import { Types } from 'mongoose';
import InstructorApplication from '../models/InstructorApplication';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { asyncHandler } from '../middlewares/asyncHandler';
import { authenticate } from '../middlewares/auth';
import { adminOnly, instructorOnly } from '../middlewares/authorize';
import InstructorApplicationService, {
  validateIranianNationalId,
} from '../services/instructorApplication.service';
import { uploadImage, uploadDocument } from '../middlewares/upload';
import { UserRole } from '../types';

// ==================== Applicant Endpoints ====================

/**
 * GET /api/v1/instructor-applications/me
 * Get current user's application
 */
export const getMyApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const application = await InstructorApplicationService.getApplicationByUserId(
    req.user._id.toString(),
  );

  if (!application) {
    return ApiResponse.success(res, null, 'هیچ درخواستی یافت نشد');
  }

  return ApiResponse.success(res, application, 'درخواست مدرس دریافت شد');
});

/**
 * PUT /api/v1/instructor-applications/me/personal-info
 * Update personal information
 */
export const updatePersonalInfo = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { fullName, nationalId, dateOfBirth, gender } = req.body;

  const application = await InstructorApplicationService.updatePersonalInfo(
    req.user._id.toString(),
    {
      fullName,
      nationalId,
      dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : undefined,
      gender,
    },
  );

  return ApiResponse.success(res, application, 'اطلاعات شخصی به‌روزرسانی شد');
});

/**
 * POST /api/v1/instructor-applications/me/profile-photo
 * Upload profile photo
 */
export const uploadProfilePhoto = [
  uploadImage.single('profilePhoto'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!req.file) throw ApiError.badRequest('فایل عکس الزامی است');

    const photo = await InstructorApplicationService.uploadProfilePhoto(
      req.user._id.toString(),
      req.file,
    );

    return ApiResponse.success(res, photo, 'عکس پروفایل آپلود شد');
  }),
];

/**
 * PUT /api/v1/instructor-applications/me/expertise
 * Update expertise areas
 */
export const updateExpertise = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { expertise } = req.body;

  if (!Array.isArray(expertise)) {
    throw ApiError.badRequest('تخصص‌ها باید یک آرایه باشند');
  }

  const application = await InstructorApplicationService.updateExpertise(
    req.user._id.toString(),
    expertise,
  );

  return ApiResponse.success(res, application, 'تخصص‌ها به‌روزرسانی شدند');
});

/**
 * POST /api/v1/instructor-applications/me/education
 * Add educational entry
 */
export const addEducation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { institution, degree, fieldOfStudy, startDate, endDate, isCurrent, description } =
    req.body;
  const currentFlag = Boolean(isCurrent);

  const application = await InstructorApplicationService.addEducation(req.user._id.toString(), {
    institution: institution?.trim(),
    degree: degree?.trim(),
    fieldOfStudy: fieldOfStudy?.trim(),
    startDate: new Date(startDate),
    endDate:
      !currentFlag && endDate && typeof endDate === 'string' && endDate.trim()
        ? new Date(endDate)
        : undefined,
    isCurrent: currentFlag,
    description: description?.trim() || undefined,
  });

  return ApiResponse.success(res, application, 'مورد تحصیلی اضافه شد');
});

/**
 * PUT /api/v1/instructor-applications/me/education/:entryId
 * Update educational entry
 */
export const updateEducation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;
  const { institution, degree, fieldOfStudy, startDate, endDate, isCurrent, description } =
    req.body;

  const updateData: any = {};
  if (institution) updateData.institution = institution.trim();
  if (degree) updateData.degree = degree.trim();
  if (fieldOfStudy) updateData.fieldOfStudy = fieldOfStudy.trim();
  if (startDate) updateData.startDate = new Date(startDate);

  if (isCurrent !== undefined) {
    updateData.isCurrent = Boolean(isCurrent);
    if (updateData.isCurrent) {
      updateData.endDate = undefined;
    }
  }

  if (endDate && !updateData.isCurrent && typeof endDate === 'string' && endDate.trim()) {
    updateData.endDate = new Date(endDate);
  }

  if (description !== undefined) {
    updateData.description = description?.trim() || '';
  }

  const application = await InstructorApplicationService.updateEducation(
    req.user._id.toString(),
    entryId,
    updateData,
  );

  return ApiResponse.success(res, application, 'مورد تحصیلی به‌روزرسانی شد');
});

/**
 * DELETE /api/v1/instructor-applications/me/education/:entryId
 * Delete educational entry
 */
export const deleteEducation = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;

  const application = await InstructorApplicationService.deleteEducation(
    req.user._id.toString(),
    entryId,
  );

  return ApiResponse.success(res, application, 'مورد تحصیلی حذف شد');
});

/**
 * POST /api/v1/instructor-applications/me/professional-experience
 * Add professional experience entry
 */
export const addProfessionalExperience = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { organization, position, startDate, endDate, isCurrent, description } = req.body;
  const currentFlag = Boolean(isCurrent);

  const application = await InstructorApplicationService.addProfessionalExperience(
    req.user._id.toString(),
    {
      organization: organization?.trim(),
      position: position?.trim(),
      startDate: new Date(startDate),
      endDate:
        !currentFlag && endDate && typeof endDate === 'string' && endDate.trim()
          ? new Date(endDate)
          : undefined,
      isCurrent: currentFlag,
      description: description?.trim() || undefined,
    },
  );

  return ApiResponse.success(res, application, 'مورد شغلی اضافه شد');
});

/**
 * PUT /api/v1/instructor-applications/me/professional-experience/:entryId
 * Update professional experience entry
 */
export const updateProfessionalExperience = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;
  const { organization, position, startDate, endDate, isCurrent, description } = req.body;

  const updateData: any = {};
  if (organization) updateData.organization = organization.trim();
  if (position) updateData.position = position.trim();
  if (startDate) updateData.startDate = new Date(startDate);

  if (isCurrent !== undefined) {
    updateData.isCurrent = Boolean(isCurrent);
    if (updateData.isCurrent) {
      updateData.endDate = undefined;
    }
  }

  if (endDate && !updateData.isCurrent && typeof endDate === 'string' && endDate.trim()) {
    updateData.endDate = new Date(endDate);
  }

  if (description !== undefined) {
    updateData.description = description?.trim() || '';
  }

  const application = await InstructorApplicationService.updateProfessionalExperience(
    req.user._id.toString(),
    entryId,
    updateData,
  );

  return ApiResponse.success(res, application, 'مورد شغلی به‌روزرسانی شد');
});

/**
 * DELETE /api/v1/instructor-applications/me/professional-experience/:entryId
 * Delete professional experience entry
 */
export const deleteProfessionalExperience = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;

  const application = await InstructorApplicationService.deleteProfessionalExperience(
    req.user._id.toString(),
    entryId,
  );

  return ApiResponse.success(res, application, 'مورد شغلی حذف شد');
});

/**
 * POST /api/v1/instructor-applications/me/activities
 * Add activity entry
 */
export const addActivity = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { title, description, type, startDate, endDate, isCurrent } = req.body;
  const currentFlag = Boolean(isCurrent);

  const application = await InstructorApplicationService.addActivity(req.user._id.toString(), {
    title: title?.trim(),
    description: description?.trim(),
    type,
    startDate:
      startDate && typeof startDate === 'string' && startDate.trim()
        ? new Date(startDate)
        : undefined,
    endDate:
      !currentFlag && endDate && typeof endDate === 'string' && endDate.trim()
        ? new Date(endDate)
        : undefined,
    isCurrent: currentFlag,
  });

  return ApiResponse.success(res, application, 'فعالیت اضافه شد');
});

/**
 * PUT /api/v1/instructor-applications/me/activities/:entryId
 * Update activity entry
 */
export const updateActivity = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;
  const { title, description, type, startDate, endDate, isCurrent } = req.body;

  const updateData: any = {};
  if (title) updateData.title = title.trim();
  if (description) updateData.description = description.trim();
  if (type) updateData.type = type;

  if (startDate && typeof startDate === 'string' && startDate.trim()) {
    updateData.startDate = new Date(startDate);
  }

  if (isCurrent !== undefined) {
    updateData.isCurrent = Boolean(isCurrent);
    if (updateData.isCurrent) {
      updateData.endDate = undefined;
    }
  }

  if (endDate && !updateData.isCurrent && typeof endDate === 'string' && endDate.trim()) {
    updateData.endDate = new Date(endDate);
  }

  const application = await InstructorApplicationService.updateActivity(
    req.user._id.toString(),
    entryId,
    updateData,
  );

  return ApiResponse.success(res, application, 'فعالیت به‌روزرسانی شد');
});

/**
 * DELETE /api/v1/instructor-applications/me/activities/:entryId
 * Delete activity entry
 */
export const deleteActivity = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { entryId } = req.params;

  const application = await InstructorApplicationService.deleteActivity(
    req.user._id.toString(),
    entryId,
  );

  return ApiResponse.success(res, application, 'فعالیت حذف شد');
});

/**
 * POST /api/v1/instructor-applications/me/supporting-documents
 * Upload supporting document
 */
export const uploadSupportingDocument = [
  uploadDocument.single('document'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!req.file) throw ApiError.badRequest('فایل مدرک الزامی است');

    const doc = await InstructorApplicationService.uploadSupportingDocument(
      req.user._id.toString(),
      req.file,
    );

    return ApiResponse.success(res, doc, 'مدرک پشتیبانی آپلود شد');
  }),
];

/**
 * DELETE /api/v1/instructor-applications/me/supporting-documents/:documentId
 * Delete supporting document
 */
export const deleteSupportingDocument = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { documentId } = req.params;

  const application = await InstructorApplicationService.deleteSupportingDocument(
    req.user._id.toString(),
    documentId,
  );

  return ApiResponse.success(res, application, 'مدرک پشتیبانی حذف شد');
});

/**
 * POST /api/v1/instructor-applications/me/submit
 * Submit application for review
 */
export const submitApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const application = await InstructorApplicationService.submitApplication(req.user._id.toString());

  return ApiResponse.success(
    res,
    application,
    'درخواست شما با موفقیت ارسال شد و در صف بررسی قرار گرفت',
  );
});

/**
 * POST /api/v1/instructor-applications/me/resubmit
 * Resubmit application after correction/rejection
 */
export const resubmitApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const application = await InstructorApplicationService.resubmitApplication(
    req.user._id.toString(),
  );

  return ApiResponse.success(
    res,
    application,
    'درخواست شما مجدداً ارسال شد و در صف بررسی قرار گرفت',
  );
});

// ==================== Admin Endpoints ====================

/**
 * GET /api/v1/admin/instructor-applications
 * Get all applications with filters (admin only)
 */
export const getApplicationsForAdmin = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const {
    status,
    search,
    page = '1',
    limit = '20',
    sortBy = 'createdAt',
    sortOrder = 'desc',
  } = req.query;

  const result = await InstructorApplicationService.getApplicationsForAdmin({
    status: status as any,
    search: search as string,
    page: parseInt(page as string, 10),
    limit: parseInt(limit as string, 10),
    sortBy: sortBy as string,
    sortOrder: sortOrder as 'asc' | 'desc',
  });

  return ApiResponse.success(res, result, 'لیست درخواست‌های مدرس دریافت شد');
});

/**
 * GET /api/v1/admin/instructor-applications/stats
 * Get application statistics (admin only)
 */
export const getApplicationStats = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const stats = await InstructorApplicationService.getApplicationStats();

  return ApiResponse.success(res, stats, 'آمار درخواست‌های مدرس دریافت شد');
});

/**
 * GET /api/v1/admin/instructor-applications/:id
 * Get application details (admin only)
 */
export const getApplicationById = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('شناسه درخواست نامعتبر است');
  }

  const application = await InstructorApplicationService.getApplicationById(id, true);

  if (!application) {
    throw ApiError.notFound('درخواست یافت نشد');
  }

  return ApiResponse.success(res, application, 'جزئیات درخواست دریافت شد');
});

/**
 * POST /api/v1/admin/instructor-applications/:id/approve
 * Approve application (admin only)
 */
export const approveApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('شناسه درخواست نامعتبر است');
  }

  const application = await InstructorApplicationService.approveApplication(
    id,
    req.user._id.toString(),
    req.user.fullName,
  );

  return ApiResponse.success(res, application, 'درخواست مدرس تایید شد و نقش مدرس فعال گردید');
});

/**
 * POST /api/v1/admin/instructor-applications/:id/reject
 * Reject application (admin only)
 */
export const rejectApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { id } = req.params;
  const { reason } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('شناسه درخواست نامعتبر است');
  }

  if (!reason?.trim()) {
    throw ApiError.badRequest('دلیل رد الزامی است');
  }

  const application = await InstructorApplicationService.rejectApplication(
    id,
    req.user._id.toString(),
    req.user.fullName,
    reason.trim(),
  );

  return ApiResponse.success(res, application, 'درخواست مدرس رد شد');
});

/**
 * POST /api/v1/admin/instructor-applications/:id/request-corrections
 * Request corrections (admin only)
 */
export const requestCorrections = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { id } = req.params;
  const { feedback } = req.body;

  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('شناسه درخواست نامعتبر است');
  }

  if (!feedback?.trim()) {
    throw ApiError.badRequest('بازخورد اصلاح الزامی است');
  }

  const application = await InstructorApplicationService.requestCorrections(
    id,
    req.user._id.toString(),
    req.user.fullName,
    feedback.trim(),
  );

  return ApiResponse.success(res, application, 'درخواست اصلاح برای متقاضی ارسال شد');
});

/**
 * DELETE /api/v1/admin/instructor-applications/:id
 * Delete application (admin only)
 */
export const deleteApplication = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw ApiError.unauthorized();

  const { id } = req.params;

  if (!Types.ObjectId.isValid(id)) {
    throw ApiError.badRequest('شناسه درخواست نامعتبر است');
  }

  await InstructorApplicationService.deleteApplication(id);

  return ApiResponse.success(res, null, 'درخواست حذف شد');
});

// ==================== Utility Endpoints ====================

/**
 * POST /api/v1/instructor-applications/validate-national-id
 * Validate Iranian national ID (public utility)
 */
export const validateNationalId = asyncHandler(async (req: Request, res: Response) => {
  const { nationalId } = req.body;

  if (!nationalId) {
    throw ApiError.badRequest('کد ملی الزامی است');
  }

  const isValid = validateIranianNationalId(nationalId);

  return ApiResponse.success(
    res,
    { valid: isValid },
    isValid ? 'کد ملی معتبر است' : 'کد ملی معتبر نیست',
  );
});

export default {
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
};
