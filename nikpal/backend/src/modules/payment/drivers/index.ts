import { GatewayDriver } from '../gateway-driver.interface';
import { DummyDriver } from './dummy.driver';
import { MellatDriver, MellatDriverConfig } from './mellat.driver';
import { ParsianDriver, ParsianDriverConfig } from './parsian.driver';
import { SepDriver, SepDriverConfig } from './sep.driver';
import { ZarinPalDriver, ZarinPalDriverConfig } from './zarinpal.driver';

export interface DriverContext {
  providerCode: string;
  environment: 'production' | 'sandbox';
  credentials?: Record<string, any>;
  baseUrl?: string;
}

/**
 * Factory: creates the correct GatewayDriver for the given provider.
 */
export function createDriver(ctx: DriverContext): GatewayDriver {
  console.log(`[DRIVER_FACTORY] createDriver called: providerCode='${ctx.providerCode}', environment='${ctx.environment}'`);
  switch (ctx.providerCode) {
    case 'dummy':
      console.log(`[DRIVER_FACTORY] → DummyDriver`);
      return new DummyDriver(ctx.baseUrl);
    case 'mellat': {
      console.log(`[DRIVER_FACTORY] → MellatDriver`);
      const creds = ctx.credentials ?? {};
      return new MellatDriver({
        terminalId: creds.terminalId ?? '',
        username: creds.username ?? '',
        password: creds.password ?? '',
        environment: ctx.environment,
      });
    }
    case 'parsian': {
      console.log(`[DRIVER_FACTORY] → ParsianDriver`);
      const creds = ctx.credentials ?? {};
      return new ParsianDriver({
        pin: creds.pin ?? creds.merchantId ?? '',
        environment: ctx.environment,
      });
    }
    case 'sep': {
      console.log(`[DRIVER_FACTORY] → SepDriver`);
      const creds = ctx.credentials ?? {};
      return new SepDriver({
        terminalId: creds.terminalId ?? '',
        merchantId: creds.merchantId ?? '',
        environment: ctx.environment,
      });
    }
    case 'zarinpal': {
      console.log(`[DRIVER_FACTORY] → ZarinPalDriver`);
      const creds = ctx.credentials ?? {};
      return new ZarinPalDriver({
        merchantId: creds.merchantId ?? '',
        environment: ctx.environment,
      });
    }
    default:
      console.log(`[DRIVER_FACTORY] → DummyDriver (default, unknown providerCode='${ctx.providerCode}')`);
      return new DummyDriver(ctx.baseUrl);
  }
}

export { GatewayDriver } from '../gateway-driver.interface';
export { DummyDriver } from './dummy.driver';
export { MellatDriver } from './mellat.driver';
export { ParsianDriver } from './parsian.driver';
export { SepDriver } from './sep.driver';
export { ZarinPalDriver } from './zarinpal.driver';
