import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-woocommerce-plugin',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  styles: [`
    :host { display: block; }
    .page { max-width: 960px; margin: 0 auto; padding: 32px 24px; direction: rtl; font-family: 'Vazirmatn', sans-serif; }
    .hero {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      color: #fff; border-radius: 16px; padding: 40px 36px; margin-bottom: 32px;
      display: flex; align-items: center; gap: 24px;
    }
    .hero-icon { font-size: 56px; width: 56px; height: 56px; opacity: .9; }
    .hero h1 { margin: 0 0 8px; font-size: 1.6rem; font-weight: 700; }
    .hero p { margin: 0; opacity: .85; font-size: .95rem; line-height: 1.7; }
    .hero-actions { margin-top: 20px; display: flex; gap: 12px; flex-wrap: wrap; }
    .hero-actions a { text-decoration: none; }

    .badge { display: inline-block; background: #10b981; color: #fff; font-size: .75rem; font-weight: 600; padding: 3px 10px; border-radius: 12px; margin-bottom: 8px; }

    .section { margin-bottom: 28px; }
    .section h2 { font-size: 1.15rem; font-weight: 700; margin: 0 0 16px; color: #1e293b; display: flex; align-items: center; gap: 8px; }
    .section h2 mat-icon { color: #6366f1; font-size: 22px; width: 22px; height: 22px; }

    .features { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 16px; }
    .feature-card {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px;
      display: flex; gap: 14px; align-items: flex-start; transition: box-shadow .2s;
    }
    .feature-card:hover { box-shadow: 0 4px 16px rgba(0,0,0,.06); }
    .feature-card mat-icon { color: #6366f1; flex-shrink: 0; }
    .feature-card h3 { margin: 0 0 4px; font-size: .95rem; font-weight: 600; color: #1e293b; }
    .feature-card p { margin: 0; font-size: .85rem; color: #64748b; line-height: 1.6; }

    .steps { display: flex; flex-direction: column; gap: 16px; }
    .step { display: flex; gap: 16px; align-items: flex-start; }
    .step-num {
      width: 36px; height: 36px; border-radius: 50%; background: #6366f1; color: #fff;
      display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: .9rem; flex-shrink: 0;
    }
    .step-content h3 { margin: 0 0 4px; font-size: .95rem; font-weight: 600; color: #1e293b; }
    .step-content p { margin: 0; font-size: .85rem; color: #64748b; line-height: 1.6; }
    .step-content code {
      background: #f1f5f9; padding: 2px 8px; border-radius: 6px; font-size: .82rem;
      font-family: 'JetBrains Mono', monospace; direction: ltr; display: inline-block;
    }

    .settings-table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; }
    .settings-table th { background: #f8fafc; padding: 12px 16px; text-align: right; font-size: .85rem; font-weight: 600; color: #475569; border-bottom: 1px solid #e2e8f0; }
    .settings-table td { padding: 12px 16px; border-bottom: 1px solid #f1f5f9; font-size: .85rem; color: #334155; vertical-align: top; }
    .settings-table tr:last-child td { border-bottom: none; }
    .settings-table .key { font-family: 'JetBrains Mono', monospace; font-size: .8rem; background: #f1f5f9; padding: 2px 8px; border-radius: 4px; white-space: nowrap; direction: ltr; display: inline-block; }
    .settings-table .required { color: #ef4444; font-size: .75rem; }

    .flow-diagram {
      background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;
      display: flex; align-items: center; justify-content: center; gap: 12px; flex-wrap: wrap; font-size: .85rem; color: #475569;
    }
    .flow-step {
      background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 16px;
      font-weight: 600; font-size: .82rem; white-space: nowrap;
    }
    .flow-arrow { color: #6366f1; font-weight: 700; font-size: 1.2rem; }

    .notes {
      background: #fffbeb; border: 1px solid #fde68a; border-radius: 12px; padding: 20px;
    }
    .notes h3 { margin: 0 0 8px; font-size: .9rem; font-weight: 600; color: #92400e; display: flex; align-items: center; gap: 6px; }
    .notes ul { margin: 0; padding-right: 20px; }
    .notes li { font-size: .85rem; color: #78350f; line-height: 1.7; margin-bottom: 4px; }

    @media (max-width: 640px) {
      .hero { flex-direction: column; text-align: center; padding: 28px 20px; }
      .hero-actions { justify-content: center; }
      .flow-diagram { flex-direction: column; }
    }
  `],
  template: `
    <div class="page">
      <!-- Hero -->
      <div class="hero">
        <mat-icon class="hero-icon">extension</mat-icon>
        <div>
          <span class="badge">نسخه ۱.۰.۰</span>
          <h1>افزونه ووکامرس نیک‌پال</h1>
          <p>پرداخت امن و آسان فروشگاه ووکامرس خود را از طریق درگاه‌های بانکی ایران با اتصال مستقیم به نیک‌پال انجام دهید.</p>
          <div class="hero-actions">
            <a mat-flat-button color="primary" href="/api/v1/plugins/nikpal-woocommerce/download">
              <mat-icon>download</mat-icon>
              دانلود افزونه (ZIP)
            </a>
            <a mat-stroked-button href="https://github.com/nikpal/woocommerce-gateway" target="_blank" rel="noopener">
              <mat-icon>code</mat-icon>
              مشاهده سورس‌کد
            </a>
          </div>
        </div>
      </div>

      <!-- Features -->
      <div class="section">
        <h2><mat-icon>star</mat-icon> ویژگی‌ها</h2>
        <div class="features">
          <div class="feature-card">
            <mat-icon>link</mat-icon>
            <div>
              <h3>آدرس درگاه قابل تنظیم</h3>
              <p>آدرس API نیک‌پال را می‌توانید از تنظیمات تغییر دهید. نیازی به ویرایش کد نیست.</p>
            </div>
          </div>
          <div class="feature-card">
            <mat-icon>security</mat-icon>
            <div>
              <h3>پرداخت امن</h3>
              <p>اتصال مستقیم به API نیک‌پال با احراز هویت Bearer Token و بدون ذخیره اطلاعات حساس.</p>
            </div>
          </div>
          <div class="feature-card">
            <mat-icon>sync</mat-icon>
            <div>
              <h3>تایید خودکار</h3>
              <p>پس از بازگشت از درگاه بانک، پرداخت به‌صورت خودکار تایید و سفارش به‌روزرسانی می‌شود.</p>
            </div>
          </div>
          <div class="feature-card">
            <mat-icon>bug_report</mat-icon>
            <div>
              <h3>حالت دیباگ</h3>
              <p>لاگ کامل درخواست‌ها و پاسخ‌ها برای عیب‌یابی سریع در محیط توسعه.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Installation -->
      <div class="section">
        <h2><mat-icon>download</mat-icon> نصب و راه‌اندازی</h2>
        <div class="steps">
          <div class="step">
            <div class="step-num">۱</div>
            <div class="step-content">
              <h3>دانلود و آپلود</h3>
              <p>فایل ZIP افزونه را دانلود کرده و از مسیر <code>Plugins → Add New → Upload Plugin</code> در وردپرس آپلود کنید.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">۲</div>
            <div class="step-content">
              <h3>فعال‌سازی</h3>
              <p>افزونه را از لست افزونه‌ها فعال کنید. ووکامرس نسخه ۸.۰ یا بالاتر الزامی است.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">۳</div>
            <div class="step-content">
              <h3>پیکربندی</h3>
              <p>به مسیر <code>WooCommerce → Settings → Payments → NikPal</code> بروید و API Key و آدرس درگاه را وارد کنید.</p>
            </div>
          </div>
          <div class="step">
            <div class="step-num">۴</div>
            <div class="step-content">
              <h3>تست و تایید</h3>
              <p>یک سفارش آزمایشی ایجاد کنید و جریان پرداخت را تست نمایید.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Settings -->
      <div class="section">
        <h2><mat-icon>settings</mat-icon> تنظیمات افزونه</h2>
        <table class="settings-table">
          <thead>
            <tr><th>تنظیم</th><th>کلید</th><th>توضیحات</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>API Key <span class="required">*</span></td>
              <td><span class="key">api_key</span></td>
              <td>کلید API تولید شده در پنل نیک‌پال. از بخش پروفایل پذیرنده قابل دریافت است.</td>
            </tr>
            <tr>
              <td>آدرس درگاه <span class="required">*</span></td>
              <td><span class="key">gateway_url</span></td>
              <td>آدرس پایه API نیک‌پال. پیش‌فرض: <code>https://api.nikpal.ir</code></td>
            </tr>
            <tr>
              <td>عنوان</td>
              <td><span class="key">title</span></td>
              <td>عنوان نمایشی درگاه در صفحه پرداخت مشتری.</td>
            </tr>
            <tr>
              <td>توضیحات</td>
              <td><span class="key">description</span></td>
              <td>توضیحات نمایشی در صفحه پرداخت.</td>
            </tr>
            <tr>
              <td>حالت دیباگ</td>
              <td><span class="key">debug_mode</span></td>
              <td>فعال‌سازی لاگ درخواست‌ها و پاسخ‌ها در فایل error_log وردپرس.</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Payment Flow -->
      <div class="section">
        <h2><mat-icon>swap_horiz</mat-icon> جریان پرداخت</h2>
        <div class="flow-diagram">
          <span class="flow-step">مشتری</span>
          <span class="flow-arrow">←</span>
          <span class="flow-step">ووکامرس</span>
          <span class="flow-arrow">←</span>
          <span class="flow-step">نیک‌پال API</span>
          <span class="flow-arrow">←</span>
          <span class="flow-step">درگاه بانک</span>
          <span class="flow-arrow">←</span>
          <span class="flow-step">بازگشت Callback</span>
          <span class="flow-arrow">←</span>
          <span class="flow-step">Verify & تایید سفارش</span>
        </div>
      </div>

      <!-- Notes -->
      <div class="section">
        <div class="notes">
          <h3><mat-icon>info</mat-icon> نکات مهم</h3>
          <ul>
            <li>در فیلد آدرس درگاه، فقط آدرس پایه را وارد کنید (مثلاً <code>https://api.nikpal.ir</code>). افزونه مسیرهای API را خودش اضافه می‌کند.</li>
            <li>اگر آدرس درگاه تغییر کرد، فقط همین فیلد را ویرایش کنید — نیازی به تغییر کد نیست.</li>
            <li>API Key را از پنل پذیرنده نیک‌پال دریافت کنید و هرگز در اختیار دیگران قرار ندهید.</li>
            <li>نسخه مورد نیاز: وردپرس ۶.۴+ و ووکامرس ۸.۰+ و PHP ۷.۴+</li>
          </ul>
        </div>
      </div>
    </div>
  `
})
export class WoocommercePlugin {}