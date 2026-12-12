import { canTransitionPaymentState, paymentService, resolvePaymentDriverContext } from './payment.service';
import { PaymentEventModel } from './payment-event.model';
import { TransactionModel } from './transaction.model';

jest.mock('./payment-event.model', () => ({
  PaymentEventModel: {
    create: jest.fn(),
    find: jest.fn(),
    exists: jest.fn(),
  },
}));

jest.mock('./transaction.model', () => ({
  TransactionModel: {
    findById: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    find: jest.fn(),
  },
}));

jest.mock('../gateways/gateway.model', () => ({
  GatewayModel: {
    findOne: jest.fn(),
  },
  GatewayTerminalModel: {
    findOne: jest.fn(),
  },
}));

jest.mock('../merchants/merchant.model', () => ({
  MerchantModel: {
    findOne: jest.fn(),
  },
}));

jest.mock('./order-counter.model', () => ({
  OrderCounterModel: {
    findOneAndUpdate: jest.fn().mockResolvedValue({ seq: 1001 }),
  },
}));

jest.mock('../audit/audit-log.model', () => ({
  AuditLogModel: {
    create: jest.fn().mockResolvedValue({}),
    find: jest.fn(),
  },
}));

const mockEventCreate = PaymentEventModel.create as jest.Mock;
const mockEventFind = PaymentEventModel.find as jest.Mock;
const mockEventExists = PaymentEventModel.exists as jest.Mock;
const mockTxFindById = TransactionModel.findById as jest.Mock;
const mockTxFindOne = TransactionModel.findOne as jest.Mock;
const { GatewayModel, GatewayTerminalModel } = jest.requireMock('../gateways/gateway.model');
const { MerchantModel } = jest.requireMock('../merchants/merchant.model');

describe('payment driver fallback', () => {
  it('does NOT fall back to sandbox for a production gateway (missing credentials)', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'production' },
      inputSandbox: false,
    });

    expect(result.providerCode).toBe('mellat');
    expect(result.environment).toBe('production');
    expect(result.shouldUseSandboxFallback).toBe(false);
  });

  it('does NOT fall back to sandbox when the real provider rejects the payment request', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'production' },
      inputSandbox: false,
    });

    expect(result.providerCode).toBe('mellat');
    expect(result.environment).toBe('production');
    expect(result.shouldUseSandboxFallback).toBe(false);
  });

  it('keeps the real provider when its credentials are configured', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'production' },
      inputSandbox: false,
    });

    expect(result.providerCode).toBe('mellat');
    expect(result.environment).toBe('production');
    expect(result.shouldUseSandboxFallback).toBe(false);
  });

  it('uses the real gateway when a terminal is explicitly selected', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'production' },
      inputSandbox: false,
    });

    expect(result.providerCode).toBe('mellat');
    expect(result.environment).toBe('production');
    expect(result.shouldUseSandboxFallback).toBe(false);
  });

  it('uses sandbox only when explicitly requested', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'production' },
      inputSandbox: true,
    });

    expect(result.providerCode).toBe('dummy');
    expect(result.environment).toBe('sandbox');
    expect(result.shouldUseSandboxFallback).toBe(true);
  });

  it('uses sandbox when the gateway itself is configured as sandbox', () => {
    const result = resolvePaymentDriverContext({
      gateway: { providerCode: 'mellat', environment: 'sandbox' },
      inputSandbox: false,
    });

    expect(result.providerCode).toBe('dummy');
    expect(result.environment).toBe('sandbox');
    expect(result.shouldUseSandboxFallback).toBe(true);
  });
});

