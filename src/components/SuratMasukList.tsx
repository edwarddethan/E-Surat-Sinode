import React, { useState, useRef } from 'react';
import {
  SuratMasuk,
  SuratKeluar,
  SifatSurat,
  User,
  Disposisi,
  STAFF_LIST,
  IncomingWorkflowStage,
  MSH_LEADERSHIP_POSITIONS,
  resolveLeaderUserByPosition,
  isDisposisiTargetedToUser,
  isDisposisiFormFilled,
  ADMIN_PENGETIK_NAMES,
  getAdminPengetikDisplayName
} from '../types';
import { triggerAppNotification } from '../utils/notificationService';
import { 
  Inbox, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  FileText, 
  Calendar, 
  Building2, 
  Download, 
  UploadCloud, 
  X, 
  ArrowRight,
  ClipboardList,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Check,
  Printer,
  ZoomIn,
  ZoomOut,
  Edit3,
  BookOpen,
  FileCheck,
  Send,
  UserCheck,
  Undo2,
  Archive
} from 'lucide-react';

interface SuratMasukListProps {
  suratMasukList: SuratMasuk[];
  currentUser: User;
  onAddSuratMasuk: (newSurat: SuratMasuk) => void;
  onUpdateSuratMasuk?: (updatedSurat: SuratMasuk) => void;
  onAddDisposisi: (suratId: string, disposisi: Disposisi) => void;
  onDeleteDisposisi?: (suratId: string, disposisiId: string) => void;
  onDeleteSuratMasuk?: (id: string) => void;
  selectLetterForDisposisi: SuratMasuk | null;
  clearSelectedLetterForDisposisi: () => void;
  users?: User[];
  onAddUser?: (user: User) => void;
  onAddSuratKeluar?: (newSurat: SuratKeluar) => void;
  suratKeluarList?: SuratKeluar[];
}

