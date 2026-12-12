import { Directive, Input, TemplateRef, ViewContainerRef, inject, Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class FeatureFlagsService {
  flags = signal<Record<string, boolean>>({});
  isEnabled(key: string): boolean { return !!this.flags()[key]; }
  setFlags(next: Record<string, boolean>): void { this.flags.set(next); }
}

@Injectable({ providedIn: 'root' })
export class PermissionsService {
  private permissions = new Set<string>();
  set(perms: string[]): void { this.permissions = new Set(perms); }
  has(perm: string): boolean { return this.permissions.has(perm); }
}

@Directive({ selector: '[appHasPermission]', standalone: true })
export class HasPermissionDirective {
  private tpl = inject(TemplateRef<any>);
  private vcr = inject(ViewContainerRef);
  private perms = inject(PermissionsService);

  private current?: string;

  @Input('appHasPermission') set required(perm: string) {
    this.current = perm;
    this.update();
  }

  private update() {
    this.vcr.clear();
    if (this.current && this.perms.has(this.current)) {
      this.vcr.createEmbeddedView(this.tpl);
    }
  }
}
