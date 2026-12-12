import { Component, inject, signal, OnInit, OnDestroy, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';

interface DocSection {
  id: string;
  title: string;
  icon: string;
}

@Component({
  selector: 'app-docs',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule, MatButtonModule, MatTooltipModule],
  template: `
    <!-- Header -->
    <header class="docs-header">
      <div class="docs-header__inner">
        <a routerLink="/" class="docs-header__brand">
          <span class="docs-header__logo">NP</span>
          <span class="docs-header__title">NikPal</span>
        </a>
        <span class="docs-header__divider"></span>
        <span class="docs-header__subtitle">مستندات API پذیرندگان</span>
        <div class="docs-header__spacer"></div>
        <span class="docs-header__version">v1.0</span>
        <button mat-icon-button class="docs-header__menu-btn" (click)="toggleMobileNav()" aria-label="منو">
          <mat-icon>menu</mat-icon>
        </button>
      </div>
    </header>

    <div class="docs-layout">
      <!-- Sidebar Navigation -->
      <aside class="docs-sidebar" [class.docs-sidebar--open]="mobileNavOpen()">
        <div class="docs-sidebar__backdrop" (click)="closeMobileNav()"></div>
        <nav class="docs-sidebar__nav">
          <div class="docs-sidebar__heading">فهرست مطالب</div>
          @for (section of sections; track section.id) {
            <a
              class="docs-sidebar__link"
              [class.docs-sidebar__link--active]="activeSection() === section.id"
              [href]="'#' + section.id"
              (click)="onNavClick($event, section.id)"
            >
              <mat-icon class="docs-sidebar__icon">{{ section.icon }}</mat-icon>
              <span>{{ section.title }}</span>
            </a>
          }
        </nav>
      </aside>

      <!-- Main Content -->
      <main class="docs-main">
        <!-- ========== Section: Getting Started ========== -->
        <section id="getting-started" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>rocket_launch</mat-icon>
            <h2>شروع کار</h2>
          </div>
          <div class="doc-section__body">
            <p>این مستندات API پرداخت NikPal را برای پذیرندگان شرح می‌دهد. Base URL در مثال‌ها:</p>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">Base URL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('https://api.nikpal.ir', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>https://api.nikpal.ir</code></pre>
            </div>
            <p>در محیط محلی می‌توانید از <code>http://localhost:3000</code> استفاده کنید.</p>

            <h3>مسیر اتصال</h3>
            <ol>
              <li>API Key را از <strong>پنل پذیرنده</strong> دریافت کنید.</li>
              <li>با <code>POST /api/v1/payments</code> یک Payment ایجاد کنید.</li>
              <li>مقدار <code>paymentUrl</code> را از پاسخ دریافت کنید.</li>
              <li>Browser کاربر را به <code>paymentUrl</code> هدایت کنید.</li>
              <li>بانک به Callback داخلی NikPal بازمی‌گردد و نتیجه پردازش می‌شود.</li>
              <li>برای نتیجه نهایی، <code>POST /api/v1/payments/:paymentId/verify</code> را صدا بزنید.</li>
              <li>در صورت نیاز، وضعیت ذخیره‌شده را با <code>GET /api/v1/payments/:paymentId</code> بخوانید.</li>
            </ol>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">Flow</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('Create Payment -> paymentUrl -> Bank -> NikPal Callback -> Verify -> Status', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>Create Payment → paymentUrl → Bank → NikPal Callback → Verify → Status</code></pre>
            </div>
          </div>
        </section>

        <!-- ========== Section: Authentication ========== -->
        <section id="authentication" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>key</mat-icon>
            <h2>Authentication</h2>
          </div>
          <div class="doc-section__body">
            <p>APIهای پذیرندگان با API Key احراز هویت می‌شوند. API Key را از پنل پذیرنده دریافت کنید و در Header زیر بفرستید:</p>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">HTTP Header</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('Authorization: Bearer YOUR_API_KEY', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>Authorization: Bearer YOUR_API_KEY</code></pre>
            </div>
            <div class="doc-callout doc-callout--warning">
              <mat-icon>warning</mat-icon>
              <div>
                <strong>نکته امنیتی:</strong> API Key باید فقط در Server-to-Server Request استفاده شود. آن را در Frontend عمومی، JavaScript سمت Browser، Git یا Source Code عمومی قرار ندهید.
              </div>
            </div>
            <p>در APIهای فعلی پرداخت پذیرندگان، ارسال <code>API Secret</code> لازم نیست. API Key نامعتبر یا نبودن Header با HTTP <code>401</code> پاسخ داده می‌شود.</p>
          </div>
        </section>

        <!-- ========== Section: Create Payment ========== -->
        <section id="create-payment" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>add_shopping_cart</mat-icon>
            <h2>Create Payment</h2>
          </div>
          <div class="doc-section__body">
            <div class="doc-endpoint">
              <span class="doc-endpoint__method">POST</span>
              <span class="doc-endpoint__url">/api/v1/payments</span>
            </div>

            <h3>Headers</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">HTTP</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('Authorization: Bearer YOUR_API_KEY\nContent-Type: application/json', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>Authorization: Bearer YOUR_API_KEY
Content-Type: application/json</code></pre>
            </div>

            <h3>Request Body</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(createPaymentRequest, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ createPaymentRequest }}</code></pre>
            </div>

            <h3>فیلدها</h3>
            <div class="doc-table-wrapper">
              <table class="doc-table">
                <thead>
                  <tr>
                    <th>فیلد</th>
                    <th>نوع</th>
                    <th>توضیح</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><code>amount</code></td>
                    <td><code>number</code></td>
                    <td>مبلغ پرداخت. باید عددی معتبر و بزرگ‌تر از صفر باشد.</td>
                  </tr>
                  <tr>
                    <td><code>orderId</code></td>
                    <td><code>string</code></td>
                    <td>شناسه سفارش در سیستم پذیرنده. الزامی است.</td>
                  </tr>
                  <tr>
                    <td><code>callbackUrl</code></td>
                    <td><code>string</code></td>
                    <td>آدرس HTTPS یا HTTP پذیرنده برای دریافت نتیجه Redirect کاربر. الزامی است.</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>پاسخ موفق — HTTP 201</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(createPaymentSuccess, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ createPaymentSuccess }}</code></pre>
            </div>

            <h3>پاسخ خطا</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(createPaymentError, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ createPaymentError }}</code></pre>
            </div>

            <h3>خطاهای Validation</h3>
            <div class="doc-table-wrapper">
              <table class="doc-table">
                <thead>
                  <tr>
                    <th>کد خطا</th>
                    <th>HTTP</th>
                    <th>توضیح</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><code>INVALID_AMOUNT</code></td><td>422</td><td>مقدار amount نامعتبر یا صفر</td></tr>
                  <tr><td><code>INVALID_ORDER_ID</code></td><td>422</td><td>orderId خالی</td></tr>
                  <tr><td><code>INVALID_CALLBACK_URL</code></td><td>422</td><td>callbackUrl نامعتبر</td></tr>
                  <tr><td><code>MERCHANT_INACTIVE</code></td><td>403</td><td>پذیرنده غیرفعال</td></tr>
                  <tr><td><code>NO_AVAILABLE_GATEWAY</code></td><td>409</td><td>درگاه فعال پیدا نشد</td></tr>
                  <tr><td><code>NO_DEFAULT_GATEWAY</code></td><td>409</td><td>درگاه پیش‌فرض برای پذیرنده تنظیم نشده</td></tr>
                  <tr><td><code>PAYMENT_CREATE_FAILED</code></td><td>400</td><td>خطا در ایجاد پرداخت نزد Provider</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ========== Section: Payment URL ========== -->
        <section id="payment-url" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>link</mat-icon>
            <h2>Payment URL</h2>
          </div>
          <div class="doc-section__body">
            <p>پس از Create Payment، کاربر را به مقدار <code>data.paymentUrl</code> هدایت کنید. پذیرنده نباید مستقیماً URL داخلی بانک را تولید کند.</p>

            <h3>PHP</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">PHP</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(redirectPhp, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ redirectPhp }}</code></pre>
            </div>

            <h3>JavaScript / HTML</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">HTML</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(redirectJs, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ redirectJs }}</code></pre>
            </div>

            <h3>Redirect Endpoint</h3>
            <div class="doc-endpoint">
              <span class="doc-endpoint__method doc-endpoint__method--get">GET</span>
              <span class="doc-endpoint__url">/api/v1/payments/:paymentId/redirect</span>
            </div>
            <p>این مسیر Browser را به URL ذخیره‌شده Payment منتقل می‌کند و احراز هویت Merchant ندارد.</p>
          </div>
        </section>

        <!-- ========== Section: Callback ========== -->
        <section id="callback" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>subdirectory_arrow_left</mat-icon>
            <h2>Callback</h2>
          </div>
          <div class="doc-section__body">
            <h3>Callback بانک به NikPal</h3>
            <div class="doc-endpoint">
              <span class="doc-endpoint__method doc-endpoint__method--get">GET</span>
              <span class="doc-endpoint__method">POST</span>
              <span class="doc-endpoint__url">/api/v1/payment/callback</span>
            </div>

            <h3>پارامترهای پشتیبانی‌شده</h3>
            <div class="doc-table-wrapper">
              <table class="doc-table">
                <thead>
                  <tr>
                    <th>مفهوم</th>
                    <th>نام‌های پشتیبانی‌شده</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>شناسه Payment / Authority</td>
                    <td><code>Authority</code>, <code>RefId</code>, <code>refId</code></td>
                  </tr>
                  <tr>
                    <td>شناسه سفارش Provider</td>
                    <td><code>SaleOrderId</code>, <code>OrderId</code>, <code>orderId</code></td>
                  </tr>
                  <tr>
                    <td>وضعیت Provider</td>
                    <td><code>Status</code>, <code>ResCode</code>, <code>resCode</code></td>
                  </tr>
                  <tr>
                    <td>Reference بانک</td>
                    <td><code>saleReferenceId</code>, <code>SaleReferenceId</code>, <code>RefId</code></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <h3>Redirect به Callback پذیرنده</h3>
            <p>بعد از پردازش Callback، Browser با HTTP 303 به <code>callbackUrl</code> ذخیره‌شده Redirect می‌شود:</p>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">URL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(callbackRedirectExample, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ callbackRedirectExample }}</code></pre>
            </div>

            <div class="doc-table-wrapper">
              <table class="doc-table">
                <thead>
                  <tr><th>مقدار status</th><th>توضیح</th></tr>
                </thead>
                <tbody>
                  <tr><td><code>PAID</code></td><td>تراکنش موفق</td></tr>
                  <tr><td><code>FAILED</code></td><td>Callback یا Verify ناموفق</td></tr>
                  <tr><td><code>CANCELED</code></td><td>پرداخت لغو شده</td></tr>
                </tbody>
              </table>
            </div>

            <div class="doc-callout doc-callout--info">
              <mat-icon>info</mat-icon>
              <div>
                Callback به تنهایی نباید مدرک نهایی موفقیت پرداخت تلقی شود. پذیرنده باید Verify API را به عنوان مرحله نتیجه نهایی فراخوانی کند.
              </div>
            </div>
          </div>
        </section>

        <!-- ========== Section: Verify Payment ========== -->
        <section id="verify-payment" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>verified</mat-icon>
            <h2>Verify Payment</h2>
          </div>
          <div class="doc-section__body">
            <div class="doc-endpoint">
              <span class="doc-endpoint__method">POST</span>
              <span class="doc-endpoint__url">/api/v1/payments/:paymentId/verify</span>
            </div>

            <h3>Headers</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">HTTP</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('Authorization: Bearer YOUR_API_KEY', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>Authorization: Bearer YOUR_API_KEY</code></pre>
            </div>
            <p>Body لازم نیست.</p>

            <h3>رفتار</h3>
            <ul>
              <li>Payment فقط در صورتی Verify می‌شود که متعلق به Merchant دارای API Key باشد.</li>
              <li>اگر Payment قبلاً به وضعیت نهایی رسیده باشد، وضعیت ذخیره‌شده برگردانده می‌شود.</li>
              <li>Verify موفق با <code>status: "PAID"</code> نمایش داده می‌شود.</li>
            </ul>

            <h3>پاسخ موفق</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(verifySuccess, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ verifySuccess }}</code></pre>
            </div>

            <h3>پاسخ ناموفق</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(verifyFailed, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ verifyFailed }}</code></pre>
            </div>

            <h3>cURL</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">cURL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(verifyCurl, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ verifyCurl }}</code></pre>
            </div>
          </div>
        </section>

        <!-- ========== Section: Payment Status ========== -->
        <section id="payment-status" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>query_stats</mat-icon>
            <h2>Payment Status</h2>
          </div>
          <div class="doc-section__body">
            <div class="doc-endpoint">
              <span class="doc-endpoint__method doc-endpoint__method--get">GET</span>
              <span class="doc-endpoint__url">/api/v1/payments/:paymentId</span>
            </div>

            <h3>Headers</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">HTTP</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode('Authorization: Bearer YOUR_API_KEY', $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>Authorization: Bearer YOUR_API_KEY</code></pre>
            </div>
            <p>این API فقط وضعیت فعلی ذخیره‌شده را می‌خواند. با PSP تماس نمی‌گیرد و وضعیت را تغییر نمی‌دهد.</p>

            <h3>پاسخ موفق</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(statusSuccess, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ statusSuccess }}</code></pre>
            </div>

            <h3>cURL</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">cURL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(statusCurl, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ statusCurl }}</code></pre>
            </div>
          </div>
        </section>

        <!-- ========== Section: Error Codes ========== -->
        <section id="error-codes" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>error_outline</mat-icon>
            <h2>Error Codes</h2>
          </div>
          <div class="doc-section__body">
            <p>قالب همه خطاهای عمومی:</p>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JSON</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(errorTemplate, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ errorTemplate }}</code></pre>
            </div>

            <div class="doc-table-wrapper">
              <table class="doc-table">
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>HTTP</th>
                    <th>توضیح</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><code>UNAUTHENTICATED</code></td><td>401</td><td>API Key نامعتبر یا ناموجود</td></tr>
                  <tr><td><code>INVALID_AMOUNT</code></td><td>422</td><td>amount نامعتبر یا صفر</td></tr>
                  <tr><td><code>INVALID_ORDER_ID</code></td><td>422</td><td>orderId خالی</td></tr>
                  <tr><td><code>INVALID_CALLBACK_URL</code></td><td>422</td><td>callbackUrl نامعتبر</td></tr>
                  <tr><td><code>MERCHANT_INACTIVE</code></td><td>403</td><td>پذیرنده غیرفعال</td></tr>
                  <tr><td><code>NO_AVAILABLE_GATEWAY</code></td><td>409</td><td>درگاه فعال پیدا نشد</td></tr>
                  <tr><td><code>NO_DEFAULT_GATEWAY</code></td><td>409</td><td>درگاه پیش‌فرض برای پذیرنده تنظیم نشده</td></tr>
                  <tr><td><code>PAYMENT_CREATE_FAILED</code></td><td>400</td><td>خطا در ایجاد پرداخت نزد Provider</td></tr>
                  <tr><td><code>INVALID_PAYMENT_ID</code></td><td>422</td><td>شناسه Payment خالی</td></tr>
                  <tr><td><code>PAYMENT_NOT_FOUND</code></td><td>404</td><td>Payment پیدا نشد یا متعلق به Merchant دیگر</td></tr>
                  <tr><td><code>INVALID_CALLBACK</code></td><td>400</td><td>Callback بدون شناسه معتبر</td></tr>
                  <tr><td><code>CALLBACK_FAILED</code></td><td>400</td><td>Callback ناموفق پردازش شده</td></tr>
                  <tr><td><code>PAYMENT_CANCELLED</code></td><td>400</td><td>پرداخت لغو شده</td></tr>
                  <tr><td><code>ALREADY_COMPLETED</code></td><td>200</td><td>Callback برای Payment نهایی‌شده تکراری</td></tr>
                  <tr><td><code>DUPLICATE_CALLBACK</code></td><td>400</td><td>Callback تکراری</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <!-- ========== Section: Examples ========== -->
        <section id="examples" class="doc-section">
          <div class="doc-section__header">
            <mat-icon>code</mat-icon>
            <h2>Examples</h2>
          </div>
          <div class="doc-section__body">
            <h3>Create Payment با cURL</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">cURL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(exampleCurlCreate, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ exampleCurlCreate }}</code></pre>
            </div>

            <h3>Create Payment با PHP</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">PHP</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(examplePhpCreate, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ examplePhpCreate }}</code></pre>
            </div>

            <h3>Create Payment با Node.js</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">JavaScript</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(exampleNodeCreate, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ exampleNodeCreate }}</code></pre>
            </div>

            <h3>Verify و Status با cURL</h3>
            <div class="code-block">
              <div class="code-block__header">
                <span class="code-block__lang">cURL</span>
                <button class="code-block__copy" matTooltip="کپی" (click)="copyCode(exampleVerifyStatusCurl, $event)">
                  <mat-icon>content_copy</mat-icon>
                </button>
              </div>
              <pre><code>{{ exampleVerifyStatusCurl }}</code></pre>
            </div>

            <h3>سناریوی کامل</h3>
            <div class="doc-steps">
              <div class="doc-step">
                <span class="doc-step__num">۱</span>
                <div>
                  <strong>Create Payment</strong>
                  <p>درخواست <code>POST /api/v1/payments</code> با مبلغ، شناسه سفارش و callbackUrl</p>
                </div>
              </div>
              <div class="doc-step">
                <span class="doc-step__num">۲</span>
                <div>
                  <strong>دریافت paymentUrl</strong>
                  <p>از پاسخ، مقدار <code>data.paymentUrl</code> را استخراج کنید</p>
                </div>
              </div>
              <div class="doc-step">
                <span class="doc-step__num">۳</span>
                <div>
                  <strong>Redirect کاربر</strong>
                  <p>Browser کاربر را به <code>paymentUrl</code> هدایت کنید</p>
                </div>
              </div>
              <div class="doc-step">
                <span class="doc-step__num">۴</span>
                <div>
                  <strong>Callback</strong>
                  <p>NikPal Callback بانک را پردازش می‌کند و کاربر را به callbackUrl شما Redirect می‌کند</p>
                </div>
              </div>
              <div class="doc-step">
                <span class="doc-step__num">۵</span>
                <div>
                  <strong>Verify</strong>
                  <p>برای تایید نهایی، <code>POST /api/v1/payments/:paymentId/verify</code> را صدا بزنید</p>
                </div>
              </div>
              <div class="doc-step">
                <span class="doc-step__num">۶</span>
                <div>
                  <strong>Status</strong>
                  <p>برای خواندن وضعیت ذخیره‌شده بدون Verify مجدد</p>
                </div>
              </div>
            </div>

            <div class="doc-callout doc-callout--danger">
              <mat-icon>shield</mat-icon>
              <div>
                <strong>Security Notes</strong>
                <ul>
                  <li>API Key فقط Server-side استفاده شود.</li>
                  <li>اطلاعات کامل کارت ذخیره یا نمایش داده نشود.</li>
                  <li>برای Production از HTTPS استفاده کنید.</li>
                  <li>Callback به تنهایی ملاک نهایی موفقیت نیست؛ نتیجه Verify را بررسی کنید.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <!-- Footer -->
        <footer class="docs-footer">
          <p>NikPal API Documentation &mdash; v1.0</p>
          <a routerLink="/">بازگشت به پنل مدیریت</a>
        </footer>
      </main>
    </div>

    <!-- Scroll to top -->
    @if (showScrollTop()) {
      <button class="scroll-top" (click)="scrollToTop()" matTooltip="بازگشت به بالا">
        <mat-icon>keyboard_arrow_up</mat-icon>
      </button>
    }

    <!-- Copy toast -->
    @if (copyToast()) {
      <div class="copy-toast">
        <mat-icon>check_circle</mat-icon>
        <span>کپی شد!</span>
      </div>
    }
  `,
  styles: [`
    /* ─── Variables ─── */
    :host {
      --primary: #00a86b;
      --primary-dark: #007a51;
      --primary-soft: #e7fbf3;
      --secondary: #0f172a;
      --surface: #f3f6f8;
      --surface-strong: #ffffff;
      --text: #132238;
      --text-muted: #64748b;
      --border: #dfe8ee;
      --success: #16a34a;
      --warning: #f59e0b;
      --danger: #dc2626;
      --info: #2563eb;
      --radius: 14px;
      --sidebar-w: 272px;
      --header-h: 60px;
      display: block;
      min-height: 100dvh;
      background: var(--surface);
      color: var(--text);
      font-family: 'Vazirmatn', 'IRANSansX', 'Segoe UI', Tahoma, sans-serif;
    }

    /* ─── Header ─── */
    .docs-header {
      position: sticky;
      top: 0;
      z-index: 100;
      background: var(--secondary);
      color: #fff;
      height: var(--header-h);
      box-shadow: 0 2px 12px rgba(15, 23, 42, 0.18);
    }
    .docs-header__inner {
      display: flex;
      align-items: center;
      gap: 12px;
      max-width: 1360px;
      margin: 0 auto;
      padding: 0 24px;
      height: 100%;
    }
    .docs-header__brand {
      display: flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      color: #fff;
    }
    .docs-header__logo {
      display: grid;
      place-items: center;
      width: 36px;
      height: 36px;
      border-radius: 10px;
      background: var(--primary);
      font-weight: 900;
      font-size: 0.95rem;
      letter-spacing: -0.5px;
    }
    .docs-header__title {
      font-weight: 700;
      font-size: 1.1rem;
    }
    .docs-header__divider {
      width: 1px;
      height: 24px;
      background: rgba(255,255,255,0.18);
    }
    .docs-header__subtitle {
      color: rgba(255,255,255,0.65);
      font-size: 0.88rem;
    }
    .docs-header__spacer { flex: 1; }
    .docs-header__version {
      padding: 3px 10px;
      border-radius: 8px;
      background: rgba(255,255,255,0.08);
      font-size: 0.78rem;
      color: rgba(255,255,255,0.55);
      font-weight: 500;
    }
    .docs-header__menu-btn {
      display: none;
      color: #fff;
    }

    /* ─── Layout ─── */
    .docs-layout {
      display: grid;
      grid-template-columns: var(--sidebar-w) 1fr;
      max-width: 1360px;
      margin: 0 auto;
      min-height: calc(100dvh - var(--header-h));
    }

    /* ─── Sidebar ─── */
    .docs-sidebar {
      position: sticky;
      top: var(--header-h);
      height: calc(100dvh - var(--header-h));
      overflow-y: auto;
      overscroll-behavior: contain;
      border-left: 1px solid var(--border);
      background: var(--surface-strong);
    }
    .docs-sidebar__backdrop { display: none; }
    .docs-sidebar__nav {
      display: flex;
      flex-direction: column;
      padding: 20px 12px;
      gap: 2px;
    }
    .docs-sidebar__heading {
      padding: 8px 14px 12px;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }
    .docs-sidebar__link {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 14px;
      border-radius: 10px;
      text-decoration: none;
      color: var(--text-muted);
      font-size: 0.88rem;
      font-weight: 500;
      transition: all 0.18s ease;
    }
    .docs-sidebar__link:hover {
      background: var(--primary-soft);
      color: var(--primary-dark);
    }
    .docs-sidebar__link--active {
      background: var(--primary-soft);
      color: var(--primary-dark);
      font-weight: 600;
    }
    .docs-sidebar__icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    /* ─── Main Content ─── */
    .docs-main {
      padding: 32px 40px 60px;
      min-width: 0;
    }

    /* ─── Section ─── */
    .doc-section {
      margin-bottom: 36px;
      scroll-margin-top: calc(var(--header-h) + 20px);
    }
    .doc-section__header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 18px 24px;
      background: var(--secondary);
      color: #fff;
      border-radius: var(--radius) var(--radius) 0 0;
    }
    .doc-section__header mat-icon {
      color: var(--primary);
      font-size: 24px;
    }
    .doc-section__header h2 {
      font-size: 1.15rem;
      font-weight: 700;
      margin: 0;
    }
    .doc-section__body {
      background: var(--surface-strong);
      border: 1px solid var(--border);
      border-top: none;
      border-radius: 0 0 var(--radius) var(--radius);
      padding: 28px;
    }
    .doc-section__body h3 {
      margin: 24px 0 10px;
      font-size: 0.95rem;
      font-weight: 700;
      color: var(--text);
    }
    .doc-section__body h3:first-child { margin-top: 0; }
    .doc-section__body p {
      margin: 0 0 14px;
      line-height: 1.75;
      font-size: 0.9rem;
      color: var(--text);
    }
    .doc-section__body ul, .doc-section__body ol {
      margin: 0 0 16px;
      padding-right: 22px;
      line-height: 1.85;
      font-size: 0.9rem;
    }
    .doc-section__body li {
      margin-bottom: 4px;
    }
    .doc-section__body code {
      padding: 2px 7px;
      border-radius: 6px;
      background: #f0f4f8;
      font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
      font-size: 0.82rem;
      color: #0f172a;
      direction: ltr;
      unicode-bidi: isolate;
    }

    /* ─── Endpoint Badge ─── */
    .doc-endpoint {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
      padding: 12px 16px;
      background: #f8fafc;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-family: 'JetBrains Mono', 'Fira Code', monospace;
      font-size: 0.88rem;
    }
    .doc-endpoint__method {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 6px;
      background: #10b981;
      color: #fff;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.04em;
    }
    .doc-endpoint__method--get {
      background: #3b82f6;
    }
    .doc-endpoint__url {
      color: var(--text);
      font-weight: 500;
    }

    /* ─── Code Block ─── */
    .code-block {
      margin: 12px 0 18px;
      border-radius: 10px;
      border: 1px solid #e2e8f0;
      overflow: hidden;
      background: #1e293b;
    }
    .code-block__header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px;
      background: #0f172a;
      border-bottom: 1px solid #334155;
    }
    .code-block__lang {
      font-size: 0.72rem;
      font-weight: 600;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .code-block__copy {
      display: grid;
      place-items: center;
      background: none;
      border: none;
      cursor: pointer;
      color: #94a3b8;
      padding: 4px;
      border-radius: 6px;
      transition: all 0.15s;
    }
    .code-block__copy:hover {
      background: rgba(255,255,255,0.08);
      color: #fff;
    }
    .code-block__copy mat-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
    .code-block pre {
      margin: 0;
      padding: 16px 18px;
      overflow-x: auto;
      direction: ltr;
      text-align: left;
    }
    .code-block code {
      font-family: 'JetBrains Mono', 'Fira Code', 'Consolas', monospace;
      font-size: 0.82rem;
      line-height: 1.65;
      color: #e2e8f0;
      background: none;
      padding: 0;
      border-radius: 0;
      white-space: pre;
    }

    /* ─── Table ─── */
    .doc-table-wrapper {
      margin: 12px 0 18px;
      overflow-x: auto;
    }
    .doc-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.85rem;
    }
    .doc-table th {
      padding: 10px 14px;
      background: #f1f5f9;
      font-weight: 700;
      font-size: 0.8rem;
      color: var(--text-muted);
      text-align: right;
      border-bottom: 2px solid var(--border);
    }
    .doc-table td {
      padding: 10px 14px;
      border-bottom: 1px solid #f1f5f9;
      vertical-align: top;
    }
    .doc-table tr:last-child td {
      border-bottom: none;
    }
    .doc-table code {
      font-size: 0.8rem;
    }

    /* ─── Callout ─── */
    .doc-callout {
      display: flex;
      gap: 12px;
      margin: 16px 0;
      padding: 16px 18px;
      border-radius: 10px;
      font-size: 0.88rem;
      line-height: 1.7;
    }
    .doc-callout mat-icon {
      flex-shrink: 0;
      margin-top: 2px;
      font-size: 22px;
    }
    .doc-callout ul {
      margin: 6px 0 0;
      padding-right: 18px;
    }
    .doc-callout--warning {
      background: #fffbeb;
      border: 1px solid #fde68a;
      color: #92400e;
    }
    .doc-callout--warning mat-icon { color: #f59e0b; }
    .doc-callout--info {
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      color: #1e40af;
    }
    .doc-callout--info mat-icon { color: #3b82f6; }
    .doc-callout--danger {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }
    .doc-callout--danger mat-icon { color: #dc2626; }

    /* ─── Steps ─── */
    .doc-steps {
      display: flex;
      flex-direction: column;
      gap: 0;
      margin: 16px 0 20px;
    }
    .doc-step {
      display: flex;
      gap: 16px;
      padding: 16px 0;
      border-bottom: 1px solid #f1f5f9;
    }
    .doc-step:last-child { border-bottom: none; }
    .doc-step__num {
      display: grid;
      place-items: center;
      flex-shrink: 0;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background: var(--primary-soft);
      color: var(--primary-dark);
      font-weight: 700;
      font-size: 0.9rem;
    }
    .doc-step strong {
      display: block;
      margin-bottom: 4px;
      font-size: 0.9rem;
    }
    .doc-step p {
      margin: 0;
      font-size: 0.85rem;
      color: var(--text-muted);
      line-height: 1.6;
    }

    /* ─── Footer ─── */
    .docs-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 40px;
      padding: 20px 0;
      border-top: 1px solid var(--border);
      font-size: 0.82rem;
      color: var(--text-muted);
    }
    .docs-footer a {
      color: var(--primary);
      text-decoration: none;
      font-weight: 500;
    }
    .docs-footer a:hover {
      text-decoration: underline;
    }

    /* ─── Scroll Top ─── */
    .scroll-top {
      position: fixed;
      bottom: 28px;
      left: 28px;
      z-index: 90;
      display: grid;
      place-items: center;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--secondary);
      color: #fff;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(15,23,42,0.2);
      transition: all 0.2s;
    }
    .scroll-top:hover {
      background: var(--primary);
      transform: translateY(-2px);
    }

    /* ─── Copy Toast ─── */
    .copy-toast {
      position: fixed;
      bottom: 28px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 200;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 20px;
      background: var(--secondary);
      color: #fff;
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 500;
      box-shadow: 0 8px 24px rgba(15,23,42,0.18);
      animation: toast-in 0.3s ease, toast-out 0.3s ease 1.2s forwards;
    }
    .copy-toast mat-icon {
      color: var(--success);
      font-size: 20px;
    }

    @keyframes toast-in {
      from { opacity: 0; transform: translateX(-50%) translateY(12px); }
      to { opacity: 1; transform: translateX(-50%) translateY(0); }
    }
    @keyframes toast-out {
      from { opacity: 1; transform: translateX(-50%) translateY(0); }
      to { opacity: 0; transform: translateX(-50%) translateY(12px); }
    }

    /* ─── Responsive ─── */
    @media (max-width: 1024px) {
      .docs-layout {
        grid-template-columns: 1fr;
      }
      .docs-sidebar {
        position: fixed;
        top: var(--header-h);
        right: 0;
        width: 280px;
        height: calc(100dvh - var(--header-h));
        z-index: 95;
        transform: translateX(100%);
        transition: transform 0.28s ease;
        box-shadow: -4px 0 20px rgba(0,0,0,0.12);
      }
      .docs-sidebar--open {
        transform: translateX(0);
      }
      .docs-sidebar--open .docs-sidebar__backdrop {
        display: block;
        position: fixed;
        inset: var(--header-h) 0 0 0;
        background: rgba(0,0,0,0.3);
        z-index: -1;
      }
      .docs-header__menu-btn {
        display: grid;
      }
      .docs-main {
        padding: 24px 18px 48px;
      }
    }

    @media (max-width: 640px) {
      .docs-header__subtitle {
        display: none;
      }
      .docs-header__divider {
        display: none;
      }
      .doc-section__body {
        padding: 20px 16px;
      }
      .doc-section__header {
        padding: 14px 16px;
      }
      .code-block pre {
        padding: 12px 14px;
        font-size: 0.78rem;
      }
      .doc-table th, .doc-table td {
        padding: 8px 10px;
        font-size: 0.8rem;
      }
      .doc-step {
        gap: 12px;
      }
      .doc-step__num {
        width: 32px;
        height: 32px;
        font-size: 0.82rem;
      }
    }
  `]
})
export class Docs implements OnInit {
  readonly sections: DocSection[] = [
    { id: 'getting-started', title: 'شروع کار', icon: 'rocket_launch' },
    { id: 'authentication', title: 'Authentication', icon: 'key' },
    { id: 'create-payment', title: 'Create Payment', icon: 'add_shopping_cart' },
    { id: 'payment-url', title: 'Payment URL', icon: 'link' },
    { id: 'callback', title: 'Callback', icon: 'subdirectory_arrow_left' },
    { id: 'verify-payment', title: 'Verify Payment', icon: 'verified' },
    { id: 'payment-status', title: 'Payment Status', icon: 'query_stats' },
    { id: 'error-codes', title: 'Error Codes', icon: 'error_outline' },
    { id: 'examples', title: 'Examples', icon: 'code' },
  ];

