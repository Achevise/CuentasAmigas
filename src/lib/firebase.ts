import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore, getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

let app;
if (getApps().length === 0) {
  app = initializeApp(firebaseConfig);
  // Force long-polling: Expo Go on iOS does not support the gRPC/WebSocket
  // channel that Firestore uses for writes by default, causing addDoc/setDoc
  // to hang silently. Long-polling uses plain HTTPS for both reads and writes.
  initializeFirestore(app, {
    experimentalForceLongPolling: true,
  });
} else {
  app = getApp();
}

export const db = getFirestore(app);

export default app;
