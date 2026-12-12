import mongoose, { Schema, Document, Model, Types } from 'mongoose';

export type InstructorApplicationStatus =
  'NOT_APPLIED' | 'DRAFT' | 'PENDING_REVIEW' | 'APPROVED' | 'REJECTED' | 'REQUIRES_CORRECTION';

export interface IEducationalEntry {
  _id: Types.ObjectId;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  description?: string;
}

export interface IProfessionalEntry {
  _id: Types.ObjectId;
  organization: string;
  position: string;
  startDate: Date;
  endDate?: Date;
  isCurrent: boolean;
  description?: string;
}

export interface IActivityEntry {
  _id: Types.ObjectId;
  title: string;
  description: string;
  type:
    'teaching' | 'research' | 'project' | 'publication' | 'professional' | 'educational' | 'other';
  startDate?: Date;
  endDate?: Date;
  isCurrent: boolean;
}

export interface ISupportingDocument {
  _id?: Types.ObjectId;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  publicId: string;
  uploadedAt: Date;
}

export interface IReviewHistoryEntry {
  _id?: Types.ObjectId;
  status: InstructorApplicationStatus;
  adminId: Types.ObjectId;
  adminName: string;
  comment?: string;
  createdAt: Date;
}

export interface IInstructorApplication extends Document {
  _id: Types.ObjectId;
  user?: Types.ObjectId;
  status: InstructorApplicationStatus;

  // Personal Information
  fullName: string;
  nationalId?: string; // Required only for submission
  email: string;
  dateOfBirth?: Date; // Required only for submission
  age?: number; // Virtual field calculated from dateOfBirth
  gender?: 'male' | 'female' | 'other'; // Required only for submission
  profilePhoto?: ISupportingDocument;

  // Expertise
  expertise: string[];

  // Educational History
  education: IEducationalEntry[];

  // Professional History
  professionalExperience: IProfessionalEntry[];

  // Important Activities
  activities: IActivityEntry[];

  // Supporting Documents
  supportingDocuments: ISupportingDocument[];

  // Review History
  reviewHistory: IReviewHistoryEntry[];

  // Current review info
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  rejectionReason?: string;
  correctionFeedback?: string;

  // Virtual helper flags
  isEditable?: boolean;
  isResubmittable?: boolean;

  // Timestamps
  submittedAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  // Methods
  canEdit(): boolean;
  canResubmit(): boolean;
  addReviewEntry(
    status: InstructorApplicationStatus,
    adminId: Types.ObjectId,
    adminName: string,
    comment?: string,
  ): void;
}

const educationalEntrySchema = new Schema<IEducationalEntry>(
  {
    institution: { type: String, required: true, trim: true, maxlength: 200 },
    degree: { type: String, required: true, trim: true, maxlength: 100 },
    fieldOfStudy: { type: String, required: true, trim: true, maxlength: 150 },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    isCurrent: { type: Boolean, default: false },
    description: { type: String, maxlength: 1000 },
  },
  { _id: true },
);

const professionalEntrySchema = new Schema<IProfessionalEntry>(
  {
    organization: { type: String, required: true, trim: true, maxlength: 200 },
    position: { type: String, required: true, trim: true, maxlength: 150 },
    startDate: { type: Date, required: true },
    endDate: { type: Date },
    isCurrent: { type: Boolean, default: false },
    description: { type: String, maxlength: 1000 },
  },
  { _id: true },
);

const activityEntrySchema = new Schema<IActivityEntry>(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 2000 },
    type: {
      type: String,
      enum: [
        'teaching',
        'research',
        'project',
        'publication',
        'professional',
        'educational',
        'other',
      ],
      required: true,
    },
    startDate: { type: Date },
    endDate: { type: Date },
    isCurrent: { type: Boolean, default: false },
  },
  { _id: true },
);

