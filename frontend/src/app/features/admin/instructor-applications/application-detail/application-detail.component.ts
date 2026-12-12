import { Component, OnInit, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';

import {
  InstructorApplicationService,
  InstructorApplication,
  InstructorApplicationStatus,
} from '../../../../core/services/instructor-application.service';
import { AuthService } from '../../../../core/services/auth.service';
import { ToastService } from '../../../../core/services/toast.service';
import { JalaliDatePipe } from '../../../../shared/pipes/jalali-date.pipe';
import { ImageFallbackDirective } from '../../../../shared/directives/image-fallback.directive';

export type DetailActionType = 'approve' | 'reject' | 'correction';

@Component({
  selector: 'app-application-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatDividerModule,
    MatTooltipModule,
    MatMenuModule,
    JalaliDatePipe,
    ImageFallbackDirective,
  ],
  templateUrl: './application-detail.component.html',
  styleUrl: './application-detail.component.scss',
})
export class ApplicationDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private applicationService = inject(InstructorApplicationService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  application = signal<InstructorApplication | null>(null);
  isLoading = signal(true);
  isActionLoading = signal(false);

  // Modal State
  actionType = signal<DetailActionType | null>(null);
  feedbackText = signal('');
  modalErrorMessage = signal('');

  // Quick Preset Reasons
  correctionPresets: string[] = [
    'لطفاً تصویر مدارک تحصیلی یا گواهی‌های تخصصی را با کیفیت خوانا بارگذاری نمایید.',
    'بخش سوابق شغلی و تدریس بسیار کوتاه است؛ لطفاً جزئیات بیشتری ذکر کنید.',
    'اطلاعات تماس یا کد ملی وارد شده نیاز به بازبینی و اصلاح دارد.',
    'لطفاً لینک پروژه‌ها یا نمونه‌کارها را در توضیحات فعالیت‌ها درج کنید.',
  ];

  rejectPresets: string[] = [
    'عدم احراز حداقل شرایط علمی و تجربی مورد نیاز جهت تدریس در پلتفرم.',
    'عدم همخوانی مدارک ارائه شده با رشته یا حوزه‌های تخصصی تدریس.',
    'انقضا یا نامعتبر بودن مدارک هویتی و تخصصی ارسال‌شده.',
  ];

  // Computed Properties
  applicantAge = computed(() => {
    const app = this.application();
    if (!app) return null;
    if (app.age) return app.age;
    if (app.dateOfBirth) {
      const birth = new Date(app.dateOfBirth);
      const diffMs = Date.now() - birth.getTime();
      const ageDate = new Date(diffMs);
      return Math.abs(ageDate.getUTCFullYear() - 1970);
    }
    return null;
  });

  allDocuments = computed(() => {
    const app = this.application();
    if (!app) return [];
    return app.supportingDocuments || (app as any).documents || [];
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadApplication(id);
    } else {
      this.toast.error('شناسه درخواست معتبر نمی‌باشد');
      this.goBack();
    }
  }

  loadApplication(id: string): void {
    this.isLoading.set(true);
    this.applicationService.getApplicationById(id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.application.set(res.data);
        } else {
          this.toast.error('درخواست مورد نظر یافت نشد');
          this.goBack();
        }
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load application:', err);
        this.toast.error('خطا در بارگذاری جزئیات درخواست');
        this.goBack();
        this.isLoading.set(false);
      },
    });
  }

  // ==================== Modal Controls ====================

  openActionModal(type: DetailActionType): void {
    this.actionType.set(type);
    this.feedbackText.set('');
    this.modalErrorMessage.set('');
  }

  closeActionModal(): void {
    if (this.isActionLoading()) return;
    this.actionType.set(null);
    this.feedbackText.set('');
    this.modalErrorMessage.set('');
  }

  applyPreset(preset: string): void {
    const current = this.feedbackText().trim();
    this.feedbackText.set(current ? `${current}\n${preset}` : preset);
    this.modalErrorMessage.set('');
  }

  // ==================== Admin Actions Execution ====================

  async confirmAction(): Promise<void> {
    const app = this.application();
    const type = this.actionType();
    if (!app || !type || this.isActionLoading()) return;

    const feedback = this.feedbackText().trim();

    if ((type === 'reject' || type === 'correction') && feedback.length < 5) {
      this.modalErrorMessage.set(
        'لطفاً دلیل یا موارد درخواستی را به صورت کامل (حداقل ۵ کاراکتر) وارد نمایید.',
      );
      return;
    }

    this.isActionLoading.set(true);
    this.modalErrorMessage.set('');

    try {
      if (type === 'approve') {
        await firstValueFrom(this.applicationService.approveApplication(app._id));
        this.toast.success(`درخواست «${app.fullName}» تایید و نقش مدرس با موفقیت فعال شد`);
      } else if (type === 'reject') {
        await firstValueFrom(this.applicationService.rejectApplication(app._id, feedback));
        this.toast.success(`درخواست «${app.fullName}» رد شد`);
      } else if (type === 'correction') {
        await firstValueFrom(this.applicationService.requestCorrections(app._id, feedback));
        this.toast.success(`درخواست اصلاح برای «${app.fullName}» ارسال گردید`);
      }

      this.closeActionModal();
      this.loadApplication(app._id);
    } catch (error: any) {
      console.error('Action execution error:', error);
      const msg = error?.error?.message || 'خطا در ثبت عملیات. لطفاً مجدداً تلاش نمایید.';
      this.modalErrorMessage.set(msg);
      this.toast.error(msg);
    } finally {
      this.isActionLoading.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/admin/instructor-applications']);
  }

  // ==================== Template Helpers ====================

  getStatusLabel(status?: InstructorApplicationStatus): string {
    if (!status) return 'نامشخص';
    const labels: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'درخواست داده نشده',
      DRAFT: 'پیش‌نویس',
      PENDING_REVIEW: 'در انتظار بررسی',
      APPROVED: 'تایید شده',
      REJECTED: 'رد شده',
      REQUIRES_CORRECTION: 'نیاز به اصلاح',
    };
    return labels[status] || status;
  }

  getStatusIcon(status?: InstructorApplicationStatus): string {
    if (!status) return 'help_outline';
    const icons: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'assignment_late',
      DRAFT: 'edit_document',
      PENDING_REVIEW: 'hourglass_top',
      APPROVED: 'verified',
      REJECTED: 'cancel',
      REQUIRES_CORRECTION: 'build_circle',
    };
    return icons[status] || 'help_outline';
  }

  getStatusTheme(status?: InstructorApplicationStatus): string {
    if (!status) return 'neutral';
    const themes: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'neutral',
      DRAFT: 'neutral',
      PENDING_REVIEW: 'warning',
      APPROVED: 'success',
      REJECTED: 'danger',
      REQUIRES_CORRECTION: 'orange',
    };
    return themes[status] || 'neutral';
  }

  formatDate(date: string | Date | undefined): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }

  formatDateTime(date: string | Date | undefined): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getActivityTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      teaching: 'تدریس و آموزش',
      research: 'پژوهش و مقاله',
      project: 'پروژه عملیاتی',
      publication: 'تالیف و انتشار کتاب',
      professional: 'فعالیت حرفه‌ای',
      educational: 'کارگاه آموزشی',
      other: 'سایر موارد',
    };
    return labels[type] || type;
  }

  getGenderLabel(gender?: string): string {
    if (!gender) return 'ثبت نشده';
    const labels: Record<string, string> = {
      male: 'مرد',
      female: 'زن',
      other: 'سایر',
    };
    return labels[gender] || gender;
  }

  formatFileSize(bytes?: number): string {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} بایت`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} کیلوبایت`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} مگابایت`;
  }

  isPdf(mime?: string, filename?: string): boolean {
    if (mime?.includes('pdf')) return true;
    return !!filename?.toLowerCase().endsWith('.pdf');
  }

  getAvatarUrl(app: InstructorApplication | null): string | null {
    if (!app) return null;
    return app.profilePhoto?.url || (app.user as any)?.avatar || null;
  }
}
