import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormGroup, FormControl, Validators, ValidatorFn } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';
import {
  ProviderCredentialDef,
  ProviderDefinition,
  ProviderSectionKey,
  fieldsForSection,
  defaultValuesFor
} from '../providers/provider-config.models';
import { getProviderDefinition } from '../providers/provider-definitions';

interface SectionView {
  key: ProviderSectionKey;
  titleKey: string;
  fields: ProviderCredentialDef[];
}

@Component({
  selector: 'terminal-config-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, TranslatePipe,
    MatCardModule, MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatIconModule, MatTooltipModule
  ],
  template: `
    @if (def(); as d) {
      <form class="tcf" [formGroup]="form()" (ngSubmit)="submitted.emit(value())">
        @for (sec of sections(); track sec.key) {
          @if (sec.fields.length) {
            <mat-card class="tcf__section">
              <h3 class="tcf__title">
                <mat-icon>{{ sectionIcon(sec.key) }}</mat-icon>
                {{ sec.titleKey | translate }}
              </h3>
              <div class="tcf__grid">
                @for (f of sec.fields; track f.key) {
                  <div class="tcf__field" [class.tcf__field--wide]="f.type === 'textarea' || f.type === 'json'">
                    <label class="tcf__label">
                      {{ f.labelKey | translate }}
                      @if (f.validation?.required) { <span class="tcf__req">*</span> }
                    </label>

                    @if (f.type === 'select') {
                      <mat-form-field appearance="outline" class="tcf__ff">
                        <mat-select [formControlName]="f.key" [placeholder]="(f.placeholderKey | translate) || ''">
                          @for (o of f.options || []; track o.value) {
                            <mat-option [value]="o.value">{{ o.labelKey | translate }}</mat-option>
                          }
                        </mat-select>
                      </mat-form-field>
                    } @else if (f.type === 'textarea') {
                      <mat-form-field appearance="outline" class="tcf__ff">
                        <textarea matInput [formControlName]="f.key" rows="2"></textarea>
                      </mat-form-field>
                    } @else if (f.type === 'switch') {
                      <mat-form-field appearance="outline" class="tcf__ff">
                        <mat-select [formControlName]="f.key">
                          <mat-option [value]="true">{{ 'common.yes' | translate }}</mat-option>
                          <mat-option [value]="false">{{ 'common.no' | translate }}</mat-option>
                        </mat-select>
                      </mat-form-field>
                    } @else if (f.type === 'password') {
                      <mat-form-field appearance="outline" class="tcf__ff">
                        <input matInput [type]="showSecret(f.key) ? 'text' : 'password'" [formControlName]="f.key" />
                        <button mat-icon-button matSuffix type="button" (click)="toggleSecret(f.key)"
                                [matTooltip]="(showSecret(f.key) ? 'common.hide' : 'common.show') | translate">
                          <mat-icon>{{ showSecret(f.key) ? 'visibility_off' : 'visibility' }}</mat-icon>
                        </button>
                      </mat-form-field>
                    } @else {
                      <mat-form-field appearance="outline" class="tcf__ff">
                        <input matInput [type]="f.type === 'number' ? 'number' : 'text'"
                               [formControlName]="f.key"
                               [placeholder]="(f.placeholderKey | translate) || ''" />
                      </mat-form-field>
                    }

                    @if (f.descriptionKey) {
                      <p class="tcf__help">{{ f.descriptionKey | translate }}</p>
                    }
                    @if (controlInvalid(f.key)) {
                      <p class="tcf__error">{{ errorFor(f) }}</p>
                    }
                  </div>
                }
              </div>
            </mat-card>
          }
        }
      </form>
    } @else {
      <p class="tcf__empty">{{ 'gateway.terminal.noProvider' | translate }}</p>
    }
  `,
  styles: [`
    :host { display: block; }
    .tcf { display: flex; flex-direction: column; gap: 16px; }
    .tcf__section { padding: 18px 20px; border-radius: 18px; border: 1px solid #e8ecf1; }
    .tcf__title { display: flex; align-items: center; gap: 8px; margin: 0 0 14px; font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .tcf__title mat-icon { color: #00a86b; font-size: 20px; width: 20px; height: 20px; }
    .tcf__grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 14px; }
    .tcf__field { display: flex; flex-direction: column; }
    .tcf__field--wide { grid-column: 1 / -1; }
    .tcf__label { font-size: 0.78rem; font-weight: 700; color: #334155; margin-bottom: 6px; }
    .tcf__req { color: #dc2626; margin-inline-start: 3px; }
    .tcf__ff { width: 100%; }
    .tcf__help { margin: -8px 0 0; font-size: 0.72rem; color: #94a3b8; line-height: 1.4; }
    .tcf__error { margin: 4px 0 0; font-size: 0.72rem; color: #dc2626; }
    .tcf__empty { color: #94a3b8; padding: 20px; text-align: center; }
    @media (max-width: 600px) {
      .tcf__grid { grid-template-columns: 1fr; }
    }
  `]
})
export class TerminalConfigForm {
  @Input() set providerCode(value: string) {
    if (this._providerCode() === value) return;
    this._providerCode.set(value);
    // def() is a computed derived from this signal — rebuild so a late-arriving
    // providerCode doesn't leave the form stuck on an empty group.
    this.buildForm();
  }
  get providerCode(): string {
    return this._providerCode();
  }
  private readonly _providerCode = signal('');

