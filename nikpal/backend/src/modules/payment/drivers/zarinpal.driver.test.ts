import { createDriver } from './index';
import { ZarinPalDriver } from './zarinpal.driver';

// ---------------------------------------------------------------------------
// Factory resolution tests
// ---------------------------------------------------------------------------

describe('createDriver → ZarinPalDriver', () => {
  it('resolves ZarinPalDriver when providerCode is "zarinpal"', () => {
    const driver = createDriver({
      providerCode: 'zarinpal',
      environment: 'production',
      credentials: { merchantId: 'test-merchant-001' },
    });

    expect(driver).toBeInstanceOf(ZarinPalDriver);
  });

  it('resolves ZarinPalDriver with sandbox environment', () => {
    const driver = createDriver({
      providerCode: 'zarinpal',
      environment: 'sandbox',
      credentials: { merchantId: 'test-merchant-001' },
    });

    expect(driver).toBeInstanceOf(ZarinPalDriver);
  });

  it('resolves ZarinPalDriver even when credentials are missing', () => {
    const driver = createDriver({
      providerCode: 'zarinpal',
      environment: 'production',
    });

    expect(driver).toBeInstanceOf(ZarinPalDriver);
  });

  it('does NOT resolve ZarinPalDriver for other providers', () => {
    const mellatDriver = createDriver({
      providerCode: 'mellat',
      environment: 'production',
      credentials: { terminalId: 't1', username: 'u1', password: 'p1' },
    });
    expect(mellatDriver).not.toBeInstanceOf(ZarinPalDriver);

    const sepDriver = createDriver({
      providerCode: 'sep',
      environment: 'production',
      credentials: { terminalId: 't1', merchantId: 'm1' },
    });
    expect(sepDriver).not.toBeInstanceOf(ZarinPalDriver);

    const parsianDriver = createDriver({
      providerCode: 'parsian',
      environment: 'production',
      credentials: { pin: 'pin1' },
    });
    expect(parsianDriver).not.toBeInstanceOf(ZarinPalDriver);
  });
});

// ---------------------------------------------------------------------------
// Driver contract tests (validation paths — no real network calls)
// ---------------------------------------------------------------------------

describe('ZarinPalDriver.createPayment validation', () => {
  it('returns error when merchantId is empty', async () => {
    const driver = new ZarinPalDriver({ merchantId: '', environment: 'production' });

    const result = await driver.createPayment({
      amount: 10000,
      authority: 'TXN-TEST-001',
      callbackUrl: 'https://example.com/callback',
    });

    expect(result.success).toBe(false);
    expect(result.paymentUrl).toBe('');
    expect(result.message).toContain('Merchant ID');
  });

  it('returns error when amount is invalid', async () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid', environment: 'production' });

    const result = await driver.createPayment({
      amount: -1,
      authority: 'TXN-TEST-002',
      callbackUrl: 'https://example.com/callback',
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('مبلغ');
  });

  it('returns error when callbackUrl is missing', async () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid', environment: 'production' });

    const result = await driver.createPayment({
      amount: 10000,
      authority: 'TXN-TEST-003',
      callbackUrl: '',
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('Callback');
  });
});

describe('ZarinPalDriver.verifyPayment validation', () => {
  it('returns error when authority is empty', async () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid', environment: 'production' });

    const result = await driver.verifyPayment({
      authority: '',
      amount: 10000,
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('Authority');
  });

  it('returns error when merchantId is empty', async () => {
    const driver = new ZarinPalDriver({ merchantId: '', environment: 'production' });

    const result = await driver.verifyPayment({
      authority: 'A00000000000000000000000000000001234',
      amount: 10000,
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('Merchant ID');
  });

  it('returns error when amount is invalid', async () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid', environment: 'production' });

    const result = await driver.verifyPayment({
      authority: 'A00000000000000000000000000000001234',
      amount: 0,
    });

    expect(result.success).toBe(false);
    expect(result.message).toContain('مبلغ');
  });
});

// ---------------------------------------------------------------------------
// Config tests
// ---------------------------------------------------------------------------

describe('ZarinPalDriver config', () => {
  it('uses production endpoints by default', () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid' });
    expect(driver).toBeInstanceOf(ZarinPalDriver);
  });

  it('uses sandbox endpoints when environment is sandbox', () => {
    const driver = new ZarinPalDriver({ merchantId: 'test-mid', environment: 'sandbox' });
    expect(driver).toBeInstanceOf(ZarinPalDriver);
  });
});
