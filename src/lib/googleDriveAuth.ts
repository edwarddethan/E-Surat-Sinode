import { 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged, 
  signOut,
  User as FirebaseUser 
} from 'firebase/auth';
import { auth } from '../firebase';

export { auth };

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/drive.file');
provider.addScope('https://www.googleapis.com/auth/drive.readonly');
provider.setCustomParameters({
  prompt: 'select_account consent'
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;
let folderLookupPromise: Promise<string> | null = null;

export class AuthSignInError extends Error {
  code: string;
  isCancelled: boolean;

  constructor(message: string, code: string, isCancelled = false) {
    super(message);
    this.name = 'AuthSignInError';
    this.code = code;
    this.isCancelled = isCancelled;
  }
}

export type DriveErrorCode =
  | 'UNAUTHORIZED'
  | 'INSUFFICIENT_SCOPES'
  | 'API_DISABLED'
  | 'FORBIDDEN'
  | 'API_ERROR';

export class DriveApiError extends Error {
  status: number;
  code: DriveErrorCode;

  constructor(message: string, status: number, code: DriveErrorCode) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
    this.code = code;
  }
}

const throwDriveApiError = async (res: Response, fallbackMsg: string): Promise<never> => {
  const errBody = await res.json().catch(() => null);
  const apiMessage: string = errBody?.error?.message || '';
  const apiReason: string = errBody?.error?.errors?.[0]?.reason || '';

  if (res.status === 401) {
    cachedAccessToken = null;
    throw new DriveApiError(
      'Sesi otorisasi Google Drive telah berakhir. Silakan klik "Hubungkan Ulang Google" untuk masuk kembali.',
      401,
      'UNAUTHORIZED'
    );
  }

  if (res.status === 403) {
    const lowerMsg = apiMessage.toLowerCase();
    if (
      apiReason === 'insufficientPermissions' ||
      apiReason === 'insufficientFilePermissions' ||
      lowerMsg.includes('insufficient') ||
      lowerMsg.includes('scope')
    ) {
      throw new DriveApiError(
        'Izin akses Google Drive belum disetujui sepenuhnya pada layar persetujuan Google. Silakan klik "Hubungkan Ulang Google" dan pastikan seluruh kotak izin Google Drive dicentang.',
        403,
        'INSUFFICIENT_SCOPES'
      );
    }

    if (
      apiReason === 'accessNotConfigured' ||
      lowerMsg.includes('has not been used') ||
      lowerMsg.includes('is disabled')
    ) {
      throw new DriveApiError(
        'Google Drive API belum diaktifkan pada proyek Google Cloud aplikasi ini. Aktifkan Google Drive API di Google Cloud Console lalu coba lagi.',
        403,
        'API_DISABLED'
      );
    }

    throw new DriveApiError(
      `Akses ke Google Drive ditolak (403)${apiMessage ? `: ${apiMessage}` : '.'}`,
      403,
      'FORBIDDEN'
    );
  }

  throw new DriveApiError(
    `${fallbackMsg}${apiMessage ? `: ${apiMessage}` : ` (HTTP ${res.status})`}`,
    res.status,
    'API_ERROR'
  );
};

export const initAuth = (
  onAuthSuccess?: (user: FirebaseUser, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: FirebaseUser | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSignIn = async (): Promise<{ user: FirebaseUser; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new AuthSignInError(
        'Gagal mendapatkan token akses dari Google Sign-In. Silakan coba masuk kembali.',
        'auth/missing-access-token',
        false
      );
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    if (error instanceof AuthSignInError) {
      throw error;
    }

    const code = error?.code || 'auth/unknown';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      throw new AuthSignInError(
        'Jendela masuk Google ditutup sebelum proses selesai. Klik "Hubungkan Google Drive" untuk mencoba lagi.',
        code,
        true
      );
    }

    if (code === 'auth/popup-blocked') {
      throw new AuthSignInError(
        'Pop-up masuk Google diblokir oleh browser Anda. Izinkan pop-up untuk halaman ini lalu coba lagi.',
        code,
        false
      );
    }

    if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
      throw new AuthSignInError(
        `Domain "${host}" belum terdaftar di Firebase Authorized Domains. Tambahkan "${host}" pada Firebase Console > Authentication > Settings > Authorized domains.`,
        code,
        false
      );
    }

    throw new AuthSignInError(
      error?.message || 'Terjadi kesalahan saat menghubungkan akun Google Drive.',
      code,
      false
    );
  } finally {
    isSigningIn = false;
  }
};

