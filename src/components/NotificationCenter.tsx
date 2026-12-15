import React, { useState, useEffect, useRef } from 'react';
import { 
  Bell, 
  BellRing,
  Trash2, 
  CheckCheck, 
  Calendar, 
  AlertTriangle, 
  Clock, 
  Plus, 
  X, 
  Info, 
  Sparkles, 
  FileText, 
  Mail,
  CheckCircle,
  AlertCircle,
  Volume2,
  VolumeX,
  Monitor,
  MessageSquare,
  Copy,
  Check,
  Send,
  ExternalLink
} from 'lucide-react';
import {
  User,
  SuratMasuk,
  SuratKeluar,
  UserNotification,
  ManualReminder,
  isDisposisiTargetedToUser,
  isDisposisiFormFilled
} from '../types';
import { 
  playNotificationSound, 
  getDesktopNotificationPermission, 
  requestDesktopNotificationPermission, 
  showDesktopNotification,
  triggerAppNotification 
} from '../utils/notificationService';
import { auth } from '../firebase';
import {
  fetchUserRemindersFromFirestore,
  saveUserReminderDoc,
  deleteUserReminderDoc,
  saveStaffMemoDoc
} from '../services/firestorePersistence';

interface NotificationCenterProps {
  suratMasukList: SuratMasuk[];
  suratKeluarList: SuratKeluar[];
  currentUser: User;
  onNavigate: (tabId: string) => void;
  onSelectLetter?: (letter: SuratMasuk) => void;
}

