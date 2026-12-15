import React, { useState, useEffect, useRef } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  User, 
  UserRole,
  SuratMasuk, 
  SuratKeluar, 
  Disposisi, 
  StatusSuratKeluar, 
  StatusTindakLanjut,
  IncomingWorkflowStage,
  STAFF_LIST,
  MenuPermission,
  resolveLeaderUserByPosition,
  isDisposisiTargetedToUser,
  isDisposisiFormFilled
} from './types';
import { 
  INITIAL_SURAT_MASUK, 
  INITIAL_SURAT_KELUAR,
  INITIAL_MENU_PERMISSIONS 
} from './data';
import Dashboard from './components/Dashboard';
import SuratMasukList from './components/SuratMasukList';
import SuratKeluarList from './components/SuratKeluarList';
import DisposisiList from './components/DisposisiList';
import Login from './components/Login';
import UserList from './components/UserList';
import GoogleDriveManager from './components/GoogleDriveManager';
import GmitLogo from './components/GmitLogo';
import NotificationCenter from './components/NotificationCenter';
import NotificationToastBanner from './components/NotificationToastBanner';
import { 
  LayoutDashboard, 
  Inbox, 
  Send, 
  ClipboardList, 
  Menu, 
  X, 
  Building, 
  Clock, 
  FileCheck,
  Award,
  ChevronRight,
  ShieldAlert,
  LogOut,
  Users,
  Edit3,
  UserCheck,
  Check,
  Key,
  HardDrive,
  Save,
  Cloud,
  Loader2
} from 'lucide-react';
import {
  auth,
  testConnection,
  signInWithGoogleForCloud,
  CloudAuthError
} from './firebase';
import {
  fetchWorkspaceFromFirestore,
  syncWorkspaceToFirestore,
  saveSuratMasukDoc,
  deleteSuratMasukDoc,
  saveSuratKeluarDoc,
  deleteSuratKeluarDoc,
  saveStaffAccountDoc,
  deleteStaffAccountDoc,
  saveMenuPermissionsBatch
} from './services/firestorePersistence';

const LOCAL_STORAGE_KEY_MASUK = 'esurat_data_masuk_v1';
const LOCAL_STORAGE_KEY_KELUAR = 'esurat_data_keluar_v1';
const LOCAL_STORAGE_KEY_USER = 'esurat_active_user_v1';
const LOCAL_STORAGE_KEY_AUTH = 'esurat_is_logged_in_v1';
const LOCAL_STORAGE_KEY_USERS = 'esurat_data_users_v1';
const LOCAL_STORAGE_KEY_PERMISSIONS = 'esurat_menu_permissions_v1';
const LOCAL_STORAGE_KEY_MEMOS = 'esurat_staff_memos';

const REMOVED_USER_IDS = new Set(['u_arsiparis', 'u_admin1', 'u_admin2', 'u_admin3']);
const REMOVED_USERNAMES = new Set(['arsiparis', 'admin1', 'admin2', 'admin3']);

