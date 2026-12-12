import { Component, computed, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatToolbarModule } from '@angular/material/toolbar';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslatePipe } from '@ngx-translate/core';
import { filter } from 'rxjs';

import { LanguageService } from '../../core/i18n/language.service';
import { MERCHANT_NAV_ITEMS, NAV_ITEMS, NavItem } from '../../core/navigation/nav-items';
import { LanguageSwitcher } from '../../shared/components/language-switcher/language-switcher';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    MatButtonModule,
    MatIconModule,
    MatSidenavModule,
    MatTooltipModule,
    MatToolbarModule,
    LanguageSwitcher
  ],
  templateUrl: './app-shell.html',
  styleUrl: './app-shell.scss'
})
export class AppShell {
  private readonly languageService = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);

  protected readonly navItems = computed(() => NAV_ITEMS);
  protected readonly isCollapsed = signal(false);
  protected readonly currentRoute = signal(this.router.url || '/admin/dashboard');
  protected readonly currentLanguage = this.languageService.currentLanguage;
  protected readonly isRTL = this.languageService.isRTL;
  protected readonly sidenavPosition = computed<'start' | 'end'>(() => 'start');
  protected readonly collapseIcon = computed(() => {
    if (this.isCollapsed()) {
      return this.isRTL() ? 'chevron_right' : 'chevron_right';
    }

    return this.isRTL() ? 'chevron_left' : 'chevron_left';
  });

  constructor() {
    this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => this.currentRoute.set(event.urlAfterRedirects));
  }

  toggleSidenav(): void {
    this.isCollapsed.update((value) => !value);
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/auth/login'),
      error: () => void this.router.navigateByUrl('/auth/login'),
    });
  }

  routeLabelKey(route = this.currentRoute()): string {
    const segment = route.replace(/^\//, '').split('/')[0] || 'dashboard';
    const activeItem = this.findNavItemByRoute(`/${segment}`);

    return activeItem?.labelKey ?? `navigation.${segment}`;
  }

  private findNavItemByRoute(route: string): NavItem | undefined {
    for (const item of this.navItems()) {
      if (item.route === route) {
        return item;
      }

      const child = item.children?.find((navChild: NavItem) => navChild.route === route);
      if (child) {
        return child;
      }
    }

    return undefined;
  }
}
