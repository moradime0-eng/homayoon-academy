<div dir="rtl">

# مستندات توسعه‌دهندگان NikPal

این مستندات APIهای پرداخت قابل استفاده توسط پذیرندگان را پوشش می‌دهد. Base URL در مثال‌ها به شکل زیر است:

```text
https://api.nikpal.ir
```

در محیط محلی می‌توانید از `http://localhost:3000` استفاده کنید.

## 1. شروع کار

### مسیر اتصال

1. API Key را از پنل پذیرنده دریافت کنید.
2. با `POST /api/v1/payments` یک Payment ایجاد کنید.
3. مقدار `paymentUrl` را از پاسخ دریافت کنید.
4. Browser کاربر را به `paymentUrl` هدایت کنید.
5. بانک به Callback داخلی NikPal بازمی‌گردد و NikPal نتیجه را پردازش می‌کند.
6. برای نتیجه نهایی، `POST /api/v1/payments/:paymentId/verify` را صدا بزنید.
7. در صورت نیاز، وضعیت ذخیره‌شده را با `GET /api/v1/payments/:paymentId` بخوانید.

```text
Create Payment -> paymentUrl -> Bank -> NikPal Callback -> Verify -> Status
```

## 2. Authentication

APIهای پذیرندگان با API Key احراز هویت می‌شوند. API Key را از پنل پذیرنده دریافت کنید و در Header زیر بفرستید:

```http
Authorization: Bearer YOUR_API_KEY
```

API Key باید فقط در Server-to-Server Request استفاده شود. آن را در Frontend عمومی، JavaScript سمت Browser، Git یا Source Code عمومی قرار ندهید.

در APIهای فعلی پرداخت پذیرندگان، ارسال `API Secret` لازم نیست و نباید به عنوان Header اضافی ارسال شود. API Key نامعتبر یا نبودن Header با HTTP `401` پاسخ داده می‌شود.

## 3. Create Payment

### Endpoint

```http
POST /api/v1/payments
```

### Headers

```http
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

### Request Body

```json
{
  "amount": 500000,
  "orderId": "ORD-10025",
  "callbackUrl": "https://example.com/payment/callback"
}
```

### Fields

| Field | نوع | توضیح |
| --- | --- | --- |
| `amount` | `number` | مبلغ پرداخت. باید عددی معتبر و بزرگ‌تر از صفر باشد. |
| `orderId` | `string` | شناسه سفارش در سیستم پذیرنده. الزامی است و در Transaction ذخیره می‌شود. |
| `callbackUrl` | `string` | آدرس HTTPS یا HTTP پذیرنده برای دریافت نتیجه Redirect کاربر. الزامی است. |

`callbackUrl` باید URL معتبر با پروتکل `http:` یا `https:` باشد. NikPal این URL را در زمان ایجاد Payment ذخیره می‌کند و در زمان Callback از مقدار جدیدی که از کاربر یا بانک دریافت شود استفاده نمی‌کند.

### Success Response

HTTP `201`:

```json
{
  "success": true,
  "message": "درخواست پرداخت ایجاد شد.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "paymentUrl": "https://api.nikpal.ir/api/v1/payments/TXN-10025/redirect"
  }
}
```

`paymentId` شناسه Payment در NikPal است. `orderId` همان شناسه سفارش پذیرنده است. `paymentUrl` آدرس ورود به جریان پرداخت NikPal است.

### وضعیت Payment

در پاسخ عمومی، وضعیت‌های نهایی به شکل زیر نرمال می‌شوند:

| وضعیت داخلی Transaction | مقدار در API پذیرندگان |
| --- | --- |
| `SUCCESS` | `PAID` |
| `VERIFY_FAILED` | `FAILED` |
| `REQUEST_FAILED` | `FAILED` |
| `CALLBACK_FAILED` | `FAILED` |
| سایر وضعیت‌ها | همان مقدار داخلی، مانند `CREATED`، `PAYMENT_REQUESTED`، `REDIRECTED_TO_BANK`، `CALLBACK_RECEIVED`، `VERIFYING`، `VERIFIED`، `CANCELLED`، `EXPIRED` یا `UNKNOWN` |

### Validation و خطاهای Create

- `amount` نامعتبر یا صفر: HTTP `422`، کد `INVALID_AMOUNT`
- `orderId` خالی: HTTP `422`، کد `INVALID_ORDER_ID`
- `callbackUrl` نامعتبر: HTTP `422`، کد `INVALID_CALLBACK_URL`
- پذیرنده غیرفعال: HTTP `403`، کد `MERCHANT_INACTIVE`
- درگاه فعال پیدا نشد: HTTP `409`، کد `NO_AVAILABLE_GATEWAY`
- درگاه پیش‌فرض برای پذیرنده تنظیم نشده: HTTP `409`، کد `NO_DEFAULT_GATEWAY`
- خطا در ایجاد Payment نزد Provider: HTTP `400`، کد `PAYMENT_CREATE_FAILED`

قالب خطا در API فعلی:

```json
{
  "success": false,
  "message": "مبلغ پرداخت نامعتبر است.",
  "errors": {
    "code": "INVALID_AMOUNT"
  }
}
```

## 4. Payment URL

پس از Create Payment، کاربر را به مقدار `data.paymentUrl` هدایت کنید. این URL به مسیر Redirect داخلی NikPal می‌رود و NikPal کاربر را به Payment URL ذخیره‌شده Provider هدایت می‌کند.

پذیرنده نباید مستقیماً Gateway بانک را مدیریت یا URL داخلی بانک را تولید کند.

### PHP

```php
<?php
$paymentUrl = $response['data']['paymentUrl'];
header('Location: ' . $paymentUrl, true, 303);
exit;
```

### JavaScript / HTML

```html
<script>
  const paymentUrl = response.data.paymentUrl;
  window.location.href = paymentUrl;
