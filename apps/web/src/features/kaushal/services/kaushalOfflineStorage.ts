import {
  KaushalSyncQueueItem,
  KaushalSyncStatus,
  KaushalTaskManifest,
  LocalAttemptRecord,
} from '../types';

const DB_NAME = 'gaonlab_kaushal_db';
const DB_VERSION = 1;

const STORE_MANIFESTS = 'taskManifests';
const STORE_ATTEMPTS = 'attempts';
const STORE_SYNC_QUEUE = 'syncQueue';
const STORE_BLOBS = 'evidenceBlobs';

interface StoredBlobRecord {
  clientAssetId: string;
  blob: Blob;
  updatedAt: string;
}

function openKaushalDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB is unavailable in this browser environment'));
      return;
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;

      if (!db.objectStoreNames.contains(STORE_MANIFESTS)) {
        const manifests = db.createObjectStore(STORE_MANIFESTS, { keyPath: 'id' });
        manifests.createIndex('taskCode', 'taskCode', { unique: true });
      }

      if (!db.objectStoreNames.contains(STORE_ATTEMPTS)) {
        const attempts = db.createObjectStore(STORE_ATTEMPTS, { keyPath: 'clientAttemptId' });
        attempts.createIndex('taskId', 'taskId', { unique: false });
        attempts.createIndex('syncStatus', 'syncStatus', { unique: false });
        attempts.createIndex('updatedAt', 'updatedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_SYNC_QUEUE)) {
        const queue = db.createObjectStore(STORE_SYNC_QUEUE, { keyPath: 'queueId' });
        queue.createIndex('clientAttemptId', 'clientAttemptId', { unique: false });
        queue.createIndex('syncStatus', 'syncStatus', { unique: false });
        queue.createIndex('createdAt', 'createdAt', { unique: false });
      }

      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS, { keyPath: 'clientAssetId' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export function generateClientUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function generateLocalChallengeCode(): string {
  const bytes = new Uint8Array(3);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
}

export async function computeBlobSha256Hex(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic fingerprint when SubtleCrypto is absent on plain HTTP
  const bytes = new Uint8Array(buffer);
  let hash = 2166136261;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i];
    hash = Math.imul(hash, 16777619);
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}-${bytes.length}`;
}

// -----------------------------------------------------------------------------
// Task Manifest Cache
// -----------------------------------------------------------------------------

export async function cacheTaskManifest(manifest: KaushalTaskManifest): Promise<void> {
  try {
    const db = await openKaushalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MANIFESTS, 'readwrite');
      const req = tx.objectStore(STORE_MANIFESTS).put(manifest);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to cache Kaushal task manifest:', err);
  }
}

export async function getCachedTaskManifest(idOrCode: string): Promise<KaushalTaskManifest | null> {
  try {
    const db = await openKaushalDb();
    return await new Promise<KaushalTaskManifest | null>((resolve) => {
      const tx = db.transaction(STORE_MANIFESTS, 'readonly');
      const store = tx.objectStore(STORE_MANIFESTS);
      const req = store.get(idOrCode);
      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as KaushalTaskManifest);
          return;
        }
        const byCodeReq = store.index('taskCode').get(idOrCode);
        byCodeReq.onsuccess = () => resolve((byCodeReq.result as KaushalTaskManifest) ?? null);
        byCodeReq.onerror = () => resolve(null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function getAllCachedTaskManifests(): Promise<KaushalTaskManifest[]> {
  try {
    const db = await openKaushalDb();
    return await new Promise<KaushalTaskManifest[]>((resolve) => {
      const tx = db.transaction(STORE_MANIFESTS, 'readonly');
      const req = tx.objectStore(STORE_MANIFESTS).getAll();
      req.onsuccess = () => resolve((req.result as KaushalTaskManifest[]) || []);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

// -----------------------------------------------------------------------------
// Local Attempt State
// -----------------------------------------------------------------------------

export async function saveLocalAttemptState(attempt: LocalAttemptRecord): Promise<void> {
  try {
    const db = await openKaushalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_ATTEMPTS, 'readwrite');
      const req = tx.objectStore(STORE_ATTEMPTS).put(attempt);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to save Kaushal local attempt state:', err);
  }
}

export async function getLocalAttemptState(clientAttemptId: string): Promise<LocalAttemptRecord | null> {
  try {
    const db = await openKaushalDb();
    return await new Promise<LocalAttemptRecord | null>((resolve) => {
      const tx = db.transaction(STORE_ATTEMPTS, 'readonly');
      const req = tx.objectStore(STORE_ATTEMPTS).get(clientAttemptId);
      req.onsuccess = () => resolve((req.result as LocalAttemptRecord) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function listLocalAttempts(): Promise<LocalAttemptRecord[]> {
  try {
    const db = await openKaushalDb();
    return await new Promise<LocalAttemptRecord[]>((resolve) => {
      const tx = db.transaction(STORE_ATTEMPTS, 'readonly');
      const req = tx.objectStore(STORE_ATTEMPTS).getAll();
      req.onsuccess = () => {
        const list = (req.result as LocalAttemptRecord[]) || [];
        list.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
        resolve(list);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function getLatestLocalAttemptForTask(
  taskId: string,
  accountId?: string
): Promise<LocalAttemptRecord | null> {
  const attempts = await listLocalAttempts();
  const match = attempts.find(
    (a) =>
      (a.taskId === taskId || a.taskCode === taskId) &&
      (!accountId || !a.accountId || a.accountId === accountId) &&
      a.status !== 'CANCELLED'
  );
  return match ?? null;
}

// -----------------------------------------------------------------------------
// Evidence Blob Cache
// -----------------------------------------------------------------------------

export async function saveEvidenceBlob(clientAssetId: string, blob: Blob): Promise<void> {
  try {
    const db = await openKaushalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      const record: StoredBlobRecord = {
        clientAssetId,
        blob,
        updatedAt: new Date().toISOString(),
      };
      const req = tx.objectStore(STORE_BLOBS).put(record);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to save Kaushal evidence blob in IndexedDB:', err);
  }
}

export async function getEvidenceBlob(clientAssetId: string): Promise<Blob | null> {
  try {
    const db = await openKaushalDb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(clientAssetId);
      req.onsuccess = () => {
        const record = req.result as StoredBlobRecord | undefined;
        resolve(record?.blob ?? null);
      };
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

// -----------------------------------------------------------------------------
// Offline Evidence & Attempt Sync Queue
// -----------------------------------------------------------------------------

export async function enqueueSyncItem(item: KaushalSyncQueueItem): Promise<void> {
  try {
    const db = await openKaushalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
      const req = tx.objectStore(STORE_SYNC_QUEUE).put(item);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('Failed to enqueue Kaushal sync item:', err);
  }
}

export async function getQueuedSyncItems(): Promise<KaushalSyncQueueItem[]> {
  try {
    const db = await openKaushalDb();
    return await new Promise<KaushalSyncQueueItem[]>((resolve) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readonly');
      const req = tx.objectStore(STORE_SYNC_QUEUE).getAll();
      req.onsuccess = () => {
        const all = (req.result as KaushalSyncQueueItem[]) || [];
        const pending = all.filter((item) => item.syncStatus !== 'SYNCED');
        pending.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        resolve(pending);
      };
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function markSyncItemStatus(
  queueId: string,
  syncStatus: KaushalSyncStatus,
  lastError?: string
): Promise<void> {
  try {
    const db = await openKaushalDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SYNC_QUEUE, 'readwrite');
      const store = tx.objectStore(STORE_SYNC_QUEUE);
      const getReq = store.get(queueId);
      getReq.onsuccess = () => {
        const existing = getReq.result as KaushalSyncQueueItem | undefined;
        if (!existing) {
          resolve();
          return;
        }
        const updated: KaushalSyncQueueItem = {
          ...existing,
          syncStatus,
          lastError,
          updatedAt: new Date().toISOString(),
        };
        const putReq = store.put(updated);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  } catch (err) {
    console.warn('Failed to update Kaushal sync queue status:', err);
  }
}

export async function getSyncQueueSummary(): Promise<{
  status: KaushalSyncStatus;
  queuedCount: number;
}> {
  const pending = await getQueuedSyncItems();
  if (pending.length > 0) {
    return { status: 'QUEUED', queuedCount: pending.length };
  }
  const attempts = await listLocalAttempts();
  if (attempts.some((a) => a.syncStatus === 'SAVED_LOCALLY')) {
    return { status: 'SAVED_LOCALLY', queuedCount: 0 };
  }
  return { status: 'SYNCED', queuedCount: 0 };
}
