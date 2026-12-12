# Payment Status API

## Endpoint

```http
GET /api/v1/payments/:paymentId
```

## Authentication

Send the merchant API key in the `Authorization` header:

```http
Authorization: Bearer YOUR_API_KEY
```

The payment is looked up using both `paymentId` and the authenticated merchant ID. A payment belonging to another merchant is not revealed and returns the same not-found response.

## Successful response

```json
{
  "success": true,
  "message": "وضعیت پرداخت دریافت شد.",
  "data": {
    "paymentId": "PNK-10025",
    "orderId": "ORD-10025",
    "amount": 500000,
    "status": "PAID",
    "referenceId": "123456789",
    "createdAt": "2026-09-11T10:00:00.000Z",
    "paidAt": "2026-09-11T10:01:00.000Z"
  }
}
```

`referenceId`, `createdAt`, and `paidAt` are included only when available. The endpoint returns the current stored status only. It does not call the PSP, verify the payment, or change the Transaction status.

## Errors

Missing or invalid API key:

```json
{
  "success": false,
  "message": "کلید API معتبر نیست.",
  "errors": {
    "code": "UNAUTHENTICATED"
  }
}
```

Missing payment or a payment owned by another merchant:

```json
{
  "success": false,
  "message": "پرداخت موردنظر پیدا نشد.",
  "errors": {
    "code": "PAYMENT_NOT_FOUND"
  }
}
```

## cURL

```bash
curl -X GET "https://api.nikpal.ir/api/v1/payments/PNK-10025" \
  -H "Authorization: Bearer YOUR_API_KEY"
```