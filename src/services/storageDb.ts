import { buildSeedWorkspace } from '../data/seedData';
import type { StorageItem } from '../types/storage';
import { formatBytes } from '../utils/format';

const DB_NAME = 'vaultline_storage_db';
const DB_VERSION = 2;
const STORE_ITEMS = 'items';
const STORE_BLOBS = 'blobs';
const STORE_CHUNKS = 'chunks';
const STORE_META = 'meta';

/** 4 MB per chunk keeps memory low and reports smooth real-time progress for large videos/files. */
export const CHUNK_SIZE_BYTES = 4 * 1024 * 1024;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_ITEMS)) {
        db.createObjectStore(STORE_ITEMS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_CHUNKS)) {
        db.createObjectStore(STORE_CHUNKS);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Unable to open browser storage'));
  });
  return dbPromise;
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

function chunkKey(itemId: string, index: number): string {
  return `${itemId}:${index}`;
}

export async function estimateAvailableStorage(): Promise<{
  available: number | null;
  quota: number | null;
  usage: number | null;
}> {
  if (typeof navigator === 'undefined' || !navigator.storage?.estimate) {
    return { available: null, quota: null, usage: null };
  }
  try {
    const est = await navigator.storage.estimate();
    const quota = typeof est.quota === 'number' ? est.quota : null;
    const usage = typeof est.usage === 'number' ? est.usage : null;
    const available = quota !== null && usage !== null ? Math.max(0, quota - usage) : null;
    return { available, quota, usage };
  } catch {
    return { available: null, quota: null, usage: null };
  }
}

export function friendlyStorageError(err: unknown, fileSize?: number): string {
  const message = err instanceof Error ? err.message : String(err ?? '');
  const name = err instanceof Error ? err.name : '';

  if (name === 'AbortError' || message.toLowerCase().includes('cancel')) {
    return 'Upload canceled';
  }
  if (
    name === 'QuotaExceededError' ||
    message.toLowerCase().includes('quota') ||
    message.toLowerCase().includes('space')
  ) {
    return fileSize
      ? `Not enough free device/browser space for ${formatBytes(fileSize)}`
      : 'Not enough free device/browser storage space';
  }
  return message || 'Storage write failed';
}

export async function initializeWorkspace(): Promise<StorageItem[]> {
  const db = await openDb();
  const metaTx = db.transaction(STORE_META, 'readonly');
  const seeded = await reqToPromise<boolean | undefined>(metaTx.objectStore(STORE_META).get('seeded'));

  if (!seeded) {
    const seed = buildSeedWorkspace();
    const tx = db.transaction([STORE_ITEMS, STORE_BLOBS, STORE_META], 'readwrite');
    const itemStore = tx.objectStore(STORE_ITEMS);
    const blobStore = tx.objectStore(STORE_BLOBS);
    const metaWrite = tx.objectStore(STORE_META);

    for (const item of seed.items) {
      itemStore.put(item);
    }
    for (const entry of seed.blobs) {
      blobStore.put(entry.blob, entry.id);
    }
    metaWrite.put(true, 'seeded');
    await txDone(tx);
    return seed.items;
  }

  return loadAllItems();
}

export async function loadAllItems(): Promise<StorageItem[]> {
  const db = await openDb();
  const tx = db.transaction(STORE_ITEMS, 'readonly');
  const items = await reqToPromise<StorageItem[]>(tx.objectStore(STORE_ITEMS).getAll());
  return items ?? [];
}

export async function saveItem(item: StorageItem): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  tx.objectStore(STORE_ITEMS).put(item);
  await txDone(tx);
}

export async function saveItems(items: StorageItem[]): Promise<void> {
  if (items.length === 0) return;
  const db = await openDb();
  const tx = db.transaction(STORE_ITEMS, 'readwrite');
  const store = tx.objectStore(STORE_ITEMS);
  for (const item of items) {
    store.put(item);
  }
  await txDone(tx);
}

