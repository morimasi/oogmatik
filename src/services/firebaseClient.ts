// @ts-ignore — Firebase ESM package uses `exports` field; suppressed for Vite's moduleResolution:node
import { initializeApp, getApp, getApps } from "firebase/app";
// @ts-ignore — same as above
import { getAuth, setPersistence, browserLocalPersistence } from "firebase/auth";
import { getStorage } from "firebase/storage";
import { logInfo, logWarn } from "../utils/logger.js";
// @ts-ignore — same as above; all Firestore symbols imported in one block to cover the full statement
import {
  initializeFirestore,
  memoryLocalCache,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  writeBatch,
  runTransaction,
  increment,
  serverTimestamp,
  type QueryConstraint,
  type DocumentData,
} from "firebase/firestore";

// Re-export Firestore functions for use in services
export {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  Timestamp,
  writeBatch,
  runTransaction,
  increment,
  serverTimestamp,
  type QueryConstraint,
  type DocumentData,
};

const firebaseConfig = {
  apiKey: "AIzaSyDEnRDzfZ65myaEFTXVjdYu6tyKyFhXP3w",
  authDomain: "ooggen-08916543-87358.firebaseapp.com",
  projectId: "ooggen-08916543-87358",
  storageBucket: "ooggen-08916543-87358.firebasestorage.app",
  messagingSenderId: "1013986256525",
  appId: "1:1013986256525:web:21ff26593d2422ad0e24c4"
};

const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();

export const auth = getAuth(app);

// Safe persistence configuration (localStorage)
if (typeof window !== 'undefined') {
  setPersistence(auth, browserLocalPersistence).catch((err) => {
    logWarn("Firebase setPersistence warning:", err);
  });
}

const isDev = (typeof process !== 'undefined' && process.env.NODE_ENV === 'development') ||
  (typeof import.meta !== 'undefined' && (import.meta as unknown as { env?: { MODE?: string } }).env && (import.meta as unknown as { env?: { MODE?: string } }).env?.MODE === 'development');

// Development mode domain check
if (isDev) {
  logInfo("Firebase Auth initialized with domain: " + firebaseConfig.authDomain);
  if (!firebaseConfig.apiKey || firebaseConfig.apiKey.includes('AIzaSyDEnRD')) {
    logWarn("Firebase API Key is present but ensure it is the correct one for your project.");
  }
}

/**
 * Modern Firestore Initialization
 * Not: IndexedDB persistence (persistentLocalCache) kapatıldı — SDK 11.x'te
 * bozuk/bloom filter önbelleği uygulamayı donduran sonsuz re-query döngüsüne
 * yol açıyordu ("BloomFilter error" + Promise.then sonsuz zinciri).
 * Bellek cache kullanılıyor: çevrimdışı kalıcılık kritik değil, donma riski elendi.
 * experimentalForceLongPolling: WebChannel transport 400 hatası (Listen/Write stream)
 * nedeniyle yeniden etkinleştirildi — Firestore 12.17.0 ile WebSocket stabilitesi
 * bazı ortamlarda sorunlu olabiliyor.
 */
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
  experimentalForceLongPolling: true,
});

export const storage = getStorage(app);

export const checkDbConnection = async () => {
  return !!(firebaseConfig.apiKey && firebaseConfig.projectId);
};
