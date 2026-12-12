// Payment Debug Service
// Wraps payment gateway responses with debug information for developers.
// Only active when developer mode is enabled in settings.

import { Types } from 'mongoose';
import { SettingsModel } from '../settings/settings.model';
import { auditService } from '../audit/audit.service';
import { OperationExecutionResponse } from '../gateways/operations/operations.models';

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

export interface PaymentDebugContext {
  gatewayId: string;
  gatewayName: string;
  providerCode: string;
  terminalId: string;
  merchantCode: string;
  amount: number;
  orderId: string;
  callbackUrl: string;
  description?: string;
  environment: 'production' | 'sandbox';
}

/**
 * Builds the actual payment gateway redirect URL based on the provider.
 */
function buildPaymentUrl(providerCode: string, token: string, environment: 'production' | 'sandbox'): string {
  switch (providerCode) {
    case 'mellat':
      return `https://bpm.shaparak.ir/pgwchannel/startpay.mellat?RefId=${token}`;
    case 'parsian':
      return `https://pec.shaparak.ir/NewIPG/?Token=${token}`;
    case 'zarinpal':
      return `https://www.zarinpal.com/pg/StartPay/${token}`;
    case 'saman':
      return `https://sep.shaparak.ir/payment.aspx?Token=${token}`;
    case 'pasargad':
      return `https://pep.shaparak.ir/payment.aspx?Token=${token}`;
    case 'sep':
      return `https://sep.shaparak.ir/payment.aspx?Token=${token}`;
    case 'asan_pardakht':
      return `https://asan.shaparak.ir/payment.aspx?Token=${token}`;
    case 'irankish':
      return `https://ikc.shaparak.ir/payment.aspx?Token=${token}`;
    case 'fanava':
      return `https://fanavacard.ir/payment.aspx?Token=${token}`;
    case 'idpay':
      return `https://idpay.ir/p/ws/${token}`;
    case 'nextpay':
      return `https://nextpay.ir/payment/${token}`;
    case 'payir':
      return `https://pay.ir/pg/${token}`;
    default:
      return `https://${providerCode}.shaparak.ir/payment?token=${token}`;
  }
}

/**
 * Builds the sandbox URL for a given provider.
 */
function buildSandboxUrl(providerCode: string, token: string): string | undefined {
  switch (providerCode) {
    case 'mellat':
      return `https://bpm.shaparak.ir/pgwchannel/startpay.mellat?RefId=${token}`;
    case 'parsian':
      return `https://pec.shaparak.ir/NewIPG/?Token=${token}`;
    case 'zarinpal':
      return `https://sandbox.zarinpal.com/pg/StartPay/${token}`;
    case 'idpay':
      return `https://idpay.ir/p/ws/${token}`;
    default:
      return undefined;
  }
}

export class PaymentDebugService {
  /**
   * Enriches a successful payment execution response with debug information.
   * Returns the original response if developer mode is off.
   */
  async enrichPaymentResponse(
    executionResponse: OperationExecutionResponse,
    context: PaymentDebugContext,
    actorId: string,
  ): Promise<{ response: OperationExecutionResponse; debugResponse?: PaymentDebugResponse }> {
    const settings = await SettingsModel.findOne();
    const devMode = settings?.developerMode ?? false;
    const showPaymentUrl = settings?.showPaymentUrl ?? false;
    const showGatewayRequests = settings?.showGatewayRequests ?? false;
    const showGatewayResponses = settings?.showGatewayResponses ?? false;
    const enableSandbox = settings?.enableSandboxViewer ?? false;

    const result = executionResponse.result;
    const token = result.token ?? '';

    // Only enrich purchase operations that have a token
    if (!token) {
      return { response: executionResponse };
    }

    const paymentUrl = showPaymentUrl
      ? buildPaymentUrl(context.providerCode, token, context.environment)
      : undefined;
    const sandboxUrl = enableSandbox ? buildSandboxUrl(context.providerCode, token) : undefined;

    const debugResponse: PaymentDebugResponse = {
      success: true,
      authority: token,
      gateway: context.providerCode.toUpperCase(),
      merchantCode: context.merchantCode,
      amount: context.amount,
      paymentUrl: paymentUrl ?? '',
      sandboxUrl,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000).toISOString(), // 30 min expiry
    };

    // Add debug info when developer mode is on
    if (devMode) {
      debugResponse.debug = {
        request: showGatewayRequests
          ? {
              terminalId: context.terminalId,
              orderId: context.orderId,
              amount: context.amount,
              callbackUrl: context.callbackUrl,
              description: context.description,
              timestamp: new Date().toISOString(),
            }
          : { masked: true },
        response: showGatewayResponses
          ? {
              providerStatusCode: result.providerStatusCode,
              providerMessage: result.providerMessage,
              token: result.token,
              responseTimeMs: result.responseTimeMs,
              rawResponse: result.rawResponse,
            }
          : { masked: true },
      };
    }

    // Audit log
    await auditService.record({
      action: 'security_event',
      actor: new Types.ObjectId(actorId),
      metadata: {
        event: 'PAYMENT_URL_CREATED',
        merchant: context.merchantCode,
        gateway: context.providerCode,
        authority: token,
        amount: context.amount,
        generatedTime: new Date().toISOString(),
        user: actorId,
        paymentUrl,
      },
      success: true,
    });

    // Always return the payment URL. The debug section (request/response details)
    // is only included when developer mode is enabled.
    return { response: executionResponse, debugResponse };
  }
}

export const paymentDebugService = new PaymentDebugService();