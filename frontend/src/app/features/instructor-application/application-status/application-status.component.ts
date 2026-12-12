import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatListModule } from '@angular/material/list';
import { MatTooltipModule } from '@angular/material/tooltip';
import { firstValueFrom } from 'rxjs';

import { JalaliDatePipe } from '../../../shared/pipes/jalali-date.pipe';
import {
  InstructorApplicationService,
  InstructorApplication,
  InstructorApplicationStatus,
} from '../../../core/services/instructor-application.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';

@Component({
  selector: 'app-application-status',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatDividerModule,
    MatExpansionModule,
    MatListModule,
    MatTooltipModule,
    ImageFallbackDirective,
    JalaliDatePipe,
  ],
  templateUrl: './application-status.component.html',
  styleUrl: './application-status.component.scss',
})
export class ApplicationStatusComponent implements OnInit {
  private router = inject(Router);
  private applicationService = inject(InstructorApplicationService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  application = signal<InstructorApplication | null>(null);
  isLoading = signal(true);
  isRefreshing = signal(false);
  isResubmitting = signal(false);

  // گام‌های فرآیند بررسی جهت نمایش در نوار پیشرفت
  pipelineSteps = [
    { key: 'DRAFT', label: 'ثبت اطلاعات', icon: 'edit_document' },
    { key: 'PENDING_REVIEW', label: 'در صف ارزیابی', icon: 'manage_search' },
    { key: 'RESULT', label: 'نتیجه بررسی', icon: 'fact_check' },
    { key: 'APPROVED', label: 'فعال‌سازی پنل مدرس', icon: 'workspace_premium' },
  ];

  // محاسبه سن از روی فیلد age یا تاریخ تولد
  applicantAge = computed(() => {
    const app = this.application();
    if (!app) return null;
    if (app.age && app.age > 0) return app.age;
    if (!app.dateOfBirth) return null;

    const birthDate = new Date(app.dateOfBirth);
    if (isNaN(birthDate.getTime())) return null;
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age >= 0 ? age : null;
  });

  ngOnInit(): void {
    this.loadApplication();
  }

  loadApplication(isRefresh = false): void {
    if (isRefresh) {
      this.isRefreshing.set(true);
    } else {
      this.isLoading.set(true);
    }

    this.applicationService.getMyApplication().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.application.set(res.data);
        }
        this.isLoading.set(false);
        this.isRefreshing.set(false);
        if (isRefresh) {
          this.toast.success('وضعیت درخواست بروزرسانی شد');
        }
      },
      error: (err) => {
        console.error('Failed to load application:', err);
        this.isLoading.set(false);
        this.isRefreshing.set(false);
        if (isRefresh) {
          this.toast.error('خطا در دریافت اطلاعات');
        }
      },
    });
  }

  // ==================== Pipeline & Status Helpers ====================

  getPipelineStage(): number {
    const status = this.application()?.status;
    switch (status) {
      case 'NOT_APPLIED':
        return 0;
      case 'DRAFT':
        return 1;
      case 'PENDING_REVIEW':
        return 2;
      case 'REQUIRES_CORRECTION':
      case 'REJECTED':
        return 3;
      case 'APPROVED':
        return 4;
      default:
        return 1;
    }
  }

  isStepDone(stepIndex: number): boolean {
    const stage = this.getPipelineStage();
    if (stage === 4) return true;
    return stepIndex + 1 < stage;
  }

  isStepCurrent(stepIndex: number): boolean {
    const stage = this.getPipelineStage();
    if (stage === 4) return false;
    return stepIndex + 1 === stage;
  }

  isStepError(stepIndex: number): boolean {
    const status = this.application()?.status;
    return stepIndex === 2 && (status === 'REJECTED' || status === 'REQUIRES_CORRECTION');
  }

  getStatusLabel(status: InstructorApplicationStatus): string {
    const labels: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'درخواست ثبت نشده',
      DRAFT: 'پیش‌نویس (تکمیل نشده)',
      PENDING_REVIEW: 'در انتظار بررسی داوران',
      APPROVED: 'تایید نهایی شده',
      REJECTED: 'رد شده',
      REQUIRES_CORRECTION: 'نیازمند اصلاح و بازبینی',
    };
    return labels[status] || status;
  }

  getStatusIcon(status: InstructorApplicationStatus): string {
    const icons: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'assignment_late',
      DRAFT: 'edit_note',
      PENDING_REVIEW: 'hourglass_top',
      APPROVED: 'verified',
      REJECTED: 'cancel',
      REQUIRES_CORRECTION: 'build_circle',
    };
    return icons[status] || 'help_outline';
  }

  getStatusTheme(status: InstructorApplicationStatus): string {
    const themes: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'theme-neutral',
      DRAFT: 'theme-draft',
      PENDING_REVIEW: 'theme-pending',
      APPROVED: 'theme-approved',
      REJECTED: 'theme-rejected',
      REQUIRES_CORRECTION: 'theme-correction',
    };
    return themes[status] || 'theme-neutral';
  }

  getStatusColor(status: InstructorApplicationStatus): 'primary' | 'accent' | 'warn' | undefined {
    const colors: Record<InstructorApplicationStatus, 'primary' | 'accent' | 'warn'> = {
      NOT_APPLIED: 'accent',
      DRAFT: 'accent',
      PENDING_REVIEW: 'warn',
      APPROVED: 'primary',
      REJECTED: 'warn',
      REQUIRES_CORRECTION: 'accent',
    };
    return colors[status];
  }

  getStatusDescription(status: InstructorApplicationStatus): string {
    const descriptions: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'شما هنوز درخواستی برای پیوستن به جمع مدرسان ثبت نکرده‌اید.',
      DRAFT:
        'اطلاعات شما به صورت پیش‌نویس ذخیره شده است. جهت بررسی توسط تیم ارزیابی، فرم را تکمیل و ارسال نهایی کنید.',
      PENDING_REVIEW:
        'درخواست شما با موفقیت ثبت شده و در صف بررسی کارشناسان آموزش قرار دارد. نتیجه از طریق ایمیل و همین صفحه اطلاع‌رسانی خواهد شد.',
      APPROVED:
        'تبریک! صلاحیت علمی و حرفه‌ای شما تایید شده است. اکنون می‌توانید وارد پنل مدرس شوید و دوره‌های خود را ایجاد کنید.',
      REJECTED:
        'متأسفانه درخواست شما در این مرحله مورد تایید قرار نگرفت. می‌توانید دلایل ذکر شده را مطالعه و پس از رفع نواقص، مجدداً اقدام نمایید.',
      REQUIRES_CORRECTION:
        'کارشناسان بررسی مواردی را جهت تکمیل یا اصلاح مشخص کرده‌اند. لطفاً توضیحات زیر را مطالعه کرده و اطلاعات خود را ویرایش کنید.',
    };
    return descriptions[status] || '';
  }

  isEditable(): boolean {
    const app = this.application();
    if (!app) return false;
    return app.isEditable || ['DRAFT', 'REQUIRES_CORRECTION'].includes(app.status);
  }

  canResubmit(): boolean {
    const app = this.application();
    if (!app) return false;
    return app.isResubmittable || ['REJECTED', 'REQUIRES_CORRECTION'].includes(app.status);
  }

  isDraft(): boolean {
    return this.application()?.status === 'DRAFT';
  }

  isPendingReview(): boolean {
    return this.application()?.status === 'PENDING_REVIEW';
  }

  isRejected(): boolean {
    return this.application()?.status === 'REJECTED';
  }

  isRequiresCorrection(): boolean {
    return this.application()?.status === 'REQUIRES_CORRECTION';
  }

  isApproved(): boolean {
    return this.application()?.status === 'APPROVED';
  }

  hasApplication(): boolean {
    return this.application() !== null;
  }

  getEditButtonLabel(): string {
    if (this.isDraft()) {
      return 'تکمیل اطلاعات درخواست';
    }
    if (this.isRequiresCorrection()) {
      return 'اصلاح اطلاعات درخواست';
    }
    return 'ویرایش و تکمیل درخواست';
  }

  getSortedReviewHistory(): any[] {
    const app = this.application();
    if (!app?.reviewHistory || app.reviewHistory.length === 0) {
      return [];
    }
    return [...app.reviewHistory].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
  }

  getLatestReviewDate(): string | Date | undefined {
    const app = this.application();
    if (!app?.reviewedAt) return undefined;
    return app.reviewedAt;
  }

  // ==================== Actions ====================

  goToApplicationForm(): void {
    this.router.navigate(['/instructor-application']);
  }

  async resubmitApplication(): Promise<void> {
    this.isResubmitting.set(true);
    try {
      await firstValueFrom(this.applicationService.resubmitApplication());
      this.toast.success('درخواست شما با موفقیت مجدداً ارسال شد');
      this.loadApplication();
    } catch (error: any) {
      console.error('Resubmit error:', error);
      this.toast.error(error?.error?.message || 'خطا در ارسال مجدد درخواست');
    } finally {
      this.isResubmitting.set(false);
    }
  }

  goToInstructorDashboard(): void {
    this.router.navigate(['/instructor/dashboard']);
  }

  // ==================== Template Helpers ====================

  formatDate(date: string | Date | undefined, includeTime = false): string {
    if (!date) return '—';
    const d = new Date(date);
    if (isNaN(d.getTime())) return '—';

    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    };
    return d.toLocaleDateString('fa-IR', options);
  }

  getActivityTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      teaching: 'تدریس و آموزش',
      research: 'پژوهش و تحقیق',
      project: 'پروژه اجرایی',
      publication: 'تالیف و انتشارات',
      professional: 'فعالیت حرفه‌ای',
      educational: 'تولید محتوای آموزشی',
      other: 'سایر فعالیت‌ها',
    };
    return labels[type] || type;
  }

  getActivityTypeIcon(type: string): string {
    const icons: Record<string, string> = {
      teaching: 'co_present',
      research: 'science',
      project: 'rocket_launch',
      publication: 'menu_book',
      professional: 'business_center',
      educational: 'video_library',
      other: 'workspace_premium',
    };
    return icons[type] || 'workspace_premium';
  }

  getActivityTypeColor(type: string): 'primary' | 'accent' | 'warn' {
    const colors: Record<string, 'primary' | 'accent' | 'warn'> = {
      teaching: 'primary',
      research: 'accent',
      project: 'warn',
      publication: 'primary',
      professional: 'accent',
      educational: 'warn',
      other: 'primary',
    };
    return colors[type] || 'primary';
  }

  getGenderLabel(gender?: string): string {
    if (!gender) return '—';
    const labels: Record<string, string> = {
      male: 'مرد',
      female: 'زن',
      other: 'سایر',
    };
    return labels[gender] || gender;
  }

  getReviewerName(): string {
    const app = this.application();
    if (!app) return 'تیم ارزیابی و نظارت';

    if (app.reviewHistory && app.reviewHistory.length > 0) {
      const adminEntries = app.reviewHistory.filter((h) => h.adminName && h.adminName !== 'سیستم');
      if (adminEntries.length > 0) {
        return adminEntries[adminEntries.length - 1].adminName;
      }
    }
    return 'تیم ارزیابی و نظارت';
  }

  formatFileSize(bytes: number): string {
    if (!bytes) return '۰ بایت';
    if (bytes < 1024) return `${bytes} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
  }

  trackByIndex(index: number): number {
    return index;
  }
}
