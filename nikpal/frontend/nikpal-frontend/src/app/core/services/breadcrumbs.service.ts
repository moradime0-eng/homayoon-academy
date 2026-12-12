import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class BreadcrumbService {
  private _crumbs = new BehaviorSubject<Array<{ label: string; url?: string }>>([]);
  readonly crumbs$ = this._crumbs.asObservable();

  set(crumbs: Array<{ label: string; url?: string }>): void { this._crumbs.next(crumbs); }
  clear(): void { this._crumbs.next([]); }
}
