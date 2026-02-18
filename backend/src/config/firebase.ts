import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

import { env } from './env';

const privateKey = env.FIREBASE_PRIVATE_KEY?.replace(/^"|"$/g, '').replace(/\\n/g, '\n');
const clientEmail = env.FIREBASE_CLIENT_EMAIL;
const projectId = env.FIREBASE_PROJECT_ID;

export const firebaseEnabled = !!(privateKey && clientEmail && projectId);
const defaultInitOptions = projectId ? { projectId } : undefined;

if (getApps().length === 0) {
  if (firebaseEnabled) {
    try {
      initializeApp({
        credential: cert({ projectId, clientEmail, privateKey })
      });
      console.log('✅ Firebase Admin initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize Firebase Admin:', error);
      initializeApp(defaultInitOptions);
      console.warn('⚠️ Initialized default Firebase app fallback (with projectId when available).');
    }
  } else {
    initializeApp(defaultInitOptions);
    console.warn('⚠️ Firebase Admin credentials missing — initialized default Firebase app (with projectId when available).');
  }
}

export const firebaseAuth = getAuth();
export const firestore = getFirestore();
