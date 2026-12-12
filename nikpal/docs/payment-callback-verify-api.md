# Payment Callback and Verify API

## Payment Callback

The PSP calls the internal NikPal callback after the customer returns from the bank:

```text
GET or POST /api/v1/payment/callback
```

The endpoint accepts provider fields from the query string or request body. For Mellat, the relevant fields are `SaleOrderId`, `SaleReferenceId`, and `ResCode`. NikPal resolves the transaction by the stored provider `orderId` or internal payment authority.

A successful callback is recorded, then the existing Gateway Driver verifies the payment. The callback does not create a transaction. Repeated callbacks do not run verification again. If the transaction has a merchant result URL, NikPal redirects the browser to that stored URL with:

```text
paymentId
orderId
status=PAID|FAILED|CANCELED
refId (when supplied by the PSP)
```

PSP credentials and card data are never returned to the bank or merchant callback. Unknown provider codes are retained in the payment event metadata.

## Verify Payment API

### Endpoint

```http
POST /api/v1/payments/:paymentId/verify
Authorization: Bearer YOUR_API_KEY
```

The API key is read from the `Authorization` header. The payment must belong to the authenticated merchant. A payment belonging to another merchant is returned as `PAYMENT_NOT_FOUND` and is not revealed.

### Request

No request body is required:

```bash
curl -X POST "https://api.nikpal.ir/api/v1/payments/TXN-10025/verify" \
  -H "Authorization: Bearer YOUR_API_KEY"
```

### Successful response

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

For an already finalized payment, NikPal returns the stored final status without calling the PSP again.

### Failed payment response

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

A provider verification failure is represented by `status: FAILED` when the transaction is available. Network and provider details remain in the internal payment events and are not exposed as credentials.

### Common errors

- `401`: missing or invalid API key.
- `404 PAYMENT_NOT_FOUND`: payment does not exist or belongs to another merchant.
- `422 INVALID_PAYMENT_ID`: payment identifier is missing.
- `500 APPLICATION_ERROR`: unexpected application failure.
