import React, { useState } from 'react';
import {
  SuratMasuk,
  Disposisi,
  User,
  StatusTindakLanjut,
  STAFF_LIST,
  SuratKeluar,
  SifatSurat,
  IncomingWorkflowStage,
  isDisposisiTargetedToUser,
  isDisposisiFormFilled,
  ADMIN_PENGETIK_NAMES,
  getAdminPengetikDisplayName
} from '../types';
import { LETTER_TEMPLATES } from './SuratKeluarList';
import { triggerAppNotification } from '../utils/notificationService';
import { 
  ClipboardList, 
  Search, 
  Calendar, 
  UserCheck, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  FileText, 
  Briefcase,
  Check,
  Sparkles,
  X,
  Eye,
  Edit2,
  Trash2,
  Undo2,
  FileCheck,
  Archive
} from 'lucide-react';

interface DisposisiListProps {
  suratMasukList: SuratMasuk[];
  currentUser: User;
  onUpdateDisposisiStatus: (
    suratId: string, 
    disposisiId: string, 
    status: StatusTindakLanjut, 
    catatan?: string
  ) => void;
  onDeleteDisposisi?: (suratId: string, disposisiId: string) => void;
  users?: User[];
  onAddSuratKeluar?: (newSurat: SuratKeluar) => void;
  onUpdateSuratMasuk?: (updated: SuratMasuk) => void;
  suratKeluarList?: SuratKeluar[];
}

