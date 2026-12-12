import express from 'express';
import request from 'supertest';

const mockRequestPublicPayment = jest.fn();
const mockGetByAuthority = jest.fn();
const mockGetByMerchantAuthority = jest.fn();
const mockVerifyPayment = jest.fn();

jest.mock('../auth/merchant-api.middleware', () => ({
  merchantApiKeyGuard: (req: any, res: any, next: any) => {
    if (!req.headers.authorization) {
      return res.status(401).json({ success: false, message: 'کلید API الزامی است.' });
    }
    if (req.headers.authorization !== 'Bearer merchant-key') {
      return res.status(401).json({ success: false, message: 'کلید API معتبر نیست.' });
    }
    req.merchant = {
      _id: 'merchant-db-id',
      merchantId: 'merchant-1',
      status: 'active',
      isActive: true,
    };
    next();
  },
}));

jest.mock('./payment.service', () => ({
  paymentService: {
    requestPublicPayment: mockRequestPublicPayment,
    getByAuthority: mockGetByAuthority,
    getByMerchantAuthority: mockGetByMerchantAuthority,
    verifyPayment: mockVerifyPayment,
  },
}));

import { publicPaymentRouter } from './public-payment.routes';

function createApp() {
  const app = express();
  app.use(express.json());
  app.use('/api/v1/payments', publicPaymentRouter);
  return app;
}

describe('public create payment API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('validates the three required fields', async () => {
    const response = await request(createApp()).post('/api/v1/payments').set('Authorization', 'Bearer merchant-key').send({ amount: 0, orderId: '', callbackUrl: 'bad' });

    expect(response.status).toBe(422);
    expect(response.body.errors).toEqual({ code: 'INVALID_AMOUNT' });
    expect(mockRequestPublicPayment).not.toHaveBeenCalled();
  });

  it('returns a public redirect URL and keeps the merchant order ID', async () => {
    mockRequestPublicPayment.mockResolvedValue({ success: true, authority: 'TXN-123', paymentUrl: 'https://psp.example/pay' });

    const response = await request(createApp()).post('/api/v1/payments').set('Authorization', 'Bearer merchant-key').send({
      amount: 500000,
      orderId: 'ORD-10025',
      callbackUrl: 'https://merchant.example/callback',
    });

    expect(response.status).toBe(201);
    expect(response.body.data.paymentId).toBe('TXN-123');
    expect(response.body.data.orderId).toBe('ORD-10025');
    expect(response.body.data.paymentUrl).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/api\/v1\/payments\/TXN-123\/redirect$/);
    expect(mockRequestPublicPayment).toHaveBeenCalledWith(expect.objectContaining({
      amount: 500000,
      merchantOrderId: 'ORD-10025',
      callbackUrl: 'https://merchant.example/callback',
      internalCallbackUrl: expect.stringMatching(/^http:\/\/127\.0\.0\.1:\d+\/api\/v1\/payment\/callback$/),
    }));
  });

  it('returns NO_AVAILABLE_GATEWAY without creating a fake payment', async () => {
    mockRequestPublicPayment.mockResolvedValue({
      success: false,
      authority: '',
      paymentUrl: '',
      code: 'NO_AVAILABLE_GATEWAY',
      message: 'درگاه پرداخت فعالی برای این پذیرنده وجود ندارد.',
    });

    const response = await request(createApp()).post('/api/v1/payments').set('Authorization', 'Bearer merchant-key').send({
      amount: 500000,
      orderId: 'ORD-10026',
      callbackUrl: 'https://merchant.example/callback',
    });

    expect(response.status).toBe(409);
    expect(response.body.errors).toEqual({ code: 'NO_AVAILABLE_GATEWAY' });
  });

  it('redirects to the PSP URL stored by the payment engine', async () => {
    mockGetByAuthority.mockResolvedValue({ paymentUrl: 'https://psp.example/pay?token=abc' });

    const response = await request(createApp()).get('/api/v1/payments/TXN-123/redirect');

    expect(response.status).toBe(303);
    expect(response.headers.location).toBe('https://psp.example/pay?token=abc');
  });

  it('verifies only a payment owned by the authenticated merchant', async () => {
    mockVerifyPayment.mockResolvedValue({
      success: true,
      message: 'تراکنش تایید شد.',
      transaction: {
        authority: 'TXN-123',
        merchantId: 'merchant-1',
        merchantOrderId: 'ORD-10025',
        status: 'SUCCESS',
        amount: 500000,
        referenceNumber: 'REF-1',
      },
    });

    const response = await request(createApp())
      .post('/api/v1/payments/TXN-123/verify')
      .set('Authorization', 'Bearer merchant-key');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      paymentId: 'TXN-123',
      orderId: 'ORD-10025',
      status: 'PAID',
      amount: 500000,
      referenceId: 'REF-1',
    });
    expect(mockVerifyPayment).toHaveBeenCalledWith('TXN-123', 'merchant-1');
  });

  it('does not expose a payment owned by another merchant', async () => {
    mockVerifyPayment.mockResolvedValue({ success: false, message: 'تراکنش یافت نشد.' });

    const response = await request(createApp())
      .post('/api/v1/payments/TXN-OTHER/verify')
      .set('Authorization', 'Bearer merchant-key');

    expect(response.status).toBe(404);
    expect(response.body.errors).toEqual({ code: 'PAYMENT_NOT_FOUND' });
    expect(mockVerifyPayment).toHaveBeenCalledWith('TXN-OTHER', 'merchant-1');
  });

  it('returns the current status for a payment owned by the merchant', async () => {
    mockGetByMerchantAuthority.mockResolvedValue({
      authority: 'TXN-123',
      merchantOrderId: 'ORD-10025',
      amount: 500000,
      status: 'SUCCESS',
      referenceNumber: 'REF-1',
      createdAt: '2026-09-11T10:00:00.000Z',
      paidAt: '2026-09-11T10:01:00.000Z',
      paymentUrl: 'https://psp.example/secret',
      gatewayId: 'gateway-secret',
    });

    const response = await request(createApp())
      .get('/api/v1/payments/TXN-123')
      .set('Authorization', 'Bearer merchant-key');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({
      paymentId: 'TXN-123',
      orderId: 'ORD-10025',
      amount: 500000,
      status: 'PAID',
      referenceId: 'REF-1',
      createdAt: '2026-09-11T10:00:00.000Z',
      paidAt: '2026-09-11T10:01:00.000Z',
    });
    expect(mockGetByMerchantAuthority).toHaveBeenCalledWith('TXN-123', 'merchant-1');
    expect(mockVerifyPayment).not.toHaveBeenCalled();
  });

  it('returns 404 when the payment belongs to another merchant or is missing', async () => {
    mockGetByMerchantAuthority.mockResolvedValue(null);

    const response = await request(createApp())
      .get('/api/v1/payments/TXN-OTHER')
      .set('Authorization', 'Bearer merchant-key');

    expect(response.status).toBe(404);
    expect(response.body.errors).toEqual({ code: 'PAYMENT_NOT_FOUND' });
  });

  it('rejects missing and invalid API keys', async () => {
    const missing = await request(createApp()).get('/api/v1/payments/TXN-123');
    const invalid = await request(createApp()).get('/api/v1/payments/TXN-123').set('Authorization', 'Bearer wrong-key');

    expect(missing.status).toBe(401);
    expect(invalid.status).toBe(401);
    expect(mockGetByMerchantAuthority).not.toHaveBeenCalled();
  });
});
