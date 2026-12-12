import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { TranslatePipe } from '@ngx-translate/core';

import { GatewayStatus, HealthStatus, GatewayEnvironment } from '../gateway.models';

@Component({
  selector: 'gateway-toolbar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatButtonModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <mat-form-field appearance="outline" class="search">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [ngModel]="search" (ngModelChange)="searchChange.emit($event)" [placeholder]="searchPlaceholder" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>{{ statusLabel }}</mat-label>
        <mat-select [ngModel]="status" (ngModelChange)="statusChange.emit($event)">
          <mat-option value="">{{ 'common.all' | translate }}</mat-option>
          <mat-option value="online">{{ 'gateway.status.online' | translate }}</mat-option>
          <mat-option value="offline">{{ 'gateway.status.offline' | translate }}</mat-option>
          <mat-option value="maintenance">{{ 'gateway.status.maintenance' | translate }}</mat-option>
          <mat-option value="degraded">{{ 'gateway.status.degraded' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>{{ healthLabel }}</mat-label>
        <mat-select [ngModel]="health" (ngModelChange)="healthChange.emit($event)">
          <mat-option value="">{{ 'common.all' | translate }}</mat-option>
          <mat-option value="online">{{ 'gateway.health.online' | translate }}</mat-option>
          <mat-option value="offline">{{ 'gateway.health.offline' | translate }}</mat-option>
          <mat-option value="maintenance">{{ 'gateway.health.maintenance' | translate }}</mat-option>
          <mat-option value="degraded">{{ 'gateway.health.degraded' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>{{ envLabel }}</mat-label>
        <mat-select [ngModel]="environment" (ngModelChange)="environmentChange.emit($event)">
          <mat-option value="">{{ 'common.all' | translate }}</mat-option>
          <mat-option value="production">{{ 'gateway.environment.production' | translate }}</mat-option>
          <mat-option value="sandbox">{{ 'gateway.environment.sandbox' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <div class="spacer"></div>

      <span class="count" *ngIf="total !== null">{{ total }} {{ 'gateway.list.totalCount' | translate }}</span>

      <button mat-stroked-button (click)="onRefresh.emit()">
        <mat-icon>refresh</mat-icon> {{ 'common.refresh' | translate }}
      </button>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .toolbar { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .search { flex: 1; min-width: 240px; }
    .filter { width: 160px; }
    .spacer { flex: 1; }
    .count { color: #64748b; font-size: 0.85rem; white-space: nowrap; }
    @media (max-width: 768px) {
      .toolbar { flex-direction: column; align-items: stretch; }
      .search, .filter { width: 100%; }
    }
  `]
})
export class GatewayToolbar {
  @Input() search: string | undefined = '';
  @Input() status: GatewayStatus | '' | undefined = '';
  @Input() health: HealthStatus | '' | undefined = '';
  @Input() environment: GatewayEnvironment | '' | undefined = '';
  @Input() total: number | null = null;
  @Input() searchPlaceholder = 'Search gateways...';
  @Input() statusLabel = 'Status';
  @Input() healthLabel = 'Health';
  @Input() envLabel = 'Environment';

  @Output() searchChange = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<string>();
  @Output() healthChange = new EventEmitter<string>();
  @Output() environmentChange = new EventEmitter<string>();
  @Output() onRefresh = new EventEmitter<void>();
}
