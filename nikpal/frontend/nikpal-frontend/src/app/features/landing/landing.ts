import { Component, ChangeDetectionStrategy } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-landing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, MatButtonModule, MatIconModule],
  template: `
    <!-- Navbar -->
    <nav class="nav">
      <div class="nav-inner">
        <div class="nav-brand">
          <div class="brand-icon">NP</div>
          <span class="brand-name">نیک‌پال</span>
        </div>
        <div class="nav-links">
          <a href="#features">ویژگی‌ها</a>
          <a href="#how">چگونه کار می‌کند</a>
          <a href="#pricing">تعرفه‌ها</a>
          <a routerLink="/auth/login" class="nav-login">ورود</a>
          <a routerLink="/register" class="nav-cta">ثبت‌نام پذیرنده</a>
        </div>
      </div>
    </nav>

    <!-- Hero -->
    <section class="hero">
      <div class="hero-bg"></div>
      <div class="hero-inner">
        <div class="hero-content">
          <span class="hero-badge">پلتفرم پرداخت هوشمند</span>
          <h1>پرداخت‌های آنلاین خود را<br/><span class="highlight">ساده و امن</span> مدیریت کنید</h1>
          <p class="hero-desc">نیک‌پال یک پلتفرم جامع مدیریت پرداخت برای کسب‌وکارهاست. با یکپارچه‌سازی چندین درگاه بانکی، گزارش‌گیری لحظه‌ای و تسویه خودکار، پرداخت‌هایتان را هوشمندانه کنترل کنید.</p>
          <div class="hero-actions">
            <a routerLink="/register" class="btn-primary">رایگان شروع کنید <mat-icon>arrow_back</mat-icon></a>
            <a href="#features" class="btn-ghost">بیشتر بدانید</a>
          </div>
          <div class="hero-stats">
            <div class="stat"><strong>+۱۲</strong><span>درگاه بانکی</span></div>
            <div class="stat"><strong>۹۹.۹%</strong><span>آپتایم</span></div>
            <div class="stat"><strong>رایگان</strong><span>شروع</span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section id="features" class="features">
      <div class="section-inner">
        <span class="section-badge">ویژگی‌ها</span>
        <h2>چرا نیک‌پال؟</h2>
        <p class="section-desc">ابزارهایی که برای مدیریت حرفه‌ای پرداخت‌هایتان نیاز دارید</p>

        <div class="features-grid">
          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #00a86b, #34d399)">
              <mat-icon>account_balance</mat-icon>
            </div>
            <h3>چند درگاه بانکی</h3>
            <p>اتصال به بیش از ۱۲ درگاه بانکی شامل ملت، پارسیان، سامان، زرین‌پال و بیشتر</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #3b82f6, #60a5fa)">
              <mat-icon>dashboard</mat-icon>
            </div>
            <h3>داشبورد لحظه‌ای</h3>
            <p>مشاهده تراکنش‌ها، درآمد، نرخ موفقیت و تمام آمار مالی در یک نگاه</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #f59e0b, #fbbf24)">
              <mat-icon>sync_alt</mat-icon>
            </div>
            <h3>تسویه خودکار</h3>
            <p>تسویه حساب خودکار با پذیرندگان در بازه‌های زمانی دلخواه</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #8b5cf6, #a78bfa)">
              <mat-icon>security</mat-icon>
            </div>
            <h3>امنیت بالا</h3>
            <p>رمزنگاری پیشرفته، احراز هویت دو مرحله‌ای و لاگ تمام فعالیت‌ها</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #ec4899, #f472b6)">
              <mat-icon>webhook</mat-icon>
            </div>
            <h3>وب‌هوک و API</h3>
            <p>اعلان لحظه‌ای رویدادها به سیستم شما از طریق وب‌هوک و REST API</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon" style="background: linear-gradient(135deg, #06b6d4, #22d3ee)">
              <mat-icon>analytics</mat-icon>
            </div>
            <h3>گزارش‌گیری پیشرفته</h3>
            <p>خروجی Excel و CSV، فیلترهای پیشرفته و تحلیل روند پرداخت‌ها</p>
          </div>
        </div>
      </div>
    </section>

    <!-- How it works -->
    <section id="how" class="how-it-works">
      <div class="section-inner">
        <span class="section-badge">شروع سریع</span>
        <h2>در ۳ قدم شروع کنید</h2>

        <div class="steps">
          <div class="step">
            <div class="step-num">۱</div>
            <h3>ثبت‌نام کنید</h3>
            <p>فرم ثبت‌نام را تکمیل کنید. حساب شما در کمتر از ۲۴ ساعت فعال می‌شود.</p>
          </div>
          <div class="step-arrow"><mat-icon>arrow_back</mat-icon></div>
          <div class="step">
            <div class="step-num">۲</div>
            <h3>درگاه را متصل کنید</h3>
            <p>کلید API خود را دریافت و درگاه پرداخت را در سایت خود ادغام کنید.</p>
          </div>
          <div class="step-arrow"><mat-icon>arrow_back</mat-icon></div>
          <div class="step">
            <div class="step-num">۳</div>
            <h3>پرداخت دریافت کنید</h3>
            <p>تراکنش‌ها را مدیریت، تسویه‌ها را رصد و گزارش‌ها را بررسی کنید.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Pricing -->
    <section id="pricing" class="pricing">
      <div class="section-inner">
        <span class="section-badge">تعرفه‌ها</span>
        <h2>ساده و شفاف</h2>
        <p class="section-desc">بدون هزینه ماهانه — فقط به ازای هر تراکنش موفق</p>

        <div class="pricing-cards">
          <div class="price-card">
            <h3>شروع رایگان</h3>
            <div class="price">رایگان</div>
            <ul>
              <li>✓ تا ۱۰۰ تراکنش در ماه</li>
              <li>✓ ۱ درگاه بانکی</li>
              <li>✓ داشبورد پایه</li>
              <li>✓ پشتیبانی ایمیلی</li>
            </ul>
            <a routerLink="/register" class="btn-outline">شروع رایگان</a>
          </div>
          <div class="price-card featured">
            <div class="popular-badge">محبوب</div>
            <h3>حرفه‌ای</h3>
            <div class="price">۱.۵٪ <small>به ازای هر تراکنش</small></div>
            <ul>
              <li>✓ تراکنش نامحدود</li>
              <li>✓ تمام درگاه‌ها</li>
              <li>✓ گزارش‌گیری پیشرفته</li>
              <li>✓ وب‌هوک و API</li>
              <li>✓ تسویه خودکار</li>
              <li>✓ پشتیبانی تلفنی</li>
            </ul>
            <a routerLink="/register" class="btn-primary-sm">ثبت‌نام</a>
          </div>
          <div class="price-card">
            <h3>سازمانی</h3>
            <div class="price">توافقی</div>
            <ul>
              <li>✓ همه امکانات حرفه‌ای</li>
              <li>✓ تعرفه ویژه حجم بالا</li>
              <li>✓ مدیر حساب اختصاصی</li>
              <li>✓ SLA سفارشی</li>
            </ul>
            <a routerLink="/register" class="btn-outline">تماس با ما</a>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="cta">
      <div class="section-inner">
        <h2>آماده‌اید پرداخت‌هایتان را هوشمند کنید؟</h2>
        <p>همین الان ثبت‌نام کنید و در کمتر از ۵ دقیقه اولین پرداخت خود را دریافت کنید.</p>
        <a routerLink="/register" class="btn-primary-lg">رایگان ثبت‌نام کنید <mat-icon>arrow_back</mat-icon></a>
      </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
      <div class="footer-inner">
        <div class="footer-brand">
          <div class="brand-icon-sm">NP</div>
          <span>نیک‌پال</span>
          <p>پلتفرم پرداخت هوشمند برای کسب‌وکارها</p>
        </div>
        <div class="footer-links">
          <div><h4>محصول</h4><a href="#features">ویژگی‌ها</a><a href="#pricing">تعرفه‌ها</a><a routerLink="/docs">مستندات API</a></div>
          <div><h4>پشتیبانی</h4><a routerLink="/auth/login">ورود</a><a routerLink="/register">ثبت‌نام</a></div>
        </div>
        <div class="footer-bottom">
          <span>© ۱۴۰۵ نیک‌پال. تمامی حقوق محفوظ است.</span>
          <a
            class="enamad-seal"
            referrerpolicy="origin"
            target="_blank"
            rel="noopener"
            href="https://trustseal.enamad.ir/?id=8885337&Code=1eYSHxfDRXWI2cGTRN1Ms3TxCWKIU6qM"
            aria-label="نماد اعتماد الکترونیکی"
          >
            <img
              referrerpolicy="origin"
              src="https://trustseal.enamad.ir/logo.aspx?id=8885337&Code=1eYSHxfDRXWI2cGTRN1Ms3TxCWKIU6qM"
              alt="نماد اعتماد الکترونیکی"
              [attr.code]="'1eYSHxfDRXWI2cGTRN1Ms3TxCWKIU6qM'"
            >
          </a>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    :host { display: block; direction: rtl; font-family: 'Vazirmatn', sans-serif; }

    /* ── Nav ── */
    .nav { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: rgba(255,255,255,0.92); backdrop-filter: blur(12px); border-bottom: 1px solid #e8ecf1; }
    .nav-inner { max-width: 1200px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; padding: 12px 24px; }
    .nav-brand { display: flex; align-items: center; gap: 10px; }
    .brand-icon { width: 36px; height: 36px; border-radius: 10px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; font-weight: 800; font-size: 0.85rem; display: grid; place-items: center; }
    .brand-name { font-size: 1.1rem; font-weight: 800; color: #0f172a; }
    .nav-links { display: flex; align-items: center; gap: 24px; }
    .nav-links a { color: #475569; text-decoration: none; font-size: 0.88rem; font-weight: 500; transition: color 0.2s; }
    .nav-links a:hover { color: #00a86b; }
    .nav-login { padding: 6px 16px; border: 1px solid #e2e8f0; border-radius: 8px; }
    .nav-cta { padding: 8px 20px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff !important; border-radius: 10px; font-weight: 600 !important; }

    /* ── Hero ── */
    .hero { position: relative; min-height: 100dvh; display: flex; align-items: center; overflow: hidden; }
    .hero-bg { position: absolute; inset: 0; background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f172a 100%); }
    .hero-bg::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle at 70% 30%, rgba(0,168,107,0.15) 0%, transparent 50%); }
    .hero-inner { position: relative; max-width: 1200px; margin: 0 auto; padding: 120px 24px 80px; width: 100%; }
    .hero-content { max-width: 680px; }
    .hero-badge { display: inline-block; padding: 6px 16px; background: rgba(0,168,107,0.15); border: 1px solid rgba(0,168,107,0.3); border-radius: 999px; color: #34d399; font-size: 0.78rem; font-weight: 600; margin-bottom: 20px; }
    .hero h1 { font-size: 3rem; font-weight: 900; color: #fff; line-height: 1.2; margin: 0 0 20px; }
    .highlight { background: linear-gradient(135deg, #00a86b, #34d399); -webkit-background-clip: text; -webkit-text-fill-color: transparent; background-clip: text; }
    .hero-desc { font-size: 1.1rem; color: #94a3b8; line-height: 1.8; margin: 0 0 32px; }
    .hero-actions { display: flex; gap: 16px; align-items: center; margin-bottom: 48px; }
    .btn-primary { display: inline-flex; align-items: center; gap: 8px; padding: 14px 32px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; border-radius: 14px; font-weight: 700; font-size: 1rem; text-decoration: none; transition: transform 0.2s, box-shadow 0.2s; }
    .btn-primary:hover { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0,168,107,0.3); }
    .btn-ghost { color: #94a3b8; text-decoration: none; font-weight: 500; padding: 14px 24px; border: 1px solid #334155; border-radius: 14px; transition: border-color 0.2s; }
    .btn-ghost:hover { border-color: #64748b; color: #fff; }
    .hero-stats { display: flex; gap: 40px; }
    .stat { display: flex; flex-direction: column; gap: 2px; }
    .stat strong { font-size: 1.3rem; font-weight: 800; color: #00c9a7; }
    .stat span { font-size: 0.75rem; color: #64748b; }

    /* ── Sections ── */
    .section-inner { max-width: 1200px; margin: 0 auto; padding: 80px 24px; text-align: center; }
    .section-badge { display: inline-block; padding: 6px 16px; background: #ecfdf5; color: #00a86b; border-radius: 999px; font-size: 0.78rem; font-weight: 600; margin-bottom: 12px; }
    .section-inner h2 { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0 0 12px; }
    .section-desc { font-size: 1rem; color: #64748b; margin: 0 0 48px; }

    /* ── Features ── */
    .features { background: #f8fafc; }
    .features-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
    .feature-card { background: #fff; border: 1px solid #e8ecf1; border-radius: 20px; padding: 28px; text-align: right; transition: transform 0.2s, box-shadow 0.2s; }
    .feature-card:hover { transform: translateY(-4px); box-shadow: 0 12px 32px rgba(0,0,0,0.06); }
    .feature-icon { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; margin-bottom: 16px; }
    .feature-icon mat-icon { color: #fff; font-size: 24px; width: 24px; height: 24px; }
    .feature-card h3 { font-size: 1.05rem; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
    .feature-card p { font-size: 0.88rem; color: #64748b; margin: 0; line-height: 1.6; }

    /* ── How it works ── */
    .steps { display: flex; align-items: center; justify-content: center; gap: 24px; }
    .step { background: #fff; border: 1px solid #e8ecf1; border-radius: 20px; padding: 32px 28px; text-align: center; flex: 1; max-width: 300px; }
    .step-num { width: 48px; height: 48px; border-radius: 50%; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; font-size: 1.3rem; font-weight: 800; display: grid; place-items: center; margin: 0 auto 16px; }
    .step h3 { font-size: 1rem; font-weight: 700; color: #0f172a; margin: 0 0 8px; }
    .step p { font-size: 0.85rem; color: #64748b; margin: 0; line-height: 1.6; }
    .step-arrow { color: #cbd5e1; }

    /* ── Pricing ── */
    .pricing { background: #f8fafc; }
    .pricing-cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; align-items: start; }
    .price-card { background: #fff; border: 1px solid #e8ecf1; border-radius: 20px; padding: 32px 28px; text-align: center; position: relative; }
    .price-card.featured { border-color: #00a86b; box-shadow: 0 8px 32px rgba(0,168,107,0.15); transform: scale(1.05); }
    .popular-badge { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #00a86b, #059669); color: #fff; padding: 4px 16px; border-radius: 999px; font-size: 0.72rem; font-weight: 700; }
    .price-card h3 { font-size: 1.1rem; font-weight: 700; color: #0f172a; margin: 0 0 16px; }
    .price { font-size: 1.8rem; font-weight: 800; color: #00a86b; margin-bottom: 24px; }
    .price small { font-size: 0.75rem; font-weight: 500; color: #64748b; }
    .price-card ul { list-style: none; padding: 0; margin: 0 0 24px; text-align: right; }
    .price-card li { padding: 8px 0; font-size: 0.88rem; color: #334155; border-bottom: 1px solid #f1f5f9; }
    .btn-outline { display: inline-block; padding: 12px 28px; border: 2px solid #00a86b; color: #00a86b; border-radius: 12px; font-weight: 700; text-decoration: none; transition: all 0.2s; }
    .btn-outline:hover { background: #00a86b; color: #fff; }
    .btn-primary-sm { display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; border-radius: 12px; font-weight: 700; text-decoration: none; }

    /* ── CTA ── */
    .cta { background: linear-gradient(135deg, #0f172a, #1e293b); }
    .cta .section-inner { text-align: center; }
    .cta h2 { color: #fff; font-size: 2rem; }
    .cta p { color: #94a3b8; font-size: 1rem; margin-bottom: 32px; }
    .btn-primary-lg { display: inline-flex; align-items: center; gap: 8px; padding: 16px 40px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; border-radius: 16px; font-weight: 700; font-size: 1.1rem; text-decoration: none; }

    /* ── Footer ── */
    .footer { background: #0f172a; color: #64748b; }
    .footer-inner { max-width: 1200px; margin: 0 auto; padding: 48px 24px 24px; }
    .footer-brand { margin-bottom: 32px; }
    .brand-icon-sm { display: inline-grid; place-items: center; width: 32px; height: 32px; border-radius: 8px; background: linear-gradient(135deg, #00a86b, #059669); color: #fff; font-weight: 800; font-size: 0.75rem; margin-left: 8px; }
    .footer-brand span { font-weight: 700; color: #fff; }
    .footer-brand p { margin: 8px 0 0; font-size: 0.85rem; }
    .footer-links { display: flex; gap: 64px; margin-bottom: 32px; }
    .footer-links h4 { color: #fff; font-size: 0.85rem; font-weight: 700; margin: 0 0 12px; }
    .footer-links a { display: block; color: #64748b; text-decoration: none; font-size: 0.85rem; padding: 4px 0; transition: color 0.2s; }
    .footer-links a:hover { color: #00a86b; }
    .footer-bottom { display: flex; align-items: center; justify-content: space-between; gap: 20px; border-top: 1px solid #1e293b; padding-top: 24px; font-size: 0.78rem; }
    .enamad-seal { display: inline-flex; flex: 0 0 auto; background: #fff; border-radius: 8px; overflow: hidden; }
    .enamad-seal img { width: 125px; height: 125px; object-fit: contain; cursor: pointer; }

    @media (max-width: 768px) {
      .nav-links a:not(.nav-login):not(.nav-cta) { display: none; }
      .hero h1 { font-size: 2rem; }
      .features-grid, .pricing-cards { grid-template-columns: 1fr; }
      .price-card.featured { transform: none; }
      .steps { flex-direction: column; }
      .step-arrow { transform: rotate(90deg); }
      .hero-actions { flex-direction: column; }
      .hero-stats { flex-wrap: wrap; gap: 24px; }
      .footer-links { flex-direction: column; gap: 24px; }
    }
  `]
})
export class Landing {}
