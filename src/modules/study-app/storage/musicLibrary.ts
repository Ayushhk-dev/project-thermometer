/**
 * Local-first IndexedDB storage for Thermometer custom imported audio,
 * user playlists, favourites, and recently played tracks.
 *
 * Audio files are kept strictly on-device (never uploaded to any server).
 */

export const SUPPORTED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.ogg', '.flac', '.m4a', '.aac'] as const;

export interface ICustomAudioTrack {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  durationSec: number | null;
  addedAtMs: number;
  /** True when metadata came from sync before the local file was imported on this device. */
  missingLocalFile?: boolean;
}

export interface IMusicPlaylist {
  id: string;
  name: string;
  trackIds: string[];
  createdAtMs: number;
  updatedAtMs: number;
}

export interface IMusicLibraryState {
  customTracks: ICustomAudioTrack[];
  playlists: IMusicPlaylist[];
  favouriteIds: string[];
  recentIds: string[];
}

const DB_NAME = 'thermometer_music_v1';
const DB_VERSION = 1;
const STORE_BLOBS = 'audio_blobs';
const STORE_META = 'library_meta';
const META_KEY = 'state';

const EMPTY_STATE: IMusicLibraryState = {
  customTracks: [],
  playlists: [],
  favouriteIds: [],
  recentIds: [],
};

// In-memory fallback for environments without IndexedDB (e.g., jsdom tests).
let memoryState: IMusicLibraryState = { ...EMPTY_STATE };
const memoryBlobs = new Map<string, Blob>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openMusicDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function isSupportedAudioFile(file: { name: string; type?: string }): boolean {
  const lower = file.name.toLowerCase();
  if (SUPPORTED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
    return true;
  }
  if (file.type && file.type.startsWith('audio/')) {
    return true;
  }
  return false;
}

export function stripAudioExtension(fileName: string): string {
  return fileName.replace(/\.(mp3|wav|ogg|flac|m4a|aac)$/i, '').trim() || fileName;
}

export async function loadMusicLibraryState(): Promise<IMusicLibraryState> {
  if (!hasIndexedDb()) {
    return {
      customTracks: [...memoryState.customTracks],
      playlists: memoryState.playlists.map((p) => ({ ...p, trackIds: [...p.trackIds] })),
      favouriteIds: [...memoryState.favouriteIds],
      recentIds: [...memoryState.recentIds],
    };
  }
  try {
    const db = await openMusicDb();
    return await new Promise<IMusicLibraryState>((resolve) => {
      const tx = db.transaction(STORE_META, 'readonly');
      const req = tx.objectStore(STORE_META).get(META_KEY);
      req.onsuccess = () => {
        const val = req.result as Partial<IMusicLibraryState> | undefined;
        resolve({
          customTracks: Array.isArray(val?.customTracks) ? val.customTracks : [],
          playlists: Array.isArray(val?.playlists) ? val.playlists : [],
          favouriteIds: Array.isArray(val?.favouriteIds) ? val.favouriteIds : [],
          recentIds: Array.isArray(val?.recentIds) ? val.recentIds : [],
        });
      };
      req.onerror = () => resolve({ ...EMPTY_STATE });
    });
  } catch {
    return { ...EMPTY_STATE };
  }
}

export async function saveMusicLibraryState(state: IMusicLibraryState): Promise<void> {
  memoryState = state;
  if (!hasIndexedDb()) return;
  try {
    const db = await openMusicDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put(state, META_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Keep memory state cleanly if IDB quota/permission fails.
  }
}

export async function putAudioBlob(trackId: string, blob: Blob): Promise<void> {
  memoryBlobs.set(trackId, blob);
  if (!hasIndexedDb()) return;
  const db = await openMusicDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_BLOBS, 'readwrite');
    tx.objectStore(STORE_BLOBS).put(blob, trackId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAudioBlob(trackId: string): Promise<Blob | null> {
  const cached = memoryBlobs.get(trackId);
  if (cached) return cached;
  if (!hasIndexedDb()) return null;
  try {
    const db = await openMusicDb();
    return await new Promise<Blob | null>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readonly');
      const req = tx.objectStore(STORE_BLOBS).get(trackId);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

export async function deleteAudioBlob(trackId: string): Promise<void> {
  memoryBlobs.delete(trackId);
  if (!hasIndexedDb()) return;
  try {
    const db = await openMusicDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_BLOBS, 'readwrite');
      tx.objectStore(STORE_BLOBS).delete(trackId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Ignore cleanup errors.
  }
}
