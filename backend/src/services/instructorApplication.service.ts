import mongoose from 'mongoose';
import InstructorApplication, {
  IInstructorApplication,
  InstructorApplicationStatus,
  IEducationalEntry,
  IProfessionalEntry,
  IActivityEntry,
  ISupportingDocument,
} from '../models/InstructorApplication';
import User from '../models/User';
import { ApiError } from '../utils/ApiError';
import { UserRole } from '../types';
import { NotificationType } from '../types';
import { createNotification } from '../controllers/notificationController';
import { uploadBufferToCloudinary, deleteFromCloudinaryByUrl } from '../middlewares/upload';
import { getCurrentTenantId } from '../utils/tenantContext';

// ==================== Constants ====================

const ALLOWED_DOCUMENT_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
];

const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
];

const MAX_DOCUMENT_SIZE = 10 * 1024 * 1024; // 10MB per document
const MAX_PROFILE_PHOTO_SIZE = 5 * 1024 * 1024; // 5MB for profile photo
const MAX_DOCUMENTS_COUNT = 20;
const MAX_TOTAL_UPLOAD_SIZE = 50 * 1024 * 1024; // 50MB total

const CLOUDINARY_FOLDER = 'instructor-applications';

// ==================== Transaction Helper ====================

/**
 * Execute a callback within a MongoDB transaction when the deployment
 * supports transactions (replica set / sharded cluster). Falls back to
 * running the callback directly on standalone MongoDB where transactions
 * are not available.
 *
 * The callback receives a `session` parameter. When running on standalone,
 * `session` is `undefined` and the callback must perform non-transactional
 * writes. The caller is responsible for conditional updates to prevent
 * race conditions in the standalone fallback.
 *
 * Detection: attempt to start a session and run `withTransaction`. If the
 * deployment does not support transactions (standalone MongoDB), the
 * transaction will throw; we catch that and run the callback directly
 * without a session.
 */
async function withOptionalTransaction<T>(
  callback: (session: mongoose.ClientSession | undefined) => Promise<T>,
): Promise<T> {
  try {
    const session = await mongoose.startSession();
    try {
      return await session.withTransaction(async () => callback(session));
    } finally {
      await session.endSession();
    }
  } catch (error: any) {
    // Standalone MongoDB does not support transactions.
    // Error message: "Transaction numbers are only allowed on a replica set member or mongos"
    const isStandalone =
      error?.message?.includes('Transaction numbers are only allowed') ||
      error?.code === 24; // ErrNoSuchTransaction
    if (isStandalone) {
      return callback(undefined);
    }
    throw error;
  }
}

// ==================== Helper Functions ====================

/**
 * Validate Iranian National ID (کد ملی) using checksum algorithm
 */
export function validateIranianNationalId(nationalId: string): boolean {
  // Remove any non-digits
  const cleanId = nationalId.replace(/\D/g, '');

  // Must be exactly 10 digits
  if (!/^\d{10}$/.test(cleanId)) {
    return false;
  }

  // Check for all same digits (invalid)
  if (/^(\d)\1{9}$/.test(cleanId)) {
    return false;
  }

  // Checksum algorithm
  const digits = cleanId.split('').map(Number);
  const checkDigit = digits[9];
  let sum = 0;

  for (let i = 0; i < 9; i++) {
    sum += digits[i] * (10 - i);
  }

  const remainder = sum % 11;
  const calculatedCheckDigit = remainder < 2 ? remainder : 11 - remainder;

  return checkDigit === calculatedCheckDigit;
}

/**
 * Normalize national ID (remove non-digits)
 */
export function normalizeNationalId(nationalId: string): string {
  return nationalId.replace(/\D/g, '');
}

/**
 * Validate file MIME type
 */
function validateMimeType(mimeType: string, allowedTypes: string[]): boolean {
  return allowedTypes.includes(mimeType);
}

/**
 * Validate file size
 */
function validateFileSize(size: number, maxSize: number): boolean {
  return size <= maxSize;
}

/**
 * Upload document to Cloudinary (private folder)
 */
