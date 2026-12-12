import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { TranslatePipe } from '@ngx-translate/core';
import { OperationDef, OperationParamDef } from '../operations.models';

@Component({
  selector: 'ops-operation-params',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatIconModule, TranslatePipe],
  template: `
    @if (def) {
      <form class="pf" [formGroup]="form()" (ngSubmit)="submitted.emit(form().value)">
        <div class="pf__grid">
          @for (p of visibleParams(); track p.key) {
            <div class="pf__field" [class.pf__field--wide]="p.type === 'textarea' || p.type === 'json'">
              <label class="pf__label">
                {{ labelFor(p) | translate }}
                @if (p.required || (p.providerRequired && p.providerRequired.includes(providerCode))) { <span class="pf__req">*</span> }
              </label>

              @if (p.type === 'select') {
                <mat-form-field appearance="outline" class="pf__ff">
                  <mat-select [formControlName]="p.key" [placeholder]="(p.placeholderKey | translate) || ''">
                    @for (o of p.options || []; track o.value) {
                      <mat-option [value]="o.value">{{ o.labelKey | translate }}</mat-option>
                    }
                  </mat-select>
                </mat-form-field>
              } @else if (p.type === 'textarea') {
                <mat-form-field appearance="outline" class="pf__ff">
                  <textarea matInput [formControlName]="p.key" rows="2"></textarea>
                </mat-form-field>
              } @else if (p.type === 'json') {
                <mat-form-field appearance="outline" class="pf__ff">
                  <textarea matInput [formControlName]="p.key" rows="4" class="pf__mono" [placeholder]="'gateway.ops.params.jsonPlaceholder' | translate"></textarea>
                </mat-form-field>
              } @else {
                <mat-form-field appearance="outline" class="pf__ff">
                  <input matInput [type]="p.type === 'number' || p.type === 'amount' ? 'number' : 'text'" [formControlName]="p.key" />
                </mat-form-field>
              }
            </div>
          }
        </div>
      </form>
    }
  `,
  styles: [`
    :host { display: block; }
    .pf__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .pf__field--wide { grid-column: 1 / -1; }
    .pf__label { display: block; font-size: 0.78rem; font-weight: 700; color: #334155; margin-bottom: 6px; }
    .pf__req { color: #dc2626; margin-inline-start: 3px; }
    .pf__ff { width: 100%; }
    .pf__mono { font-family: 'Roboto Mono', monospace; font-size: 0.78rem; }
  `]
})
export class OpsOperationParams {
  @Input() def: OperationDef | null = null;
  @Input() providerCode = '';
  @Output() submitted = new EventEmitter<Record<string, unknown>>();

  readonly form = signal<FormGroup>(new FormGroup({}));
  private lastKey = '';

  readonly controls = computed(() => Object.keys(this.form().controls));

  /** Terminal-bound params (credentials/refs) are injected automatically. */
  readonly visibleParams = computed<OperationParamDef[]>(() =>
    (this.def?.params ?? []).filter((p) => !p.terminalBound && this.isVisibleForProvider(p))
  );

  /** Effective label, applying per-provider overrides (e.g. Authority vs Token). */
  labelFor(p: OperationParamDef): string {
    return (this.providerCode && p.labelByProvider?.[this.providerCode]) || p.labelKey;
  }

  private isVisibleForProvider(p: OperationParamDef): boolean {
    if (p.providers?.length && !p.providers.includes(this.providerCode)) return false;
    if (p.exceptProviders?.includes(this.providerCode)) return false;
    return true;
  }

  ngOnChanges(): void {
    this.buildForm();
  }

  private buildForm(): void {
    const group = new FormGroup({});
    const def = this.def;
    if (!def) {
      this.form.set(group);
      return;
    }
    for (const p of this.visibleParams()) {
      const required = p.required || (!!p.providerRequired && p.providerRequired.includes(this.providerCode));
      const validators = required ? [Validators.required] : [];
      const initial = p.defaultValue !== undefined ? p.defaultValue : '';
      group.addControl(p.key, new FormControl(initial, validators));
    }
    this.form.set(group);
  }

  /** Returns the current values, parsing JSON / number fields. */
  value(): Record<string, unknown> {
    const raw = this.form().getRawValue();
    const out: Record<string, unknown> = {};
    for (const p of this.visibleParams()) {
      let v = raw[p.key];
      if (p.type === 'json' && typeof v === 'string' && v.trim()) {
        try { v = JSON.parse(v); } catch { /* keep raw string; backend validates */ }
      }
      if (p.type === 'number' || p.type === 'amount') {
        v = v === '' || v === null ? undefined : Number(v);
      }
      if (v !== '' && v !== undefined && v !== null) out[p.key] = v;
    }
    return out;
  }
}