  activeSection = signal('getting-started');
  mobileNavOpen = signal(false);
  showScrollTop = signal(false);
  copyToast = signal(false);

  /* ── Static code strings ── */

  readonly createPaymentRequest = `{
  "amount": 500000,
  "orderId": "ORD-10025",
  "callbackUrl": "https://example.com/payment/callback"
}`;

  readonly createPaymentSuccess = `{
  "success": true,
  "message": "درخواست پرداخت ایجاد شد.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "paymentUrl": "https://api.nikpal.ir/api/v1/payments/TXN-10025/redirect"
  }
}`;

  readonly createPaymentError = `{
  "success": false,
  "message": "مبلغ پرداخت نامعتبر است.",
  "errors": {
    "code": "INVALID_AMOUNT"
  }
}`;

  readonly redirectPhp = `<?php
$paymentUrl = $response['data']['paymentUrl'];
header('Location: ' . $paymentUrl, true, 303);
exit;`;

  readonly redirectJs = `<script>
  const paymentUrl = response.data.paymentUrl;
  window.location.href = paymentUrl;
</script>`;

  readonly callbackRedirectExample = `https://example.com/payment/callback?paymentId=TXN-10025&orderId=ORD-10025&status=PAID&refId=123456789`;

  readonly verifySuccess = `{
  "success": true,
  "message": "تراکنش تایید شد.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "status": "PAID",
    "amount": 500000,
    "referenceId": "123456789"
  }
}`;

