import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment.development';
import { ApiResponse } from '../models/api-response.model';

// ==================== Types ====================

export type InstructorApplicationStatus =
  | 'NOT_APPLIED'
  | 'DRAFT'
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'REJECTED'
  | 'REQUIRES_CORRECTION';

export interface EducationalEntry {
  _id?: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  description?: string;
}

export interface ProfessionalEntry {
  _id?: string;
  organization: string;
  position: string;
  startDate: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  description?: string;
}

export interface ActivityEntry {
  _id?: string;
  title: string;
  description: string;
  type: 'teaching' | 'research' | 'project' | 'publication' | 'professional' | 'educational' | 'other';
  startDate?: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  links?: string[]; // URLs related to the activity
  documents?: SupportingDocument[]; // Uploaded files for the activity
}

export interface SupportingDocument {
  _id?: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  publicId: string;
  uploadedAt: string | Date;
}

export interface ReviewHistoryEntry {
  _id?: string;
  status: InstructorApplicationStatus;
  adminId: string;
  adminName: string;
  comment?: string;
  createdAt: string | Date;
}

export interface InstructorApplication {
  _id: string;
  user: string | { _id: string; fullName: string; email: string; avatar?: string; role: string };
  status: InstructorApplicationStatus;

  // Personal Information
  fullName: string;
  nationalId?: string;
  email: string;
  phone?: string;
  dateOfBirth?: string | Date;
  age: number;
  gender: 'male' | 'female' | 'other';
  profilePhoto?: SupportingDocument;

  // Expertise
  expertise: string[];

  // Educational History
  education: EducationalEntry[];

  // Professional History
  professionalExperience: ProfessionalEntry[];

  // Important Activities
  activities: ActivityEntry[];

  // Supporting Documents
  supportingDocuments: SupportingDocument[];

  // Review History
  reviewHistory: ReviewHistoryEntry[];

  // Current review info
  reviewedBy?: string;
  reviewedAt?: string | Date;
  rejectionReason?: string;
  correctionFeedback?: string;

  // Timestamps
  submittedAt?: string | Date;
  createdAt: string | Date;
  updatedAt: string | Date;

  // Virtuals
  isEditable?: boolean;
  isResubmittable?: boolean;
}

