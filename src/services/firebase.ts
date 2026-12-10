import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithCredential,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser
} from 'firebase/auth';
import { getStorage, ref, uploadBytes, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';

const getEnv = (val: string | undefined) => val || '';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_API_KEY : undefined),
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_AUTH_DOMAIN : undefined),
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_PROJECT_ID : undefined),
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_STORAGE_BUCKET : undefined),
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_MESSAGING_SENDER_ID : undefined),
  appId: import.meta.env.VITE_FIREBASE_APP_ID || getEnv(typeof process !== 'undefined' ? process.env.VITE_FIREBASE_APP_ID : undefined),
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  firebaseConfig.apiKey !== 'demo-key' &&
  !firebaseConfig.apiKey.startsWith('demo')
);

// Initialize Firebase App
let app;
if (getApps().length > 0) {
  app = getApp();
  console.log('[Firebase] Using existing app instance.');
} else {
  try {
    if (isFirebaseConfigured) {
      app = initializeApp(firebaseConfig);
      console.log('[Firebase] Initialized with config:', firebaseConfig.projectId);
    } else {
      console.warn('Firebase is not configured. Using dummy values.');
      app = initializeApp({
        apiKey: "dummy-key",
        authDomain: "dummy.firebaseapp.com",
        projectId: "dummy-project",
        storageBucket: "dummy.appspot.com",
        messagingSenderId: "12345",
        appId: "1:12345:web:12345"
      });
    }
  } catch (error) {
    console.error('Firebase initialization failed:', error);
    app = initializeApp({ apiKey: "dummy" });
  }
}

export const db = getFirestore(app);

// Connection test helper
if (typeof window !== 'undefined' && isFirebaseConfigured) {
  try {
    getDocFromServer(doc(db, 'test', 'connection')).catch(() => {});
  } catch (e) {
    console.warn('Firebase connection test skipped');
  }
}

// Initialize Firebase Auth with Persistence robust for Capacitor
// We use indexedDBLocalPersistence for better reliability on native platforms
let authInstance;
try {
  // Check if Auth is already initialized to avoid "auth/already-initialized"
  authInstance = getAuth(app);
  console.log('[Firebase] Auth instance retrieved via getAuth.');
} catch (e) {
  console.log('[Firebase] Initializing Auth with custom persistence...');
  authInstance = initializeAuth(app, {
    persistence: [indexedDBLocalPersistence, browserLocalPersistence]
  });
}

export const auth = authInstance;

export const googleProvider = new GoogleAuthProvider();
// Web Client ID from google-services.json (client_type: 3)
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Initialize Firebase Storage
export const storage = getStorage(app);

export { signInWithPopup, signInWithCredential, signInWithRedirect, getRedirectResult, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, onAuthStateChanged, ref, uploadBytes, uploadBytesResumable, getDownloadURL, deleteObject };
export type { FirebaseUser };

export default app;
