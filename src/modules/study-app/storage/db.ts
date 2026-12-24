import {
  type IAppSettings,
  type IFocusSessionRecord,
  type IScheduleTask,
  type ITimerState,
} from '../types/domain';
import { sanitizeSettings } from './backup';

export const DB_NAME = 'thermometer-db';
export const DB_VERSION = 1;

const STORE_SESSIONS = 'sessions';
const STORE_TASKS = 'tasks';
const STORE_KV = 'kv';

export const KV_KEYS = {
  activeTimer: 'activeTimer',
  savedFocusTimer: 'savedFocusTimer',
  activeBreakTimer: 'activeBreakTimer',
  settings: 'settings',
  recordedSessionIds: 'recordedSessionIds',
} as const;

export type PersistenceBackend = 'indexeddb' | 'memory';

interface IMemorySnapshot {
  sessions: Map<string, IFocusSessionRecord>;
  tasks: Map<string, IScheduleTask>;
  kv: Map<string, unknown>;
}

const memoryFallback: IMemorySnapshot = {
  sessions: new Map(),
  tasks: new Map(),
  kv: new Map(),
};

let dbPromise: Promise<IDBDatabase | null> | null = null;
let activeBackend: PersistenceBackend = 'indexeddb';

function cloneValue<T>(value: T): T {
  if (typeof structuredClone === 'function') {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

function hasIndexedDb(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined' && window.indexedDB !== null;
  } catch {
    return false;
  }
}

function runMigrations(db: IDBDatabase, oldVersion: number): void {
  if (oldVersion < 1) {
    if (!db.objectStoreNames.contains(STORE_SESSIONS)) {
      const sessions = db.createObjectStore(STORE_SESSIONS, { keyPath: 'id' });
      sessions.createIndex('startedAtMs', 'startedAtMs', { unique: false });
      sessions.createIndex('subject', 'subject', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_TASKS)) {
      const tasks = db.createObjectStore(STORE_TASKS, { keyPath: 'id' });
      tasks.createIndex('date', 'date', { unique: false });
    }
    if (!db.objectStoreNames.contains(STORE_KV)) {
      db.createObjectStore(STORE_KV, { keyPath: 'key' });
    }
  }
}

async function openDb(): Promise<IDBDatabase | null> {
  if (!hasIndexedDb()) {
    activeBackend = 'memory';
    return null;
  }

  if (!dbPromise) {
    dbPromise = new Promise<IDBDatabase | null>((resolve) => {
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);

        request.onupgradeneeded = (event) => {
          const tx = request.transaction;
          if (tx) {
            tx.onerror = () => {
              dbPromise = null;
              activeBackend = 'memory';
            };
            tx.onabort = () => {
              dbPromise = null;
              activeBackend = 'memory';
            };
          }
          runMigrations(request.result, event.oldVersion);
        };

        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => {
            db.close();
            dbPromise = null;
          };
          activeBackend = 'indexeddb';
          resolve(db);
        };

        request.onerror = () => {
          dbPromise = null;
          activeBackend = 'memory';
          resolve(null);
        };

        request.onblocked = () => {
          // Do not permanently poison dbPromise on a transient multi-tab block
          dbPromise = null;
          activeBackend = 'memory';
          resolve(null);
        };
      } catch {
        dbPromise = null;
        activeBackend = 'memory';
        resolve(null);
      }
    });
  }

  return dbPromise;
}

function promisifyRequest<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function waitForTx(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

export function getPersistenceBackend(): PersistenceBackend {
  return activeBackend;
}

export async function getKv<T>(key: string): Promise<T | null> {
  const db = await openDb();
  if (!db) {
    return memoryFallback.kv.has(key) ? cloneValue(memoryFallback.kv.get(key) as T) : null;
  }
  const tx = db.transaction(STORE_KV, 'readonly');
  const record = (await promisifyRequest(
    tx.objectStore(STORE_KV).get(key),
  )) as { key: string; value: T } | undefined;
  return record ? record.value : null;
}

export async function setKv<T>(key: string, value: T): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.kv.set(key, cloneValue(value));
    return;
  }
  const tx = db.transaction(STORE_KV, 'readwrite');
  tx.objectStore(STORE_KV).put({ key, value });
  await waitForTx(tx);
}

export async function deleteKv(key: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.kv.delete(key);
    return;
  }
  const tx = db.transaction(STORE_KV, 'readwrite');
  tx.objectStore(STORE_KV).delete(key);
  await waitForTx(tx);
}

export async function getAllSessions(): Promise<IFocusSessionRecord[]> {
  const db = await openDb();
  const list = db
    ? ((await promisifyRequest(
        db.transaction(STORE_SESSIONS, 'readonly').objectStore(STORE_SESSIONS).getAll(),
      )) as IFocusSessionRecord[])
    : Array.from(memoryFallback.sessions.values()).map(cloneValue);

  return list.sort((a, b) => b.startedAtMs - a.startedAtMs);
}

export async function putSession(session: IFocusSessionRecord): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.sessions.set(session.id, cloneValue(session));
    return;
  }
  const tx = db.transaction(STORE_SESSIONS, 'readwrite');
  tx.objectStore(STORE_SESSIONS).put(session);
  await waitForTx(tx);
}

export async function putSessionsBatch(sessions: IFocusSessionRecord[]): Promise<void> {
  if (sessions.length === 0) return;
  const db = await openDb();
  if (!db) {
    for (const session of sessions) {
      memoryFallback.sessions.set(session.id, cloneValue(session));
    }
    return;
  }
  const tx = db.transaction(STORE_SESSIONS, 'readwrite');
  const store = tx.objectStore(STORE_SESSIONS);
  for (const session of sessions) {
    store.put(session);
  }
  await waitForTx(tx);
}

