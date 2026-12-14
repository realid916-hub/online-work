import { initializeApp } from 'firebase/app';
import { getAI, GoogleAIBackend, type AI } from 'firebase/ai';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  updateProfile,
  signOut,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
  getDoc,
  setDoc,
  updateDoc,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { ADMIN_EMAIL } from './types';

export const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

let cachedAI: AI | null = null;
export function getFirebaseAI(): AI {
  if (!cachedAI) {
    cachedAI = getAI(app, { backend: new GoogleAIBackend() });
  }
  return cachedAI;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
      return false;
    }
    return true;
  }
}

let inFlightUserSync: Promise<void> | null = null;

export async function syncUserDocument(): Promise<void> {
  if (inFlightUserSync) {
    return inFlightUserSync;
  }

  inFlightUserSync = (async () => {
    const user = auth.currentUser;
    if (!user) return;

    const userRef = doc(db, 'users', user.uid);
    try {
      const snap = await getDoc(userRef);
      const isOwnerAdmin =
        user.emailVerified &&
        user.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
      const nonEmptyPhoto =
        typeof user.photoURL === 'string' && user.photoURL.trim().length > 0
          ? user.photoURL.trim().slice(0, 500)
          : null;

      if (!snap.exists()) {
        const createPayload: Record<string, unknown> = {
          uid: user.uid,
          displayName: (user.displayName || user.email?.split('@')[0] || 'User').slice(0, 100),
          email: (user.email || '').slice(0, 160),
          role: isOwnerAdmin ? 'admin' : 'member',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (nonEmptyPhoto) {
          createPayload.photoURL = nonEmptyPhoto;
        }
        await setDoc(userRef, createPayload);
      } else {
        const existingData = snap.data();
        const updatePayload: Record<string, unknown> = {
          displayName: (
            user.displayName ||
            existingData.displayName ||
            user.email?.split('@')[0] ||
            'User'
          ).slice(0, 100),
          email: (user.email || existingData.email || '').slice(0, 160),
          updatedAt: serverTimestamp(),
        };
        if (nonEmptyPhoto) {
          updatePayload.photoURL = nonEmptyPhoto;
        }
        await updateDoc(userRef, updatePayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
    }
  })().finally(() => {
    inFlightUserSync = null;
  });

  return inFlightUserSync;
}

export async function signInWithGoogle() {
  const credential = await signInWithPopup(auth, googleProvider);
  await syncUserDocument();
  return credential.user;
}

export async function signInWithEmail(email: string, password: string) {
  const credential = await signInWithEmailAndPassword(auth, email, password);
  await syncUserDocument();
  return credential.user;
}

export async function registerWithEmail(name: string, email: string, password: string) {
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  if (name.trim()) {
    await updateProfile(credential.user, { displayName: name.trim().slice(0, 100) });
  }
  await syncUserDocument();
  try {
    await sendEmailVerification(credential.user);
  } catch {
    // Verification email sending is optional if provider settings restrict it
  }
  return credential.user;
}

export async function resendVerificationEmail() {
  if (auth.currentUser) {
    await sendEmailVerification(auth.currentUser);
  }
}

export async function signOutUser() {
  await signOut(auth);
}
