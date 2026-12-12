import { CommonModule } from '@angular/common';
import { Component, Input, Output, EventEmitter, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatStepperModule } from '@angular/material/stepper';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import {
  GatewayDto,
  GatewayFormValue,
  GatewayType,
  GatewayEnvironment,
  GatewayStatus,
  RoutingStrategy,
  FeeModel,
  PaymentMethod
} from '../gateway.models';
import { PROVIDERS, ALL_PAYMENT_METHODS, SUPPORTED_CURRENCIES, getProvider } from '../providers/provider-registry';

@Component({
  selector: 'gateway-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, FormsModule, ReactiveFormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatSelectModule, MatStepperModule, MatChipsModule, MatProgressSpinnerModule, MatSnackBarModule
  ],
  template: `
    <mat-card class="wiz-card">
      <mat-stepper linear #stepper>
        <!-- Step 1: Identity -->
        <mat-step [stepControl]="identityForm" [label]="'gateway.create.stepIdentity' | translate">
          <form [formGroup]="identityForm" class="step-form">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.name' | translate }}</mat-label>
              <input matInput formControlName="name" />
              <mat-error *ngIf="identityForm.get('name')?.hasError('required')">{{ 'common.required' | translate }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.displayName' | translate }}</mat-label>
              <input matInput formControlName="displayName" />
              <mat-error *ngIf="identityForm.get('displayName')?.hasError('required')">{{ 'common.required' | translate }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.provider' | translate }}</mat-label>
              <mat-select formControlName="providerCode" (selectionChange)="onProviderChange($event.value)">
                @for (p of providers; track p.code) {
                  <mat-option [value]="p.code">{{ p.displayName }}</mat-option>
                }
              </mat-select>
              <mat-error *ngIf="identityForm.get('providerCode')?.hasError('required')">{{ 'common.required' | translate }}</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.type' | translate }}</mat-label>
              <mat-select formControlName="type">
                <mat-option value="psp">{{ 'gateway.type.psp' | translate }}</mat-option>
                <mat-option value="bank">{{ 'gateway.type.bank' | translate }}</mat-option>
                <mat-option value="aggregator">{{ 'gateway.type.aggregator' | translate }}</mat-option>
                <mat-option value="card">{{ 'gateway.type.card' | translate }}</mat-option>
                <mat-option value="wallet">{{ 'gateway.type.wallet' | translate }}</mat-option>
              </mat-select>
            </mat-form-field>
            <div class="step-actions">
              <button mat-flat-button color="primary" matStepperNext>{{ 'gateway.create.next' | translate }}</button>
            </div>
          </form>
        </mat-step>

        <!-- Step 2: Environment & Routing -->
        <mat-step [stepControl]="envForm" [label]="'gateway.create.stepEnv' | translate">
          <form [formGroup]="envForm" class="step-form">
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.environment' | translate }}</mat-label>
              <mat-select formControlName="environment">
                <mat-option value="production">{{ 'gateway.environment.production' | translate }}</mat-option>
                <mat-option value="sandbox">{{ 'gateway.environment.sandbox' | translate }}</mat-option>
              </mat-select>
              <mat-error>محیط اجرا الزامی است</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.status' | translate }}</mat-label>
              <mat-select formControlName="status">
                <mat-option value="online">{{ 'gateway.status.online' | translate }}</mat-option>
                <mat-option value="offline">{{ 'gateway.status.offline' | translate }}</mat-option>
                <mat-option value="maintenance">{{ 'gateway.status.maintenance' | translate }}</mat-option>
                <mat-option value="degraded">{{ 'gateway.status.degraded' | translate }}</mat-option>
              </mat-select>
              <mat-error>وضعیت الزامی است</mat-error>
            </mat-form-field>
            <div class="row-2">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.priority' | translate }}</mat-label>
                <input matInput type="number" formControlName="priority" />
                <mat-error>اولویت الزامی است</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.weight' | translate }}</mat-label>
                <input matInput type="number" formControlName="weight" />
                <mat-error>وزن الزامی است</mat-error>
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.routingStrategy' | translate }}</mat-label>
              <mat-select formControlName="routingStrategy">
                <mat-option value="priority">{{ 'gateway.routing.strategy.priority' | translate }}</mat-option>
                <mat-option value="weighted">{{ 'gateway.routing.strategy.weighted' | translate }}</mat-option>
                <mat-option value="round_robin">{{ 'gateway.routing.strategy.round_robin' | translate }}</mat-option>
                <mat-option value="least_response_time">{{ 'gateway.routing.strategy.least_response_time' | translate }}</mat-option>
                <mat-option value="least_loaded">{{ 'gateway.routing.strategy.least_loaded' | translate }}</mat-option>
                <mat-option value="failover">{{ 'gateway.routing.strategy.failover' | translate }}</mat-option>
              </mat-select>
              <mat-error>استراتیژی مسیریابی الزامی است</mat-error>
            </mat-form-field>
            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>{{ 'common.back' | translate }}</button>
              <button mat-flat-button color="primary" matStepperNext>{{ 'gateway.create.next' | translate }}</button>
            </div>
          </form>
        </mat-step>

        <!-- Step 3: Methods & Currencies -->
        <mat-step [stepControl]="methodsForm" [label]="'gateway.create.stepMethods' | translate">
          <form [formGroup]="methodsForm" class="step-form">
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.methods' | translate }}</mat-label>
              <mat-select formControlName="supportedMethods" multiple>
                @for (m of allMethods; track m) { <mat-option [value]="m">{{ 'gateway.method.' + m | translate }}</mat-option> }
              </mat-select>
              <mat-error>حداقل یک روش پرداخت انتخاب کنید</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.currencies' | translate }}</mat-label>
              <mat-select formControlName="supportedCurrencies" multiple>
                @for (c of currencies; track c) { <mat-option [value]="c">{{ c }}</mat-option> }
              </mat-select>
              <mat-error>حداقل یک ارز انتخاب کنید</mat-error>
            </mat-form-field>
            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>{{ 'common.back' | translate }}</button>
              <button mat-flat-button color="primary" matStepperNext>{{ 'gateway.create.next' | translate }}</button>
            </div>
          </form>
        </mat-step>

        <!-- Step 4: Endpoints & Limits -->
        <mat-step [stepControl]="configForm" [label]="'gateway.create.stepConfig' | translate">
          <form [formGroup]="configForm" class="step-form">
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.apiEndpoint' | translate }}</mat-label>
              <input matInput dir="ltr" formControlName="apiEndpoint" />
              <mat-error>آدرس API الزامی است</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.verifyEndpoint' | translate }}</mat-label>
              <input matInput dir="ltr" formControlName="verifyEndpoint" />
              <mat-error>آدرس تأیید الزامی است</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.refundEndpoint' | translate }}</mat-label>
              <input matInput dir="ltr" formControlName="refundEndpoint" />
              <mat-error>آدرس بازپرداخت الزامی است</mat-error>
            </mat-form-field>
            <div class="row-2">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.timeout' | translate }}</mat-label>
                <input matInput type="number" formControlName="timeout" />
                <mat-hint>میلی‌ثانیه</mat-hint>
                <mat-error>مهلت زمانی الزامی است</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.settlementDelay' | translate }}</mat-label>
                <input matInput type="number" formControlName="settlementDelay" />
                <mat-hint>ساعت</mat-hint>
                <mat-error>تأخیر تسویه الزامی است</mat-error>
              </mat-form-field>
            </div>
            <div class="row-2">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.dailyLimit' | translate }}</mat-label>
                <input matInput type="number" formControlName="dailyLimit" />
                <mat-error>سقف روزانه الزامی است</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.monthlyLimit' | translate }}</mat-label>
                <input matInput type="number" formControlName="monthlyLimit" />
                <mat-error>سقف ماهانه الزامی است</mat-error>
              </mat-form-field>
            </div>
            <div class="row-2">
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.maxTransaction' | translate }}</mat-label>
                <input matInput type="number" formControlName="maxTransaction" />
                <mat-error>حداکثر مبلغ الزامی است</mat-error>
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>{{ 'gateway.create.minTransaction' | translate }}</mat-label>
                <input matInput type="number" formControlName="minTransaction" />
                <mat-error>حداقل مبلغ الزامی است</mat-error>
              </mat-form-field>
            </div>
            <mat-form-field appearance="outline">
              <mat-label>{{ 'gateway.create.feeModel' | translate }}</mat-label>
              <mat-select formControlName="feeModel">
                <mat-option value="flat">{{ 'gateway.fee.flat' | translate }}</mat-option>
                <mat-option value="percent">{{ 'gateway.fee.percent' | translate }}</mat-option>
                <mat-option value="percent_plus_flat">{{ 'gateway.fee.percent_plus_flat' | translate }}</mat-option>
                <mat-option value="tiered">{{ 'gateway.fee.tiered' | translate }}</mat-option>
              </mat-select>
              <mat-error>مدل کارمزد الزامی است</mat-error>
            </mat-form-field>
            <div class="row-2">
              <mat-form-field appearance="outline">
                <mat-label>درصد کارمزد (%)</mat-label>
                <input matInput type="number" formControlName="feePercentage" min="0" max="100" step="0.1" />
              </mat-form-field>
              <mat-form-field appearance="outline">
                <mat-label>کارمزد ثابت (ریال)</mat-label>
                <input matInput type="number" formControlName="feeFixed" min="0" />
              </mat-form-field>
            </div>
            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>{{ 'common.back' | translate }}</button>
              <button mat-flat-button color="primary" matStepperNext>{{ 'gateway.create.next' | translate }}</button>
            </div>
          </form>
        </mat-step>

        <!-- Step 5: Accounts & Review -->
        <mat-step [stepControl]="accountsForm" [label]="'gateway.create.stepAccounts' | translate">
          <form [formGroup]="accountsForm" class="step-form">
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.settlementAccount' | translate }}</mat-label>
              <input matInput dir="ltr" formControlName="settlementAccount" />
              <mat-error>حساب تسویه الزامی است</mat-error>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full">
              <mat-label>{{ 'gateway.create.merchantAccount' | translate }}</mat-label>
              <input matInput dir="ltr" formControlName="merchantAccount" />
              <mat-error>حساب پذیرنده الزامی است</mat-error>
            </mat-form-field>
            <div class="step-actions">
              <button mat-stroked-button matStepperPrevious>{{ 'common.back' | translate }}</button>
              <button mat-flat-button color="primary" (click)="submit()" [disabled]="submitting">
                @if (submitting) { <mat-spinner diameter="20"></mat-spinner> }
                {{ submitLabel | translate }}
              </button>
            </div>
          </form>
        </mat-step>
      </mat-stepper>
    </mat-card>
  `,
  styles: [`
    :host { display: block; }
    .wiz-card { border-radius: 18px; border: 1px solid #e8ecf1; padding: 8px 8px 20px; }
    .step-form { display: flex; flex-direction: column; gap: 4px; padding: 16px 8px; max-width: 640px; }
    .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .full { width: 100%; }
    .step-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 16px; }
    .step-actions button { display: flex; align-items: center; gap: 8px; }
    mat-spinner { display: inline-block; }
    @media (max-width: 600px) { .row-2 { grid-template-columns: 1fr; } }
  `]
})
export class GatewayForm {
  @Input() submitLabel = 'common.save';
  @Input() submitting = false;
  @Input() set initial(g: GatewayDto | null) {
    if (g) {
      this.identityForm.patchValue({ name: g.name, displayName: g.displayName, providerCode: g.providerCode, type: g.type });
      this.envForm.patchValue({ environment: g.environment, status: g.status, priority: g.priority, weight: g.weight, routingStrategy: g.routingStrategy });
      this.methodsForm.patchValue({ supportedMethods: g.supportedMethods, supportedCurrencies: g.supportedCurrencies });
      this.configForm.patchValue({
        apiEndpoint: g.apiEndpoint, verifyEndpoint: g.verifyEndpoint, refundEndpoint: g.refundEndpoint,
        timeout: g.timeout, settlementDelay: g.settlementDelay, dailyLimit: g.dailyLimit,
        monthlyLimit: g.monthlyLimit, maxTransaction: g.maxTransaction, minTransaction: g.minTransaction, feeModel: g.feeModel,
        feePercentage: (g as any).feePercentage ?? 0, feeFixed: (g as any).feeFixed ?? 0
      });
      this.accountsForm.patchValue({ settlementAccount: g.settlementAccount, merchantAccount: g.merchantAccount });
    }
  }
  @Output() saved = new EventEmitter<GatewayFormValue>();

