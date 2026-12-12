// Payment Debug Models — matching the backend contract

export interface PaymentDebugResponse {
  success: boolean;
  authority: string;
  gateway: string;
  merchantCode: string;
  amount: number;
  paymentUrl: string;
  sandboxUrl?: string;
  expiresAt: string;
  debug?: {
    request: Record<string, unknown>;
    response: Record<string, unknown>;
  };
}

export interface DeveloperSettings {
  developerMode: boolean;
  paymentDebug: boolean;
  showPaymentUrl: boolean;
  showGatewayRequests: boolean;
  showGatewayResponses: boolean;
  enableSandboxViewer: boolean;
}