import { ProviderDefinition } from './provider-config.models';

// PASARGAD BANK — RSA certificate-based authentication
export const PASARGAD_PROVIDER: ProviderDefinition = {
  code: 'pasargad',
  nameKey: 'gateway.providers.pasargad',
  authMethod: 'certificate',
  authMethodKey: 'gateway.providers.auth.certificate',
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
      key: 'terminalCode',
      labelKey: 'gateway.terminal.fields.terminalCode',
      descriptionKey: 'gateway.terminal.help.terminalCode',
      type: 'text',
      section: 'information',
      validation: { required: true, maxLength: 64, pattern: '^[0-9]+$', patternMessageKey: 'gateway.terminal.validation.numeric' }
    },
    {
      key: 'merchantCode',
      labelKey: 'gateway.terminal.fields.merchantCode',
      descriptionKey: 'gateway.terminal.help.merchantCode',
      type: 'text',
      section: 'information',
      validation: { required: true, maxLength: 64, pattern: '^[0-9]+$', patternMessageKey: 'gateway.terminal.validation.numeric' }
    },

    // ---- Provider Credentials (RSA Certificate) ----
    {
      key: 'privateKey',
      labelKey: 'gateway.terminal.fields.privateKey',
      descriptionKey: 'gateway.terminal.help.privateKey',
      type: 'textarea',
      section: 'credentials',
      sensitive: true,
      validation: { required: true }
    },
    {
      key: 'certificate',
      labelKey: 'gateway.terminal.fields.certificate',
      descriptionKey: 'gateway.terminal.help.certificate',
      type: 'textarea',
      section: 'credentials',
      sensitive: true,
      validation: { required: true }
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
    }
  ]
};