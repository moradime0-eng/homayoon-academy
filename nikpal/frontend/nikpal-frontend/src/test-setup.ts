import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { BrowserDynamicTestingModule, platformBrowserDynamicTesting } from '@angular/platform-browser-dynamic/testing';
import '@testing-library/jest-dom';

/**
 * Node.js 25+ ships an experimental built-in `localStorage` global that is
 * DISABLED unless the process is started with `--localstorage-file <path>`.
 * On Node 26 (CI image `node:26-alpine`) `globalThis.localStorage` is therefore
 * defined as a getter that returns `undefined`, which shadows the `localStorage`
 * that jsdom installs — so `localStorage.getItem(...)` in app code throws
 * `TypeError: Cannot read properties of undefined (reading 'getItem')`
 * (the warning "localStorage is not available because --localstorage-file was
 * not provided" is the telltale sign).
 *
 * Install an in-memory Storage implementation whenever the runtime does not
 * provide a working one, so tests behave the same on Node 20/22/26.
 */
function createMemoryStorage(): Storage {
  let store = new Map<string, string>();

  const storage: Storage = {
    get length(): number {
      return store.size;
    },
    clear(): void {
      store = new Map();
    },
    getItem(key: string): string | null {
      return store.has(String(key)) ? (store.get(String(key)) as string) : null;
    },
    key(index: number): string | null {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string): void {
      store.delete(String(key));
    },
    setItem(key: string, value: string): void {
      store.set(String(key), String(value));
    },
  };

  return storage;
}

function isUsableStorage(candidate: unknown): candidate is Storage {
  if (!candidate || typeof candidate !== 'object') {
    return false;
  }
  try {
    const storage = candidate as Storage;
    const probe = '__nikpal_storage_probe__';
    storage.setItem(probe, '1');
    const ok = storage.getItem(probe) === '1';
    storage.removeItem(probe);
    return ok;
  } catch {
    return false;
  }
}

for (const key of ['localStorage', 'sessionStorage'] as const) {
  const current = (globalThis as Record<string, unknown>)[key];
  if (isUsableStorage(current)) {
    continue;
  }

  const fallback = createMemoryStorage();
  Object.defineProperty(globalThis, key, {
    value: fallback,
    configurable: true,
    writable: true,
  });
  if (typeof window !== 'undefined' && (window as unknown) !== (globalThis as unknown)) {
    Object.defineProperty(window, key, {
      value: fallback,
      configurable: true,
      writable: true,
    });
  }
}

// The Angular CLI unit-test builder (ng test) already initializes TestBed from
// its generated init-testbed entry point and flags it with this symbol. Only
// initialize it ourselves when this file is loaded by a bare Vitest run, so the
// same setup file works for both `ng test` and `vitest`.
const CLI_TESTBED_SETUP = Symbol.for('@angular/cli/testbed-setup');
if (!(globalThis as Record<symbol, unknown>)[CLI_TESTBED_SETUP]) {
  (globalThis as Record<symbol, unknown>)[CLI_TESTBED_SETUP] = true;
  TestBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting());
}
