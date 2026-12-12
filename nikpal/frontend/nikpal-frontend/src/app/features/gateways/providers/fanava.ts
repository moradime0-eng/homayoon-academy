import { ProviderDefinition } from './provider-config.models';

// FANAVA — REST API with API Key
export const FANAVA_PROVIDER: ProviderDefinition = {
  code: 'fanava',
  nameKey: 'gateway.providers.fanava',
  authMethod: 'api_key',
  authMethodKey: 'gateway.providers.auth.api_key',
  supportedOperations: [
    'connection_test',
    'purchase',
    'verify',
    'refund',
    'inquiry',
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
      key: 'merchantId',
      labelKey: 'gateway.terminal.fields.merchantId',
      descriptionKey: 'gateway.terminal.help.merchantId',
      type: 'text',
      section: 'information',
      validation: { required: true, maxLength: 128 }
    },

    // ---- Provider Credentials ----
    {
      key: 'apiKey',
      labelKey: 'gateway.terminal.fields.apiKey',
      descriptionKey: 'gateway.terminal.help.apiKey',
      type: 'password',
      section: 'credentials',
      sensitive: true,
      validation: { required: true, maxLength: 256 }
    },
    {
      key: 'apiSecret',
      labelKey: 'gateway.terminal.fields.apiSecret',
      descriptionKey: 'gateway.terminal.help.apiSecret',
      type: 'password',
      section: 'credentials',
      sensitive: true,
      validation: { maxLength: 256 }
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
    }
  ]
};