# Create Payment API

## URL

`POST /api/v1/payments`

## Authentication

```http
Authorization: Bearer YOUR_API_KEY
Content-Type: application/json
```

## Request Body

```json
{
  "amount": 500000,
  "orderId": "ORD-10025",
  "callbackUrl": "https://example.com/payment/callback"
}
```

`orderId` belongs to the merchant. NikPal generates its own payment identifier and bank order ID internally.

## Success Response

```json
{
  "success": true,
  "message": "درخواست پرداخت ایجاد شد.",
  "data": {
    "paymentId": "TXN-...",
    "orderId": "ORD-10025",
    "paymentUrl": "https://api.nikpal.ir/api/v1/payments/TXN-.../redirect"
  }
}
```

Open `paymentUrl` in the customer's browser. NikPal redirects the customer to the selected PSP.

## Error Response

```json
{
  "success": false,
  "message": "مبلغ پرداخت نامعتبر است.",
  "errors": {
    "code": "INVALID_AMOUNT"
  }
}
```

Common error codes: `INVALID_AMOUNT`, `INVALID_ORDER_ID`, `INVALID_CALLBACK_URL`, `MERCHANT_INACTIVE`, `NO_AVAILABLE_GATEWAY`, `NO_DEFAULT_GATEWAY`, and `PAYMENT_CREATE_FAILED`.

## cURL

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
