// ============================================================================
// PROVIDER OPERATIONS INTERFACE
// ----------------------------------------------------------------------------
// Defines the contract that every payment provider must implement to integrate
// with the Gateway Operations Center. Each provider gets a service class that
// implements this interface.
// ============================================================================

import { OperationExecutionResponse, OperationKind } from './operations.models';

export interface ProviderCredentials {
  [key: string]: unknown;
}

export interface ProviderTerminalContext {
  gatewayId: string;
  gatewayName: string;
  providerCode: string;
  terminalId: string;
  credentials: ProviderCredentials;
  environment: 'production' | 'sandbox';
}

export interface PurchaseParams {
  amount: number;
  orderId: string;
  description?: string;
  callbackUrl?: string;
  timeoutMs?: number;
}

export interface VerifyParams {
  authority: string;
  timeoutMs?: number;
}

export interface ReverseParams {
  referenceNumber: string;
  timeoutMs?: number;
}

export interface InquiryParams {
  transactionId?: string;
  referenceNumber?: string;
  orderId?: string;
  timeoutMs?: number;
}

export interface RefundParams {
  referenceNumber: string;
  amount?: number;
  timeoutMs?: number;
}

/**
 * Every provider service must implement this interface.
 * Operations that are not supported should throw 'OPERATION_NOT_SUPPORTED'.
 */
export interface ProviderOperationsService {
  /** Provider code (must match the gateway's providerCode). */
  readonly providerCode: string;

  /** Operations this provider supports. */
  readonly supportedOperations: OperationKind[];

  /** Resolve and decrypt credentials from the terminal's stored data. */
  resolveCredentials(encrypted: string | undefined, fallback: Record<string, unknown>): ProviderCredentials;

  /** Test connectivity to the provider's API endpoint. */
  connectionTest(ctx: ProviderTerminalContext, timeoutMs?: number): Promise<OperationExecutionResponse>;

  /** Create a payment request (purchase). */
  purchase(ctx: ProviderTerminalContext, params: PurchaseParams): Promise<OperationExecutionResponse>;

  /** Verify/confirm a previous transaction. */
  verify(ctx: ProviderTerminalContext, params: VerifyParams): Promise<OperationExecutionResponse>;

  /** Reverse a settled transaction. */
  reverse?(ctx: ProviderTerminalContext, params: ReverseParams): Promise<OperationExecutionResponse>;

  /** Refund a transaction. */
  refund?(ctx: ProviderTerminalContext, params: RefundParams): Promise<OperationExecutionResponse>;

  /** Query the status of a transaction. */
  inquiry(ctx: ProviderTerminalContext, params: InquiryParams): Promise<OperationExecutionResponse>;

  /** Check the health of the provider connection. */
  healthCheck(ctx: ProviderTerminalContext, timeoutMs?: number): Promise<OperationExecutionResponse>;
}