</script>
```

### Redirect Endpoint

این مسیر برای انتقال Browser به URL ذخیره‌شده Payment استفاده می‌شود:

```http
GET /api/v1/payments/:paymentId/redirect
```

در صورت نبودن Payment یا Payment URL، HTTP `404` با کد `PAYMENT_NOT_FOUND` برگردانده می‌شود. این مسیر برای Redirect کاربر است و احراز هویت Merchant ندارد؛ دسترسی به نتیجه Payment از مسیر Status همچنان به API Key و مالکیت Merchant نیاز دارد.

## 5. Callback

### Callback بانک به NikPal

PSP می‌تواند با یکی از Methodهای زیر به Callback داخلی NikPal درخواست بفرستد:

```http
GET /api/v1/payment/callback
POST /api/v1/payment/callback
```

این Endpoint برای دریافت Callback بانک است و API Key پذیرنده ندارد.

NikPal نام‌های متداول زیر را می‌خواند:

| مفهوم | نام‌های پشتیبانی‌شده |
| --- | --- |
| شناسه Payment یا Authority | `Authority`, `authority`, `RefId`, `refId` |
| شناسه سفارش Provider | `SaleOrderId`, `saleOrderId`, `OrderId`, `orderId` |
| وضعیت Provider | `Status`, `status`, `ResCode`, `resCode` |
| Reference بانک | `saleReferenceId`, `SaleReferenceId`, `saleRefId`, `RefId`, `refId` |

برای Mellat، `ResCode=0` به وضعیت موفق Callback تبدیل می‌شود و `SaleReferenceId` برای Verify استفاده می‌شود. اگر Callback با شناسه سفارش Provider برسد، NikPal ابتدا Transaction متناظر را پیدا می‌کند.

### Redirect به Callback پذیرنده

اگر در Create Payment، `callbackUrl` پذیرنده ذخیره شده باشد، بعد از پردازش Callback، Browser با HTTP `303` به همان URL Redirect می‌شود. NikPal این پارامترها را اضافه می‌کند:

```text
paymentId
orderId
status
refId (در صورت وجود)
```

نمونه:

```text
https://example.com/payment/callback?paymentId=TXN-10025&orderId=ORD-10025&status=PAID&refId=123456789
```

مقادیر `status` در این Redirect:

- `PAID`: وضعیت Transaction به `SUCCESS` رسیده است.
- `FAILED`: Callback یا Verify موفق نبوده است.
- `CANCELED`: پرداخت لغو شده است.

اگر `resultRedirectUrl` در جریان داخلی Payment وجود نداشته باشد، Callback داخلی به جای Redirect، پاسخ JSON برمی‌گرداند. Callback نامعتبر با HTTP `400` و Callback بدون Transaction معتبر با HTTP `404` پاسخ داده می‌شود.

Callback به تنهایی نباید مدرک نهایی موفقیت پرداخت تلقی شود. سیستم Callback موفق را با Gateway Driver موجود Verify می‌کند؛ پذیرنده نیز باید Verify API را به عنوان مرحله نتیجه نهایی فراخوانی کند. Callback تکراری باعث ایجاد Transaction جدید یا Verify غیرضروری مجدد نمی‌شود.

## 6. Verify Payment

### Endpoint

```http
POST /api/v1/payments/:paymentId/verify
```

### Headers

```http
Authorization: Bearer YOUR_API_KEY
```

Body لازم نیست.

### رفتار

- Payment فقط در صورتی Verify می‌شود که متعلق به Merchant دارای API Key باشد.
- Verify از Gateway Driver موجود استفاده می‌کند؛ برای Mellat، منطق `bpVerifyRequest` اجرا می‌شود.
- اگر Payment قبلاً به وضعیت نهایی رسیده باشد، وضعیت ذخیره‌شده برگردانده می‌شود و تماس غیرضروری با PSP انجام نمی‌شود.
- Verify موفق در پاسخ عمومی با `status: "PAID"` نمایش داده می‌شود.
- Verify ناموفق، در صورت وجود Transaction، با HTTP `200` و `success: true` اما `status: "FAILED"` برگردانده می‌شود؛ جزئیات Provider در پاسخ عمومی افشا نمی‌شود.

### Success Response

```json
{
  "success": true,
  "message": "تراکنش تایید شد.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "status": "PAID",
    "amount": 500000,
    "referenceId": "123456789"
  }
}
```

### Failed Payment Response

```json
{
  "success": true,
  "message": "خطای تایید.",
  "data": {
    "paymentId": "TXN-10025",
    "orderId": "ORD-10025",
    "status": "FAILED",
    "amount": 500000
  }
}
```

### cURL

```bash
curl -X POST "https://api.nikpal.ir/api/v1/payments/TXN-10025/verify" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