  readonly verifyFailed = `{
  "success": true,
  "message": "خطای تایید.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "status": "FAILED",
    "amount": 500000
  }
}`;

  readonly verifyCurl = `curl -X POST "https://api.nikpal.ir/api/v1/payments/TXN-10025/verify" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

  readonly statusSuccess = `{
  "success": true,
  "message": "وضعیت پرداخت دریافت شد.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "amount": 500000,
    "status": "PAID",
    "referenceId": "123456789",
    "createdAt": "2026-09-11T10:00:00.000Z",
    "paidAt": "2026-09-11T10:01:00.000Z"
  }
}`;

  readonly statusCurl = `curl -X GET "https://api.nikpal.ir/api/v1/payments/TXN-10025" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

  readonly errorTemplate = `{
  "success": false,
  "message": "پیام خطا",
  "errors": {
    "code": "ERROR_CODE"
  }
}`;

  readonly exampleCurlCreate = `curl -X POST "https://api.nikpal.ir/api/v1/payments" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "amount": 500000,
    "orderId": "ORD-10025",
    "callbackUrl": "https://example.com/payment/callback"
  }'`;

  readonly examplePhpCreate = `<?php
$ch = curl_init('https://api.nikpal.ir/api/v1/payments');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Authorization: Bearer YOUR_API_KEY',
        'Content-Type: application/json',
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'amount' => 500000,
        'orderId' => 'ORD-10025',
        'callbackUrl' => 'https://example.com/payment/callback',
    ]),
]);

$response = json_decode(curl_exec($ch), true);
curl_close($ch);

$paymentUrl = $response['data']['paymentUrl'];
header('Location: ' . $paymentUrl, true, 303);
exit;`;

  readonly exampleNodeCreate = `const response = await fetch('https://api.nikpal.ir/api/v1/payments', {
  method: 'POST',
  headers: {
    Authorization: 'Bearer YOUR_API_KEY',
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    amount: 500000,
    orderId: 'ORD-10025',
    callbackUrl: 'https://example.com/payment/callback',
  }),
});

const result = await response.json();
console.log(result.data.paymentUrl);`;

  readonly exampleVerifyStatusCurl = `# Verify
curl -X POST "https://api.nikpal.ir/api/v1/payments/TXN-10025/verify" \\
  -H "Authorization: Bearer YOUR_API_KEY"

# Status
curl -X GET "https://api.nikpal.ir/api/v1/payments/TXN-10025" \\
  -H "Authorization: Bearer YOUR_API_KEY"`;

  private observer?: IntersectionObserver;

  ngOnInit(): void {
    this.setupIntersectionObserver();
  }

  ngOnDestroy(): void {
    this.observer?.disconnect();
  }

  @HostListener('window:scroll')
  onScroll(): void {
    this.showScrollTop.set(window.scrollY > 400);
  }

  onNavClick(event: Event, sectionId: string): void {
    event.preventDefault();
    this.closeMobileNav();
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  toggleMobileNav(): void {
    this.mobileNavOpen.update(v => !v);
  }

  closeMobileNav(): void {
    this.mobileNavOpen.set(false);
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async copyCode(text: string, event: Event): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // fallback
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    this.showToast();
  }

  private showToast(): void {
    this.copyToast.set(true);
    setTimeout(() => this.copyToast.set(false), 1600);
  }

  private setupIntersectionObserver(): void {
    const options: IntersectionObserverInit = {
      rootMargin: '-80px 0px -60% 0px',
      threshold: 0,
    };

    this.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          this.activeSection.set(entry.target.id);
        }
      }
    }, options);

    // Wait for DOM to render
    setTimeout(() => {
      for (const section of this.sections) {
        const el = document.getElementById(section.id);
        if (el) {
          this.observer!.observe(el);
        }
      }
    });
  }
}