function normalizeSuratMasukList(list: SuratMasuk[]): SuratMasuk[] {
  return list.map(sm => {
    const cleanedDisps = sm.disposisi?.map(d => ({
      ...d,
      penerimaId: REMOVED_USER_IDS.has(d.penerimaId) ? 'u4' : d.penerimaId,
      adminPengetikId: d.adminPengetikId && REMOVED_USER_IDS.has(d.adminPengetikId) ? undefined : d.adminPengetikId,
    }));
    if (!sm.workflow) {
      const hasDisp = cleanedDisps && cleanedDisps.length > 0;
      const stage: IncomingWorkflowStage = hasDisp
        ? 'DISPOSISI_DIISI_PIMPINAN'
        : 'DITERIMA_ARSIPARIS';
      return {
        ...sm,
        disposisi: cleanedDisps,
        workflow: {
          stage,
          diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
          tanggalDiterimaArsiparis: sm.tanggalDiterima,
          sepengetahuanWakilSekretaris: true,
          sepengetahuanKepalaUpp: true,
          formDisposisiDisertakan: true,
        }
      };
    }
    const baseDisps = cleanedDisps || [];
    const normalizedDisps =
      sm.workflow?.stage === 'DIARAHKAN_KE_PIMPINAN' &&
      sm.workflow.pimpinanTujuan &&
      sm.workflow.pimpinanTujuan.length > 0 &&
      baseDisps.length === 0
        ? sm.workflow.pimpinanTujuan.map((pos, idx) => {
            const leader = resolveLeaderUserByPosition(pos, STAFF_LIST);
            const baseDate = new Date(sm.workflow?.diarahkanAt || sm.tanggalDiterima || Date.now());
            const deadlineDate = new Date(baseDate.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
            return {
              id: `d-init-${sm.id}-${idx}`,
              suratMasukId: sm.id,
              tanggalDisposisi: sm.workflow?.diarahkanAt || sm.tanggalDiterima || new Date().toISOString().split('T')[0],
              pengirimId: 'u_wasek',
              penerimaId: leader?.id || 'u_wasek',
              tujuanPimpinan: [pos],
              instruksi: '',
              formDiisiOlehPimpinan: false,
              batasWaktu: deadlineDate,
              status: 'BELUM_DIPROSES' as StatusTindakLanjut,
            };
          })
        : cleanedDisps;
    return {
      ...sm,
      disposisi: normalizedDisps,
      workflow: {
        ...sm.workflow,
        diterimaOlehName: sm.workflow.diterimaOlehName?.includes('Maria Magdalena Lado')
          ? 'Arsiparis Kantor Sinode GMIT'
          : sm.workflow.diterimaOlehName,
        diarsipkanOleh: sm.workflow.diarsipkanOleh?.includes('Maria Magdalena Lado')
          ? 'Arsiparis Kantor Sinode GMIT'
          : sm.workflow.diarsipkanOleh,
        adminPengetikId: sm.workflow.adminPengetikId && REMOVED_USER_IDS.has(sm.workflow.adminPengetikId)
          ? undefined
          : sm.workflow.adminPengetikId,
      }
    };
  });
}

function normalizeSuratKeluarList(list: SuratKeluar[]): SuratKeluar[] {
  return list.map(sk => ({
    ...sk,
    pembuatId: sk.pembuatId && REMOVED_USER_IDS.has(sk.pembuatId) ? 'u4' : sk.pembuatId,
    diarsipkanOleh: sk.diarsipkanOleh?.includes('Maria Magdalena Lado')
      ? 'Arsiparis Kantor Sinode GMIT'
      : sk.diarsipkanOleh,
  }));
}

function normalizeUsersList(parsed: User[]): User[] {
  if (!Array.isArray(parsed) || parsed.length === 0) return STAFF_LIST;
  const existingMapped = parsed
    .filter(p => !REMOVED_USER_IDS.has(p.id) && !(p.username && REMOVED_USERNAMES.has(p.username.toLowerCase())))
    .map(p => {
      const defaultUser = STAFF_LIST.find(s => s.id === p.id);
      return {
        id: p.id,
        name: p.name || defaultUser?.name || 'Pegawai Sinode GMIT',
        username: p.username || defaultUser?.username || p.id,
        password: p.password || defaultUser?.password || 'password123',
        role: p.role || defaultUser?.role || 'STAF',
        workflowRole: p.workflowRole || defaultUser?.workflowRole,
        status: p.status || defaultUser?.status || 'AKTIF',
        title: p.title || defaultUser?.title || 'Pegawai Sinode GMIT',
        nip: p.nip || defaultUser?.nip || '',
        avatar: p.avatar || defaultUser?.avatar,
      };
    });
  const missingDefaults = STAFF_LIST.filter(
    def => !existingMapped.some(ex => ex.id === def.id || (ex.username && def.username && ex.username === def.username))
  );
  return [...existingMapped, ...missingDefaults];
}

function normalizeMenuPermissionsList(parsed: MenuPermission[]): MenuPermission[] {
  return INITIAL_MENU_PERMISSIONS.map(initial => {
    const found = parsed.find(p => p.menuId === initial.menuId);
    return found || initial;
  });
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Core Data States
  const [suratMasuk, setSuratMasuk] = useState<SuratMasuk[]>([]);
  const [suratKeluar, setSuratKeluar] = useState<SuratKeluar[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [menuPermissions, setMenuPermissions] = useState<MenuPermission[]>([]);
  const [currentUser, setCurrentUser] = useState<User>(STAFF_LIST[0]); // Default: Pdt. Edward Syistha Dethan, M.Th. (Admin)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);

  // External trigger for disposition creation
  const [selectedLetterForDisposisi, setSelectedLetterForDisposisi] = useState<SuratMasuk | null>(null);
  
  // Mobile address expansion state for Kop banner
  const [showFullAddressMobile, setShowFullAddressMobile] = useState(false);

  // Profile Modal State
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [editProfileName, setEditProfileName] = useState('');
  const [editProfileTitle, setEditProfileTitle] = useState('');
  const [editProfileUsername, setEditProfileUsername] = useState('');
  const [editProfileNip, setEditProfileNip] = useState('');
  const [editProfilePassword, setEditProfilePassword] = useState('');
  const [editProfileRole, setEditProfileRole] = useState<UserRole>('ADMIN');
  const [editProfileStatus, setEditProfileStatus] = useState<'AKTIF' | 'NON_AKTIF'>('AKTIF');
  const [profileSuccessMsg, setProfileSuccessMsg] = useState<string | null>(null);
  const [saveSuccessToast, setSaveSuccessToast] = useState<string | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [isSavingCloud, setIsSavingCloud] = useState(false);

  const isManualSyncingRef = useRef(false);
  const hydratedUidRef = useRef<string | null>(null);
  const suratMasukRef = useRef<SuratMasuk[]>([]);
  const suratKeluarRef = useRef<SuratKeluar[]>([]);
  const usersRef = useRef<User[]>(STAFF_LIST);
  const menuPermissionsRef = useRef<MenuPermission[]>(INITIAL_MENU_PERMISSIONS);
  const currentUserRef = useRef<User>(STAFF_LIST[0]);

  useEffect(() => { suratMasukRef.current = suratMasuk; }, [suratMasuk]);
  useEffect(() => { suratKeluarRef.current = suratKeluar; }, [suratKeluar]);
  useEffect(() => { usersRef.current = users; }, [users]);
  useEffect(() => { menuPermissionsRef.current = menuPermissions; }, [menuPermissions]);
  useEffect(() => { currentUserRef.current = currentUser; }, [currentUser]);

  const showToastNotice = (msg: string) => {
    setSaveSuccessToast(msg);
    setTimeout(() => {
      setSaveSuccessToast(null);
    }, 4500);
  };

  const getLocalMemos = () => {
    try {
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY_MEMOS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  };

  const handleSaveAllChanges = async () => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(suratMasuk));
      localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(suratKeluar));
      localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(users));
      localStorage.setItem(LOCAL_STORAGE_KEY_PERMISSIONS, JSON.stringify(menuPermissions));
      localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(currentUser));
      localStorage.setItem(LOCAL_STORAGE_KEY_AUTH, JSON.stringify(isLoggedIn));

      setIsSavingCloud(true);
      isManualSyncingRef.current = true;

      let activeCloudUser = firebaseUser;
      if (!activeCloudUser || !activeCloudUser.emailVerified) {
        activeCloudUser = await signInWithGoogleForCloud();
        setFirebaseUser(activeCloudUser);
      }

      await syncWorkspaceToFirestore(activeCloudUser, {
        suratMasuk,
        suratKeluar,
        users,
        menuPermissions,
        staffMemos: getLocalMemos(),
      });
      hydratedUidRef.current = activeCloudUser.uid;

      showToastNotice(
        `Seluruh perubahan surat, disposisi, akun & konfigurasi telah disimpan secara permanen ke Cloud Firestore (${activeCloudUser.email})!`
      );
    } catch (err: any) {
      if (err instanceof CloudAuthError) {
        showToastNotice(
          err.isCancelled
            ? 'Data tersimpan di perangkat ini. Klik "Simpan Perubahan" dan masuk dengan Google untuk sinkronisasi cloud permanen.'
            : err.message
        );
      } else {
        console.error('Save error:', err);
        showToastNotice('Data tersimpan secara lokal, namun sinkronisasi ke cloud mengalami kendala. Silakan coba lagi.');
      }
    } finally {
      isManualSyncingRef.current = false;
      setIsSavingCloud(false);
    }
  };

  const handleOpenProfileModal = () => {
    setEditProfileName(currentUser.name || '');
    setEditProfileTitle(currentUser.title || (currentUser as any).jabatan || '');
    setEditProfileUsername(currentUser.username || '');
    setEditProfileNip(currentUser.nip || '');
    setEditProfilePassword(currentUser.password || '');
    setEditProfileRole(currentUser.role || 'ADMIN');
    setEditProfileStatus(currentUser.status || 'AKTIF');
    setProfileSuccessMsg(null);
    setIsProfileModalOpen(true);
  };

  const handleSaveProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProfileName.trim() || !editProfileTitle.trim() || !editProfileUsername.trim()) return;

    const updatedUser: User = {
      ...currentUser,
      name: editProfileName.trim(),
      title: editProfileTitle.trim(),
      username: editProfileUsername.trim().toLowerCase().replace(/[^a-z0-9_]/g, ''),
      nip: editProfileNip.trim(),
      password: editProfilePassword.trim() || currentUser.password || 'password123',
      role: editProfileRole,
      status: editProfileStatus,
    };

    handleUpdateUser(updatedUser);
    setProfileSuccessMsg('Username, nama lengkap, password, role, dan status berhasil disimpan secara permanen!');
    setTimeout(() => {
      setProfileSuccessMsg(null);
      setIsProfileModalOpen(false);
    }, 1200);
  };

  // 1. Initial State Loading
  useEffect(() => {
    // Load Authentication State
    const savedAuth = localStorage.getItem(LOCAL_STORAGE_KEY_AUTH);
    if (savedAuth === 'true') {
      setIsLoggedIn(true);
    }

    const REMOVED_USER_IDS = new Set(['u_arsiparis', 'u_admin1', 'u_admin2', 'u_admin3']);
    const REMOVED_USERNAMES = new Set(['arsiparis', 'admin1', 'admin2', 'admin3']);

    // Load Surat Masuk
    const savedMasuk = localStorage.getItem(LOCAL_STORAGE_KEY_MASUK);
    if (savedMasuk) {
      try {
        const parsedMasuk: SuratMasuk[] = JSON.parse(savedMasuk);
        const normalizedMasuk = normalizeSuratMasukList(parsedMasuk);
        setSuratMasuk(normalizedMasuk);
        suratMasukRef.current = normalizedMasuk;
        localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(normalizedMasuk));
      } catch (e) {
        setSuratMasuk(INITIAL_SURAT_MASUK);
        suratMasukRef.current = INITIAL_SURAT_MASUK;
        localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(INITIAL_SURAT_MASUK));
      }
    } else {
      setSuratMasuk(INITIAL_SURAT_MASUK);
      suratMasukRef.current = INITIAL_SURAT_MASUK;
      localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(INITIAL_SURAT_MASUK));
    }

    // Load Surat Keluar
    const savedKeluar = localStorage.getItem(LOCAL_STORAGE_KEY_KELUAR);
    if (savedKeluar) {
      try {
        const parsedKeluar: SuratKeluar[] = JSON.parse(savedKeluar);
        const normalizedKeluar = normalizeSuratKeluarList(parsedKeluar);
        setSuratKeluar(normalizedKeluar);
        suratKeluarRef.current = normalizedKeluar;
        localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(normalizedKeluar));
      } catch (e) {
        setSuratKeluar(INITIAL_SURAT_KELUAR);
        localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(INITIAL_SURAT_KELUAR));
      }
    } else {
      setSuratKeluar(INITIAL_SURAT_KELUAR);
      localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(INITIAL_SURAT_KELUAR));
    }

    // Load Users (Username, Name, Password, Role, WorkflowRole, Status)
    const savedUsers = localStorage.getItem(LOCAL_STORAGE_KEY_USERS);
    let loadedUsers = STAFF_LIST;
    if (savedUsers) {
      try {
        const parsed: User[] = JSON.parse(savedUsers);
        loadedUsers = normalizeUsersList(parsed);
        setUsers(loadedUsers);
        usersRef.current = loadedUsers;
        localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(loadedUsers));
      } catch (e) {
        setUsers(STAFF_LIST);
        usersRef.current = STAFF_LIST;
        localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(STAFF_LIST));
      }
    } else {
      setUsers(STAFF_LIST);
      usersRef.current = STAFF_LIST;
      localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(STAFF_LIST));
    }

    // Load Menu Permissions
    const savedPermissions = localStorage.getItem(LOCAL_STORAGE_KEY_PERMISSIONS);
    if (savedPermissions) {
      try {
        const parsed: MenuPermission[] = JSON.parse(savedPermissions);
        const mergedPermissions = normalizeMenuPermissionsList(parsed);
        setMenuPermissions(mergedPermissions);
        menuPermissionsRef.current = mergedPermissions;
      } catch (e) {
        setMenuPermissions(INITIAL_MENU_PERMISSIONS);
        menuPermissionsRef.current = INITIAL_MENU_PERMISSIONS;
      }
    } else {
      setMenuPermissions(INITIAL_MENU_PERMISSIONS);
      menuPermissionsRef.current = INITIAL_MENU_PERMISSIONS;
      localStorage.setItem(LOCAL_STORAGE_KEY_PERMISSIONS, JSON.stringify(INITIAL_MENU_PERMISSIONS));
    }

    // Load Active User
    const savedUser = localStorage.getItem(LOCAL_STORAGE_KEY_USER);
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        const match = loadedUsers.find(s => s.id === parsed.id);
        if (match) {
          setCurrentUser(match);
          currentUserRef.current = match;
        } else {
          const fallback = loadedUsers[0] || STAFF_LIST[0];
          setCurrentUser(fallback);
          currentUserRef.current = fallback;
          localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(fallback));
        }
      } catch (e) {
        const fallback = loadedUsers[0] || STAFF_LIST[0];
        setCurrentUser(fallback);
        currentUserRef.current = fallback;
      }
    } else {
      const fallback = loadedUsers[0] || STAFF_LIST[0];
      setCurrentUser(fallback);
      currentUserRef.current = fallback;
    }

    // Verify Firestore connectivity on boot & subscribe to Google Cloud Auth session
    void testConnection();
    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser || !fbUser.emailVerified) return;
      if (isManualSyncingRef.current || hydratedUidRef.current === fbUser.uid) return;

      hydratedUidRef.current = fbUser.uid;
      try {
        const cloud = await fetchWorkspaceFromFirestore(fbUser);
        const isCloudEmpty =
          cloud.suratMasuk.length === 0 &&
          cloud.suratKeluar.length === 0 &&
          cloud.users.length === 0 &&
          cloud.menuPermissions.length === 0;

        if (isCloudEmpty) {
          await syncWorkspaceToFirestore(fbUser, {
            suratMasuk: suratMasukRef.current,
            suratKeluar: suratKeluarRef.current,
            users: usersRef.current,
            menuPermissions: menuPermissionsRef.current,
            staffMemos: getLocalMemos(),
          });
          return;
        }

        if (cloud.suratMasuk.length > 0) {
          const localMap = new Map<string, SuratMasuk>(suratMasukRef.current.map(item => [item.id, item]));
          const mergedMasuk = normalizeSuratMasukList(
            cloud.suratMasuk.map(sm => {
              const localMatch = localMap.get(sm.id);
              return !sm.fileUrl && localMatch?.fileUrl ? { ...sm, fileUrl: localMatch.fileUrl } : sm;
            })
          );
          setSuratMasuk(mergedMasuk);
          localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(mergedMasuk));
        }

        if (cloud.suratKeluar.length > 0) {
          const localMap = new Map<string, SuratKeluar>(suratKeluarRef.current.map(item => [item.id, item]));
          const mergedKeluar = normalizeSuratKeluarList(
            cloud.suratKeluar.map(sk => {
              const localMatch = localMap.get(sk.id);
              return !sk.fileUrl && localMatch?.fileUrl ? { ...sk, fileUrl: localMatch.fileUrl } : sk;
            })
          );
          setSuratKeluar(mergedKeluar);
          localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(mergedKeluar));
        }

        if (cloud.users.length > 0) {
          const mergedUsers = normalizeUsersList(cloud.users);
          setUsers(mergedUsers);
          localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(mergedUsers));
          const updatedActive = mergedUsers.find(u => u.id === currentUserRef.current.id);
          if (updatedActive) {
            setCurrentUser(updatedActive);
            localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(updatedActive));
          }
        }

        if (cloud.menuPermissions.length > 0) {
          const mergedPerms = normalizeMenuPermissionsList(cloud.menuPermissions);
          setMenuPermissions(mergedPerms);
          localStorage.setItem(LOCAL_STORAGE_KEY_PERMISSIONS, JSON.stringify(mergedPerms));
        }

        if (cloud.staffMemos.length > 0) {
          localStorage.setItem(LOCAL_STORAGE_KEY_MEMOS, JSON.stringify(cloud.staffMemos));
          window.dispatchEvent(new Event('staff_memos_updated'));
        }
      } catch (err) {
        console.error('Failed loading workspace from Firestore:', err);
      }
    });

    return () => unsubscribeAuth();
  }, []);

  // Redirect if current tab is no longer permitted
  useEffect(() => {
    if (isLoggedIn && menuPermissions.length > 0) {
      const currentPerm = menuPermissions.find(p => p.menuId === activeTab);
      if (currentPerm && !currentPerm.roles.includes(currentUser.role)) {
        // Find first accessible tab
        const firstAccessible = menuPermissions.find(p => p.roles.includes(currentUser.role));
        if (firstAccessible) {
          setActiveTab(firstAccessible.menuId);
        } else {
          setActiveTab('dashboard'); // fallback
        }
      }
    }
  }, [currentUser.role, activeTab, menuPermissions, isLoggedIn]);

  const hasMenuAccess = (menuId: string): boolean => {
    const permission = menuPermissions.find(p => p.menuId === menuId);
    if (!permission) return true; // default to allow if not defined
    return permission.roles.includes(currentUser.role);
  };

  // 2. State Saving on Change
  const saveSuratMasuk = (data: SuratMasuk[]) => {
    setSuratMasuk(data);
    localStorage.setItem(LOCAL_STORAGE_KEY_MASUK, JSON.stringify(data));
  };

  const saveSuratKeluar = (data: SuratKeluar[]) => {
    setSuratKeluar(data);
    localStorage.setItem(LOCAL_STORAGE_KEY_KELUAR, JSON.stringify(data));
  };

  const saveMenuPermissions = (data: MenuPermission[]) => {
    setMenuPermissions(data);
    localStorage.setItem(LOCAL_STORAGE_KEY_PERMISSIONS, JSON.stringify(data));
    if (firebaseUser?.emailVerified) {
      void saveMenuPermissionsBatch(firebaseUser, data).catch((err) => {
        console.error('Failed saving menu permissions to Firestore:', err);
      });
    }
  };

  const saveUsers = (data: User[]) => {
    setUsers(data);
    localStorage.setItem(LOCAL_STORAGE_KEY_USERS, JSON.stringify(data));
  };

  const handleUserChange = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(user));
  };

  const handleLoginSuccess = (user: User) => {
    setIsLoggedIn(true);
    localStorage.setItem(LOCAL_STORAGE_KEY_AUTH, 'true');
    handleUserChange(user);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    localStorage.setItem(LOCAL_STORAGE_KEY_AUTH, 'false');
    setActiveTab('dashboard');
  };

  const handleAddUser = (newUser: User) => {
    const updated = [...users, newUser];
    saveUsers(updated);
    if (firebaseUser?.emailVerified) {
      void saveStaffAccountDoc(firebaseUser, newUser).catch((err) => {
        console.error('Failed saving new user to Firestore:', err);
      });
    }
  };

  const handleUpdateUser = (updatedUser: User) => {
    const updated = users.map(u => u.id === updatedUser.id ? updatedUser : u);
    saveUsers(updated);
    if (updatedUser.id === currentUser.id) {
      setCurrentUser(updatedUser);
      localStorage.setItem(LOCAL_STORAGE_KEY_USER, JSON.stringify(updatedUser));
    }
    if (firebaseUser?.emailVerified) {
      void saveStaffAccountDoc(firebaseUser, updatedUser).catch((err) => {
        console.error('Failed updating user in Firestore:', err);
      });
    }
  };

  const handleDeleteUser = (userId: string) => {
    const updated = users.filter(u => u.id !== userId);
    saveUsers(updated);
    if (firebaseUser?.emailVerified) {
      void deleteStaffAccountDoc(userId).catch((err) => {
        console.error('Failed deleting user from Firestore:', err);
      });
    }
  };

  // 3. Operations
  // Add new Incoming letter
  const handleAddSuratMasuk = (newSurat: SuratMasuk) => {
    const updated = [newSurat, ...suratMasuk];
    saveSuratMasuk(updated);
    if (firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, newSurat).catch((err) => {
        console.error('Failed saving SuratMasuk to Firestore:', err);
      });
    }
  };

  // Update Incoming letter (e.g. upload / change file)
  const handleUpdateSuratMasuk = (updatedSurat: SuratMasuk) => {
    const updated = suratMasuk.map(sm => sm.id === updatedSurat.id ? updatedSurat : sm);
    saveSuratMasuk(updated);
    if (firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, updatedSurat).catch((err) => {
        console.error('Failed updating SuratMasuk in Firestore:', err);
      });
    }
  };

  // Delete Incoming letter
  const handleDeleteSuratMasuk = (id: string) => {
    const updated = suratMasuk.filter(sm => sm.id !== id);
    saveSuratMasuk(updated);
    if (firebaseUser?.emailVerified) {
      void deleteSuratMasukDoc(id).catch((err) => {
        console.error('Failed deleting SuratMasuk from Firestore:', err);
      });
    }
  };

  // Sync linked incoming letter workflow stage when an outgoing letter changes status
  const syncLinkedSuratMasukWorkflow = (sk: SuratKeluar) => {
    if (!sk.suratMasukId) return;
    const today = new Date().toISOString().split('T')[0];

    let nextStage: IncomingWorkflowStage | null = null;
    let logLabel = '';
    let logActor = currentUser.name;

    if (sk.status === 'DRAFT' || sk.status === 'PERLU_REVISI') {
      nextStage = 'DITUNJUK_ADMIN_SURAT_KELUAR';
      logLabel = sk.status === 'PERLU_REVISI'
        ? `Surat Keluar dikembalikan Kepala UPP ke ${sk.adminPengetikLabel || 'Admin'} untuk revisi`
        : `${sk.adminPengetikLabel || 'Admin'} ditunjuk mengetik Surat Keluar`;
    } else if (sk.status === 'MENUNGGU_PEMERIKSAAN') {
      nextStage = 'MENUNGGU_PEMERIKSAAN_UPP';
      logLabel = 'Surat Keluar diajukan untuk diperiksa kembali Kepala UPP Umum dan Kerumahtanggaan';
    } else if (sk.status === 'SELESAI_DIPERIKSA' || sk.status === 'DIKIRIM') {
      nextStage = 'SELESAI_DIPERIKSA_UPP';
      logLabel = 'Surat Keluar selesai diperiksa kembali oleh Kepala UPP Umum dan Kerumahtanggaan';
      logActor = sk.diperiksaOleh || currentUser.name;
    } else if (sk.status === 'DIARSIPKAN') {
      nextStage = 'DIARSIPKAN';
      logLabel = `Surat Keluar & Berkas telah diarsipkan (${sk.noArsip || 'Arsip Resmi'})`;
      logActor = sk.diarsipkanOleh || currentUser.name;
    }

    if (!nextStage) return;

    let updatedTargetMasuk: SuratMasuk | null = null;
    const updatedMasuk = suratMasuk.map(sm => {
      if (sm.id !== sk.suratMasukId) return sm;
      const prevWf = sm.workflow || { stage: 'DITUNJUK_ADMIN_SURAT_KELUAR' as IncomingWorkflowStage };
      const updatedDisps = (sk.status === 'DIARSIPKAN' || sk.status === 'SELESAI_DIPERIKSA') && sm.disposisi
        ? sm.disposisi.map(d =>
            (!sk.disposisiId || d.id === sk.disposisiId)
              ? { ...d, status: 'SELESAI' as StatusTindakLanjut, tanggalSelesai: d.tanggalSelesai || today }
              : d
          )
        : sm.disposisi;

      updatedTargetMasuk = {
        ...sm,
        disposisi: updatedDisps,
        workflow: {
          ...prevWf,
          stage: nextStage!,
          suratKeluarId: sk.id,
          adminPengetikId: sk.pembuatId || prevWf.adminPengetikId,
          adminPengetikLabel: sk.adminPengetikLabel || prevWf.adminPengetikLabel,
          noArsip: sk.noArsip || prevWf.noArsip,
          tanggalDiarsipkan: sk.tanggalDiarsipkan || prevWf.tanggalDiarsipkan,
          diarsipkanOleh: sk.diarsipkanOleh || prevWf.diarsipkanOleh,
          history: [
            ...(prevWf.history || []),
            {
              stage: nextStage!,
              label: logLabel,
              actor: logActor,
              timestamp: today,
              note: sk.catatanPemeriksaanUpp
            }
          ]
        }
      };
      return updatedTargetMasuk;
    });
    saveSuratMasuk(updatedMasuk);
    if (updatedTargetMasuk && firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, updatedTargetMasuk).catch((err) => {
        console.error('Failed syncing linked SuratMasuk workflow to Firestore:', err);
      });
    }
  };

  // Add new Outgoing letter
  const handleAddSuratKeluar = (newSurat: SuratKeluar) => {
    const updated = [newSurat, ...suratKeluar];
    saveSuratKeluar(updated);
    syncLinkedSuratMasukWorkflow(newSurat);
    if (firebaseUser?.emailVerified) {
      void saveSuratKeluarDoc(firebaseUser, newSurat).catch((err) => {
        console.error('Failed saving SuratKeluar to Firestore:', err);
      });
    }
  };

  // Update Outgoing letter
  const handleUpdateSuratKeluar = (updatedSurat: SuratKeluar) => {
    const updated = suratKeluar.map(sk => sk.id === updatedSurat.id ? updatedSurat : sk);
    saveSuratKeluar(updated);
    syncLinkedSuratMasukWorkflow(updatedSurat);
    if (firebaseUser?.emailVerified) {
      void saveSuratKeluarDoc(firebaseUser, updatedSurat).catch((err) => {
        console.error('Failed updating SuratKeluar in Firestore:', err);
      });
    }
  };

  // Delete Outgoing letter
  const handleDeleteSuratKeluar = (id: string) => {
    const updated = suratKeluar.filter(sk => sk.id !== id);
    saveSuratKeluar(updated);
    if (firebaseUser?.emailVerified) {
      void deleteSuratKeluarDoc(id).catch((err) => {
        console.error('Failed deleting SuratKeluar from Firestore:', err);
      });
    }
  };

  // Update Outgoing letter status
  const handleUpdateStatusSuratKeluar = (suratId: string, status: StatusSuratKeluar) => {
    let changedSurat: SuratKeluar | null = null;
    const today = new Date().toISOString().split('T')[0];
    const updated = suratKeluar.map(sk => {
      if (sk.id === suratId) {
        const nextSk: SuratKeluar = {
          ...sk,
          status,
          tanggalDikirim: status === 'DIKIRIM' ? today : sk.tanggalDikirim,
          tanggalDiperiksa: status === 'SELESAI_DIPERIKSA' ? today : sk.tanggalDiperiksa,
          diperiksaOleh: status === 'SELESAI_DIPERIKSA' ? currentUser.name : sk.diperiksaOleh,
          tanggalDiarsipkan: status === 'DIARSIPKAN' ? today : sk.tanggalDiarsipkan,
          diarsipkanOleh: status === 'DIARSIPKAN' ? currentUser.name : sk.diarsipkanOleh,
        };
        changedSurat = nextSk;
        return nextSk;
      }
      return sk;
    });
    saveSuratKeluar(updated);
    if (changedSurat) {
      syncLinkedSuratMasukWorkflow(changedSurat);
      if (firebaseUser?.emailVerified) {
        void saveSuratKeluarDoc(firebaseUser, changedSurat).catch((err) => {
          console.error('Failed updating SuratKeluar status in Firestore:', err);
        });
      }
    }
  };

  // Add Disposition to Incoming Letter
  const handleAddDisposisi = (suratId: string, disposisi: Disposisi) => {
    let updatedTarget: SuratMasuk | null = null;
    const updated = suratMasuk.map(sm => {
      if (sm.id === suratId) {
        updatedTarget = {
          ...sm,
          disposisi: [...(sm.disposisi || []), disposisi]
        };
        return updatedTarget;
      }
      return sm;
    });
    saveSuratMasuk(updated);
    if (updatedTarget && firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, updatedTarget).catch((err) => {
        console.error('Failed saving disposisi to Firestore:', err);
      });
    }
  };

  // Update Disposition progress (for Staf/Kabid)
  const handleUpdateDisposisiStatus = (
    suratId: string, 
    disposisiId: string, 
    status: StatusTindakLanjut, 
    catatan?: string
  ) => {
    let updatedTarget: SuratMasuk | null = null;
    const updated = suratMasuk.map(sm => {
      if (sm.id === suratId && sm.disposisi) {
        const updatedDisposisi = sm.disposisi.map(disp => {
          if (disp.id === disposisiId) {
            return {
              ...disp,
              status,
              catatanTindakLanjut: catatan || disp.catatanTindakLanjut,
              tanggalSelesai: status === 'SELESAI' ? new Date().toISOString().split('T')[0] : disp.tanggalSelesai
            };
          }
          return disp;
        });
        updatedTarget = {
          ...sm,
          disposisi: updatedDisposisi
        };
        return updatedTarget;
      }
      return sm;
    });
    saveSuratMasuk(updated);
    if (updatedTarget && firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, updatedTarget).catch((err) => {
        console.error('Failed updating disposisi status in Firestore:', err);
      });
    }
  };

  // Delete Disposition from Incoming Letter
  const handleDeleteDisposisi = (suratId: string, disposisiId: string) => {
    let updatedTarget: SuratMasuk | null = null;
    const updated = suratMasuk.map(sm => {
      if (sm.id === suratId && sm.disposisi) {
        updatedTarget = {
          ...sm,
          disposisi: sm.disposisi.filter(disp => disp.id !== disposisiId)
        };
        return updatedTarget;
      }
      return sm;
    });
    saveSuratMasuk(updated);
    if (updatedTarget && firebaseUser?.emailVerified) {
      void saveSuratMasukDoc(firebaseUser, updatedTarget).catch((err) => {
        console.error('Failed deleting disposisi from Firestore:', err);
      });
    }
  };

  // Direct trigger to write disposition from dashboard quick items
  const handleSelectLetterForDisposisi = (letter: SuratMasuk) => {
    setSelectedLetterForDisposisi(letter);
    setActiveTab('surat-masuk');
  };

  const handleClearSelectedLetterForDisposisi = () => {
    setSelectedLetterForDisposisi(null);
  };

  // Count pending items for navigation badge
  const pendingDisposisiCount = suratMasuk
    .flatMap(sm => sm.disposisi || [])
    .filter(d => d.penerimaId === currentUser.id && d.status !== 'SELESAI').length;

  const pendingFormFillCount = suratMasuk
    .flatMap(sm => sm.disposisi || [])
    .filter(d => isDisposisiTargetedToUser(d, currentUser) && !isDisposisiFormFilled(d)).length;

  const totalUnassignedCount = suratMasuk.filter(sm => !sm.disposisi || sm.disposisi.length === 0).length;

  if (!isLoggedIn) {
    return <Login onLoginSuccess={handleLoginSuccess} users={users} />;
  }

  return (
    <div className="min-h-screen bg-[#F1F6FD] flex flex-col antialiased font-sans">
      
      {/* MOBILE TOP NAVBAR */}
      <header className="lg:hidden bg-gradient-to-r from-[#091E42] via-[#0D2B5C] to-[#123A78] text-white border-b border-blue-900/60 px-3 py-2.5 flex items-center justify-between sticky top-0 z-40 shadow-md">
        <div className="flex items-center gap-2.5">
          <div className="h-8 w-8 bg-white/15 p-0.5 rounded-full border border-white/25 flex items-center justify-center shrink-0">
            <GmitLogo className="h-full w-full" />
          </div>
          <div className="flex flex-col">
            <span className="font-heading font-black tracking-tight text-xs text-white leading-none">E-SURAT</span>
            <span className="text-[9px] font-bold text-sky-300 tracking-wider mt-0.5 uppercase">Sinode GMIT</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* User Profile Badge for Mobile */}
          <div 
            onClick={() => setIsMobileSidebarOpen(true)}
            className="flex items-center gap-1.5 bg-white/10 border border-white/20 px-2.5 py-1 rounded-full cursor-pointer hover:bg-white/20 transition-colors"
            title="Klik untuk buka menu profil"
          >
            <div className="h-5 w-5 bg-blue-500 text-white rounded-full flex items-center justify-center text-[9px] font-black uppercase ring-1 ring-white/30">
              {currentUser.name.charAt(0)}
            </div>
            <span className="text-[10px] font-bold text-white max-w-[80px] truncate">
              {currentUser.name.split(',')[0]}
            </span>
          </div>

          <NotificationCenter 
            suratMasukList={suratMasuk} 
            suratKeluarList={suratKeluar} 
            currentUser={currentUser}
            onNavigate={setActiveTab}
            onSelectLetter={handleSelectLetterForDisposisi}
          />

          <button
            onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
            className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white transition-colors cursor-pointer"
            id="mobile-menu-btn"
            aria-label="Toggle Navigation Menu"
          >
            {isMobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col lg:flex-row relative">
        
        {/* SIDEBAR NAVIGATION */}
        <aside className={`
          fixed lg:static inset-y-0 left-0 z-30
          w-64 bg-gradient-to-b from-[#091E42] via-[#0D2B5C] to-[#081A38] text-white flex flex-col justify-between
          transform ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0
          transition-transform duration-300 ease-in-out border-r border-blue-900/50 shadow-xl
        `}>
          {/* Sidebar Header */}
          <div className="p-5 pb-3">
            <div className="flex items-center gap-3 border-b border-white/10 pb-4">
              <div className="h-10 w-10 flex items-center justify-center overflow-hidden bg-white/15 p-1 rounded-full border border-white/25 shadow-xs shrink-0">
                <GmitLogo className="h-full w-full" />
              </div>
              <div>
                <h2 className="font-heading font-extrabold text-white text-sm tracking-wider leading-none">E-SURAT</h2>
                <span className="text-[10px] font-bold text-sky-300 uppercase tracking-widest mt-1 inline-block">Sinode GMIT</span>
              </div>
            </div>

            {/* Nav List */}
            <nav className="space-y-1.5 mt-6">
              {/* Dashboard Tab */}
              {hasMenuAccess('dashboard') && (
                <button
                  onClick={() => {
                    setActiveTab('dashboard');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'dashboard' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <LayoutDashboard className="h-4.5 w-4.5" />
                    <span>Dashboard Utama</span>
                  </div>
                </button>
              )}

              {/* Surat Masuk Tab */}
              {hasMenuAccess('surat-masuk') && (
                <button
                  onClick={() => {
                    setActiveTab('surat-masuk');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'surat-masuk' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox className="h-4.5 w-4.5" />
                    <span>Surat Masuk</span>
                  </div>
                  {/* Director's badge: count of unassigned letters */}
                  {currentUser.role === 'PIMPINAN' && totalUnassignedCount > 0 && (
                    <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full tabular-nums">
                      {totalUnassignedCount} baru
                    </span>
                  )}
                </button>
              )}

              {/* Surat Keluar Tab */}
              {hasMenuAccess('surat-keluar') && (
                <button
                  onClick={() => {
                    setActiveTab('surat-keluar');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'surat-keluar' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Send className="h-4.5 w-4.5" />
                    <span>Surat Keluar</span>
                  </div>
                </button>
              )}

              {/* Disposisi Tab */}
              {hasMenuAccess('disposisi') && (
                <button
                  onClick={() => {
                    setActiveTab('disposisi');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'disposisi' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="h-4.5 w-4.5" />
                    <span>
                      {currentUser.role === 'STAF' ? 'Kotak Disposisi' : 'Oversight Disposisi'}
                    </span>
                  </div>
                  {/* Badge if there are items assigned to current user or awaiting Form Disposisi */}
                  {currentUser.role === 'STAF' && pendingDisposisiCount > 0 && (
                    <span className="bg-amber-400 text-slate-950 text-[9px] font-bold px-1.5 py-0.5 rounded-full tabular-nums">
                      {pendingDisposisiCount} pending
                    </span>
                  )}
                  {currentUser.role === 'PIMPINAN' && pendingFormFillCount > 0 && (
                    <span className="bg-amber-400 text-slate-950 text-[9px] font-bold px-1.5 py-0.5 rounded-full tabular-nums">
                      {pendingFormFillCount} form
                    </span>
                  )}
                </button>
              )}

              {/* Data User Tab */}
              {hasMenuAccess('users') && (
                <button
                  onClick={() => {
                    setActiveTab('users');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'users' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Users className="h-4.5 w-4.5" />
                    <span>Data User / Pegawai</span>
                  </div>
                </button>
              )}

              {/* Cadangan Google Drive Tab */}
              {hasMenuAccess('google-drive') && (
                <button
                  onClick={() => {
                    setActiveTab('google-drive');
                    setIsMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs cursor-pointer smooth-transition ${
                    activeTab === 'google-drive' 
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white font-bold shadow-md shadow-blue-950/40 ring-1 ring-white/20' 
                      : 'text-blue-100/80 font-semibold hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <HardDrive className={`h-4.5 w-4.5 ${activeTab === 'google-drive' ? 'text-white' : 'text-sky-300'}`} />
                    <span>Cadangan Google Drive</span>
                  </div>
                </button>
              )}

              {/* Simpan Perubahan Permanen Button */}
              {hasMenuAccess('save-changes') && (
                <div className="pt-3 mt-3 border-t border-white/10">
                  <button
                    onClick={handleSaveAllChanges}
                    disabled={isSavingCloud}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 active:scale-95 disabled:opacity-70 text-white font-bold text-xs shadow-md shadow-emerald-950/30 transition cursor-pointer"
                    title={firebaseUser?.emailVerified ? `Tersambung Cloud (${firebaseUser.email}) — Klik untuk simpan permanen` : 'Simpan seluruh data secara permanen ke Cloud Firestore'}
                  >
                    {isSavingCloud ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : firebaseUser?.emailVerified ? (
                      <Cloud className="h-4 w-4" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    <span>{isSavingCloud ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                  </button>
                </div>
              )}

              {/* Logout Button */}
              <button
                onClick={() => {
                  handleLogout();
                  setIsMobileSidebarOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-200 hover:bg-rose-500/20 hover:text-white cursor-pointer smooth-transition mt-3 border border-rose-400/25"
              >
                <LogOut className="h-4.5 w-4.5" />
                <span>Log Out / Keluar</span>
              </button>
            </nav>
          </div>

          {/* Sidebar Footer Info */}
          <div className="p-4 border-t border-white/10">
            <div className="bg-white/8 backdrop-blur-xs p-3.5 rounded-xl border border-white/12">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Award className="h-4 w-4 text-sky-300 shrink-0" />
                <span>Majelis Sinode GMIT</span>
              </div>
              <p className="text-[10px] text-blue-200/80 mt-1 leading-relaxed">
                Tata naskah dinas elektronik & kearsipan terintegrasi.
              </p>
            </div>
          </div>
        </aside>

        {/* OVERLAY FOR MOBILE SIDEBAR */}
        {isMobileSidebarOpen && (
          <div 
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-20 lg:hidden"
          />
        )}

        {/* MAIN BODY WORKSPACE */}
        <main className="flex-1 p-3 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full space-y-4 sm:space-y-6 pb-24 lg:pb-8">
          
          {/* PERSISTENT APP HEADER / KOP DIGITAL */}
          <div className="bg-white border border-blue-100/90 rounded-2xl p-4 sm:p-5 shadow-sm relative overflow-hidden">
            {/* Blue gradient top accent */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-800 via-blue-600 to-sky-400" />
            
            <div className="flex flex-col md:flex-row items-center gap-3 sm:gap-5 pt-0.5">
              <div className="flex items-center gap-3 w-full md:w-auto">
                {/* Logo container */}
                <div className="p-1 bg-white border border-blue-100 rounded-full shadow-xs shrink-0">
                  <div className="h-12 w-12 sm:h-16 sm:w-16 bg-blue-50/60 flex items-center justify-center p-1 sm:p-1.5 rounded-full border border-dashed border-blue-200">
                    <GmitLogo className="h-full w-full" />
                  </div>
                </div>
                
                {/* Title for mobile */}
                <div className="flex-1 md:hidden">
                  <span className="text-[9px] font-extrabold tracking-widest text-blue-700 uppercase block">
                    Majelis Sinode GMIT
                  </span>
                  <h1 className="font-heading font-extrabold text-slate-900 text-sm leading-tight mt-0.5">
                    E-Surat Sinode GMIT
                  </h1>
                </div>

                {/* Address Toggle Button for Mobile */}
                <button
                  type="button"
                  onClick={() => setShowFullAddressMobile(!showFullAddressMobile)}
                  className="md:hidden text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg shrink-0 cursor-pointer hover:bg-blue-100 transition-colors"
                >
                  {showFullAddressMobile ? 'Sembunyikan' : 'Alamat Kop'}
                </button>
              </div>
              
              {/* Kop Text (Desktop & Expanded Mobile) */}
              <div className={`text-center md:text-left space-y-1 flex-1 ${showFullAddressMobile ? 'block' : 'hidden md:block'}`}>
                <div className="hidden md:flex flex-wrap items-center justify-center md:justify-start gap-2 text-[10px] font-extrabold tracking-widest uppercase">
                  <span className="text-blue-700">SINODE GEREJA MASEHI INJILI DI TIMOR (GMIT)</span>
                  <span className="text-blue-300">•</span>
                  <span className="text-sky-600">KANTOR MAJELIS SINODE</span>
                </div>
                <h1 className="hidden md:block font-heading font-extrabold text-slate-900 text-lg sm:text-xl leading-tight tracking-tight">
                  Sistem Informasi Administrasi Persuratan & Disposisi Elektronik
                </h1>
                <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed font-medium">
                  Jln. S. K. Lerik Kota Baru Telp. (0380) 8438423, Fax. 831182, E–mail: Infokom.gmit@yahoo.com , Sinodegmitkupang@gmail.com, Website: www.sinodegmit.or.id · <span className="text-slate-400 font-normal">Telepon: (0380) 8430030</span>
                </p>
              </div>
              
              {/* Right Side: Save Changes Button, Active Session Info & Notification Bell */}
              <div className="hidden md:flex items-center gap-3 border-l border-blue-100 pl-4">
                {hasMenuAccess('save-changes') && (
                  <button
                    onClick={handleSaveAllChanges}
                    disabled={isSavingCloud}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-70 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                    title={firebaseUser?.emailVerified ? `Cloud Firestore tersambung (${firebaseUser.email}) — Klik untuk simpan permanen` : 'Klik untuk menyimpan seluruh perubahan data secara permanen ke Cloud Firestore'}
                  >
                    {isSavingCloud ? (
                      <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
                    ) : firebaseUser?.emailVerified ? (
                      <Cloud className="h-4 w-4 shrink-0" />
                    ) : (
                      <Save className="h-4 w-4 shrink-0" />
                    )}
                    <span>{isSavingCloud ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                  </button>
                )}

                <NotificationCenter 
                  suratMasukList={suratMasuk} 
                  suratKeluarList={suratKeluar} 
                  currentUser={currentUser}
                  onNavigate={setActiveTab}
                  onSelectLetter={handleSelectLetterForDisposisi}
                />
                <div 
                  onClick={handleOpenProfileModal}
                  className="space-y-1 text-right group cursor-pointer p-1.5 rounded-xl hover:bg-blue-50/70 transition border border-transparent hover:border-blue-100"
                  title="Klik untuk ubah nama atau profil Anda"
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span className="text-xs font-extrabold text-slate-800 group-hover:text-blue-700 transition">{currentUser.name}</span>
                    <Edit3 className="h-3 w-3 text-slate-400 group-hover:text-blue-600 transition" />
                  </div>
                  <div className="text-[10px] text-slate-500 font-semibold">{currentUser.title}</div>
                  <span className="inline-flex items-center gap-1 text-[9px] font-extrabold bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-md uppercase tracking-wider">
                    {currentUser.role.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>
          
          {/* DYNAMIC VIEW RENDERING */}
          <div className="animate-fade-in duration-200">
            {activeTab === 'dashboard' && (
              <Dashboard 
                suratMasuk={suratMasuk} 
                suratKeluar={suratKeluar} 
                currentUser={currentUser}
                onNavigate={setActiveTab}
                onSelectLetterForDisposisi={handleSelectLetterForDisposisi}
              />
            )}

            {activeTab === 'surat-masuk' && (
              <SuratMasukList 
                suratMasukList={suratMasuk}
                currentUser={currentUser}
                onAddSuratMasuk={handleAddSuratMasuk}
                onUpdateSuratMasuk={handleUpdateSuratMasuk}
                onAddDisposisi={handleAddDisposisi}
                onDeleteDisposisi={handleDeleteDisposisi}
                onDeleteSuratMasuk={handleDeleteSuratMasuk}
                selectLetterForDisposisi={selectedLetterForDisposisi}
                clearSelectedLetterForDisposisi={handleClearSelectedLetterForDisposisi}
                users={users}
                onAddUser={handleAddUser}
                onAddSuratKeluar={handleAddSuratKeluar}
                suratKeluarList={suratKeluar}
              />
            )}

            {activeTab === 'surat-keluar' && (
              <SuratKeluarList 
                suratKeluarList={suratKeluar}
                currentUser={currentUser}
                onAddSuratKeluar={handleAddSuratKeluar}
                onUpdateSuratKeluar={handleUpdateSuratKeluar}
                onUpdateStatusSuratKeluar={handleUpdateStatusSuratKeluar}
                onDeleteSuratKeluar={handleDeleteSuratKeluar}
                users={users}
                suratMasukList={suratMasuk}
              />
            )}

            {activeTab === 'disposisi' && (
              <DisposisiList 
                suratMasukList={suratMasuk}
                currentUser={currentUser}
                onUpdateDisposisiStatus={handleUpdateDisposisiStatus}
                onDeleteDisposisi={handleDeleteDisposisi}
                users={users}
                onAddSuratKeluar={handleAddSuratKeluar}
                onUpdateSuratMasuk={handleUpdateSuratMasuk}
                suratKeluarList={suratKeluar}
              />
            )}

            {activeTab === 'users' && (
              <UserList 
                users={users}
                currentUser={currentUser}
                onAddUser={handleAddUser}
                onUpdateUser={handleUpdateUser}
                onDeleteUser={handleDeleteUser}
                menuPermissions={menuPermissions}
                onUpdateMenuPermissions={saveMenuPermissions}
              />
            )}

            {activeTab === 'google-drive' && (
              <GoogleDriveManager 
                suratMasukList={suratMasuk}
                suratKeluarList={suratKeluar}
              />
            )}
          </div>

        </main>
      </div>

      {/* FIXED MOBILE BOTTOM NAVIGATION BAR */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-blue-100 px-2 py-1.5 shadow-xl flex items-center justify-around select-none">
        {hasMenuAccess('dashboard') && (
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
              activeTab === 'dashboard' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <LayoutDashboard className={`h-5 w-5 ${activeTab === 'dashboard' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">Beranda</span>
          </button>
        )}

        {hasMenuAccess('surat-masuk') && (
          <button
            onClick={() => setActiveTab('surat-masuk')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all relative cursor-pointer ${
              activeTab === 'surat-masuk' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <Inbox className={`h-5 w-5 ${activeTab === 'surat-masuk' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">Surat Masuk</span>
            {currentUser.role === 'PIMPINAN' && totalUnassignedCount > 0 && (
              <span className="absolute top-0.5 right-3 h-2 w-2 bg-rose-500 rounded-full ring-2 ring-white" />
            )}
          </button>
        )}

        {hasMenuAccess('surat-keluar') && (
          <button
            onClick={() => setActiveTab('surat-keluar')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
              activeTab === 'surat-keluar' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <Send className={`h-5 w-5 ${activeTab === 'surat-keluar' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">Surat Keluar</span>
          </button>
        )}

        {hasMenuAccess('disposisi') && (
          <button
            onClick={() => setActiveTab('disposisi')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all relative cursor-pointer ${
              activeTab === 'disposisi' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <ClipboardList className={`h-5 w-5 ${activeTab === 'disposisi' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">Disposisi</span>
            {((currentUser.role === 'STAF' && pendingDisposisiCount > 0) || (currentUser.role === 'PIMPINAN' && pendingFormFillCount > 0)) && (
              <span className="absolute top-0.5 right-3 h-2 w-2 bg-amber-500 rounded-full ring-2 ring-white" />
            )}
          </button>
        )}

        {hasMenuAccess('users') && (
          <button
            onClick={() => setActiveTab('users')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
              activeTab === 'users' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <Users className={`h-5 w-5 ${activeTab === 'users' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">User</span>
          </button>
        )}

        {hasMenuAccess('google-drive') && (
          <button
            onClick={() => setActiveTab('google-drive')}
            className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all cursor-pointer ${
              activeTab === 'google-drive' ? 'text-blue-600 font-extrabold bg-blue-50/80' : 'text-slate-500 hover:text-blue-700'
            }`}
          >
            <HardDrive className={`h-5 w-5 ${activeTab === 'google-drive' ? 'text-blue-600 scale-105' : ''}`} />
            <span className="text-[10px] mt-0.5">Drive</span>
          </button>
        )}
      </nav>

      {/* FOOTER */}
      <footer className="bg-white/90 border-t border-blue-100 py-3 px-4 text-center text-[10px] text-slate-500 mb-14 lg:mb-0">
        <p>© 2026 Kantor Sinode GMIT - Sistem Informasi Tata Kelola Surat & Kearsipan Elektronik Sinode GMIT</p>
      </footer>

      {/* MODAL EDIT PROFIL PENGGUNA (SAYA) */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-blue-100 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400" />
            <button
              onClick={() => setIsProfileModalOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-blue-50 transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 border-b border-blue-100 pb-4 mb-4">
              <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl border border-blue-100">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800 text-base">Edit Nama & Profil Saya</h3>
                <p className="text-xs text-slate-500">Perubahan nama dan data akun akan disimpan secara permanen.</p>
              </div>
            </div>

            {profileSuccessMsg && (
              <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{profileSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleSaveProfileSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Nama Lengkap & Gelar <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={editProfileName}
                  onChange={(e) => setEditProfileName(e.target.value)}
                  placeholder="Contoh: Pdt. Edward Syistha Dethan, M.Th."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">Jabatan <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  value={editProfileTitle}
                  onChange={(e) => setEditProfileTitle(e.target.value)}
                  placeholder="Contoh: Ketua Sinode GMIT / Administrator Utama"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Role / Peranan Sistem <span className="text-red-500">*</span></label>
                  <select
                    value={editProfileRole}
                    onChange={(e) => setEditProfileRole(e.target.value as UserRole)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-blue-700 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
                  >
                    <option value="ADMIN">ADMIN (Akses Penuh)</option>
                    <option value="PIMPINAN">PIMPINAN (Disposisi)</option>
                    <option value="STAF">STAF (Pelaksana)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Status Akun <span className="text-red-500">*</span></label>
                  <select
                    value={editProfileStatus}
                    onChange={(e) => setEditProfileStatus(e.target.value as 'AKTIF' | 'NON_AKTIF')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer"
                  >
                    <option value="AKTIF">AKTIF (Dapat Login)</option>
                    <option value="NON_AKTIF">NON_AKTIF (Diarsipkan)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Username <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={editProfileUsername}
                    onChange={(e) => setEditProfileUsername(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                    <Key className="h-3.5 w-3.5 text-blue-600" />
                    <span>Kata Sandi / Password <span className="text-red-500">*</span></span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editProfilePassword}
                    onChange={(e) => setEditProfilePassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">NIP (Opsional)</label>
                <input
                  type="text"
                  value={editProfileNip}
                  onChange={(e) => setEditProfileNip(e.target.value)}
                  placeholder="1978..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl py-2 px-3 text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-sm transition cursor-pointer"
                >
                  Simpan Permanen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ACTIVE NOTIFICATION TOAST BANNER (ISI PESAN DITAMPILKAN SECARA OTOMATIS) */}
      <NotificationToastBanner 
        onNavigate={setActiveTab} 
        onOpenLetter={(letterId) => {
          const matched = suratMasuk.find(s => s.id === letterId);
          if (matched) handleSelectLetterForDisposisi(matched);
        }} 
      />

      {/* FLOATING SAVE SUCCESS TOAST NOTIFICATION */}
      {saveSuccessToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B2249] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-blue-700/60 flex items-center gap-3 animate-slide-up">
          <Check className="h-5 w-5 text-emerald-400 shrink-0" />
          <span className="text-xs font-semibold text-blue-50">{saveSuccessToast}</span>
          <button 
            onClick={() => setSaveSuccessToast(null)} 
            className="p-1 hover:bg-white/10 rounded-lg text-blue-200 hover:text-white cursor-pointer ml-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

    </div>
  );
}
