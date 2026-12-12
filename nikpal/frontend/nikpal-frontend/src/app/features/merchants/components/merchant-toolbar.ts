import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { CommonModule } from '@angular/common';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'merchant-toolbar',
  standalone: true,
  imports: [CommonModule, FormsModule, MatFormFieldModule, MatIconModule, MatInputModule, MatSelectModule, MatButtonModule, TranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="toolbar">
      <mat-form-field appearance="outline" class="search">
        <mat-icon matPrefix>search</mat-icon>
        <input matInput [ngModel]="search" (ngModelChange)="onSearchChange($event)" [placeholder]="searchPlaceholder" />
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>{{ statusLabel }}</mat-label>
        <mat-select [ngModel]="status" (ngModelChange)="onStatusChange($event)">
          <mat-option value="">{{ 'common.all' | translate }}</mat-option>
          <mat-option value="active">{{ 'merchant.status.active' | translate }}</mat-option>
          <mat-option value="pending">{{ 'merchant.status.pending' | translate }}</mat-option>
          <mat-option value="kyc_pending">{{ 'merchant.status.kyc_pending' | translate }}</mat-option>
          <mat-option value="suspended">{{ 'merchant.status.suspended' | translate }}</mat-option>
          <mat-option value="rejected">{{ 'merchant.status.rejected' | translate }}</mat-option>
          <mat-option value="archived">{{ 'merchant.status.archived' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <mat-form-field appearance="outline" class="filter">
        <mat-label>{{ riskLabel }}</mat-label>
        <mat-select [ngModel]="risk" (ngModelChange)="onRiskChange($event)">
          <mat-option value="">{{ 'common.all' | translate }}</mat-option>
          <mat-option value="low">{{ 'merchant.risk.low' | translate }}</mat-option>
          <mat-option value="medium">{{ 'merchant.risk.medium' | translate }}</mat-option>
          <mat-option value="high">{{ 'merchant.risk.high' | translate }}</mat-option>
          <mat-option value="critical">{{ 'merchant.risk.critical' | translate }}</mat-option>
        </mat-select>
      </mat-form-field>

      <div class="spacer"></div>

      <span class="count" *ngIf="total !== null">{{ total }} {{ 'merchant.list.totalCount' | translate }}</span>

      <button mat-stroked-button (click)="onRefresh.emit()">
        <mat-icon>refresh</mat-icon>
        {{ 'common.refresh' | translate }}
      </button>
    </div>
  `,
  styles: [`
    :host { display: block; }
    .toolbar {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .search { flex: 1; min-width: 240px; }
    .filter { width: 170px; }
    .spacer { flex: 1; }
    .count { color: #64748b; font-size: 0.85rem; white-space: nowrap; }
    @media (max-width: 768px) {
      .toolbar { flex-direction: column; align-items: stretch; }
      .search, .filter { width: 100%; }
    }
  `]
})
export class MerchantToolbar {
  @Input() search = '';
  @Input() status = '';
  @Input() risk = '';
  @Input() total: number | null = null;
  @Input() searchPlaceholder = 'Search merchants...';
  @Input() statusLabel = 'Status';
  @Input() riskLabel = 'Risk Level';

  @Output() searchChange = new EventEmitter<string>();
  @Output() statusChange = new EventEmitter<string>();
  @Output() riskChange = new EventEmitter<string>();
  @Output() onRefresh = new EventEmitter<void>();

  onSearchChange(v: string) { this.searchChange.emit(v); }
  onStatusChange(v: string) { this.statusChange.emit(v); }
  onRiskChange(v: string) { this.riskChange.emit(v); }
}