import { defaultSettings, validateSettings, type SceneSettings } from './model';

const SETTINGS_KEY = 'noel-atelier.settings.v1';
const DB_NAME = 'noel-atelier-photos';
const STORE = 'photos';

export interface StoredPhoto { id: string; name: string; blob: Blob }

export function loadSettings(): SceneSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? validateSettings(JSON.parse(raw)) : defaultSettings();
  } catch {
    return defaultSettings();
  }
}
export function saveSettings(settings: SceneSettings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* Private browsing may disable storage. */ }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function transaction<T>(operation: (store: IDBObjectStore) => IDBRequest<T>, mode: IDBTransactionMode): Promise<T> {
  const db = await openDatabase();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const request = operation(tx.objectStore(STORE));
    tx.oncomplete = () => { db.close(); resolve(request.result); };
    tx.onerror = () => { db.close(); reject(tx.error); };
    tx.onabort = () => { db.close(); reject(tx.error); };
  });
}
export const readPhotos = () => transaction(store => store.getAll() as IDBRequest<StoredPhoto[]>, 'readonly');
export const writePhoto = (photo: StoredPhoto) => transaction(store => store.put(photo), 'readwrite');
export const deletePhoto = (id: string) => transaction(store => store.delete(id), 'readwrite');

export async function preparePhoto(file: File): Promise<StoredPhoto> {
  if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(file.type)) throw new Error('type');
  if (file.size > 20 * 1024 * 1024) throw new Error('size');
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(
      value => value ? resolve(value) : reject(new Error('decode')), 'image/jpeg', .88,
    ));
    return { id: `photo-${crypto.randomUUID()}`, name: file.name.slice(0, 100), blob };
  } finally {
    bitmap.close();
  }
}