export const getAccessToken = async (): Promise<string | null> => {
  return cachedAccessToken;
};

export const googleLogout = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

// Google Drive API Helpers
export interface DriveFileItem {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
  webViewLink?: string;
  size?: string;
}

/**
 * Ensures or creates a parent folder in Google Drive (e.g. "Arsip E-Surat Digital")
 */
export const getOrCreateDriveFolder = async (folderName: string, accessToken: string): Promise<string> => {
  if (folderLookupPromise) {
    return folderLookupPromise;
  }

  folderLookupPromise = (async () => {
    const query = `name = '${folderName}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`;
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id, name)`,
      {
        headers: { Authorization: `Bearer ${accessToken}` }
      }
    );

    if (!res.ok) {
      await throwDriveApiError(res, 'Gagal memeriksa folder arsip di Google Drive');
    }

    const data = await res.json();
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }

    // Create folder if not found
    const createRes = await fetch('https://www.googleapis.com/drive/v3/files', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        name: folderName,
        mimeType: 'application/vnd.google-apps.folder'
      })
    });

    if (!createRes.ok) {
      await throwDriveApiError(createRes, 'Gagal membuat folder di Google Drive');
    }

    const folderData = await createRes.json();
    return folderData.id;
  })();

  try {
    return await folderLookupPromise;
  } finally {
    folderLookupPromise = null;
  }
};

/**
 * Uploads a JSON backup file or letter archive to Google Drive
 */
export const uploadBackupToDrive = async (
  fileName: string, 
  content: string, 
  mimeType = 'application/json',
  accessToken: string
): Promise<DriveFileItem> => {
  const folderId = await getOrCreateDriveFolder('Arsip E-Surat Digital', accessToken);

  const metadata = {
    name: fileName,
    mimeType: mimeType,
    parents: [folderId]
  };

  const formData = new FormData();
  formData.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
  formData.append('file', new Blob([content], { type: mimeType }));

  const uploadRes = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,createdTime,webViewLink,size', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    body: formData
  });

  if (!uploadRes.ok) {
    await throwDriveApiError(uploadRes, 'Gagal mengunggah file ke Google Drive');
  }

  return await uploadRes.json();
};

/**
 * List files in "Arsip E-Surat Digital" folder
 */
export const listDriveArchives = async (accessToken: string): Promise<DriveFileItem[]> => {
  const folderId = await getOrCreateDriveFolder('Arsip E-Surat Digital', accessToken);
  const query = `'${folderId}' in parents and trashed = false`;
  
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id, name, mimeType, createdTime, webViewLink, size)&orderBy=createdTime desc`,
    {
      headers: { Authorization: `Bearer ${accessToken}` }
    }
  );

  if (!res.ok) {
    await throwDriveApiError(res, 'Gagal mengambil daftar berkas dari Google Drive');
  }

  const data = await res.json();
  return data.files || [];
};

/**
 * Delete a file from Google Drive (caller must obtain explicit user confirmation first)
 */
export const deleteDriveFile = async (fileId: string, accessToken: string): Promise<boolean> => {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` }
  });

  if (!res.ok && res.status !== 204) {
    await throwDriveApiError(res, 'Gagal menghapus berkas dari Google Drive');
  }

  return true;
};