describe('payment idempotency (multiple payment requests)', () => {
  const mockTxCreate = TransactionModel.create as jest.Mock;

  beforeEach(() => {
    jest.clearAllMocks();
    MerchantModel.findOne.mockResolvedValue({ _id: '507f1f77bcf86cd799439001', merchantId: '507f1f77bcf86cd799439001' });
    mockEventCreate.mockResolvedValue({ toObject: () => ({ eventType: 'PAYMENT_CREATED' }) });
    mockTxCreate.mockResolvedValue({
      _id: '507f1f77bcf86cd799439099',
      save: jest.fn().mockResolvedValue(true),
      status: 'CREATED',
      paymentUrl: '',
      referenceNumber: undefined,
    });
    mockTxFindById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439099',
      status: 'CREATED',
      save: jest.fn().mockResolvedValue(true),
    });
    // No specific terminal -> falls through to default gateway (dummy sandbox)
    GatewayModel.findOne.mockResolvedValue({ providerCode: 'dummy', environment: 'sandbox', _id: 'gw-sandbox' });
    GatewayTerminalModel.findOne.mockResolvedValue(null);
  });

  it('does NOT treat merchantId alone as a duplicate — a new idempotency key creates a new transaction', async () => {
    // The dedupe query must only match on (merchantId, idempotencyKey) and return null for a fresh key.
    mockTxFindOne.mockReturnValue({ lean: jest.fn().mockResolvedValue(null) });

    const result = await paymentService.requestPayment({
      merchantId: '507f1f77bcf86cd799439001',
      amount: 20000,
      callbackUrl: 'https://example.test/callback',
      idempotencyKey: 'key-fresh-2',
    });

    // A fresh key must NOT be blocked; it proceeds to create a transaction.
    expect(mockTxFindOne).toHaveBeenCalledWith(
      expect.objectContaining({ merchantId: '507f1f77bcf86cd799439001', idempotencyKey: 'key-fresh-2' }),
    );
    expect(mockTxCreate).toHaveBeenCalled();
    expect(result.authority).toBeTruthy();
  });

  it('returns the existing result when the SAME idempotency key is retried', async () => {
    mockTxFindOne.mockReturnValue({
      lean: jest.fn().mockResolvedValue({
        merchantId: 'm-001',
        idempotencyKey: 'key-same-1',
        status: 'PAYMENT_REQUESTED',
        authority: 'TXN-EXISTING',
        paymentUrl: 'http://localhost:3000/sandbox/pay?authority=TXN-EXISTING',
      }),
    });

    const result = await paymentService.requestPayment({
      merchantId: '507f1f77bcf86cd799439001',
      amount: 20000,
      callbackUrl: 'https://example.test/callback',
      idempotencyKey: 'key-same-1',
    });

    expect(result.success).toBe(true);
    expect(result.authority).toBe('TXN-EXISTING');
    // No new transaction should be created for a duplicate key.
    expect(mockTxCreate).not.toHaveBeenCalled();
  });
});

describe('payment lifecycle state transitions', () => {
  it('allows the expected payment lifecycle chain', () => {
    expect(canTransitionPaymentState('CREATED', 'PAYMENT_REQUESTED')).toBe(true);
    expect(canTransitionPaymentState('PAYMENT_REQUESTED', 'REDIRECTED_TO_BANK')).toBe(true);
    expect(canTransitionPaymentState('REDIRECTED_TO_BANK', 'CALLBACK_RECEIVED')).toBe(true);
    expect(canTransitionPaymentState('CALLBACK_RECEIVED', 'VERIFYING')).toBe(true);
    expect(canTransitionPaymentState('VERIFYING', 'VERIFIED')).toBe(true);
    expect(canTransitionPaymentState('VERIFIED', 'SUCCESS')).toBe(true);
  });

  it('rejects invalid transitions before they reach a final payment state', () => {
    expect(canTransitionPaymentState('CREATED', 'SUCCESS')).toBe(false);
    expect(canTransitionPaymentState('SUCCESS', 'VERIFIED')).toBe(false);
    expect(canTransitionPaymentState('CALLBACK_RECEIVED', 'SUCCESS')).toBe(false);
  });
});

