import { CommonModule } from '@angular/common';
import { Component, inject, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { TranslatePipe, TranslateService } from '@ngx-translate/core';

import { MerchantApiService, MerchantFormValue, RiskLevel } from '../merchant-api.service';

interface StepDef {
  key: string;
  icon: string;
  titleKey: string;
  descKey: string;
}

@Component({
  selector: 'app-merchant-create',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule, RouterLink, FormsModule, ReactiveFormsModule, TranslatePipe,
    MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule,
    MatInputModule, MatSelectModule, MatSnackBarModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="create-page">

      <!-- Left Sidebar: Step Navigator -->
      <aside class="sidebar">
        <div class="sidebar-header">
          <button mat-icon-button routerLink="/admin/merchants" class="back-btn">
            <mat-icon>arrow_forward</mat-icon>
          </button>
          <div>
            <h2>{{ 'merchant.create.title' | translate }}</h2>
            <p>{{ 'merchant.create.subtitle' | translate }}</p>
          </div>
        </div>

        <!-- Progress Bar -->
        <div class="progress-track">
          <div class="progress-fill" [style.width.%]="progressPercent()"></div>
        </div>
        <span class="progress-label">{{ currentStep() + 1 }} / {{ steps.length }}</span>

        <!-- Step List -->
        <nav class="step-nav">
          @for (step of steps; track step.key; let i = $index) {
            <button
              class="step-item"
              [class.active]="i === currentStep()"
              [class.completed]="i < currentStep()"
              (click)="goToStep(i)"
            >
              <div class="step-circle">
                @if (i < currentStep()) {
                  <mat-icon>check</mat-icon>
                } @else {
                  <span>{{ i + 1 }}</span>
                }
              </div>
              <div class="step-info">
                <span class="step-title">{{ step.titleKey | translate }}</span>
                <span class="step-desc">{{ step.descKey | translate }}</span>
              </div>
              @if (i === currentStep()) {
                <div class="step-active-dot"></div>
              }
            </button>
          }
        </nav>

        <div class="sidebar-footer">
          <mat-icon>storefront</mat-icon>
          <span>{{ 'merchant.create.eyebrow' | translate }}</span>
        </div>
      </aside>

      <!-- Right Content: Form -->
      <main class="content">
        <div class="content-inner">

          <!-- Step 1: Business Info -->
          @if (currentStep() === 0) {
            <div class="step-content">
              <div class="step-header">
                <div class="step-icon-circle"><mat-icon>business</mat-icon></div>
                <div>
                  <h1>{{ 'merchant.create.stepBusiness' | translate }}</h1>
                  <p class="step-hint">اطلاعات حقوقی و ثبتی کسب‌وکار را وارد کنید</p>
                </div>
              </div>

              <form [formGroup]="businessForm" class="form-grid">
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.businessName' | translate }}</mat-label>
                  <input matInput formControlName="businessName" [placeholder]="'merchant.create.businessNamePlaceholder' | translate" />
                  <mat-icon matPrefix>store</mat-icon>
                  <mat-error>نام کسب‌وکار الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.legalName' | translate }}</mat-label>
                  <input matInput formControlName="legalName" [placeholder]="'merchant.create.legalNamePlaceholder' | translate" />
                  <mat-icon matPrefix>account_balance</mat-icon>
                  <mat-error>نام حقوقی الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'merchant.create.registrationNumber' | translate }}</mat-label>
                  <input matInput formControlName="registrationNumber" dir="ltr" />
                  <mat-icon matPrefix>confirmation_number</mat-icon>
                  <mat-error>شماره ثبت الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'merchant.create.economicCode' | translate }}</mat-label>
                  <input matInput formControlName="economicCode" dir="ltr" />
                  <mat-icon matPrefix>pin</mat-icon>
                </mat-form-field>

                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.website' | translate }}</mat-label>
                  <input matInput formControlName="website" dir="ltr" [placeholder]="'merchant.create.websitePlaceholder' | translate" />
                  <mat-icon matPrefix>language</mat-icon>
                </mat-form-field>

                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.description' | translate }}</mat-label>
                  <textarea matInput formControlName="description" rows="3"></textarea>
                  <mat-icon matPrefix>notes</mat-icon>
                </mat-form-field>
              </form>
            </div>
          }

          <!-- Step 2: Owner Info -->
          @if (currentStep() === 1) {
            <div class="step-content">
              <div class="step-header">
                <div class="step-icon-circle owner"><mat-icon>person</mat-icon></div>
                <div>
                  <h1>{{ 'merchant.create.stepOwner' | translate }}</h1>
                  <p class="step-hint">اطلاعات مالک یا نماینده قانونی پذیرنده</p>
                </div>
              </div>

              <form [formGroup]="ownerForm" class="form-grid">
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.ownerFullName' | translate }}</mat-label>
                  <input matInput formControlName="ownerFullName" />
                  <mat-icon matPrefix>badge</mat-icon>
                  <mat-error>نام مالک الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.nationalId' | translate }}</mat-label>
                  <input matInput formControlName="nationalId" dir="ltr" />
                  <mat-icon matPrefix>fingerprint</mat-icon>
                  <mat-error>کد ملی الزامی است</mat-error>
                </mat-form-field>
              </form>
            </div>
          }

          <!-- Step 3: Contact Info -->
          @if (currentStep() === 2) {
            <div class="step-content">
              <div class="step-header">
                <div class="step-icon-circle contact"><mat-icon>contact_phone</mat-icon></div>
                <div>
                  <h1>{{ 'merchant.create.stepContact' | translate }}</h1>
                  <p class="step-hint">راه‌های ارتباطی پذیرنده</p>
                </div>
              </div>

              <form [formGroup]="contactForm" class="form-grid">
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.contactPerson' | translate }}</mat-label>
                  <input matInput formControlName="contactPerson" />
                  <mat-icon matPrefix>person_search</mat-icon>
                  <mat-error>شخص تماس الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'merchant.create.mobile' | translate }}</mat-label>
                  <input matInput formControlName="mobile" dir="ltr" placeholder="09123456789" />
                  <mat-icon matPrefix>phone_iphone</mat-icon>
                  <mat-error>موبایل الزامی است</mat-error>
                </mat-form-field>

                <mat-form-field appearance="outline">
                  <mat-label>{{ 'merchant.create.email' | translate }}</mat-label>
                  <input matInput formControlName="email" dir="ltr" placeholder="email@example.com" />
                  <mat-icon matPrefix>email</mat-icon>
                  @if (contactForm.get('email')?.hasError('required')) {
                    <mat-error>ایمیل الزامی است</mat-error>
                  }
                  @if (contactForm.get('email')?.hasError('email')) {
                    <mat-error>ایمیل معتبر نیست</mat-error>
                  }
                </mat-form-field>
              </form>
            </div>
          }

          <!-- Step 4: Risk & Tags -->
          @if (currentStep() === 3) {
            <div class="step-content">
              <div class="step-header">
                <div class="step-icon-circle risk"><mat-icon>shield</mat-icon></div>
                <div>
                  <h1>{{ 'merchant.create.stepRisk' | translate }}</h1>
                  <p class="step-hint">سطح ریسک و برچسب‌های پذیرنده</p>
                </div>
              </div>

              <form [formGroup]="riskForm" class="form-grid">
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.riskLevel' | translate }}</mat-label>
                  <mat-select formControlName="riskLevel">
                    <mat-option value="low">🟢 {{ 'merchant.create.riskLow' | translate }}</mat-option>
                    <mat-option value="medium">🟡 {{ 'merchant.create.riskMedium' | translate }}</mat-option>
                    <mat-option value="high">🟠 {{ 'merchant.create.riskHigh' | translate }}</mat-option>
                    <mat-option value="critical">🔴 {{ 'merchant.create.riskCritical' | translate }}</mat-option>
                  </mat-select>
                  <mat-icon matPrefix>security</mat-icon>
                </mat-form-field>

                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>{{ 'merchant.create.tags' | translate }}</mat-label>
                  <input matInput formControlName="tagsStr" [placeholder]="'merchant.create.tagsPlaceholder' | translate" />
                  <mat-icon matPrefix>sell</mat-icon>
                  <mat-hint>با کاما (,) جدا کنید</mat-hint>
                </mat-form-field>
              </form>
            </div>
          }

          <!-- Step 5: Review & Confirm -->
          @if (currentStep() === 4) {
            <div class="step-content">
              <div class="step-header">
                <div class="step-icon-circle review"><mat-icon>fact_check</mat-icon></div>
                <div>
                  <h1>{{ 'merchant.create.reviewTitle' | translate }}</h1>
                  <p class="step-hint">اطلاعات وارد شده را بررسی و تأیید کنید</p>
                </div>
              </div>

              <div class="review-cards">
                <div class="review-card">
                  <div class="review-card-header">
                    <mat-icon>business</mat-icon>
                    <span>{{ 'merchant.create.reviewBusiness' | translate }}</span>
                  </div>
                  <div class="review-card-body">
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewName' | translate }}</span>
                      <span class="review-value">{{ businessForm.value.businessName }}</span>
                    </div>
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewLegal' | translate }}</span>
                      <span class="review-value">{{ businessForm.value.legalName }}</span>
                    </div>
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewRegistration' | translate }}</span>
                      <span class="review-value" dir="ltr">{{ businessForm.value.registrationNumber }}</span>
                    </div>
                    @if (businessForm.value.economicCode) {
                      <div class="review-row">
                        <span class="review-label">{{ 'merchant.create.reviewEconomicCode' | translate }}</span>
                        <span class="review-value" dir="ltr">{{ businessForm.value.economicCode }}</span>
                      </div>
                    }
                    @if (businessForm.value.website) {
                      <div class="review-row">
                        <span class="review-label">{{ 'merchant.create.reviewWebsite' | translate }}</span>
                        <span class="review-value" dir="ltr">{{ businessForm.value.website }}</span>
                      </div>
                    }
                  </div>
                </div>

                <div class="review-card">
                  <div class="review-card-header">
                    <mat-icon>person</mat-icon>
                    <span>{{ 'merchant.create.reviewOwner' | translate }}</span>
                  </div>
                  <div class="review-card-body">
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewName' | translate }}</span>
                      <span class="review-value">{{ ownerForm.value.ownerFullName }}</span>
                    </div>
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewNationalId' | translate }}</span>
                      <span class="review-value" dir="ltr">{{ ownerForm.value.nationalId }}</span>
                    </div>
                  </div>
                </div>

                <div class="review-card">
                  <div class="review-card-header">
                    <mat-icon>contact_phone</mat-icon>
                    <span>{{ 'merchant.create.reviewContact' | translate }}</span>
                  </div>
                  <div class="review-card-body">
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewPerson' | translate }}</span>
                      <span class="review-value">{{ contactForm.value.contactPerson }}</span>
                    </div>
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewMobile' | translate }}</span>
                      <span class="review-value" dir="ltr">{{ contactForm.value.mobile }}</span>
                    </div>
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewEmail' | translate }}</span>
                      <span class="review-value" dir="ltr">{{ contactForm.value.email }}</span>
                    </div>
                  </div>
                </div>

                <div class="review-card">
                  <div class="review-card-header">
                    <mat-icon>security</mat-icon>
                    <span>{{ 'merchant.create.reviewRisk' | translate }}</span>
                  </div>
                  <div class="review-card-body">
                    <div class="review-row">
                      <span class="review-label">{{ 'merchant.create.reviewLevel' | translate }}</span>
                      <span class="review-value risk-badge" [attr.data-risk]="riskForm.value.riskLevel">
                        {{ riskForm.value.riskLevel }}
                      </span>
                    </div>
                    @if (riskForm.value.tagsStr) {
                      <div class="review-row">
                        <span class="review-label">{{ 'merchant.create.reviewTags' | translate }}</span>
                        <span class="review-value">{{ riskForm.value.tagsStr }}</span>
                      </div>
                    }
                  </div>
                </div>
              </div>
            </div>
          }

          <!-- Bottom Navigation -->
          <div class="bottom-nav">
            @if (currentStep() > 0) {
              <button mat-stroked-button (click)="prevStep()" class="nav-btn">
                <mat-icon>arrow_forward</mat-icon>
                {{ 'common.back' | translate }}
              </button>
            } @else {
              <div></div>
            }

            @if (currentStep() < steps.length - 1) {
              <button mat-flat-button color="primary" (click)="nextStep()" [disabled]="isCurrentStepInvalid()" class="nav-btn primary">
                {{ steps[currentStep() + 1].titleKey | translate }}
                <mat-icon>arrow_back</mat-icon>
              </button>
            } @else {
              <button mat-flat-button color="primary" (click)="submit()" [disabled]="submitting()" class="nav-btn primary submit-btn">
                @if (submitting()) {
                  <mat-spinner diameter="20"></mat-spinner>
                } @else {
                  <mat-icon>check_circle</mat-icon>
                }
                {{ submitting() ? ('merchant.create.creating' | translate) : ('merchant.create.createButton' | translate) }}
              </button>
            }
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    :host { display: block; }

    .create-page {
      display: flex;
      min-height: 100dvh;
      background: #f8fafc;
    }

    /* ── Sidebar ── */
    .sidebar {
      width: 320px;
      background: linear-gradient(180deg, #0f172a 0%, #1e293b 100%);
      color: #fff;
      padding: 28px 24px;
      display: flex;
      flex-direction: column;
      gap: 24px;
      flex-shrink: 0;
      position: sticky;
      top: 0;
      height: 100dvh;
      overflow-y: auto;
    }

    .sidebar-header { display: flex; align-items: flex-start; gap: 12px; }
    .back-btn { color: #94a3b8; }
    .sidebar-header h2 { margin: 0; font-size: 1.1rem; font-weight: 700; }
    .sidebar-header p { margin: 4px 0 0; font-size: 0.78rem; color: #94a3b8; line-height: 1.4; }

    .progress-track { height: 4px; background: #334155; border-radius: 4px; overflow: hidden; }
    .progress-fill { height: 100%; background: linear-gradient(90deg, #00a86b, #34d399); border-radius: 4px; transition: width 0.4s cubic-bezier(0.4, 0, 0.2, 1); }
    .progress-label { font-size: 0.72rem; color: #64748b; font-weight: 600; }

    .step-nav { display: flex; flex-direction: column; gap: 4px; flex: 1; }
    .step-item { display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: none; background: transparent; border-radius: 14px; cursor: pointer; transition: all 0.2s; position: relative; text-align: right; color: #94a3b8; }
    .step-item:hover { background: rgba(255,255,255,0.05); }
    .step-item.active { background: rgba(0,168,107,0.12); color: #fff; }
    .step-item.completed { color: #34d399; }

    .step-circle { width: 36px; height: 36px; border-radius: 50%; border: 2px solid #334155; display: grid; place-items: center; font-size: 0.85rem; font-weight: 700; flex-shrink: 0; transition: all 0.2s; }
    .step-item.active .step-circle { border-color: #00a86b; background: #00a86b; color: #fff; }
    .step-item.completed .step-circle { border-color: #34d399; background: #34d399; color: #0f172a; }
    .step-circle mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .step-info { display: flex; flex-direction: column; gap: 2px; }
    .step-title { font-size: 0.88rem; font-weight: 600; }
    .step-desc { font-size: 0.72rem; color: #64748b; }
    .step-item.active .step-desc { color: #94a3b8; }

    .step-active-dot { position: absolute; left: 0; top: 50%; transform: translateY(-50%); width: 3px; height: 24px; background: #00a86b; border-radius: 0 3px 3px 0; }

    .sidebar-footer { display: flex; align-items: center; gap: 8px; padding-top: 16px; border-top: 1px solid #1e293b; color: #475569; font-size: 0.78rem; }
    .sidebar-footer mat-icon { font-size: 18px; width: 18px; height: 18px; }

    /* ── Content ── */
    .content { flex: 1; padding: 32px 40px; overflow-y: auto; }
    .content-inner { max-width: 720px; display: flex; flex-direction: column; gap: 24px; }

    .step-header { display: flex; align-items: center; gap: 16px; margin-bottom: 8px; }
    .step-icon-circle { width: 52px; height: 52px; border-radius: 16px; background: linear-gradient(135deg, #ecfdf5, #d1fae5); display: grid; place-items: center; flex-shrink: 0; }
    .step-icon-circle mat-icon { color: #00a86b; font-size: 26px; width: 26px; height: 26px; }
    .step-icon-circle.owner { background: linear-gradient(135deg, #eff6ff, #dbeafe); }
    .step-icon-circle.owner mat-icon { color: #2563eb; }
    .step-icon-circle.contact { background: linear-gradient(135deg, #fefce8, #fef9c3); }
    .step-icon-circle.contact mat-icon { color: #ca8a04; }
    .step-icon-circle.risk { background: linear-gradient(135deg, #fdf2f8, #fce7f3); }
    .step-icon-circle.risk mat-icon { color: #db2777; }
    .step-icon-circle.review { background: linear-gradient(135deg, #f0fdf4, #dcfce7); }
    .step-icon-circle.review mat-icon { color: #16a34a; }

    .step-header h1 { margin: 0; font-size: 1.35rem; font-weight: 800; color: #0f172a; }
    .step-hint { margin: 2px 0 0; color: #64748b; font-size: 0.85rem; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #fff; border-radius: 20px; border: 1px solid #e8ecf1; padding: 28px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
    .span-2 { grid-column: 1 / -1; }
    .form-grid mat-form-field { width: 100%; }
    .form-grid mat-icon[matPrefix] { color: #94a3b8; margin-left: 8px; }

    .review-cards { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .review-card { background: #fff; border-radius: 18px; border: 1px solid #e8ecf1; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
    .review-card-header { display: flex; align-items: center; gap: 10px; padding: 14px 18px; background: #f8fafc; border-bottom: 1px solid #f1f5f9; font-weight: 700; font-size: 0.88rem; color: #0f172a; }
    .review-card-header mat-icon { color: #00a86b; font-size: 20px; width: 20px; height: 20px; }
    .review-card-body { padding: 14px 18px; display: flex; flex-direction: column; gap: 10px; }
    .review-row { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .review-label { font-size: 0.78rem; color: #64748b; font-weight: 500; }
    .review-value { font-size: 0.85rem; color: #0f172a; font-weight: 600; text-align: left; }

    .risk-badge { display: inline-block; padding: 2px 10px; border-radius: 8px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }
    .risk-badge[data-risk="low"] { background: #dcfce7; color: #16a34a; }
    .risk-badge[data-risk="medium"] { background: #fef9c3; color: #ca8a04; }
    .risk-badge[data-risk="high"] { background: #ffedd5; color: #ea580c; }
    .risk-badge[data-risk="critical"] { background: #ffe4e6; color: #dc2626; }

    .bottom-nav { display: flex; justify-content: space-between; align-items: center; padding-top: 16px; border-top: 1px solid #e8ecf1; }
    .nav-btn { display: flex; align-items: center; gap: 8px; height: 46px; padding: 0 24px; border-radius: 12px; font-weight: 600; }
    .nav-btn.primary { background: linear-gradient(135deg, #00a86b, #059669); color: #fff; }
    .submit-btn { min-width: 180px; justify-content: center; }
    .submit-btn mat-spinner { display: inline-block; }

    @media (max-width: 900px) {
      .create-page { flex-direction: column; }
      .sidebar { width: 100%; height: auto; position: relative; padding: 20px; gap: 16px; }
      .step-nav { flex-direction: row; overflow-x: auto; gap: 8px; }
      .step-item { flex-direction: column; text-align: center; padding: 10px 12px; min-width: 80px; }
      .step-info { display: none; }
      .step-active-dot { display: none; }
      .content { padding: 20px; }
      .form-grid { padding: 20px; grid-template-columns: 1fr; }
      .review-cards { grid-template-columns: 1fr; }
    }
  `]
})
export class MerchantCreate {
  private fb = inject(FormBuilder);
  private api = inject(MerchantApiService);
  private router = inject(Router);
  private snack = inject(MatSnackBar);
  private translate = inject(TranslateService);

  submitting = signal(false);
  currentStep = signal(0);

  steps: StepDef[] = [
    { key: 'business', icon: 'business', titleKey: 'merchant.create.stepBusiness', descKey: 'اطلاعات حقوقی' },
    { key: 'owner', icon: 'person', titleKey: 'merchant.create.stepOwner', descKey: 'مالک پذیرنده' },
    { key: 'contact', icon: 'contact_phone', titleKey: 'merchant.create.stepContact', descKey: 'راه‌های ارتباطی' },
    { key: 'risk', icon: 'security', titleKey: 'merchant.create.stepRisk', descKey: 'ریسک و برچسب' },
    { key: 'review', icon: 'fact_check', titleKey: 'merchant.create.stepReview', descKey: 'بررسی نهایی' },
  ];

  progressPercent = computed(() => ((this.currentStep()) / (this.steps.length - 1)) * 100);

  businessForm = this.fb.group({
    businessName: ['', Validators.required],
    legalName: ['', Validators.required],
    registrationNumber: ['', Validators.required],
    economicCode: [''],
    website: [''],
    description: ['']
  });

  ownerForm = this.fb.group({
    ownerFullName: ['', Validators.required],
    nationalId: ['', Validators.required]
  });

  contactForm = this.fb.group({
    contactPerson: ['', Validators.required],
    mobile: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]]
  });

  riskForm = this.fb.group({
    riskLevel: ['low' as RiskLevel],
    tagsStr: ['']
  });

  isCurrentStepInvalid(): boolean {
    const step = this.currentStep();
    if (step === 0) return this.businessForm.invalid;
    if (step === 1) return this.ownerForm.invalid;
    if (step === 2) return this.contactForm.invalid;
    return false;
  }

  nextStep(): void {
    if (this.isCurrentStepInvalid()) {
      this.markCurrentStepTouched();
      return;
    }
    this.currentStep.update(v => Math.min(v + 1, this.steps.length - 1));
  }

  prevStep(): void {
    this.currentStep.update(v => Math.max(v - 1, 0));
  }

  goToStep(index: number): void {
    if (index <= this.currentStep()) {
      this.currentStep.set(index);
    }
  }

  private markCurrentStepTouched(): void {
    const step = this.currentStep();
    if (step === 0) this.businessForm.markAllAsTouched();
    if (step === 1) this.ownerForm.markAllAsTouched();
    if (step === 2) this.contactForm.markAllAsTouched();
  }

  submit(): void {
    if (this.businessForm.invalid || this.ownerForm.invalid || this.contactForm.invalid) return;

    const tags = this.riskForm.value.tagsStr
      ? this.riskForm.value.tagsStr.split(',').map(t => t.trim()).filter(Boolean)
      : [];

    const payload: MerchantFormValue = {
      ...(this.businessForm.value as any),
      ...(this.ownerForm.value as any),
      ...(this.contactForm.value as any),
      riskLevel: (this.riskForm.value.riskLevel || 'low') as RiskLevel,
      tags
    };

    this.submitting.set(true);
    this.api.create(payload).subscribe({
      next: (res) => {
        this.snack.open(this.translate.instant('merchant.create.success'), undefined, { duration: 3000 });
        this.router.navigate(['/admin/merchants', res.data.merchant._id]);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg = err?.error?.message || this.translate.instant('merchant.create.error');
        this.snack.open(msg, undefined, { duration: 5000 });
      }
    });
  }
}