export async function saveBlob(id: string, blob: Blob): Promise<void> {
  const db = await openDb();
  const tx = db.transaction(STORE_BLOBS, 'readwrite');
  tx.objectStore(STORE_BLOBS).put(blob, id);
  await txDone(tx);
}

export async function deleteChunksForItem(itemId: string, chunkCount: number): Promise<void> {
  if (chunkCount <= 0) return;
  const db = await openDb();
  const tx = db.transaction(STORE_CHUNKS, 'readwrite');
  const store = tx.objectStore(STORE_CHUNKS);
  for (let i = 0; i < chunkCount; i += 1) {
    store.delete(chunkKey(itemId, i));
  }
  await txDone(tx);
}

/**
 * Streams a Blob/File into IndexedDB in 4 MB chunks with real byte progress and cancellation support.
 * Prevents single-record RAM/IndexedDB stalls when uploading large videos or archives.
 */
export async function saveItemWithBlobChunked(
  item: StorageItem,
  file: Blob,
  options?: {
    onProgress?: (progress: number, bytesLoaded: number) => void;
    signal?: AbortSignal;
  },
): Promise<StorageItem> {
  const onProgress = options?.onProgress;
  const signal = options?.signal;

  if (signal?.aborted) {
    throw new DOMException('Upload canceled', 'AbortError');
  }

  // Pre-check actual browser/device free space so huge files fail fast with an honest message
  const est = await estimateAvailableStorage();
  if (est.available !== null && file.size > est.available) {
    throw new Error(
      `Not enough free device space (${formatBytes(file.size)} needed, ${formatBytes(est.available)} available)`,
    );
  }

  // Small files <= 4 MB go straight into the blobs store for instant access
  if (file.size <= CHUNK_SIZE_BYTES) {
    const buffer = await file.arrayBuffer();
    if (signal?.aborted) {
      throw new DOMException('Upload canceled', 'AbortError');
    }
    const stored: StorageItem = {
      ...item,
      hasBlob: true,
      isChunked: false,
      chunkCount: undefined,
      chunkSize: undefined,
    };
    const db = await openDb();
    const tx = db.transaction([STORE_ITEMS, STORE_BLOBS], 'readwrite');
    tx.objectStore(STORE_ITEMS).put(stored);
    tx.objectStore(STORE_BLOBS).put(new Blob([buffer], { type: file.type || item.mimeType }), item.id);
    await txDone(tx);
    onProgress?.(100, file.size);
    return stored;
  }

  const db = await openDb();
  const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
  let writtenChunks = 0;
  let bytesLoaded = 0;

  try {
    for (let i = 0; i < totalChunks; i += 1) {
      if (signal?.aborted) {
        throw new DOMException('Upload canceled', 'AbortError');
      }
      const start = i * CHUNK_SIZE_BYTES;
      const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
      const sliceBuffer = await file.slice(start, end).arrayBuffer();

      if (signal?.aborted) {
        throw new DOMException('Upload canceled', 'AbortError');
      }

      // One small transaction per chunk keeps RAM usage bounded to ~4 MB
      const tx = db.transaction(STORE_CHUNKS, 'readwrite');
      tx.objectStore(STORE_CHUNKS).put(sliceBuffer, chunkKey(item.id, i));
      await txDone(tx);

      writtenChunks += 1;
      bytesLoaded = end;
      const pct = Math.min(99, Math.round((bytesLoaded / file.size) * 100));
      onProgress?.(pct, bytesLoaded);
    }

    const stored: StorageItem = {
      ...item,
      hasBlob: true,
      isChunked: true,
      chunkCount: totalChunks,
      chunkSize: CHUNK_SIZE_BYTES,
    };
    await saveItem(stored);
    onProgress?.(100, file.size);
    return stored;
  } catch (err) {
    // Clean up any partial chunks so failed/canceled uploads don't waste space
    if (writtenChunks > 0) {
      await deleteChunksForItem(item.id, writtenChunks).catch(() => {});
    }
    throw err;
  }
}