export default function DisposisiList({
  suratMasukList,
  currentUser,
  onUpdateDisposisiStatus,
  onDeleteDisposisi,
  users = STAFF_LIST,
  onAddSuratKeluar,
  onUpdateSuratMasuk,
  suratKeluarList = []
}: DisposisiListProps) {
  
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('SEMUA'); // SEMUA, BELUM_DIISI, BELUM_DIPROSES, DIBACA, SEDANG_DIPROSES, SELESAI
  const [scopeFilter, setScopeFilter] = useState<'DITUJUKAN_KE_SAYA' | 'SEMUA'>(
    currentUser.role === 'ADMIN' ? 'SEMUA' : 'DITUJUKAN_KE_SAYA'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  React.useEffect(() => {
    setScopeFilter(currentUser.role === 'ADMIN' ? 'SEMUA' : 'DITUJUKAN_KE_SAYA');
  }, [currentUser.id, currentUser.role]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };
  
  // Modal states
  const [selectedDispForDetails, setSelectedDispForDetails] = useState<{ disp: Disposisi; letter: SuratMasuk } | null>(null);
  const [selectedDispForUpdate, setSelectedDispForUpdate] = useState<{ disp: Disposisi; letter: SuratMasuk } | null>(null);
  const [selectedDispForFillForm, setSelectedDispForFillForm] = useState<{ disp: Disposisi; letter: SuratMasuk } | null>(null);
  const [dispToDelete, setDispToDelete] = useState<{ disp: Disposisi; letter: SuratMasuk } | null>(null);

  // Fill Form Disposisi modal states
  const [fillFormInstruksi, setFillFormInstruksi] = useState('');
  const [fillFormTargetUserId, setFillFormTargetUserId] = useState('');
  const [fillFormBatasWaktu, setFillFormBatasWaktu] = useState(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [fillFormReturnToUpp, setFillFormReturnToUpp] = useState(false);

  const FILL_FORM_TEMPLATES = [
    'Harap segera ditindaklanjuti dan laporkan hasilnya kepada Majelis Sinode.',
    'Mohon dipelajari dan siapkan rancangan Surat Balasan resmi.',
    'Segera koordinasikan dengan Kepala UPP Umum dan Kerumahtanggaan.',
    'Untuk dihadiri / diwakilkan sesuai jadwal agenda terlampir.',
    'Arsipkan sebagai dokumen resmi Kantor Sinode GMIT.',
  ];

  const handleDeleteConfirm = () => {
    if (!dispToDelete || !onDeleteDisposisi) return;
    onDeleteDisposisi(dispToDelete.letter.id, dispToDelete.disp.id);
    if (selectedDispForDetails?.disp.id === dispToDelete.disp.id) {
      setSelectedDispForDetails(null);
    }
    if (selectedDispForUpdate?.disp.id === dispToDelete.disp.id) {
      setSelectedDispForUpdate(null);
    }
    if (selectedDispForFillForm?.disp.id === dispToDelete.disp.id) {
      setSelectedDispForFillForm(null);
    }
    setDispToDelete(null);
    showToast('Catatan disposisi berhasil dihapus.');
  };
  
  // Appoint Admin 1/2/3 state variables
  const [selectedDispForAppoint, setSelectedDispForAppoint] = useState<{ disp: Disposisi; letter: SuratMasuk } | null>(null);
  const [selectedAdminSlot, setSelectedAdminSlot] = useState<'Admin 1' | 'Admin 2' | 'Admin 3'>('Admin 1');
  const [appointStaffId, setAppointStaffId] = useState('');
  const [appointPerihal, setAppointPerihal] = useState('');
  const [appointPenerima, setAppointPenerima] = useState('');
  const [appointSifat, setAppointSifat] = useState<SifatSurat>('BIASA');
  const [appointRingkasan, setAppointRingkasan] = useState('');

  // Staf response form states
  const [progressStatus, setProgressStatus] = useState<StatusTindakLanjut>('SEDANG_DIPROSES');
  const [catatanTindakLanjut, setCatatanTindakLanjut] = useState('');
  
  // Follow-up letter drafting states
  const [shouldCreateFollowUp, setShouldCreateFollowUp] = useState(false);
  const [followUpPenerima, setFollowUpPenerima] = useState('');
  const [followUpPerihal, setFollowUpPerihal] = useState('');
  const [followUpRingkasan, setFollowUpRingkasan] = useState('');

  const resolveAdminCandidate = (slot: 'Admin 1' | 'Admin 2' | 'Admin 3') => {
    const roleMap: Record<'Admin 1' | 'Admin 2' | 'Admin 3', User['workflowRole']> = {
      'Admin 1': 'ADMIN_1',
      'Admin 2': 'ADMIN_2',
      'Admin 3': 'ADMIN_3'
    };
    const matchedUser =
      users.find(u => u.workflowRole === roleMap[slot]) ||
      users.find(u => u.workflowRole === 'KEPALA_UPP') ||
      users.find(u => u.role === 'STAF') ||
      currentUser;
    return {
      id: matchedUser.id,
      name: ADMIN_PENGETIK_NAMES[slot],
    };
  };

  // Dynamic lookup for selected disposition to reflect status change immediately
  const activeDetailData = selectedDispForDetails ? (() => {
    const foundLetter = suratMasukList.find(sm => sm.id === selectedDispForDetails.letter.id);
    if (!foundLetter) return selectedDispForDetails;
    const foundDisp = foundLetter.disposisi?.find(d => d.id === selectedDispForDetails.disp.id);
    if (!foundDisp) return selectedDispForDetails;
    return { disp: foundDisp, letter: foundLetter };
  })() : null;

  const handleViewDetails = (item: { disp: Disposisi; letter: SuratMasuk }) => {
    setSelectedDispForDetails(item);
    if (item.disp.status === 'BELUM_DIPROSES') {
      onUpdateDisposisiStatus(item.letter.id, item.disp.id, 'DIBACA');
    }
  };

  const handleReturnToKepalaUpp = (item: { disp: Disposisi; letter: SuratMasuk }) => {
    if (!onUpdateSuratMasuk) return;
    const today = new Date().toISOString().split('T')[0];
    const prevWf = item.letter.workflow || { stage: 'DISPOSISI_DIISI_PIMPINAN' as IncomingWorkflowStage };

    const updatedDisps = (item.letter.disposisi || []).map(d =>
      d.id === item.disp.id
        ? { ...d, dikembalikanKeKepalaUpp: true, tanggalDikembalikanUpp: today }
        : d
    );

    const updatedLetter: SuratMasuk = {
      ...item.letter,
      disposisi: updatedDisps,
      workflow: {
        ...prevWf,
        stage: 'DIKEMBALIKAN_KE_KEPALA_UPP',
        dikembalikanKeKepalaUppAt: today,
        history: [
          ...(prevWf.history || []),
          {
            stage: 'DIKEMBALIKAN_KE_KEPALA_UPP',
            label: 'Disposisi dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan',
            actor: currentUser.name,
            timestamp: today
          }
        ]
      }
    };

    onUpdateSuratMasuk(updatedLetter);
    triggerAppNotification({
      title: 'Disposisi Dikembalikan ke Kepala UPP',
      message: `Disposisi surat "${item.letter.perihal}" telah dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan untuk menunjuk Admin 1, Admin 2, atau Admin 3.`,
      type: 'DISPOSISI_BARU',
      linkToTab: 'disposisi',
      relatedId: item.letter.id
    });
    showToast(`Disposisi "${item.letter.noSurat}" dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan.`);
  };

  const handleOpenAppointModal = (item: { disp: Disposisi; letter: SuratMasuk }) => {
    setSelectedDispForAppoint(item);
    setAppointPerihal(`Tindak Lanjut: ${item.letter.perihal}`);
    setAppointPenerima(item.letter.asalSurat);
    setAppointSifat(item.letter.sifat);
    setSelectedAdminSlot('Admin 1');

    const admin1 = resolveAdminCandidate('Admin 1');
    setAppointStaffId(admin1 ? admin1.id : '');

    const dispInstruksiPreview = isDisposisiFormFilled(item.disp)
      ? item.disp.instruksi
      : 'Menunggu pengisian Form Disposisi Pimpinan';
    setAppointRingkasan(`Menindaklanjuti Form Disposisi Surat Masuk ${item.letter.noAgenda || item.letter.noSurat} perihal "${item.letter.perihal}" dari ${item.letter.asalSurat}. Instruksi pimpinan: "${dispInstruksiPreview}".`);
  };

  const handleOpenFillFormModal = (item: { disp: Disposisi; letter: SuratMasuk }) => {
    setSelectedDispForFillForm(item);
    setFillFormInstruksi(item.disp.instruksi || '');
    setFillFormBatasWaktu(
      item.disp.batasWaktu ||
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
    );
    const kepalaUpp = users.find(u => u.workflowRole === 'KEPALA_UPP');
    const currentReceiver = users.find(u => u.id === item.disp.penerimaId);
    const defaultTarget =
      currentReceiver && currentReceiver.role !== 'PIMPINAN'
        ? currentReceiver.id
        : kepalaUpp?.id || users.find(u => u.role === 'ADMIN')?.id || item.disp.penerimaId;
    setFillFormTargetUserId(defaultTarget);
    setFillFormReturnToUpp(Boolean(item.disp.dikembalikanKeKepalaUpp));
  };

  const handleFillDisposisiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispForFillForm || !onUpdateSuratMasuk) return;
    if (!fillFormInstruksi.trim()) {
      showToast('Silakan isi catatan/instruksi Form Disposisi terlebih dahulu.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const { disp, letter } = selectedDispForFillForm;
    const prevWf = letter.workflow || { stage: 'DIARAHKAN_KE_PIMPINAN' as IncomingWorkflowStage };

    const updatedDisps = (letter.disposisi || []).map(d =>
      d.id === disp.id
        ? {
            ...d,
            tanggalDisposisi: today,
            pengirimId: currentUser.id,
            penerimaId: fillFormTargetUserId || d.penerimaId,
            tujuanPimpinan:
              d.tujuanPimpinan && d.tujuanPimpinan.length > 0
                ? d.tujuanPimpinan
                : [currentUser.title],
            instruksi: fillFormInstruksi.trim(),
            formDiisiOlehPimpinan: true,
            diisiOleh: `${currentUser.title} (${currentUser.name})`,
            tanggalDiisiPimpinan: today,
            batasWaktu: fillFormBatasWaktu || d.batasWaktu,
            dikembalikanKeKepalaUpp: fillFormReturnToUpp ? true : d.dikembalikanKeKepalaUpp,
            tanggalDikembalikanUpp: fillFormReturnToUpp ? (d.tanggalDikembalikanUpp || today) : d.tanggalDikembalikanUpp,
          }
        : d
    );

    const newHistory = [
      ...(prevWf.history || []),
      {
        stage: 'DISPOSISI_DIISI_PIMPINAN' as IncomingWorkflowStage,
        label: `Form Disposisi diisi oleh ${currentUser.title}`,
        actor: currentUser.name,
        timestamp: today,
        note: fillFormInstruksi.trim(),
      },
      ...(fillFormReturnToUpp
        ? [
            {
              stage: 'DIKEMBALIKAN_KE_KEPALA_UPP' as IncomingWorkflowStage,
              label: 'Disposisi dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan',
              actor: currentUser.name,
              timestamp: today,
            },
          ]
        : []),
    ];

    const updatedLetter: SuratMasuk = {
      ...letter,
      disposisi: updatedDisps,
      workflow: {
        ...prevWf,
        stage: fillFormReturnToUpp ? 'DIKEMBALIKAN_KE_KEPALA_UPP' : 'DISPOSISI_DIISI_PIMPINAN',
        isiDisposisiPimpinan: fillFormInstruksi.trim(),
        diisiOlehPimpinan: `${currentUser.title} (${currentUser.name})`,
        tanggalIsiDisposisi: today,
        dikembalikanKeKepalaUppAt: fillFormReturnToUpp ? today : prevWf.dikembalikanKeKepalaUppAt,
        history: newHistory,
      },
    };

    onUpdateSuratMasuk(updatedLetter);
    triggerAppNotification({
      title: fillFormReturnToUpp
        ? 'Form Disposisi Diisi & Dikembalikan ke Kepala UPP'
        : 'Form Disposisi Telah Diisi Pimpinan',
      message: `${currentUser.title} mengisi Form Disposisi untuk "${letter.perihal}": "${fillFormInstruksi.trim()}".`,
      type: 'DISPOSISI_BARU',
      linkToTab: 'disposisi',
      relatedId: letter.id,
    });
    showToast(
      fillFormReturnToUpp
        ? 'Form Disposisi berhasil diisi dan dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan!'
        : 'Form Disposisi berhasil diisi dan disimpan!'
    );
    setSelectedDispForFillForm(null);
  };

  const handleAppointSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispForAppoint || !onAddSuratKeluar) return;

    const candidate = resolveAdminCandidate(selectedAdminSlot);
    const pickedUserId = candidate.id || appointStaffId || currentUser.id;
    const pickedName = candidate.name;
    if (!appointPerihal.trim()) {
      showToast('Silakan isi perihal Surat Keluar.');
      return;
    }
    if (!appointPenerima.trim()) {
      showToast('Silakan isi tujuan/penerima Surat Keluar.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const sequenceNum = String(suratKeluarList.length + 1).padStart(3, '0');
    const newNoSurat = `${sequenceNum}/GMIT-MS/UPP/${new Date().getFullYear()}`;

    const newSurat: SuratKeluar = {
      id: `sk-${Date.now()}`,
      noSurat: newNoSurat,
      penerima: appointPenerima.trim(),
      perihal: appointPerihal.trim(),
      tanggalSurat: today,
      tanggalDikirim: today,
      sifat: appointSifat,
      ringkasan: appointRingkasan.trim(),
      status: 'DRAFT',
      pembuatId: pickedUserId,
      adminPengetikLabel: selectedAdminSlot,
      suratMasukId: selectedDispForAppoint.letter.id,
      disposisiId: selectedDispForAppoint.disp.id,
      ttdType: 'KETUA_WAKIL_SEKRETARIS'
    };

    onAddSuratKeluar(newSurat);

    if (onUpdateSuratMasuk) {
      const prevWf = selectedDispForAppoint.letter.workflow || { stage: 'DIKEMBALIKAN_KE_KEPALA_UPP' as IncomingWorkflowStage };
      onUpdateSuratMasuk({
        ...selectedDispForAppoint.letter,
        disposisi: (selectedDispForAppoint.letter.disposisi || []).map(d =>
          d.id === selectedDispForAppoint.disp.id
            ? {
                ...d,
                status: 'SEDANG_DIPROSES',
                dikembalikanKeKepalaUpp: true,
                adminPengetikId: pickedUserId,
                adminPengetikLabel: selectedAdminSlot
              }
            : d
        ),
        workflow: {
          ...prevWf,
          stage: 'DITUNJUK_ADMIN_SURAT_KELUAR',
          adminPengetikId: pickedUserId,
          adminPengetikLabel: selectedAdminSlot,
          suratKeluarId: newSurat.id,
          history: [
            ...(prevWf.history || []),
            {
              stage: 'DITUNJUK_ADMIN_SURAT_KELUAR',
              label: `Kepala UPP menunjuk ${selectedAdminSlot} (${pickedName}) mengetik Surat Keluar (${newSurat.noSurat})`,
              actor: currentUser.name,
              timestamp: today
            }
          ]
        }
      });
    }

    triggerAppNotification({
      title: `Penugasan Pengetikan (${selectedAdminSlot})`,
      message: `${selectedAdminSlot} (${pickedName}) ditunjuk untuk mengetik Surat Keluar No. ${newSurat.noSurat} perihal "${newSurat.perihal}".`,
      type: 'SURAT_KELUAR_BARU',
      linkToTab: 'surat-keluar',
      relatedId: newSurat.id
    });

    showToast(`Berhasil menunjuk ${selectedAdminSlot} (${pickedName})! Draf Surat Keluar ${newSurat.noSurat} telah dibuat.`);
    setSelectedDispForAppoint(null);
  };

  const canAppointStaff = 
    currentUser.workflowRole === 'KEPALA_UPP' ||
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'PIMPINAN' ||
    currentUser.title.toLowerCase().includes('upp');

  // Collect all dispositions with their parent letters
  const allDisposisiWithLetters = suratMasukList.flatMap(sm => {
    const disposisis = sm.disposisi || [];
    return disposisis.map(d => ({
      disp: d,
      letter: sm
    }));
  });

  // Filter dispositions based on current user role and scope filter
  const isStaf = currentUser.role === 'STAF';
  const myTargetedDisposisi = allDisposisiWithLetters.filter(item =>
    isDisposisiTargetedToUser(item.disp, currentUser)
  );
  const roleFilteredDisposisi = isStaf
    ? myTargetedDisposisi
    : scopeFilter === 'DITUJUKAN_KE_SAYA'
    ? myTargetedDisposisi
    : allDisposisiWithLetters;

  // Apply search query and status filters
  const finalFilteredDisposisi = roleFilteredDisposisi.filter(item => {
    const matchesStatus =
      filterStatus === 'SEMUA'
        ? true
        : filterStatus === 'BELUM_DIISI'
        ? !isDisposisiFormFilled(item.disp)
        : item.disp.status === filterStatus;
    
    const staffMember = users.find(s => s.id === item.disp.penerimaId);
    const staffName = staffMember ? staffMember.name : '';
    const staffTitle = staffMember ? staffMember.title : '';
    const tujuanText = item.disp.tujuanPimpinan ? item.disp.tujuanPimpinan.join(' ') : '';
    const q = searchQuery.toLowerCase();
    const matchesSearch = 
      item.disp.instruksi.toLowerCase().includes(q) ||
      item.letter.perihal.toLowerCase().includes(q) ||
      item.letter.noSurat.toLowerCase().includes(q) ||
      (item.letter.noAgenda || '').toLowerCase().includes(q) ||
      item.letter.asalSurat.toLowerCase().includes(q) ||
      tujuanText.toLowerCase().includes(q) ||
      staffName.toLowerCase().includes(q) ||
      staffTitle.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });

  // Calculate stats for overview
  const totalMyDisp = roleFilteredDisposisi.length;
  const totalUnfilledForms = roleFilteredDisposisi.filter(item => !isDisposisiFormFilled(item.disp)).length;
  const totalMyPending = roleFilteredDisposisi.filter(item => item.disp.status === 'BELUM_DIPROSES').length;
  const totalMyProcessing = roleFilteredDisposisi.filter(item => item.disp.status === 'SEDANG_DIPROSES').length;
  const totalMyCompleted = roleFilteredDisposisi.filter(item => item.disp.status === 'SELESAI').length;

  // Workload analysis for Pimpinan / Admin
  const staffStats = users.filter(s => s.role === 'STAF' && (s.status || 'AKTIF') === 'AKTIF').map(staff => {
    const staffDisposisi = allDisposisiWithLetters.filter(item => item.disp.penerimaId === staff.id);
    const completed = staffDisposisi.filter(item => item.disp.status === 'SELESAI').length;
    const active = staffDisposisi.length - completed;
    return {
      ...staff,
      total: staffDisposisi.length,
      completed,
      active,
    };
  });

  const handleUpdateStatusSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDispForUpdate) return;

    onUpdateDisposisiStatus(
      selectedDispForUpdate.letter.id,
      selectedDispForUpdate.disp.id,
      progressStatus,
      progressStatus === 'SELESAI' || catatanTindakLanjut ? catatanTindakLanjut : undefined
    );

    // If shouldCreateFollowUp is checked, create a Surat Keluar
    if (shouldCreateFollowUp && onAddSuratKeluar) {
      if (!followUpPenerima.trim() || !followUpPerihal.trim() || !followUpRingkasan.trim()) {
        showToast('Mohon lengkapi semua kolom draf Surat Keluar terlebih dahulu.');
        return;
      }

      const sequenceNum = String(suratKeluarList.length + 1).padStart(3, '0');
      const stdTmpl = LETTER_TEMPLATES.find(t => t.id === 'tmpl-gmit-resmi') || LETTER_TEMPLATES[0];
      let generatedCode = stdTmpl.code;
      if (generatedCode.includes('[INDEX]')) {
        generatedCode = generatedCode.replace('[INDEX]', sequenceNum);
      } else if (generatedCode.startsWith('....')) {
        generatedCode = generatedCode.replace('....', `${sequenceNum}`);
      }

      const adminLabel =
        currentUser.workflowRole === 'ADMIN_1'
          ? 'Admin 1'
          : currentUser.workflowRole === 'ADMIN_2'
          ? 'Admin 2'
          : currentUser.workflowRole === 'ADMIN_3'
          ? 'Admin 3'
          : undefined;

      const newSurat: SuratKeluar = {
        id: `sk-${Date.now()}`,
        noSurat: generatedCode,
        penerima: followUpPenerima.trim(),
        perihal: followUpPerihal.trim(),
        tanggalSurat: new Date().toISOString().split('T')[0],
        tanggalDikirim: '-',
        sifat: stdTmpl.sifat,
        ringkasan: followUpRingkasan.trim(),
        status: 'DRAFT',
        pembuatId: currentUser.id,
        adminPengetikLabel: adminLabel,
        suratMasukId: selectedDispForUpdate.letter.id,
        disposisiId: selectedDispForUpdate.disp.id,
        fileName: `${stdTmpl.name.split(' ')[0]}_${sequenceNum}.pdf`,
        fileSize: '420 KB'
      };

      onAddSuratKeluar(newSurat);
      showToast(`Tindak lanjut & Draf Surat Keluar "${followUpPerihal}" berhasil disimpan ke menu Surat Keluar.`);
    } else {
      showToast('Laporan progres tindak lanjut disposisi berhasil disimpan!');
    }
    
    // Close modal and reset
    setSelectedDispForUpdate(null);
    setCatatanTindakLanjut('');
    setShouldCreateFollowUp(false);
    setFollowUpPenerima('');
    setFollowUpPerihal('');
    setFollowUpRingkasan('');
  };

  const getStatusBadge = (status: StatusTindakLanjut) => {
    switch (status) {
      case 'SELESAI':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-lg">
            <CheckCircle2 className="h-3 w-3 shrink-0" /> Selesai
          </span>
        );
      case 'SEDANG_DIPROSES':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-lg">
            <Clock className="h-3 w-3 shrink-0 text-amber-600" /> Sedang Diproses
          </span>
        );
      case 'DIBACA':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded-lg">
            <Eye className="h-3 w-3 shrink-0 text-blue-600" /> Dibaca
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 rounded-lg">
            <AlertCircle className="h-3 w-3 shrink-0" /> Belum Diproses
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 border border-blue-100 rounded-2xl shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl shadow-xs shrink-0">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-heading font-extrabold text-slate-900 text-xl tracking-tight">
              Daftar Disposisi Surat Masuk
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {isStaf 
                ? 'Tindak lanjuti instruksi pimpinan dan laporkan perkembangan hasil kerja Anda langsung ke sistem.'
                : 'Isi Form Disposisi yang diarahkan kepada pejabat Majelis Sinode GMIT, pantau tujuan disposisi, dan teruskan ke Kepala UPP.'}
            </p>
          </div>
        </div>
        {!isStaf && (
          <div className="flex items-center gap-1.5 bg-blue-50/70 p-1 rounded-xl border border-blue-100 shrink-0">
            <button
              type="button"
              onClick={() => setScopeFilter('DITUJUKAN_KE_SAYA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scopeFilter === 'DITUJUKAN_KE_SAYA'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Ditujukan ke Saya ({myTargetedDisposisi.length})
            </button>
            <button
              type="button"
              onClick={() => setScopeFilter('SEMUA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                scopeFilter === 'SEMUA'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Semua Disposisi ({allDisposisiWithLetters.length})
            </button>
          </div>
        )}
      </div>

      {/* STATS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-blue-100 rounded-2xl p-5 shadow-xs tabular-nums">
        <div className="space-y-1 text-center sm:text-left sm:border-r border-blue-100 pb-3 sm:pb-0">
          <span className="text-[10px] text-blue-700 font-bold uppercase tracking-wider">Total Disposisi</span>
          <div className="text-2xl font-black text-slate-900">{totalMyDisp} <span className="text-xs font-normal text-slate-500">Surat</span></div>
        </div>
        <div className="space-y-1 text-center sm:text-left sm:border-r border-blue-100 pb-3 sm:pb-0">
          <span className="text-[10px] text-sky-700 font-bold uppercase tracking-wider">
            {isStaf ? 'Belum Mulai' : 'Form Menunggu Diisi'}
          </span>
          <div className="text-2xl font-black text-sky-600">
            {isStaf ? totalMyPending : totalUnfilledForms} <span className="text-xs font-normal text-slate-500">Form</span>
          </div>
        </div>
        <div className="space-y-1 text-center sm:text-left sm:border-r border-blue-100">
          <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wider">Sedang Diproses</span>
          <div className="text-2xl font-black text-amber-600">{totalMyProcessing} <span className="text-xs font-normal text-slate-500">Surat</span></div>
        </div>
        <div className="space-y-1 text-center sm:text-left">
          <span className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider">Selesai</span>
          <div className="text-2xl font-black text-emerald-600">{totalMyCompleted} <span className="text-xs font-normal text-slate-500">Surat</span></div>
        </div>
      </div>

      {!isStaf && staffStats.length > 0 && (
        <div className="bg-white border border-blue-100 rounded-2xl p-5 shadow-xs tabular-nums">
          <h3 className="font-heading font-bold text-xs text-blue-900 uppercase tracking-wider mb-3.5 flex items-center gap-1.5">
            <Briefcase className="h-4 w-4 text-blue-600" /> Progres Kerja Staf Pelaksana
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {staffStats.map((st) => {
              const completionRate = st.total > 0 ? Math.round((st.completed / st.total) * 100) : 0;
              return (
                <div key={st.id} className="p-3.5 border border-blue-100 bg-blue-50/35 hover:bg-blue-50/60 transition-colors rounded-xl space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-slate-800 truncate">{st.title}</h4>
                      <p className="text-[10px] text-slate-500 line-clamp-1">{st.name.split(',')[0]}</p>
                    </div>
                    <span className="bg-blue-100 text-blue-800 border border-blue-200 text-[10px] font-extrabold px-2 py-0.5 rounded-md shrink-0">
                      {st.total} Total
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[9px] text-slate-500 font-medium">
                      <span>Penyelesaian</span>
                      <span className="font-bold text-blue-800">{completionRate}% ({st.completed}/{st.total})</span>
                    </div>
                    <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden">
                      <div 
                        style={{ width: `${completionRate}%` }}
                        className="h-full bg-gradient-to-r from-blue-600 to-sky-400 rounded-full"
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-[10px] text-slate-600 pt-1 font-medium">
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" /> {st.active} Aktif</span>
                    <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> {st.completed} Selesai</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* FILTER & SEARCH PANEL */}
      <div className="bg-white p-5 border border-blue-100 rounded-2xl shadow-xs grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative md:col-span-2">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-blue-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Cari berdasarkan No Surat, Asal Surat, Perihal, atau Pimpinan Tujuan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-blue-50/40 border border-blue-100 rounded-xl py-2.5 pl-10 pr-4 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
          />
        </div>

        {/* Status filter */}
        <div className="relative">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full bg-blue-50/40 border border-blue-100 rounded-xl py-2.5 px-3 text-xs text-slate-700 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 cursor-pointer appearance-none font-medium"
            style={{ backgroundImage: 'url("data:image/svg+xml;charset=UTF-8,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%232563eb\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpolyline points=\'6 9 12 15 18 9\'%3E%3C/polyline%3E%3C/svg%3E")', backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', backgroundSize: '14px' }}
          >
            <option value="SEMUA">Semua Status</option>
            <option value="BELUM_DIISI">Form Disposisi Belum Diisi</option>
            <option value="BELUM_DIPROSES">Belum Diproses</option>
            <option value="SEDANG_DIPROSES">Sedang Diproses</option>
            <option value="SELESAI">Selesai</option>
          </select>
        </div>
      </div>

      {/* TABLE LIST VIEW */}
      <div className="bg-white border border-blue-100 rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-blue-50/70 border-b border-blue-100 text-blue-900 uppercase text-[10px] tracking-wider font-bold">
                <th className="py-3 px-4 w-12 text-center">No.</th>
                <th className="py-3 px-4">No Surat</th>
                <th className="py-3 px-4">Asal Surat</th>
                <th className="py-3 px-4">Perihal</th>
                <th className="py-3 px-4">Tanggal Disposisi</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50 text-xs text-slate-700">
              {finalFilteredDisposisi.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400 font-semibold bg-white">
                    <ClipboardList className="h-10 w-10 text-blue-200 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-slate-700">Tidak ada data disposisi yang ditemukan</p>
                    <p className="text-xs text-slate-400 mt-1">Coba sesuaikan kata kunci pencarian atau filter status Anda.</p>
                  </td>
                </tr>
              ) : (
                finalFilteredDisposisi.map((item, idx) => {
                  const isAssignedToMe = isDisposisiTargetedToUser(item.disp, currentUser);
                  const isFilled = isDisposisiFormFilled(item.disp);
                  const canFillThisForm =
                    Boolean(onUpdateSuratMasuk) &&
                    (currentUser.role === 'PIMPINAN' || currentUser.role === 'ADMIN' || isAssignedToMe);
                  const receiver = users.find(s => s.id === item.disp.penerimaId);
                  const tujuanLabel =
                    item.disp.tujuanPimpinan && item.disp.tujuanPimpinan.length > 0
                      ? item.disp.tujuanPimpinan.join(', ')
                      : receiver?.title || 'Pimpinan MS GMIT';
                  
                  return (
                    <tr key={item.disp.id} className={`hover:bg-blue-50/40 transition duration-150 ${!isFilled ? 'bg-sky-50/25' : ''}`}>
                      
                      {/* 1. NO */}
                      <td className="py-4 px-4 text-center font-bold text-blue-400 border-r border-blue-50 tabular-nums">
                        {idx + 1}
                      </td>

                      {/* 2. No Surat */}
                      <td className="py-4 px-4 font-mono text-blue-800 font-semibold tracking-tight whitespace-nowrap">
                        {item.letter.noSurat}
                      </td>

                      {/* 3. Asal Surat */}
                      <td className="py-4 px-4 text-slate-700 font-medium max-w-[180px] truncate">
                        {item.letter.asalSurat}
                      </td>

                      {/* 4. Perihal & Alur GMIT */}
                      <td className="py-4 px-4">
                        <div className="space-y-1.5 max-w-[320px]">
                          <span className="font-semibold text-slate-800 line-clamp-2 block leading-snug">
                            {item.letter.perihal}
                          </span>
                          <p className="text-[11px] text-slate-600 italic line-clamp-2">
                            {isFilled
                              ? `"${item.disp.instruksi}"`
                              : `Menunggu pengisian Form Disposisi oleh ${tujuanLabel}.`}
                          </p>
                          <div className="flex flex-wrap gap-1">
                            <span className="inline-flex items-center gap-1 text-[10px] text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md font-semibold">
                              Disposisi Tuju: {tujuanLabel}
                            </span>
                            {!isFilled ? (
                              <span className="inline-flex items-center gap-1 text-[10px] text-sky-800 bg-sky-100/80 border border-sky-200 px-2 py-0.5 rounded-md font-bold">
                                <Clock className="h-3 w-3" /> Menunggu Diisi
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-bold">
                                <CheckCircle2 className="h-3 w-3" /> Form Terisi
                              </span>
                            )}
                            {!isStaf && receiver && isFilled && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-slate-700 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md font-medium">
                                Diteruskan: {receiver.title}
                              </span>
                            )}
                            {(item.disp.dikembalikanKeKepalaUpp || item.letter.workflow?.stage === 'DIKEMBALIKAN_KE_KEPALA_UPP') && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-bold">
                                <Undo2 className="h-3 w-3" /> Di Kepala UPP
                              </span>
                            )}
                            {(item.disp.adminPengetikLabel || item.letter.workflow?.adminPengetikLabel) && (
                              <span className="inline-flex items-center gap-1 text-[10px] text-violet-800 bg-violet-50 border border-violet-200 px-2 py-0.5 rounded-md font-bold">
                                <UserCheck className="h-3 w-3" /> {getAdminPengetikDisplayName(item.disp.adminPengetikLabel || item.letter.workflow?.adminPengetikLabel)}
                              </span>
                            )}
                            {(() => {
                              const linkedSk = suratKeluarList.find(sk => sk.suratMasukId === item.letter.id || sk.disposisiId === item.disp.id);
                              if (!linkedSk) return null;
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-bold">
                                  <FileCheck className="h-3 w-3" /> SK: {linkedSk.status.replace(/_/g, ' ')}
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </td>

                      {/* 5. Tanggal Disposisi */}
                      <td className="py-4 px-4 text-slate-600 font-medium whitespace-nowrap tabular-nums">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-blue-400" />
                          <span>{item.disp.tanggalDisposisi}</span>
                        </div>
                      </td>

                      {/* 6. Status */}
                      <td className="py-4 px-4 text-center">
                        {getStatusBadge(item.disp.status)}
                      </td>

                      {/* 7. Aksi */}
                      <td className="py-4 px-4 text-center">
                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          {/* Detail button */}
                          <button
                            onClick={() => handleViewDetails(item)}
                            className="p-1.5 bg-white text-slate-600 hover:bg-blue-50 hover:text-blue-700 rounded-lg border border-slate-200 hover:border-blue-200 transition duration-150 cursor-pointer"
                            title="Lihat Rincian Lengkap"
                          >
                            <Eye className="h-4 w-4" />
                          </button>

                          {/* Isi Form Disposisi button */}
                          {canFillThisForm && (
                            <button
                              type="button"
                              onClick={() => handleOpenFillFormModal(item)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition duration-150 cursor-pointer ${
                                !isFilled
                                  ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white border-blue-700 hover:from-blue-700 hover:to-blue-800 shadow-xs'
                                  : 'bg-blue-50 text-blue-800 hover:bg-blue-100 border-blue-200'
                              }`}
                              title="Isi Form Disposisi Surat Masuk"
                            >
                              <ClipboardList className="h-3.5 w-3.5" />
                              <span>{isFilled ? 'Ubah Form' : 'Isi Form Disposisi'}</span>
                            </button>
                          )}

                          {/* Kembalikan ke Kepala UPP button */}
                          {onUpdateSuratMasuk && isFilled && !item.disp.dikembalikanKeKepalaUpp && (currentUser.role === 'PIMPINAN' || currentUser.role === 'ADMIN') && (
                            <button
                              onClick={() => handleReturnToKepalaUpp(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-50 text-amber-800 hover:bg-amber-100 rounded-lg border border-amber-200 text-[11px] font-bold transition duration-150 cursor-pointer"
                              title="Kembalikan disposisi yang telah diisi ke Kepala UPP Umum dan Kerumahtanggaan"
                            >
                              <Undo2 className="h-3.5 w-3.5" />
                              <span>Ke Ka. UPP</span>
                            </button>
                          )}

                          {/* Tunjuk Admin 1/2/3 button */}
                          {canAppointStaff && isFilled && onAddSuratKeluar && (
                            <button
                              onClick={() => handleOpenAppointModal(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-violet-50 text-violet-800 hover:bg-violet-100 rounded-lg border border-violet-200 text-[11px] font-bold transition duration-150 cursor-pointer"
                              title="Kepala UPP menunjuk Admin 1, Admin 2, atau Admin 3 mengetik Surat Keluar"
                            >
                              <UserCheck className="h-3.5 w-3.5" />
                              <span>Tunjuk Admin</span>
                            </button>
                          )}

                          {/* Proses Surat button */}
                          {(isAssignedToMe || !isStaf) && (
                            <button
                              onClick={() => {
                                setSelectedDispForUpdate(item);
                                setProgressStatus(item.disp.status);
                                setCatatanTindakLanjut(item.disp.catatanTindakLanjut || '');
                              }}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition duration-150 cursor-pointer ${
                                item.disp.status === 'SELESAI'
                                  ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 border-emerald-200 hover:border-emerald-300'
                                  : 'bg-blue-600 text-white hover:bg-blue-700 border-blue-600 hover:border-blue-700 shadow-3xs'
                              }`}
                              title="Proses Surat & Tindak Lanjut"
                            >
                              <Edit2 className="h-3.5 w-3.5" />
                              <span>Proses Surat</span>
                            </button>
                          )}

                          {/* Delete Disposisi button */}
                          {onDeleteDisposisi && (
                            <button
                              onClick={() => setDispToDelete(item)}
                              className="p-1.5 bg-white text-rose-600 hover:bg-rose-50 hover:text-rose-700 rounded-lg border border-slate-200 hover:border-rose-200 transition duration-150 cursor-pointer"
                              title="Hapus Disposisi"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>

                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <div className="bg-blue-50/40 border-t border-blue-100 p-4 flex items-center justify-between text-xs text-slate-500 tabular-nums">
          <div>
            Menampilkan <strong className="text-blue-900">{finalFilteredDisposisi.length}</strong> dari <strong className="text-blue-900">{allDisposisiWithLetters.length}</strong> disposisi terdaftar.
          </div>
        </div>
      </div>

      {/* DETAIL MODAL */}
      {selectedDispForDetails && activeDetailData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setSelectedDispForDetails(null)} />
          <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden relative z-10 animate-scale-up">
            <div className="p-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <FileText className="h-4 w-4 text-sky-200" />
                </div>
                <h3 className="font-heading font-extrabold text-white text-sm">Detail Informasi Disposisi</h3>
              </div>
              <button 
                onClick={() => setSelectedDispForDetails(null)}
                className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white cursor-pointer transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
              
              {/* 1. RUJUKAN SURAT */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">I. Rujukan Surat Masuk</h4>
                <div className="bg-blue-50/40 border border-blue-100 p-4 rounded-xl space-y-2.5 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-400 font-semibold">No. Surat:</span>
                    <span className="col-span-2 font-mono font-semibold text-slate-700">{activeDetailData.letter.noSurat}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-400 font-semibold">Asal Surat:</span>
                    <span className="col-span-2 font-semibold text-slate-800">{activeDetailData.letter.asalSurat}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-400 font-semibold">Perihal:</span>
                    <span className="col-span-2 text-slate-700 font-bold">{activeDetailData.letter.perihal}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-400 font-semibold">Ringkasan Isi:</span>
                    <span className="col-span-2 text-slate-600 italic">"{activeDetailData.letter.ringkasan}"</span>
                  </div>
                </div>
              </div>

              {/* 2. DETAIL INSTRUKSI DISPOSISI */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">II. Instruksi Pimpinan & Penugasan</h4>
                <div className="bg-amber-50/20 border border-amber-200/50 p-4 rounded-xl space-y-2.5 text-xs">
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-semibold">Pemberi Disposisi:</span>
                    <span className="col-span-2 font-bold text-slate-800">
                      {users.find(u => u.id === activeDetailData.disp.pengirimId)?.name || 'Pimpinan'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-semibold">Disposisi Tuju:</span>
                    <span className="col-span-2 font-bold text-blue-800">
                      {activeDetailData.disp.tujuanPimpinan && activeDetailData.disp.tujuanPimpinan.length > 0
                        ? activeDetailData.disp.tujuanPimpinan.join(', ')
                        : users.find(u => u.id === activeDetailData.disp.penerimaId)?.title || 'Pimpinan MS GMIT'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-semibold">Diteruskan Kepada:</span>
                    <span className="col-span-2 font-bold text-slate-800">
                      {users.find(u => u.id === activeDetailData.disp.penerimaId)?.name || 'Staf Pelaksana'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-semibold">Tanggal Disposisi:</span>
                    <span className="col-span-2 font-semibold text-slate-700">{activeDetailData.disp.tanggalDisposisi}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <span className="text-slate-500 font-semibold">Batas Tindak Lanjut:</span>
                    <span className="col-span-2 text-rose-600 font-extrabold">{activeDetailData.disp.batasWaktu}</span>
                  </div>
                  <div className="pt-2.5 border-t border-amber-200 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-amber-800 font-bold block">Isi Form Disposisi Pimpinan:</span>
                      {onUpdateSuratMasuk && (currentUser.role === 'PIMPINAN' || currentUser.role === 'ADMIN' || isDisposisiTargetedToUser(activeDetailData.disp, currentUser)) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDispForDetails(null);
                            handleOpenFillFormModal(activeDetailData);
                          }}
                          className="text-[11px] font-bold text-blue-700 hover:text-blue-900 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg cursor-pointer"
                        >
                          {isDisposisiFormFilled(activeDetailData.disp) ? 'Ubah Form Disposisi' : 'Isi Form Disposisi'}
                        </button>
                      )}
                    </div>
                    <p className="text-slate-800 italic bg-white p-3.5 rounded-lg border border-amber-200 leading-relaxed font-semibold">
                      {isDisposisiFormFilled(activeDetailData.disp)
                        ? `"${activeDetailData.disp.instruksi}"`
                        : 'Menunggu pengisian Form Disposisi oleh Pimpinan tujuan.'}
                    </p>
                  </div>
                </div>
              </div>

              {/* 3. HASIL TINDAK LANJUT */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">III. Laporan Hasil Pelaksanaan</h4>
                <div className="bg-emerald-50/20 border border-emerald-200/50 p-4 rounded-xl space-y-2.5 text-xs">
                  <div className="grid grid-cols-3 gap-2 items-center">
                    <span className="text-slate-500 font-semibold">Status Terakhir:</span>
                    <span className="col-span-2">{getStatusBadge(activeDetailData.disp.status)}</span>
                  </div>
                  {activeDetailData.disp.tanggalSelesai && (
                    <div className="grid grid-cols-3 gap-2">
                      <span className="text-slate-500 font-semibold">Tanggal Selesai:</span>
                      <span className="col-span-2 font-bold text-emerald-800">{activeDetailData.disp.tanggalSelesai}</span>
                    </div>
                  )}
                  <div className="pt-2.5 border-t border-emerald-200 space-y-1.5">
                    <span className="text-emerald-800 font-bold block">Laporan / Catatan Staf:</span>
                    <p className="text-slate-800 bg-white p-3.5 rounded-lg border border-emerald-200/50 leading-relaxed font-medium italic">
                      {activeDetailData.disp.catatanTindakLanjut 
                        ? `"${activeDetailData.disp.catatanTindakLanjut}"` 
                        : "Belum ada laporan tindak lanjut yang ditulis oleh staf terkait."}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4. PENGEMBALIAN KE KEPALA UPP & PENUNJUKAN ADMIN 1/2/3 */}
              {(canAppointStaff || onUpdateSuratMasuk) && (
                <div className="p-4 border border-blue-200 bg-blue-50/40 rounded-2xl space-y-3 mt-4">
                  <div className="flex items-start gap-2.5">
                    <UserCheck className="h-5 w-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <h5 className="text-xs font-bold text-blue-950">Alur Kepala UPP Umum dan Kerumahtanggaan</h5>
                      <p className="text-[10px] text-slate-600 leading-normal">
                        {activeDetailData.disp.dikembalikanKeKepalaUpp
                          ? `Disposisi telah dikembalikan ke Kepala UPP (${activeDetailData.disp.tanggalDikembalikanUpp || activeDetailData.letter.workflow?.dikembalikanKeKepalaUppAt || '-'}). Silakan tunjuk Admin 1, Admin 2, atau Admin 3 untuk mengetik Surat Keluar.`
                          : 'Kembalikan disposisi yang telah diisi pimpinan ke Kepala UPP Umum dan Kerumahtanggaan untuk menunjuk Admin pengetik Surat Keluar.'}
                      </p>
                      {activeDetailData.letter.workflow?.noArsip && (
                        <p className="text-[10px] font-bold text-emerald-700 flex items-center gap-1 pt-0.5">
                          <Archive className="h-3.5 w-3.5" /> Diarsipkan: {activeDetailData.letter.workflow.noArsip}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    {onUpdateSuratMasuk && !activeDetailData.disp.dikembalikanKeKepalaUpp && (
                      <button
                        type="button"
                        onClick={() => handleReturnToKepalaUpp(activeDetailData)}
                        className="px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Kembalikan ke Kepala UPP
                      </button>
                    )}
                    {canAppointStaff && onAddSuratKeluar && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedDispForDetails(null);
                          handleOpenAppointModal(activeDetailData);
                        }}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer shadow-sm transition"
                      >
                        <UserCheck className="h-4 w-4" />
                        <span>Tunjuk Admin 1 / 2 / 3</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

            </div>

            <div className="p-5 border-t border-blue-100 flex items-center justify-between bg-blue-50/40">
              {onDeleteDisposisi ? (
                <button
                  type="button"
                  onClick={() => setDispToDelete(activeDetailData)}
                  className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition duration-150 cursor-pointer flex items-center gap-1.5"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Disposisi Ini</span>
                </button>
              ) : <div />}
              <button
                onClick={() => setSelectedDispForDetails(null)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition duration-150 cursor-pointer"
              >
                Tutup Rincian
              </button>
            </div>
          </div>
        </div>
      )}

      {/* UPDATE STATUS MODAL (PROSES SURAT) */}
      {selectedDispForUpdate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => {
            setSelectedDispForUpdate(null);
            setShouldCreateFollowUp(false);
          }} />
          <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden relative z-10 animate-scale-up">
            <div className="p-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <Sparkles className="h-4 w-4 text-sky-200" />
                </div>
                <h3 className="font-heading font-extrabold text-white text-sm">Proses & Tindak Lanjut Surat Masuk</h3>
              </div>
              <button 
                onClick={() => {
                  setSelectedDispForUpdate(null);
                  setShouldCreateFollowUp(false);
                }}
                className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white cursor-pointer transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleUpdateStatusSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              
              {/* Brief context */}
              <div className="space-y-1 bg-blue-50/40 p-3.5 rounded-xl border border-blue-100 text-xs">
                <span className="text-[9px] text-blue-700 font-bold uppercase block">Rujukan Surat & Instruksi</span>
                <p className="font-bold text-slate-800 line-clamp-1">{selectedDispForUpdate.letter.perihal}</p>
                <p className="text-[10px] text-slate-500 font-mono mt-0.5">Asal: {selectedDispForUpdate.letter.asalSurat} | No: {selectedDispForUpdate.letter.noSurat}</p>
                <p className="text-slate-600 italic mt-1.5 bg-white border border-blue-100 p-2.5 rounded-md font-medium">
                  {isDisposisiFormFilled(selectedDispForUpdate.disp)
                    ? `"${selectedDispForUpdate.disp.instruksi}"`
                    : 'Form Disposisi belum diisi oleh Pimpinan tujuan.'}
                </p>
              </div>

              {/* Status input */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">Pilih Status Baru</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setProgressStatus('BELUM_DIPROSES')}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold smooth-transition cursor-pointer ${
                      progressStatus === 'BELUM_DIPROSES'
                        ? 'bg-rose-50 text-rose-800 border-rose-300 ring-2 ring-rose-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <AlertCircle className="h-4 w-4 text-rose-500" /> 
                    <span>Belum Mulai</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProgressStatus('SEDANG_DIPROSES')}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold smooth-transition cursor-pointer ${
                      progressStatus === 'SEDANG_DIPROSES'
                        ? 'bg-amber-50 text-amber-800 border-amber-300 ring-2 ring-amber-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="h-4 w-4 text-amber-500" />
                    <span>Diproses</span>
                  </button>
                  
                  <button
                    type="button"
                    onClick={() => setProgressStatus('SELESAI')}
                    className={`p-2.5 border rounded-xl flex flex-col items-center justify-center gap-1 text-[11px] font-bold smooth-transition cursor-pointer ${
                      progressStatus === 'SELESAI'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 ring-2 ring-emerald-100'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    <span>Selesai</span>
                  </button>
                </div>
              </div>

              {/* Action Note text box */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                  Laporan Hasil Tindak Lanjut {progressStatus === 'SELESAI' && <span className="text-red-500">*</span>}
                </label>
                <textarea
                  required={progressStatus === 'SELESAI'}
                  rows={3}
                  placeholder={
                    progressStatus === 'SELESAI' 
                      ? 'Ketik hasil penyelesaian kerja, koordinasi, atau rincian keputusan di sini (Wajib diisi jika status Selesai)...'
                      : 'Ketik laporan progres pengerjaan saat ini (Opsional untuk status Belum Mulai / Diproses)...'
                  }
                  value={catatanTindakLanjut}
                  onChange={(e) => setCatatanTindakLanjut(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Optional Surat Keluar Draft creation */}
              {onAddSuratKeluar && (
                <div className="border border-blue-200 bg-blue-50/35 p-4 rounded-xl space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={shouldCreateFollowUp}
                      onChange={(e) => {
                        setShouldCreateFollowUp(e.target.checked);
                        if (e.target.checked && selectedDispForUpdate) {
                          // Pre-fill with standard template
                          const stdTmpl = LETTER_TEMPLATES.find(t => t.id === 'tmpl-gmit-resmi') || LETTER_TEMPLATES[0];
                          setFollowUpPerihal(stdTmpl.perihal);
                          setFollowUpPenerima(selectedDispForUpdate.letter.asalSurat || 'Masing - masing di - Tempat');
                          setFollowUpRingkasan(stdTmpl.ringkasan);
                        }
                      }}
                      className="rounded border-blue-300 text-blue-600 focus:ring-blue-500 h-4 w-4"
                    />
                    <div className="text-xs font-bold text-slate-800">
                      Buat Draf Surat Keluar Resmi (Balasan / Tindak Lanjut)
                    </div>
                  </label>
                  
                  {shouldCreateFollowUp && (
                    <div className="space-y-3 pt-3 border-t border-blue-100 animate-fade-in text-xs">
                      <div className="p-2 bg-blue-50 rounded-lg border border-blue-200 text-[10px] text-blue-800 font-bold flex items-center gap-1.5">
                        <span className="text-blue-600">★</span>
                        <span>Menggunakan Template Standar: <strong>Surat Undangan Resmi Majelis Sinode GMIT</strong></span>
                      </div>
                      
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Penerima Tujuan <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          required={shouldCreateFollowUp}
                          value={followUpPenerima}
                          onChange={(e) => setFollowUpPenerima(e.target.value)}
                          placeholder="Instansi atau pihak penerima surat..."
                          className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Perihal Surat <span className="text-red-500">*</span></label>
                        <input
                          type="text"
                          required={shouldCreateFollowUp}
                          value={followUpPerihal}
                          onChange={(e) => setFollowUpPerihal(e.target.value)}
                          placeholder="Sifat perihal surat keluar resmi..."
                          className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Isi / Ringkasan Surat <span className="text-red-500">*</span></label>
                        <textarea
                          required={shouldCreateFollowUp}
                          rows={4}
                          value={followUpRingkasan}
                          onChange={(e) => setFollowUpRingkasan(e.target.value)}
                          placeholder="Ketik rincian agenda, waktu, dan tempat kegiatan..."
                          className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDispForUpdate(null);
                    setShouldCreateFollowUp(false);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 cursor-pointer flex items-center gap-1 shadow-xs"
                >
                  <Check className="h-3.5 w-3.5" /> 
                  <span>Simpan & Proses</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PENUNJUKAN ADMIN 1 / ADMIN 2 / ADMIN 3 PEMBUAT SURAT KELUAR MODAL */}
      {selectedDispForAppoint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setSelectedDispForAppoint(null)} />
          <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden relative z-10 animate-scale-up">
            <div className="p-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <UserCheck className="h-4 w-4 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-white text-sm">Kepala UPP: Tunjuk Admin Pengetik Surat Keluar</h3>
                  <p className="text-[10px] text-blue-100">Pilih Admin 1, Admin 2, atau Admin 3 untuk mengetik Surat Keluar</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDispForAppoint(null)}
                className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white cursor-pointer transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleAppointSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              
              <div className="bg-blue-50/50 p-3.5 rounded-xl border border-blue-100 space-y-1">
                <p className="text-[10px] font-bold text-blue-800 uppercase tracking-wider">Rujukan Surat Masuk & Disposisi</p>
                <p className="text-xs font-bold text-slate-800">{selectedDispForAppoint.letter.perihal}</p>
                <p className="text-[10px] text-slate-500 font-mono">
                  {selectedDispForAppoint.letter.noAgenda ? `Agenda: ${selectedDispForAppoint.letter.noAgenda} | ` : ''}
                  No: {selectedDispForAppoint.letter.noSurat} | Dari: {selectedDispForAppoint.letter.asalSurat}
                </p>
              </div>

              {/* Pilih Admin 1, Admin 2, atau Admin 3 */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-600 block">Pilih Admin Pengetik Surat Keluar <span className="text-rose-500">*</span></label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(['Admin 1', 'Admin 2', 'Admin 3'] as const).map((slot) => {
                    const candidate = resolveAdminCandidate(slot);
                    const isPicked = selectedAdminSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => {
                          setSelectedAdminSlot(slot);
                          if (candidate) setAppointStaffId(candidate.id);
                        }}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          isPicked
                            ? 'bg-blue-600 text-white border-blue-700 shadow-xs'
                            : 'bg-blue-50/30 text-slate-700 border-blue-100 hover:bg-blue-50'
                        }`}
                      >
                        <span className="text-xs font-extrabold block">{slot}</span>
                        <span className={`text-[10px] block truncate mt-0.5 ${isPicked ? 'text-blue-100' : 'text-slate-500'}`}>
                          {candidate?.name || slot}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Perihal Surat Balasan */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Perihal Surat Keluar <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={appointPerihal}
                  onChange={(e) => setAppointPerihal(e.target.value)}
                  placeholder="Ketik perihal draf surat keluar..."
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Tujuan/Penerima Surat Keluar */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Tujuan / Penerima <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={appointPenerima}
                  onChange={(e) => setAppointPenerima(e.target.value)}
                  placeholder="Instansi / Pihak tujuan..."
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Sifat Surat */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Sifat Surat</label>
                  <select
                    value={appointSifat}
                    onChange={(e) => setAppointSifat(e.target.value as SifatSurat)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="BIASA">Biasa</option>
                    <option value="PENTING">Penting</option>
                    <option value="RAHASIA">Rahasia</option>
                    <option value="SANGAT_RAHASIA">Sangat Rahasia</option>
                  </select>
                </div>

                {/* Draft Number Notice */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Status Draf</label>
                  <div className="w-full text-xs border border-dashed border-blue-200 rounded-xl p-2.5 bg-blue-50/40 text-blue-800 font-bold flex items-center justify-center">
                    DRAF ({selectedAdminSlot})
                  </div>
                </div>
              </div>

              {/* Ringkasan Penugasan & Keterangan Tambahan */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Instruksi Penugasan / Ringkasan Isi</label>
                <textarea
                  rows={4}
                  value={appointRingkasan}
                  onChange={(e) => setAppointRingkasan(e.target.value)}
                  placeholder="Ketik catatan tugas atau draf ringkasan isi surat keluar..."
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setSelectedDispForAppoint(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 cursor-pointer flex items-center gap-1.5 shadow-sm transition"
                >
                  <Check className="h-4 w-4" /> 
                  <span>Tugaskan {selectedAdminSlot}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS DISPOSISI */}
      {dispToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setDispToDelete(null)} />
          <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden relative z-10 p-6 space-y-4 animate-scale-up">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 bg-rose-50 rounded-full border border-rose-100 shrink-0">
                <Trash2 className="h-6 w-6" />
              </div>
              <div>
                <h3 className="font-heading font-extrabold text-slate-900 text-base">Hapus Disposisi Surat</h3>
                <p className="text-xs text-slate-500">Tindakan ini akan menghapus catatan disposisi ini secara permanen.</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs space-y-1.5">
              <p className="text-slate-600">
                <strong className="text-slate-800">No. Surat:</strong> {dispToDelete.letter.noSurat}
              </p>
              <p className="text-slate-600">
                <strong className="text-slate-800">Perihal:</strong> {dispToDelete.letter.perihal}
              </p>
              <p className="text-slate-600">
                <strong className="text-slate-800">Penerima Disposisi:</strong> {users.find(u => u.id === dispToDelete.disp.penerimaId)?.title || 'Staf Pelaksana'}
              </p>
              <p className="text-slate-600 italic">
                <strong className="text-slate-800 not-italic">Instruksi:</strong>{' '}
                {isDisposisiFormFilled(dispToDelete.disp)
                  ? `"${dispToDelete.disp.instruksi}"`
                  : 'Menunggu pengisian Form Disposisi Pimpinan'}
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus data disposisi ini?
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDispToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Ya, Hapus Disposisi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ISI FORM DISPOSISI SURAT MASUK */}
      {selectedDispForFillForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs" onClick={() => setSelectedDispForFillForm(null)} />
          <div className="bg-white border border-blue-100 rounded-2xl shadow-2xl max-w-xl w-full overflow-hidden relative z-10 animate-scale-up">
            <div className="p-5 border-b border-blue-800/30 flex items-center justify-between bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <ClipboardList className="h-4 w-4 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-heading font-extrabold text-white text-sm">Isi Form Disposisi Surat Masuk</h3>
                  <p className="text-[10px] text-blue-100">
                    Disposisi tuju: {selectedDispForFillForm.disp.tujuanPimpinan?.join(', ') || currentUser.title}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDispForFillForm(null)}
                className="p-1.5 hover:bg-white/15 rounded-lg text-blue-100 hover:text-white cursor-pointer transition"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleFillDisposisiSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 space-y-1 text-xs">
                <span className="text-[10px] font-bold text-blue-700 uppercase tracking-wider block">
                  Surat Masuk Terkait
                </span>
                <p className="font-bold text-slate-900">{selectedDispForFillForm.letter.perihal}</p>
                <p className="text-[11px] text-slate-600 font-mono">
                  {selectedDispForFillForm.letter.noAgenda ? `Agenda: ${selectedDispForFillForm.letter.noAgenda} • ` : ''}
                  No: {selectedDispForFillForm.letter.noSurat} • Dari: {selectedDispForFillForm.letter.asalSurat}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Diteruskan Kepada</label>
                  <select
                    value={fillFormTargetUserId}
                    onChange={(e) => setFillFormTargetUserId(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.title} ({u.name.split(',')[0]})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-600 block">Tenggat Waktu Selesai</label>
                  <input
                    type="date"
                    required
                    value={fillFormBatasWaktu}
                    onChange={(e) => setFillFormBatasWaktu(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">Pilihan Cepat Isi Disposisi</label>
                <div className="flex flex-wrap gap-1.5">
                  {FILL_FORM_TEMPLATES.map((tmpl, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setFillFormInstruksi(tmpl)}
                      className="text-[10px] px-2.5 py-1 rounded-lg border border-blue-100 bg-blue-50/40 text-blue-800 hover:bg-blue-100 cursor-pointer text-left"
                    >
                      {tmpl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600 block">
                  Isi Form Disposisi / Catatan Instruksi Pimpinan <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={4}
                  value={fillFormInstruksi}
                  onChange={(e) => setFillFormInstruksi(e.target.value)}
                  placeholder="Ketik arahan atau instruksi disposisi pimpinan di sini..."
                  className="w-full text-xs border border-blue-100 rounded-xl p-3 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl border border-amber-200 bg-amber-50/50 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={fillFormReturnToUpp}
                  onChange={(e) => setFillFormReturnToUpp(e.target.checked)}
                  className="rounded border-amber-400 text-amber-600 focus:ring-amber-500 h-4 w-4"
                />
                <span className="text-xs font-semibold text-amber-950">
                  Sekaligus kembalikan ke Kepala UPP Umum dan Kerumahtanggaan setelah disimpan
                </span>
              </label>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setSelectedDispForFillForm(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm transition"
                >
                  <Check className="h-4 w-4" />
                  <span>Simpan Form Disposisi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B2249] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-blue-700/60 flex items-center gap-3 animate-slide-up">
          <CheckCircle2 className="h-5 w-5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-blue-50">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="p-1 hover:bg-blue-800/60 rounded-lg text-blue-300 hover:text-white cursor-pointer ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

    </div>
  );
}
