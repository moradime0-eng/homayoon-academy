import { Component, OnInit, signal, computed, Inject, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
  AbstractControl,
} from '@angular/forms';
import { UpdateProfileRequest } from '../../../core/models/user.model';
import { RouterModule } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';
import { ImageFallbackDirective } from '../../../shared/directives/image-fallback.directive';
import { RichTextEditorComponent } from '../../../shared/components/rich-text-editor/rich-text-editor.component';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatIconModule, RouterModule, ImageFallbackDirective, RichTextEditorComponent],
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  profileForm!: FormGroup;
  isUpdating = signal(false);
  isUploadingAvatar = signal(false);
  successMsg = signal('');
  errorMsg = signal('');
  copiedField = signal<string | null>(null);
  avatarPreview = signal<string | null>(null);

  readonly professional = computed(() => ['instructor', 'admin'].includes(this.authService.userRole() ?? ''));
  readonly maxBioLength = 300;

  private professionalValues() {
    const profile = this.authService.currentUser()?.instructorProfile;
    return {
      headline: profile?.headline ?? '', biography: profile?.biography ?? '',
      expertise: profile?.expertise?.join('، ') ?? '', website: profile?.website ?? '',
      linkedin: profile?.socialLinks?.linkedin ?? '', twitter: profile?.socialLinks?.twitter ?? '',
      instagram: profile?.socialLinks?.instagram ?? '', youtube: profile?.socialLinks?.youtube ?? '',
    };
  }
  private isBrowser = false;

  constructor(
    private fb: FormBuilder,
    public authService: AuthService,
    @Inject(PLATFORM_ID) private platformId: Object,
  ) {
    this.isBrowser = isPlatformBrowser(this.platformId);
  }

  ngOnInit(): void {
    const user = this.authService.currentUser();

    this.profileForm = this.fb.group({
      fullName: [user?.fullName || '', [Validators.required, Validators.minLength(3)]],
      phone: [user?.phone || '', [Validators.pattern(/^09\d{9}$/)]],
      bio: [user?.bio || '', [Validators.maxLength(this.maxBioLength)]],
    });

    if (this.professional()) {
      const values = this.professionalValues();
      this.profileForm.addControl('professional', this.fb.group({
        ...values, headline: [values.headline, Validators.maxLength(200)],
        biography: [values.biography, Validators.maxLength(3000)],
      }));
    }

    if (user?.avatar) {
      this.avatarPreview.set(user.avatar);
    }
  }

  get fullNameCtrl(): AbstractControl {
    return this.profileForm.get('fullName')!;
  }
  get phoneCtrl(): AbstractControl {
    return this.profileForm.get('phone')!;
  }
  get bioCtrl(): AbstractControl | null {
    return this.profileForm.get('bio');
  }

  get bioLength(): number {
    return this.bioCtrl?.value?.length || 0;
  }

  get userInitials(): string {
    const name = this.fullNameCtrl?.value || this.authService.currentUser()?.fullName || 'کاربر';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return `${parts[0][0]} ${parts[1][0]}`;
    }
    return parts[0]?.[0] || 'ک';
  }

  get isFormDirty(): boolean {
    return this.profileForm ? this.profileForm.dirty : false;
  }

  /** تغییر تصویر: پیش‌نمایش آنی + آپلود همزمان به سرور (مشابه پروفایل مدرس) */
  onAvatarChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || !input.files[0]) return;

    const file = input.files[0];

    if (file.size > 5 * 1024 * 1024) {
      this.errorMsg.set('حجم تصویر نباید بیشتر از ۵ مگابایت باشد.');
      return;
    }

    if (this.isUploadingAvatar()) return;
    const previous = this.avatarPreview();
    const preview = URL.createObjectURL(file);
    this.avatarPreview.set(preview);
    input.value = '';
    this.isUploadingAvatar.set(true);
    this.errorMsg.set('');
    this.successMsg.set('');

    this.authService.uploadAvatar(file).subscribe({
      next: (res: any) => {
        this.isUploadingAvatar.set(false);
        const serverAvatarUrl = res?.data?.avatar || res?.data?.user?.avatar || res?.avatar;
        this.avatarPreview.set(serverAvatarUrl || previous);
        URL.revokeObjectURL(preview);
        this.successMsg.set('تصویر پروفایل با موفقیت در سرور ذخیره شد.');
      },
      error: (err: any) => {
        this.isUploadingAvatar.set(false);
        this.avatarPreview.set(previous);
        URL.revokeObjectURL(preview);
        this.errorMsg.set(err?.error?.message || 'خطا در آپلود تصویر');
      },
    });
  }

  copyToClipboard(text: string, fieldKey: string): void {
    if (!this.isBrowser || !text) return;

    navigator.clipboard.writeText(text).then(() => {
      this.copiedField.set(fieldKey);
      setTimeout(() => this.copiedField.set(null), 2500);
    });
  }

  resetForm(): void {
    const user = this.authService.currentUser();
    this.profileForm.reset({
      fullName: user?.fullName || '',
      phone: user?.phone || '',
      bio: user?.bio || '',
      professional: this.professionalValues(),
    });
    this.avatarPreview.set(user?.avatar || null);
    this.successMsg.set('');
    this.errorMsg.set('');
  }

  onSubmit(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.isUpdating.set(true);
    this.successMsg.set('');
    this.errorMsg.set('');

    const formVal = this.profileForm.value;

    const payload: UpdateProfileRequest = {};
    for (const key of ['fullName', 'phone', 'bio'] as const) {
      if (this.profileForm.get(key)?.dirty) payload[key] = formVal[key].trim();
    }
    if (this.professional() && this.profileForm.get('professional')?.dirty) {
      const { headline, biography, expertise, website, linkedin, twitter, youtube, instagram } = formVal.professional;
      Object.assign(payload, {
        headline: headline.trim(), biography: biography.trim(), website: website.trim(),
        expertise: expertise.split(/[,،]/).map((item: string) => item.trim()).filter(Boolean),
        socialLinks: { linkedin: linkedin.trim(), twitter: twitter.trim(), youtube: youtube.trim(), instagram: instagram.trim() },
      });
    }
    this.authService.updateProfile(payload).subscribe({
      next: () => {
        this.isUpdating.set(false);
        this.profileForm.markAsPristine();
        this.successMsg.set('اطلاعات کاربری شما با موفقیت بروزرسانی و ذخیره شد.');

        if (this.isBrowser) {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      },
      error: (err) => {
        this.isUpdating.set(false);

        // 🆕 نمایش خطای دقیق بک‌اند به کاربر
        let msg = 'متأسفانه در ثبت اطلاعات خطایی رخ داد.';
        if (err?.error?.errors && Array.isArray(err.error.errors) && err.error.errors.length > 0) {
          const firstErr = err.error.errors[0];
          msg = `خطای اعتبارسنجی: ${firstErr.msg || firstErr.message || ''} (${firstErr.path || firstErr.param || ''})`;
        } else if (err?.error?.message) {
          msg = err.error.message;
        }

        this.errorMsg.set(msg);
      },
    });
  }
}