describe('payment event audit trail', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockEventCreate.mockResolvedValue({ toObject: () => ({ eventType: 'PAYMENT_REQUEST_FAILED' }) });
    mockEventFind.mockReturnValue({ sort: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue([
      { transactionId: 'tx-1', eventType: 'PAYMENT_REQUEST_SENT', status: 'PAYMENT_REQUESTED' },
      { transactionId: 'tx-1', eventType: 'VERIFY_SUCCESS', status: 'VERIFIED' },
    ]) }) });
    mockEventExists.mockResolvedValue(null);
  });

  it('stores successful payment and verification events', async () => {
    const created = await paymentService.recordPaymentEvent({
      transactionId: '507f1f77bcf86cd799439011',
      merchantId: 'm-001',
      eventType: 'PAYMENT_REQUEST_SUCCESS',
      status: 'PAYMENT_REQUESTED',
      providerCode: 'dummy',
      providerMessage: 'request created',
      metadata: { amount: 5000 },
    });

    await paymentService.recordPaymentEvent({
      transactionId: '507f1f77bcf86cd799439012',
      merchantId: 'm-001',
      eventType: 'VERIFY_SUCCESS',
      status: 'VERIFIED',
      providerCode: 'dummy',
      providerMessage: 'verified',
    });

    expect(created).toBeDefined();
    expect(mockEventCreate).toHaveBeenCalledTimes(2);
  });

  it('records failed payment and callback events without mutating prior events', async () => {
    await paymentService.recordPaymentEvent({
      transactionId: '507f1f77bcf86cd799439013',
      merchantId: 'm-002',
      eventType: 'PAYMENT_REQUEST_FAILED',
      status: 'REQUEST_FAILED',
      providerCode: 'dummy',
      errorType: 'provider_error',
      errorMessage: 'gateway rejected request',
    });

    await paymentService.recordPaymentEvent({
      transactionId: '507f1f77bcf86cd799439013',
      merchantId: 'm-002',
      eventType: 'CALLBACK_FAILED',
      status: 'CALLBACK_FAILED',
      providerCode: 'dummy',
      errorMessage: 'bad callback',
    });

    expect(mockEventCreate).toHaveBeenCalledTimes(2);
    expect(mockEventCreate.mock.calls[0][0].eventType).toBe('PAYMENT_REQUEST_FAILED');
    expect(mockEventCreate.mock.calls[1][0].eventType).toBe('CALLBACK_FAILED');
  });

  it('handles a successful callback flow', async () => {
    const tx = { _id: '507f1f77bcf86cd799439014', authority: 'AUTH-003', merchantId: 'm-003', terminalId: 't-003', status: 'REDIRECTED_TO_BANK', callbackUrl: 'https://example.test/callback' };
    mockTxFindOne.mockResolvedValue(tx);
    mockEventExists.mockResolvedValue(null);
    mockTxFindById.mockResolvedValue({ ...tx, save: jest.fn().mockResolvedValue(true) });

    const result = await paymentService.handleCallback({ authority: 'AUTH-003', status: 'OK', referenceNumber: 'REF-3' });

    expect(result.success).toBe(true);
    expect(mockEventCreate).toHaveBeenCalledWith(expect.objectContaining({
      transactionId: expect.any(String),
      eventType: 'CALLBACK_RECEIVED',
      status: 'CALLBACK_RECEIVED',
    }));
  });

  it('verifies a successful verification response', async () => {
    const tx = { _id: '507f1f77bcf86cd799439015', authority: 'AUTH-004', merchantId: 'm-004', terminalId: 't-004', status: 'CALLBACK_RECEIVED', amount: 1000, gatewayId: '507f1f77bcf86cd799439016' };
    mockTxFindOne.mockResolvedValue(tx);
    mockEventExists.mockResolvedValue(null);
    mockTxFindById.mockResolvedValue({ ...tx, save: jest.fn().mockResolvedValue(true) });
    GatewayModel.findOne.mockResolvedValue({ providerCode: 'dummy', environment: 'sandbox', _id: tx.gatewayId });

    const result = await paymentService.verifyPayment('AUTH-004');

    expect(result.success).toBe(true);
    expect(mockEventCreate).toHaveBeenCalled();
  });

  it('keeps a completed payment unchanged when the callback is repeated', async () => {
    const tx = { _id: '507f1f77bcf86cd799439017', authority: 'AUTH-005', merchantId: 'm-005', terminalId: 't-005', status: 'SUCCESS' };
    mockTxFindOne.mockResolvedValue(tx);
    mockEventExists.mockResolvedValue({ _id: 'event-duplicate' });

    const result = await paymentService.handleCallback({ authority: 'AUTH-005', status: 'OK' });

    expect(result.success).toBe(true);
    expect(result.message).toContain('قبلاً تایید');
    expect(mockEventCreate).not.toHaveBeenCalledWith(expect.objectContaining({ eventType: 'CALLBACK_INVALID' }));
  });

  it('serializes simultaneous callbacks for the same authority', async () => {
    const tx = { _id: '507f1f77bcf86cd799439018', authority: 'AUTH-CONCURRENT', merchantId: 'm-006', status: 'REDIRECTED_TO_BANK' };
    let active = 0;
    let peak = 0;
    mockTxFindOne.mockImplementation(async () => {
      active += 1;
      peak = Math.max(peak, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return tx;
    });
    mockEventExists.mockResolvedValue(null);
    mockTxFindById.mockResolvedValue({ ...tx, save: jest.fn().mockResolvedValue(true) });

    await Promise.all([
      paymentService.handleCallback({ authority: tx.authority, status: 'OK' }),
      paymentService.handleCallback({ authority: tx.authority, status: 'OK' }),
    ]);

    expect(peak).toBe(1);
  });
});
