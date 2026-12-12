import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, ChangeDetectionStrategy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { GatewayApiService } from '../gateway-api.service';
import { GatewayNote } from '../gateway.models';

@Component({
  selector: 'gateway-notes-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, MatButtonModule, MatCardModule, MatIconModule, MatFormFieldModule, MatInputModule, MatSnackBarModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="notes-wrap">
      <mat-card class="note-form">
        <h3>{{ 'gateway.notes.addTitle' | translate }}</h3>
        <mat-form-field appearance="outline" class="full"><mat-label>{{ 'gateway.notes.title' | translate }}</mat-label><input matInput [(ngModel)]="title" /></mat-form-field>
        <mat-form-field appearance="outline" class="full"><mat-label>{{ 'gateway.notes.content' | translate }}</mat-label><textarea matInput rows="3" [(ngModel)]="content"></textarea></mat-form-field>
        <button mat-flat-button color="primary" (click)="add()"><mat-icon>add</mat-icon> {{ 'gateway.notes.add' | translate }}</button>
      </mat-card>

      @if (notes.length === 0) {
        <mat-card class="note-empty"><p>{{ 'gateway.notes.empty' | translate }}</p></mat-card>
      } @else {
        @for (n of notes; track n._id) {
          <mat-card class="note-item">
            <div class="note-head">
              <strong>{{ n.title }}</strong>
              <small>{{ n.createdAt | date:'yyyy/MM/dd HH:mm' }} · {{ n.author }}</small>
            </div>
            <p class="note-body">{{ n.content }}</p>
            <button mat-icon-button color="warn" (click)="remove(n)"><mat-icon>delete</mat-icon></button>
          </mat-card>
        }
      }
    </div>
  `,
  styles: [`
    :host { display: block; }
    .notes-wrap { display: grid; grid-template-columns: 320px 1fr; gap: 16px; align-items: start; }
    .note-form { padding: 18px 20px; border-radius: 18px; border: 1px solid #e8ecf1; }
    .note-form h3 { margin: 0 0 14px; font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .full { width: 100%; }
    .note-empty { padding: 32px; text-align: center; color: #94a3b8; border-radius: 18px; border: 1px solid #e8ecf1; }
    .note-item { padding: 16px 18px; border-radius: 16px; border: 1px solid #e8ecf1; margin-bottom: 12px; position: relative; }
    .note-head { display: flex; flex-direction: column; gap: 2px; margin-bottom: 8px; padding-inline-end: 36px; }
    .note-head strong { color: #0f172a; font-size: 0.9rem; }
    .note-head small { color: #94a3b8; font-size: 0.74rem; }
    .note-body { margin: 0; color: #475569; font-size: 0.85rem; line-height: 1.5; }
    .note-item mat-icon-button { position: absolute; top: 8px; inset-inline-end: 8px; }
    @media (max-width: 768px) { .notes-wrap { grid-template-columns: 1fr; } }
  `]
})
export class GatewayNotesPanel {
  @Input() gatewayId = '';
  @Input() notes: GatewayNote[] = [];
  @Output() changed = new EventEmitter<void>();

  private readonly api = inject(GatewayApiService);
  private readonly snack = inject(MatSnackBar);
  private readonly translate = inject(TranslateService);

  title = '';
  content = '';

  add(): void {
    if (!this.title.trim() || !this.content.trim()) {
      this.snack.open(this.translate.instant('gateway.notes.required'), '', { duration: 2500 });
      return;
    }
    this.api.addNote(this.gatewayId, { title: this.title, content: this.content }).subscribe({
      next: () => {
        this.title = '';
        this.content = '';
        this.snack.open(this.translate.instant('gateway.notes.added'), '', { duration: 2500 });
        this.changed.emit();
      },
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }

  remove(n: GatewayNote): void {
    this.api.removeNote(this.gatewayId, n._id).subscribe({
      next: () => this.changed.emit(),
      error: (err) => this.snack.open(this.api.serverError(err), '', { duration: 3000 })
    });
  }
}
