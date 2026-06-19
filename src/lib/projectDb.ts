import { LayoutConfig, PhotoBoxContent } from '../types';

const DB_NAME = 'KBPhotoLayoutMakerDb';
const DB_VERSION = 1;
const STORE_NAME = 'projectState';

export interface ProjectState {
  id: string; // 'current_project'
  config: LayoutConfig;
  photos: { [key: number]: PhotoBoxContent };
  recentLayoutConfigs: LayoutConfig[];
  updatedAt: number;
}

export function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      reject(new Error('IndexedDB failed to open'));
    };

    request.onsuccess = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

export async function saveProjectToDb(state: ProjectState): Promise<void> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(state);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to save project state to IndexedDB:', err);
  }
}

export async function loadProjectFromDb(): Promise<ProjectState | null> {
  try {
    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get('current_project');

      request.onsuccess = () => {
        resolve(request.result || null);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to load project state from IndexedDB:', err);
    return null;
  }
}
