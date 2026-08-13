import { LayoutConfig, PhotoBoxContent } from '../types';

const DB_NAME = 'KBPhotoLayoutMakerDb';
const DB_VERSION = 2; // Incremented for encryption schema
const STORE_NAME = 'projectState';
const KEY_STORE_NAME = 'cryptoKeys';

export interface ProjectState {
  id: string; // 'current_project'
  config: LayoutConfig;
  photos: { [key: number]: PhotoBoxContent };
  recentLayoutConfigs: LayoutConfig[];
  updatedAt: number;
}

export interface EncryptedRecord {
  id: string;
  encryptedData: string; // Base64 encoded AES-256-GCM ciphertext
  iv: string; // Base64 encoded Initialization Vector (12 bytes)
  algorithm: 'AES-256-GCM';
  updatedAt: number;
  isEncrypted: boolean;
}

// 1. Web Crypto AES-256-GCM Key Generation & Persistence
async function getOrCreateEncryptionKey(): Promise<CryptoKey> {
  const db = await openDb();
  
  return new Promise((resolve, reject) => {
    const tx = db.transaction([KEY_STORE_NAME], 'readwrite');
    const store = tx.objectStore(KEY_STORE_NAME);
    const getReq = store.get('master_key');

    getReq.onsuccess = async () => {
      if (getReq.result && getReq.result.key) {
        resolve(getReq.result.key as CryptoKey);
      } else {
        // Generate new AES-GCM 256-bit key
        try {
          const newKey = await crypto.subtle.generateKey(
            { name: 'AES-GCM', length: 256 },
            false, // non-extractable for security
            ['encrypt', 'decrypt']
          );
          const putTx = db.transaction([KEY_STORE_NAME], 'readwrite');
          const putStore = putTx.objectStore(KEY_STORE_NAME);
          putStore.put({ id: 'master_key', key: newKey, createdAt: Date.now() });
          putTx.oncomplete = () => resolve(newKey);
          putTx.onerror = () => reject(putTx.error);
        } catch (err) {
          reject(err);
        }
      }
    };
    getReq.onerror = () => reject(getReq.error);
  });
}

// Helper ArrayBuffer to Base64
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

// Helper Base64 to Uint8Array
function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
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
      if (!db.objectStoreNames.contains(KEY_STORE_NAME)) {
        db.createObjectStore(KEY_STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

/**
 * Encrypts and saves the project state to IndexedDB using AES-256-GCM.
 */
export async function saveProjectToDb(state: ProjectState): Promise<void> {
  try {
    const key = await getOrCreateEncryptionKey();
    const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV for AES-GCM
    const jsonString = JSON.stringify(state);
    const encoder = new TextEncoder();
    const encodedData = encoder.encode(jsonString);

    const ciphertextBuffer = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encodedData
    );

    const encryptedRecord: EncryptedRecord = {
      id: 'current_project',
      encryptedData: arrayBufferToBase64(ciphertextBuffer),
      iv: arrayBufferToBase64(iv),
      algorithm: 'AES-256-GCM',
      updatedAt: Date.now(),
      isEncrypted: true,
    };

    const db = await openDb();
    return new Promise((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readwrite');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.put(encryptedRecord);

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.error('Failed to encrypt and save project state:', err);
  }
}

/**
 * Loads and decrypts the project state from IndexedDB.
 */
export async function loadProjectFromDb(): Promise<ProjectState | null> {
  try {
    const db = await openDb();
    const rawRecord = await new Promise<any>((resolve, reject) => {
      const transaction = db.transaction([STORE_NAME], 'readonly');
      const store = transaction.objectStore(STORE_NAME);
      const request = store.get('current_project');

      request.onsuccess = () => resolve(request.result || null);
      request.onerror = () => reject(request.error);
    });

    if (!rawRecord) return null;

    // Check if record is encrypted
    if (rawRecord.isEncrypted && rawRecord.encryptedData && rawRecord.iv) {
      const key = await getOrCreateEncryptionKey();
      const iv = base64ToUint8Array(rawRecord.iv);
      const ciphertext = base64ToUint8Array(rawRecord.encryptedData);

      const decryptedBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        ciphertext
      );

      const decoder = new TextDecoder();
      const jsonString = decoder.decode(decryptedBuffer);
      return JSON.parse(jsonString) as ProjectState;
    }

    // Fallback/Legacy unencrypted state: migrate to encrypted immediately
    if (rawRecord.config) {
      const state = rawRecord as ProjectState;
      await saveProjectToDb(state); // re-save encrypted
      return state;
    }

    return null;
  } catch (err) {
    console.error('Failed to load and decrypt project state from IndexedDB:', err);
    return null;
  }
}

export function getEncryptionInfo() {
  return {
    algorithm: 'AES-256-GCM',
    keyLength: '256-bit',
    scope: 'Client-side zero-knowledge local storage',
    status: 'Active',
  };
}

