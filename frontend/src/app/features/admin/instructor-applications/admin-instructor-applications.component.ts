import { Component, OnInit, OnDestroy, signal, computed, inject, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject, Subscription, firstValueFrom } from 'rxjs';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatPaginatorModule, MatPaginator, PageEvent } from '@angular/material/paginator';
import { MatSortModule, MatSort, Sort } from '@angular/material/sort';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatDialogModule } from '@angular/material/dialog';
import { MatProgressBarModule } from '@angular/material/progress-bar';

import {
  InstructorApplicationService,
  InstructorApplication,
  InstructorApplicationStatus,
  ApplicationStats,
} from '../../../core/services/instructor-application.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';

export type AdminActionType = 'APPROVE' | 'REJECT' | 'CORRECTION';

export interface ActionModalState {
  isOpen: boolean;
  type: AdminActionType | null;
  application: InstructorApplication | null;
  feedback: string;
  isSubmitting: boolean;
  errorMessage: string;
}

@Component({
  selector: 'app-admin-instructor-applications',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    MatTableModule,
    MatPaginatorModule,
    MatSortModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatMenuModule,
    MatDividerModule,
    MatDialogModule,
    MatProgressBarModule,
    ImageFallbackDirective,
  ],
  templateUrl: './admin-instructor-applications.component.html',
  styleUrl: './admin-instructor-applications.component.scss',
})
export class AdminInstructorApplicationsComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private applicationService = inject(InstructorApplicationService);
  private authService = inject(AuthService);
  private toast = inject(ToastService);

  @ViewChild(MatPaginator) paginator!: MatPaginator;
  @ViewChild(MatSort) sort!: MatSort;

  private searchSubject = new Subject<string>();
  private searchSubscription?: Subscription;

  // Data & Loading State
  applications = signal<InstructorApplication[]>([]);
  stats = signal<ApplicationStats | null>(null);
  isLoading = signal(false);
  isLoadingStats = signal(false);
  totalApplications = signal(0);
  currentPage = signal(1);
  pageSize = signal(20);

  // Filters & Sorting
  statusFilter = signal<InstructorApplicationStatus | ''>('');
  searchQuery = signal('');
  sortBy = signal('createdAt');
  sortOrder = signal<'asc' | 'desc'>('desc');

  // Action Modal State (replaces native confirm/prompt)
  actionModal = signal<ActionModalState>({
    isOpen: false,
    type: null,
    application: null,
    feedback: '',
    isSubmitting: false,
    errorMessage: '',
  });

  // Quick preset reasons for faster admin review
  correctionPresets: string[] = [
    'لطفاً تصویر مدارک تحصیلی را با کیفیت بالاتر بارگذاری نمایید.',
    'بیوگرافی و معرفی تخصصی بسیار کوتاه است؛ لطفاً آن را تکمیل کنید.',
    'سوابق کاری یا آموزشی مرتبط را با جزئیات بیشتر وارد نمایید.',
    'اطلاعات هویتی وارد شده با مدارک ارسالی همخوانی ندارد.',
  ];

  rejectPresets: string[] = [
    'عدم احراز شرایط و سابقه کافی جهت تدریس در پلتفرم.',
    'مدارک ارسالی نامعتبر یا غیرمرتبط با حوزه تخصصی انتخابی است.',
    'عدم تکمیل نواقص پرونده در مهلت مقرر.',
  ];

  // Table Configuration
  displayedColumns = [
    'applicant',
    'contact',
    'credentials',
    'expertise',
    'status',
    'submittedAt',
    'actions',
  ];
  dataSource = new MatTableDataSource<InstructorApplication>([]);

  // Status filter options
  statusOptions: { value: InstructorApplicationStatus | ''; label: string; icon: string }[] = [
    { value: '', label: 'همه وضعیت‌ها', icon: 'apps' },
    { value: 'PENDING_REVIEW', label: 'در انتظار بررسی', icon: 'hourglass_top' },
    { value: 'APPROVED', label: 'تایید شده', icon: 'verified' },
    { value: 'REQUIRES_CORRECTION', label: 'نیاز به اصلاح', icon: 'edit_note' },
    { value: 'REJECTED', label: 'رد شده', icon: 'cancel' },
    { value: 'DRAFT', label: 'پیش‌نویس', icon: 'drafts' },
  ];

  hasActiveFilters = computed(() => {
    return Boolean(this.searchQuery().trim() || this.statusFilter());
  });

  ngOnInit(): void {
    this.setupSearchDebounce();
    this.loadStats();
    this.loadApplications();
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
  }

  private setupSearchDebounce(): void {
    this.searchSubscription = this.searchSubject
      .pipe(debounceTime(350), distinctUntilChanged())
      .subscribe((query) => {
        this.searchQuery.set(query);
        this.currentPage.set(1);
        this.loadApplications();
      });
  }

  refreshAll(): void {
    this.loadStats();
    this.loadApplications();
  }

  loadStats(): void {
    this.isLoadingStats.set(true);
    this.applicationService.getApplicationStats().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.stats.set(res.data);
        }
        this.isLoadingStats.set(false);
      },
      error: (err) => {
        console.error('Failed to load stats:', err);
        this.isLoadingStats.set(false);
      },
    });
  }

  loadApplications(): void {
    this.isLoading.set(true);
    this.applicationService
      .getApplicationsForAdmin({
        status: this.statusFilter() || undefined,
        search: this.searchQuery().trim() || undefined,
        page: this.currentPage(),
        limit: this.pageSize(),
        sortBy: this.sortBy(),
        sortOrder: this.sortOrder(),
      })
      .subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.applications.set(res.data.applications || []);
            this.totalApplications.set(res.data.total || 0);
            this.dataSource.data = res.data.applications || [];
          }
          this.isLoading.set(false);
        },
        error: (err) => {
          console.error('Failed to load applications:', err);
          this.isLoading.set(false);
          this.toast.error('خطا در بارگذاری لیست درخواست‌ها');
        },
      });
  }

  // ==================== Filter & Pagination Handlers ====================

  onSearchInput(value: string): void {
    this.searchQuery.set(value);
    this.searchSubject.next(value);
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.searchSubject.next('');
  }

  onStatusFilterChange(status: InstructorApplicationStatus | ''): void {
    this.statusFilter.set(status);
    this.currentPage.set(1);
    this.loadApplications();
  }

  filterByStatCard(status: InstructorApplicationStatus | ''): void {
    if (this.statusFilter() === status) {
      this.statusFilter.set('');
    } else {
      this.statusFilter.set(status);
    }
    this.currentPage.set(1);
    this.loadApplications();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.statusFilter.set('');
    this.currentPage.set(1);
    this.loadApplications();
  }

  onPageChange(event: PageEvent): void {
    this.currentPage.set(event.pageIndex + 1);
    this.pageSize.set(event.pageSize);
    this.loadApplications();
  }

  onSortChange(event: Sort): void {
    if (!event.direction) {
      this.sortBy.set('createdAt');
      this.sortOrder.set('desc');
    } else {
      this.sortBy.set(event.active);
      this.sortOrder.set(event.direction as 'asc' | 'desc');
    }
    this.currentPage.set(1);
    this.loadApplications();
  }

  // ==================== Admin Action Modal ====================

  openActionModal(type: AdminActionType, application: InstructorApplication, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.actionModal.set({
      isOpen: true,
      type,
      application,
      feedback: '',
      isSubmitting: false,
      errorMessage: '',
    });
  }

  closeActionModal(): void {
    if (this.actionModal().isSubmitting) return;
    this.actionModal.set({
      isOpen: false,
      type: null,
      application: null,
      feedback: '',
      isSubmitting: false,
      errorMessage: '',
    });
  }

  updateModalFeedback(value: string): void {
    this.actionModal.update((state) => ({
      ...state,
      feedback: value,
      errorMessage: '',
    }));
  }

  applyPresetReason(preset: string): void {
    const current = this.actionModal().feedback.trim();
    const updated = current ? `${current}\n${preset}` : preset;
    this.updateModalFeedback(updated);
  }

  async confirmModalAction(): Promise<void> {
    const state = this.actionModal();
    if (!state.application || !state.type || state.isSubmitting) return;

    const feedback = state.feedback.trim();

    if ((state.type === 'REJECT' || state.type === 'CORRECTION') && feedback.length < 5) {
      this.actionModal.update((s) => ({
        ...s,
        errorMessage: 'لطفاً دلیل یا توضیحات را وارد کنید (حداقل ۵ کاراکتر).',
      }));
      return;
    }

    this.actionModal.update((s) => ({ ...s, isSubmitting: true, errorMessage: '' }));

    try {
      const appId = state.application._id;

      if (state.type === 'APPROVE') {
        await firstValueFrom(this.applicationService.approveApplication(appId));
        this.toast.success(`درخواست «${state.application.fullName}» تایید شد و نقش مدرس فعال گردید.`);
      } else if (state.type === 'REJECT') {
        await firstValueFrom(this.applicationService.rejectApplication(appId, feedback));
        this.toast.success(`درخواست «${state.application.fullName}» رد شد.`);
      } else if (state.type === 'CORRECTION') {
        await firstValueFrom(this.applicationService.requestCorrections(appId, feedback));
        this.toast.success(`درخواست اصلاح برای «${state.application.fullName}» ارسال شد.`);
      }

      this.actionModal.update((s) => ({ ...s, isSubmitting: false }));
      this.closeActionModal();
      this.loadApplications();
      this.loadStats();
    } catch (error: any) {
      console.error('Admin action error:', error);
      const msg = error?.error?.message || 'خطا در ثبت عملیات. لطفاً مجدداً تلاش کنید.';
      this.actionModal.update((s) => ({
        ...s,
        isSubmitting: false,
        errorMessage: msg,
      }));
      this.toast.error(msg);
    }
  }

  viewDetails(application: InstructorApplication, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    this.router.navigate(['/admin/instructor-applications', application._id]);
  }

  // ==================== Template Helpers ====================

  getStatusLabel(status: InstructorApplicationStatus): string {
    const labels: Record<InstructorApplicationStatus, string> = {
      NOT_APPLIED: 'ثبت نشده',
      DRAFT: 'پیش‌نویس',
      PENDING_REVIEW: 'در انتظار بررسی',
      APPROVED: 'تایید شده',
      REJECTED: 'رد شده',
      REQUIRES_CORRECTION: 'نیاز به اصلاح',
    };
    return labels[status] || status;
  }

  getStatusTheme(status: InstructorApplicationStatus): string {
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

  getStatusIcon(status: InstructorApplicationStatus): string {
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

  formatDate(date: string | Date | undefined): string {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  }

  formatTime(date: string | Date | undefined): string {
    if (!date) return '';
    return new Date(date).toLocaleTimeString('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  getVisibleExpertise(expertise: string[] | undefined): string[] {
    if (!expertise || expertise.length === 0) return [];
    return expertise.slice(0, 2);
  }

  getExtraExpertiseCount(expertise: string[] | undefined): number {
    if (!expertise || expertise.length <= 2) return 0;
    return expertise.length - 2;
  }

  getExpertiseTooltip(expertise: string[] | undefined): string {
    if (!expertise || expertise.length === 0) return '';
    return expertise.join('، ');
  }

  getAvatarUrl(app: InstructorApplication): string | null {
    return app.profilePhoto?.url || (app.user as any)?.avatar || null;
  }

  trackById(index: number, app: InstructorApplication): string {
    return app._id;
  }
}