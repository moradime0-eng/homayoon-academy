import { ProviderDefinition } from './provider-config.models';
import { MELLAT_PROVIDER } from './mellat';
import { PARSIAN_PROVIDER } from './parsian';
import { SAMAN_PROVIDER } from './saman';
import { SEP_PROVIDER } from './sep';
import { PASARGAD_PROVIDER } from './pasargad';
import { ASAN_PARDAKHT_PROVIDER } from './asan_pardakht';
import { BEH_PARDAKHT_PROVIDER } from './beh_pardakht';
import { IRAN_KISH_PROVIDER } from './iran_kish';
import { FANAVA_PROVIDER } from './fanava';
import { ZARINPAL_PROVIDER } from './zarinpal';
import { IDPAY_PROVIDER } from './idpay';
import { NEXTPAY_PROVIDER } from './nextpay';
import { PAY_IR_PROVIDER } from './pay_ir';

// ============================================================================
// PROVIDER DEFINITIONS REGISTRY
// ----------------------------------------------------------------------------
// The single source of truth for all provider terminal configurations.
// To add a new provider (Parsian, Saman, Pasargad, SEP, Iran Kish, ZarinPal,
// IDPay, ...): create its definition file and append it here. The dynamic
// terminal form reads from this registry — Angular components are untouched.
// ============================================================================

export const PROVIDER_DEFINITIONS: ProviderDefinition[] = [
  MELLAT_PROVIDER,
  PARSIAN_PROVIDER,
  SAMAN_PROVIDER,
  SEP_PROVIDER,
  PASARGAD_PROVIDER,
  ASAN_PARDAKHT_PROVIDER,
  BEH_PARDAKHT_PROVIDER,
  IRAN_KISH_PROVIDER,
  FANAVA_PROVIDER,
  ZARINPAL_PROVIDER,
  IDPAY_PROVIDER,
  NEXTPAY_PROVIDER,
  PAY_IR_PROVIDER
];

const PROVIDER_MAP: Record<string, ProviderDefinition> = PROVIDER_DEFINITIONS.reduce(
  (acc, def) => {
    acc[def.code] = def;
    return acc;
  },
  {} as Record<string, ProviderDefinition>
);

export function getProviderDefinition(code: string): ProviderDefinition | undefined {
  return PROVIDER_MAP[code];
}

export function listProviderDefinitions(): ProviderDefinition[] {
  return PROVIDER_DEFINITIONS;
}
