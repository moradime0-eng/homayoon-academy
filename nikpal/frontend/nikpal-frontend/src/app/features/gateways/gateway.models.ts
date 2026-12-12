// Gateway Management Module — Domain Models
// Clean Architecture: domain models live independent of UI and transport.

export type GatewayStatus = 'online' | 'offline' | 'maintenance' | 'degraded';
export type GatewayEnvironment = 'production' | 'sandbox';
export type GatewayType = 'psp' | 'bank' | 'aggregator' | 'card' | 'wallet';
export type RoutingStrategy =
  | 'priority'
  | 'weighted'
  | 'round_robin'
  | 'least_response_time'
  | 'least_loaded'
  | 'failover';
export type HealthStatus = 'online' | 'offline' | 'maintenance' | 'degraded';
export type FeeModel = 'flat' | 'percent' | 'percent_plus_flat' | 'tiered';
export type TerminalStatus = 'active' | 'inactive' | 'suspended' | 'pending';
export type PaymentMethod =
  | 'card'
  | 'card_to_card'
  | 'iban'
  | 'wallet'
  | 'qr'
  | 'installment'
  | 'direct_debit';

export interface GatewayProvider {
  code: string;
  name: string;
  displayName: string;
  type: GatewayType;
  logoColor: string;
  logoTextColor: string;
  supportedMethods: PaymentMethod[];
  supportedCurrencies: string[];
  defaultApiEndpoint?: string;
  defaultVerifyEndpoint?: string;
  defaultRefundEndpoint?: string;
  description?: string;
}

export interface GatewayTerminal {
  _id: string;
  terminalId: string;
  terminalName: string;
  acceptorId: string;
  merchantId: string;
  bankTerminalCode: string;
  psp: string;
  status: TerminalStatus;
  priority: number;
  weight: number;
  dailyLimit: number;
  successRate: number;
  responseTime: number;
  createdAt: string;
  /** Decrypted credentials returned by the backend for edit mode. */
  username?: string;
  password?: string;
  environment?: string;
}

export interface GatewayDto {
  _id: string;
  gatewayId: string;
  name: string;
  displayName: string;
  provider: string;
  providerCode: string;
  type: GatewayType;
  environment: GatewayEnvironment;
  status: GatewayStatus;
  priority: number;
  weight: number;
  routingStrategy: RoutingStrategy;
  merchantAssignment: string[];
  supportedCurrencies: string[];
  supportedMethods: PaymentMethod[];
  settlementAccount: string;
  merchantAccount: string;
  terminalIds: string[];
  terminalCount: number;
  apiEndpoint: string;
  verifyEndpoint: string;
  refundEndpoint: string;
  healthStatus: HealthStatus;
  successRate: number;
  failureRate: number;
  avgResponseTime: number;
  timeout: number;
  dailyLimit: number;
  monthlyLimit: number;
  maxTransaction: number;
  minTransaction: number;
  feeModel: FeeModel;
  feePercentage: number;
  feeFixed: number;
  settlementDelay: number;
  createdAt: string;
  updatedAt: string;
  notes?: string;
}

export interface GatewayListResult {
  items: GatewayDto[];
  total: number;
  page: number;
  pageSize: number;
}

export interface GatewayFilter {
  q?: string;
  status?: GatewayStatus | '';
  provider?: string;
  merchant?: string;
  currency?: string;
  environment?: GatewayEnvironment | '';
  health?: HealthStatus | '';
  sort?: string;
  page?: number;
  pageSize?: number;
}

export interface GatewayFormValue {
  name: string;
  displayName: string;
  providerCode: string;
  type: GatewayType;
  environment: GatewayEnvironment;
  status: GatewayStatus;
  priority: number;
  weight: number;
  routingStrategy: RoutingStrategy;
  merchantAssignment: string[];
  supportedCurrencies: string[];
  supportedMethods: PaymentMethod[];
  settlementAccount: string;
  merchantAccount: string;
  apiEndpoint: string;
  verifyEndpoint: string;
  refundEndpoint: string;
  timeout: number;
  dailyLimit: number;
  monthlyLimit: number;
  maxTransaction: number;
  minTransaction: number;
  feeModel: FeeModel;
  feePercentage: number;
  feeFixed: number;
  settlementDelay: number;
  notes?: string;
}

export interface RoutingRule {
  _id: string;
  name: string;
  strategy: RoutingStrategy;
  enabled: boolean;
  priority: number;
  gatewayIds: string[];
  backupGatewayId?: string;
  conditions: RoutingCondition[];
}

export type RoutingConditionType =
  | 'merchant'
  | 'currency'
  | 'amount_min'
  | 'amount_max'
  | 'country'
  | 'time_from'
  | 'time_to'
  | 'method';

export interface RoutingCondition {
  type: RoutingConditionType;
  value: string;
}

export interface GatewayHealthSnapshot {
  gatewayId: string;
  healthStatus: HealthStatus;
  apiStatus: HealthStatus;
  verifyStatus: HealthStatus;
  settlementStatus: HealthStatus;
  lastPing: string;
  responseTime: number;
  errorRate: number;
  successRate: number;
  uptime: number;
}

export interface GatewayMetricPoint {
  t: string;
  value: number;
}

export interface ChartPoint {
  t: string;
  value: number;
}

export interface GatewayAnalytics {
  revenueSeries: GatewayMetricPoint[];
  transactionSeries: GatewayMetricPoint[];
  failureReasons: { reason: string; count: number }[];
  providerComparison: { provider: string; successRate: number; volume: number }[];
  responseTimeSeries: GatewayMetricPoint[];
  peakHours: { hour: number; count: number }[];
  successRate: number;
}

export interface GatewayAlert {
  _id: string;
  gatewayId: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  at: string;
}

export interface GatewayLogEntry {
  _id: string;
  gatewayId: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  at: string;
  meta?: Record<string, unknown>;
}

export interface GatewayTimelineEntry {
  type: string;
  title: string;
  at: string;
  actor: string;
  metadata?: Record<string, unknown>;
}

export interface GatewayNote {
  _id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
  updatedAt: string;
}

export interface GatewayDashboardSummary {
  totalGateways: number;
  online: number;
  offline: number;
  maintenance: number;
  transactionsToday: number;
  successRate: number;
  avgResponseTime: number;
  revenue: number;
  transactionsSeries: GatewayMetricPoint[];
  distribution: { provider: string; count: number }[];
  responseTimeSeries: GatewayMetricPoint[];
  failuresSeries: GatewayMetricPoint[];
  successRateSeries: GatewayMetricPoint[];
  recentAlerts: GatewayAlert[];
}
