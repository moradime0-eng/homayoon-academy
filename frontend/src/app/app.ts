import { Component, OnInit, effect, inject, computed, signal, OnDestroy, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs/operators';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { FooterComponent } from './shared/components/footer/footer.component';
import { LoadingSpinnerComponent } from './shared/components/loading-spinner/loading-spinner.component';
import { ToastComponent } from './shared/components/toast/toast.component';
import { loadingState } from './core/interceptors/loading.interceptor';
import { TenantService } from './core/services/tenant.service';
import { SocketService } from './core/services/socket.service';
import { AuthService } from './core/services/auth.service';
import { ActivitySnackbarComponent } from './shared/components/activity-snackbar/activity-snackbar.component';
import { CampaignBannerComponent } from './shared/components/campaign-banner/campaign-banner.component';
import { CampaignService } from './core/services/campaign.service';
import { GlobalTicketWidgetComponent } from './shared/components/global-ticket-widget/global-ticket-widget.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    NavbarComponent,
    FooterComponent,
    LoadingSpinnerComponent,
    ToastComponent,
    ActivitySnackbarComponent,
    CampaignBannerComponent,
    GlobalTicketWidgetComponent,
  ],
  template: `
    <!-- نوار هدر و بنرها فقط در صفحات غیر تمام‌صفحه نمایش داده می‌شوند -->
    @if (!hideHeader()) {
      <div class="sticky-header">
        @if (shouldShowBanner()) {
          <app-campaign-banner></app-campaign-banner>
        }
        <app-navbar></app-navbar>
      </div>
      <app-activity-snackbar></app-activity-snackbar>
    }

    <app-loading-spinner
      *ngIf="isLoading"
      class="global-loading-indicator"
      [overlay]="false"
      [diameter]="24"
      message="در حال ارتباط با سرور..."
    ></app-loading-spinner>

    <main class="main-content" [class.full-page]="hideFooter()" [class.fullscreen]="hideHeader()">
      <router-outlet></router-outlet>
    </main>

    @if (!hideFooter()) {
      <app-footer></app-footer>
    }

    <app-toast></app-toast>

    <!-- ویجت شناور تیکت فقط در صفحات عادی -->
    @if (!hideHeader()) {
      <app-global-ticket-widget></app-global-ticket-widget>
    }
  `,
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        min-height: 100vh;
        width: 100%;
      }

      .global-loading-indicator {
        position: fixed;
        bottom: 1rem;
        left: 1rem;
        z-index: 10000;
        pointer-events: none;
      }

      .sticky-header {
        position: sticky;
        top: 0;
        z-index: 1001;
        width: 100%;
      }

      .main-content {
        flex: 1 1 auto;
        min-height: calc(100vh - 64px - 300px);
      }

      .main-content.full-page {
        min-height: auto;
      }

      .main-content.fullscreen {
        min-height: 100vh;
        height: 100vh;
        padding: 0;
        margin: 0;
        overflow: hidden;
      }
    `,
  ],
})
export class AppComponent implements OnInit, OnDestroy {
  /** مخفی کردن نوار هدر (نوبار + بنر + اعلان‌ها + ویجت تیکت) */
  readonly hideHeader = signal(false);

  /** مخفی کردن فوتر سایت */
  readonly hideFooter = signal(false);

  private router = inject(Router);
  private campaignService = inject(CampaignService);
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);
  private campaignPollInterval?: any;

  shouldShowBanner = computed(() => {
    return this.campaignService.hasActiveCampaign();
  });

  constructor(
    private tenantService: TenantService,
    private socketService: SocketService,
  ) {
    // بررسی تغییرات مسیر برای تعیین وضعیت هدر/فوتر
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        this.updateLayoutVisibility(event.urlAfterRedirects);
        this.refreshCampaign();
      });

    effect(() => {
      const isAuth = this.authService.isAuthenticated();
      if (isAuth) {
        this.socketService.connect();
      } else {
        this.socketService.disconnect();
      }
    });
  }

  ngOnInit(): void {
    // بررسی وضعیت در لود اولیه صفحه
    this.updateLayoutVisibility(this.router.url);
    this.refreshCampaign();

    if (!isPlatformBrowser(this.platformId)) return;
    this.campaignPollInterval = setInterval(() => this.refreshCampaign(), 60_000);
  }

  ngOnDestroy(): void {
    if (this.campaignPollInterval) clearInterval(this.campaignPollInterval);
  }

  /**
   * بررسی و اعمال مخفی‌سازی هدر و فوتر بر اساس مسیر جاری
   */
  private updateLayoutVisibility(rawUrl: string): void {
    const url = rawUrl.split('?')[0].split('#')[0];

    // ۱. صفحات کاملاً تمام‌صفحه (بدون نوبار، بدون فوتر، بدون ویجت‌های مزاحم):
    const fullscreenPrefixes = [
      '/auth',                  // تمام صفحات لاگین، رجیستر، فراموشی رمز و...
      '/register',              // اگر روت بدون پیشوند auth باشد
      '/login',                 // اگر روت بدون پیشوند auth باشد
      '/instructor-application',// فرم ثبت‌نام مدرس
          '/learn/',                // پلیر کلاس ودرس (با 슬래ش برای جلوگیری از اشتباه با /learning-paths)
          '/learn/:',               // پلیر کلاس ودرس (شامل پارامتر با دو نقطه)
    ];

    const isImmersiveFullscreen = fullscreenPrefixes.some((prefix) => url.startsWith(prefix));

    // ۲. صفحاتی که فقط فوترشان مخفی است (نوبار دارند):
    const noFooterPrefixes = ['/learning-paths', '/dashboard'];
    const isNoFooterOnly = noFooterPrefixes.some((prefix) => url.startsWith(prefix));

    this.hideHeader.set(isImmersiveFullscreen);
    this.hideFooter.set(isImmersiveFullscreen || isNoFooterOnly);
  }

  private refreshCampaign(): void {
    if (typeof window === 'undefined') return;
    this.campaignService.refresh().subscribe();
  }

  get isLoading(): boolean {
    return loadingState.getValue();
  }
}