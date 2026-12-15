import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDocFromServer,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

export const BOOTSTRAPPED_ADMIN_EMAIL = 'edwarddethan09@gmail.com';

const cloudAuthProvider = new GoogleAuthProvider();
cloudAuthProvider.setCustomParameters({
  prompt: 'select_account',
});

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

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export class CloudAuthError extends Error {
  code: string;
  isCancelled: boolean;

  constructor(message: string, code: string, isCancelled = false) {
    super(message);
    this.name = 'CloudAuthError';
    this.code = code;
    this.isCancelled = isCancelled;
  }
}

export async function signInWithGoogleForCloud(): Promise<FirebaseUser> {
  try {
    const result = await signInWithPopup(auth, cloudAuthProvider);
    return result.user;
  } catch (error: any) {
    const code = error?.code || 'auth/unknown';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new CloudAuthError(
        'Jendela masuk Google ditutup sebelum proses selesai. Silakan coba lagi untuk menghubungkan penyimpanan cloud permanen.',
        code,
        true
      );
    }
    if (code === 'auth/popup-blocked') {
      throw new CloudAuthError(
        'Pop-up masuk Google diblokir oleh browser Anda. Izinkan pop-up untuk situs ini lalu coba lagi.',
        code,
        false
      );
    }
    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      throw new CloudAuthError(
        `Domain "${host}" belum terdaftar di Firebase Authorized Domains. Tambahkan "${host}" pada Firebase Console > Authentication > Settings > Authorized domains.`,
        code,
        false
      );
    }
    throw new CloudAuthError(
      error?.message || 'Gagal menghubungkan akun Google untuk penyimpanan cloud.',
      code,
      false
    );
  }
}

export function isCloudAdminEmail(email?: string | null): boolean {
  return Boolean(email && email.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase());
}
