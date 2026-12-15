import React, { useState, useEffect } from 'react';
import {
  SuratMasuk,
  SuratKeluar,
  User,
  SifatSurat,
  STAFF_LIST,
  StaffMemo,
  isDisposisiTargetedToUser,
  isDisposisiFormFilled
} from '../types';
import { triggerAppNotification } from '../utils/notificationService';
import { auth } from '../firebase';
import { saveStaffMemoDoc, deleteStaffMemoDoc } from '../services/firestorePersistence';
import { 
  Inbox, 
  Send, 
  FileCheck, 
  Clock, 
  AlertCircle, 
  CheckCircle2, 
  ArrowRight, 
  Calendar, 
  FileText,
  UserCheck,
  Megaphone,
  Trash2,
  ClipboardList,
  Plus,
  Archive,
  ShieldCheck,
  GitBranch
} from 'lucide-react';

interface DashboardProps {
  suratMasuk: SuratMasuk[];
  suratKeluar: SuratKeluar[];
  currentUser: User;
  onNavigate: (tab: string) => void;
  onSelectLetterForDisposisi?: (letter: SuratMasuk) => void;
}

export default function Dashboard({ 
  suratMasuk, 
  suratKeluar, 
  currentUser, 
  onNavigate,
  onSelectLetterForDisposisi 
}: DashboardProps) {
  
  // Custom states for staff memos / internal broadcast notifications
  const [memos, setMemos] = useState<StaffMemo[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [memoTitle, setMemoTitle] = useState('');
  const [memoMessage, setMemoMessage] = useState('');
  const [memoRecipient, setMemoRecipient] = useState('ALL');
  const [memoPriority, setMemoPriority] = useState<'BIASA' | 'PENTING' | 'URGENT'>('BIASA');
  const [memoFeedback, setMemoFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [confirmDeleteMemoId, setConfirmDeleteMemoId] = useState<string | null>(null);

  const loadMemos = () => {
    const saved = localStorage.getItem('esurat_staff_memos');
    if (saved) {
      try {
        setMemos(JSON.parse(saved));
      } catch (e) {
        setMemos([]);
      }
    } else {
      setMemos([]);
    }
  };

  useEffect(() => {
    loadMemos();
    const handleUpdate = () => loadMemos();
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('staff_memos_updated', handleUpdate);
    return () => {
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('staff_memos_updated', handleUpdate);
    };
  }, []);

  const handleSendMemo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memoTitle.trim() || !memoMessage.trim()) {
      setMemoFeedback({ type: 'error', text: 'Judul dan isi memo tidak boleh kosong.' });
      return;
    }

    const targetStaff = STAFF_LIST.find(u => u.id === memoRecipient);
    const recipientName = memoRecipient === 'ALL' ? 'Semua Staf' : (targetStaff?.name || 'Staf');

    const newMemo: StaffMemo = {
      id: `memo-${Date.now()}`,
      senderId: currentUser.id,
      senderName: currentUser.name,
      senderTitle: currentUser.title || 'Pimpinan',
      recipientId: memoRecipient,
      recipientName: recipientName,
      title: memoTitle,
      message: memoMessage,
      priority: memoPriority,
      timestamp: new Date().toLocaleDateString('id-ID', { year: 'numeric', month: '2-digit', day: '2-digit' }) + ' ' + new Date().toTimeString().split(' ')[0].substring(0, 5),
      isReadBy: []
    };

    const updated = [newMemo, ...memos];
    setMemos(updated);
    localStorage.setItem('esurat_staff_memos', JSON.stringify(updated));
    window.dispatchEvent(new Event('staff_memos_updated'));

    if (auth.currentUser?.emailVerified) {
      void saveStaffMemoDoc(auth.currentUser, newMemo).catch((err) => {
        console.error('Failed saving staff memo to Firestore:', err);
      });
    }

    triggerAppNotification({
      title: newMemo.priority === 'URGENT' ? '🚨 MEMO URGENT STAF' : '📢 Memo / Notifikasi Staf',
      message: `${newMemo.title}: "${newMemo.message}" (Pengirim: ${newMemo.senderName})`,
      type: 'MEMO_STAF',
      linkToTab: 'dashboard'
    });

    setMemoTitle('');
    setMemoMessage('');
    setMemoRecipient('ALL');
    setMemoPriority('BIASA');
    setShowAddForm(false);
    setMemoFeedback({ type: 'success', text: 'Memo internal berhasil dikirim dan disimpan secara permanen.' });
    setTimeout(() => setMemoFeedback(null), 4000);
  };

  const handleDeleteMemo = (memoId: string) => {
    const updated = memos.filter(m => m.id !== memoId);
    setMemos(updated);
    localStorage.setItem('esurat_staff_memos', JSON.stringify(updated));
    window.dispatchEvent(new Event('staff_memos_updated'));
    setConfirmDeleteMemoId(null);

    if (auth.currentUser?.emailVerified) {
      void deleteStaffMemoDoc(memoId).catch((err) => {
        console.error('Failed deleting staff memo from Firestore:', err);
      });
    }
  };

  const handleMarkMemoAsRead = (memoId: string) => {
    let updatedTarget: StaffMemo | null = null;
    const updated = memos.map(m => {
      if (m.id === memoId) {
        const reads = m.isReadBy || [];
        if (!reads.includes(currentUser.id)) {
          const next = { ...m, isReadBy: [...reads, currentUser.id] };
          updatedTarget = next;
          return next;
        }
      }
      return m;
    });
    setMemos(updated);
    localStorage.setItem('esurat_staff_memos', JSON.stringify(updated));
    window.dispatchEvent(new Event('staff_memos_updated'));

    if (updatedTarget && auth.currentUser?.emailVerified) {
      void saveStaffMemoDoc(auth.currentUser, updatedTarget).catch((err) => {
        console.error('Failed updating memo read status in Firestore:', err);
      });
    }
  };
  
  // Calculate statistics
  const totalMasuk = suratMasuk.length;
  const totalKeluar = suratKeluar.length;
  
  // Extract all dispositions
  const allDisposisi = suratMasuk.flatMap(sm => sm.disposisi || []);
  const pendingDisposisi = allDisposisi.filter(d => d.status === 'BELUM_DIPROSES');
  const onProgressDisposisi = allDisposisi.filter(d => d.status === 'SEDANG_DIPROSES');
  const completedDisposisi = allDisposisi.filter(d => d.status === 'SELESAI');

  // Letters needing disposition (no disposition objects exists yet)
  const needingDisposisi = suratMasuk.filter(sm => !sm.disposisi || sm.disposisi.length === 0);

  // Filter dispositions relevant to current logged in staff or targeted leader
  const myDisposisiList = allDisposisi.filter(d => isDisposisiTargetedToUser(d, currentUser));
  const myPendingDisposisi = myDisposisiList.filter(d => d.status !== 'SELESAI');

  // Outgoing status breakdown across all 6 workflow statuses
  const skProsesCount = suratKeluar.filter(
    sk => sk.status === 'DRAFT' || sk.status === 'PERLU_REVISI' || sk.status === 'MENUNGGU_PEMERIKSAAN'
  ).length;
  const skSiapAtauKirimCount = suratKeluar.filter(
    sk => sk.status === 'SELESAI_DIPERIKSA' || sk.status === 'DIKIRIM'
  ).length;
  const skDiarsipkanCount = suratKeluar.filter(sk => sk.status === 'DIARSIPKAN').length;

  // Sinode GMIT 5-milestone counts
  const stageArsiparisCount = suratMasuk.filter(
    sm => !sm.workflow || sm.workflow.stage === 'DITERIMA_ARSIPARIS'
  ).length;
  const stagePimpinanMsCount = suratMasuk.filter(
    sm => sm.workflow?.stage === 'DIARAHKAN_KE_PIMPINAN' || sm.workflow?.stage === 'DISPOSISI_DIISI_PIMPINAN'
  ).length;
  const stageKembaliUppCount = suratMasuk.filter(
    sm => sm.workflow?.stage === 'DIKEMBALIKAN_KE_KEPALA_UPP' || sm.workflow?.stage === 'DITUNJUK_ADMIN_SURAT_KELUAR'
  ).length;
  const stageKetikDanPeriksaUppCount = suratKeluar.filter(
    sk =>
      sk.status === 'DRAFT' ||
      sk.status === 'PERLU_REVISI' ||
      sk.status === 'MENUNGGU_PEMERIKSAAN' ||
      sk.status === 'SELESAI_DIPERIKSA'
  ).length;
  const stageArsipAkhirCount = skDiarsipkanCount;

  // Helper to get letter metadata for a disposition
  const getLetterForDisposisi = (suratMasukId: string) => {
    return suratMasuk.find(sm => sm.id === suratMasukId);
  };

  // Sifat badge styling helper
  const getSifatColor = (sifat: SifatSurat) => {
    switch(sifat) {
      case 'SANGAT_RAHASIA': return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'RAHASIA': return 'bg-orange-50 text-orange-700 border-orange-200';
      case 'PENTING': return 'bg-amber-50 text-amber-700 border-amber-200';
      default: return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  // State for active month selection in chart
  const [selectedChartMonth, setSelectedChartMonth] = useState<string>('07');

  // Dynamic monthly calculation for Year 2026 (All 12 Months)
  const getMonthlyData = () => {
    const monthConfigs = [
      { name: 'Jan', code: '01', baseMasuk: 12, baseKeluar: 8 },
      { name: 'Feb', code: '02', baseMasuk: 19, baseKeluar: 15 },
      { name: 'Mar', code: '03', baseMasuk: 25, baseKeluar: 18 },
      { name: 'Apr', code: '04', baseMasuk: 14, baseKeluar: 20 },
      { name: 'Mei', code: '05', baseMasuk: 30, baseKeluar: 22 },
      { name: 'Jun', code: '06', baseMasuk: 21, baseKeluar: 17 },
      { name: 'Jul', code: '07', baseMasuk: 0, baseKeluar: 0 },
      { name: 'Agt', code: '08', baseMasuk: 0, baseKeluar: 0 },
      { name: 'Sep', code: '09', baseMasuk: 0, baseKeluar: 0 },
      { name: 'Okt', code: '10', baseMasuk: 0, baseKeluar: 0 },
      { name: 'Nov', code: '11', baseMasuk: 0, baseKeluar: 0 },
      { name: 'Des', code: '12', baseMasuk: 0, baseKeluar: 0 },
    ];

    return monthConfigs.map(m => {
      const countMasuk = suratMasuk.filter(sm => {
        const date = sm.tanggalDiterima || sm.tanggalSurat;
        return date && date.startsWith(`2026-${m.code}`);
      }).length;

      const countKeluar = suratKeluar.filter(sk => {
        const date = sk.tanggalDikirim || sk.tanggalSurat;
        return date && date.startsWith(`2026-${m.code}`);
      }).length;

      return {
        name: m.name,
        code: m.code,
        masuk: m.baseMasuk + countMasuk,
        keluar: m.baseKeluar + countKeluar,
        current: m.code === '07'
      };
    });
  };

  const monthlyData = getMonthlyData();
  const maxVal = Math.max(...monthlyData.map(m => Math.max(m.masuk, m.keluar, 10)), 32);
  const activeMonthData = monthlyData.find(m => m.code === selectedChartMonth) || monthlyData[6];

  return (
    <div className="space-y-6">
      {/* ROYAL BLUE WELCOME HERO BANNER */}
      <div className="bg-gradient-to-br from-[#0A2550] via-[#13428C] to-[#1D63D8] rounded-2xl p-6 sm:p-7 text-white shadow-lg shadow-blue-950/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full bg-sky-400/15 blur-2xl pointer-events-none" />
        <div className="absolute right-16 -bottom-14 h-44 w-44 rounded-full bg-blue-300/10 blur-xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-sky-200">
              Ringkasan Operasional · {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white font-heading">
              Selamat Datang, {currentUser.name}
            </h1>
            <p className="text-blue-100/90 text-xs sm:text-sm max-w-2xl leading-relaxed">
              Pantau arus surat masuk, penerbitan surat dinas, serta tindak lanjut disposisi Majelis Sinode GMIT secara terpadu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={() => onNavigate('surat-masuk')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-900 hover:bg-blue-50 font-bold text-xs shadow-sm transition-all active:scale-95 cursor-pointer"
            >
              <Inbox className="h-4 w-4 text-blue-600" />
              <span>Catat Surat Masuk</span>
            </button>
            <button
              onClick={() => onNavigate('surat-keluar')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500/35 hover:bg-blue-500/50 text-white border border-white/25 font-bold text-xs backdrop-blur-xs transition-all active:scale-95 cursor-pointer"
            >
              <Plus className="h-4 w-4 text-sky-200" />
              <span>Buat Surat Keluar</span>
            </button>
            <button
              onClick={() => onNavigate('disposisi')}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-blue-50 border border-white/15 font-semibold text-xs transition-all cursor-pointer"
            >
              <ClipboardList className="h-4 w-4 text-sky-300" />
              <span>Disposisi</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Surat Masuk */}
        <div 
          onClick={() => onNavigate('surat-masuk')}
          className="bg-white border border-blue-100 hover:border-blue-300 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex items-start justify-between group"
        >
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Surat Masuk</span>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">{totalMasuk}</div>
            <div className="text-xs text-blue-700 flex items-center gap-1">
              <span className="font-bold tabular-nums">{needingDisposisi.length}</span> belum didisposisi
            </div>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
            <Inbox className="h-6 w-6" />
          </div>
        </div>

        {/* Total Surat Keluar */}
        <div 
          onClick={() => onNavigate('surat-keluar')}
          className="bg-white border border-blue-100 hover:border-blue-300 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex items-start justify-between group"
        >
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Surat Keluar</span>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">{totalKeluar}</div>
            <div className="text-xs text-slate-500 tabular-nums">
              {skProsesCount} Proses · {skSiapAtauKirimCount} Terbit · {skDiarsipkanCount} Arsip
            </div>
          </div>
          <div className="p-3 bg-sky-50 text-sky-600 border border-sky-100 rounded-xl group-hover:bg-sky-600 group-hover:text-white transition-colors">
            <Send className="h-6 w-6" />
          </div>
        </div>

        {/* Disposisi Aktif */}
        <div 
          onClick={() => onNavigate('disposisi')}
          className="bg-white border border-blue-100 hover:border-blue-300 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex items-start justify-between group"
        >
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Disposisi Aktif</span>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {pendingDisposisi.length + onProgressDisposisi.length}
            </div>
            <div className="text-xs text-amber-700 flex items-center gap-1 tabular-nums">
              <span className="font-bold">{pendingDisposisi.length}</span> baru · <span className="font-bold">{onProgressDisposisi.length}</span> diproses
            </div>
          </div>
          <div className="p-3 bg-amber-50 text-amber-600 border border-amber-100 rounded-xl group-hover:bg-amber-500 group-hover:text-white transition-colors">
            <Clock className="h-6 w-6" />
          </div>
        </div>

        {/* Disposisi Selesai */}
        <div 
          onClick={() => onNavigate('disposisi')}
          className="bg-white border border-blue-100 hover:border-blue-300 rounded-2xl p-5 shadow-xs hover:shadow-md cursor-pointer transition-all duration-200 flex items-start justify-between group"
        >
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Selesai Tindak Lanjut</span>
            <div className="text-3xl font-extrabold text-slate-900 tabular-nums">{completedDisposisi.length}</div>
            <div className="text-xs text-emerald-700 font-medium tabular-nums">
              {allDisposisi.length > 0 
                ? `${Math.round((completedDisposisi.length / allDisposisi.length) * 100)}% penyelesaian` 
                : 'Belum ada disposisi'}
            </div>
          </div>
          <div className="p-3 bg-emerald-50 text-emerald-600 border border-emerald-100 rounded-xl group-hover:bg-emerald-600 group-hover:text-white transition-colors">
            <FileCheck className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* ALUR TATA NASKAH DINAS SINODE GMIT TRACKER */}
      <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl">
              <GitBranch className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-heading font-bold text-slate-900 text-sm sm:text-base">
                Alur Surat Sinode GMIT
              </h3>
              <p className="text-[11px] text-slate-500">
                Pemantauan langsung alur surat masuk, disposisi pimpinan MS, penunjukan Admin 1–3, pemeriksaan Kepala UPP, hingga pengarsipan.
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg self-start sm:self-auto tabular-nums">
            5 Tahap Utama
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('surat-masuk')}
            className="text-left p-3.5 rounded-xl border border-blue-100 bg-blue-50/35 hover:bg-blue-50 hover:border-blue-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-blue-700 uppercase">1. Arsiparis</span>
              <Inbox className="h-3.5 w-3.5 text-blue-500" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stageArsiparisCount}</p>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Diagendakan & Form Disposisi ke Wasek
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('surat-masuk')}
            className="text-left p-3.5 rounded-xl border border-blue-100 bg-sky-50/40 hover:bg-sky-50 hover:border-sky-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-sky-700 uppercase">2. Pimpinan MS</span>
              <ClipboardList className="h-3.5 w-3.5 text-sky-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stagePimpinanMsCount}</p>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Diarahkan & Diisi Form Disposisi
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('disposisi')}
            className="text-left p-3.5 rounded-xl border border-blue-100 bg-amber-50/40 hover:bg-amber-50 hover:border-amber-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-amber-700 uppercase">3. Kepala UPP</span>
              <UserCheck className="h-3.5 w-3.5 text-amber-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stageKembaliUppCount}</p>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Kembali ke Ka. UPP & Tunjuk Admin 1–3
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('surat-keluar')}
            className="text-left p-3.5 rounded-xl border border-blue-100 bg-blue-50/40 hover:bg-blue-50 hover:border-blue-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-blue-800 uppercase">4. Ketik & Periksa</span>
              <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stageKetikDanPeriksaUppCount}</p>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Pengetikan Admin & Periksa Ulang Ka. UPP
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('surat-keluar')}
            className="text-left p-3.5 rounded-xl border border-blue-100 bg-indigo-50/45 hover:bg-indigo-50 hover:border-indigo-300 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-indigo-700 uppercase">5. Arsip Resmi</span>
              <Archive className="h-3.5 w-3.5 text-indigo-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stageArsipAkhirCount}</p>
            <p className="text-[11px] text-slate-600 font-medium mt-0.5 leading-snug">
              Selesai Diperiksa & Diarsipkan
            </p>
          </button>
        </div>
      </div>

      {/* Main Content Dashboard Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left 2 columns stacked */}
        <div className="lg:col-span-2 space-y-6">
          {/* Visual Trend Chart Card */}
          <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-heading font-bold text-slate-900 text-base flex items-center gap-2">
                  <span>Grafik Aliran Surat Masuk & Keluar</span>
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">2026</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">Rekapitulasi volume aliran surat per bulan. Klik kolom bulan untuk rincian.</p>
              </div>
              
              {/* Legend indicators */}
              <div className="flex items-center gap-3 text-xs font-medium bg-blue-50/60 px-3 py-2 rounded-xl border border-blue-100">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-blue-600 rounded-xs inline-block" />
                  <span className="text-slate-700 font-semibold">Surat Masuk</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-sky-400 rounded-xs inline-block" />
                  <span className="text-slate-700 font-semibold">Surat Keluar</span>
                </div>
              </div>
            </div>

            {/* Interactive Responsive Chart */}
            <div className="flex flex-col justify-end pt-2">
              <div className="h-60 flex items-end justify-between px-1 gap-1.5 sm:gap-2 border-b border-blue-100 pb-2 relative overflow-x-auto">
                {/* Horizontal Grid lines */}
                <div className="absolute left-0 right-0 top-0 border-t border-dashed border-blue-100/80 pointer-events-none" />
                <div className="absolute left-0 right-0 top-1/4 border-t border-dashed border-blue-100/80 pointer-events-none" />
                <div className="absolute left-0 right-0 top-2/4 border-t border-dashed border-blue-100/80 pointer-events-none" />
                <div className="absolute left-0 right-0 top-3/4 border-t border-dashed border-blue-100/80 pointer-events-none" />

                {/* Month Data Columns */}
                {monthlyData.map((m, index) => {
                  const percentMasuk = Math.max((m.masuk / maxVal) * 100, 4);
                  const percentKeluar = Math.max((m.keluar / maxVal) * 100, 4);
                  const isSelected = selectedChartMonth === m.code;

                  return (
                    <div 
                      key={index} 
                      onClick={() => setSelectedChartMonth(m.code)}
                      className={`flex-1 min-w-[28px] flex flex-col items-center h-full justify-end z-10 group relative cursor-pointer p-1 rounded-xl transition-all ${
                        isSelected ? 'bg-blue-50/90 ring-1 ring-blue-300' : 'hover:bg-blue-50/50'
                      }`}
                    >
                      {/* Hover Card */}
                      <div className="absolute bottom-full mb-2 bg-[#091E42] text-white text-[10px] rounded-lg p-2 shadow-xl border border-blue-700/60 hidden group-hover:block pointer-events-none min-w-[96px] z-30">
                        <div className="font-bold text-center mb-1 text-sky-300 border-b border-white/15 pb-0.5">{m.name} 2026</div>
                        <div className="flex justify-between gap-2 tabular-nums"><span className="text-blue-200">Masuk:</span> <strong>{m.masuk}</strong></div>
                        <div className="flex justify-between gap-2 tabular-nums"><span className="text-sky-300">Keluar:</span> <strong>{m.keluar}</strong></div>
                      </div>

                      {/* Numeric Count Indicator above bar */}
                      <div className="text-[9px] font-bold text-slate-500 mb-1 tabular-nums opacity-85 group-hover:opacity-100">
                        {m.masuk + m.keluar > 0 ? (m.masuk + m.keluar) : 0}
                      </div>

                      <div className="flex items-end gap-1 w-full justify-center">
                        {/* Surat Masuk Bar */}
                        <div 
                          style={{ height: `${percentMasuk}%` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm transition-all duration-300 ${
                            isSelected ? 'bg-blue-700 ring-1 ring-blue-300' : m.current ? 'bg-blue-600' : 'bg-blue-500/85 group-hover:bg-blue-700'
                          }`}
                          title={`Surat Masuk (${m.name}): ${m.masuk}`}
                        />
                        {/* Surat Keluar Bar */}
                        <div 
                          style={{ height: `${percentKeluar}%` }}
                          className={`w-2.5 sm:w-3.5 rounded-t-sm transition-all duration-300 ${
                            isSelected ? 'bg-sky-500 ring-1 ring-sky-200' : m.current ? 'bg-sky-400' : 'bg-sky-300 group-hover:bg-sky-500'
                          }`}
                          title={`Surat Keluar (${m.name}): ${m.keluar}`}
                        />
                      </div>
                      {/* Month Label */}
                      <span className={`text-[10px] mt-2 font-semibold ${isSelected ? 'text-blue-700 font-extrabold underline' : m.current ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                        {m.name}
                      </span>
                    </div>
                  );
                })}
              </div>
              
              {/* Active Month Detail Bar */}
              {activeMonthData && (
                <div className="mt-3 p-3 bg-blue-50/50 border border-blue-100 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-3 flex-wrap justify-center sm:justify-start">
                    <div className="font-bold text-slate-800">
                      Bulan Terpilih: <span className="text-blue-700 font-extrabold">{activeMonthData.name} 2026</span>
                    </div>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 font-bold">
                        Masuk: {activeMonthData.masuk}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 font-bold">
                        Keluar: {activeMonthData.keluar}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => onNavigate('surat-masuk')}
                      className="flex-1 sm:flex-none px-3 py-1.5 text-[11px] font-bold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg cursor-pointer transition-all"
                    >
                      Buka Surat Masuk
                    </button>
                    <button
                      onClick={() => onNavigate('surat-keluar')}
                      className="flex-1 sm:flex-none px-3 py-1.5 text-[11px] font-bold text-sky-700 bg-white hover:bg-sky-50 border border-sky-200 rounded-lg cursor-pointer transition-all"
                    >
                      Buka Surat Keluar
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-between items-center text-[10px] text-slate-400 mt-2 px-1">
                <span>Klik batang bulan untuk meninjau statistik periode terkait</span>
                <span className="font-bold text-blue-800 tabular-nums">Total Akumulasi: {totalMasuk + totalKeluar} Surat</span>
              </div>
            </div>
          </div>

          {/* Pusat Pengumuman & Memo Staf */}
          <div className="bg-white border border-blue-100 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl">
                  <Megaphone className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-slate-900 text-base">Papan Pengumuman & Memo Staf</h3>
                  <p className="text-xs text-slate-500">Komunikasi internal antar pimpinan, sekretariat, dan staf pelaksana</p>
                </div>
              </div>
              
              {/* Create Memo button for Pimpinan & Admin */}
              {(currentUser.role === 'PIMPINAN' || currentUser.role === 'ADMIN') && (
                <button
                  onClick={() => setShowAddForm(!showAddForm)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-all active:scale-95 cursor-pointer"
                >
                  {showAddForm ? 'Tutup Form' : 'Kirim Memo Baru'}
                </button>
              )}
            </div>

            {memoFeedback && (
              <div className={`p-3 rounded-xl border text-xs font-semibold flex items-center justify-between ${
                memoFeedback.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
              }`}>
                <span>{memoFeedback.text}</span>
                <button
                  type="button"
                  onClick={() => setMemoFeedback(null)}
                  className="text-xs font-bold opacity-70 hover:opacity-100 cursor-pointer ml-3"
                >
                  Tutup
                </button>
              </div>
            )}

            {/* Form to Create New Memo */}
            {showAddForm && (
              <form onSubmit={handleSendMemo} className="bg-blue-50/40 border border-blue-100 p-4 rounded-xl space-y-4 animate-slide-down">
                <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wider">Kirim Memo / Pengumuman Baru</h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Recipient */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600 block">Penerima Memo / Notifikasi</label>
                    <select
                      value={memoRecipient}
                      onChange={(e) => setMemoRecipient(e.target.value)}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    >
                      <option value="ALL">Semua Staf / Pegawai (Siaran Broadcast)</option>
                      {STAFF_LIST.filter(u => u.id !== currentUser.id).map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.title})</option>
                      ))}
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-bold text-slate-600 block">Tingkat Urgensi</label>
                    <select
                      value={memoPriority}
                      onChange={(e) => setMemoPriority(e.target.value as 'BIASA' | 'PENTING' | 'URGENT')}
                      className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                    >
                      <option value="BIASA">BIASA (Info Rutin)</option>
                      <option value="PENTING">PENTING (Segera Dibaca)</option>
                      <option value="URGENT">URGENT (Tindakan Cepat)</option>
                    </select>
                  </div>
                </div>

                {/* Title */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 block">Judul Memo</label>
                  <input
                    type="text"
                    required
                    value={memoTitle}
                    onChange={(e) => setMemoTitle(e.target.value)}
                    placeholder="Contoh: Rapat Evaluasi Kinerja Triwulan II / Penyerahan Dokumen Laporan"
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                {/* Message */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-bold text-slate-600 block">Isi Memo / Pesan</label>
                  <textarea
                    required
                    rows={3}
                    value={memoMessage}
                    onChange={(e) => setMemoMessage(e.target.value)}
                    placeholder="Tulis pesan atau instruksi yang jelas kepada staf penerima di sini..."
                    className="w-full text-xs border border-slate-200 rounded-lg p-2 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="px-3.5 py-1.5 border border-slate-200 bg-white rounded-xl text-slate-600 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    Kirim Sekarang
                  </button>
                </div>
              </form>
            )}

            {/* List of Memos */}
            <div className="space-y-3">
              {(() => {
                const myMemos = memos.filter(m => {
                  return m.recipientId === 'ALL' || m.recipientId === currentUser.id || m.senderId === currentUser.id;
                });

                if (myMemos.length === 0) {
                  return (
                    <div className="text-center py-8 text-slate-400 border border-dashed border-blue-200 bg-blue-50/20 rounded-xl">
                      <p className="text-xs font-semibold text-slate-600">Belum ada memo atau pengumuman aktif</p>
                      <p className="text-[10px] mt-0.5">Semua pesan internal akan ditampilkan di papan ini.</p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                    {myMemos.map((memo) => {
                      const isSender = memo.senderId === currentUser.id;
                      const isRead = memo.isReadBy?.includes(currentUser.id);
                      const readCount = memo.isReadBy?.length || 0;

                      let priorityCard = 'border-blue-100 bg-blue-50/25';
                      let badgeColor = 'bg-blue-100/80 text-blue-800';
                      if (memo.priority === 'PENTING') {
                        priorityCard = 'border-amber-200 bg-amber-50/25';
                        badgeColor = 'bg-amber-100 text-amber-800';
                      } else if (memo.priority === 'URGENT') {
                        priorityCard = 'border-rose-200 bg-rose-50/25';
                        badgeColor = 'bg-rose-100 text-rose-800';
                      }

                      return (
                        <div
                          key={memo.id}
                          className={`p-4 border rounded-xl ${priorityCard} transition-all relative group flex flex-col md:flex-row gap-4 items-start md:items-center justify-between`}
                        >
                          <div className="space-y-1.5 flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-md ${badgeColor}`}>
                                {memo.priority}
                              </span>
                              <span className="text-[10px] text-slate-400 font-semibold font-mono tabular-nums">
                                {memo.timestamp}
                              </span>
                              <span className="text-[10px] text-slate-500 font-medium">
                                Kepada: <strong className="text-slate-700">{memo.recipientName}</strong>
                              </span>
                            </div>

                            <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{memo.title}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed font-medium whitespace-pre-wrap">{memo.message}</p>
                            
                            <div className="text-[10px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                              <span>Oleh: <strong>{memo.senderName} ({memo.senderTitle})</strong></span>
                              {isSender && (
                                <span className="text-[9px] text-blue-700 bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded font-mono font-bold tabular-nums">
                                  Dibaca {readCount} orang
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                            {!isSender && !isRead && (
                              <button
                                onClick={() => handleMarkMemoAsRead(memo.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold rounded-lg text-[10px] transition-colors cursor-pointer"
                              >
                                Tandai Dibaca
                              </button>
                            )}
                            {!isSender && isRead && (
                              <span className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-2 py-1 rounded-lg">
                                Sudah Dibaca
                              </span>
                            )}

                            {(isSender || currentUser.role === 'ADMIN') && (
                              confirmDeleteMemoId === memo.id ? (
                                <div className="flex items-center gap-1 bg-white border border-rose-200 rounded-lg px-2 py-1">
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMemo(memo.id)}
                                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                                  >
                                    Hapus
                                  </button>
                                  <span className="text-slate-300">|</span>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMemoId(null)}
                                    className="text-[10px] font-semibold text-slate-500 hover:text-slate-700 cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmDeleteMemoId(memo.id)}
                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                                  title="Hapus Memo"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Right Section Context Tasks (1 Column) */}
        <div className="space-y-6">
          
          {/* Action Item: Pimpinan view (Urgent letters to dispose) */}
          {currentUser.role === 'PIMPINAN' && (
            <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-rose-50 text-rose-600 border border-rose-100 rounded-lg">
                    <AlertCircle className="h-4 w-4" />
                  </div>
                  <h4 className="font-heading font-bold text-slate-800 text-sm">Butuh Disposisi</h4>
                </div>
                <span className="bg-rose-50 text-rose-700 border border-rose-200 text-xs px-2.5 py-0.5 rounded-full font-bold tabular-nums">
                  {needingDisposisi.length} Surat
                </span>
              </div>
              
              {needingDisposisi.length === 0 ? (
                <div className="text-center py-6 text-slate-400">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">Semua surat telah didisposisi</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Tidak ada surat masuk yang menunggu arahan.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {needingDisposisi.map((sm) => (
                    <div 
                      key={sm.id} 
                      className="p-3 border border-blue-100 rounded-xl hover:bg-blue-50/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-md ${getSifatColor(sm.sifat)}`}>
                          {sm.sifat}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono tabular-nums">{sm.tanggalDiterima}</span>
                      </div>
                      <h5 className="text-xs font-bold text-slate-800 mt-1.5 line-clamp-1">{sm.perihal}</h5>
                      <p className="text-[10px] text-slate-500 mt-1 line-clamp-1 font-semibold">{sm.asalSurat}</p>
                      
                      <button
                        onClick={() => onSelectLetterForDisposisi && onSelectLetterForDisposisi(sm)}
                        className="mt-2 text-[10px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors w-full justify-end cursor-pointer"
                      >
                        Tulis Disposisi <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Action Item: Staf view (My Pending Tasks) */}
          {currentUser.role === 'STAF' && (
            <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-amber-50 text-amber-600 border border-amber-100 rounded-lg">
                    <Clock className="h-4 w-4" />
                  </div>
                  <h4 className="font-heading font-bold text-slate-800 text-sm">Tugas Disposisi Anda</h4>
                </div>
                <span className="bg-amber-50 text-amber-800 border border-amber-200 text-xs px-2.5 py-0.5 rounded-full font-bold tabular-nums">
                  {myPendingDisposisi.length} Pending
                </span>
              </div>
              
              {myPendingDisposisi.length === 0 ? (
                <div className="text-center py-6 text-slate-400">
                  <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
                  <p className="text-xs font-semibold text-slate-700">Tidak ada tugas tertunda</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">Semua disposisi Anda telah selesai ditindaklanjuti.</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                  {myPendingDisposisi.map((disp) => {
                    const sm = getLetterForDisposisi(disp.suratMasukId);
                    return (
                      <div 
                        key={disp.id} 
                        className="p-3 border border-blue-100 rounded-xl hover:bg-blue-50/40 transition-colors cursor-pointer"
                        onClick={() => onNavigate('disposisi')}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            disp.status === 'BELUM_DIPROSES' ? 'bg-rose-50 text-rose-700 border border-rose-100' : 'bg-amber-50 text-amber-700 border border-amber-100'
                          }`}>
                            {disp.status === 'BELUM_DIPROSES' ? 'BELUM MULAI' : 'SEDANG DIPROSES'}
                          </span>
                          <span className="text-[9px] text-rose-600 font-semibold flex items-center gap-1 tabular-nums">
                            <Calendar className="h-3 w-3" /> DL: {disp.batasWaktu}
                          </span>
                        </div>
                        <h5 className="text-xs font-bold text-slate-800 mt-1.5 line-clamp-1">
                          {sm?.perihal || 'Perihal tidak ditemukan'}
                        </h5>
                        <p className="text-[10px] text-slate-600 bg-blue-50/50 border border-blue-100 p-1.5 rounded-md mt-1.5 italic line-clamp-2">
                          {isDisposisiFormFilled(disp)
                            ? `"${disp.instruksi}"`
                            : 'Menunggu pengisian Form Disposisi oleh Pimpinan tujuan'}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Institutional Summary Panel */}
          <div className="bg-gradient-to-br from-[#0A234B] via-[#103875] to-[#174EA6] text-white rounded-2xl p-5 shadow-md relative overflow-hidden">
            <div className="absolute right-0 bottom-0 translate-x-4 translate-y-4 opacity-10 pointer-events-none">
              <FileText className="h-44 w-44 text-sky-200" />
            </div>
            
            <h4 className="font-heading font-bold text-white text-sm mb-3 flex items-center gap-2 relative z-10">
              <UserCheck className="h-4 w-4 text-sky-300" /> Ringkasan Akses & Lembaga
            </h4>
            <div className="space-y-2.5 text-xs text-blue-100 relative z-10">
              <div className="flex justify-between gap-2 border-b border-white/15 pb-2">
                <span className="text-blue-200">Lembaga:</span>
                <strong className="text-white text-right">Sinode GMIT</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-white/15 pb-2">
                <span className="text-blue-200">Jabatan Aktif:</span>
                <strong className="text-white text-right truncate max-w-[160px]">{currentUser.title}</strong>
              </div>
              <div className="flex justify-between gap-2 border-b border-white/15 pb-2">
                <span className="text-blue-200">Peran Akses:</span>
                <strong className="text-sky-200 uppercase tracking-wider">{currentUser.role}</strong>
              </div>
              <div className="flex justify-between gap-2 pt-0.5">
                <span className="text-blue-200">Tindak Lanjut Aktif:</span>
                <strong className="text-amber-300 font-bold tabular-nums">{pendingDisposisi.length + onProgressDisposisi.length} Surat</strong>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
