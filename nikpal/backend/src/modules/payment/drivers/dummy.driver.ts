import {
  GatewayDriver,
  CreatePaymentInput,
  CreatePaymentResult,
  VerifyPaymentInput,
  VerifyPaymentResult,
} from '../gateway-driver.interface';

/**
 * Dummy (Sandbox) Driver
 * Built-in test bank that doesn't connect to any real provider.
 * The sandbox page allows the developer to simulate success, failure, or cancel.
 */
export class DummyDriver implements GatewayDriver {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult> {
    const paymentUrl = `${this.baseUrl}/sandbox/pay?authority=${input.authority}&amount=${input.amount}`;
    return {
      success: true,
      paymentUrl,
      token: input.authority,
      message: 'درخواست پرداخت آزمایشی ایجاد شد.',
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult> {
    // In dummy mode, verification always succeeds
    return {
      success: true,
      referenceNumber: `DUMMY-${input.authority}`,
      gatewayTrackingCode: `GW-${Date.now()}`,
      message: 'تایید آزمایشی موفق.',
    };
  }
}
