import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { TranslatePipe } from '@ngx-translate/core';
import { LanguageService } from '../../core/i18n/language.service';
import { AuthService } from '../../core/auth/auth.service';
import { MERCHANT_NAV_ITEMS } from '../../core/navigation/nav-items';
import { LanguageSwitcher } from '../../shared/components/language-switcher/language-switcher';
import { NotificationBell } from '../../shared/components/notification-bell/notification-bell';

@Component({
  selector: 'app-merchant-portal-shell',
  standalone: true,
  imports: [
    RouterOutlet, RouterLink, RouterLinkActive, TranslatePipe,
    MatButtonModule, MatDividerModule, MatIconModule, MatMenuModule,
    MatSidenavModule, MatToolbarModule, LanguageSwitcher, NotificationBell
  ],
  template: `
    <mat-sidenav-container class="merchant-shell" [dir]="isRTL() ? 'rtl' : 'ltr'">
      <mat-sidenav class="merchant-sidenav" mode="side" position="start" opened>
        <header class="sidenav-header">
          <a class="merchant-logo" routerLink="/merchant/profile">
            <div class="logo-icon">P</div>
            <div class="logo-text">
              <h2>پنل پذیرنده</h2>
              <span>{{ merchantName() }}</span>
            </div>
            <mat-icon class="profile-arrow">chevron_left</mat-icon>
          </a>
        </header>

        <nav class="sidenav-nav">
          @for (item of navItems; track item.route) {
            <a class="sidenav-link" [routerLink]="item.route" routerLinkActive="active">
              <mat-icon>{{ item.icon }}</mat-icon>
              <span>{{ item.labelKey | translate }}</span>
            </a>
          }
        </nav>

        <footer class="sidenav-footer">
          <mat-divider></mat-divider>
          <a class="sidenav-link" routerLink="/merchant/change-password" routerLinkActive="active">
            <mat-icon>lock</mat-icon>
            <span>تغییر رمز عبور</span>
          </a>
          <button class="sidenav-link logout-btn" (click)="logout()">
            <mat-icon>logout</mat-icon>
            <span>خروج</span>
          </button>
        </footer>
      </mat-sidenav>

      <mat-sidenav-content class="merchant-content">
        <mat-toolbar class="merchant-toolbar">
          <div class="toolbar-left">
            <h1>{{ routeTitle() }}</h1>
          </div>
          <span class="spacer"></span>
          <div class="toolbar-right">
            <app-notification-bell></app-notification-bell>
            <app-language-switcher></app-language-switcher>
            <button mat-icon-button [matMenuTriggerFor]="userMenu" class="user-trigger">
              <div class="user-avatar">{{ userInitial() }}</div>
            </button>
            <mat-menu #userMenu="matMenu">
              <div class="user-menu-header">
                <strong>{{ auth.currentUser()?.fullName }}</strong>
                <small>{{ '@' + auth.currentUser()?.username }}</small>
              </div>
              <mat-divider></mat-divider>
              <button mat-menu-item routerLink="/merchant/profile">
                <mat-icon>person</mat-icon> پروفایل پذیرنده
              </button>
              <button mat-menu-item routerLink="/merchant/change-password">
                <mat-icon>lock</mat-icon> تغییر رمز عبور
              </button>
              <button mat-menu-item (click)="logout()">
                <mat-icon>logout</mat-icon> خروج
              </button>
            </mat-menu>
          </div>
        </mat-toolbar>

        <main class="merchant-main">
          <router-outlet />
        </main>

        <footer class="merchant-footer">
          <span>{{ 'merchant.footer.copyright' | translate }}</span>
          <span class="footer-sep">·</span>
          <span>{{ 'merchant.footer.version' | translate }}</span>
          <span class="footer-sep">·</span>
          <a routerLink="/merchant/docs">{{ 'merchant.footer.apiDocs' | translate }}</a>
        </footer>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    :host { display: block; height: 100%; }
    .merchant-shell { height: 100%; }
    .merchant-sidenav {
      width: 260px;
      background: linear-gradient(180deg, #0f2027 0%, #203a43 50%, #2c5364 100%);
      border: none;
      display: flex;
      flex-direction: column;
    }
    .sidenav-header { padding: 28px 20px 20px; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .merchant-logo { display: flex; align-items: center; gap: 14px; text-decoration: none; cursor: pointer; transition: opacity 0.2s; }
    .merchant-logo:hover { opacity: 0.85; }
    .profile-arrow { color: rgba(255,255,255,0.3); font-size: 18px; width: 18px; height: 18px; margin-right: auto; }
    .logo-icon {
      width: 46px; height: 46px; border-radius: 14px;
      display: grid; place-items: center;
      background: linear-gradient(135deg, #00c9a7, #0ea5e9);
      color: white; font-weight: 900; font-size: 1.3rem;
      box-shadow: 0 4px 16px rgba(0,201,167,0.25);
    }
    .logo-text h2 { margin: 0; color: #ffffff; font-size: 1rem; font-weight: 700; }
    .logo-text span { color: rgba(255,255,255,0.55); font-size: 0.78rem; }
    .sidenav-nav { flex: 1; padding: 20px 14px; display: flex; flex-direction: column; gap: 4px; }
    .sidenav-link {
      display: flex; align-items: center; gap: 14px;
      padding: 13px 16px; border-radius: 12px;
      color: rgba(255,255,255,0.6); text-decoration: none;
      font-weight: 500; font-size: 0.9rem;
      transition: all 0.2s;
      border: none; background: none; cursor: pointer; width: 100%; text-align: right;
      font-family: inherit;
    }
    .sidenav-link:hover { background: rgba(255,255,255,0.06); color: #ffffff; }
    .sidenav-link.active { background: rgba(0,201,167,0.15); color: #00c9a7; font-weight: 600; }
    .sidenav-link mat-icon { font-size: 20px; width: 20px; height: 20px; }
    .sidenav-footer { padding: 12px 14px 20px; }
    .sidenav-footer mat-divider { margin: 8px 0 12px; border-color: rgba(255,255,255,0.08); }
    .logout-btn:hover { color: #f87171 !important; }
    .merchant-content { background: #f1f5f9; }
    .merchant-toolbar { background: #ffffff; border-bottom: 1px solid #e2e8f0; padding: 0 28px; }
    .toolbar-left h1 { margin: 0; font-size: 1.2rem; font-weight: 700; color: #0f172a; }
    .toolbar-right { display: flex; align-items: center; gap: 8px; }
    .spacer { flex: 1; }
    .user-trigger { padding: 0; }
    .user-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: linear-gradient(135deg, #0f2027, #2c5364);
      color: white; font-size: 0.85rem; font-weight: 700;
      display: grid; place-items: center;
    }
    .user-menu-header { padding: 14px 18px 10px; }
    .user-menu-header strong { display: block; color: #0f172a; font-size: 0.9rem; }
    .user-menu-header small { color: #64748b; font-size: 0.78rem; }
    .merchant-main { padding: 28px; flex: 1; }
    .merchant-footer {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 16px 28px; font-size: 0.75rem; color: #94a3b8;
      border-top: 1px solid #e2e8f0; background: white;
    }
    .merchant-footer a { color: #00a86b; text-decoration: none; font-weight: 600; }
    .merchant-footer a:hover { text-decoration: underline; }
    .footer-sep { color: #cbd5e1; }
  `]
})
export class MerchantPortalShell {
  readonly auth = inject(AuthService);
  private readonly languageService = inject(LanguageService);
  private readonly router = inject(Router);
  protected readonly navItems = MERCHANT_NAV_ITEMS;
  protected readonly currentRoute = signal(this.router.url || '/merchant/dashboard');
  protected readonly isRTL = this.languageService.isRTL;

  readonly merchantName = computed(() => this.auth.currentUser()?.fullName ?? 'پذیرنده');

  userInitial(): string {
    const name = this.auth.currentUser()?.fullName || '';
    return name.charAt(0).toUpperCase() || 'P';
  }

  constructor() {
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd)).subscribe((event) => {
      this.currentRoute.set(event.urlAfterRedirects);
    });
  }

  routeTitle(): string {
    const r = this.currentRoute();
    if (r.includes('/merchant/dashboard')) return 'داشبورد';
    if (r.includes('/merchant/transactions')) return 'تراکنش‌ها';
    if (r.includes('/merchant/payment')) return 'ایجاد پرداخت';
    if (r.includes('/merchant/settlements')) return 'تسویه‌ها';
    if (r.includes('/merchant/profile')) return 'پروفایل پذیرنده';
    if (r.includes('/merchant/webhooks')) return 'وب‌هوک‌ها';
    if (r.includes('/merchant/docs')) return 'مستندات API';
    if (r.includes('/merchant/change-password')) return 'تغییر رمز عبور';
    return 'داشبورد';
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/merchant/login'),
      error: () => void this.router.navigateByUrl('/merchant/login'),
    });
  }
}