Payment متعلق به Merchant دیگر با HTTP `404` و کد `PAYMENT_NOT_FOUND` پاسخ داده می‌شود تا وجود آن افشا نشود.

## 7. Payment Status

### Endpoint

```http
GET /api/v1/payments/:paymentId
```

### Headers

```http
Authorization: Bearer YOUR_API_KEY
```

این API فقط وضعیت فعلی Transaction ذخیره‌شده را می‌خواند. با PSP تماس نمی‌گیرد، Verify جدید انجام نمی‌دهد و وضعیت Transaction را تغییر نمی‌دهد. Payment فقط با ترکیب `paymentId` و Merchant شناسایی‌شده از API Key خوانده می‌شود.

### Success Response

```json
{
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
}
```

فیلدهای `referenceId` و `paidAt` فقط در صورت وجود ارسال می‌شوند. `createdAt` نیز در صورت وجود Timestamp ارسال می‌شود. اطلاعاتی مانند `paymentUrl`، Credential، Gateway داخلی و اطلاعات کارت در این پاسخ وجود ندارد.

## 8. Error Codes

قالب همه خطاهای عمومی این است:

```json
{
  "success": false,
  "message": "پیام خطا",
  "errors": {
    "code": "ERROR_CODE"
  }
}
```

| Code | HTTP Status | توضیح |
| --- | ---: | --- |
| `UNAUTHENTICATED` | `401` | API Key برای Verify یا Status وجود ندارد یا معتبر نیست. Middleware احراز هویت برای نبودن Header پیام الزامی بودن API Key می‌دهد. |
| `INVALID_AMOUNT` | `422` | مقدار `amount` عددی معتبر یا بزرگ‌تر از صفر نیست. |
| `INVALID_ORDER_ID` | `422` | `orderId` ارسال نشده یا خالی است. |
| `INVALID_CALLBACK_URL` | `422` | `callbackUrl` URL معتبر با پروتکل `http` یا `https` نیست. |
| `MERCHANT_INACTIVE` | `403` | پذیرنده فعال نیست. |
| `NO_AVAILABLE_GATEWAY` | `409` | درگاه آنلاین با Terminal فعال برای پذیرنده پیدا نشد. |
| `NO_DEFAULT_GATEWAY` | `409` | درگاه پیش‌فرض فعالی برای پذیرنده تنظیم نشده است. |
| `PAYMENT_CREATE_FAILED` | `400` | ایجاد پرداخت نزد Provider موفق نبوده است. |
| `INVALID_PAYMENT_ID` | `422` | شناسه Payment برای Verify یا Status خالی است. |
| `PAYMENT_NOT_FOUND` | `404` | Payment پیدا نشد، Payment URL وجود ندارد، یا Payment متعلق به Merchant دیگری است. |
| `INVALID_CALLBACK` | `400` | Callback شناسه Authority یا شناسه قابل استفاده برای پیدا کردن Payment ندارد. |
| `CALLBACK_FAILED` | `400` | Callback با وضعیت ناموفق پردازش شده است. |
| `PAYMENT_CANCELLED` | `400` | پرداخت توسط کاربر یا Provider لغو شده است. |
| `ALREADY_COMPLETED` | `200` | Callback برای Payment نهایی‌شده دوباره دریافت شده است؛ وضعیت قبلی حفظ می‌شود. |
| `DUPLICATE_CALLBACK` | `400` | Callback تکراری دریافت شده و پردازش تکراری انجام نشده است. |