  /** Existing terminal values (credentials/config) for edit mode. */
  @Input() set model(value: Record<string, unknown> | null) {
    // The parent binds this via a template method call (e.g. `asRecord(edit)`),
    // which returns a NEW object on every change detection cycle. Rebuilding the
    // form on every new reference would wipe user edits on each keystroke, so only
    // rebuild when the actual serialized content changes.
    const json = JSON.stringify(value ?? null);
    if (json === this.lastModelJson) return;
    this.lastModelJson = json;
    this.initialModel = value ?? null;
    this.buildForm();
  }
  @Output() submitted = new EventEmitter<Record<string, unknown>>();

  private initialModel: Record<string, unknown> | null = null;
  private lastModelJson = '';
  private readonly revealed = signal<Record<string, boolean>>({});

  readonly def = computed<ProviderDefinition | undefined>(() =>
    getProviderDefinition(this._providerCode())
  );

  readonly sections = computed<SectionView[]>(() => {
    const d = this.def();
    if (!d) return [];
    const order: ProviderSectionKey[] = ['information', 'credentials', 'internal', 'advanced'];
    const titles: Record<ProviderSectionKey, string> = {
      information: 'gateway.terminal.sections.information',
      credentials: 'gateway.terminal.sections.credentials',
      internal: 'gateway.terminal.sections.internal',
      advanced: 'gateway.terminal.sections.advanced'
    };
    return order.map((key) => ({
      key,
      titleKey: titles[key],
      fields: fieldsForSection(d, key)
    }));
  });

  readonly form = signal<FormGroup>(new FormGroup({}));

  sectionIcon(key: ProviderSectionKey): string {
    return { information: 'info', credentials: 'key', internal: 'tune', advanced: 'settings' }[key];
  }

  showSecret(key: string): boolean {
    return !!this.revealed()[key];
  }

  toggleSecret(key: string): void {
    this.revealed.update((r) => ({ ...r, [key]: !r[key] }));
  }

  controlInvalid(key: string): boolean {
    const c = this.form().get(key);
    return !!c && c.invalid && (c.dirty || c.touched);
  }

  errorFor(f: ProviderCredentialDef): string {
    const c = this.form().get(f.key);
    if (!c || !c.errors) return '';
    const t = this.translate;
    if (c.errors['required']) return t.instant('gateway.terminal.validation.required');
    if (c.errors['maxlength']) return t.instant('gateway.terminal.validation.maxLength', { n: f.validation?.maxLength });
    if (c.errors['minlength']) return t.instant('gateway.terminal.validation.minLength', { n: f.validation?.minLength });
    if (c.errors['min']) return t.instant('gateway.terminal.validation.min', { n: f.validation?.min });
    if (c.errors['max']) return t.instant('gateway.terminal.validation.max', { n: f.validation?.max });
    if (c.errors['pattern']) return t.instant(f.validation?.patternMessageKey ?? 'gateway.terminal.validation.format');
    return t.instant('gateway.terminal.validation.invalid');
  }

  private buildForm(): void {
    const d = this.def();
    if (!d) {
      // Provider definition not resolved yet (inputs may arrive out of order).
      // Keep the current group; the providerCode setter will rebuild once ready.
      return;
    }
    const group = new FormGroup({});
    const base = { ...defaultValuesFor(d), ...(this.initialModel ?? {}) };
    for (const f of d.fields) {
      const v = base[f.key];
      const validators = this.validatorsFor(f);
      group.addControl(f.key, new FormControl(v ?? '', validators));
    }
    this.form.set(group);
  }

  private validatorsFor(f: ProviderCredentialDef): ValidatorFn[] {
    const rules = f.validation;
    if (!rules) return [];
    const out: ValidatorFn[] = [];
    if (rules.required) out.push(Validators.required);
    if (rules.maxLength) out.push(Validators.maxLength(rules.maxLength));
    if (rules.minLength) out.push(Validators.minLength(rules.minLength));
    if (rules.min !== undefined) out.push(Validators.min(rules.min));
    if (rules.max !== undefined) out.push(Validators.max(rules.max));
    if (rules.pattern) out.push(Validators.pattern(new RegExp(rules.pattern)));
    return out;
  }

  /** Returns the current values, parsing number fields. */
  value(): Record<string, unknown> {
    const raw = this.form().getRawValue();
    const out: Record<string, unknown> = {};
    for (const f of this.def()?.fields ?? []) {
      let v = raw[f.key];
      if (f.type === 'number') v = v === '' || v === null ? undefined : Number(v);
      if (v !== '' && v !== undefined && v !== null) out[f.key] = v;
    }
    return out;
  }

  // TranslateService used for reactive validation error messages.
  private readonly translate = inject(TranslateService);
}
