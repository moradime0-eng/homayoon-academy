import { ProviderDefinition } from './provider-config.models';

// BEH PARDAKHT MELLAT — Terminal + Username + Password
export const BEH_PARDAKHT_PROVIDER: ProviderDefinition = {
  code: 'beh_pardakht',
  nameKey: 'gateway.providers.beh_pardakht',
  authMethod: 'username_password',
  authMethodKey: 'gateway.providers.auth.username_password',
  supportedOperations: [
    'connection_test',
    'purchase',
    'verify',
    'reverse',
    'refund',
    'inquiry',
    'settlement_inquiry',
    'health_check'
  ],
  defaults: {
    environment: 'production',
    status: 'active'
  },
  fields: [
    // ---- Provider Information ----
    {
      key: 'terminalName',
      labelKey: 'gateway.terminal.fields.terminalName',
      descriptionKey: 'gateway.terminal.help.terminalName',
      type: 'text',
      section: 'information',
      validation: { required: true, maxLength: 120 }
    },
    {
      key: 'terminalId',
      labelKey: 'gateway.terminal.fields.terminalId',
      descriptionKey: 'gateway.terminal.help.terminalId',
      type: 'text',
      section: 'information',
      validation: { required: true, maxLength: 64, pattern: '^[0-9]+$', patternMessageKey: 'gateway.terminal.validation.numeric' }
    },

    // ---- Provider Credentials ----
    {
      key: 'username',
      labelKey: 'gateway.terminal.fields.username',
      descriptionKey: 'gateway.terminal.help.username',
      type: 'text',
      section: 'credentials',
      validation: { required: true, maxLength: 64 }
    },
    {
      key: 'password',
      labelKey: 'gateway.terminal.fields.password',
      descriptionKey: 'gateway.terminal.help.password',
      type: 'password',
      section: 'credentials',
      sensitive: true,
      validation: { required: true, maxLength: 128, minLength: 6 }
    },
    {
      key: 'environment',
      labelKey: 'gateway.terminal.fields.environment',
      descriptionKey: 'gateway.terminal.help.environment',
      type: 'select',
      section: 'credentials',
      defaultValue: 'production',
      options: [
        { value: 'production', labelKey: 'gateway.environment.production' },
        { value: 'sandbox', labelKey: 'gateway.environment.sandbox' }
      ]
    },

    // ---- Internal Settings ----
    {
      key: 'status',
      labelKey: 'gateway.terminal.fields.status',
      descriptionKey: 'gateway.terminal.help.status',
      type: 'select',
      section: 'internal',
      defaultValue: 'active',
      options: [
        { value: 'active', labelKey: 'gateway.terminals.statusActive' },
        { value: 'inactive', labelKey: 'gateway.terminals.statusInactive' },
        { value: 'suspended', labelKey: 'gateway.terminals.statusSuspended' },
        { value: 'pending', labelKey: 'gateway.terminals.statusPending' }
      ]
    },
    {
      key: 'priority',
      labelKey: 'gateway.terminal.fields.priority',
      descriptionKey: 'gateway.terminal.help.priority',
      type: 'number',
      section: 'internal',
      defaultValue: 1,
      validation: { min: 0, max: 9999 }
    },
    {
      key: 'weight',
      labelKey: 'gateway.terminal.fields.weight',
      descriptionKey: 'gateway.terminal.help.weight',
      type: 'number',
      section: 'internal',
      defaultValue: 1,
      validation: { min: 0, max: 9999 }
    },
    {
      key: 'dailyLimit',
      labelKey: 'gateway.terminal.fields.dailyLimit',
      descriptionKey: 'gateway.terminal.help.dailyLimit',
      type: 'number',
      section: 'internal',
      defaultValue: 0,
      validation: { min: 0 }
    },

    // ---- Advanced ----
    {
      key: 'acceptorId',
      labelKey: 'gateway.terminal.fields.acceptorId',
      descriptionKey: 'gateway.terminal.help.acceptorId',
      type: 'text',
      section: 'advanced',
      validation: { maxLength: 64 }
    },
    {
      key: 'merchantId',
      labelKey: 'gateway.terminal.fields.merchantId',
      descriptionKey: 'gateway.terminal.help.merchantId',
      type: 'text',
      section: 'advanced',
      validation: { maxLength: 64 }
    }
  ]
};