async function uploadDocumentToCloudinary(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
  folder: string = CLOUDINARY_FOLDER,
): Promise<{ url: string; publicId: string }> {
  const tenantId = getCurrentTenantId();
  const tenantFolder = tenantId ? `${folder}/tenants/${tenantId}` : `${folder}/global`;

  return uploadBufferToCloudinary(buffer, tenantFolder, 'raw', originalName);
}

/**
 * Upload profile photo to Cloudinary
 */
async function uploadProfilePhotoToCloudinary(
  buffer: Buffer,
  originalName: string,
  mimeType: string,
): Promise<{ url: string; publicId: string }> {
  const tenantId = getCurrentTenantId();
  const tenantFolder = tenantId
    ? `${CLOUDINARY_FOLDER}/tenants/${tenantId}/profile-photos`
    : `${CLOUDINARY_FOLDER}/global/profile-photos`;

  return uploadBufferToCloudinary(buffer, tenantFolder, 'image', originalName);
}

// ==================== Service Class ====================

export class InstructorApplicationService {
  /**
   * Get or create application for a user
   */
  static async getOrCreateApplication(userId: string): Promise<IInstructorApplication> {
    let application = await InstructorApplication.findOne({ user: userId });

    if (!application) {
      const user = await User.findById(userId).select('fullName email');
      if (!user) {
        throw ApiError.notFound('کاربر یافت نشد');
      }

      application = await InstructorApplication.create({
        user: userId,
        status: 'DRAFT',
        fullName: user.fullName,
        email: user.email,
        expertise: [],
        education: [],
        professionalExperience: [],
        activities: [],
        supportingDocuments: [],
        reviewHistory: [],
      });
    }

    return application;
  }

  /**
   * Get application by user ID (with sensitive fields)
   */
  static async getApplicationByUserId(
    userId: string,
    includeSensitive = false,
  ): Promise<IInstructorApplication | null> {
    let query: any = InstructorApplication.findOne({ user: userId });

    if (includeSensitive) {
      query = query.select('+nationalId');
    }

    const result = await query.populate('user', 'fullName email avatar role').exec();
    return result as unknown as IInstructorApplication | null;
  }

  /**
   * Get application by ID (admin use)
   */
  static async getApplicationById(
    applicationId: string,
    includeSensitive = false,
  ): Promise<IInstructorApplication | null> {
    let query: any = InstructorApplication.findById(applicationId).populate(
      'user',
      'fullName email avatar role',
    );

    if (includeSensitive) {
      query = query.select('+nationalId');
    }

    const result = await query.exec();
    return result as unknown as IInstructorApplication | null;
  }

  /**
   * Update personal information
   */
  static async updatePersonalInfo(
    userId: string,
    data: {
      fullName?: string;
      nationalId?: string;
      dateOfBirth?: Date;
      gender?: 'male' | 'female' | 'other';
    },
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    // Validate national ID if provided
    if (data.nationalId) {
      const normalizedId = normalizeNationalId(data.nationalId);
      if (!validateIranianNationalId(normalizedId)) {
        throw ApiError.badRequest('کد ملی معتبر نیست');
      }

      // Check for duplicate national ID (excluding current application).
      // Must cover all statuses to match the unique sparse index on nationalId,
      // otherwise a DRAFT/NOT_APPLIED record would pass this check but fail at save().
      const existing = await InstructorApplication.findOne({
        nationalId: normalizedId,
        _id: { $ne: application._id },
      });

      if (existing) {
        throw ApiError.conflict('این کد ملی قبلاً در یک درخواست ثبت شده است');
      }

      application.nationalId = normalizedId;
    }

    if (data.fullName) {
      application.fullName = data.fullName.trim();
    }

    if (data.dateOfBirth) {
      const birthDate = new Date(data.dateOfBirth);
      const today = new Date();

      // Reject future dates
      if (birthDate > today) {
        throw ApiError.badRequest('تاریخ تولد نمی‌تواند در آینده باشد');
      }

      // Calculate age
      let age = today.getFullYear() - birthDate.getFullYear();
      const monthDiff = today.getMonth() - birthDate.getMonth();
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
      }

      // Validate age boundaries
      if (age < 18 || age > 100) {
        throw ApiError.badRequest('سن باید بین ۱۸ تا ۱۰۰ سال باشد');
      }

      application.dateOfBirth = birthDate;
      application.age = age;
    }

