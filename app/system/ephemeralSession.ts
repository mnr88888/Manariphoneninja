/**
 * The simulator is intentionally ephemeral: every visitor gets an isolated,
 * in-memory session. Browser storage APIs are backed by this map for the
 * lifetime of the current page only, so reload/close starts from clean seeds.
 */
const memory = new Map<string, string>();
let installed = false;

export function installEphemeralSession(): void {
  if (installed || typeof window === 'undefined') return;
  installed = true;

  // Remove data created by older versions before replacing the storage methods.
  try { Storage.prototype.clear.call(window.localStorage); } catch { /* unavailable */ }
  try { Storage.prototype.clear.call(window.sessionStorage); } catch { /* unavailable */ }
  try { indexedDB.deleteDatabase('iphone-simulator-photos'); } catch { /* unavailable */ }

  const local = window.localStorage;
  const session = window.sessionStorage;
  const bucket = (storage: Storage) => storage === session ? 'session:' : 'local:';

  Storage.prototype.getItem = function (key: string): string | null {
    return memory.get(bucket(this) + key) ?? null;
  };
  Storage.prototype.setItem = function (key: string, value: string): void {
    memory.set(bucket(this) + key, String(value));
  };
  Storage.prototype.removeItem = function (key: string): void {
    memory.delete(bucket(this) + key);
  };
  Storage.prototype.clear = function (): void {
    const prefix = bucket(this);
    Array.from(memory.keys()).forEach((key) => {
      if (key.startsWith(prefix)) memory.delete(key);
    });
  };
}