  private readonly fb = inject(FormBuilder);
  private readonly translate = inject(TranslateService);

  readonly providers = PROVIDERS;
  readonly allMethods: PaymentMethod[] = ALL_PAYMENT_METHODS;
  readonly currencies = SUPPORTED_CURRENCIES;

  readonly identityForm = this.fb.group({
    name: ['', Validators.required],
    displayName: ['', Validators.required],
    providerCode: ['', Validators.required],
    type: ['psp' as GatewayType, Validators.required]
  });

  readonly envForm = this.fb.group({
    environment: ['production' as GatewayEnvironment, Validators.required],
    status: ['online' as GatewayStatus, Validators.required],
    priority: [1, Validators.required],
    weight: [1, Validators.required],
    routingStrategy: ['priority' as RoutingStrategy, Validators.required]
  });

  readonly methodsForm = this.fb.group({
    supportedMethods: [[] as PaymentMethod[], Validators.required],
    supportedCurrencies: [[] as string[], Validators.required]
  });

  readonly configForm = this.fb.group({
    apiEndpoint: ['', Validators.required],
    verifyEndpoint: ['', Validators.required],
    refundEndpoint: ['', Validators.required],
    timeout: [30000, Validators.required],
    settlementDelay: [24, Validators.required],
    dailyLimit: [0, Validators.required],
    monthlyLimit: [0, Validators.required],
    maxTransaction: [0, Validators.required],
    minTransaction: [0, Validators.required],
    feeModel: ['percent' as FeeModel, Validators.required],
    feePercentage: [0],
    feeFixed: [0]
  });