const supportingDocumentSchema = new Schema<ISupportingDocument>(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const reviewHistorySchema = new Schema<IReviewHistoryEntry>(
  {
    status: {
      type: String,
      enum: [
        'NOT_APPLIED',
        'DRAFT',
        'PENDING_REVIEW',
        'APPROVED',
        'REJECTED',
        'REQUIRES_CORRECTION',
      ],
      required: true,
    },
    adminId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    adminName: { type: String, required: true },
    comment: { type: String, maxlength: 2000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const instructorApplicationSchema = new Schema<IInstructorApplication>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    status: {
      type: String,
      enum: [
        'NOT_APPLIED',
        'DRAFT',
        'PENDING_REVIEW',
        'APPROVED',
        'REJECTED',
        'REQUIRES_CORRECTION',
      ],
      default: 'NOT_APPLIED',
      index: true,
    },

    // Personal Information
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 100,
    },
    nationalId: {
      type: String,
      required: false, // Required only for submission, not for draft
      trim: true,
      minlength: 10,
      maxlength: 10,
      select: false,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    dateOfBirth: {
      type: Date,
      required: false, // Required only for submission, not for draft
    },
    gender: {
      type: String,
      enum: ['male', 'female', 'other'],
      required: false, // Required only for submission, not for draft
    },
    profilePhoto: supportingDocumentSchema,

    // Expertise
    expertise: [
      {
        type: String,
        trim: true,
        maxlength: 100,
      },
    ],

    // Educational History
    education: [educationalEntrySchema],

    // Professional History
    professionalExperience: [professionalEntrySchema],

    // Important Activities
    activities: [activityEntrySchema],

    // Supporting Documents
    supportingDocuments: [supportingDocumentSchema],

    // Review History
    reviewHistory: [reviewHistorySchema],

    // Current review info
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
    rejectionReason: { type: String, maxlength: 2000 },
    correctionFeedback: { type: String, maxlength: 2000 },

    // Timestamps
    submittedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

// Indexes
instructorApplicationSchema.index({ user: 1 });
instructorApplicationSchema.index({ status: 1, createdAt: -1 });
instructorApplicationSchema.index({ nationalId: 1 }, { unique: true, sparse: true });
instructorApplicationSchema.index({ submittedAt: -1 });

// Virtual for age calculation from dateOfBirth
instructorApplicationSchema.virtual('age').get(function (this: IInstructorApplication) {
  if (!this.dateOfBirth) return undefined;
  const today = new Date();
  const birthDate = new Date(this.dateOfBirth);
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  return age;
});

// Virtual for checking if application can be edited
instructorApplicationSchema.virtual('isEditable').get(function (this: IInstructorApplication) {
  return ['DRAFT', 'REQUIRES_CORRECTION'].includes(this.status);
});

// Virtual for checking if application can be resubmitted
instructorApplicationSchema.virtual('isResubmittable').get(function (this: IInstructorApplication) {
  return ['REJECTED', 'REQUIRES_CORRECTION'].includes(this.status);
});

// Method to check if application can be edited
instructorApplicationSchema.methods.canEdit = function (this: IInstructorApplication): boolean {
  return ['DRAFT', 'REQUIRES_CORRECTION'].includes(this.status);
};

// Method to check if application can be resubmitted
instructorApplicationSchema.methods.canResubmit = function (this: IInstructorApplication): boolean {
  return ['REJECTED', 'REQUIRES_CORRECTION'].includes(this.status);
};

// Method to add review history entry
instructorApplicationSchema.methods.addReviewEntry = function (
  this: IInstructorApplication,
  status: InstructorApplicationStatus,
  adminId: mongoose.Types.ObjectId,
  adminName: string,
  comment?: string,
): void {
  this.reviewHistory.push({
    status,
    adminId,
    adminName,
    comment,
    createdAt: new Date(),
  });
};

// Pre-save validation
instructorApplicationSchema.pre<IInstructorApplication>('save', function (next) {
  // Normalize national ID
  if (this.nationalId) {
    this.nationalId = this.nationalId.replace(/\D/g, '');
  }

  // Validate dateOfBirth and check age boundaries
  if (this.dateOfBirth) {
    const birthDate = new Date(this.dateOfBirth);
    const today = new Date();

    if (birthDate > today) {
      return next(new Error('تاریخ تولد نمی‌تواند در آینده باشد'));
    }

    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    if (age < 18 || age > 100) {
      return next(new Error('سن باید بین ۱۸ تا ۱۰۰ سال باشد'));
    }
  }

  // Validate expertise entries
  if (this.expertise) {
    this.expertise = this.expertise
      .map((e) => e.trim())
      .filter((e) => e.length > 0)
      .slice(0, 20);
  }

  // Validate supporting documents count
  if (this.supportingDocuments && this.supportingDocuments.length > 20) {
    return next(new Error('حداکثر ۲۰ مدرک پشتیبانی قابل آپلود است'));
  }

  // Validate total upload size (50MB)
  if (this.supportingDocuments) {
    const totalSize = this.supportingDocuments.reduce(
      (sum: number, doc: ISupportingDocument) => sum + doc.size,
      0,
    );
    if (totalSize > 50 * 1024 * 1024) {
      return next(new Error('حجم کل فایل‌های آپلود شده نباید از ۵۰ مگابایت بیشتر باشد'));
    }
  }

  next();
});

const InstructorApplication: Model<IInstructorApplication> = mongoose.model<IInstructorApplication>(
  'InstructorApplication',
  instructorApplicationSchema,
);

export default InstructorApplication;
