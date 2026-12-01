import type { NiloAppState } from '../types/nilo';

const DB_NAME = 'nilo-financial-state';
let connection: Promise<IDBDatabase> | undefined;
function open(): Promise<IDBDatabase> {
  if (!connection) connection = new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('accounts');
    request.onsuccess = () => {
      request.result.onversionchange = () => { request.result.close(); connection = undefined; };
      resolve(request.result);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('IndexedDB bloqueado'));
  }).catch(err => { connection = undefined; throw err; });
  return connection;
}
export async function readIndexedState(uid: string): Promise<NiloAppState | undefined> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const request = db.transaction('accounts', 'readonly').objectStore('accounts').get(uid);
    request.onsuccess = () => resolve(request.result as NiloAppState | undefined);
    request.onerror = () => reject(request.error);
  });
}
async function mutate(uid: string, state?: NiloAppState): Promise<void> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('accounts', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = tx.onerror = () => reject(tx.error);
    if (state === undefined) tx.objectStore('accounts').delete(uid);
    else tx.objectStore('accounts').put(state, uid);
  });
}
export const writeIndexedState = (uid: string, state: NiloAppState) => mutate(uid, state);
export const deleteIndexedState = (uid: string) => mutate(uid);