  readonly accountsForm = this.fb.group({
    settlementAccount: ['', Validators.required],
    merchantAccount: ['', Validators.required]
  });

  onProviderChange(code: string): void {
    const p = getProvider(code);
    if (p) {
      this.configForm.patchValue({
        apiEndpoint: p.defaultApiEndpoint ?? '',
        verifyEndpoint: p.defaultVerifyEndpoint ?? '',
        refundEndpoint: p.defaultRefundEndpoint ?? ''
      });
      this.methodsForm.patchValue({ supportedMethods: p.supportedMethods });
    }
  }

  submit(): void {
    if ([this.identityForm, this.envForm, this.methodsForm, this.configForm, this.accountsForm].some((f) => f.invalid)) {
      this.identityForm.markAllAsTouched();
      this.envForm.markAllAsTouched();
      this.methodsForm.markAllAsTouched();
      this.configForm.markAllAsTouched();
      this.accountsForm.markAllAsTouched();
      return;
    }
    const value: GatewayFormValue = {
      ...this.identityForm.getRawValue(),
      ...this.envForm.getRawValue(),
      ...this.methodsForm.getRawValue(),
      ...this.configForm.getRawValue(),
      ...this.accountsForm.getRawValue()
    } as GatewayFormValue;
    this.saved.emit(value);
  }
}