export default function SuratMasukList({
  suratMasukList,
  currentUser,
  onAddSuratMasuk,
  onUpdateSuratMasuk,
  onAddDisposisi,
  onDeleteDisposisi,
  onDeleteSuratMasuk,
  selectLetterForDisposisi,
  clearSelectedLetterForDisposisi,
  users = STAFF_LIST,
  onAddUser,
  onAddSuratKeluar,
  suratKeluarList = []
}: SuratMasukListProps) {
  
  // UI States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [dispToDelete, setDispToDelete] = useState<{ dispId: string; letterId: string; instruksi: string } | null>(null);
  const [selectedLetter, setSelectedLetter] = useState<SuratMasuk | null>(null);
  const [letterToDelete, setLetterToDelete] = useState<SuratMasuk | null>(null);
  const [fileToPreview, setFileToPreview] = useState<SuratMasuk | null>(null);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [previewMode, setPreviewMode] = useState<'UPLOADED' | 'SYSTEM'>('SYSTEM');
  const [safeBlobUrl, setSafeBlobUrl] = useState<string | null>(null);
  const [viewMethod, setViewMethod] = useState<'VISUAL' | 'IFRAME'>('VISUAL');

  // Edit Modal & Toast States
  const [letterToEdit, setLetterToEdit] = useState<SuratMasuk | null>(null);
  const [editNoAgenda, setEditNoAgenda] = useState('');
  const [editNoSurat, setEditNoSurat] = useState('');
  const [editAsalSurat, setEditAsalSurat] = useState('');
  const [editPenerima, setEditPenerima] = useState('');
  const [editPerihal, setEditPerihal] = useState('');
  const [editRingkasan, setEditRingkasan] = useState('');
  const [editSifat, setEditSifat] = useState<SifatSurat>('BIASA');
  const [editTanggalSurat, setEditTanggalSurat] = useState('');
  const [editTanggalDiterima, setEditTanggalDiterima] = useState('');
  const [editAllowedRecipients, setEditAllowedRecipients] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const openEditModal = (sm: SuratMasuk) => {
    setLetterToEdit(sm);
    setEditNoAgenda(sm.noAgenda || '');
    setEditNoSurat(sm.noSurat);
    setEditAsalSurat(sm.asalSurat);
    setEditPenerima(sm.penerima || '');
    setEditPerihal(sm.perihal);
    setEditRingkasan(sm.ringkasan);
    setEditSifat(sm.sifat);
    setEditTanggalSurat(sm.tanggalSurat);
    setEditTanggalDiterima(sm.tanggalDiterima);
    setEditAllowedRecipients(sm.allowedRecipients || ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara']);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!letterToEdit || !onUpdateSuratMasuk) return;
    const updated: SuratMasuk = {
      ...letterToEdit,
      noAgenda: editNoAgenda.trim() || undefined,
      noSurat: editNoSurat.trim(),
      asalSurat: editAsalSurat.trim(),
      penerima: editPenerima.trim(),
      perihal: editPerihal.trim(),
      ringkasan: editRingkasan.trim(),
      sifat: editSifat,
      tanggalSurat: editTanggalSurat,
      tanggalDiterima: editTanggalDiterima,
      allowedRecipients: editSifat === 'BIASA' ? undefined : editAllowedRecipients,
    };
    onUpdateSuratMasuk(updated);
    setLetterToEdit(null);
    showToast(`Perubahan Surat Masuk "${updated.noSurat}" berhasil disimpan secara permanen!`);
  };

  // Reset viewMethod when preview letter changes
  React.useEffect(() => {
    setViewMethod('VISUAL');
  }, [fileToPreview?.id]);

  // Convert base64 data URL to local object URL for safe iframe/image viewing
  React.useEffect(() => {
    if (!fileToPreview?.fileUrl) {
      setSafeBlobUrl(null);
      return;
    }

    if (!fileToPreview.fileUrl.startsWith('data:')) {
      setSafeBlobUrl(fileToPreview.fileUrl);
      return;
    }

    try {
      const parts = fileToPreview.fileUrl.split(',');
      if (parts.length < 2) {
        setSafeBlobUrl(fileToPreview.fileUrl);
        return;
      }
      const mimeMatch = parts[0].match(/:(.*?);/);
      if (!mimeMatch) {
        setSafeBlobUrl(fileToPreview.fileUrl);
        return;
      }
      const mime = mimeMatch[1];
      const binary = atob(parts[1]);
      const array = [];
      for (let i = 0; i < binary.length; i++) {
        array.push(binary.charCodeAt(i));
      }
      const blob = new Blob([new Uint8Array(array)], { type: mime });
      const objectUrl = URL.createObjectURL(blob);
      setSafeBlobUrl(objectUrl);

      return () => {
        URL.revokeObjectURL(objectUrl);
      };
    } catch (err) {
      console.error('Error converting data URI to blob:', err);
      setSafeBlobUrl(fileToPreview.fileUrl);
    }
  }, [fileToPreview?.fileUrl]);
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSifat, setFilterSifat] = useState<string>('SEMUA');
  const [filterDisposisi, setFilterDisposisi] = useState<string>('SEMUA'); // SEMUA, BELUM, SUDAH
  const [filterTahap, setFilterTahap] = useState<string>('SEMUA');

  // Ledger & Disposition Form Modals
  const [isLedgerModalOpen, setIsLedgerModalOpen] = useState(false);
  const [formDisposisiLetter, setFormDisposisiLetter] = useState<SuratMasuk | null>(null);

  // New Letter Form States
  const [newNoAgenda, setNewNoAgenda] = useState('');
  const [newNoSurat, setNewNoSurat] = useState('');
  const [newAsalSurat, setNewAsalSurat] = useState('');
  const [newPenerima, setNewPenerima] = useState('Wakil Sekretaris Sinode GMIT');
  const [newPerihal, setNewPerihal] = useState('');
  const [newTanggalSurat, setNewTanggalSurat] = useState(new Date().toISOString().split('T')[0]);
  const [newTanggalDiterima, setNewTanggalDiterima] = useState(new Date().toISOString().split('T')[0]);
  const [newSifat, setNewSifat] = useState<SifatSurat>('BIASA');
  const [newAllowedRecipients, setNewAllowedRecipients] = useState<string[]>([
    'Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara'
  ]);
  const [newRingkasan, setNewRingkasan] = useState('');
  const [newDiterimaArsiparis, setNewDiterimaArsiparis] = useState(true);
  const [newSepengetahuanWasek, setNewSepengetahuanWasek] = useState(true);
  const [newSepengetahuanKepalaUpp, setNewSepengetahuanKepalaUpp] = useState(true);
  const [newFormDisposisiDisertakan, setNewFormDisposisiDisertakan] = useState(true);
  
  // File upload simulation state
  const [attachedFile, setAttachedFile] = useState<{name: string, size: string, url?: string} | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // New Disposition Form States (inside detail modal)
  const [dispPenerimaId, setDispPenerimaId] = useState('');
  const [dispInstruksiText, setDispInstruksiText] = useState('');
  const [dispInstruksiTemplate, setDispInstruksiTemplate] = useState('');
  const [dispBatasWaktu, setDispBatasWaktu] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5); // Default 5 days from now
    return d.toISOString().split('T')[0];
  });

  // GMIT Workflow Action States (inside detail modal)
  const [selectedMshTargets, setSelectedMshTargets] = useState<string[]>([
    'Wakil Sekretaris Sinode GMIT'
  ]);
  const [returnUppNote, setReturnUppNote] = useState('');
  const [selectedAdminChoice, setSelectedAdminChoice] = useState<'Admin 1' | 'Admin 2' | 'Admin 3'>('Admin 1');
  const [assignSkPerihal, setAssignSkPerihal] = useState('');
  const [assignSkPenerima, setAssignSkPenerima] = useState('');

  // Custom Staf Pelaksana Form States
  const [isCustomStafFormActive, setIsCustomStafFormActive] = useState(false);
  const [newCustomStafName, setNewCustomStafName] = useState('');
  const [newCustomStafTitle, setNewCustomStafTitle] = useState('Staf Pelaksana');

  const TEMPLATE_INSTRUKSI = [
    'Harap tindak lanjuti sesuai keputusan Majelis Sinode GMIT.',
    'Koordinasikan dengan UPP terkait dan siapkan draf balasan resmi.',
    'Hadiri undangan mewakili Majelis Sinode GMIT dan laporkan hasilnya.',
    'Setuju dilaksanakan sesuai anggaran & ketentuan Sinode GMIT.',
    'Siapkan surat keluar balasan melalui Kepala UPP Umum dan Kerumahtanggaan.',
    'Segera pelajari untuk dibahas dalam rapat Majelis Sinode Harian.'
  ];

  const getStageMeta = (stage?: IncomingWorkflowStage) => {
    switch (stage) {
      case 'DIARAHKAN_KE_PIMPINAN':
        return { step: 2, label: 'Diarahkan ke Pimpinan MS', short: 'Ke Pimpinan', badge: 'bg-blue-50 text-blue-800 border-blue-200' };
      case 'DISPOSISI_DIISI_PIMPINAN':
        return { step: 3, label: 'Form Disposisi Diisi Pimpinan', short: 'Disposisi Diisi', badge: 'bg-indigo-50 text-indigo-800 border-indigo-200' };
      case 'DIKEMBALIKAN_KE_KEPALA_UPP':
        return { step: 4, label: 'Dikembalikan ke Kepala UPP', short: 'Di Kepala UPP', badge: 'bg-amber-50 text-amber-800 border-amber-200' };
      case 'DITUNJUK_ADMIN_SURAT_KELUAR':
        return { step: 5, label: 'Pengetikan Admin 1/2/3', short: 'Diketik Admin', badge: 'bg-violet-50 text-violet-800 border-violet-200' };
      case 'MENUNGGU_PEMERIKSAAN_UPP':
        return { step: 6, label: 'Diperiksa Kepala UPP', short: 'Pemeriksaan UPP', badge: 'bg-orange-50 text-orange-800 border-orange-200' };
      case 'SELESAI_DIPERIKSA_UPP':
        return { step: 7, label: 'Selesai Diperiksa Ka. UPP', short: 'Siap Arsip', badge: 'bg-teal-50 text-teal-800 border-teal-200' };
      case 'DIARSIPKAN':
        return { step: 8, label: 'Selesai & Diarsipkan', short: 'Diarsipkan', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' };
      case 'DITERIMA_ARSIPARIS':
      default:
        return { step: 1, label: 'Diagendakan Arsiparis', short: 'Diagendakan', badge: 'bg-sky-50 text-sky-800 border-sky-200' };
    }
  };

  const resolveAdminUser = (adminLabel: 'Admin 1' | 'Admin 2' | 'Admin 3') => {
    const roleMap: Record<'Admin 1' | 'Admin 2' | 'Admin 3', User['workflowRole']> = {
      'Admin 1': 'ADMIN_1',
      'Admin 2': 'ADMIN_2',
      'Admin 3': 'ADMIN_3'
    };
    const matchedUser =
      users.find(u => u.workflowRole === roleMap[adminLabel]) ||
      users.find(u => u.workflowRole === 'KEPALA_UPP') ||
      users.find(u => u.role === 'STAF') ||
      currentUser;
    return {
      id: matchedUser.id,
      name: ADMIN_PENGETIK_NAMES[adminLabel],
    };
  };

  // Sync workflow form defaults when opening detail modal
  React.useEffect(() => {
    if (selectedLetter) {
      setSelectedMshTargets(
        selectedLetter.workflow?.pimpinanTujuan && selectedLetter.workflow.pimpinanTujuan.length > 0
          ? selectedLetter.workflow.pimpinanTujuan
          : ['Wakil Sekretaris Sinode GMIT']
      );
      setAssignSkPerihal(`Balasan / Tindak Lanjut: ${selectedLetter.perihal}`);
      setAssignSkPenerima(selectedLetter.asalSurat);
      setReturnUppNote('');
    }
  }, [selectedLetter?.id]);

  // If there's an external trigger to write a disposition, open the detail modal and set action
  React.useEffect(() => {
    if (selectLetterForDisposisi) {
      setSelectedLetter(selectLetterForDisposisi);
      // Pre-fill first leadership or kepala UPP recipient
      const potentialRecipients = users.filter(s => s.workflowRole === 'KEPALA_UPP' || s.role === 'PIMPINAN' || s.role === 'STAF');
      if (potentialRecipients.length > 0) {
        setDispPenerimaId(potentialRecipients[0].id);
      }
    }
  }, [selectLetterForDisposisi, users]);

  // Handle Drag Events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  // Handle Drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 
        ? `${(sizeKB / 1024).toFixed(1)} MB` 
        : `${sizeKB} KB`;
      
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedFile({ 
          name: file.name, 
          size: sizeStr, 
          url: reader.result as string 
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const sizeKB = Math.round(file.size / 1024);
      const sizeStr = sizeKB > 1024 
        ? `${(sizeKB / 1024).toFixed(1)} MB` 
        : `${sizeKB} KB`;
      
      const reader = new FileReader();
      reader.onload = () => {
        setAttachedFile({ 
          name: file.name, 
          size: sizeStr, 
          url: reader.result as string 
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSelectTemplate = (tmpl: string) => {
    setDispInstruksiTemplate(tmpl);
    setDispInstruksiText(tmpl);
  };

  // Create Letter Submit (Arsiparis agenda + sepengetahuan Wasek & Kepala UPP + Form Disposisi)
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoSurat || !newAsalSurat || !newPerihal || !newRingkasan) {
      showToast('Mohon lengkapi semua kolom wajib terlebih dahulu.');
      return;
    }

    const generatedAgenda =
      newNoAgenda.trim() ||
      `${(suratMasukList.length + 1).toString().padStart(3, '0')}/BSM-GMIT/${new Date().getFullYear()}`;

    const newLetter: SuratMasuk = {
      id: `sm-${Date.now()}`,
      noAgenda: generatedAgenda,
      noSurat: newNoSurat,
      asalSurat: newAsalSurat,
      penerima: newPenerima.trim() || 'Wakil Sekretaris Sinode GMIT',
      perihal: newPerihal,
      tanggalSurat: newTanggalSurat,
      tanggalDiterima: newTanggalDiterima,
      sifat: newSifat,
      ringkasan: newRingkasan,
      fileName: attachedFile ? attachedFile.name : 'berkas_surat_terpindai.pdf',
      fileSize: attachedFile ? attachedFile.size : '1.4 MB',
      fileUrl: attachedFile ? attachedFile.url : undefined,
      disposisi: [],
      allowedRecipients: (newSifat === 'RAHASIA' || newSifat === 'SANGAT_RAHASIA') 
        ? (newAllowedRecipients.length > 0 ? newAllowedRecipients : ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara'])
        : undefined,
      workflow: {
        stage: 'DITERIMA_ARSIPARIS',
        diterimaOlehName: currentUser.workflowRole === 'ARSIPARIS' ? currentUser.name : 'Arsiparis Kantor Sinode GMIT',
        tanggalDiterimaArsiparis: newTanggalDiterima,
        sepengetahuanWakilSekretaris: newSepengetahuanWasek,
        sepengetahuanKepalaUpp: newSepengetahuanKepalaUpp,
        formDisposisiDisertakan: newFormDisposisiDisertakan,
        history: [
          {
            stage: 'DITERIMA_ARSIPARIS',
            label: `${newDiterimaArsiparis ? 'Diterima Arsiparis & diagendakan di Buku Surat Masuk' : 'Dicatat di sistem'}${newFormDisposisiDisertakan ? ' disertai Form Disposisi ke Wakil Sekretaris Sinode GMIT' : ''}`,
            actor: currentUser.name,
            timestamp: newTanggalDiterima,
            note: `Sepengetahuan: ${[
              newSepengetahuanWasek ? 'Wakil Sekretaris Sinode GMIT' : null,
              newSepengetahuanKepalaUpp ? 'Kepala UPP Umum dan Kerumahtanggaan' : null
            ].filter(Boolean).join(' & ') || '-'}`
          }
        ]
      }
    };

    onAddSuratMasuk(newLetter);
    showToast(`Surat Masuk No. "${newLetter.noSurat}" diagendakan (${newLetter.noAgenda}) dengan Form Disposisi ke Wakil Sekretaris!`);
    
    triggerAppNotification({
      title: 'Surat Masuk Baru Diagendakan Arsiparis',
      message: `Agenda ${newLetter.noAgenda} dari "${newLetter.asalSurat}" perihal "${newLetter.perihal}" telah diterima sepengetahuan Wakil Sekretaris & Kepala UPP disertai Form Disposisi.`,
      type: 'SURAT_MASUK_BARU',
      linkToTab: 'surat-masuk',
      relatedId: newLetter.id
    });
    
    // Reset Form
    setNewNoAgenda('');
    setNewNoSurat('');
    setNewAsalSurat('');
    setNewPenerima('Wakil Sekretaris Sinode GMIT');
    setNewPerihal('');
    setNewRingkasan('');
    setNewSifat('BIASA');
    setNewAllowedRecipients(['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara']);
    setNewDiterimaArsiparis(true);
    setNewSepengetahuanWasek(true);
    setNewSepengetahuanKepalaUpp(true);
    setNewFormDisposisiDisertakan(true);
    setAttachedFile(null);
    setIsCreateModalOpen(false);
  };

  // Direct letter + Form Disposisi to selected Majelis Sinode Harian leaders
  const handleDirectToLeaders = () => {
    if (!selectedLetter || !onUpdateSuratMasuk) return;
    if (selectedMshTargets.length === 0) {
      showToast('Pilih minimal 1 pejabat Majelis Sinode Harian tujuan Form Disposisi.');
      return;
    }
    const today = new Date().toISOString().split('T')[0];
    const defaultDeadline = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const existingDisps = selectedLetter.disposisi || [];
    const newPendingDisps: Disposisi[] = [];

    selectedMshTargets.forEach((pos, idx) => {
      const targetUser =
        resolveLeaderUserByPosition(pos, users) ||
        users.find(u => u.role === 'PIMPINAN') ||
        currentUser;

      const alreadyDirected = existingDisps.some(
        d =>
          d.tujuanPimpinan?.some(t => t.trim().toLowerCase() === pos.trim().toLowerCase()) ||
          (d.penerimaId === targetUser.id && !isDisposisiFormFilled(d))
      );

      if (!alreadyDirected) {
        newPendingDisps.push({
          id: `d-${Date.now()}-${idx}`,
          suratMasukId: selectedLetter.id,
          tanggalDisposisi: today,
          pengirimId: currentUser.id,
          penerimaId: targetUser.id,
          tujuanPimpinan: [pos],
          instruksi: '',
          formDiisiOlehPimpinan: false,
          batasWaktu: defaultDeadline,
          status: 'BELUM_DIPROSES',
        });
      }
    });

    const prevWf = selectedLetter.workflow || { stage: 'DITERIMA_ARSIPARIS' as IncomingWorkflowStage };
    const updated: SuratMasuk = {
      ...selectedLetter,
      disposisi: [...existingDisps, ...newPendingDisps],
      workflow: {
        ...prevWf,
        stage: 'DIARAHKAN_KE_PIMPINAN',
        formDisposisiDisertakan: true,
        pimpinanTujuan: selectedMshTargets,
        diarahkanOleh: currentUser.name,
        diarahkanAt: today,
        history: [
          ...(prevWf.history || []),
          {
            stage: 'DIARAHKAN_KE_PIMPINAN',
            label: `Surat & Form Disposisi diarahkan ke: ${selectedMshTargets.join(', ')}`,
            actor: currentUser.name,
            timestamp: today
          }
        ]
      }
    };
    onUpdateSuratMasuk(updated);
    setSelectedLetter(updated);
    triggerAppNotification({
      title: 'Form Disposisi Diarahkan ke Pimpinan MS GMIT',
      message: `Surat "${updated.perihal}" beserta Form Disposisi telah diarahkan ke ${selectedMshTargets.join(', ')}. Silakan isi Form Disposisi pada Daftar Disposisi Surat Masuk.`,
      type: 'DISPOSISI_BARU',
      linkToTab: 'disposisi',
      relatedId: updated.id
    });
    showToast(`Surat & Form Disposisi diarahkan ke ${selectedMshTargets.join(', ')} dan muncul di Daftar Disposisi.`);
  };

  // Create Disposition Submit (Pimpinan fills out Form Disposisi)
  const handleDisposisiSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLetter) return;

    let targetPenerimaId = dispPenerimaId;

    if (isCustomStafFormActive) {
      if (!newCustomStafName.trim()) {
        showToast('Silakan isi nama pelaksana baru terlebih dahulu.');
        return;
      }
      if (!newCustomStafTitle.trim()) {
        showToast('Silakan isi jabatan/posisi pelaksana baru.');
        return;
      }

      const newUserId = `u-${Date.now()}`;
      const newCustomUser: User = {
        id: newUserId,
        name: newCustomStafName.trim(),
        role: 'STAF',
        title: newCustomStafTitle.trim(),
        nip: '-',
        status: 'AKTIF',
        password: 'password123'
      };

      if (onAddUser) {
        onAddUser(newCustomUser);
      }
      targetPenerimaId = newUserId;
    } else {
      if (!targetPenerimaId) {
        const kepalaUpp = users.find(u => u.workflowRole === 'KEPALA_UPP');
        if (kepalaUpp) {
          targetPenerimaId = kepalaUpp.id;
        } else {
          showToast('Silakan pilih pejabat/staf tujuan disposisi.');
          return;
        }
      }
    }

    if (!dispInstruksiText.trim()) {
      showToast('Silakan isi isi/instruksi Form Disposisi terlebih dahulu.');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const existingDisps = selectedLetter.disposisi || [];
    const matchingPendingDisp =
      existingDisps.find(d => !isDisposisiFormFilled(d) && isDisposisiTargetedToUser(d, currentUser)) ||
      existingDisps.find(d => !isDisposisiFormFilled(d));

    let nextDisposisis: Disposisi[];
    let submittedDisp: Disposisi;

    if (matchingPendingDisp) {
      submittedDisp = {
        ...matchingPendingDisp,
        tanggalDisposisi: today,
        pengirimId: currentUser.id,
        penerimaId: targetPenerimaId,
        tujuanPimpinan:
          matchingPendingDisp.tujuanPimpinan && matchingPendingDisp.tujuanPimpinan.length > 0
            ? matchingPendingDisp.tujuanPimpinan
            : selectedMshTargets.length > 0
            ? selectedMshTargets
            : [currentUser.title],
        instruksi: dispInstruksiText.trim(),
        formDiisiOlehPimpinan: true,
        diisiOleh: `${currentUser.title} (${currentUser.name})`,
        tanggalDiisiPimpinan: today,
        batasWaktu: dispBatasWaktu,
      };
      nextDisposisis = existingDisps.map(d => (d.id === matchingPendingDisp.id ? submittedDisp : d));
    } else {
      submittedDisp = {
        id: `d-${Date.now()}`,
        suratMasukId: selectedLetter.id,
        tanggalDisposisi: today,
        pengirimId: currentUser.id,
        penerimaId: targetPenerimaId,
        tujuanPimpinan: selectedMshTargets.length > 0 ? selectedMshTargets : [currentUser.title],
        instruksi: dispInstruksiText.trim(),
        formDiisiOlehPimpinan: true,
        diisiOleh: `${currentUser.title} (${currentUser.name})`,
        tanggalDiisiPimpinan: today,
        batasWaktu: dispBatasWaktu,
        status: 'BELUM_DIPROSES',
      };
      nextDisposisis = [...existingDisps, submittedDisp];
    }

    const prevWf = selectedLetter.workflow || { stage: 'DIARAHKAN_KE_PIMPINAN' as IncomingWorkflowStage };
    const updatedLetter: SuratMasuk = {
      ...selectedLetter,
      disposisi: nextDisposisis,
      workflow: {
        ...prevWf,
        stage: 'DISPOSISI_DIISI_PIMPINAN',
        pimpinanTujuan: selectedMshTargets.length > 0 ? selectedMshTargets : prevWf.pimpinanTujuan,
        isiDisposisiPimpinan: dispInstruksiText.trim(),
        diisiOlehPimpinan: `${currentUser.title} (${currentUser.name})`,
        tanggalIsiDisposisi: today,
        history: [
          ...(prevWf.history || []),
          {
            stage: 'DISPOSISI_DIISI_PIMPINAN',
            label: `Form Disposisi diisi oleh ${currentUser.title}`,
            actor: currentUser.name,
            timestamp: today,
            note: dispInstruksiText.trim()
          }
        ]
      }
    };

    if (onUpdateSuratMasuk) {
      onUpdateSuratMasuk(updatedLetter);
    } else {
      onAddDisposisi(selectedLetter.id, submittedDisp);
    }
    setSelectedLetter(updatedLetter);

    triggerAppNotification({
      title: 'Form Disposisi Telah Diisi Pimpinan',
      message: `${currentUser.title} mengisi Form Disposisi untuk "${selectedLetter.perihal}": "${submittedDisp.instruksi}". Siap dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan.`,
      type: 'DISPOSISI_BARU',
      linkToTab: 'disposisi',
      relatedId: selectedLetter.id
    });

    // Reset Form State
    setDispInstruksiText('');
    setDispInstruksiTemplate('');
    setIsCustomStafFormActive(false);
    setNewCustomStafName('');
    setNewCustomStafTitle('Staf Pelaksana');
    showToast('Form Disposisi berhasil diisi dan disimpan!');
  };

  // Return filled disposition to Kepala UPP Umum dan Kerumahtanggaan
  const handleReturnToKepalaUpp = () => {
    if (!selectedLetter || !onUpdateSuratMasuk) return;
    const today = new Date().toISOString().split('T')[0];
    const kepalaUppUser = users.find(u => u.workflowRole === 'KEPALA_UPP');
    const prevWf = selectedLetter.workflow || { stage: 'DISPOSISI_DIISI_PIMPINAN' as IncomingWorkflowStage };

    const updatedDisps = (selectedLetter.disposisi || []).map(d => ({
      ...d,
      dikembalikanKeKepalaUpp: true,
      tanggalDikembalikanUpp: d.tanggalDikembalikanUpp || today
    }));

    const updated: SuratMasuk = {
      ...selectedLetter,
      disposisi: updatedDisps,
      workflow: {
        ...prevWf,
        stage: 'DIKEMBALIKAN_KE_KEPALA_UPP',
        dikembalikanKeKepalaUppAt: today,
        catatanKepalaUpp: returnUppNote.trim() || prevWf.catatanKepalaUpp || 'Disposisi pimpinan diterima Kepala UPP Umum dan Kerumahtanggaan untuk penunjukan Admin pengetik Surat Keluar.',
        history: [
          ...(prevWf.history || []),
          {
            stage: 'DIKEMBALIKAN_KE_KEPALA_UPP',
            label: 'Disposisi dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan',
            actor: currentUser.name,
            timestamp: today,
            note: returnUppNote.trim() || undefined
          }
        ]
      }
    };

    onUpdateSuratMasuk(updated);
    setSelectedLetter(updated);
    setReturnUppNote('');

    triggerAppNotification({
      title: 'Disposisi Dikembalikan ke Kepala UPP',
      message: `Disposisi surat "${updated.perihal}" telah dikembalikan ke ${kepalaUppUser?.name || 'Kepala UPP Umum dan Kerumahtanggaan'} untuk menunjuk Admin 1, Admin 2, atau Admin 3.`,
      type: 'DISPOSISI_BARU',
      linkToTab: 'disposisi',
      relatedId: updated.id
    });
    showToast('Disposisi berhasil dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan.');
  };

  // Kepala UPP appoints Admin 1, Admin 2, or Admin 3 to type the Outgoing Letter
  const handleAssignAdminForSuratKeluar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLetter || !onAddSuratKeluar) return;

    const adminUser = resolveAdminUser(selectedAdminChoice);
    const today = new Date().toISOString().split('T')[0];
    const nextSkNum = (suratKeluarList.length + 1).toString().padStart(3, '0');
    const year = new Date().getFullYear();

    const newSk: SuratKeluar = {
      id: `sk-${Date.now()}`,
      noSurat: `${nextSkNum}/GMIT-MS/UPP/${year}`,
      penerima: assignSkPenerima.trim() || selectedLetter.asalSurat,
      perihal: assignSkPerihal.trim() || `Tindak Lanjut: ${selectedLetter.perihal}`,
      tanggalSurat: today,
      tanggalDikirim: today,
      sifat: selectedLetter.sifat,
      ringkasan: `Surat Keluar disusun berdasarkan disposisi pada Surat Masuk ${selectedLetter.noAgenda || selectedLetter.noSurat}. Instruksi pimpinan: "${selectedLetter.workflow?.isiDisposisiPimpinan || selectedLetter.disposisi?.[0]?.instruksi || selectedLetter.ringkasan}"`,
      status: 'DRAFT',
      pembuatId: adminUser.id,
      adminPengetikLabel: selectedAdminChoice,
      suratMasukId: selectedLetter.id,
      disposisiId: selectedLetter.disposisi?.[0]?.id,
      ttdType: 'KETUA_WAKIL_SEKRETARIS'
    };

    onAddSuratKeluar(newSk);

    const prevWf = selectedLetter.workflow || { stage: 'DIKEMBALIKAN_KE_KEPALA_UPP' as IncomingWorkflowStage };
    const updatedSelected: SuratMasuk = {
      ...selectedLetter,
      disposisi: (selectedLetter.disposisi || []).map(d => ({
        ...d,
        status: 'SEDANG_DIPROSES',
        dikembalikanKeKepalaUpp: true,
        adminPengetikId: adminUser.id,
        adminPengetikLabel: selectedAdminChoice
      })),
      workflow: {
        ...prevWf,
        stage: 'DITUNJUK_ADMIN_SURAT_KELUAR',
        adminPengetikId: adminUser.id,
        adminPengetikLabel: selectedAdminChoice,
        suratKeluarId: newSk.id,
        history: [
          ...(prevWf.history || []),
          {
            stage: 'DITUNJUK_ADMIN_SURAT_KELUAR',
            label: `Kepala UPP menunjuk ${selectedAdminChoice} (${adminUser.name}) mengetik Surat Keluar (${newSk.noSurat})`,
            actor: currentUser.name,
            timestamp: today
          }
        ]
      }
    };
    setSelectedLetter(updatedSelected);

    triggerAppNotification({
      title: `Penugasan Pengetikan Surat Keluar (${selectedAdminChoice})`,
      message: `Kepala UPP menunjuk ${selectedAdminChoice} (${adminUser.name}) untuk mengetik Surat Keluar No. ${newSk.noSurat} perihal "${newSk.perihal}".`,
      type: 'SURAT_KELUAR_BARU',
      linkToTab: 'surat-keluar',
      relatedId: newSk.id
    });

    showToast(`${selectedAdminChoice} berhasil ditunjuk & Draf Surat Keluar (${newSk.noSurat}) telah dibuat!`);
  };

  // Export Filtered letters to CSV
  const handleExportCSV = () => {
    // Column Headers
    const headers = ['No', 'No Agenda', 'Nomor Surat', 'Asal Surat', 'Perihal', 'Tanggal Surat', 'Tanggal Diterima', 'Sifat', 'Tahap Alur', 'Status Disposisi'];
    
    // Process rows
    const rows = filteredSurat.map((sm, idx) => {
      const hasDisposisi = sm.disposisi && sm.disposisi.length > 0;
      const dispStatus = hasDisposisi 
        ? `Sudah Didisposisi (${sm.disposisi!.length} tujuan)` 
        : 'Belum Didisposisi';
      const stageLabel = getStageMeta(sm.workflow?.stage).label;
      
      return [
        idx + 1,
        `"${(sm.noAgenda || '-').replace(/"/g, '""')}"`,
        `"${sm.noSurat.replace(/"/g, '""')}"`,
        `"${sm.asalSurat.replace(/"/g, '""')}"`,
        `"${sm.perihal.replace(/"/g, '""')}"`,
        sm.tanggalSurat,
        sm.tanggalDiterima,
        sm.sifat,
        `"${stageLabel}"`,
        dispStatus
      ];
    });

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Buku_Surat_Masuk_GMIT_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter letters based on search and selected options
  const filteredSurat = suratMasukList.filter(sm => {
    const matchesSearch = 
      (sm.noAgenda && sm.noAgenda.toLowerCase().includes(searchQuery.toLowerCase())) ||
      sm.noSurat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sm.asalSurat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sm.penerima && sm.penerima.toLowerCase().includes(searchQuery.toLowerCase())) ||
      sm.perihal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sm.ringkasan.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSifat = filterSifat === 'SEMUA' || sm.sifat === filterSifat;
    
    const hasDisposisi = sm.disposisi && sm.disposisi.length > 0;
    const matchesDisposisi = 
      filterDisposisi === 'SEMUA' ||
      (filterDisposisi === 'BELUM' && !hasDisposisi) ||
      (filterDisposisi === 'SUDAH' && hasDisposisi);

    const currentStage = sm.workflow?.stage || 'DITERIMA_ARSIPARIS';
    const matchesTahap = filterTahap === 'SEMUA' || currentStage === filterTahap;

    return matchesSearch && matchesSifat && matchesDisposisi && matchesTahap;
  });

  // Count helper statistics
  const totalInFilter = filteredSurat.length;
  const totalSiapPimpinan = filteredSurat.filter(s => {
    const st = s.workflow?.stage || 'DITERIMA_ARSIPARIS';
    return st === 'DITERIMA_ARSIPARIS' || st === 'DIARAHKAN_KE_PIMPINAN';
  }).length;
  const totalDiKepalaUpp = filteredSurat.filter(s => s.workflow?.stage === 'DIKEMBALIKAN_KE_KEPALA_UPP').length;
  const totalDiarsipkan = filteredSurat.filter(s => s.workflow?.stage === 'DIARSIPKAN').length;

  const getSifatColor = (sifat: SifatSurat) => {
    switch(sifat) {
      case 'SANGAT_RAHASIA': return 'bg-red-100 text-red-800 border-red-200';
      case 'RAHASIA': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'PENTING': return 'bg-amber-100 text-amber-800 border-amber-200';
      default: return 'bg-blue-50 text-blue-700 border-blue-200';
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      
      {/* Header and top tools */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 border border-blue-100 rounded-2xl shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl shadow-xs shrink-0">
            <Inbox className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-heading">
              Rekapan Surat Masuk
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manajemen arsip surat masuk dinas, pendaftaran nomor kendali, dan pencetakan lembar disposisi pimpinan.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => setIsLedgerModalOpen(true)}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-xl hover:bg-blue-100 smooth-transition cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5" /> Buku Surat Masuk
          </button>

          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-xl hover:bg-blue-50 smooth-transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Unduh CSV (.csv)
          </button>
          
          {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 shadow-sm smooth-transition cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Catat Surat Masuk
            </button>
          )}
        </div>
      </div>

      {/* Quick filters statistic counters banner */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white border border-blue-100 p-4 rounded-2xl shadow-xs tabular-nums">
        <div className="text-center sm:border-r border-blue-100 pb-2 sm:pb-0">
          <span className="text-[10px] text-blue-700 uppercase font-bold tracking-wider">Terfilter</span>
          <p className="text-xl font-bold text-slate-900 mt-1">{totalInFilter} Surat</p>
        </div>
        <div className="text-center sm:border-r border-blue-100 pb-2 sm:pb-0">
          <span className="text-[10px] text-sky-600 uppercase font-bold tracking-wider">Siap / Di Pimpinan</span>
          <p className="text-xl font-bold text-sky-700 mt-1">{totalSiapPimpinan} Surat</p>
        </div>
        <div className="text-center sm:border-r border-blue-100">
          <span className="text-[10px] text-amber-600 uppercase font-bold tracking-wider">Di Kepala UPP</span>
          <p className="text-xl font-bold text-amber-700 mt-1">{totalDiKepalaUpp} Surat</p>
        </div>
        <div className="text-center">
          <span className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider">Selesai Diarsipkan</span>
          <p className="text-xl font-bold text-emerald-700 mt-1">{totalDiarsipkan} Surat</p>
        </div>
      </div>

      {/* Advanced Filtering & Search Area */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-3 items-end">
        {/* Search */}
        <div className="flex-1 w-full space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5 text-blue-600" /> Cari Kata Kunci
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Cari no. agenda, nomor surat, pengirim, perihal..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs border border-blue-100 rounded-xl pl-9 pr-4 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-blue-400" />
          </div>
        </div>

        {/* Filter Sifat */}
        <div className="w-full md:w-40 space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <Filter className="h-3.5 w-3.5 text-blue-600" /> Sifat Surat
          </label>
          <select
            value={filterSifat}
            onChange={(e) => setFilterSifat(e.target.value)}
            className="w-full text-xs border border-blue-100 rounded-xl px-3 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
          >
            <option value="SEMUA">Semua Sifat</option>
            <option value="SANGAT_RAHASIA">Sangat Rahasia</option>
            <option value="RAHASIA">Rahasia</option>
            <option value="PENTING">Penting</option>
            <option value="BIASA">Biasa</option>
          </select>
        </div>

        {/* Filter Disposisi */}
        <div className="w-full md:w-44 space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <ClipboardList className="h-3.5 w-3.5 text-blue-600" /> Status Disposisi
          </label>
          <select
            value={filterDisposisi}
            onChange={(e) => setFilterDisposisi(e.target.value)}
            className="w-full text-xs border border-blue-100 rounded-xl px-3 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="SUDAH">Sudah Didisposisi</option>
            <option value="BELUM">Belum Didisposisi</option>
          </select>
        </div>

        {/* Filter Tahap Alur GMIT */}
        <div className="w-full md:w-52 space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <FileCheck className="h-3.5 w-3.5 text-blue-600" /> Tahap Alur Naskah
          </label>
          <select
            value={filterTahap}
            onChange={(e) => setFilterTahap(e.target.value)}
            className="w-full text-xs border border-blue-100 rounded-xl px-3 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
          >
            <option value="SEMUA">Semua Tahap</option>
            <option value="DITERIMA_ARSIPARIS">1. Diagendakan Arsiparis</option>
            <option value="DIARAHKAN_KE_PIMPINAN">2. Diarahkan ke Pimpinan</option>
            <option value="DISPOSISI_DIISI_PIMPINAN">3. Disposisi Diisi Pimpinan</option>
            <option value="DIKEMBALIKAN_KE_KEPALA_UPP">4. Kembali ke Kepala UPP</option>
            <option value="DITUNJUK_ADMIN_SURAT_KELUAR">5. Pengetikan Admin 1/2/3</option>
            <option value="MENUNGGU_PEMERIKSAAN_UPP">6. Diperiksa Kepala UPP</option>
            <option value="SELESAI_DIPERIKSA_UPP">7. Selesai Diperiksa Ka. UPP</option>
            <option value="DIARSIPKAN">8. Diarsipkan</option>
          </select>
        </div>
      </div>

      {/* Main Letters Grid/List */}
      {filteredSurat.length === 0 ? (
        <div className="bg-white border border-blue-100 rounded-2xl py-12 text-center text-slate-500">
          <Inbox className="h-10 w-10 text-blue-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">Tidak ada Surat Masuk</p>
          <p className="text-xs text-slate-400 mt-1">Coba sesuaikan kata kunci pencarian atau filter Anda.</p>
        </div>
      ) : (
        <div className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-100 text-[11px] font-bold text-blue-900 uppercase tracking-wider">
                  <th className="py-3 px-4">Detail Pengirim & No Surat</th>
                  <th className="py-3 px-4">Perihal / Ringkasan</th>
                  <th className="py-3 px-4">Sifat & Tanggal</th>
                  <th className="py-3 px-4">Tahap Alur & Disposisi</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 text-xs">
                {filteredSurat.map((sm) => {
                  const hasDisposisi = sm.disposisi && sm.disposisi.length > 0;
                  return (
                    <tr key={sm.id} className="hover:bg-blue-50/40 transition-colors">
                      {/* Column 1: Asal & No Surat */}
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg shrink-0 mt-0.5">
                            <Building2 className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 block line-clamp-2">{sm.asalSurat}</span>
                            <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                              {sm.noAgenda && (
                                <span className="text-[10px] text-amber-800 font-bold bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded-md font-mono" title="Nomor Agenda / Kendali">
                                  Agenda: {sm.noAgenda}
                                </span>
                              )}
                              <span className="text-[10px] text-slate-500 font-mono block">{sm.noSurat}</span>
                              <span className="text-[10px] text-blue-700 font-semibold bg-blue-50 border border-blue-100 px-1.5 py-0.5 rounded-md">Untuk: {sm.penerima || 'Wakil Sekretaris Sinode GMIT'}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      
                      {/* Column 2: Perihal */}
                      <td className="py-3.5 px-4 max-w-[320px]">
                        <div className="space-y-1.5">
                          <div>
                            <span className="font-bold text-slate-800 block line-clamp-2">{sm.perihal}</span>
                            <span className="text-[10px] text-slate-500 mt-0.5 block line-clamp-1 italic">{sm.ringkasan}</span>
                          </div>
                          
                          {/* File Indicator */}
                          {sm.fileName ? (
                            <button
                              type="button"
                              onClick={() => {
                                setFileToPreview(sm);
                                setZoomLevel(100);
                                setPreviewMode(sm.fileUrl ? 'UPLOADED' : 'SYSTEM');
                              }}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-50 border border-blue-200 hover:bg-blue-100 hover:text-blue-900 text-blue-700 rounded-lg text-[10px] font-bold cursor-pointer transition-all duration-150 active:scale-95"
                              title="Klik untuk pratinjau berkas lampiran"
                            >
                              <FileText className="h-3 w-3 shrink-0 text-blue-600" />
                              <span className="truncate max-w-[130px] font-sans font-semibold" title={sm.fileName}>{sm.fileName}</span>
                              <span className="text-blue-500 font-normal text-[9px]">({sm.fileSize})</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setFileToPreview(sm);
                                setZoomLevel(100);
                                setPreviewMode(sm.fileUrl ? 'UPLOADED' : 'SYSTEM');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-50 border border-slate-200 hover:bg-slate-100/80 text-slate-500 rounded-lg text-[10px] font-bold cursor-pointer transition-all duration-150 active:scale-95"
                              title="Lihat draf digital berkas surat"
                            >
                              <AlertCircle className="h-3 w-3 shrink-0 text-slate-400" />
                              <span>Lihat Draf</span>
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Column 3: Sifat & Tanggal */}
                      <td className="py-3.5 px-4 tabular-nums">
                        <div className="space-y-1.5">
                          <span className={`inline-block text-[9px] font-extrabold border px-2 py-0.5 rounded-md ${getSifatColor(sm.sifat)}`}>
                            {sm.sifat}
                          </span>
                          {(sm.sifat === 'RAHASIA' || sm.sifat === 'SANGAT_RAHASIA') && (
                            <div className="text-[9px] font-bold text-amber-900 bg-amber-50 border border-amber-200/80 px-1.5 py-0.5 rounded-md max-w-[150px]">
                              <span className="text-amber-700 block text-[8px] uppercase tracking-wider">Akses Penerima:</span>
                              <span className="truncate block font-extrabold" title={sm.allowedRecipients?.join(', ') || 'Ketua, Wakil Ketua, Sekretaris, Wakil Sekretaris, Bendahara'}>
                                {sm.allowedRecipients?.length ? sm.allowedRecipients.join(', ') : 'Ketua, Wakil Ketua, Sekretaris, Wakil Sekretaris, Bendahara'}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center gap-1 text-[10px] text-slate-500">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" /> {sm.tanggalDiterima} (Diterima)
                          </div>
                        </div>
                      </td>

                      {/* Column 4: Tahap Alur & Disposisi */}
                      <td className="py-3.5 px-4 max-w-[230px]">
                        {(() => {
                          const meta = getStageMeta(sm.workflow?.stage);
                          return (
                            <div className="space-y-1.5">
                              <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.badge}`}>
                                <span className="tabular-nums">{meta.step}/8</span>
                                <span>{meta.label}</span>
                              </span>

                              {sm.workflow?.pimpinanTujuan && sm.workflow.pimpinanTujuan.length > 0 && (
                                <p className="text-[10px] text-blue-700 font-medium line-clamp-1">
                                  Tujuan: {sm.workflow.pimpinanTujuan.join(', ')}
                                </p>
                              )}

                              {sm.workflow?.adminPengetikLabel && (
                                <p className="text-[10px] font-semibold text-violet-700">
                                  Pengetik: {getAdminPengetikDisplayName(sm.workflow.adminPengetikLabel)}
                                </p>
                              )}

                              {sm.workflow?.noArsip && (
                                <p className="text-[10px] font-mono font-bold text-emerald-700">
                                  Arsip: {sm.workflow.noArsip}
                                </p>
                              )}

                              {hasDisposisi ? (
                                <div className="space-y-0.5">
                                  {sm.disposisi!.map((disp, idx) => {
                                    const receiver = users.find(s => s.id === disp.penerimaId);
                                    return (
                                      <div key={idx} className="flex items-center gap-1.5 text-[10px]">
                                        <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                                          disp.status === 'SELESAI' 
                                            ? 'bg-emerald-500' 
                                            : disp.status === 'SEDANG_DIPROSES' 
                                            ? 'bg-amber-500' 
                                            : 'bg-red-500'
                                        }`} />
                                        <span className="font-semibold text-slate-700 truncate">{receiver?.title || 'Pejabat Pelaksana'}</span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400 block">Menunggu pengisian Form Disposisi</span>
                              )}
                            </div>
                          );
                        })()}
                      </td>

                      {/* Column 5: Action */}
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedLetter(sm);
                              const target = users.find(s => s.workflowRole === 'KEPALA_UPP') || users.find(s => s.role === 'STAF');
                              if (target) setDispPenerimaId(target.id);
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg smooth-transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Detail & Alur
                          </button>

                          <button
                            onClick={() => setFormDisposisiLetter(sm)}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-lg smooth-transition cursor-pointer"
                            title="Lihat atau cetak Form Disposisi Majelis Sinode GMIT"
                          >
                            <ClipboardList className="h-3.5 w-3.5 shrink-0" /> Form Disposisi
                          </button>

                          <button
                            onClick={() => {
                              setFileToPreview(sm);
                              setZoomLevel(100);
                              setPreviewMode(sm.fileUrl ? 'UPLOADED' : 'SYSTEM');
                            }}
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded-lg smooth-transition cursor-pointer active:scale-95"
                            title="Pratinjau berkas lampiran resmi"
                          >
                            <FileText className="h-3.5 w-3.5 shrink-0" /> Lihat File
                          </button>

                          {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
                            <>
                              <button
                                onClick={() => {
                                  const input = document.createElement('input');
                                  input.type = 'file';
                                  input.accept = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';
                                  input.onchange = (e) => {
                                    const file = (e.target as HTMLInputElement).files?.[0];
                                    if (file && onUpdateSuratMasuk) {
                                      const sizeKB = Math.round(file.size / 1024);
                                      const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        onUpdateSuratMasuk({
                                          ...sm,
                                          fileName: file.name,
                                          fileSize: sizeStr,
                                          fileUrl: reader.result as string
                                        });
                                        showToast(`Berkas "${file.name}" berhasil diunggah untuk Surat No: ${sm.noSurat}`);
                                      };
                                      reader.readAsDataURL(file);
                                    }
                                  };
                                  input.click();
                                }}
                                className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border smooth-transition cursor-pointer ${
                                  sm.fileName 
                                    ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100' 
                                    : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100'
                                }`}
                                title={sm.fileName ? 'Ganti berkas lampiran' : 'Unggah berkas lampiran'}
                              >
                                <UploadCloud className="h-3.5 w-3.5 shrink-0" />
                                <span>{sm.fileName ? 'Ganti File' : 'Tambah File'}</span>
                              </button>

                              <button
                                onClick={() => openEditModal(sm)}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg smooth-transition cursor-pointer"
                                title="Ubah data surat masuk ini"
                              >
                                <Edit3 className="h-3.5 w-3.5 shrink-0" />
                                <span>Ubah</span>
                              </button>

                              <button
                                onClick={() => setLetterToDelete(sm)}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-lg smooth-transition cursor-pointer"
                                title="Hapus surat masuk"
                              >
                                <Trash2 className="h-3.5 w-3.5 shrink-0" />
                                <span>Hapus</span>
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: CREATE INCOMING LETTER */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-blue-100 overflow-hidden shadow-2xl my-8">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white border-b border-blue-800/30">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <Inbox className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <h3 className="font-heading font-bold text-white text-base">Catat Surat Masuk Baru</h3>
              </div>
              <button 
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Penerimaan Arsiparis & Sepengetahuan Banner */}
              <div className="p-3.5 bg-blue-50/80 border border-blue-200 rounded-2xl space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-blue-700" />
                    Prosedur Penerimaan & Buku Surat Masuk Sinode GMIT
                  </span>
                  <span className="text-[10px] font-bold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded-md">
                    Tahap 1: Arsiparis
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-blue-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newDiterimaArsiparis}
                      onChange={(e) => setNewDiterimaArsiparis(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <span className="font-semibold text-slate-700">Diterima & diagendakan Arsiparis</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-blue-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSepengetahuanWasek}
                      onChange={(e) => setNewSepengetahuanWasek(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <span className="font-semibold text-slate-700">Sepengetahuan Wakil Sekretaris</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-blue-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSepengetahuanKepalaUpp}
                      onChange={(e) => setNewSepengetahuanKepalaUpp(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <span className="font-semibold text-slate-700">Sepengetahuan Kepala UPP Umum</span>
                  </label>
                  <label className="flex items-center gap-2 p-2 rounded-xl bg-white border border-blue-100 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newFormDisposisiDisertakan}
                      onChange={(e) => setNewFormDisposisiDisertakan(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500 h-3.5 w-3.5"
                    />
                    <span className="font-semibold text-slate-700">Sertakan Form Disposisi ke Wasek</span>
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-slate-700">No. Agenda Buku Surat Masuk</label>
                    <button
                      type="button"
                      onClick={() => {
                        const nextNum = (suratMasukList.length + 1).toString().padStart(3, '0');
                        setNewNoAgenda(`${nextNum}/BSM-GMIT/${new Date().getFullYear()}`);
                      }}
                      className="text-[10px] text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      + Otomatis
                    </button>
                  </div>
                  <input
                    type="text"
                    placeholder="Contoh: 006/BSM-GMIT/2026"
                    value={newNoAgenda}
                    onChange={(e) => setNewNoAgenda(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nomor Surat <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 005/124/KLASIS/2026"
                    value={newNoSurat}
                    onChange={(e) => setNewNoSurat(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Pengirim <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Klasis Kota Kupang"
                    value={newAsalSurat}
                    onChange={(e) => setNewAsalSurat(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Penerima Awal Form Disposisi <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Wakil Sekretaris Sinode GMIT"
                    value={newPenerima}
                    onChange={(e) => setNewPenerima(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Perihal / Judul Surat <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Permohonan Delegasi Peserta Bimtek Teknis"
                  value={newPerihal}
                  onChange={(e) => setNewPerihal(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tanggal Surat</label>
                  <input
                    type="date"
                    required
                    value={newTanggalSurat}
                    onChange={(e) => setNewTanggalSurat(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tanggal Diterima</label>
                  <input
                    type="date"
                    required
                    value={newTanggalDiterima}
                    onChange={(e) => setNewTanggalDiterima(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Kategori / Sifat Surat</label>
                  <select
                    value={newSifat}
                    onChange={(e) => setNewSifat(e.target.value as SifatSurat)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="BIASA">Biasa</option>
                    <option value="PENTING">Penting</option>
                    <option value="RAHASIA">Rahasia</option>
                    <option value="SANGAT_RAHASIA">Sangat Rahasia</option>
                  </select>
                </div>
              </div>

              {/* Selection for Secret Letter Recipients when Sifat is RAHASIA or SANGAT_RAHASIA */}
              {(newSifat === 'RAHASIA' || newSifat === 'SANGAT_RAHASIA') && (
                <div className="space-y-2.5 p-3.5 bg-amber-50/80 border border-amber-200/80 rounded-2xl animate-slide-down">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                      <span className="p-1 bg-amber-100 text-amber-800 rounded-lg">🔒</span>
                      <span>Pilihan Penerima Yang Boleh Melihat Surat Rahasia Ini:</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (newAllowedRecipients.length === 5) {
                          setNewAllowedRecipients([]);
                        } else {
                          setNewAllowedRecipients(['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara']);
                        }
                      }}
                      className="text-[10px] font-bold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                    >
                      {newAllowedRecipients.length === 5 ? 'Batalkan Semua' : 'Pilih Semua (5 Jabatan)'}
                    </button>
                  </div>
                  
                  <p className="text-[11px] text-amber-800/90 leading-tight">
                    Tentukan pejabat/pimpinan yang berhak mengakses dan membaca berkas dokumen surat kategori rahasia ini:
                  </p>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                    {['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara'].map((roleName) => {
                      const isChecked = newAllowedRecipients.includes(roleName);
                      return (
                        <label 
                          key={roleName} 
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs font-semibold cursor-pointer transition-all ${
                            isChecked 
                              ? 'bg-amber-100 border-amber-300 text-amber-950 font-bold shadow-2xs' 
                              : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setNewAllowedRecipients([...newAllowedRecipients, roleName]);
                              } else {
                                setNewAllowedRecipients(newAllowedRecipients.filter(r => r !== roleName));
                              }
                            }}
                            className="rounded text-amber-600 focus:ring-amber-500 h-3.5 w-3.5"
                          />
                          <span>{roleName}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Ringkasan Pendek Isi Surat <span className="text-red-500">*</span></label>
                <textarea
                  required
                  rows={3}
                  placeholder="Isi ringkasan penting atau poin pokok dari surat yang diterima agar memudahkan pimpinan saat disposisi..."
                  value={newRingkasan}
                  onChange={(e) => setNewRingkasan(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* Drag and Drop File Upload Simulation */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Lampiran Berkas Terpindai (PDF / Gambar)</label>
                
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                    dragActive 
                      ? 'border-blue-500 bg-blue-50/40' 
                      : 'border-blue-200 hover:border-blue-300 hover:bg-blue-50/30'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept=".pdf,.jpg,.jpeg,.png,.docx,.xlsx"
                  />
                  
                  {attachedFile ? (
                    <div className="flex items-center justify-between bg-blue-50/60 border border-blue-200 rounded-lg p-2.5 text-left text-xs max-w-md mx-auto" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                        <div className="truncate">
                          <p className="font-semibold text-slate-800 truncate">{attachedFile.name}</p>
                          <p className="text-[10px] text-slate-500">{attachedFile.size}</p>
                        </div>
                      </div>
                      <button 
                        type="button"
                        onClick={() => setAttachedFile(null)}
                        className="p-1 text-slate-400 hover:text-slate-600"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <UploadCloud className="h-8 w-8 text-blue-400 mx-auto" />
                      <p className="text-xs font-semibold text-slate-600">Seret & lepas berkas surat di sini, atau <span className="text-blue-600 hover:underline">pilih file</span></p>
                      <p className="text-[10px] text-slate-400">PDF, PNG, JPG atau DOCX hingga 10MB (Akan disimulasikan)</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 cursor-pointer shadow-xs"
                >
                  Simpan & Daftarkan Surat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DETAIL SURAT MASUK & DISPOSISI CONTROL */}
      {selectedLetter && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-4xl border border-blue-100 overflow-hidden shadow-2xl my-8">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white border-b border-blue-800/30">
              <div>
                <span className={`inline-block text-[9px] font-bold border px-2 py-0.5 rounded-md mb-1 ${getSifatColor(selectedLetter.sifat)}`}>
                  Sifat: {selectedLetter.sifat}
                </span>
                <h3 className="font-heading font-bold text-white text-base">Lembar Detail & Disposisi Surat Masuk</h3>
              </div>
              <button 
                onClick={() => {
                  setSelectedLetter(null);
                  clearSelectedLetterForDisposisi();
                }}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* 7-Step Visual GMIT Workflow Stepper */}
            {(() => {
              const currentMeta = getStageMeta(selectedLetter.workflow?.stage);
              const steps = [
                { num: 1, title: 'Arsiparis & Agenda' },
                { num: 2, title: 'Arahkan Pimpinan' },
                { num: 3, title: 'Isi Disposisi' },
                { num: 4, title: 'Kembali Ka. UPP' },
                { num: 5, title: 'Tunjuk Admin 1/2/3' },
                { num: 6, title: 'Periksa Ka. UPP' },
                { num: 7, title: 'Diarsipkan' },
              ];
              const mappedStep = currentMeta.step >= 7 ? 7 : currentMeta.step;
              return (
                <div className="px-6 py-3 bg-blue-50/70 border-b border-blue-100 overflow-x-auto">
                  <div className="flex items-center justify-between gap-2 min-w-[680px]">
                    {steps.map((st, idx) => {
                      const isDone = mappedStep > st.num || (st.num === 7 && currentMeta.step === 8);
                      const isCurrent = mappedStep === st.num && !(st.num === 7 && currentMeta.step === 8);
                      return (
                        <React.Fragment key={st.num}>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`h-5 w-5 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                                isDone
                                  ? 'bg-emerald-600 text-white'
                                  : isCurrent
                                  ? 'bg-blue-600 text-white ring-2 ring-blue-200'
                                  : 'bg-white text-slate-400 border border-blue-200'
                              }`}
                            >
                              {isDone ? <Check className="h-3 w-3" /> : st.num}
                            </span>
                            <span
                              className={`text-[10px] font-bold whitespace-nowrap ${
                                isDone ? 'text-emerald-800' : isCurrent ? 'text-blue-900' : 'text-slate-400'
                              }`}
                            >
                              {st.title}
                            </span>
                          </div>
                          {idx < steps.length - 1 && (
                            <div className={`h-0.5 flex-1 min-w-[14px] rounded ${isDone ? 'bg-emerald-400' : 'bg-blue-200/70'}`} />
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              );
            })()}

            {/* Split layout: Detail (Left) and Dispositions history + action (Right) */}
            <div className="grid grid-cols-1 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-blue-100 max-h-[68vh] overflow-y-auto">
              
              {/* Left Panel: Letter Metadata (Col span 2) */}
              <div className="p-6 space-y-4 lg:col-span-2 bg-blue-50/25">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Pengirim (Asal Surat)</span>
                    <div className="text-xs font-bold text-slate-800">{selectedLetter.asalSurat}</div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-blue-700 font-bold uppercase tracking-wide">Penerima (Ditujukan Kepada)</span>
                    <div className="text-xs font-bold text-blue-800 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">{selectedLetter.penerima || 'Wakil Sekretaris Sinode GMIT'}</div>
                  </div>
                </div>

                {/* Sepengetahuan & Penerimaan Arsiparis Status */}
                <div className="p-3 bg-white border border-blue-100 rounded-xl space-y-2 shadow-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-blue-900 uppercase tracking-wider">Penerimaan & Sepengetahuan</span>
                    <button
                      type="button"
                      onClick={() => setFormDisposisiLetter(selectedLetter)}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-lg hover:bg-indigo-100 cursor-pointer"
                    >
                      <Printer className="h-3 w-3" /> Cetak Form Disposisi
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5 text-[11px]">
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      <span>Diterima Arsiparis: <strong>{selectedLetter.workflow?.diterimaOlehName || 'Arsiparis Kantor Sinode GMIT'}</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${selectedLetter.workflow?.sepengetahuanWakilSekretaris !== false ? 'text-emerald-600' : 'text-slate-300'}`} />
                      <span>Sepengetahuan <strong>Wakil Sekretaris Sinode GMIT</strong></span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-700">
                      <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${selectedLetter.workflow?.sepengetahuanKepalaUpp !== false ? 'text-emerald-600' : 'text-slate-300'}`} />
                      <span>Sepengetahuan <strong>Kepala UPP Umum dan Kerumahtanggaan</strong></span>
                    </div>
                  </div>
                </div>

                {/* Secret letter authorized recipients banner */}
                {(selectedLetter.sifat === 'RAHASIA' || selectedLetter.sifat === 'SANGAT_RAHASIA') && (
                  <div className="p-3 bg-amber-50 border border-amber-200/80 rounded-xl space-y-1">
                    <span className="text-[10px] font-extrabold text-amber-950 uppercase tracking-wider flex items-center gap-1">
                      <span>🔒</span> Akses Penerima Rahasia:
                    </span>
                    <div className="text-xs font-bold text-amber-900 leading-snug">
                      {selectedLetter.allowedRecipients?.length 
                        ? selectedLetter.allowedRecipients.join(', ') 
                        : 'Ketua, Wakil Ketua, Sekretaris, Wakil Sekretaris, Bendahara'}
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Perihal Surat</span>
                  <div className="text-xs font-semibold text-slate-800 leading-relaxed">{selectedLetter.perihal}</div>
                </div>

                <div className="grid grid-cols-2 gap-4 tabular-nums">
                  {selectedLetter.noAgenda && (
                    <div className="space-y-1 col-span-2">
                      <span className="text-[10px] text-amber-600 font-bold uppercase tracking-wide">No. Agenda Buku Surat Masuk</span>
                      <div className="text-xs font-mono font-bold text-amber-900 bg-amber-50 border border-amber-200/80 p-2 rounded-lg">
                        {selectedLetter.noAgenda}
                      </div>
                    </div>
                  )}
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Nomor Surat</span>
                    <div className="text-xs font-mono font-semibold text-slate-700 bg-white border border-slate-100 p-2 rounded-lg truncate">
                      {selectedLetter.noSurat}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Tanggal Diterima</span>
                    <div className="text-xs text-slate-700 bg-white border border-slate-100 p-2 rounded-lg">
                      {selectedLetter.tanggalDiterima}
                    </div>
                  </div>
                </div>

                <div className="space-y-1 tabular-nums">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Tanggal Dokumen Surat</span>
                  <div className="text-xs text-slate-700">{selectedLetter.tanggalSurat}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Ringkasan Pokok Surat</span>
                  <div className="text-xs text-slate-600 bg-white border border-slate-100 p-3 rounded-lg leading-relaxed whitespace-pre-wrap">
                    {selectedLetter.ringkasan}
                  </div>
                </div>

                {/* Checklist Jabatan Pimpinan MSH + UPP + Admin 1/2/3 */}
                <div className="bg-white border border-blue-100 rounded-xl p-4 space-y-3 shadow-xs">
                  <div className="flex items-center gap-1.5 border-b border-blue-50 pb-2">
                    <ClipboardList className="h-4 w-4 text-blue-600" />
                    <span className="text-[10px] font-bold text-blue-950 uppercase tracking-wider">Tujuan Disposisi Pimpinan MS GMIT & UPP</span>
                  </div>
                  
                  <div className="space-y-2.5">
                    {MSH_LEADERSHIP_POSITIONS.map((posTitle) => {
                      const matchedUser = users.find(u => u.title.toLowerCase() === posTitle.toLowerCase());
                      const isTargeted = selectedLetter.workflow?.pimpinanTujuan?.includes(posTitle);
                      const isAssigned = matchedUser
                        ? selectedLetter.disposisi?.some(d => d.penerimaId === matchedUser.id || d.pengirimId === matchedUser.id || d.tujuanPimpinan?.includes(posTitle))
                        : false;
                      const isActive = Boolean(isTargeted || isAssigned);

                      return (
                        <div key={posTitle} className="flex items-start gap-2.5 text-xs">
                          <div className="mt-0.5 shrink-0">
                            {isActive ? (
                              <div className="h-4 w-4 rounded-md bg-blue-600 flex items-center justify-center text-white">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            ) : (
                              <div className="h-4 w-4 rounded-md border border-blue-200 bg-blue-50/40" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 leading-normal">
                            <p className={`font-semibold ${isActive ? 'text-slate-900 font-bold' : 'text-slate-500'}`}>
                              {posTitle}
                            </p>
                            {matchedUser && <p className="text-[10px] text-slate-400">{matchedUser.name}</p>}
                          </div>
                        </div>
                      );
                    })}

                    <div className="border-t border-blue-50 pt-2 space-y-2">
                      <div className="flex items-start gap-2.5 text-xs">
                        <div className={`mt-0.5 h-4 w-4 rounded-md flex items-center justify-center shrink-0 ${
                          selectedLetter.workflow?.stage === 'DIKEMBALIKAN_KE_KEPALA_UPP' ||
                          selectedLetter.workflow?.stage === 'DITUNJUK_ADMIN_SURAT_KELUAR' ||
                          selectedLetter.workflow?.stage === 'MENUNGGU_PEMERIKSAAN_UPP' ||
                          selectedLetter.workflow?.stage === 'SELESAI_DIPERIKSA_UPP' ||
                          selectedLetter.workflow?.stage === 'DIARSIPKAN'
                            ? 'bg-amber-500 text-white'
                            : 'border border-blue-200 bg-blue-50/40'
                        }`}>
                          {(selectedLetter.workflow?.stage === 'DIKEMBALIKAN_KE_KEPALA_UPP' ||
                            selectedLetter.workflow?.stage === 'DITUNJUK_ADMIN_SURAT_KELUAR' ||
                            selectedLetter.workflow?.stage === 'MENUNGGU_PEMERIKSAAN_UPP' ||
                            selectedLetter.workflow?.stage === 'SELESAI_DIPERIKSA_UPP' ||
                            selectedLetter.workflow?.stage === 'DIARSIPKAN') && <Check className="h-3 w-3 stroke-[3]" />}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800">Kepala UPP Umum dan Kerumahtanggaan</p>
                          <p className="text-[10px] text-slate-400">
                            {users.find(u => u.workflowRole === 'KEPALA_UPP')?.name || 'Kepala UPP Umum dan Kerumahtanggaan'}
                          </p>
                        </div>
                      </div>

                      {selectedLetter.workflow?.adminPengetikLabel && (
                        <div className="flex items-start gap-2.5 text-xs">
                          <div className="mt-0.5 h-4 w-4 rounded-md bg-violet-600 text-white flex items-center justify-center shrink-0">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </div>
                          <div>
                            <p className="font-bold text-violet-900">Pengetik Surat Keluar: {selectedLetter.workflow.adminPengetikLabel}</p>
                            <p className="text-[10px] text-violet-600">
                              {getAdminPengetikDisplayName(
                                selectedLetter.workflow.adminPengetikLabel,
                                users.find(u => u.id === selectedLetter.workflow?.adminPengetikId)?.name
                              )}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* File Attachment simulation */}
                <div className="space-y-1.5">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Berkas Lampiran Surat</span>
                  {selectedLetter.fileName ? (
                    <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-800 truncate" title={selectedLetter.fileName}>{selectedLetter.fileName}</p>
                          <p className="text-[10px] text-slate-500">{selectedLetter.fileSize || '1.2 MB'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (selectedLetter.fileUrl) {
                              const link = document.createElement('a');
                              link.href = selectedLetter.fileUrl;
                              link.download = selectedLetter.fileName || 'surat.pdf';
                              link.click();
                            }
                            showToast(`Mengunduh berkas: ${selectedLetter.fileName}`);
                          }}
                          className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-100/70 rounded-lg cursor-pointer"
                          title="Unduh file lampiran"
                        >
                          <Download className="h-4.5 w-4.5" />
                        </button>
                        {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
                          <button
                            type="button"
                            onClick={() => {
                              const input = document.createElement('input');
                              input.type = 'file';
                              input.accept = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';
                              input.onchange = (e) => {
                                const file = (e.target as HTMLInputElement).files?.[0];
                                if (file && onUpdateSuratMasuk) {
                                  const sizeKB = Math.round(file.size / 1024);
                                  const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    const updated = {
                                      ...selectedLetter,
                                      fileName: file.name,
                                      fileSize: sizeStr,
                                      fileUrl: reader.result as string
                                    };
                                    onUpdateSuratMasuk(updated);
                                    setSelectedLetter(updated);
                                    showToast('Berkas lampiran surat berhasil diperbarui!');
                                  };
                                  reader.readAsDataURL(file);
                                }
                              };
                              input.click();
                            }}
                            className="px-2 py-1 text-[10px] font-semibold bg-white border border-blue-200 text-blue-700 rounded-md hover:bg-blue-50 cursor-pointer"
                            title="Ganti berkas"
                          >
                            Ganti Berkas
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-4 border border-dashed border-blue-200 rounded-xl text-center text-slate-400 text-xs bg-white">
                      <AlertCircle className="h-5 w-5 text-blue-300 mx-auto mb-1.5" />
                      <p className="font-semibold text-slate-700">Belum ada berkas lampiran</p>
                      {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') ? (
                        <button
                          type="button"
                          onClick={() => {
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = '.pdf,.jpg,.jpeg,.png,.docx,.xlsx';
                            input.onchange = (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (file && onUpdateSuratMasuk) {
                                const sizeKB = Math.round(file.size / 1024);
                                const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  const updated = {
                                    ...selectedLetter,
                                    fileName: file.name,
                                    fileSize: sizeStr,
                                    fileUrl: reader.result as string
                                  };
                                  onUpdateSuratMasuk(updated);
                                  setSelectedLetter(updated);
                                  showToast('Berkas lampiran surat berhasil ditambahkan!');
                                };
                                reader.readAsDataURL(file);
                              }
                            };
                            input.click();
                          }}
                          className="mt-2 inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg smooth-transition cursor-pointer"
                        >
                          <UploadCloud className="h-3.5 w-3.5" /> Unggah Berkas
                        </button>
                      ) : (
                        <p className="text-[10px] text-slate-400 mt-1">Silakan minta Admin/Sekretaris atau Staf untuk mengunggah berkas.</p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Panel: Workflow Controls, Dispositions Feed, Return to Kepala UPP, Admin 1/2/3 (Col span 3) */}
              <div className="p-6 space-y-5 lg:col-span-3">

                {/* PANEL A: Arahkan Surat & Form Disposisi ke Pimpinan MS GMIT */}
                <div className="p-4 bg-blue-50/60 border border-blue-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                      <Send className="h-4 w-4 text-blue-600" />
                      Tahap 2: Arahkan Surat & Form Disposisi ke Pimpinan MS GMIT
                    </h4>
                    <span className="text-[10px] font-bold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded-md">
                      Wakil Sekretaris / Arsiparis
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    Pilih pimpinan Majelis Sinode Harian tujuan Form Disposisi (Ketua, Wakil Ketua, Sekretaris, Wakil Sekretaris, atau Bendahara Sinode GMIT):
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MSH_LEADERSHIP_POSITIONS.map((pos) => {
                      const checked = selectedMshTargets.includes(pos);
                      return (
                        <label
                          key={pos}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition ${
                            checked
                              ? 'bg-blue-600 text-white border-blue-700 font-bold shadow-2xs'
                              : 'bg-white text-slate-700 border-blue-100 hover:bg-blue-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedMshTargets(prev => [...prev, pos]);
                              } else {
                                setSelectedMshTargets(prev => prev.filter(item => item !== pos));
                              }
                            }}
                            className="rounded text-blue-600 h-3.5 w-3.5"
                          />
                          <span className="truncate">{pos}</span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-slate-500">
                      {selectedLetter.workflow?.diarahkanAt
                        ? `Terakhir diarahkan pada ${selectedLetter.workflow.diarahkanAt}`
                        : 'Klik tombol di samping untuk mengarahkan surat & form disposisi.'}
                    </span>
                    <button
                      type="button"
                      onClick={handleDirectToLeaders}
                      className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                    >
                      Arahkan Form Disposisi <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* 1. Existing Dispositions Section */}
                <div>
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                    <ClipboardList className="h-4 w-4 text-blue-600" /> Riwayat Form Disposisi Pimpinan ({selectedLetter.disposisi?.length || 0})
                  </h4>

                  {!selectedLetter.disposisi || selectedLetter.disposisi.length === 0 ? (
                    <div className="p-4 border border-dashed border-blue-200 rounded-xl text-center text-slate-400 text-xs">
                      <AlertCircle className="h-6 w-6 text-blue-200 mx-auto mb-1.5" />
                      Belum ada disposisi pimpinan yang diisi untuk surat ini.
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-[210px] overflow-y-auto pr-1">
                      {selectedLetter.disposisi.map((disp, idx) => {
                        const sender = users.find(s => s.id === disp.pengirimId);
                        const receiver = users.find(s => s.id === disp.penerimaId);
                        return (
                          <div key={idx} className="p-3 border border-blue-100 rounded-xl bg-blue-50/35 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10px]">
                              <div className="flex items-center gap-1">
                                <span className="font-bold text-slate-700">{sender?.title || sender?.name.split(',')[0]}</span>
                                <ArrowRight className="h-3 w-3 text-blue-400" />
                                <span className="font-bold text-blue-700">{receiver?.title || 'Kepala UPP Umum dan Kerumahtanggaan'}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                {disp.tujuanPimpinan && disp.tujuanPimpinan.length > 0 && (
                                  <span className="px-2 py-0.5 rounded-md font-bold bg-blue-50 text-blue-800 border border-blue-200">
                                    Tujuan: {disp.tujuanPimpinan.join(', ')}
                                  </span>
                                )}
                                {!isDisposisiFormFilled(disp) && (
                                  <span className="px-2 py-0.5 rounded-md font-bold bg-sky-50 text-sky-800 border border-sky-200">
                                    Menunggu Diisi Pimpinan
                                  </span>
                                )}
                                {disp.dikembalikanKeKepalaUpp && (
                                  <span className="px-2 py-0.5 rounded-md font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                    Dikembalikan ke Ka. UPP
                                  </span>
                                )}
                                <span className={`px-2 py-0.5 rounded-md font-bold border ${
                                  disp.status === 'SELESAI' 
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                                    : disp.status === 'SEDANG_DIPROSES' 
                                    ? 'bg-amber-50 text-amber-700 border-amber-100' 
                                    : 'bg-red-50 text-red-700 border-red-100'
                                }`}>
                                  {disp.status.replace('_', ' ')}
                                </span>
                                {onDeleteDisposisi && (
                                  <button
                                    type="button"
                                    onClick={() => setDispToDelete({ dispId: disp.id, letterId: selectedLetter.id, instruksi: disp.instruksi || 'Form Disposisi menunggu pengisian' })}
                                    className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition duration-150 cursor-pointer"
                                    title="Hapus disposisi ini"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <p className="text-xs text-slate-600 bg-white p-2 border border-blue-100 rounded-lg italic">
                              {isDisposisiFormFilled(disp)
                                ? `"${disp.instruksi}"`
                                : `Menunggu pengisian Form Disposisi oleh ${disp.tujuanPimpinan?.join(', ') || receiver?.title || 'Pimpinan MS GMIT'}.`}
                            </p>

                            <div className="flex justify-between items-center text-[10px] text-slate-500 pt-0.5 tabular-nums">
                              <span>Tgl Disposisi: {disp.tanggalDisposisi}</span>
                              <span className="text-red-600 font-semibold">Tenggat: {disp.batasWaktu}</span>
                            </div>

                            {disp.catatanTindakLanjut && (
                              <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-2 text-[11px]">
                                <strong className="text-emerald-800">Umpan Balik Tindak Lanjut:</strong>
                                <p className="text-slate-600 mt-0.5">{disp.catatanTindakLanjut}</p>
                                {disp.tanggalSelesai && <span className="text-[9px] text-emerald-600 mt-1 block">Selesai pada: {disp.tanggalSelesai}</span>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* PANEL B: Write New Disposition Form (PIMPINAN & ADMIN) */}
                {(currentUser.role === 'PIMPINAN' || currentUser.role === 'ADMIN') && (
                  <div className="border-t border-blue-100 pt-4 space-y-3.5">
                    <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-3 text-xs">
                      <h5 className="font-bold text-blue-900 flex items-center gap-1.5 mb-1">
                        <Clock className="h-4 w-4 text-blue-700" /> Tahap 3: Isi Form Disposisi Pimpinan
                      </h5>
                      <p className="text-blue-800/80 text-[11px]">
                        Pimpinan Majelis Sinode Harian mengisi arahan disposisi untuk diteruskan & dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan.
                      </p>
                    </div>

                    <form onSubmit={handleDisposisiSubmit} className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {/* Target Pejabat / Kepala UPP */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[10px] font-bold text-slate-600 uppercase">Diteruskan Kepada</label>
                            <button
                              type="button"
                              onClick={() => {
                                setIsCustomStafFormActive(!isCustomStafFormActive);
                                setDispPenerimaId('');
                              }}
                              className="text-[9px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 cursor-pointer"
                            >
                              {isCustomStafFormActive ? '← Pilih dari Daftar' : '+ Tambah Staf Baru'}
                            </button>
                          </div>

                          {isCustomStafFormActive ? (
                            <div className="space-y-2 p-2 border border-blue-200 rounded-lg bg-blue-50/30">
                              <input
                                type="text"
                                placeholder="Nama Lengkap Pelaksana"
                                required={isCustomStafFormActive}
                                value={newCustomStafName}
                                onChange={(e) => setNewCustomStafName(e.target.value)}
                                className="w-full text-xs border border-blue-100 rounded-md p-1.5 bg-white focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                              />
                              <input
                                type="text"
                                placeholder="Jabatan / Posisi"
                                required={isCustomStafFormActive}
                                value={newCustomStafTitle}
                                onChange={(e) => setNewCustomStafTitle(e.target.value)}
                                className="w-full text-xs border border-blue-100 rounded-md p-1.5 bg-white focus:ring-1 focus:ring-blue-500 focus:outline-hidden"
                              />
                            </div>
                          ) : (
                            <select
                              required={!isCustomStafFormActive}
                              value={dispPenerimaId}
                              onChange={(e) => setDispPenerimaId(e.target.value)}
                              className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                            >
                              <option value="">-- Pilih Kepala UPP / Pejabat --</option>
                              {users.filter(s => s.id !== currentUser.id).map(s => (
                                <option key={s.id} value={s.id}>{s.title} ({s.name.split(',')[0]})</option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Deadline */}
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-600 uppercase">Tenggat Waktu Selesai</label>
                          <input
                            type="date"
                            required
                            value={dispBatasWaktu}
                            onChange={(e) => setDispBatasWaktu(e.target.value)}
                            className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                          />
                        </div>
                      </div>

                      {/* Templates list */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-600 uppercase">Pilihan Cepat Isi Disposisi</label>
                        <div className="flex flex-wrap gap-1.5 max-h-[75px] overflow-y-auto p-1 border border-blue-100 rounded-lg">
                          {TEMPLATE_INSTRUKSI.map((tmpl, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => handleSelectTemplate(tmpl)}
                              className={`text-[9px] px-2 py-1 rounded-md border text-left truncate max-w-[200px] hover:bg-blue-50 cursor-pointer ${
                                dispInstruksiTemplate === tmpl ? 'bg-blue-50 text-blue-700 border-blue-200 font-medium' : 'bg-white text-slate-600 border-slate-200'
                              }`}
                              title={tmpl}
                            >
                              {tmpl}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Instruction text area */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-600 uppercase">Isi Form Disposisi Pimpinan</label>
                        <textarea
                          required
                          rows={2.5}
                          placeholder="Ketik isi disposisi pimpinan secara mendetail di sini..."
                          value={dispInstruksiText}
                          onChange={(e) => {
                            setDispInstruksiText(e.target.value);
                            setDispInstruksiTemplate('');
                          }}
                          className="w-full text-xs border border-blue-100 rounded-lg p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                        />
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="submit"
                          className="w-full sm:w-auto px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1 cursor-pointer"
                        >
                          Simpan Isi Form Disposisi <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* PANEL C: Kembalikan ke Kepala UPP Umum dan Kerumahtanggaan */}
                {selectedLetter.disposisi && selectedLetter.disposisi.length > 0 &&
                  (selectedLetter.workflow?.stage === 'DISPOSISI_DIISI_PIMPINAN' ||
                   selectedLetter.workflow?.stage === 'DIARAHKAN_KE_PIMPINAN' ||
                   selectedLetter.workflow?.stage === 'DITERIMA_ARSIPARIS') && (
                  <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-2xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h5 className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                        <Undo2 className="h-4 w-4 text-amber-700" />
                        Tahap 4: Kembalikan Disposisi ke Kepala UPP Umum dan Kerumahtanggaan
                      </h5>
                    </div>
                    <p className="text-[11px] text-amber-900/80">
                      Setelah Form Disposisi diisi pimpinan, kembalikan disposisi ke Kepala UPP Umum dan Kerumahtanggaan untuk menunjuk Admin 1, Admin 2, atau Admin 3.
                    </p>
                    <input
                      type="text"
                      value={returnUppNote}
                      onChange={(e) => setReturnUppNote(e.target.value)}
                      placeholder="Catatan pengembalian ke Kepala UPP (opsional)..."
                      className="w-full text-xs border border-amber-200 rounded-xl p-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-400/30"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleReturnToKepalaUpp}
                        className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                      >
                        <Undo2 className="h-3.5 w-3.5" /> Kembalikan ke Kepala UPP
                      </button>
                    </div>
                  </div>
                )}

                {/* PANEL D: Kepala UPP Tunjuk Admin 1 / Admin 2 / Admin 3 Mengetik Surat Keluar */}
                {(() => {
                  const linkedSk = suratKeluarList.find(sk => sk.suratMasukId === selectedLetter.id);
                  const stage = selectedLetter.workflow?.stage;
                  if (linkedSk) {
                    return (
                      <div className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-2xl space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                            <FileCheck className="h-4 w-4 text-emerald-700" />
                            Surat Keluar Terhubung ({getAdminPengetikDisplayName(linkedSk.adminPengetikLabel || selectedLetter.workflow?.adminPengetikLabel)})
                          </h5>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-emerald-200 text-emerald-800">
                            {linkedSk.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700">
                          <strong className="font-mono">{linkedSk.noSurat}</strong> — {linkedSk.perihal}
                        </p>
                        {linkedSk.noArsip && (
                          <p className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
                            <Archive className="h-3.5 w-3.5" /> Nomor Arsip: {linkedSk.noArsip} ({linkedSk.tanggalDiarsipkan})
                          </p>
                        )}
                      </div>
                    );
                  }

                  if (
                    onAddSuratKeluar &&
                    (stage === 'DIKEMBALIKAN_KE_KEPALA_UPP' || stage === 'DISPOSISI_DIISI_PIMPINAN') &&
                    (currentUser.role === 'ADMIN' || currentUser.role === 'PIMPINAN' || currentUser.workflowRole === 'KEPALA_UPP')
                  ) {
                    return (
                      <form onSubmit={handleAssignAdminForSuratKeluar} className="p-4 bg-violet-50/60 border border-violet-200 rounded-2xl space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className="text-xs font-bold text-violet-950 flex items-center gap-1.5">
                            <UserCheck className="h-4 w-4 text-violet-700" />
                            Tahap 5: Kepala UPP Tunjuk Admin 1, Admin 2, atau Admin 3 Mengetik Surat Keluar
                          </h5>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          {(['Admin 1', 'Admin 2', 'Admin 3'] as const).map((adm) => {
                            const admUser = resolveAdminUser(adm);
                            const isPicked = selectedAdminChoice === adm;
                            return (
                              <button
                                key={adm}
                                type="button"
                                onClick={() => setSelectedAdminChoice(adm)}
                                className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                                  isPicked
                                    ? 'bg-violet-600 text-white border-violet-700 shadow-xs'
                                    : 'bg-white text-slate-700 border-violet-200 hover:bg-violet-50'
                                }`}
                              >
                                <span className="text-xs font-bold block">{adm}</span>
                                <span className={`text-[10px] block truncate ${isPicked ? 'text-violet-100' : 'text-slate-500'}`}>
                                  {admUser.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-600 uppercase">Tujuan Surat Keluar</label>
                            <input
                              type="text"
                              required
                              value={assignSkPenerima}
                              onChange={(e) => setAssignSkPenerima(e.target.value)}
                              className="w-full text-xs border border-violet-200 rounded-xl p-2 bg-white"
                            />
                          </div>
                          <div className="space-y-1">
                            <label className="text-[10px] font-bold text-slate-600 uppercase">Perihal Surat Keluar</label>
                            <input
                              type="text"
                              required
                              value={assignSkPerihal}
                              onChange={(e) => setAssignSkPerihal(e.target.value)}
                              className="w-full text-xs border border-violet-200 rounded-xl p-2 bg-white"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            className="px-4 py-2 text-xs font-bold text-white bg-violet-600 hover:bg-violet-700 rounded-xl shadow-xs cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <UserCheck className="h-3.5 w-3.5" /> Tunjuk {selectedAdminChoice} & Buat Draf Surat Keluar
                          </button>
                        </div>
                      </form>
                    );
                  }
                  return null;
                })()}

                {/* Staf notification when viewing */}
                {currentUser.role === 'STAF' && (
                  <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 text-xs text-slate-600">
                    <p>
                      <strong>Petunjuk Alur:</strong> Gunakan menu <strong>"Kotak Disposisi"</strong> untuk memantau tindak lanjut, atau menu <strong>"Surat Keluar"</strong> jika Anda ditunjuk mengetik naskah balasan.
                    </p>
                  </div>
                )}

              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 bg-blue-50/40 border-t border-blue-100">
              <button
                onClick={() => {
                  setSelectedLetter(null);
                  clearSelectedLetterForDisposisi();
                }}
                className="px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-xl hover:bg-blue-50 cursor-pointer"
              >
                Tutup Jendela
              </button>
            </div>

          </div>
        </div>
      )}

      {/* MODAL 2.5: EDIT SURAT MASUK MODAL */}
      {letterToEdit && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-slate-200 overflow-hidden shadow-2xl my-8 animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 bg-amber-50 border-b border-amber-100">
              <div className="flex items-center gap-2 text-amber-800">
                <Edit3 className="h-5 w-5 text-amber-600" />
                <h3 className="font-heading font-bold text-base">Ubah Data Surat Masuk</h3>
              </div>
              <button 
                type="button"
                onClick={() => setLetterToEdit(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto text-xs">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-[11px] font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-amber-600" />
                <span>Setiap perubahan yang Anda simpan akan secara langsung tersimpan permanen di dalam sistem kearsipan.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Nomor Agenda</label>
                  <input
                    type="text"
                    value={editNoAgenda}
                    onChange={(e) => setEditNoAgenda(e.target.value)}
                    placeholder="Contoh: 001/AG/2026"
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Nomor Surat <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={editNoSurat}
                    onChange={(e) => setEditNoSurat(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Sifat Surat <span className="text-rose-500">*</span></label>
                  <select
                    value={editSifat}
                    onChange={(e) => setEditSifat(e.target.value as SifatSurat)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 font-semibold"
                  >
                    <option value="BIASA">BIASA (Umum)</option>
                    <option value="PENTING">PENTING</option>
                    <option value="RAHASIA">RAHASIA</option>
                    <option value="SANGAT_RAHASIA">SANGAT RAHASIA</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Asal Pengirim <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    value={editAsalSurat}
                    onChange={(e) => setEditAsalSurat(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Penerima Ditujukan</label>
                  <input
                    type="text"
                    value={editPenerima}
                    onChange={(e) => setEditPenerima(e.target.value)}
                    placeholder="Ketua / Sekretaris / Majelis Sinode"
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Tanggal Surat <span className="text-rose-500">*</span></label>
                  <input
                    type="date"
                    required
                    value={editTanggalSurat}
                    onChange={(e) => setEditTanggalSurat(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700 block">Tanggal Diterima <span className="text-rose-500">*</span></label>
                  <input
                    type="date"
                    required
                    value={editTanggalDiterima}
                    onChange={(e) => setEditTanggalDiterima(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Perihal Surat <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={editPerihal}
                  onChange={(e) => setEditPerihal(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20 font-semibold"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 block">Ringkasan / Isi Pokok <span className="text-rose-500">*</span></label>
                <textarea
                  required
                  rows={4}
                  value={editRingkasan}
                  onChange={(e) => setEditRingkasan(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-2.5 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-amber-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setLetterToEdit(null)}
                  className="px-4 py-2 font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 font-bold text-white bg-amber-600 rounded-xl hover:bg-amber-700 cursor-pointer flex items-center gap-1.5 shadow-sm"
                >
                  <Check className="h-4 w-4" /> Simpan Perubahan Permanen
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: DELETE CONFIRMATION */}
      {letterToDelete && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-md border border-slate-200 overflow-hidden shadow-2xl my-8 animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 bg-rose-50 border-b border-rose-100">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="h-5 w-5" />
                <h3 className="font-heading font-bold text-base">Konfirmasi Hapus Surat</h3>
              </div>
              <button 
                onClick={() => setLetterToDelete(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Apakah Anda yakin ingin menghapus data surat masuk berikut secara permanen? Perubahan ini akan langsung disimpan dan tidak dapat dibatalkan.
              </p>

              <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl text-xs space-y-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Nomor Surat</span>
                  <span className="font-semibold text-slate-800 font-mono">{letterToDelete.noSurat}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Asal Pengirim</span>
                  <span className="font-semibold text-slate-800">{letterToDelete.asalSurat}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Perihal</span>
                  <span className="font-semibold text-slate-800 line-clamp-2">{letterToDelete.perihal}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-slate-50 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setLetterToDelete(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteSuratMasuk) {
                    const deletedNo = letterToDelete.noSurat;
                    onDeleteSuratMasuk(letterToDelete.id);
                    showToast(`Data Surat Masuk No. "${deletedNo}" berhasil dihapus secara permanen!`);
                  }
                  setLetterToDelete(null);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 rounded-xl hover:bg-rose-700 cursor-pointer flex items-center gap-1 shadow-sm"
              >
                <Trash2 className="h-3.5 w-3.5" /> Ya, Hapus Permanen
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING PERMANENT SAVE TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B2249] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-blue-700/60 flex items-center gap-3 animate-slide-up">
          <CheckCircle2 className="h-5 w-5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-blue-50">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="p-1 hover:bg-blue-800/60 rounded-lg text-blue-300 hover:text-white cursor-pointer ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* MODAL: HIGH FIDELITY DOCUMENT PREVIEW */}
      {fileToPreview && (
        <div className="fixed inset-0 bg-[#06142C]/80 backdrop-blur-md flex flex-col justify-between p-0 z-50 overflow-hidden animate-fade-in">
          
          {/* Top Control Header Bar */}
          <div className="bg-[#091E42] text-white px-6 py-3.5 flex items-center justify-between border-b border-blue-800/60 shadow-md">
            <div className="flex items-center gap-3 min-w-0">
              <div className="p-2 bg-blue-600 text-white rounded-lg shrink-0">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold font-heading text-white truncate flex items-center gap-2">
                  <span>Pratinjau Berkas Kearsipan Digital</span>
                  <span className="text-[9px] bg-blue-500/35 text-sky-200 font-extrabold px-2 py-0.5 rounded-md border border-sky-400/20 uppercase tracking-wider">
                    {fileToPreview.fileName ? 'Lampiran Dokumen' : 'Draf Kearsipan'}
                  </span>
                </h4>
                <p className="text-[10px] text-blue-300 font-mono mt-0.5 truncate">
                  No: {fileToPreview.noSurat} | Dari: {fileToPreview.asalSurat}
                </p>
              </div>
            </div>

            {/* Quick Controls */}
            <div className="flex items-center gap-2.5 shrink-0">
              {/* Document Source Toggle */}
              {fileToPreview.fileUrl && (
                <div className="flex items-center bg-[#0F2C5C] border border-blue-700/60 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('UPLOADED')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      previewMode === 'UPLOADED'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-blue-200 hover:text-white hover:bg-blue-800/50'
                    }`}
                  >
                    <UploadCloud className="h-3.5 w-3.5" /> File Terupload
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('SYSTEM')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                      previewMode === 'SYSTEM'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-blue-200 hover:text-white hover:bg-blue-800/50'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" /> Kop Surat Sistem
                  </button>
                </div>
              )}

              {/* Zoom Controls */}
              <div className="hidden sm:flex items-center gap-2 bg-[#0F2C5C] border border-blue-700/60 p-1 rounded-xl">
                <button
                  type="button"
                  disabled={zoomLevel <= 50}
                  onClick={() => setZoomLevel(prev => Math.max(50, prev - 10))}
                  className="p-1.5 text-blue-200 hover:text-white hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition"
                  title="Perkecil Pratinjau"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <span className="text-[10px] font-mono font-bold text-blue-100 w-10 text-center select-none tabular-nums">
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  disabled={zoomLevel >= 150}
                  onClick={() => setZoomLevel(prev => Math.min(150, prev + 10))}
                  className="p-1.5 text-blue-200 hover:text-white hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition"
                  title="Perbesar Pratinjau"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
              </div>

              {/* Action Buttons */}
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="p-2 bg-[#0F2C5C] hover:bg-blue-800 text-blue-100 hover:text-white border border-blue-700/60 rounded-xl transition cursor-pointer"
                title="Cetak Berkas"
              >
                <Printer className="h-4 w-4" />
              </button>
              
              <button
                type="button"
                onClick={() => {
                  if (fileToPreview.fileUrl) {
                    const link = document.createElement('a');
                    link.href = fileToPreview.fileUrl;
                    link.download = fileToPreview.fileName || `${fileToPreview.id}.pdf`;
                    link.click();
                  }
                  showToast(`Mengunduh berkas arsip: ${fileToPreview.fileName || `${fileToPreview.id}.pdf`}`);
                }}
                className="p-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl transition cursor-pointer shadow-sm"
                title="Unduh Berkas PDF"
              >
                <Download className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setFileToPreview(null)}
                className="p-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl transition cursor-pointer shadow-sm ml-2.5"
                title="Tutup Pratinjau"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Central Workspace for document viewing */}
          <div className="flex-1 overflow-y-auto bg-[#06142C]/90 p-4 sm:p-10 flex justify-center items-start">
            
            {previewMode === 'UPLOADED' && fileToPreview.fileUrl ? (
              <div 
                style={{ width: `${zoomLevel}%`, maxWidth: '850px' }}
                className="bg-white border border-blue-100 rounded-2xl shadow-2xl overflow-hidden p-4 sm:p-6 text-slate-800 transition-all duration-200 flex flex-col items-center justify-center animate-scale-up w-full"
              >
                {fileToPreview.fileUrl.startsWith('data:image/') || (safeBlobUrl && safeBlobUrl.startsWith('blob:') && fileToPreview.fileName?.match(/\.(jpg|jpeg|png|gif|webp)$/i)) ? (
                  <img 
                    src={safeBlobUrl || fileToPreview.fileUrl} 
                    alt={fileToPreview.fileName} 
                    className="max-w-full h-auto max-h-[80vh] object-contain rounded-lg shadow-xs border border-slate-100" 
                  />
                ) : (
                  <div className="w-full h-[75vh] relative flex flex-col bg-slate-50 rounded-xl border border-blue-100 overflow-hidden font-sans">
                    {/* Top alert inside PDF frame to guide user */}
                    <div className="bg-blue-50 border-b border-blue-100 px-4 py-2.5 flex items-center justify-between text-[11px] text-blue-800">
                      <div className="flex items-center gap-1.5 font-sans font-medium">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                        <span>Pratinjau Berkas Unggahan Resmi ({fileToPreview.fileName}). Jika pratinjau tidak muncul di browser Anda, gunakan tombol di bawah.</span>
                      </div>
                    </div>
                    <iframe 
                      src={safeBlobUrl || fileToPreview.fileUrl} 
                      className="w-full flex-1 border-0 bg-white" 
                      title={fileToPreview.fileName} 
                    />
                  </div>
                )}
                
                <div className="mt-4 w-full flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-blue-50/40 border border-blue-100 p-3 rounded-xl font-sans">
                  <div className="flex items-center gap-2 text-xs text-slate-700">
                    <FileText className="h-4.5 w-4.5 text-blue-600 shrink-0" />
                    <span>Berkas Lampiran Hasil Upload: <strong className="font-semibold text-slate-950">{fileToPreview.fileName}</strong> ({fileToPreview.fileSize})</span>
                  </div>
                  <div className="flex items-center gap-2 self-stretch sm:self-auto justify-end shrink-0">
                    <a
                      href={safeBlobUrl || fileToPreview.fileUrl}
                      download={fileToPreview.fileName}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 text-center justify-center"
                    >
                      <Download className="h-3.5 w-3.5" /> Unduh Berkas
                    </a>
                    <a
                      href={safeBlobUrl || fileToPreview.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-50 border border-blue-200 text-blue-700 rounded-lg text-xs font-bold transition cursor-pointer active:scale-95 text-center justify-center"
                    >
                      <Eye className="h-3.5 w-3.5" /> Buka di Tab Baru
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              /* The A4 Sheet */
              <div 
                style={{ width: `${zoomLevel}%`, maxWidth: '780px' }}
                className="bg-white border border-slate-200 rounded-lg shadow-2xl overflow-hidden px-6 sm:px-14 py-8 sm:py-16 text-slate-800 transition-all duration-200 min-h-[960px] relative animate-scale-up"
                id="printed-document-sheet"
              >
              
              {/* WATERMARK BACKGROUND FOR SYSTEM DRAFT */}
              {!fileToPreview.fileName && (
                <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none select-none overflow-hidden">
                  <div className="text-slate-800 border-[10px] border-slate-800 font-sans font-extrabold text-[4.5rem] tracking-wider uppercase rotate-[-35deg] px-12 py-6 rounded-3xl border-dashed">
                    ARSIP SISTEM
                  </div>
                </div>
              )}

              {/* 1. KOP SURAT (LETTERHEAD) */}
              {(() => {
                const isSynode = fileToPreview.asalSurat.toLowerCase().includes('majelis') || fileToPreview.asalSurat.toLowerCase().includes('gmit') || fileToPreview.asalSurat.toLowerCase().includes('sinode');
                const isGov = fileToPreview.asalSurat.toLowerCase().includes('dinas') || fileToPreview.asalSurat.toLowerCase().includes('kota') || fileToPreview.asalSurat.toLowerCase().includes('pemerintah') || fileToPreview.asalSurat.toLowerCase().includes('kementerian');
                
                if (isSynode) {
                  return (
                    <div className="text-center space-y-1 pb-4 border-b-4 border-double border-slate-800 relative z-10">
                      <p className="text-xs font-semibold tracking-wide font-sans text-slate-500">GEREJA MASEHI INJILI DI TIMOR</p>
                      <h2 className="text-base sm:text-lg font-extrabold tracking-tight font-heading text-slate-900 leading-tight">MAJELIS SINODE GMIT</h2>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Jl. Upah-upah No. 128, Kupang, Nusa Tenggara Timur, Indonesia
                      </p>
                      <p className="text-[9px] text-slate-400 font-mono">
                        Telp: (0380) 881234 | Fax: (0380) 881235 | Email: info@sinodegmit.or.id | Website: gmit.or.id
                      </p>
                    </div>
                  );
                } else if (isGov) {
                  return (
                    <div className="text-center space-y-1 pb-4 border-b-4 border-double border-slate-800 relative z-10">
                      <p className="text-xs font-bold tracking-wide font-sans text-slate-700">PEMERINTAH PROVINSI NUSA TENGGARA TIMUR</p>
                      <h2 className="text-base sm:text-lg font-extrabold tracking-tight font-heading text-slate-900 leading-tight">
                        {fileToPreview.asalSurat.toUpperCase()}
                      </h2>
                      <p className="text-[10px] text-slate-500 leading-normal">
                        Jl. El Tari No. 52, Kel. Oebobo, Kota Kupang, Nusa Tenggara Timur
                      </p>
                      <p className="text-[9px] text-slate-400 font-mono">
                        Telp: (0380) 855421 | Email: sekretariat@nttprov.go.id | Website: nttprov.go.id
                      </p>
                    </div>
                  );
                } else {
                  return (
                    <div className="text-center space-y-1 pb-4 border-b-4 border-double border-slate-800 relative z-10">
                      <h2 className="text-base sm:text-lg font-extrabold tracking-tight font-heading text-slate-900 leading-tight">
                        {fileToPreview.asalSurat.toUpperCase()}
                      </h2>
                      <p className="text-xs font-semibold tracking-wide font-sans text-slate-500">ADMINISTRASI KEARSIPAN RESMI</p>
                      <p className="text-[10px] text-slate-400">
                        Dokumen Terintegrasi Sistem Lembar Disposisi Elektronik (E-Disposisi)
                      </p>
                    </div>
                  );
                }
              })()}

              {/* 2. DATE & METADATA SECTION */}
              <div className="mt-8 grid grid-cols-2 gap-4 text-xs font-sans relative z-10">
                <div className="space-y-1.5">
                  {fileToPreview.noAgenda && (
                    <div className="flex gap-2">
                      <span className="w-20 font-semibold text-slate-500">No. Agenda</span>
                      <span className="text-amber-900 font-bold font-mono">: {fileToPreview.noAgenda}</span>
                    </div>
                  )}
                  <div className="flex gap-2">
                    <span className="w-20 font-semibold text-slate-500">Nomor</span>
                    <span className="text-slate-800 font-semibold font-mono">: {fileToPreview.noSurat}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 font-semibold text-slate-500">Sifat</span>
                    <span className="text-slate-800 font-semibold">: {fileToPreview.sifat}</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 font-semibold text-slate-500">Lampiran</span>
                    <span className="text-slate-800">: 1 (satu) Lembar</span>
                  </div>
                  <div className="flex gap-2">
                    <span className="w-20 font-semibold text-slate-500">Hal</span>
                    <span className="text-slate-800 font-extrabold">: {fileToPreview.perihal}</span>
                  </div>
                </div>

                <div className="text-right space-y-1">
                  <p className="font-semibold text-slate-700">Kupang, {fileToPreview.tanggalSurat}</p>
                  <p className="text-[10px] text-slate-400 font-mono">Diterima: {fileToPreview.tanggalDiterima}</p>
                </div>
              </div>

              {/* 3. RECIPIENT */}
              <div className="mt-8 text-xs font-sans space-y-1 relative z-10">
                <p className="font-semibold text-slate-500">Kepada Yang Terhormat,</p>
                <p className="font-extrabold text-slate-900 text-sm">{fileToPreview.penerima || 'Wakil Sekretaris Sinode GMIT'}</p>
                <p className="text-slate-500 text-xs">di -</p>
                <p className="font-bold text-slate-700 pl-4 text-xs">Kupang</p>
              </div>

              {/* 4. LETTER BODY */}
              <div className="mt-10 text-xs leading-relaxed font-sans space-y-4 text-justify relative z-10">
                <p className="indent-8 text-slate-800">
                  Dengan hormat, sehubungan dengan koordinasi kedinasan, administrasi surat menyurat, serta efektivitas pelaksanaan tugas pokok kearsipan di lingkungan kerja kami, dengan ini disampaikan permohonan koordinasi serta tindak lanjut terkait agenda <strong>"{fileToPreview.perihal}"</strong>.
                </p>

                <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-4 my-6 space-y-2.5">
                  <span className="text-[10px] text-indigo-700 font-bold uppercase tracking-wider block">Ringkasan Pokok Isi Dokumen:</span>
                  <p className="text-slate-600 font-medium italic leading-relaxed text-xs">
                    "{fileToPreview.ringkasan}"
                  </p>
                </div>

                <p className="indent-8 text-slate-800">
                  Kiranya dokumen kearsipan ini dapat dipelajari, didisposisikan, serta dikoordinasikan secara internal bersama dengan segenap staf pelaksana terkait. Kami berharap proses tindak lanjut dapat dilakukan dengan penuh tanggung jawab demi kelancaran tugas pelayanan administratif kita bersama.
                </p>

                <p className="indent-8 text-slate-800">
                  Demikian surat penyampaian koordinasi ini kami buat untuk dapat dipergunakan sebagaimana mestinya. Atas perhatian, arahan, kearifan, serta kerja sama yang baik dari Bapak/Ibu Pimpinan, kami mengucapkan limpah terima kasih.
                </p>
              </div>

              {/* 5. SIGNATURE & CAP BLOCK */}
              <div className="mt-14 flex justify-end relative z-10">
                <div className="w-56 text-center text-xs space-y-1 font-sans relative">
                  <p className="text-slate-600">Hormat Kami,</p>
                  <p className="font-bold text-slate-900">{fileToPreview.asalSurat}</p>
                  
                  {/* Visual Stamp Seal & Sign simulation */}
                  <div className="relative h-24 flex items-center justify-center select-none py-1.5">
                    {/* Fake blue scribble pen signature line */}
                    <div className="absolute text-indigo-800/20 text-4xl font-serif tracking-widest font-bold italic rotate-[-12deg]">
                      _Detha_n_
                    </div>

                    {/* Official Blue ink Round Seal */}
                    <div className="absolute h-20 w-20 rounded-full border-4 border-indigo-600/30 flex flex-col items-center justify-center text-center rotate-[-15deg] p-1 bg-white/20 backdrop-blur-3xs">
                      <div className="text-[7px] text-indigo-600 font-extrabold uppercase leading-none tracking-widest">
                        TERVERIFIKASI
                      </div>
                      <div className="h-1 w-12 bg-indigo-600/30 my-0.5" />
                      <div className="text-[5px] text-indigo-500 font-mono tracking-tight leading-none">
                        E-DISPOSISI<br />SINO-GMIT
                      </div>
                    </div>
                  </div>

                  <p className="font-bold text-slate-800 border-b border-slate-300 pb-1 uppercase">
                    PIMPINAN INSTANSI
                  </p>
                  <p className="text-[10px] text-slate-500 font-mono">
                    NIP / ID. {fileToPreview.id.replace('sm-', '2026') || '20261307001'}
                  </p>
                </div>
              </div>

            </div>
          )}

          </div>

          {/* Bottom Help Notice */}
          <div className="bg-[#091E42] text-blue-200 text-center py-2.5 text-[10px] font-medium border-t border-blue-800/60">
            Arsip Digital Tersertifikasi • Cetak dengan tombol pencetak di atas atau klik unduh untuk file .pdf asli
          </div>

        </div>
      )}

      {/* MODAL KONFIRMASI HAPUS DISPOSISI */}
      {dispToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-xs" onClick={() => setDispToDelete(null)} />
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-md w-full overflow-hidden relative z-10 p-6 space-y-4 animate-scale-up">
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
              <p className="text-slate-600 italic">
                <strong className="text-slate-800 not-italic">Instruksi:</strong> "{dispToDelete.instruksi}"
              </p>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Apakah Anda yakin ingin menghapus instruksi disposisi ini dari surat masuk?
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
                onClick={() => {
                  if (onDeleteDisposisi) {
                    onDeleteDisposisi(dispToDelete.letterId, dispToDelete.dispId);
                    if (selectedLetter && selectedLetter.id === dispToDelete.letterId) {
                      setSelectedLetter(prev => {
                        if (!prev) return null;
                        return {
                          ...prev,
                          disposisi: prev.disposisi?.filter(d => d.id !== dispToDelete.dispId)
                        };
                      });
                    }
                  }
                  setDispToDelete(null);
                }}
                className="px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer flex items-center gap-1.5 shadow-sm transition"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Ya, Hapus Disposisi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BUKU SURAT MASUK (LEDGER RESMI SINODE GMIT) */}
      {isLedgerModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-6xl border border-blue-100 overflow-hidden shadow-2xl my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/15 rounded-xl">
                  <BookOpen className="h-5 w-5 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-base">Buku Agenda Surat Masuk — Kantor Sinode GMIT</h3>
                  <p className="text-[11px] text-blue-100">
                    Pencatatan resmi oleh Arsiparis sepengetahuan Wakil Sekretaris Sinode GMIT & Kepala UPP Umum dan Kerumahtanggaan
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold bg-white/15 hover:bg-white/25 text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" /> Cetak Buku
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="px-3 py-1.5 text-xs font-semibold bg-white text-blue-900 hover:bg-blue-50 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" /> Ekspor CSV
                </button>
                <button
                  type="button"
                  onClick={() => setIsLedgerModalOpen(false)}
                  className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6 max-h-[75vh] overflow-y-auto">
              <div className="border border-blue-100 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs tabular-nums">
                  <thead>
                    <tr className="bg-blue-50 border-b border-blue-100 text-[10px] font-bold text-blue-950 uppercase tracking-wider">
                      <th className="py-2.5 px-3">No</th>
                      <th className="py-2.5 px-3">No. Agenda BSM</th>
                      <th className="py-2.5 px-3">Tgl Terima</th>
                      <th className="py-2.5 px-3">Asal & Nomor Surat</th>
                      <th className="py-2.5 px-3">Perihal</th>
                      <th className="py-2.5 px-3">Sepengetahuan</th>
                      <th className="py-2.5 px-3">Tujuan Pimpinan MS</th>
                      <th className="py-2.5 px-3">Tahap Alur</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-50">
                    {suratMasukList.map((sm, idx) => {
                      const meta = getStageMeta(sm.workflow?.stage);
                      return (
                        <tr key={sm.id} className="hover:bg-blue-50/30">
                          <td className="py-2.5 px-3 font-bold text-slate-600">{idx + 1}</td>
                          <td className="py-2.5 px-3 font-mono font-bold text-amber-800">{sm.noAgenda || '-'}</td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">{sm.tanggalDiterima}</td>
                          <td className="py-2.5 px-3">
                            <span className="font-semibold text-slate-800 block">{sm.asalSurat}</span>
                            <span className="text-[10px] font-mono text-slate-500">{sm.noSurat}</span>
                          </td>
                          <td className="py-2.5 px-3 max-w-[220px]">
                            <span className="font-semibold text-slate-800 line-clamp-2">{sm.perihal}</span>
                          </td>
                          <td className="py-2.5 px-3 text-[10px] text-slate-600">
                            <div>✓ Wasek Sinode</div>
                            <div>✓ Ka. UPP Umum</div>
                          </td>
                          <td className="py-2.5 px-3 text-[10px] text-blue-800 font-semibold">
                            {sm.workflow?.pimpinanTujuan?.join(', ') || sm.penerima || 'Wakil Sekretaris Sinode GMIT'}
                          </td>
                          <td className="py-2.5 px-3">
                            <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-md border ${meta.badge}`}>
                              {meta.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: FORM DISPOSISI MAJELIS SINODE GMIT */}
      {formDisposisiLetter && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-3xl border border-blue-100 overflow-hidden shadow-2xl my-6">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B2249] text-white">
              <div className="flex items-center gap-2">
                <ClipboardList className="h-5 w-5 text-sky-300" />
                <h3 className="font-heading font-bold text-sm sm:text-base">Form Disposisi Resmi — Majelis Sinode GMIT</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" /> Cetak Form
                </button>
                <button
                  type="button"
                  onClick={() => setFormDisposisiLetter(null)}
                  className="p-1.5 text-blue-200 hover:text-white hover:bg-white/10 rounded-lg cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 max-h-[78vh] overflow-y-auto bg-slate-50">
              <div className="bg-white border-2 border-slate-800 p-6 sm:p-8 space-y-5 text-xs text-slate-800 shadow-sm">
                <div className="text-center border-b-4 border-double border-slate-800 pb-3">
                  <p className="text-[11px] font-bold tracking-wider uppercase text-slate-600">Gereja Masehi Injili di Timor (GMIT)</p>
                  <h4 className="text-base font-extrabold uppercase tracking-wide text-slate-900">MAJELIS SINODE HARIAN GMIT</h4>
                  <p className="text-[11px] font-bold uppercase tracking-widest mt-1 text-blue-900">LEMBAR / FORM DISPOSISI SURAT MASUK</p>
                </div>

                <div className="grid grid-cols-2 gap-3 border border-slate-300 p-3 bg-slate-50/50 tabular-nums">
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">No. Agenda Buku Surat Masuk</span>
                    <span className="font-mono font-bold text-slate-900">{formDisposisiLetter.noAgenda || '-'}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Tanggal Diterima Arsiparis</span>
                    <span className="font-semibold text-slate-900">{formDisposisiLetter.tanggalDiterima}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Nomor & Tanggal Surat</span>
                    <span className="font-mono font-semibold text-slate-900">{formDisposisiLetter.noSurat} ({formDisposisiLetter.tanggalSurat})</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Asal Surat</span>
                    <span className="font-bold text-slate-900">{formDisposisiLetter.asalSurat}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold text-slate-500 uppercase block">Perihal</span>
                    <span className="font-bold text-slate-900">{formDisposisiLetter.perihal}</span>
                  </div>
                </div>

                <div className="border border-slate-300 p-3 space-y-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-600 block">Diterima & Diagendakan Sepengetahuan:</span>
                  <div className="flex flex-wrap gap-4 font-semibold">
                    <span>[✓] Arsiparis Kantor Sinode GMIT</span>
                    <span>[{formDisposisiLetter.workflow?.sepengetahuanWakilSekretaris !== false ? '✓' : ' '}] Wakil Sekretaris Sinode GMIT</span>
                    <span>[{formDisposisiLetter.workflow?.sepengetahuanKepalaUpp !== false ? '✓' : ' '}] Kepala UPP Umum & Kerumahtanggaan</span>
                  </div>
                </div>

                <div className="border border-slate-300 p-3 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-600 block">Diteruskan / Diarahkan Kepada Pimpinan Majelis Sinode GMIT:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {MSH_LEADERSHIP_POSITIONS.map((pos) => {
                      const isTargeted = formDisposisiLetter.workflow?.pimpinanTujuan?.includes(pos);
                      return (
                        <div key={pos} className="flex items-center gap-2">
                          <span className="font-mono font-bold">[{isTargeted ? '✓' : ' '}]</span>
                          <span className={isTargeted ? 'font-bold text-blue-900' : 'text-slate-700'}>{pos}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="border border-slate-300 p-3 space-y-2 min-h-[110px]">
                  <span className="text-[10px] font-bold uppercase text-slate-600 block">Isi Disposisi Pimpinan:</span>
                  {formDisposisiLetter.disposisi && formDisposisiLetter.disposisi.length > 0 ? (
                    <div className="space-y-2">
                      {formDisposisiLetter.disposisi.map((d) => {
                        const sender = users.find(u => u.id === d.pengirimId);
                        return (
                          <div key={d.id} className="border-b border-dashed border-slate-200 pb-2">
                            <p className="font-semibold text-slate-900">
                              {isDisposisiFormFilled(d)
                                ? `"${d.instruksi}"`
                                : `Menunggu pengisian Form Disposisi oleh ${d.tujuanPimpinan?.join(', ') || 'Pimpinan MS GMIT'}`}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-0.5 tabular-nums">
                              {isDisposisiFormFilled(d)
                                ? `Oleh: ${d.diisiOleh || sender?.title || 'Pimpinan MS GMIT'}`
                                : `Diarahkan ke: ${d.tujuanPimpinan?.join(', ') || sender?.title || 'Pimpinan MS GMIT'}`} • Tgl: {d.tanggalDisposisi} • Batas Waktu: {d.batasWaktu}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="italic text-slate-400">Belum diisi oleh Pimpinan Majelis Sinode GMIT.</p>
                  )}
                </div>

                <div className="border border-slate-300 p-3 space-y-2">
                  <span className="text-[10px] font-bold uppercase text-slate-600 block">
                    Pengembalian ke Kepala UPP Umum dan Kerumahtanggaan & Penunjukan Pengetik Surat Keluar:
                  </span>
                  <div className="flex flex-wrap items-center gap-4">
                    <span>[{formDisposisiLetter.workflow?.dikembalikanKeKepalaUppAt ? '✓' : ' '}] Dikembalikan ke Kepala UPP Umum & Kerumahtanggaan</span>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-1 font-semibold">
                    {(['Admin 1', 'Admin 2', 'Admin 3'] as const).map(adm => (
                      <span key={adm}>
                        [{formDisposisiLetter.workflow?.adminPengetikLabel === adm ? '✓' : ' '}] {adm} ({ADMIN_PENGETIK_NAMES[adm]})
                      </span>
                    ))}
                  </div>
                  {formDisposisiLetter.workflow?.noArsip && (
                    <p className="text-[11px] font-bold text-emerald-800 pt-1">
                      Status Arsip: Diarsipkan ({formDisposisiLetter.workflow.noArsip} • {formDisposisiLetter.workflow.tanggalDiarsipkan})
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
