// ============================================================================
// PROVIDER CONFIGURATION ARCHITECTURE — DOMAIN MODELS
// ----------------------------------------------------------------------------
// Each payment provider (bank/PSP) declares its terminal configuration as pure
// metadata. Angular renders the terminal form dynamically from this metadata.
// Adding a new provider (Parsian, Saman, Pasargad, ...) requires ONLY creating
// a new ProviderDefinition file — NO Angular component changes.
// ============================================================================

export type ProviderAuthMethod =
  | 'username_password'
  | 'token'
  | 'certificate'
  | 'api_key'
  | 'oauth2';

export type ProviderFieldType =
  | 'text'
  | 'password'
  | 'number'
  | 'select'
  | 'textarea'
  | 'switch'
  | 'json';

export type ProviderSectionKey = 'information' | 'credentials' | 'internal' | 'advanced';

export interface ProviderFieldValidation {
  required?: boolean;
  maxLength?: number;
  minLength?: number;
  min?: number;
  max?: number;
  /** Regex source string (no slashes) used for format validation. */
  pattern?: string;
  patternMessageKey?: string;
}

export interface ProviderCredentialDef {
  /** Stable key stored in the terminal credentials/config object. */
  key: string;
  /** i18n key for the field label. */
  labelKey: string;
  /** i18n key for the help/description text shown under the field. */
  descriptionKey?: string;
  type: ProviderFieldType;
  section: ProviderSectionKey;
  validation?: ProviderFieldValidation;
  /** Options for `select` fields (value + i18n labelKey). */
  options?: { value: string; labelKey: string }[];
  /** Default value applied when creating a new terminal. */
  defaultValue?: unknown;
  /** If true the value is a secret and must never be shown in plain text. */
  sensitive?: boolean;
  /** Marks the field as read-only in the UI (e.g. derived values). */
  readonly?: boolean;
  /** Placeholder i18n key. */
  placeholderKey?: string;
}

export interface ProviderDefinition {
  code: string;
  /** i18n key for the provider display name. */
  nameKey: string;
  authMethod: ProviderAuthMethod;
  /** i18n key describing the authentication method. */
  authMethodKey: string;
  /** Credential/configuration fields, grouped by `section`. */
  fields: ProviderCredentialDef[];
  /** Operations supported by this provider (reuses OperationKind). */
  supportedOperations: string[];
  /** Default values merged into a new terminal draft. */
  defaults: Record<string, unknown>;
}

/** Returns the fields belonging to a given section for a provider. */
export function fieldsForSection(def: ProviderDefinition, section: ProviderSectionKey): ProviderCredentialDef[] {
  return def.fields.filter((f) => f.section === section);
}

/** Builds a default credentials/config object from a provider definition. */
export function defaultValuesFor(def: ProviderDefinition): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of def.fields) {
    if (f.defaultValue !== undefined) out[f.key] = f.defaultValue;
  }
  return { ...def.defaults, ...out };
}

/** Extracts only the fields belonging to a section from a values object. */
export function pickSection(def: ProviderDefinition, section: ProviderSectionKey, values: Record<string, unknown>): Record<string, unknown> {
  const keys = new Set(def.fields.filter((f) => f.section === section).map((f) => f.key));
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(values)) {
    if (keys.has(k)) out[k] = v;
  }
  return out;
}