در Verify عمومی، شکست Verify برای Transaction موجود به شکل پاسخ موفق HTTP `200` با `data.status=FAILED` برگردانده می‌شود. خطاهای Provider و Network در Eventهای داخلی ثبت می‌شوند و Credential یا پاسخ حساس PSP به Merchant نمایش داده نمی‌شود.

## 9. Examples

### Create Payment با cURL

```bash
curl -X POST "https://api.nikpal.ir/api/v1/payments" \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 500000,
    "orderId": "ORD-10025",
    "callbackUrl": "https://example.com/payment/callback"
  }'
```

### Create Payment با PHP

```php
<?php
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
exit;
```

### Create Payment با Node.js

```js
const response = await fetch('https://api.nikpal.ir/api/v1/payments', {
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
console.log(result.data.paymentUrl);
```

### Verify و Status با cURL

```bash
curl -X POST "https://api.nikpal.ir/api/v1/payments/TXN-10025/verify" \
  -H "Authorization: Bearer YOUR_API_KEY"

curl -X GET "https://api.nikpal.ir/api/v1/payments/TXN-10025" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

## سناریوی کامل

### Step 1: Create Payment

```http
POST /api/v1/payments
```

با داده زیر:

```json
{
  "amount": 500000,
  "orderId": "ORD-10025",
  "callbackUrl": "https://example.com/payment/callback"
}
```

### Step 2: دریافت paymentUrl

از پاسخ، این مقدار را دریافت کنید:

```text
https://api.nikpal.ir/api/v1/payments/TXN-10025/redirect
```

### Step 3: Redirect کاربر

Browser کاربر را به `paymentUrl` هدایت کنید.

### Step 4: Callback

پس از بازگشت از بانک، NikPal Callback داخلی را پردازش می‌کند و در صورت وجود Callback URL پذیرنده، کاربر را به نمونه زیر Redirect می‌کند:

```text
https://example.com/payment/callback?paymentId=TXN-10025&orderId=ORD-10025&status=PAID&refId=123456789
```

### Step 5: Verify

```http
POST /api/v1/payments/TXN-10025/verify
```

با API Key همان Merchant، نتیجه نهایی را دریافت کنید.

### Step 6: Status

```http
GET /api/v1/payments/TXN-10025
```

برای خواندن وضعیت ذخیره‌شده فعلی، بدون Verify مجدد با بانک.

## Security Notes

- API Key فقط Server-side استفاده شود.
- API Key در Git یا Source Code عمومی قرار نگیرد.
- در APIهای فعلی پذیرندگان، API Secret در Request لازم نیست؛ هر Secret داخلی احتمالی باید محرمانه بماند.
- اطلاعات کامل کارت ذخیره یا نمایش داده نشود.
- Callback به تنهایی ملاک نهایی موفقیت نیست؛ نتیجه Verify را بررسی کنید.
- برای محیط Production از HTTPS استفاده کنید.
- پاسخ Status و Verify فقط فیلدهای مورد نیاز پذیرنده را برمی‌گردانند و Credentialهای PSP را افشا نمی‌کنند.

</div>

