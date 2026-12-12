// ============================================================================
// PROVIDER OPERATIONS REGISTRY
// ----------------------------------------------------------------------------
// Maps provider codes to their operations service implementations.
// To add a new provider: create its service implementing ProviderOperationsService
// and register it here. The operations controller/service dispatch automatically.
// ============================================================================

import { ProviderOperationsService } from './provider-operations.interface';
import { mellatService } from './mellat.service';
import { parsianService } from './parsian.service';
import { zarinpalService } from './zarinpal.service';
import { samanService } from './saman.service';
import { sepService } from './sep.service';
import { pasargadService } from './pasargad.service';
import { asanPardakhtService } from './asan-pardakht.service';
import { behPardakhtService } from './beh-pardakht.service';
import { iranKishService } from './iran-kish.service';
import { fanavaService } from './fanava.service';
import { idpayService } from './idpay.service';
import { nextpayService } from './nextpay.service';
import { payIrService } from './pay-ir.service';

const registry = new Map<string, ProviderOperationsService>();

function register(service: ProviderOperationsService): void {
  registry.set(service.providerCode, service);
}

// Register all providers
register(mellatService);
register(parsianService);
register(zarinpalService);
register(samanService);
register(sepService);
register(pasargadService);
register(asanPardakhtService);
register(behPardakhtService);
register(iranKishService);
register(fanavaService);
register(idpayService);
register(nextpayService);
register(payIrService);

export function getProviderOperations(providerCode: string): ProviderOperationsService | undefined {
  return registry.get(providerCode);
}

export function isProviderSupported(providerCode: string): boolean {
  return registry.has(providerCode);
}

export function getSupportedOperations(providerCode: string): string[] {
  const service = registry.get(providerCode);
  return service?.supportedOperations ?? [];
}