export async function getBlob(id: string): Promise<Blob | undefined> {
  const db = await openDb();
  const metaTx = db.transaction(STORE_ITEMS, 'readonly');
  const item = await reqToPromise<StorageItem | undefined>(metaTx.objectStore(STORE_ITEMS).get(id));

  if (item?.isChunked && item.chunkCount && item.chunkCount > 0) {
    const parts: BlobPart[] = [];
    for (let i = 0; i < item.chunkCount; i += 1) {
      const tx = db.transaction(STORE_CHUNKS, 'readonly');
      const chunk = await reqToPromise<ArrayBuffer | Blob | undefined>(
        tx.objectStore(STORE_CHUNKS).get(chunkKey(id, i)),
      );
      if (!chunk) {
        throw new Error('File data is incomplete or corrupted');
      }
      parts.push(chunk);
    }
    return new Blob(parts, { type: item.mimeType || 'application/octet-stream' });
  }

  const tx = db.transaction(STORE_BLOBS, 'readonly');
  return reqToPromise<Blob | undefined>(tx.objectStore(STORE_BLOBS).get(id));
}

export async function saveItemWithBlob(item: StorageItem, blob: Blob): Promise<void> {
  await saveItemWithBlobChunked(item, blob);
}

export async function deleteItemsPermanently(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openDb();

  // First check which items are chunked so we remove all their chunks too
  const readTx = db.transaction(STORE_ITEMS, 'readonly');
  const itemStoreRead = readTx.objectStore(STORE_ITEMS);
  const chunkDeletes: Array<{ id: string; count: number }> = [];
  for (const id of ids) {
    const item = await reqToPromise<StorageItem | undefined>(itemStoreRead.get(id));
    if (item?.isChunked && item.chunkCount && item.chunkCount > 0) {
      chunkDeletes.push({ id, count: item.chunkCount });
    }
  }

  const tx = db.transaction([STORE_ITEMS, STORE_BLOBS, STORE_CHUNKS], 'readwrite');
  const itemStore = tx.objectStore(STORE_ITEMS);
  const blobStore = tx.objectStore(STORE_BLOBS);
  const chunkStore = tx.objectStore(STORE_CHUNKS);
  for (const id of ids) {
    itemStore.delete(id);
    blobStore.delete(id);
  }
  for (const entry of chunkDeletes) {
    for (let i = 0; i < entry.count; i += 1) {
      chunkStore.delete(chunkKey(entry.id, i));
    }
  }
  await txDone(tx);
}

export async function resetWorkspace(): Promise<StorageItem[]> {
  const db = await openDb();
  const clearTx = db.transaction([STORE_ITEMS, STORE_BLOBS, STORE_CHUNKS, STORE_META], 'readwrite');
  clearTx.objectStore(STORE_ITEMS).clear();
  clearTx.objectStore(STORE_BLOBS).clear();
  clearTx.objectStore(STORE_CHUNKS).clear();
  clearTx.objectStore(STORE_META).clear();
  await txDone(clearTx);
  return initializeWorkspace();
}

export async function readImageDimensions(file: Blob): Promise<{ width?: number; height?: number }> {
  // Skip decoding very large images (> 50 MB) to avoid stalling upload start
  if (file.size > 50 * 1024 * 1024) return {};
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({});
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export function buildManifestJson(items: StorageItem[]): string {
  const summary = {
    app: 'Vaultline',
    exportedAt: new Date().toISOString(),
    totalItems: items.length,
    totalBytes: items.reduce((acc, item) => acc + (item.kind === 'file' ? item.size : 0), 0),
    items: items.map((item) => ({
      id: item.id,
      name: item.name,
      kind: item.kind,
      parentId: item.parentId,
      category: item.category,
      mimeType: item.mimeType,
      size: item.size,
      isChunked: Boolean(item.isChunked),
      starred: item.starred,
      trashed: item.trashed,
      tags: item.tags,
      description: item.description,
      updatedAt: new Date(item.updatedAt).toISOString(),
    })),
  };
  return JSON.stringify(summary, null, 2);
}
