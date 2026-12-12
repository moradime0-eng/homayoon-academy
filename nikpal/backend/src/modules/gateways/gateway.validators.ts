import { body, param, query } from 'express-validator';

export const listGatewaysValidator = [
  query('q').optional().isString().trim().isLength({ max: 100 }),
  query('status').optional().isIn(['online', 'offline', 'maintenance', 'degraded']),
  query('provider').optional().isString().trim(),
  query('merchant').optional().isString().trim(),
  query('currency').optional().isString().trim(),
  query('environment').optional().isIn(['production', 'sandbox']),
  query('health').optional().isIn(['online', 'offline', 'maintenance', 'degraded']),
  query('sort').optional().isString(),
  query('sortDir').optional().isIn(['asc', 'desc']),
  query('page').optional().toInt().isInt({ min: 1 }),
  query('pageSize').optional().toInt().isInt({ min: 1, max: 100 }),
];

export const createGatewayValidator = [
  body('name').isString().trim().notEmpty().withMessage('نام درگاه الزامی است.'),
  body('displayName').isString().trim().notEmpty().withMessage('نام نمایشی الزامی است.'),
  body('providerCode').isString().trim().notEmpty().withMessage('کد ارائه‌دهنده الزامی است.'),
  body('provider').optional().isString().trim(),
  body('type').optional().isIn(['psp', 'bank', 'aggregator', 'card', 'wallet']),
  body('environment').optional().isIn(['production', 'sandbox']),
  body('status').optional().isIn(['online', 'offline', 'maintenance', 'degraded']),
  body('priority').optional().isInt({ min: 0 }),
  body('weight').optional().isInt({ min: 0 }),
  body('routingStrategy').optional().isIn(['priority', 'weighted', 'round_robin', 'least_response_time', 'least_loaded', 'failover']),
  body('merchantAssignment').optional().isArray(),
  body('supportedCurrencies').optional().isArray(),
  body('supportedMethods').optional().isArray(),
  body('settlementAccount').optional().isString().trim(),
  body('merchantAccount').optional().isString().trim(),
  body('apiEndpoint').optional().isString().trim(),
  body('verifyEndpoint').optional().isString().trim(),
  body('refundEndpoint').optional().isString().trim(),
  body('timeout').optional().isInt({ min: 0 }),
  body('settlementDelay').optional().isInt({ min: 0 }),
  body('dailyLimit').optional().isNumeric(),
  body('monthlyLimit').optional().isNumeric(),
  body('maxTransaction').optional().isNumeric(),
  body('minTransaction').optional().isNumeric(),
  body('feeModel').optional().isIn(['flat', 'percent', 'percent_plus_flat', 'tiered']),
  body('feePercentage').optional().isFloat({ min: 0, max: 100 }),
  body('feeFixed').optional().isFloat({ min: 0 }),
  body('notes').optional().isArray().withMessage('لیست یادداشت‌ها باید آرایه باشد.'),
];

export const updateGatewayValidator = [
  param('id').isString().notEmpty(),
  ...createGatewayValidator.map((v) => v),
];

export const statusPatchValidator = [
  param('id').isString().notEmpty(),
  body('status').isIn(['online', 'offline', 'maintenance', 'degraded']),
  body('reason').optional().isString().trim(),
];

export const notesValidators = {
  list: [param('id').isString().notEmpty()],
  create: [param('id').isString().notEmpty(), body('title').isString().trim().notEmpty(), body('content').isString().trim().notEmpty()],
  update: [param('id').isString().notEmpty(), param('noteId').isString().notEmpty(), body('title').optional().isString().trim(), body('content').optional().isString().trim()],
  remove: [param('id').isString().notEmpty(), param('noteId').isString().notEmpty()],
};

export const terminalValidators = {
  list: [param('id').isString().notEmpty()],
  create: [
    param('id').isString().notEmpty(),
    body('terminalId').optional().isString().trim(),
    body('terminalName').optional().isString().trim(),
    body('acceptorId').optional().isString().trim(),
    body('merchantId').optional().isString().trim(),
    body('bankTerminalCode').optional().isString().trim(),
    body('psp').optional().isString().trim(),
    body('status').optional().isIn(['active', 'inactive', 'suspended', 'pending']),
    body('priority').optional().isInt({ min: 0 }),
    body('weight').optional().isInt({ min: 0 }),
    body('dailyLimit').optional().isNumeric(),
    body('credentials').optional().isObject(),
    body('config').optional().isObject(),
  ],
  update: [param('id').isString().notEmpty(), param('terminalId').isString().notEmpty()],
  remove: [param('id').isString().notEmpty(), param('terminalId').isString().notEmpty()],
};

export const operationsValidators = {
  catalog: [param('id').isString().notEmpty()],
  execute: [
    param('id').isString().notEmpty(),
    param('operation').isString().notEmpty(),
    body('terminalId').optional().isString().trim(),
    body('terminal_id').optional().isString().trim(),
    body('amount').optional().isNumeric(),
    body('orderId').optional().isString().trim(),
    body('authority').optional().isString().trim(),
    body('referenceNumber').optional().isString().trim(),
    body('transactionId').optional().isString().trim(),
    body('description').optional().isString().trim(),
    body('callbackUrl').optional().isString().trim(),
    body('timeout').optional().isInt({ min: 0 }),
    body('advancedPayload').optional(),
  ],
  history: [
    param('id').isString().notEmpty(),
    query('terminalId').optional().isString().trim(),
    query('operation').optional().isString().trim(),
    query('result').optional().isIn(['success', 'failed', 'warning']),
    query('q').optional().isString().trim(),
    query('page').optional().toInt().isInt({ min: 1 }),
    query('pageSize').optional().toInt().isInt({ min: 1, max: 100 }),
  ],
  health: [param('id').isString().notEmpty()],
  logs: [param('id').isString().notEmpty()],
};

export const routingValidators = {
  list: [],
  create: [
    body('name').isString().trim().notEmpty(),
    body('strategy').optional().isIn(['priority', 'weighted', 'round_robin', 'least_response_time', 'least_loaded', 'failover']),
    body('enabled').optional().isBoolean(),
    body('priority').optional().isInt({ min: 0 }),
    body('gatewayIds').optional().isArray(),
    body('backupGatewayId').optional().isString().trim(),
    body('conditions').optional().isArray(),
  ],
  update: [param('ruleId').isString().notEmpty()],
  remove: [param('ruleId').isString().notEmpty()],
};

export const settlementValidators = {
  get: [param('id').isString().notEmpty()],
  update: [param('id').isString().notEmpty(), body('settlementAccount').optional().isString().trim(), body('merchantAccount').optional().isString().trim(), body('settlementDelay').optional().isInt({ min: 0 }), body('feeModel').optional().isIn(['flat', 'percent', 'percent_plus_flat', 'tiered']), body('currency').optional().isString().trim()],
};
