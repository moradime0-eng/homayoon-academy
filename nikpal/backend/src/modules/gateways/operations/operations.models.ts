// Backend domain models for the Gateway Operations Center.
// Shapes intentionally mirror the frontend `operations.models.ts` so the API
// contract stays in sync. Kept modular so the Mellat implementation can later
// be extracted into a generic Provider Framework.

export type OperationKind =
  | 'connection_test'
  | 'purchase'
  | 'verify'
  | 'reverse'
  | 'refund'
  | 'inquiry'
  | 'settlement_inquiry'
  | 'token_request'
  | 'health_check';

export type OperationResultStatus = 'success' | 'failed' | 'warning';

export type ExecutionStepStatus = 'pending' | 'running' | 'done' | 'error' | 'skipped';

export interface ExecutionStep {
  key: string;
  labelKey: string;
  status: ExecutionStepStatus;
  startedAt?: string;
  finishedAt?: string;
  detail?: string;
}

export interface OperationResult {
  status: OperationResultStatus;
  httpStatus?: number;
  providerStatusCode?: string;
  providerMessage?: string;
  referenceNumber?: string;
  trackingNumber?: string;
  rrn?: string;
  token?: string;
  transactionKey?: string;
  responseTimeMs?: number;
  durationMs?: number;
  requestAt?: string;
  responseAt?: string;
  rawResponse?: unknown;
  formattedRequest?: unknown;
  formattedResponse?: unknown;
  headers?: Record<string, string>;
  metadata?: Record<string, unknown>;
}

export interface ErrorAnalysis {
  humanFriendly: string;
  technical: string;
  possibleReason: string;
  recommendedSolution: string;
}

export interface OperationExecutionResponse {
  result: OperationResult;
  steps: ExecutionStep[];
  analysis?: ErrorAnalysis;
}

export interface OperationHistoryEntry {
  id: string;
  gatewayId: string;
  gatewayName: string;
  terminalId?: string;
  operation: OperationKind;
  operationLabelKey: string;
  status: OperationResultStatus;
  operator: string;
  executedAt: string;
  durationMs?: number;
  paymentUrl?: string;
}

export interface OperationHealth {
  currentStatus: OperationResultStatus;
  avgResponseTimeMs: number;
  availability: number;
  successRate: number;
  failures: number;
  recentErrors: { at: string; message: string }[];
}

export interface OperationLogEntry {
  id: string;
  at: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  source: 'backend' | 'provider';
  message: string;
}

export interface OperationHistoryQuery {
  gatewayId: string;
  terminalId?: string;
  operation?: OperationKind | '';
  result?: OperationResultStatus | '';
  q?: string;
  page?: number;
  pageSize?: number;
}

/** Operations supported by Mellat Bank (the only provider implemented today). */
export const MELLAT_OPERATIONS: OperationKind[] = [
  'connection_test',
  'purchase',
  'verify',
  'reverse',
  'inquiry',
  'health_check'
];

export function isMellatOperation(op: string): op is OperationKind {
  return MELLAT_OPERATIONS.includes(op as OperationKind);
}