export default function NotificationCenter({
  suratMasukList,
  suratKeluarList,
  currentUser,
  onNavigate,
  onSelectLetter
}: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [manualReminders, setManualReminders] = useState<ManualReminder[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [staffMemos, setStaffMemos] = useState<any[]>([]);
  
  // Notification Active Settings
  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem('esurat_notif_sound') !== 'false';
  });
  const [desktopPermission, setDesktopPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    return getDesktopNotificationPermission();
  });
  const [selectedDetailNotif, setSelectedDetailNotif] = useState<UserNotification | null>(null);
  const [hasCopiedMessage, setHasCopiedMessage] = useState(false);

  // Test notification simulation form state
  const [showTestForm, setShowTestForm] = useState(false);
  const [testTitle, setTestTitle] = useState('Disposisi Mendesak: Rapat Sinode GMIT');
  const [testMessage, setTestMessage] = useState('Mohon telaah dan persiapkan berkas laporan pertanggungjawaban program kerja sebelum pukul 14:00 WITA.');
  const [testType, setTestType] = useState<'DISPOSISI_BARU' | 'SURAT_MASUK_BARU' | 'DISPOSISI_DEADLINE'>('DISPOSISI_BARU');

  // Custom reminder form state
  const [showAddReminder, setShowAddReminder] = useState(false);
  const [reminderNote, setReminderNote] = useState('');
  const [reminderDate, setReminderDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });
  const [reminderTime, setReminderTime] = useState('09:00');
  const [selectedSuratId, setSelectedSuratId] = useState('');
  const [reminderError, setReminderError] = useState<string | null>(null);

  // Track toasts already shown to prevent continuous re-toasting
  const shownToastIdsRef = useRef<Set<string>>(new Set());

  // Storage keys
  const LOCAL_STORAGE_REMINDERS_KEY = `esurat_reminders_user_${currentUser.id}`;
  const LOCAL_STORAGE_READ_NOTIFS_KEY = `esurat_read_notifs_user_${currentUser.id}`;
  const LOCAL_STORAGE_DISMISSED_NOTIFS_KEY = `esurat_dismissed_notifs_user_${currentUser.id}`;

  // Toggle Sound Setting
  const handleToggleSound = () => {
    const nextVal = !soundEnabled;
    setSoundEnabled(nextVal);
    localStorage.setItem('esurat_notif_sound', nextVal ? 'true' : 'false');
    if (nextVal) {
      playNotificationSound();
    }
  };

  // Request Desktop Notification Permission
  const handleRequestDesktopPermission = async () => {
    const res = await requestDesktopNotificationPermission();
    setDesktopPermission(res);
    if (res === 'granted') {
      showDesktopNotification(
        '🔔 Notifikasi Desktop GMIT Aktif',
        'Notifikasi sistem persuratan Sinode GMIT kini telah aktif di perangkat Anda beserta isi pesan lengkap.'
      );
    }
  };

  // 1. Load manual reminders & read/dismissed states from localStorage
  useEffect(() => {
    const savedReminders = localStorage.getItem(LOCAL_STORAGE_REMINDERS_KEY);
    if (savedReminders) {
      try {
        setManualReminders(JSON.parse(savedReminders));
      } catch (e) {
        console.error('Failed to parse reminders', e);
      }
    } else {
      setManualReminders([]);
    }

    const savedRead = localStorage.getItem(LOCAL_STORAGE_READ_NOTIFS_KEY);
    if (savedRead) {
      try { setReadIds(JSON.parse(savedRead)); } catch (e) {}
    } else {
      setReadIds([]);
    }

    const savedDismissed = localStorage.getItem(LOCAL_STORAGE_DISMISSED_NOTIFS_KEY);
    if (savedDismissed) {
      try { setDismissedIds(JSON.parse(savedDismissed)); } catch (e) {}
    } else {
      setDismissedIds([]);
    }

    if (auth.currentUser?.emailVerified) {
      void fetchUserRemindersFromFirestore(auth.currentUser)
        .then((cloudReminders) => {
          const userCloud = cloudReminders.filter(r => r.userId === currentUser.id);
          if (userCloud.length > 0) {
            setManualReminders(userCloud);
            localStorage.setItem(LOCAL_STORAGE_REMINDERS_KEY, JSON.stringify(userCloud));
          }
        })
        .catch((err) => {
          console.error('Failed loading reminders from Firestore:', err);
        });
    }
  }, [currentUser.id]);

  // Load and listen to staff memos
  useEffect(() => {
    const loadMemos = () => {
      const savedMemosStr = localStorage.getItem('esurat_staff_memos');
      if (savedMemosStr) {
        try {
          setStaffMemos(JSON.parse(savedMemosStr));
        } catch (e) {
          setStaffMemos([]);
        }
      } else {
        setStaffMemos([]);
      }
    };

    loadMemos();

    const handleStorageChange = () => {
      loadMemos();
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('staff_memos_updated', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('staff_memos_updated', handleStorageChange);
    };
  }, []);

  // Save manual reminders helper
  const saveManualReminders = (items: ManualReminder[]) => {
    setManualReminders(items);
    localStorage.setItem(LOCAL_STORAGE_REMINDERS_KEY, JSON.stringify(items));
  };

  // 2. Compute live auto-generated notifications + trigger manual reminders
  useEffect(() => {
    const generated: UserNotification[] = [];
    const todayStr = new Date().toISOString().split('T')[0];

    // --- AUTO-GENERATION LOGIC BASED ON USER ROLE ---

    // A. For STAF: Disposisi alerts
    if (currentUser.role === 'STAF') {
      suratMasukList.forEach(sm => {
        if (sm.disposisi) {
          sm.disposisi.forEach(d => {
            if (d.penerimaId === currentUser.id) {
              const uniqueId = `auto-disp-${d.id}-${d.status}`;
              const instruksiLabel = isDisposisiFormFilled(d)
                ? `"${d.instruksi}"`
                : '"Menunggu pengisian Form Disposisi oleh Pimpinan"';
              
              // 1. If status is BELUM_DIPROSES, show new disposition alert
              if (d.status === 'BELUM_DIPROSES') {
                generated.push({
                  id: `${uniqueId}-new`,
                  userId: currentUser.id,
                  title: 'Disposisi Baru Diterima 📥',
                  message: `Anda menerima instruksi disposisi dari Pimpinan perihal "${sm.perihal}". Instruksi lengkap: ${instruksiLabel}. Batas waktu penyelesaian: ${d.batasWaktu}.`,
                  type: 'DISPOSISI_BARU',
                  timestamp: d.tanggalDisposisi,
                  isRead: readIds.includes(`${uniqueId}-new`),
                  linkToTab: 'disposisi',
                  relatedId: sm.id
                });
              }

              // 2. Deadline alert (not completed yet)
              if (d.status !== 'SELESAI') {
                const deadlineDate = new Date(d.batasWaktu);
                const todayDate = new Date(todayStr);
                const diffTime = deadlineDate.getTime() - todayDate.getTime();
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

                if (diffDays < 0) {
                  generated.push({
                    id: `${uniqueId}-overdue`,
                    userId: currentUser.id,
                    title: '⚠️ Disposisi Terlambat (Overdue)',
                    message: `Disposisi perihal "${sm.perihal}" telah melewati batas waktu tanggal ${d.batasWaktu}. Instruksi: ${instruksiLabel}. Segera tindak lanjuti dan laporkan perkembangan!`,
                    type: 'DISPOSISI_DEADLINE',
                    timestamp: d.batasWaktu,
                    isRead: readIds.includes(`${uniqueId}-overdue`),
                    linkToTab: 'disposisi',
                    relatedId: sm.id
                  });
                } else if (diffDays === 0) {
                  generated.push({
                    id: `${uniqueId}-today`,
                    userId: currentUser.id,
                    title: '⏰ Disposisi Jatuh Tempo Hari Ini!',
                    message: `Disposisi perihal "${sm.perihal}" harus diselesaikan hari ini (${d.batasWaktu}). Instruksi: ${instruksiLabel}.`,
                    type: 'DISPOSISI_DEADLINE',
                    timestamp: d.batasWaktu,
                    isRead: readIds.includes(`${uniqueId}-today`),
                    linkToTab: 'disposisi',
                    relatedId: sm.id
                  });
                } else if (diffDays <= 2) {
                  generated.push({
                    id: `${uniqueId}-warning`,
                    userId: currentUser.id,
                    title: '⏳ Batas Waktu Disposisi Mendekat',
                    message: `Disposisi perihal "${sm.perihal}" jatuh tempo dalam ${diffDays} hari lagi (${d.batasWaktu}). Instruksi: ${instruksiLabel}.`,
                    type: 'DISPOSISI_DEADLINE',
                    timestamp: d.batasWaktu,
                    isRead: readIds.includes(`${uniqueId}-warning`),
                    linkToTab: 'disposisi',
                    relatedId: sm.id
                  });
                }
              }
            }
          });
        }
      });
    }

    // B. For PIMPINAN: Letters awaiting disposition or directed Form Disposisi awaiting fill
    if (currentUser.role === 'PIMPINAN') {
      suratMasukList.forEach(sm => {
        const hasDisposisi = sm.disposisi && sm.disposisi.length > 0;
        if (!hasDisposisi) {
          const uniqueId = `auto-need-disp-${sm.id}`;
          generated.push({
            id: uniqueId,
            userId: currentUser.id,
            title: 'Surat Masuk Menunggu Disposisi ✉️',
            message: `Surat masuk dari instansi "${sm.asalSurat}" dengan nomor ${sm.noSurat} perihal "${sm.perihal}" belum didisposisikan kepada pejabat/staf pelaksana.`,
            type: 'SURAT_MASUK_BARU',
            timestamp: sm.tanggalDiterima,
            isRead: readIds.includes(uniqueId),
            linkToTab: 'surat-masuk',
            relatedId: sm.id
          });
        } else {
          sm.disposisi?.forEach(d => {
            if (isDisposisiTargetedToUser(d, currentUser) && !isDisposisiFormFilled(d)) {
              const uniqueId = `auto-fill-form-${d.id}`;
              generated.push({
                id: uniqueId,
                userId: currentUser.id,
                title: 'Form Disposisi Menunggu Diisi 📝',
                message: `Surat "${sm.perihal}" (${sm.noSurat}) telah diarahkan ke ${d.tujuanPimpinan?.join(', ') || currentUser.title}. Silakan isi Form Disposisi pada menu Daftar Disposisi Surat Masuk.`,
                type: 'DISPOSISI_BARU',
                timestamp: d.tanggalDisposisi,
                isRead: readIds.includes(uniqueId),
                linkToTab: 'disposisi',
                relatedId: sm.id
              });
            }
          });
        }
      });
    }

    // C. For ADMIN / SEKRETARIS: Draft & Overview alerts
    if (currentUser.role === 'ADMIN') {
      // Unassigned letters overview
      suratMasukList.forEach(sm => {
        const hasDisposisi = sm.disposisi && sm.disposisi.length > 0;
        if (!hasDisposisi) {
          const uniqueId = `auto-admin-need-disp-${sm.id}`;
          generated.push({
            id: uniqueId,
            userId: currentUser.id,
            title: 'Saran Disposisi Pimpinan 📝',
            message: `Surat masuk dari "${sm.asalSurat}" nomor ${sm.noSurat} perihal "${sm.perihal}" belum didelegasikan oleh Pimpinan.`,
            type: 'SURAT_MASUK_BARU',
            timestamp: sm.tanggalDiterima,
            isRead: readIds.includes(uniqueId),
            linkToTab: 'surat-masuk',
            relatedId: sm.id
          });
        }
      });

      // Draft letters alert
      suratKeluarList.forEach(sk => {
        if (sk.status === 'DRAFT') {
          const uniqueId = `auto-draft-${sk.id}`;
          generated.push({
            id: uniqueId,
            userId: currentUser.id,
            title: 'Draf Surat Keluar Siap Kirim 📑',
            message: `Surat Keluar nomor ${sk.noSurat} tujuan "${sk.penerima}" perihal "${sk.perihal}" masih berstatus Draf dan siap diproses lebih lanjut.`,
            type: 'SURAT_KELUAR_BARU',
            timestamp: sk.tanggalSurat,
            isRead: readIds.includes(uniqueId),
            linkToTab: 'surat-keluar',
            relatedId: sk.id
          });
        }
      });
    }

    // D. PROCESS MANUAL REMINDERS
    manualReminders.forEach(rem => {
      const isPastOrToday = rem.reminderDate <= todayStr;
      if (isPastOrToday) {
        const uniqueId = `manual-rem-${rem.id}`;
        generated.push({
          id: uniqueId,
          userId: currentUser.id,
          title: '📌 Pengingat Jadwal / Agenda',
          message: rem.suratPerihal 
            ? `${rem.note} (Terkait Surat No. ${rem.suratNo}: "${rem.suratPerihal}")` 
            : rem.note,
          type: 'PENGINGAT_MANUAL',
          timestamp: rem.reminderDate,
          isRead: readIds.includes(uniqueId),
          linkToTab: rem.suratId ? 'surat-masuk' : undefined,
          relatedId: rem.suratId
        });
      }
    });

    // E. PROCESS STAFF MEMOS
    staffMemos.forEach(memo => {
      const isRecipient = memo.recipientId === 'ALL' || memo.recipientId === currentUser.id;
      if (isRecipient) {
        const uniqueId = `memo-${memo.id}`;
        const isMemoRead = memo.isReadBy?.includes(currentUser.id) || readIds.includes(uniqueId);
        
        generated.push({
          id: uniqueId,
          userId: currentUser.id,
          title: memo.priority === 'URGENT' ? '🚨 MEMO URGENT STAF' : memo.priority === 'PENTING' ? '⚠️ Memo Penting Staf' : '📢 Memo / Notifikasi Staf',
          message: `${memo.title}: "${memo.message}" (Pengirim: ${memo.senderName})`,
          type: memo.priority === 'URGENT' ? 'DISPOSISI_DEADLINE' : 'SURAT_MASUK_BARU',
          timestamp: memo.timestamp,
          isRead: isMemoRead,
          linkToTab: 'dashboard',
          relatedId: memo.id
        });
      }
    });

    // Filter out dismissed notifications
    const activeNotifications = generated.filter(notif => !dismissedIds.includes(notif.id));
    
    // Sort so unread and urgent items are on top, then by date descending
    activeNotifications.sort((a, b) => {
      if (a.isRead !== b.isRead) {
        return a.isRead ? 1 : -1;
      }
      return b.timestamp.localeCompare(a.timestamp);
    });

    setNotifications(activeNotifications);

    // ACTIVATE NOTIFICATION TOAST: Show the newest unread notification on screen with its message content!
    const newestUnread = activeNotifications.find(n => !n.isRead);
    if (newestUnread && !shownToastIdsRef.current.has(newestUnread.id)) {
      shownToastIdsRef.current.add(newestUnread.id);
      
      // Delay slightly so DOM and listeners are ready
      const timer = setTimeout(() => {
        triggerAppNotification({
          title: newestUnread.title,
          message: newestUnread.message,
          type: newestUnread.type,
          linkToTab: newestUnread.linkToTab,
          relatedId: newestUnread.relatedId
        });
      }, 700);

      return () => clearTimeout(timer);
    }
  }, [suratMasukList, suratKeluarList, currentUser.id, manualReminders, readIds, dismissedIds, staffMemos]);

  // Check count of unread notifications
  const unreadCount = notifications.filter(n => !n.isRead).length;

  // Toggle notification as read
  const handleMarkAsRead = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!readIds.includes(id)) {
      const updated = [...readIds, id];
      setReadIds(updated);
      localStorage.setItem(LOCAL_STORAGE_READ_NOTIFS_KEY, JSON.stringify(updated));
    }
  };

  // Mark all notifications as read
  const handleMarkAllAsRead = () => {
    const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
    const updated = [...readIds, ...unreadIds];
    setReadIds(updated);
    localStorage.setItem(LOCAL_STORAGE_READ_NOTIFS_KEY, JSON.stringify(updated));
  };

  // Dismiss / Delete a single notification
  const handleDismiss = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!dismissedIds.includes(id)) {
      const updated = [...dismissedIds, id];
      setDismissedIds(updated);
      localStorage.setItem(LOCAL_STORAGE_DISMISSED_NOTIFS_KEY, JSON.stringify(updated));
    }
  };

  // Clear all notifications
  const handleClearAll = () => {
    const currentActiveIds = notifications.map(n => n.id);
    const updated = [...dismissedIds, ...currentActiveIds];
    setDismissedIds(updated);
    localStorage.setItem(LOCAL_STORAGE_DISMISSED_NOTIFS_KEY, JSON.stringify(updated));
  };

  // Create custom reminder
  const handleAddCustomReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderNote.trim()) {
      setReminderError('Tulis catatan pengingat terlebih dahulu!');
      return;
    }
    setReminderError(null);

    const relatedSurat = suratMasukList.find(s => s.id === selectedSuratId);

    const newReminder: ManualReminder = {
      id: `rem-${Date.now()}`,
      userId: currentUser.id,
      suratId: relatedSurat?.id,
      suratNo: relatedSurat?.noSurat,
      suratPerihal: relatedSurat?.perihal,
      note: reminderNote,
      reminderDate: reminderDate,
      reminderTime: reminderTime,
      createdAt: new Date().toISOString(),
      isTriggered: false
    };

    saveManualReminders([newReminder, ...manualReminders]);
    if (auth.currentUser?.emailVerified) {
      void saveUserReminderDoc(auth.currentUser, newReminder).catch((err) => {
        console.error('Failed saving reminder to Firestore:', err);
      });
    }
    setReminderNote('');
    setSelectedSuratId('');
    setShowAddReminder(false);

    // Trigger instant toast with message content
    triggerAppNotification({
      title: '📌 Pengingat Baru Dijadwalkan',
      message: `Agenda pengingat disimpan: "${newReminder.note}". Diingatkan pada tanggal ${newReminder.reminderDate}.`,
      type: 'PENGINGAT_MANUAL'
    });
  };

  // Delete manual reminder
  const handleDeleteReminder = (id: string) => {
    const updated = manualReminders.filter(r => r.id !== id);
    saveManualReminders(updated);
    if (auth.currentUser?.emailVerified) {
      void deleteUserReminderDoc(id).catch((err) => {
        console.error('Failed deleting reminder from Firestore:', err);
      });
    }
  };

  // Test notification simulation handler
  const handleTriggerTestNotification = (e: React.FormEvent) => {
    e.preventDefault();
    triggerAppNotification({
      title: testTitle,
      message: testMessage,
      type: testType,
      linkToTab: testType === 'DISPOSISI_BARU' ? 'disposisi' : 'surat-masuk'
    });
    setShowTestForm(false);
  };

  // Handle click on notification
  const handleNotificationClick = (notif: UserNotification) => {
    handleMarkAsRead(notif.id);
    setIsOpen(false);
    
    if (notif.id.startsWith('memo-')) {
      const memoId = notif.id.replace('memo-', '');
      const savedMemosStr = localStorage.getItem('esurat_staff_memos');
      if (savedMemosStr) {
        try {
          const memos = JSON.parse(savedMemosStr);
          let updatedMemoDoc: any = null;
          const updated = memos.map((m: any) => {
            if (m.id === memoId) {
              const reads = m.isReadBy || [];
              if (!reads.includes(currentUser.id)) {
                updatedMemoDoc = { ...m, isReadBy: [...reads, currentUser.id] };
                return updatedMemoDoc;
              }
            }
            return m;
          });
          localStorage.setItem('esurat_staff_memos', JSON.stringify(updated));
          window.dispatchEvent(new Event('staff_memos_updated'));
          if (updatedMemoDoc && auth.currentUser?.emailVerified) {
            void saveStaffMemoDoc(auth.currentUser, updatedMemoDoc).catch((err) => {
              console.error('Failed syncing memo read state:', err);
            });
          }
        } catch (e) {}
      }
    }
    
    if (notif.linkToTab) {
      onNavigate(notif.linkToTab);
      
      if (notif.relatedId && onSelectLetter) {
        const matchedSurat = suratMasukList.find(s => s.id === notif.relatedId);
        if (matchedSurat) {
          setTimeout(() => {
            onSelectLetter(matchedSurat);
          }, 100);
        }
      }
    }
  };

  const handleCopyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    setHasCopiedMessage(true);
    setTimeout(() => setHasCopiedMessage(false), 2000);
  };

  return (
    <div className="relative inline-block" id="notification-bell-container">
      {/* BELL TRIGGER BUTTON */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 bg-blue-50 text-blue-700 hover:bg-blue-100 hover:text-blue-900 border border-blue-200 rounded-full cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500/30 flex items-center justify-center group shadow-2xs"
        id="notification-bell-btn"
        title="Buka Pusat Notifikasi & Pesan E-Surat"
      >
        <Bell className={`h-5 w-5 ${unreadCount > 0 ? 'text-blue-700' : 'text-blue-600'}`} />
        
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-black text-white ring-2 ring-white shadow-xs tabular-nums">
            {unreadCount}
          </span>
        ) : (
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-1 ring-white" title="Notifikasi Aktif" />
        )}
      </button>

      {/* DROPDOWN OVERLAY PANEL */}
      {isOpen && (
        <>
          {/* Transparent clickaway shield */}
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          
          <div className="absolute right-0 mt-3 w-[360px] sm:w-[450px] bg-white rounded-2xl border border-blue-200 shadow-2xl z-50 overflow-hidden transform origin-top-right transition-all animate-fade-in divide-y divide-blue-100">
            
            {/* Header with Title and Global Actions */}
            <div className="p-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="bg-blue-500/40 border border-white/20 text-white p-2 rounded-xl shadow-xs">
                  <BellRing className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-extrabold text-white text-xs sm:text-sm">Notifikasi & Pesan</h3>
                    <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-200 border border-emerald-400/35 text-[9px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                      Aktif
                    </span>
                  </div>
                  <p className="text-[10px] text-blue-100/80 font-medium">Pengingat berkas & instruksi surat Sinode GMIT</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllAsRead}
                    className="p-1.5 text-blue-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                    title="Tandai semua pesan sudah dibaca"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                )}
                {notifications.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="p-1.5 text-blue-200 hover:text-rose-300 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                    title="Hapus semua notifikasi dari daftar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 text-blue-200 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer ml-1"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* NOTIFICATION SETTINGS & CONTROLS TOOLBAR */}
            <div className="px-4 py-2.5 bg-blue-50/50 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2 text-[10px]">
              <div className="flex items-center gap-2">
                {desktopPermission === 'granted' ? (
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg">
                    <Monitor className="h-3 w-3" />
                    Desktop: Aktif
                  </span>
                ) : (
                  <button
                    onClick={handleRequestDesktopPermission}
                    className="inline-flex items-center gap-1 text-blue-700 hover:text-blue-900 font-bold bg-white hover:bg-blue-100 border border-blue-200 px-2 py-1 rounded-lg transition cursor-pointer"
                    title="Klik untuk mengaktifkan notifikasi pop-up desktop di browser Anda"
                  >
                    <Monitor className="h-3 w-3 text-blue-600" />
                    <span>Aktifkan Desktop</span>
                  </button>
                )}

                <button
                  onClick={handleToggleSound}
                  className={`inline-flex items-center gap-1 font-bold px-2 py-1 rounded-lg border transition cursor-pointer ${
                    soundEnabled 
                      ? 'bg-amber-50 text-amber-800 border-amber-200' 
                      : 'bg-white text-slate-500 border-slate-200'
                  }`}
                  title={soundEnabled ? 'Suara notifikasi aktif (klik untuk bisukan)' : 'Suara notifikasi bisu (klik untuk aktifkan)'}
                >
                  {soundEnabled ? <Volume2 className="h-3 w-3 text-amber-600" /> : <VolumeX className="h-3 w-3" />}
                  <span>{soundEnabled ? 'Suara: On' : 'Suara: Off'}</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowTestForm(!showTestForm)}
                  className="inline-flex items-center gap-1 font-bold text-slate-700 bg-white hover:bg-blue-50 px-2 py-1 rounded-lg border border-blue-200 transition cursor-pointer"
                  title="Simulasikan dan uji tampilnya pesan notifikasi"
                >
                  <Send className="h-2.5 w-2.5 text-blue-600" />
                  <span>Uji Pesan</span>
                </button>
                <button
                  onClick={() => setShowAddReminder(!showAddReminder)}
                  className="inline-flex items-center gap-1 font-bold text-blue-700 bg-white hover:bg-blue-50 px-2 py-1 rounded-lg border border-blue-200 transition cursor-pointer"
                >
                  <Plus className="h-2.5 w-2.5" />
                  <span>Pengingat</span>
                </button>
              </div>
            </div>

            {/* TEST NOTIFICATION FORM (SIMULATOR PESAN) */}
            {showTestForm && (
              <form onSubmit={handleTriggerTestNotification} className="p-3.5 bg-blue-50/70 border-b border-blue-200 space-y-2.5 text-xs animate-slide-down">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-blue-900 text-[11px] flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                    Uji Tampil Pesan Notifikasi Baru
                  </h4>
                  <button 
                    type="button" 
                    onClick={() => setShowTestForm(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">Judul Notifikasi</label>
                  <input
                    type="text"
                    required
                    value={testTitle}
                    onChange={(e) => setTestTitle(e.target.value)}
                    className="w-full text-xs border border-blue-200 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-600 uppercase block mb-1">Isi Pesan Lengkap</label>
                  <textarea
                    rows={2}
                    required
                    value={testMessage}
                    onChange={(e) => setTestMessage(e.target.value)}
                    className="w-full text-xs border border-blue-200 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <select
                    value={testType}
                    onChange={(e) => setTestType(e.target.value as 'DISPOSISI_BARU' | 'SURAT_MASUK_BARU' | 'DISPOSISI_DEADLINE')}
                    className="text-xs border border-blue-200 rounded-lg p-1.5 bg-white text-slate-700"
                  >
                    <option value="DISPOSISI_BARU">Disposisi Baru</option>
                    <option value="DISPOSISI_DEADLINE">Deadline Mendesak</option>
                    <option value="SURAT_MASUK_BARU">Surat Masuk</option>
                  </select>
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold text-xs shadow-xs transition cursor-pointer"
                  >
                    Tampilkan Notifikasi
                  </button>
                </div>
              </form>
            )}

            {/* ADD CUSTOM REMINDER FORM CONTAINER */}
            {showAddReminder && (
              <form onSubmit={handleAddCustomReminder} className="p-4 bg-blue-50/40 border-b border-blue-100 space-y-3 animate-slide-down">
                <div className="flex items-center justify-between">
                  <h4 className="text-[11px] font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-blue-600" /> Tambah Pengingat Agenda Baru
                  </h4>
                  <button 
                    type="button" 
                    onClick={() => setShowAddReminder(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                
                {reminderError && (
                  <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                    {reminderError}
                  </p>
                )}

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Isi Catatan Tugas / Agenda</label>
                  <input
                    type="text"
                    required
                    value={reminderNote}
                    onChange={(e) => {
                      setReminderNote(e.target.value);
                      if (reminderError) setReminderError(null);
                    }}
                    placeholder="Contoh: Rapat koordinasi finalisasi surat edaran Sinode..."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">Hubungkan dengan Surat Masuk (Opsional)</label>
                  <select
                    value={selectedSuratId}
                    onChange={(e) => setSelectedSuratId(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-600"
                  >
                    <option value="">-- Tidak dihubungkan --</option>
                    {suratMasukList.map(sm => (
                      <option key={sm.id} value={sm.id}>
                        [{sm.noSurat.split('/')[0]}] {sm.perihal.substring(0, 45)}...
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Tanggal Pengingat</label>
                    <input
                      type="date"
                      required
                      value={reminderDate}
                      onChange={(e) => setReminderDate(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1">Waktu</label>
                    <input
                      type="time"
                      required
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-hidden focus:border-blue-600"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs active:scale-98"
                >
                  Simpan Pengingat Permanen
                </button>
              </form>
            )}

            {/* NOTIFICATION LIST BODY WITH PROMINENT MESSAGE CONTENT */}
            <div className="max-h-[380px] overflow-y-auto divide-y divide-blue-100/70" id="notification-items-list">
              {notifications.length === 0 ? (
                <div className="py-12 px-6 text-center text-slate-400">
                  <Clock className="h-9 w-9 text-blue-200 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">Tidak ada notifikasi aktif saat ini</p>
                  <p className="text-[10px] text-slate-400 mt-1">Semua surat, memo, dan disposisi telah selesai ditindaklanjuti.</p>
                </div>
              ) : (
                notifications.map((notif) => {
                  return (
                    <div
                      key={notif.id}
                      onClick={() => handleNotificationClick(notif)}
                      className={`p-3.5 hover:bg-blue-50/40 transition-all duration-150 cursor-pointer flex items-start gap-3 relative ${
                        notif.isRead ? 'bg-white opacity-85' : 'bg-blue-50/35'
                      }`}
                    >
                      {/* Icon category */}
                      <div className="shrink-0 mt-0.5">
                        {notif.type === 'DISPOSISI_DEADLINE' ? (
                          <div className="p-2 bg-rose-50 text-rose-600 rounded-xl border border-rose-200">
                            <AlertTriangle className="h-4 w-4 text-rose-600" />
                          </div>
                        ) : notif.type === 'DISPOSISI_BARU' ? (
                          <div className="p-2 bg-amber-50 text-amber-600 rounded-xl border border-amber-200">
                            <Clock className="h-4 w-4" />
                          </div>
                        ) : notif.type === 'PENGINGAT_MANUAL' ? (
                          <div className="p-2 bg-sky-50 text-sky-600 rounded-xl border border-sky-200">
                            <Calendar className="h-4 w-4 text-sky-600" />
                          </div>
                        ) : notif.type === 'SURAT_MASUK_BARU' ? (
                          <div className="p-2 bg-blue-50 text-blue-600 rounded-xl border border-blue-200">
                            <FileText className="h-4 w-4" />
                          </div>
                        ) : (
                          <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-200">
                            <Mail className="h-4 w-4" />
                          </div>
                        )}
                      </div>

                      {/* Content details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-xs text-slate-900 leading-snug">
                            {notif.title}
                          </span>
                          {!notif.isRead && (
                            <span className="h-2 w-2 rounded-full bg-blue-600 shrink-0" />
                          )}
                        </div>

                        <div className="mt-2 p-2.5 bg-white rounded-xl border border-blue-100 text-[11px] text-slate-800 shadow-2xs">
                          <div className="flex items-center justify-between text-[9px] font-extrabold uppercase tracking-wider text-blue-700 mb-1">
                            <span className="flex items-center gap-1">
                              <MessageSquare className="h-3 w-3 text-blue-600" />
                              Isi Pesan Notifikasi:
                            </span>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedDetailNotif(notif);
                              }}
                              className="text-blue-600 hover:text-blue-900 underline font-bold capitalize cursor-pointer"
                            >
                              baca penuh ↗
                            </button>
                          </div>
                          <p className="font-medium text-slate-700 leading-relaxed break-words whitespace-pre-wrap">
                            {notif.message}
                          </p>
                        </div>
                        
                        <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-blue-50">
                          <span className="text-[9px] text-slate-400 font-mono tabular-nums">
                            {notif.timestamp}
                          </span>
                          {notif.linkToTab && (
                            <span className="text-[9px] font-extrabold text-blue-700 uppercase bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md tracking-wide hover:bg-blue-100 transition">
                              Buka {notif.linkToTab.replace('-', ' ')} →
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Action controllers */}
                      <div className="flex flex-col gap-1.5 shrink-0 ml-1">
                        {!notif.isRead && (
                          <button
                            onClick={(e) => handleMarkAsRead(notif.id, e)}
                            className="p-1 hover:bg-blue-50 rounded-lg text-slate-400 hover:text-blue-600 transition-all cursor-pointer"
                            title="Tandai dibaca"
                          >
                            <CheckCheck className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={(e) => handleDismiss(notif.id, e)}
                          className="p-1 hover:bg-rose-50 rounded-lg text-slate-300 hover:text-rose-500 transition-all cursor-pointer"
                          title="Hapus dari daftar"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* List of custom manual reminders saved permanently */}
            {manualReminders.length > 0 && (
              <div className="p-3.5 bg-blue-50/40 border-t border-blue-100">
                <h4 className="text-[10px] font-extrabold text-blue-900 uppercase tracking-wider mb-2 tabular-nums">
                  Daftar Agenda Kustom Aktif ({manualReminders.length})
                </h4>
                <div className="space-y-2 max-h-[130px] overflow-y-auto">
                  {manualReminders.map(rem => (
                    <div key={rem.id} className="p-2 bg-white rounded-lg border border-blue-100 text-[10px] flex items-center justify-between shadow-2xs">
                      <div className="min-w-0 pr-2">
                        <span className="font-bold text-slate-800 block truncate">{rem.note}</span>
                        <span className="text-[8px] text-slate-400 block mt-0.5 tabular-nums">
                          {rem.reminderDate} {rem.reminderTime ? `· ${rem.reminderTime}` : ''}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteReminder(rem.id)}
                        className="p-1 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded transition-colors shrink-0 cursor-pointer"
                        title="Hapus pengingat kustom"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Footer with GMIT Status Banner */}
            <div className="p-3 bg-blue-50/50 border-t border-blue-100 flex items-center justify-between text-[10px] text-slate-500">
              <span className="font-semibold text-blue-900">Sinode GMIT · Notifikasi Aktif</span>
              <span className="font-mono text-[9px] text-blue-700 bg-blue-100/80 px-2 py-0.5 rounded font-bold tabular-nums">
                {unreadCount} belum dibaca
              </span>
            </div>
          </div>
        </>
      )}

      {/* MODAL DETAIL NOTIFIKASI & ISI PESAN LENGKAP */}
      {selectedDetailNotif && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div 
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-blue-100 overflow-hidden transform transition-all animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/40 border border-white/20 text-white rounded-xl shadow-xs">
                  <Bell className="h-5 w-5 text-sky-200" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-sky-300 uppercase tracking-widest block">
                    Detail Notifikasi & Pesan E-Surat
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                    {selectedDetailNotif.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetailNotif(null)}
                className="p-1.5 text-blue-200 hover:text-white rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-extrabold uppercase px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md border border-blue-200">
                  {selectedDetailNotif.type ? selectedDetailNotif.type.replace('_', ' ') : 'NOTIFIKASI'}
                </span>
                <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md tabular-nums">
                  Diterima: {selectedDetailNotif.timestamp}
                </span>
              </div>

              {/* HIGHLIGHTED ISI PESAN CARD */}
              <div className="bg-gradient-to-br from-blue-50/80 to-sky-50/50 border border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-blue-950 uppercase tracking-wider">
                    <MessageSquare className="h-4 w-4 text-blue-600" />
                    <span>Isi Pesan Notifikasi Lengkap:</span>
                  </div>
                  <button
                    onClick={() => handleCopyMessage(selectedDetailNotif.message)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-white hover:bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 transition cursor-pointer shadow-2xs"
                  >
                    {hasCopiedMessage ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-700">Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Salin Pesan</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="bg-white rounded-xl p-3.5 border border-blue-100 text-slate-800 text-xs sm:text-sm font-medium leading-relaxed whitespace-pre-wrap">
                  {selectedDetailNotif.message}
                </div>
              </div>

              {/* Instructions / Guidance */}
              <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 text-xs text-slate-700 space-y-1">
                <span className="font-bold text-blue-950 block">Petunjuk Kerja:</span>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Pemberitahuan ini tersinkronisasi otomatis dengan database persuratan Sinode GMIT. Klik tombol di bawah untuk langsung menuju lembar kerja atau dokumen terkait.
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 bg-blue-50/40 border-t border-blue-100 flex items-center justify-between gap-3">
              <button
                onClick={() => setSelectedDetailNotif(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                Tutup Pesan
              </button>

              {selectedDetailNotif.linkToTab && (
                <button
                  onClick={() => {
                    const item = selectedDetailNotif;
                    setSelectedDetailNotif(null);
                    handleNotificationClick(item);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <span>Buka Menu {selectedDetailNotif.linkToTab.replace('-', ' ')}</span>
                  <ExternalLink className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
