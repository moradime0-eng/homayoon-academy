import { OperationDef, OperationKind, OperationParamDef } from './operations.models';

// ============================================================================
// PROVIDER-AWARE OPERATION REGISTRY
// ----------------------------------------------------------------------------
// Adding a new provider or a new operation requires NO changes in any component.
// 1. New provider  -> add its code to `PROVIDER_CODES` (or rely on registry).
// 2. New operation -> append to `OPERATION_DEFS`.
// 3. Provider gap  -> list the code in `unsupportedProviders` / `supportedProviders`.
// The UI reads this list and disables unsupported operations automatically.
// ============================================================================

const COMMON_PARAMS: OperationParamDef[] = [
  { key: 'terminalId', labelKey: 'gateway.ops.params.terminalId', type: 'text', required: true, providerScoped: true, terminalBound: true },
  { key: 'merchantId', labelKey: 'gateway.ops.params.merchantId', type: 'text', providerScoped: true, terminalBound: true },
  { key: 'amount', labelKey: 'gateway.ops.params.amount', type: 'amount', required: true },
  { key: 'orderId', labelKey: 'gateway.ops.params.orderId', type: 'text' },
  { key: 'description', labelKey: 'gateway.ops.params.description', type: 'textarea' }
];

// Terminal-bound reference fields (credentials/refs) — injected automatically,
// never shown to the operator.
const TERMINAL_BOUND: OperationParamDef[] = [
  { key: 'rrn', labelKey: 'gateway.ops.params.rrn', type: 'text', providerScoped: true, terminalBound: true },
  { key: 'referenceNumber', labelKey: 'gateway.ops.params.referenceNumber', type: 'text', providerScoped: true, terminalBound: true },
  { key: 'trackingNumber', labelKey: 'gateway.ops.params.trackingNumber', type: 'text', providerScoped: true, terminalBound: true }
];

function common(...keys: string[]): OperationParamDef[] {
  return COMMON_PARAMS.filter((p) => keys.includes(p.key));
}
function bound(...keys: string[]): OperationParamDef[] {
  return TERMINAL_BOUND.filter((p) => keys.includes(p.key));
}

// Operation-specific fields (NOT terminal-bound; operator enters these).
const SPECIFIC_PARAMS: Record<string, OperationParamDef> = {
  authority: { key: 'authority', labelKey: 'gateway.ops.params.authority', type: 'text', required: true, labelByProvider: { pasargad: 'gateway.ops.params.token' } },
  transactionId: { key: 'transactionId', labelKey: 'gateway.ops.params.transactionId', type: 'text' }
};

// Mellat-only operations. Each operation exposes ONLY the business parameters
// Mellat actually requires — credentials are injected from the stored terminal.
export const OPERATION_DEFS: OperationDef[] = [
  {
    kind: 'connection_test',
    labelKey: 'gateway.ops.operations.connection_test',
    icon: 'cable',
    descriptionKey: 'gateway.ops.descriptions.connection_test',
    params: [...bound()]
  },
  {
    kind: 'purchase',
    labelKey: 'gateway.ops.operations.purchase',
    icon: 'shopping_cart',
    descriptionKey: 'gateway.ops.descriptions.purchase',
    params: [
      ...bound(),
      ...common('amount', 'orderId', 'description')
    ]
  },
  {
    kind: 'verify',
    labelKey: 'gateway.ops.operations.verify',
    icon: 'verified',
    descriptionKey: 'gateway.ops.descriptions.verify',
    params: [
      ...bound(),
      SPECIFIC_PARAMS['authority']
    ]
  },
  {
    kind: 'reverse',
    labelKey: 'gateway.ops.operations.reverse',
    icon: 'undo',
    descriptionKey: 'gateway.ops.descriptions.reverse',
    params: [
      ...bound('referenceNumber')
    ]
  },
  {
    kind: 'inquiry',
    labelKey: 'gateway.ops.operations.inquiry',
    icon: 'search',
    descriptionKey: 'gateway.ops.descriptions.inquiry',
    params: [
      ...bound(),
      SPECIFIC_PARAMS['transactionId'],
      ...common('orderId')
    ]
  },
  {
    kind: 'health_check',
    labelKey: 'gateway.ops.operations.health_check',
    icon: 'monitor_heart',
    descriptionKey: 'gateway.ops.descriptions.health_check',
    params: [...bound()]
  }
];

export const OPERATION_MAP: Record<OperationKind, OperationDef> = OPERATION_DEFS.reduce(
  (acc, op) => {
    acc[op.kind] = op;
    return acc;
  },
  {} as Record<OperationKind, OperationDef>
);

export function isOperationSupported(op: OperationDef, providerCode: string): boolean {
  if (op.unsupportedProviders?.includes(providerCode)) return false;
  if (op.supportedProviders && !op.supportedProviders.includes(providerCode)) return false;
  return true;
}

export function supportedOperationsFor(providerCode: string): OperationDef[] {
  return OPERATION_DEFS.filter((op) => isOperationSupported(op, providerCode));
}
