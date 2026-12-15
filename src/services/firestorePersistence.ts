import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  writeBatch,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import { User as FirebaseUser } from 'firebase/auth';
import {
  db,
  OperationType,
  handleFirestoreError,
  isCloudAdminEmail,
} from '../firebase';
import {
  SuratMasuk,
  SuratKeluar,
  User,
  MenuPermission,
  StaffMemo,
  ManualReminder,
} from '../types';

const COLLECTIONS = {
  SURAT_MASUK: 'surat_masuk',
  SURAT_KELUAR: 'surat_keluar',
  STAFF_ACCOUNTS: 'staff_accounts',
  MENU_PERMISSIONS: 'menu_permissions',
  STAFF_MEMOS: 'staff_memos',
  USER_REMINDERS: 'user_reminders',
} as const;

const MAX_INLINE_FILE_URL_CHARS = 700_000;

export function sanitizeForFirestore<T>(input: T): T {
  if (input === null || input === undefined) {
    return input;
  }
  if (Array.isArray(input)) {
    return input
      .filter((item) => item !== undefined)
      .map((item) => sanitizeForFirestore(item)) as unknown as T;
  }
  if (typeof input === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
      if (val === undefined) continue;
      if (key === 'fileUrl' && typeof val === 'string' && val.length > MAX_INLINE_FILE_URL_CHARS) {
        // Keep metadata (fileName/fileSize) in Firestore while avoiding >1 MiB document limits
        continue;
      }
      out[key] = sanitizeForFirestore(val);
    }
    return out as T;
  }
  return input;
}

function buildScopedCollectionQuery(colName: string, firebaseUser: FirebaseUser) {
  if (isCloudAdminEmail(firebaseUser.email)) {
    return query(collection(db, colName), limit(250));
  }
  return query(
    collection(db, colName),
    where('ownerUid', '==', firebaseUser.uid),
    limit(250)
  );
}

function stripFirestoreMeta<T>(raw: Record<string, unknown>): T {
  const { ownerUid: _ownerUid, updatedAt: _updatedAt, ...rest } = raw;
  return rest as T;
}

export interface WorkspaceSnapshot {
  suratMasuk: SuratMasuk[];
  suratKeluar: SuratKeluar[];
  users: User[];
  menuPermissions: MenuPermission[];
  staffMemos: StaffMemo[];
}

export async function fetchWorkspaceFromFirestore(
  firebaseUser: FirebaseUser
): Promise<WorkspaceSnapshot> {
  const fetchCollection = async <T>(colName: string): Promise<T[]> => {
    try {
      const q = buildScopedCollectionQuery(colName, firebaseUser);
      const snap = await getDocs(q);
      return snap.docs.map((d) => stripFirestoreMeta<T>(d.data() as Record<string, unknown>));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, colName);
    }
  };

  const [suratMasuk, suratKeluar, users, menuPermissions, staffMemos] = await Promise.all([
    fetchCollection<SuratMasuk>(COLLECTIONS.SURAT_MASUK),
    fetchCollection<SuratKeluar>(COLLECTIONS.SURAT_KELUAR),
    fetchCollection<User>(COLLECTIONS.STAFF_ACCOUNTS),
    fetchCollection<MenuPermission>(COLLECTIONS.MENU_PERMISSIONS),
    fetchCollection<StaffMemo>(COLLECTIONS.STAFF_MEMOS),
  ]);

  return {
    suratMasuk,
    suratKeluar,
    users,
    menuPermissions,
    staffMemos,
  };
}

