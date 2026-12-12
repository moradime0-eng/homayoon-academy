import { Injectable } from '@angular/core';

export interface AppRuntimeConfig {
  apiBaseUrl: string;
}

@Injectable({ providedIn: 'root' })
export class AppConfigService {
  private cfg: AppRuntimeConfig = { apiBaseUrl: '/api' };
  load(): Promise<void> {
    // Placeholder for future remote config fetch
    return Promise.resolve();
  }
  get config(): AppRuntimeConfig { return this.cfg; }
}
