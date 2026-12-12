export interface CreatePaymentInput {
  amount: number;
  authority: string;
  callbackUrl: string;
  description?: string;
  /** Server-generated numeric orderId for the provider (e.g. Mellat orderId). */
  orderId?: string;
}

export interface CreatePaymentResult {
  success: boolean;
  paymentUrl: string;
  token?: string;
  message?: string;
  details?: unknown;
}

export interface VerifyPaymentInput {
  authority: string;
  amount: number;
  /** Provider order ID, required by gateways such as Mellat during verification. */
  orderId?: string;
}

export interface VerifyPaymentResult {
  success: boolean;
  referenceNumber?: string;
  gatewayTrackingCode?: string;
  providerCode?: string;
  statusCode?: string;
  rawResponse?: string;
  message?: string;
  details?: Record<string, unknown>;
}

export interface GatewayDriver {
  createPayment(input: CreatePaymentInput): Promise<CreatePaymentResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<VerifyPaymentResult>;
}