export async function syncWorkspaceToFirestore(
  firebaseUser: FirebaseUser,
  data: WorkspaceSnapshot
): Promise<void> {
  if (!firebaseUser.emailVerified) {
    throw new Error('Akun Google Anda belum terverifikasi email untuk menulis ke Firestore.');
  }

  const operations: Array<{ col: string; id: string; payload: Record<string, unknown> }> = [];

  for (const sm of data.suratMasuk) {
    const clean = sanitizeForFirestore(sm) as unknown as Record<string, unknown>;
    operations.push({
      col: COLLECTIONS.SURAT_MASUK,
      id: sm.id,
      payload: {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const sk of data.suratKeluar) {
    const clean = sanitizeForFirestore(sk) as unknown as Record<string, unknown>;
    operations.push({
      col: COLLECTIONS.SURAT_KELUAR,
      id: sk.id,
      payload: {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const u of data.users) {
    const clean = sanitizeForFirestore(u) as unknown as Record<string, unknown>;
    operations.push({
      col: COLLECTIONS.STAFF_ACCOUNTS,
      id: u.id,
      payload: {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const perm of data.menuPermissions) {
    const clean = sanitizeForFirestore(perm) as unknown as Record<string, unknown>;
    operations.push({
      col: COLLECTIONS.MENU_PERMISSIONS,
      id: perm.menuId,
      payload: {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const memo of data.staffMemos) {
    const clean = sanitizeForFirestore(memo) as unknown as Record<string, unknown>;
    operations.push({
      col: COLLECTIONS.STAFF_MEMOS,
      id: memo.id,
      payload: {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
    });
  }

  const BATCH_LIMIT = 400;
  for (let i = 0; i < operations.length; i += BATCH_LIMIT) {
    const chunk = operations.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(doc(db, op.col, op.id), op.payload, { merge: true });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0]?.col || 'batch');
    }
  }
}

export async function saveSuratMasukDoc(
  firebaseUser: FirebaseUser,
  sm: SuratMasuk
): Promise<void> {
  const path = `${COLLECTIONS.SURAT_MASUK}/${sm.id}`;
  try {
    const clean = sanitizeForFirestore(sm) as unknown as Record<string, unknown>;
    await setDoc(
      doc(db, COLLECTIONS.SURAT_MASUK, sm.id),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSuratMasukDoc(id: string): Promise<void> {
  const path = `${COLLECTIONS.SURAT_MASUK}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.SURAT_MASUK, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSuratKeluarDoc(
  firebaseUser: FirebaseUser,
  sk: SuratKeluar
): Promise<void> {
  const path = `${COLLECTIONS.SURAT_KELUAR}/${sk.id}`;
  try {
    const clean = sanitizeForFirestore(sk) as unknown as Record<string, unknown>;
    await setDoc(
      doc(db, COLLECTIONS.SURAT_KELUAR, sk.id),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteSuratKeluarDoc(id: string): Promise<void> {
  const path = `${COLLECTIONS.SURAT_KELUAR}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.SURAT_KELUAR, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveStaffAccountDoc(
  firebaseUser: FirebaseUser,
  user: User
): Promise<void> {
  const path = `${COLLECTIONS.STAFF_ACCOUNTS}/${user.id}`;
  try {
    const clean = sanitizeForFirestore(user) as unknown as Record<string, unknown>;
    await setDoc(
      doc(db, COLLECTIONS.STAFF_ACCOUNTS, user.id),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffAccountDoc(id: string): Promise<void> {
  const path = `${COLLECTIONS.STAFF_ACCOUNTS}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.STAFF_ACCOUNTS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveMenuPermissionsBatch(
  firebaseUser: FirebaseUser,
  perms: MenuPermission[]
): Promise<void> {
  const batch = writeBatch(db);
  for (const perm of perms) {
    const clean = sanitizeForFirestore(perm) as unknown as Record<string, unknown>;
    batch.set(
      doc(db, COLLECTIONS.MENU_PERMISSIONS, perm.menuId),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTIONS.MENU_PERMISSIONS);
  }
}

export async function fetchStaffMemosFromFirestore(
  firebaseUser: FirebaseUser
): Promise<StaffMemo[]> {
  try {
    const q = buildScopedCollectionQuery(COLLECTIONS.STAFF_MEMOS, firebaseUser);
    const snap = await getDocs(q);
    return snap.docs.map((d) => stripFirestoreMeta<StaffMemo>(d.data() as Record<string, unknown>));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.STAFF_MEMOS);
  }
}

export async function saveStaffMemoDoc(
  firebaseUser: FirebaseUser,
  memo: StaffMemo
): Promise<void> {
  const path = `${COLLECTIONS.STAFF_MEMOS}/${memo.id}`;
  try {
    const clean = sanitizeForFirestore(memo) as unknown as Record<string, unknown>;
    await setDoc(
      doc(db, COLLECTIONS.STAFF_MEMOS, memo.id),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffMemoDoc(id: string): Promise<void> {
  const path = `${COLLECTIONS.STAFF_MEMOS}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.STAFF_MEMOS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchUserRemindersFromFirestore(
  firebaseUser: FirebaseUser
): Promise<ManualReminder[]> {
  try {
    const q = buildScopedCollectionQuery(COLLECTIONS.USER_REMINDERS, firebaseUser);
    const snap = await getDocs(q);
    return snap.docs.map((d) =>
      stripFirestoreMeta<ManualReminder>(d.data() as Record<string, unknown>)
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTIONS.USER_REMINDERS);
  }
}

export async function saveUserReminderDoc(
  firebaseUser: FirebaseUser,
  reminder: ManualReminder
): Promise<void> {
  const path = `${COLLECTIONS.USER_REMINDERS}/${reminder.id}`;
  try {
    const clean = sanitizeForFirestore(reminder) as unknown as Record<string, unknown>;
    await setDoc(
      doc(db, COLLECTIONS.USER_REMINDERS, reminder.id),
      {
        ...clean,
        ownerUid: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserReminderDoc(id: string): Promise<void> {
  const path = `${COLLECTIONS.USER_REMINDERS}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTIONS.USER_REMINDERS, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
