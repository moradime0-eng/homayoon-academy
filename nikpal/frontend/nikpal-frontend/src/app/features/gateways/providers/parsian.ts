import { ProviderDefinition } from './provider-config.models';

// PARSIAN BANK — PEC NewIPG SOAP API
// Auth: PIN (LoginAccount) via SOAP web service
// Sale: NewIPGServices/Sale/SaleService.asmx
// Confirm: NewIPGServices/Confirm/ConfirmService.asmx
// Reverse: NewIPGServices/Reversal/ReversalService.asmx
export const PARSIAN_PROVIDER: ProviderDefinition = {
  code: 'parsian',
  nameKey: 'gateway.providers.parsian',
  authMethod: 'api_key',
  authMethodKey: 'gateway.providers.auth.pin_based',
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

    // ---- Provider Credentials ----
    {
      key: 'pin',
      labelKey: 'gateway.terminal.fields.pin',
      descriptionKey: 'gateway.terminal.help.parsianPin',
      type: 'password',
      section: 'credentials',
      sensitive: true,
      validation: { required: true, maxLength: 128, minLength: 4 }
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