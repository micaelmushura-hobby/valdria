/**
 * Armazenamento chave-valor usado pelo SaveManager. No navegador é IndexedDB
 * (idb-keyval); nos testes, memória.
 */
import { createStore, del, get, set } from 'idb-keyval';

export interface KeyValueStore {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  del(key: string): Promise<void>;
}

/**
 * Um banco por store: o createStore do idb-keyval abre o banco na versão 1 com
 * um único object store, então dois stores no mesmo banco não funcionam.
 */
export function idbStore(dbName: string): KeyValueStore {
  const store = createStore(dbName, 'kv');
  return {
    get: (key) => get(key, store),
    set: (key, value) => set(key, value, store),
    del: (key) => del(key, store),
  };
}

export function memoryStore(): KeyValueStore & { data: Map<string, unknown> } {
  const data = new Map<string, unknown>();
  return {
    data,
    get: (key) => Promise.resolve(structuredClone(data.get(key))),
    set: (key, value) => {
      data.set(key, structuredClone(value));
      return Promise.resolve();
    },
    del: (key) => {
      data.delete(key);
      return Promise.resolve();
    },
  };
}