    if (data.gender) {
      application.gender = data.gender;
    }

    await application.save();
    return application;
  }

  /**
   * Upload profile photo
   */
  static async uploadProfilePhoto(
    userId: string,
    file: Express.Multer.File,
  ): Promise<ISupportingDocument> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    // Validate file
    if (!validateMimeType(file.mimetype, ALLOWED_IMAGE_MIME_TYPES)) {
      throw ApiError.badRequest('فرمت عکس باید JPEG، PNG یا WebP باشد');
    }

    if (!validateFileSize(file.size, MAX_PROFILE_PHOTO_SIZE)) {
      throw ApiError.badRequest('حجم عکس پروفایل نباید از ۵ مگابایت بیشتر باشد');
    }

    // Delete old profile photo if exists
    if (application.profilePhoto?.publicId) {
      await deleteFromCloudinaryByUrl(application.profilePhoto.url, 'image');
    }

    // Upload new photo
    const result = await uploadProfilePhotoToCloudinary(file.buffer, file.originalname, file.mimetype);

    const photoDoc = {
      filename: result.publicId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: result.url,
      publicId: result.publicId,
      uploadedAt: new Date(),
    };

    application.profilePhoto = photoDoc;
    await application.save();

    return photoDoc as unknown as ISupportingDocument;
  }

  /**
   * Update expertise
   */
  static async updateExpertise(userId: string, expertise: string[]): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    // Validate and clean expertise
    const cleanedExpertise = expertise
      .map((e) => e.trim())
      .filter((e) => e.length > 0 && e.length <= 100)
      .slice(0, 20);

    application.expertise = cleanedExpertise;
    await application.save();

    return application;
  }

  /**
   * Add educational entry
   */
  static async addEducation(
    userId: string,
    data: Omit<IEducationalEntry, '_id'>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    // Validate required fields
    if (!data.institution?.trim() || !data.degree?.trim() || !data.fieldOfStudy?.trim()) {
      throw ApiError.badRequest('نام موسسه، مدرک و رشته تحصیلی الزامی هستند');
    }

    if (!data.startDate) {
      throw ApiError.badRequest('تاریخ شروع الزامی است');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    } else if (!data.endDate) {
      throw ApiError.badRequest('تاریخ پایان برای سوابق گذشته الزامی است');
    }

    application.education.push(data as IEducationalEntry);
    await application.save();

    return application;
  }

  /**
   * Update educational entry
   */
  static async updateEducation(
    userId: string,
    entryId: string,
    data: Partial<IEducationalEntry>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entry = application.education.find((e: IEducationalEntry) => e._id?.toString() === entryId);
    if (!entry) {
      throw ApiError.notFound('مورد تحصیلی یافت نشد');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    }

    Object.assign(entry, data);
    await application.save();

    return application;
  }

  /**
   * Delete educational entry
   */
  static async deleteEducation(userId: string, entryId: string): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entryIndex = application.education.findIndex((e: IEducationalEntry) => e._id?.toString() === entryId);
    if (entryIndex === -1) {
      throw ApiError.notFound('مورد تحصیلی یافت نشد');
    }

    application.education.splice(entryIndex, 1);
    await application.save();

    return application;
  }

  /**
   * Add professional experience entry
   */
  static async addProfessionalExperience(
    userId: string,
    data: Omit<IProfessionalEntry, '_id'>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    if (!data.organization?.trim() || !data.position?.trim()) {
      throw ApiError.badRequest('نام سازمان و سمت شغلی الزامی هستند');
    }

    if (!data.startDate) {
      throw ApiError.badRequest('تاریخ شروع الزامی است');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    } else if (!data.endDate) {
      throw ApiError.badRequest('تاریخ پایان برای سوابق گذشته الزامی است');
    }

    application.professionalExperience.push(data as IProfessionalEntry);
    await application.save();

    return application;
  }

  /**
   * Update professional experience entry
   */
  static async updateProfessionalExperience(
    userId: string,
    entryId: string,
    data: Partial<IProfessionalEntry>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entry = application.professionalExperience.find(
      (e: IProfessionalEntry) => e._id?.toString() === entryId,
    );
    if (!entry) {
      throw ApiError.notFound('مورد شغلی یافت نشد');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    }

    Object.assign(entry, data);
    await application.save();

    return application;
  }

  /**
   * Delete professional experience entry
   */
  static async deleteProfessionalExperience(
    userId: string,
    entryId: string,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entryIndex = application.professionalExperience.findIndex(
      (e: IProfessionalEntry) => e._id?.toString() === entryId,
    );
    if (entryIndex === -1) {
      throw ApiError.notFound('مورد شغلی یافت نشد');
    }

    application.professionalExperience.splice(entryIndex, 1);
    await application.save();

    return application;
  }

  /**
   * Add activity entry
   */
  static async addActivity(
    userId: string,
    data: Omit<IActivityEntry, '_id'>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    if (!data.title?.trim() || !data.description?.trim()) {
      throw ApiError.badRequest('عنوان و توضیحات فعالیت الزامی هستند');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    }

    application.activities.push(data as IActivityEntry);
    await application.save();

    return application;
  }

  /**
   * Update activity entry
   */
  static async updateActivity(
    userId: string,
    entryId: string,
    data: Partial<IActivityEntry>,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entry = application.activities.find((e: IActivityEntry) => e._id?.toString() === entryId);
    if (!entry) {
      throw ApiError.notFound('فعالیت یافت نشد');
    }

    if (data.isCurrent) {
      data.endDate = undefined;
    }

    Object.assign(entry, data);
    await application.save();

    return application;
  }

  /**
   * Delete activity entry
   */
  static async deleteActivity(userId: string, entryId: string): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const entryIndex = application.activities.findIndex((e: IActivityEntry) => e._id?.toString() === entryId);
    if (entryIndex === -1) {
      throw ApiError.notFound('فعالیت یافت نشد');
    }

    application.activities.splice(entryIndex, 1);
    await application.save();

    return application;
  }

  /**
   * Upload supporting document
   */
  static async uploadSupportingDocument(
    userId: string,
    file: Express.Multer.File,
  ): Promise<ISupportingDocument> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    // Validate file
    if (!validateMimeType(file.mimetype, ALLOWED_DOCUMENT_MIME_TYPES)) {
      throw ApiError.badRequest('فرمت فایل باید JPEG، PNG، WebP یا PDF باشد');
    }

    if (!validateFileSize(file.size, MAX_DOCUMENT_SIZE)) {
      throw ApiError.badRequest('حجم هر فایل نباید از ۱۰ مگابایت بیشتر باشد');
    }

    // Check document count limit
    if (application.supportingDocuments.length >= MAX_DOCUMENTS_COUNT) {
      throw ApiError.badRequest(`حداکثر ${MAX_DOCUMENTS_COUNT} مدرک پشتیبانی قابل آپلود است`);
    }

    // Check total size limit
    const currentTotalSize = application.supportingDocuments.reduce(
      (sum: number, doc: ISupportingDocument) => sum + doc.size,
      0,
    );
    if (currentTotalSize + file.size > MAX_TOTAL_UPLOAD_SIZE) {
      throw ApiError.badRequest('حجم کل فایل‌های آپلود شده نباید از ۵۰ مگابایت بیشتر باشد');
    }

    // Upload to Cloudinary
    const result = await uploadDocumentToCloudinary(file.buffer, file.originalname, file.mimetype);

    const doc = {
      filename: result.publicId,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
      url: result.url,
      publicId: result.publicId,
      uploadedAt: new Date(),
    };

    application.supportingDocuments.push(doc);
    await application.save();

    return doc as unknown as ISupportingDocument;
  }

  /**
   * Delete supporting document
   */
  static async deleteSupportingDocument(
    userId: string,
    documentId: string,
  ): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canEdit()) {
      throw ApiError.badRequest('این درخواست در حالت قابل ویرایش نیست');
    }

    const docIndex = application.supportingDocuments.findIndex(
      (d: ISupportingDocument) => d._id?.toString() === documentId,
    );
    if (docIndex === -1) {
      throw ApiError.notFound('مدرک یافت نشد');
    }

    const doc = application.supportingDocuments[docIndex];

    // Delete from Cloudinary
    await deleteFromCloudinaryByUrl(doc.url, doc.mimeType === 'application/pdf' ? 'raw' : 'image');

    application.supportingDocuments.splice(docIndex, 1);
    await application.save();

    return application;
  }

  /**
   * Submit application for review
   *
   * Uses a MongoDB transaction when the deployment supports it. Falls back
   * to non-transactional writes on standalone MongoDB. The conditional
   * update on `status: 'DRAFT'` prevents concurrent submissions.
   */
  static async submitApplication(userId: string): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (application.status !== 'DRAFT') {
      throw ApiError.badRequest('فقط درخواست‌های پیش‌نویس قابل ارسال هستند');
    }

    // nationalId has select: false in the schema, so load it explicitly for validation
    if (!application.nationalId) {
      const fresh = await InstructorApplication.findById(application._id).select('+nationalId');
      if (fresh?.nationalId) application.nationalId = fresh.nationalId;
    }

    // Validate required fields
    if (!application.fullName?.trim()) {
      throw ApiError.badRequest('نام کامل الزامی است');
    }

    if (!application.nationalId?.trim()) {
      throw ApiError.badRequest('کد ملی الزامی است');
    }

    if (!validateIranianNationalId(application.nationalId)) {
      throw ApiError.badRequest('کد ملی معتبر نیست');
    }

    if (!application.age || application.age < 18) {
      throw ApiError.badRequest('سن باید حداقل ۱۸ سال باشد');
    }

    if (!application.gender) {
      throw ApiError.badRequest('جنسیت الزامی است');
    }

    if (!application.profilePhoto) {
      throw ApiError.badRequest('عکس پروفایل الزامی است');
    }

    if (!application.expertise || application.expertise.length === 0) {
      throw ApiError.badRequest('حداقل یک تخصص الزامی است');
    }

    // Check for duplicate national ID (excluding current application).
    // Must cover all statuses to match the unique sparse index on nationalId.
    const existing = await InstructorApplication.findOne({
      nationalId: application.nationalId,
      _id: { $ne: application._id },
    });

    if (existing) {
      throw ApiError.conflict('این کد ملی قبلاً در یک درخواست ثبت شده است');
    }

    return withOptionalTransaction(async (session) => {
      // Conditional atomic update: only succeed if still DRAFT.
      const updated = await InstructorApplication.findOneAndUpdate(
        {
          _id: application._id,
          status: 'DRAFT',
        },
        {
          $set: {
            status: 'PENDING_REVIEW',
            submittedAt: new Date(),
          },
        },
        { session, new: true },
      );

      if (!updated) {
        const existing2 = await InstructorApplication.findById(
          application._id,
        ).session(session as any);
        if (!existing2) {
          throw ApiError.notFound('درخواست یافت نشد');
        }
        throw ApiError.badRequest('فقط درخواست‌های پیش‌نویس قابل ارسال هستند');
      }

      updated.addReviewEntry(
        'PENDING_REVIEW',
        updated.user as mongoose.Types.ObjectId,
        'سیستم',
        'درخواست توسط متقاضی ارسال شد',
      );
      await updated.save({ session: session as any });

      // Notify applicant that their application was submitted
      await createNotification({
        recipient: updated.user!.toString(),
        type: NotificationType.INSTRUCTOR_APPLICATION_SUBMITTED,
        title: 'درخواست تدریس شما ثبت شد',
        message:
          'درخواست همکاری شما به‌عنوان مدرس با موفقیت ثبت شد و در انتظار بررسی مدیران است. پس از بررسی، نتیجه از طریق بخش اعلان‌ها به شما اطلاع داده خواهد شد.',
        link: '/instructor-application/status',
        data: { applicationId: updated._id.toString() },
      });

      return updated;
    });
  }

  /**
   * Resubmit application after correction/rejection
   *
   * Uses a MongoDB transaction to ensure the status change and review
   * history entry are atomic. The conditional update on
   * `status: { $in: ['REJECTED', 'REQUIRES_CORRECTION'] }` prevents
   * concurrent resubmission and admin approval from racing.
   */
  static async resubmitApplication(userId: string): Promise<IInstructorApplication> {
    const application = await this.getOrCreateApplication(userId);

    if (!application.canResubmit()) {
      throw ApiError.badRequest('این درخواست قابل ارسال مجدد نیست');
    }

    // nationalId has select: false in the schema, so load it explicitly for validation
    if (!application.nationalId) {
      const fresh = await InstructorApplication.findById(application._id).select('+nationalId');
      if (fresh?.nationalId) application.nationalId = fresh.nationalId;
    }

    // Validate required fields (same as submit)
    if (!application.fullName?.trim()) {
      throw ApiError.badRequest('نام کامل الزامی است');
    }

    if (!application.nationalId?.trim()) {
      throw ApiError.badRequest('کد ملی الزامی است');
    }

    if (!validateIranianNationalId(application.nationalId)) {
      throw ApiError.badRequest('کد ملی معتبر نیست');
    }

    if (!application.age || application.age < 18) {
      throw ApiError.badRequest('سن باید حداقل ۱۸ سال باشد');
    }

    if (!application.gender) {
      throw ApiError.badRequest('جنسیت الزامی است');
    }

    if (!application.profilePhoto) {
      throw ApiError.badRequest('عکس پروفایل الزامی است');
    }

    if (!application.expertise || application.expertise.length === 0) {
      throw ApiError.badRequest('حداقل یک تخصص الزامی است');
    }

    // Check for duplicate national ID (excluding current application).
    // Must cover all statuses to match the unique sparse index on nationalId.
    const existing = await InstructorApplication.findOne({
      nationalId: application.nationalId,
      _id: { $ne: application._id },
    });

    if (existing) {
      throw ApiError.conflict('این کد ملی قبلاً در یک درخواست ثبت شده است');
    }

    return withOptionalTransaction(async (session) => {
      // Conditional atomic update: only succeed if still REJECTED or REQUIRES_CORRECTION.
      const updated = await InstructorApplication.findOneAndUpdate(
        {
          _id: application._id,
          status: { $in: ['REJECTED', 'REQUIRES_CORRECTION'] },
        },
        {
          $set: {
            status: 'PENDING_REVIEW',
            submittedAt: new Date(),
            rejectionReason: undefined,
            correctionFeedback: undefined,
          },
        },
        { session, new: true },
      );

      if (!updated) {
        const existing2 = await InstructorApplication.findById(
          application._id,
        ).session(session as any);
        if (!existing2) {
          throw ApiError.notFound('درخواست یافت نشد');
        }
        throw ApiError.badRequest('این درخواست قابل ارسال مجدد نیست');
      }

      updated.addReviewEntry(
        'PENDING_REVIEW',
        updated.user as mongoose.Types.ObjectId,
        'سیستم',
        'درخواست مجدداً توسط متقاضی ارسال شد',
      );
      await updated.save({ session: session as any });

      return updated;
    });
  }

  /**
   * Admin: Get all applications with filters
   */
  static async getApplicationsForAdmin(filters: {
    status?: InstructorApplicationStatus;
    search?: string;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ applications: IInstructorApplication[]; total: number; page: number; totalPages: number }> {
    const {
      status,
      search,
      page = 1,
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = filters;

    const query: any = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { nationalId: { $regex: search, $options: 'i' } },
      ];
    }

    const sort: any = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    const skip = (page - 1) * limit;

    const [applications, total] = await Promise.all([
      InstructorApplication.find(query)
        .select('+nationalId')
        .populate('user', 'fullName email avatar')
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .exec(),
      InstructorApplication.countDocuments(query),
    ]);

    return {
      applications: applications as unknown as IInstructorApplication[],
      total,
      page,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Admin: Approve application
   *
   * Uses a MongoDB transaction when the deployment supports it (replica set /
   * sharded cluster). Falls back to non-transactional writes on standalone
   * MongoDB. The conditional update on `status: 'PENDING_REVIEW'` ensures
   * only one administrator can successfully transition the application to
   * APPROVED, preventing concurrent approval race conditions.
   *
   * Atomicity: the application status change and user role promotion are
   * performed in the same transaction. If either write fails, both are
   * rolled back, preventing inconsistent states.
   */
  static async approveApplication(
    applicationId: string,
    adminId: string,
    adminName: string,
  ): Promise<IInstructorApplication> {
    const application = await withOptionalTransaction(async (session) => {
      // Conditional atomic update: only succeed if still PENDING_REVIEW.
      // This is the race-condition guard — concurrent approvers will
      // get a write conflict and their transaction will abort.
      const application = await InstructorApplication.findOneAndUpdate(
        {
          _id: applicationId,
          status: 'PENDING_REVIEW',
        },
        {
          $set: {
            status: 'APPROVED',
            reviewedBy: new mongoose.Types.ObjectId(adminId),
            reviewedAt: new Date(),
          },
        },
        { session, new: true, select: '+nationalId' },
      );

      if (!application) {
        // Either not found, or already transitioned by another admin.
        const existing = await InstructorApplication.findById(
          applicationId,
        ).session(session as any);
        if (!existing) {
          throw ApiError.notFound('درخواست یافت نشد');
        }
        throw ApiError.badRequest(
          'فقط درخواست‌های در انتظار بررسی قابل تایید هستند',
        );
      }

      application.addReviewEntry(
        'APPROVED',
        new mongoose.Types.ObjectId(adminId),
        adminName,
        'درخواست توسط مدیر تایید شد',
      );
      await application.save({ session: session as any });

      // Activate instructor role for user — same transaction.
      const userUpdate = await User.findByIdAndUpdate(
        application.user,
        {
          role: UserRole.INSTRUCTOR,
          'instructorProfile.isApproved': true,
          requestedRole: undefined, // Clear requested role after approval
        },
        { session: session as any, new: true },
      );

      if (!userUpdate) {
        throw ApiError.notFound('کاربر مرتبط با درخواست یافت نشد');
      }

      return application;
    });

    // Notify applicant that their application was approved (only after successful transaction)
    await createNotification({
      recipient: application.user!.toString(),
      type: NotificationType.INSTRUCTOR_APPLICATION_APPROVED,
      title: 'درخواست تدریس شما تأیید شد',
      message:
        'تبریک! درخواست همکاری شما به‌عنوان مدرس در همایون تأیید شده است. اکنون می‌توانید از امکانات پنل مدرس استفاده کنید.',
      link: '/instructor/dashboard',
      data: { applicationId: application._id.toString() },
    });

    return application;
  }

  /**
   * Admin: Reject application
   *
   * Uses a MongoDB transaction when the deployment supports it. Falls back
   * to non-transactional writes on standalone MongoDB. The conditional
   * update on `status: 'PENDING_REVIEW'` prevents concurrent state
   * transitions.
   */
  static async rejectApplication(
    applicationId: string,
    adminId: string,
    adminName: string,
    reason: string,
  ): Promise<IInstructorApplication> {
    if (!reason?.trim()) {
      throw ApiError.badRequest('دلیل رد الزامی است');
    }

    const application = await withOptionalTransaction(async (session) => {
      const application = await InstructorApplication.findOneAndUpdate(
        {
          _id: applicationId,
          status: 'PENDING_REVIEW',
        },
        {
          $set: {
            status: 'REJECTED',
            reviewedBy: new mongoose.Types.ObjectId(adminId),
            reviewedAt: new Date(),
            rejectionReason: reason.trim(),
          },
        },
        { session, new: true, select: '+nationalId' },
      );

      if (!application) {
        const existing = await InstructorApplication.findById(
          applicationId,
        ).session(session as any);
        if (!existing) {
          throw ApiError.notFound('درخواست یافت نشد');
        }
        throw ApiError.badRequest(
          'فقط درخواست‌های در انتظار بررسی قابل رد هستند',
        );
      }

      application.addReviewEntry(
        'REJECTED',
        new mongoose.Types.ObjectId(adminId),
        adminName,
        reason.trim(),
      );
      await application.save({ session: session as any });

      return application;
    });

    // Notify applicant that their application was rejected
    await createNotification({
      recipient: application.user!.toString(),
      type: NotificationType.INSTRUCTOR_APPLICATION_REJECTED,
      title: 'نتیجه بررسی درخواست تدریس',
      message:
        'درخواست تدریس شما تأیید نشد. برای مشاهده توضیحات مدیر و جزئیات بیشتر، وارد صفحه وضعیت درخواست شوید.',
      link: '/instructor-application/status',
      data: {
        applicationId: application._id.toString(),
        rejectionReason: reason.trim(),
      },
    });

    return application;
  }

  /**
   * Admin: Request corrections
   *
   * Uses a MongoDB transaction when the deployment supports it. Falls back
   * to non-transactional writes on standalone MongoDB. The conditional
   * update on `status: 'PENDING_REVIEW'` prevents concurrent state
   * transitions.
   */
  static async requestCorrections(
    applicationId: string,
    adminId: string,
    adminName: string,
    feedback: string,
  ): Promise<IInstructorApplication> {
    if (!feedback?.trim()) {
      throw ApiError.badRequest('بازخورد اصلاح الزامی است');
    }

    const application = await withOptionalTransaction(async (session) => {
      const application = await InstructorApplication.findOneAndUpdate(
        {
          _id: applicationId,
          status: 'PENDING_REVIEW',
        },
        {
          $set: {
            status: 'REQUIRES_CORRECTION',
            reviewedBy: new mongoose.Types.ObjectId(adminId),
            reviewedAt: new Date(),
            correctionFeedback: feedback.trim(),
          },
        },
        { session, new: true, select: '+nationalId' },
      );

      if (!application) {
        const existing = await InstructorApplication.findById(
          applicationId,
        ).session(session as any);
        if (!existing) {
          throw ApiError.notFound('درخواست یافت نشد');
        }
        throw ApiError.badRequest(
          'فقط درخواست‌های در انتظار بررسی قابل اصلاح هستند',
        );
      }

      application.addReviewEntry(
        'REQUIRES_CORRECTION',
        new mongoose.Types.ObjectId(adminId),
        adminName,
        feedback.trim(),
      );
      await application.save({ session: session as any });

      return application;
    });

    // Notify applicant that corrections are required
    await createNotification({
      recipient: application.user!.toString(),
      type: NotificationType.INSTRUCTOR_APPLICATION_CORRECTION_REQUIRED,
      title: 'درخواست اصلاح اطلاعات تدریس',
      message:
        'مدیر درخواست تدریس شما را بررسی کرده و برای ادامه فرایند، نیاز به اصلاح برخی اطلاعات وجود دارد. لطفاً توضیحات را مشاهده و درخواست خود را اصلاح کنید.',
      link: '/instructor-application/status',
      data: {
        applicationId: application._id.toString(),
        correctionFeedback: feedback.trim(),
      },
    });

    return application;
  }

  /**
   * Get application statistics for admin dashboard
   */
  static async getApplicationStats(): Promise<{
    total: number;
    pending: number;
    approved: number;
    rejected: number;
    requiresCorrection: number;
    draft: number;
  }> {
    const [total, pending, approved, rejected, requiresCorrection, draft] = await Promise.all([
      InstructorApplication.countDocuments(),
      InstructorApplication.countDocuments({ status: 'PENDING_REVIEW' }),
      InstructorApplication.countDocuments({ status: 'APPROVED' }),
      InstructorApplication.countDocuments({ status: 'REJECTED' }),
      InstructorApplication.countDocuments({ status: 'REQUIRES_CORRECTION' }),
      InstructorApplication.countDocuments({ status: 'DRAFT' }),
    ]);

    return { total, pending, approved, rejected, requiresCorrection, draft };
  }

  /**
   * Delete application (admin only)
   */
  static async deleteApplication(applicationId: string): Promise<void> {
    const application = await InstructorApplication.findById(applicationId);

    if (!application) {
      throw ApiError.notFound('درخواست یافت نشد');
    }

    // Delete profile photo from Cloudinary
    if (application.profilePhoto?.publicId) {
      await deleteFromCloudinaryByUrl(application.profilePhoto.url, 'image');
    }

    // Delete supporting documents from Cloudinary
    for (const doc of application.supportingDocuments) {
      await deleteFromCloudinaryByUrl(doc.url, doc.mimeType === 'application/pdf' ? 'raw' : 'image');
    }

    await application.deleteOne();
  }
}

export default InstructorApplicationService;