export async function deleteSession(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.sessions.delete(id);
    return;
  }
  const tx = db.transaction(STORE_SESSIONS, 'readwrite');
  tx.objectStore(STORE_SESSIONS).delete(id);
  await waitForTx(tx);
}

export async function getAllTasks(): Promise<IScheduleTask[]> {
  const db = await openDb();
  const list = db
    ? ((await promisifyRequest(
        db.transaction(STORE_TASKS, 'readonly').objectStore(STORE_TASKS).getAll(),
      )) as IScheduleTask[])
    : Array.from(memoryFallback.tasks.values()).map(cloneValue);

  return list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
}

export async function putTask(task: IScheduleTask): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.tasks.set(task.id, cloneValue(task));
    return;
  }
  const tx = db.transaction(STORE_TASKS, 'readwrite');
  tx.objectStore(STORE_TASKS).put(task);
  await waitForTx(tx);
}

export async function putTasksBatch(tasks: IScheduleTask[]): Promise<void> {
  if (tasks.length === 0) return;
  const db = await openDb();
  if (!db) {
    for (const task of tasks) {
      memoryFallback.tasks.set(task.id, cloneValue(task));
    }
    return;
  }
  const tx = db.transaction(STORE_TASKS, 'readwrite');
  const store = tx.objectStore(STORE_TASKS);
  for (const task of tasks) {
    store.put(task);
  }
  await waitForTx(tx);
}

export async function deleteTask(id: string): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.tasks.delete(id);
    return;
  }
  const tx = db.transaction(STORE_TASKS, 'readwrite');
  tx.objectStore(STORE_TASKS).delete(id);
  await waitForTx(tx);
}

export async function replaceAllData(params: {
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
  recordedSessionIds?: string[];
}): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.sessions.clear();
    memoryFallback.tasks.clear();
    for (const s of params.sessions) memoryFallback.sessions.set(s.id, cloneValue(s));
    for (const t of params.tasks) memoryFallback.tasks.set(t.id, cloneValue(t));
    memoryFallback.kv.set(KV_KEYS.settings, cloneValue(params.settings));
    if (params.recordedSessionIds) {
      memoryFallback.kv.set(KV_KEYS.recordedSessionIds, cloneValue(params.recordedSessionIds));
    }
    return;
  }

  const tx = db.transaction([STORE_SESSIONS, STORE_TASKS, STORE_KV], 'readwrite');
  const sStore = tx.objectStore(STORE_SESSIONS);
  const tStore = tx.objectStore(STORE_TASKS);
  const kvStore = tx.objectStore(STORE_KV);

  sStore.clear();
  tStore.clear();

  for (const s of params.sessions) sStore.put(s);
  for (const t of params.tasks) tStore.put(t);
  kvStore.put({ key: KV_KEYS.settings, value: params.settings });
  if (params.recordedSessionIds) {
    kvStore.put({ key: KV_KEYS.recordedSessionIds, value: params.recordedSessionIds });
  }

  await waitForTx(tx);
}

export async function clearAllData(): Promise<void> {
  const db = await openDb();
  if (!db) {
    memoryFallback.sessions.clear();
    memoryFallback.tasks.clear();
    memoryFallback.kv.clear();
    return;
  }

  const tx = db.transaction([STORE_SESSIONS, STORE_TASKS, STORE_KV], 'readwrite');
  tx.objectStore(STORE_SESSIONS).clear();
  tx.objectStore(STORE_TASKS).clear();
  tx.objectStore(STORE_KV).clear();
  await waitForTx(tx);
}

export async function loadInitialStoreState(): Promise<{
  sessions: IFocusSessionRecord[];
  tasks: IScheduleTask[];
  settings: IAppSettings;
  activeTimer: ITimerState | null;
  savedFocusTimer: ITimerState | null;
  activeBreakTimer: ITimerState | null;
  recordedSessionIds: string[];
  backend: PersistenceBackend;
}> {
  const [sessions, tasks, storedSettings, activeTimer, savedFocusTimer, activeBreakTimer, recordedIds] =
    await Promise.all([
      getAllSessions(),
      getAllTasks(),
      getKv<Partial<IAppSettings>>(KV_KEYS.settings),
      getKv<ITimerState>(KV_KEYS.activeTimer),
      getKv<ITimerState>(KV_KEYS.savedFocusTimer),
      getKv<ITimerState>(KV_KEYS.activeBreakTimer),
      getKv<string[]>(KV_KEYS.recordedSessionIds),
    ]);

  return {
    sessions,
    tasks,
    settings: sanitizeSettings(storedSettings),
    activeTimer,
    savedFocusTimer,
    activeBreakTimer,
    recordedSessionIds: Array.isArray(recordedIds) ? recordedIds : [],
    backend: activeBackend,
  };
}

export async function requestPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persist !== 'function'
  ) {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persist();
    return { supported: true, persisted };
  } catch {
    return { supported: true, persisted: false };
  }
}

export async function checkPersistentStorage(): Promise<{
  supported: boolean;
  persisted: boolean;
}> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.storage ||
    typeof navigator.storage.persisted !== 'function'
  ) {
    return { supported: false, persisted: false };
  }
  try {
    const persisted = await navigator.storage.persisted();
    return { supported: true, persisted };
  } catch {
    return { supported: true, persisted: false };
  }
}

/** Test-only helper to clear memory fallback between isolated unit tests. */
export function resetMemoryFallbackForTests(): void {
  memoryFallback.sessions.clear();
  memoryFallback.tasks.clear();
  memoryFallback.kv.clear();
  dbPromise = null;
  activeBackend = hasIndexedDb() ? 'indexeddb' : 'memory';
}
