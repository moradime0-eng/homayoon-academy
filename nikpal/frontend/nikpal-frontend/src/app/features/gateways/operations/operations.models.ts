// Gateway Operations Center — Domain Models
// Provider-aware: the UI never hardcodes provider logic. It reads operation
// definitions from the registry and adapts dynamically.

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

export type OperationParamType = 'text' | 'number' | 'amount' | 'select' | 'textarea' | 'json';

export interface OperationParamDef {
  key: string;
  labelKey: string;
  type: OperationParamType;
  required?: boolean;
  placeholderKey?: string;
  options?: { value: string; labelKey: string }[];
  defaultValue?: unknown;
  // When true the field is only shown for providers that declare it.
  providerScoped?: boolean;
  // When true the value is bound to the selected terminal and never shown to
  // the operator (e.g. terminalId, merchantId, rrn, referenceNumber...).
  terminalBound?: boolean;
  // Provider-aware gating: only render for these provider codes.
  providers?: string[];
  // Provider-aware gating: hide for these provider codes.
  exceptProviders?: string[];
  // Provider codes for which this field becomes required (otherwise optional).
  providerRequired?: string[];
  // Per-provider label override (e.g. "Authority" vs "Token").
  labelByProvider?: Record<string, string>;
  // Optional helper/hint text key.
  hintKey?: string;
}

export interface OperationDef {
  kind: OperationKind;
  labelKey: string;
  icon: string;
  descriptionKey: string;
  // Providers that DO NOT support this operation (disabled automatically).
  unsupportedProviders?: string[];
  // Providers that ONLY support this operation (if set, others are disabled).
  supportedProviders?: string[];
  params: OperationParamDef[];
}

export type ExecutionStepStatus = 'pending' | 'running' | 'done' | 'error' | 'skipped';

export interface ExecutionStep {
  key: string;
  labelKey: string;
  status: ExecutionStepStatus;
  startedAt?: string;
  finishedAt?: string;
  detail?: string;
}

export type OperationResultStatus = 'success' | 'failed' | 'warning';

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

export interface OperationExecutionResponse {
  result: OperationResult;
  steps: ExecutionStep[];
  analysis?: ErrorAnalysis;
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