export interface AdminApplicationListResponse {
  applications: InstructorApplication[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ApplicationStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  requiresCorrection: number;
  draft: number;
}

export interface NationalIdValidationResponse {
  valid: boolean;
}

export interface PersonalInfoUpdate {
  fullName?: string;
  nationalId?: string;
  dateOfBirth?: string | Date;
  gender?: 'male' | 'female' | 'other';
}

export interface ExpertiseUpdate {
  expertise: string[];
}

export interface EducationCreate {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  description?: string;
}

export interface ProfessionalExperienceCreate {
  organization: string;
  position: string;
  startDate: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  description?: string;
}

export interface ActivityCreate {
  title: string;
  description: string;
  type: 'teaching' | 'research' | 'project' | 'publication' | 'professional' | 'educational' | 'other';
  startDate?: string | Date;
  endDate?: string | Date;
  isCurrent: boolean;
  links?: string[]; // URLs related to the activity
  documents?: File[]; // Files to upload for the activity
}

export interface AdminActionRequest {
  reason?: string;
  feedback?: string;
}

export interface AdminListFilters {
  status?: InstructorApplicationStatus;
  search?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

// ==================== Service ====================

@Injectable({ providedIn: 'root' })
export class InstructorApplicationService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/instructor-applications`;

  // ==================== Applicant Endpoints ====================

  /**
   * GET /api/v1/instructor-applications/me
   * Get current user's application
   */
  getMyApplication(): Observable<ApiResponse<InstructorApplication | null>> {
    return this.http.get<ApiResponse<InstructorApplication | null>>(`${this.apiUrl}/me`);
  }

  /**
   * PUT /api/v1/instructor-applications/me/personal-info
   * Update personal information
   */
  updatePersonalInfo(data: PersonalInfoUpdate): Observable<ApiResponse<InstructorApplication>> {
    return this.http.put<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/personal-info`, data);
  }

  /**
   * POST /api/v1/instructor-applications/me/profile-photo
   * Upload profile photo
   */
  uploadProfilePhoto(file: File): Observable<ApiResponse<SupportingDocument>> {
    const formData = new FormData();
    formData.append('profilePhoto', file);
    return this.http.post<ApiResponse<SupportingDocument>>(`${this.apiUrl}/me/profile-photo`, formData);
  }

  /**
   * PUT /api/v1/instructor-applications/me/expertise
   * Update expertise areas
   */
  updateExpertise(data: ExpertiseUpdate): Observable<ApiResponse<InstructorApplication>> {
    return this.http.put<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/expertise`, data);
  }

  /**
   * POST /api/v1/instructor-applications/me/education
   * Add educational entry
   */
  addEducation(data: EducationCreate): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/education`, data);
  }

  /**
   * PUT /api/v1/instructor-applications/me/education/:entryId
   * Update educational entry
   */
  updateEducation(entryId: string, data: Partial<EducationCreate>): Observable<ApiResponse<InstructorApplication>> {
    return this.http.put<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/education/${entryId}`, data);
  }

  /**
   * DELETE /api/v1/instructor-applications/me/education/:entryId
   * Delete educational entry
   */
  deleteEducation(entryId: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.delete<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/education/${entryId}`);
  }

  /**
   * POST /api/v1/instructor-applications/me/professional-experience
   * Add professional experience entry
   */
  addProfessionalExperience(data: ProfessionalExperienceCreate): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/professional-experience`, data);
  }

  /**
   * PUT /api/v1/instructor-applications/me/professional-experience/:entryId
   * Update professional experience entry
   */
  updateProfessionalExperience(entryId: string, data: Partial<ProfessionalExperienceCreate>): Observable<ApiResponse<InstructorApplication>> {
    return this.http.put<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/professional-experience/${entryId}`, data);
  }

  /**
   * DELETE /api/v1/instructor-applications/me/professional-experience/:entryId
   * Delete professional experience entry
   */
  deleteProfessionalExperience(entryId: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.delete<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/professional-experience/${entryId}`);
  }

  /**
   * POST /api/v1/instructor-applications/me/activities
   * Add activity entry
   */
  addActivity(data: ActivityCreate): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/activities`, data);
  }

  /**
   * PUT /api/v1/instructor-applications/me/activities/:entryId
   * Update activity entry
   */
  updateActivity(entryId: string, data: Partial<ActivityCreate>): Observable<ApiResponse<InstructorApplication>> {
    return this.http.put<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/activities/${entryId}`, data);
  }

  /**
   * DELETE /api/v1/instructor-applications/me/activities/:entryId
   * Delete activity entry
   */
  deleteActivity(entryId: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.delete<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/activities/${entryId}`);
  }

  /**
   * POST /api/v1/instructor-applications/me/supporting-documents
   * Upload supporting document
   */
  uploadSupportingDocument(file: File): Observable<ApiResponse<SupportingDocument>> {
    const formData = new FormData();
    formData.append('document', file);
    return this.http.post<ApiResponse<SupportingDocument>>(`${this.apiUrl}/me/supporting-documents`, formData);
  }

  /**
   * DELETE /api/v1/instructor-applications/me/supporting-documents/:documentId
   * Delete supporting document
   */
  deleteSupportingDocument(documentId: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.delete<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/supporting-documents/${documentId}`);
  }

  /**
   * POST /api/v1/instructor-applications/me/submit
   * Submit application for review
   */
  submitApplication(): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/submit`, {});
  }

  /**
   * POST /api/v1/instructor-applications/me/resubmit
   * Resubmit application after correction/rejection
   */
  resubmitApplication(): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/me/resubmit`, {});
  }

  // ==================== Admin Endpoints ====================

  /**
   * GET /api/v1/instructor-applications/admin/stats
   * Get application statistics (admin only)
   */
  getApplicationStats(): Observable<ApiResponse<ApplicationStats>> {
    return this.http.get<ApiResponse<ApplicationStats>>(`${this.apiUrl}/admin/stats`);
  }

  /**
   * GET /api/v1/instructor-applications/admin
   * Get all applications with filters (admin only)
   */
  getApplicationsForAdmin(filters: AdminListFilters = {}): Observable<ApiResponse<AdminApplicationListResponse>> {
    const params = new URLSearchParams();
    if (filters.status) params.set('status', filters.status);
    if (filters.search) params.set('search', filters.search);
    if (filters.page) params.set('page', filters.page.toString());
    if (filters.limit) params.set('limit', filters.limit.toString());
    if (filters.sortBy) params.set('sortBy', filters.sortBy);
    if (filters.sortOrder) params.set('sortOrder', filters.sortOrder);

    return this.http.get<ApiResponse<AdminApplicationListResponse>>(`${this.apiUrl}/admin?${params.toString()}`);
  }

  /**
   * GET /api/v1/instructor-applications/admin/:id
   * Get application details (admin only)
   */
  getApplicationById(id: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.get<ApiResponse<InstructorApplication>>(`${this.apiUrl}/admin/${id}`);
  }

  /**
   * POST /api/v1/instructor-applications/admin/:id/approve
   * Approve application (admin only)
   */
  approveApplication(id: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/admin/${id}/approve`, {});
  }

  /**
   * POST /api/v1/instructor-applications/admin/:id/reject
   * Reject application (admin only)
   */
  rejectApplication(id: string, reason: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/admin/${id}/reject`, { reason });
  }

  /**
   * POST /api/v1/instructor-applications/admin/:id/request-corrections
   * Request corrections (admin only)
   */
  requestCorrections(id: string, feedback: string): Observable<ApiResponse<InstructorApplication>> {
    return this.http.post<ApiResponse<InstructorApplication>>(`${this.apiUrl}/admin/${id}/request-corrections`, { feedback });
  }

  /**
   * DELETE /api/v1/instructor-applications/admin/:id
   * Delete application (admin only)
   */
  deleteApplication(id: string): Observable<ApiResponse<null>> {
    return this.http.delete<ApiResponse<null>>(`${this.apiUrl}/admin/${id}`);
  }

  // ==================== Utility Endpoints ====================

  /**
   * POST /api/v1/instructor-applications/validate-national-id
   * Validate Iranian national ID
   */
  validateNationalId(nationalId: string): Observable<ApiResponse<NationalIdValidationResponse>> {
    return this.http.post<ApiResponse<NationalIdValidationResponse>>(`${this.apiUrl}/validate-national-id`, { nationalId });
  }
}

export default InstructorApplicationService;