import React, { useState, useRef } from 'react';
import {
  SuratKeluar,
  SuratMasuk,
  SifatSurat,
  StatusSuratKeluar,
  User,
  ADMIN_PENGETIK_NAMES,
  getAdminPengetikDisplayName
} from '../types';
import { triggerAppNotification } from '../utils/notificationService';
import GmitLogo from './GmitLogo';
import { 
  Send, 
  Plus, 
  Search, 
  Filter, 
  Eye, 
  FileText, 
  Calendar, 
  UserCheck, 
  Download, 
  UploadCloud, 
  X, 
  ArrowRight,
  Sparkles,
  CheckCircle,
  FileEdit,
  Trash2,
  Award,
  Briefcase,
  CheckSquare,
  Megaphone,
  Mail,
  Info,
  ExternalLink,
  Archive,
  ShieldCheck,
  RotateCcw,
  Link2,
  ClipboardCheck
} from 'lucide-react';
import { 
  LETTER_TEMPLATES, 
  LetterTemplate, 
  TemplateCategory, 
  LetterFormatType, 
  CATEGORY_LABELS 
} from '../data/letterTemplates';
import OfficialLetterSheet, { detectLetterFormat, formatIndonesianDate } from './OfficialLetterSheet';

export type { LetterTemplate, TemplateCategory, LetterFormatType };
export { LETTER_TEMPLATES, CATEGORY_LABELS };

export const MAJELIS_SINODE_LEADERS = [
  { id: 'm1', name: 'Pdt. Semuel B. Pandie, S.Th', title: 'Ketua' },
  { id: 'm2', name: 'Pdt. Saneb Y. Ena Blegur, S.Th', title: 'Wakil Ketua' },
  { id: 'm3', name: 'Pdt. Lay Abdi Karya Wenyi, M.Si', title: 'Sekretaris' },
  { id: 'm4', name: 'Pdt. Zimrat M. S. Karmany, M.Th', title: 'Wakil Sekretaris' },
  { id: 'm5', name: 'Pnt. Yefta Sanam SE, MM', title: 'Bendahara' }
];

const parseRekomendasiText = (text: string, defaultPenerima: string) => {
  let dari = "Majelis Sinode GMIT, di Kupang.";
  let diberikanKepada = defaultPenerima;
  let keperluan = "Melanjutkan studi di Fakultas Teologi di STFT INTIM Makasar.";
  let keteranganLines = [
    "Rekomendasi ini diberikan berdasarkan Surat Rekomendasi dari Majelis Klasis Alor Tengah Selatan.",
    "Semua biaya studi ditanggung oleh yang bersangkutan."
  ];
  let tembusanLines = [
    "Majelis Klasis Harian Alor Tengah Selatan;",
    "Majelis Jemaat Harian GMIT Bethania Alakaman."
  ];

  if (!text) {
    return { dari, diberikanKepada, keperluan, keteranganLines, tembusanLines };
  }

  const lines = text.split('\n');
  let currentSection = '';
  let customKeterangan: string[] = [];
  let customTembusan: string[] = [];

  lines.forEach(line => {
    const trimmed = line.trim();
    if (!trimmed) return;

    if (trimmed.toLowerCase().startsWith('dari :') || trimmed.toLowerCase().startsWith('dari:')) {
      dari = trimmed.substring(trimmed.indexOf(':') + 1).trim();
    } else if (trimmed.toLowerCase().startsWith('untuk keperluan :') || trimmed.toLowerCase().startsWith('untuk keperluan:')) {
      keperluan = trimmed.substring(trimmed.indexOf(':') + 1).trim();
    } else if (trimmed.toLowerCase().startsWith('diberikan kepada :') || trimmed.toLowerCase().startsWith('diberikan kepada:')) {
      diberikanKepada = trimmed.substring(trimmed.indexOf(':') + 1).trim();
    } else if (trimmed.toLowerCase().startsWith('keterangan :') || trimmed.toLowerCase().startsWith('keterangan:')) {
      currentSection = 'keterangan';
      const initialVal = trimmed.substring(trimmed.indexOf(':') + 1).trim();
      if (initialVal && !initialVal.toLowerCase().includes('1.')) {
        customKeterangan.push(initialVal);
      }
    } else if (trimmed.toLowerCase().startsWith('tembusan :') || trimmed.toLowerCase().startsWith('tembusan:')) {
      currentSection = 'tembusan';
      const initialVal = trimmed.substring(trimmed.indexOf(':') + 1).trim();
      if (initialVal) {
        // Strip numbering if present
        const cleanVal = initialVal.replace(/^\d+[\.\s\-]+/g, '').trim();
        if (cleanVal) customTembusan.push(cleanVal);
      }
    } else {
      if (currentSection === 'keterangan') {
        const cleanLine = line.trim().replace(/^\d+[\.\s\-]+/g, '').trim();
        if (cleanLine) customKeterangan.push(cleanLine);
      } else if (currentSection === 'tembusan') {
        const cleanLine = line.trim().replace(/^\d+[\.\s\-]+/g, '').trim();
        if (cleanLine) customTembusan.push(cleanLine);
      }
    }
  });

  if (customKeterangan.length > 0) keteranganLines = customKeterangan;
  if (customTembusan.length > 0) tembusanLines = customTembusan;

  return { dari, diberikanKepada, keperluan, keteranganLines, tembusanLines };
};

interface SuratKeluarListProps {
  suratKeluarList: SuratKeluar[];
  currentUser: User;
  onAddSuratKeluar: (newSurat: SuratKeluar) => void;
  onUpdateSuratKeluar?: (updatedSurat: SuratKeluar) => void;
  onUpdateStatusSuratKeluar: (suratId: string, status: StatusSuratKeluar) => void;
  onDeleteSuratKeluar?: (id: string) => void;
  users?: User[];
  suratMasukList?: SuratMasuk[];
}

export default function SuratKeluarList({
  suratKeluarList,
  currentUser,
  onAddSuratKeluar,
  onUpdateSuratKeluar,
  onUpdateStatusSuratKeluar,
  onDeleteSuratKeluar,
  users,
  suratMasukList = []
}: SuratKeluarListProps) {
  
  // UI States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedLetter, setSelectedLetter] = useState<SuratKeluar | null>(null);
  const [letterToDelete, setLetterToDelete] = useState<SuratKeluar | null>(null);
  const [inspectingLetter, setInspectingLetter] = useState<SuratKeluar | null>(null);
  const [inspectionNote, setInspectionNote] = useState('');
  const [archivingLetter, setArchivingLetter] = useState<SuratKeluar | null>(null);
  const [archiveNoInput, setArchiveNoInput] = useState('');
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [catalogCategory, setCatalogCategory] = useState<TemplateCategory>('SEMUA');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [previewingTemplate, setPreviewingTemplate] = useState<LetterTemplate | null>(null);
  const [templatePreviewColored, setTemplatePreviewColored] = useState(true);
  const [activeDetailTab, setActiveDetailTab] = useState<'detail' | 'preview'>('detail');
  const [printColored, setPrintColored] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4500);
  };

  const getDefaultAdminLabel = () => {
    if (currentUser.workflowRole === 'ADMIN_1') return 'Admin 1';
    if (currentUser.workflowRole === 'ADMIN_2') return 'Admin 2';
    if (currentUser.workflowRole === 'ADMIN_3') return 'Admin 3';
    return '';
  };

  const canInspectAsKepalaUpp =
    currentUser.workflowRole === 'KEPALA_UPP' ||
    currentUser.role === 'ADMIN' ||
    currentUser.role === 'PIMPINAN';

  const getStatusMeta = (status: StatusSuratKeluar) => {
    switch (status) {
      case 'DRAFT':
        return {
          label: 'Konsep / Draft',
          shortLabel: 'DRAFT',
          badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200'
        };
      case 'PERLU_REVISI':
        return {
          label: 'Perlu Revisi Admin',
          shortLabel: 'REVISI',
          badgeClass: 'bg-rose-50 text-rose-700 border border-rose-200'
        };
      case 'MENUNGGU_PEMERIKSAAN':
        return {
          label: 'Menunggu Pemeriksaan Ka. UPP',
          shortLabel: 'PERIKSA KA. UPP',
          badgeClass: 'bg-amber-50 text-amber-800 border border-amber-200'
        };
      case 'SELESAI_DIPERIKSA':
        return {
          label: 'Selesai Diperiksa Ka. UPP',
          shortLabel: 'SIAP ARSIP / KIRIM',
          badgeClass: 'bg-blue-50 text-blue-800 border border-blue-200'
        };
      case 'DIKIRIM':
        return {
          label: 'Terkirim / Dirilis',
          shortLabel: 'TERKIRIM',
          badgeClass: 'bg-emerald-50 text-emerald-800 border border-emerald-200'
        };
      case 'DIARSIPKAN':
        return {
          label: 'Diarsipkan',
          shortLabel: 'DIARSIPKAN',
          badgeClass: 'bg-indigo-50 text-indigo-800 border border-indigo-200'
        };
      default:
        return {
          label: status,
          shortLabel: status,
          badgeClass: 'bg-slate-100 text-slate-700 border border-slate-200'
        };
    }
  };

  const isRekomendasi = selectedLetter ? (selectedLetter.noSurat.includes('/SRK/') || selectedLetter.perihal.toLowerCase().includes('rekomendasi')) : false;
  const parsedRekomendasi = selectedLetter && isRekomendasi ? parseRekomendasiText(selectedLetter.ringkasan, selectedLetter.penerima) : null;

  const renderSignatures = (ttdType: string = 'WAKIL') => {
    switch (ttdType) {
      case 'UTAMA':
        return (
          <div className="text-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="grid grid-cols-2 gap-10 mt-3 text-[9px]">
              <div>
                <p className="font-bold text-slate-800">Ketua,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. SEMUEL B. PANDIE, S.Th</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">Sekretaris,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. LAY ABDI KARYA WENYI, M.Si</p>
              </div>
            </div>
          </div>
        );
      case 'KETUA_WAKIL_SEKRETARIS':
        return (
          <div className="text-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="grid grid-cols-2 gap-10 mt-3 text-[9px]">
              <div>
                <p className="font-bold text-slate-800">Ketua,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. SEMUEL B. PANDIE, S.Th</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">Wakil Sekretaris,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. ZIMRAT M. S. KARMANY, M.Th</p>
              </div>
            </div>
          </div>
        );
      case 'WAKIL_KETUA_SEKRETARIS':
        return (
          <div className="text-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="grid grid-cols-2 gap-10 mt-3 text-[9px]">
              <div>
                <p className="font-bold text-slate-800">Wakil Ketua,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. SANEB Y. ENA BLEGUR, S.Th</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">Sekretaris,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. LAY ABDI KARYA WENYI, M.Si</p>
              </div>
            </div>
          </div>
        );
      case 'KETUA_TUNGGAL':
        return (
          <div className="text-center flex flex-col items-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="mt-3 text-[9px] w-48">
              <p className="font-bold text-slate-800">Ketua,</p>
              <div className="h-12 flex items-end justify-center">
                <span className="text-[8px] text-slate-300 italic select-none">[]</span>
              </div>
              <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. SEMUEL B. PANDIE, S.Th</p>
            </div>
          </div>
        );
      case 'SEKRETARIS_TUNGGAL':
        return (
          <div className="text-center flex flex-col items-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="mt-3 text-[9px] w-48">
              <p className="font-bold text-slate-800">Sekretaris,</p>
              <div className="h-12 flex items-end justify-center">
                <span className="text-[8px] text-slate-300 italic select-none">[]</span>
              </div>
              <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. LAY ABDI KARYA WENYI, M.Si</p>
            </div>
          </div>
        );
      case 'BENDAHARA_TUNGGAL':
        return (
          <div className="text-center flex flex-col items-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="mt-3 text-[9px] w-48">
              <p className="font-bold text-slate-800">Bendahara,</p>
              <div className="h-12 flex items-end justify-center">
                <span className="text-[8px] text-slate-300 italic select-none">[]</span>
              </div>
              <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pnt. YEFTA SANAM SE, MM</p>
            </div>
          </div>
        );
      case 'WAKIL':
      default:
        return (
          <div className="text-center">
            <p className="font-bold text-slate-900 uppercase tracking-wider text-[10px]">Majelis Sinode Harian</p>
            <div className="grid grid-cols-2 gap-10 mt-3 text-[9px]">
              <div>
                <p className="font-bold text-slate-800">Wakil Ketua,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. SANEB Y. ENA BLEGUR, S.Th</p>
              </div>
              <div>
                <p className="font-bold text-slate-800">Wakil Sekretaris,</p>
                <div className="h-12 flex items-end justify-center">
                  <span className="text-[8px] text-slate-300 italic select-none">[]</span>
                </div>
                <p className="font-extrabold text-slate-950 mt-1 underline uppercase">Pdt. ZIMRAT M. S. KARMANY, M.Th</p>
              </div>
            </div>
          </div>
        );
    }
  };
  
  // Search & Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [filterSifat, setFilterSifat] = useState<string>('SEMUA');
  const [filterStatus, setFilterStatus] = useState<string>('SEMUA');

  // New Letter Form States
  const [newNoSurat, setNewNoSurat] = useState('');
  const [newPenerima, setNewPenerima] = useState('');
  const [newPerihal, setNewPerihal] = useState('');
  const [newTanggalSurat, setNewTanggalSurat] = useState(new Date().toISOString().split('T')[0]);
  const [newTanggalDikirim, setNewTanggalDikirim] = useState(new Date().toISOString().split('T')[0]);
  const [newSifat, setNewSifat] = useState<SifatSurat>('BIASA');
  const [newRingkasan, setNewRingkasan] = useState('');
  const [newStatus, setNewStatus] = useState<StatusSuratKeluar>('DRAFT');
  const [newTtdType, setNewTtdType] = useState<'WAKIL' | 'UTAMA' | 'KETUA_WAKIL_SEKRETARIS' | 'WAKIL_KETUA_SEKRETARIS' | 'KETUA_TUNGGAL' | 'SEKRETARIS_TUNGGAL' | 'BENDAHARA_TUNGGAL'>('WAKIL');
  const [newAdminPengetikLabel, setNewAdminPengetikLabel] = useState<string>(getDefaultAdminLabel());
  const [newSuratMasukId, setNewSuratMasukId] = useState<string>('');
  
  // File upload simulation state
  const [attachedFile, setAttachedFile] = useState<{name: string, size: string, url?: string} | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drag and drop event handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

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

  // Submit Create
  const handleApplyTemplate = (tmpl: LetterTemplate) => {
    // Generate sequential-looking sequence index
    const sequenceNum = String(suratKeluarList.length + 142).padStart(4, '0');
    let generatedCode = tmpl.code;
    if (generatedCode.includes('[INDEX]')) {
      generatedCode = generatedCode.replace('[INDEX]', sequenceNum);
    } else if (generatedCode.startsWith('....')) {
      generatedCode = generatedCode.replace('....', `${sequenceNum}`);
    }
    setNewNoSurat(generatedCode);
    setNewPenerima(tmpl.penerima);
    setNewPerihal(tmpl.perihal);
    setNewSifat(tmpl.sifat);
    setNewRingkasan(tmpl.ringkasan);
    setNewStatus('DRAFT'); // Default as draft so they can customize
    setNewTtdType(tmpl.ttdDefault || (tmpl.id === 'tmpl-rekomendasi' ? 'UTAMA' : 'WAKIL'));
    const cleanPrefix = tmpl.name.replace(/^\d+[\.\s\-]+/g, '').split(' ')[0].replace(/[^a-zA-Z0-9]/g, '_');
    const shortName = `${cleanPrefix}_${sequenceNum}.pdf`;
    setAttachedFile({ name: shortName, size: '420 KB' });
    setEditingLetter(null);
    setPreviewingTemplate(null);
    setIsCreateModalOpen(true);
    showToast(`Template "${tmpl.name}" siap digunakan! Silakan lengkapi data surat.`);
  };

  const [editingLetter, setEditingLetter] = useState<SuratKeluar | null>(null);

  const handleStartEdit = (letter: SuratKeluar) => {
    setEditingLetter(letter);
    setNewNoSurat(letter.noSurat);
    setNewPenerima(letter.penerima);
    setNewPerihal(letter.perihal);
    setNewTanggalSurat(letter.tanggalSurat);
    setNewTanggalDikirim(letter.tanggalDikirim);
    setNewSifat(letter.sifat);
    setNewRingkasan(letter.ringkasan);
    setNewStatus(letter.status);
    setNewTtdType((letter.ttdType as any) || 'WAKIL');
    setNewAdminPengetikLabel(letter.adminPengetikLabel || getDefaultAdminLabel());
    setNewSuratMasukId(letter.suratMasukId || '');
    if (letter.fileName) {
      setAttachedFile({
        name: letter.fileName,
        size: letter.fileSize || '820 KB',
        url: letter.fileUrl
      });
    } else {
      setAttachedFile(null);
    }
    setIsCreateModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoSurat || !newPenerima || !newPerihal || !newRingkasan) {
      showToast('Mohon lengkapi Nomor Surat, Tujuan Penerima, Perihal, dan Ringkasan.');
      return;
    }

    if (editingLetter) {
      const updatedLetter: SuratKeluar = {
        ...editingLetter,
        noSurat: newNoSurat,
        penerima: newPenerima,
        perihal: newPerihal,
        tanggalSurat: newTanggalSurat,
        tanggalDikirim: newTanggalDikirim,
        sifat: newSifat,
        ringkasan: newRingkasan,
        status: newStatus,
        adminPengetikLabel: newAdminPengetikLabel || editingLetter.adminPengetikLabel,
        suratMasukId: newSuratMasukId || undefined,
        fileName: attachedFile ? attachedFile.name : undefined,
        fileSize: attachedFile ? attachedFile.size : undefined,
        fileUrl: attachedFile ? attachedFile.url : undefined,
        ttdType: newTtdType,
      };

      if (onUpdateSuratKeluar) {
        onUpdateSuratKeluar(updatedLetter);
      }

      if (selectedLetter && selectedLetter.id === editingLetter.id) {
        setSelectedLetter(updatedLetter);
      }

      showToast(`Perubahan Surat Keluar "${updatedLetter.noSurat}" berhasil disimpan secara permanen!`);
    } else {
      const adminLabel = newAdminPengetikLabel || getDefaultAdminLabel() || undefined;
      const newLetter: SuratKeluar = {
        id: `sk-${Date.now()}`,
        noSurat: newNoSurat,
        penerima: newPenerima,
        perihal: newPerihal,
        tanggalSurat: newTanggalSurat,
        tanggalDikirim: newTanggalDikirim,
        sifat: newSifat,
        ringkasan: newRingkasan,
        status: newStatus,
        pembuatId: currentUser.id,
        adminPengetikLabel: adminLabel,
        suratMasukId: newSuratMasukId || undefined,
        fileName: attachedFile ? attachedFile.name : 'arsip_surat_keluar_tertanda.pdf',
        fileSize: attachedFile ? attachedFile.size : '820 KB',
        fileUrl: attachedFile ? attachedFile.url : undefined,
        ttdType: newTtdType,
      };

      onAddSuratKeluar(newLetter);
      showToast(`Surat Keluar baru "${newLetter.noSurat}" berhasil dibuat!`);
      
      triggerAppNotification({
        title: newLetter.status === 'MENUNGGU_PEMERIKSAAN'
          ? 'Surat Keluar Menunggu Pemeriksaan Kepala UPP'
          : 'Surat Keluar Baru Dibuat',
        message: `Surat Keluar No. ${newLetter.noSurat} tujuan "${newLetter.penerima}" perihal "${newLetter.perihal}" dibuat${adminLabel ? ` oleh ${adminLabel}` : ''} (${getStatusMeta(newLetter.status).label}).`,
        type: 'SURAT_KELUAR_BARU',
        linkToTab: 'surat-keluar',
        relatedId: newLetter.id
      });
    }

    // Reset fields
    setNewNoSurat('');
    setNewPenerima('');
    setNewPerihal('');
    setNewRingkasan('');
    setNewSifat('BIASA');
    setNewStatus('DRAFT');
    setNewTtdType('WAKIL');
    setNewAdminPengetikLabel(getDefaultAdminLabel());
    setNewSuratMasukId('');
    setAttachedFile(null);
    setEditingLetter(null);
    setIsCreateModalOpen(false);
  };

  const handleCancelCreate = () => {
    setIsCreateModalOpen(false);
    setEditingLetter(null);
    setNewNoSurat('');
    setNewPenerima('');
    setNewPerihal('');
    setNewRingkasan('');
    setNewSifat('BIASA');
    setNewStatus('DRAFT');
    setNewTtdType('WAKIL');
    setNewAdminPengetikLabel(getDefaultAdminLabel());
    setNewSuratMasukId('');
    setAttachedFile(null);
  };

  // Submit for Kepala UPP Inspection
  const handleAjukanPemeriksaan = (letter: SuratKeluar) => {
    const updated: SuratKeluar = {
      ...letter,
      status: 'MENUNGGU_PEMERIKSAAN',
      adminPengetikLabel: letter.adminPengetikLabel || getDefaultAdminLabel() || 'Admin Pengetik',
    };
    if (onUpdateSuratKeluar) {
      onUpdateSuratKeluar(updated);
    } else {
      onUpdateStatusSuratKeluar(letter.id, 'MENUNGGU_PEMERIKSAAN');
    }
    if (selectedLetter && selectedLetter.id === letter.id) {
      setSelectedLetter(updated);
    }
    triggerAppNotification({
      title: 'Pemeriksaan Surat Keluar — Kepala UPP',
      message: `Surat Keluar No. ${letter.noSurat} (${letter.perihal}) telah selesai diketik${updated.adminPengetikLabel ? ` oleh ${updated.adminPengetikLabel}` : ''} dan siap diperiksa kembali oleh Kepala UPP Umum dan Kerumahtanggaan.`,
      type: 'SURAT_KELUAR_BARU',
      linkToTab: 'surat-keluar',
      relatedId: letter.id
    });
    showToast(`Surat "${letter.noSurat}" diajukan untuk pemeriksaan kembali oleh Kepala UPP.`);
  };

  // Kepala UPP Inspection Decision (Approve or Request Revision)
  const handleOpenInspection = (letter: SuratKeluar) => {
    setInspectingLetter(letter);
    setInspectionNote(letter.catatanPemeriksaanUpp || '');
  };

  const handleSubmitInspection = (decision: 'SELESAI_DIPERIKSA' | 'PERLU_REVISI') => {
    if (!inspectingLetter) return;
    const today = new Date().toISOString().split('T')[0];
    const noteText =
      inspectionNote.trim() ||
      (decision === 'SELESAI_DIPERIKSA'
        ? 'Telah diperiksa kembali dan disetujui oleh Kepala UPP Umum dan Kerumahtanggaan.'
        : 'Mohon diperbaiki redaksi/format surat sebelum diterbitkan.');

    const updated: SuratKeluar = {
      ...inspectingLetter,
      status: decision,
      diperiksaOleh: currentUser.name,
      tanggalDiperiksa: today,
      catatanPemeriksaanUpp: noteText,
    };

    if (onUpdateSuratKeluar) {
      onUpdateSuratKeluar(updated);
    } else {
      onUpdateStatusSuratKeluar(inspectingLetter.id, decision);
    }

    if (selectedLetter && selectedLetter.id === inspectingLetter.id) {
      setSelectedLetter(updated);
    }

    triggerAppNotification({
      title: decision === 'SELESAI_DIPERIKSA'
        ? 'Surat Keluar Selesai Diperiksa Kepala UPP'
        : 'Revisi Surat Keluar dari Kepala UPP',
      message: decision === 'SELESAI_DIPERIKSA'
        ? `Surat Keluar No. ${inspectingLetter.noSurat} telah selesai diperiksa oleh ${currentUser.name} dan siap untuk dikirim/diarsipkan.`
        : `Surat Keluar No. ${inspectingLetter.noSurat} dikembalikan untuk revisi: "${noteText}".`,
      type: 'SURAT_KELUAR_BARU',
      linkToTab: 'surat-keluar',
      relatedId: inspectingLetter.id
    });

    showToast(
      decision === 'SELESAI_DIPERIKSA'
        ? `Surat "${inspectingLetter.noSurat}" selesai diperiksa Kepala UPP dan siap diarsipkan.`
        : `Surat "${inspectingLetter.noSurat}" dikembalikan untuk revisi.`
    );
    setInspectingLetter(null);
    setInspectionNote('');
  };

  // Open Archive Modal
  const handleOpenArchiveModal = (letter: SuratKeluar) => {
    setArchivingLetter(letter);
    const seq = String(suratKeluarList.filter(s => s.status === 'DIARSIPKAN').length + 1).padStart(3, '0');
    setArchiveNoInput(letter.noArsip || `ARSIP/GMIT/${new Date().getFullYear()}/${seq}`);
  };

  // Confirm Archive
  const handleConfirmArchive = (e: React.FormEvent) => {
    e.preventDefault();
    if (!archivingLetter) return;
    const today = new Date().toISOString().split('T')[0];
    const finalNoArsip = archiveNoInput.trim() || `ARSIP/GMIT/${new Date().getFullYear()}/${Date.now().toString().slice(-3)}`;

    const updated: SuratKeluar = {
      ...archivingLetter,
      status: 'DIARSIPKAN',
      noArsip: finalNoArsip,
      tanggalDiarsipkan: today,
      diarsipkanOleh: currentUser.name,
    };

    if (onUpdateSuratKeluar) {
      onUpdateSuratKeluar(updated);
    } else {
      onUpdateStatusSuratKeluar(archivingLetter.id, 'DIARSIPKAN');
    }

    if (selectedLetter && selectedLetter.id === archivingLetter.id) {
      setSelectedLetter(updated);
    }

    triggerAppNotification({
      title: 'Surat Keluar Diarsipkan Resmi',
      message: `Surat Keluar No. ${archivingLetter.noSurat} (${archivingLetter.perihal}) telah selesai diarsipkan dengan nomor arsip ${finalNoArsip}.`,
      type: 'SURAT_KELUAR_BARU',
      linkToTab: 'surat-keluar',
      relatedId: archivingLetter.id
    });

    showToast(`Surat "${archivingLetter.noSurat}" berhasil diarsipkan (${finalNoArsip}).`);
    setArchivingLetter(null);
    setArchiveNoInput('');
  };

  // Handle Mark as Sent
  const handleMarkAsSent = (letterId: string) => {
    const today = new Date().toISOString().split('T')[0];
    onUpdateStatusSuratKeluar(letterId, 'DIKIRIM');
    
    if (selectedLetter && selectedLetter.id === letterId) {
      setSelectedLetter({
        ...selectedLetter,
        status: 'DIKIRIM',
        tanggalDikirim: today
      });
    }
    showToast('Status surat keluar diperbarui menjadi "Terkirim"!');
  };

  // Download fallback summary file when no binary fileUrl was uploaded
  const handleDownloadSummaryFile = (letter: SuratKeluar) => {
    const content = [
      'ARSIP DIGITAL E-SURAT SINODE GMIT',
      '=======================================',
      `Nomor Surat     : ${letter.noSurat}`,
      `Tanggal Surat   : ${letter.tanggalSurat}`,
      `Tujuan Penerima : ${letter.penerima}`,
      `Perihal         : ${letter.perihal}`,
      `Sifat           : ${letter.sifat}`,
      `Status          : ${getStatusMeta(letter.status).label}`,
      letter.adminPengetikLabel ? `Pengetik        : ${letter.adminPengetikLabel}` : null,
      letter.diperiksaOleh ? `Diperiksa Oleh  : ${letter.diperiksaOleh} (${letter.tanggalDiperiksa || '-'})` : null,
      letter.noArsip ? `Nomor Arsip     : ${letter.noArsip} (${letter.tanggalDiarsipkan || '-'})` : null,
      '',
      'Ringkasan / Isi Surat:',
      letter.ringkasan
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (letter.fileName || `Surat_Keluar_${letter.id}`).replace(/\s+/g, '_') + '.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`Ringkasan arsip "${letter.noSurat}" berhasil diunduh.`);
  };

  // Export Filtered letters to CSV
  const handleExportCSV = () => {
    const headers = ['No', 'Nomor Surat', 'Tujuan Penerima', 'Perihal', 'Tanggal Surat', 'Tanggal Dikirim', 'Sifat', 'Pengetik', 'Diperiksa Ka. UPP', 'No Arsip', 'Status'];
    
    const rows = filteredSurat.map((sk, idx) => [
      idx + 1,
      `"${sk.noSurat.replace(/"/g, '""')}"`,
      `"${sk.penerima.replace(/"/g, '""')}"`,
      `"${sk.perihal.replace(/"/g, '""')}"`,
      sk.tanggalSurat,
      sk.status === 'DIKIRIM' || sk.status === 'DIARSIPKAN' ? sk.tanggalDikirim : '-',
      sk.sifat,
      `"${(sk.adminPengetikLabel || '-').replace(/"/g, '""')}"`,
      `"${(sk.diperiksaOleh || '-').replace(/"/g, '""')}"`,
      `"${(sk.noArsip || '-').replace(/"/g, '""')}"`,
      getStatusMeta(sk.status).label
    ]);

    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Rekapan_Surat_Keluar_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter letters based on inputs
  const filteredSurat = suratKeluarList.filter(sk => {
    const matchesSearch = 
      sk.noSurat.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sk.penerima.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sk.perihal.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sk.ringkasan.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesSifat = filterSifat === 'SEMUA' || sk.sifat === filterSifat;
    const matchesStatus = filterStatus === 'SEMUA' || sk.status === filterStatus;

    return matchesSearch && matchesSifat && matchesStatus;
  });

  const totalInFilter = filteredSurat.length;
  const totalDraftOrRevisi = filteredSurat.filter(sk => sk.status === 'DRAFT' || sk.status === 'PERLU_REVISI').length;
  const totalMenungguPeriksa = filteredSurat.filter(sk => sk.status === 'MENUNGGU_PEMERIKSAAN').length;
  const totalSelesaiAtauKirim = filteredSurat.filter(sk => sk.status === 'SELESAI_DIPERIKSA' || sk.status === 'DIKIRIM').length;
  const totalDiarsipkan = filteredSurat.filter(sk => sk.status === 'DIARSIPKAN').length;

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
      
      {/* Header and top buttons */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-5 sm:p-6 border border-blue-100 rounded-2xl shadow-xs">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 bg-gradient-to-br from-blue-600 to-blue-700 text-white rounded-xl shadow-xs shrink-0">
            <Send className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 font-heading">
              Rekapan Surat Keluar
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manajemen draf surat keluar yang akan diterbitkan, pencatatan nomor agenda surat keluar, dan pelacakan status pengiriman berkas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            onClick={handleExportCSV}
            className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-xl hover:bg-blue-50 smooth-transition cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Unduh CSV (.csv)
          </button>
          
          {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
            <button
              onClick={() => {
                const stdTmpl = LETTER_TEMPLATES.find(t => t.id === 'tmpl-gmit-resmi') || LETTER_TEMPLATES[0];
                handleApplyTemplate(stdTmpl);
              }}
              className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 shadow-sm smooth-transition cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Buat Surat Keluar
            </button>
          )}
        </div>
      </div>

      {/* Summary Stat counters */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 bg-white border border-blue-100 p-4 rounded-2xl shadow-xs tabular-nums">
        <div className="text-center sm:border-r border-blue-100">
          <span className="text-[10px] text-blue-700 uppercase font-bold tracking-wider">Terfilter</span>
          <p className="text-xl font-bold text-slate-900 mt-1">{totalInFilter} Surat</p>
        </div>
        <div className="text-center sm:border-r border-blue-100">
          <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Draft / Revisi</span>
          <p className="text-xl font-bold text-slate-700 mt-1">{totalDraftOrRevisi}</p>
        </div>
        <div className="text-center sm:border-r border-blue-100">
          <span className="text-[10px] text-amber-600 uppercase font-bold tracking-wider">Periksa Ka. UPP</span>
          <p className="text-xl font-bold text-amber-700 mt-1">{totalMenungguPeriksa}</p>
        </div>
        <div className="text-center sm:border-r border-blue-100">
          <span className="text-[10px] text-emerald-600 uppercase font-bold tracking-wider">Siap / Terkirim</span>
          <p className="text-xl font-bold text-emerald-700 mt-1">{totalSelesaiAtauKirim}</p>
        </div>
        <div className="text-center col-span-2 sm:col-span-1">
          <span className="text-[10px] text-indigo-600 uppercase font-bold tracking-wider">Diarsipkan</span>
          <p className="text-xl font-bold text-indigo-700 mt-1">{totalDiarsipkan}</p>
        </div>
      </div>

      {/* CATALOG TEMPLATE SURAT SECTION */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 sm:p-5 shadow-xs transition-all">
        <button
          onClick={() => setIsCatalogOpen(!isCatalogOpen)}
          className="w-full flex items-center justify-between font-heading font-bold text-xs text-slate-800 focus:outline-none cursor-pointer"
        >
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-xl">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="text-left">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-slate-900">Katalog Template Surat</span>
                <span className="text-[10px] bg-blue-100 text-blue-800 border border-blue-200 px-2.5 py-0.5 rounded-md font-bold tabular-nums">
                  {LETTER_TEMPLATES.length} Template Berdasarkan Dokumen Resmi MS GMIT
                </span>
              </div>
              <p className="text-[11px] text-slate-500 font-normal mt-0.5">
                Pedoman format surat dinas, SK, tugas, rekomendasi, kredensi, berita acara, dan edaran Majelis Sinode GMIT.
              </p>
            </div>
          </div>
          <span className="text-xs text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1.5 shrink-0 ml-3 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl border border-blue-200 transition-colors">
            {isCatalogOpen ? 'Sembunyikan Katalog ▲' : 'Buka Katalog Template ▼'}
          </span>
        </button>

        {isCatalogOpen && (
          <div className="mt-5 border-t border-blue-100 pt-5 space-y-4 animate-fade-in">
            {/* Category Filter Chips & Search Bar */}
            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
              {/* Category buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 lg:pb-0 scrollbar-thin">
                {(['SEMUA', 'STANDAR', 'KEPUTUSAN', 'TUGAS_WEWENANG', 'REKOMENDASI_KETERANGAN', 'EDARAN_HIMBAUAN', 'KORESPONDENSI'] as TemplateCategory[]).map((cat) => {
                  const count = cat === 'SEMUA' 
                    ? LETTER_TEMPLATES.length 
                    : LETTER_TEMPLATES.filter(t => t.category === cat).length;
                  const labelMap: Record<TemplateCategory, string> = {
                    SEMUA: 'Semua',
                    STANDAR: 'Standar Dinas',
                    KEPUTUSAN: 'Surat Keputusan (SK)',
                    TUGAS_WEWENANG: 'Tugas & Wewenang',
                    REKOMENDASI_KETERANGAN: 'Rekomendasi & Keterangan',
                    EDARAN_HIMBAUAN: 'Edaran & Himbauan',
                    KORESPONDENSI: 'Korespondensi'
                  };
                  const isSelected = catalogCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-3 py-1.5 text-[11px] font-bold rounded-xl transition-all whitespace-nowrap cursor-pointer flex items-center gap-1.5 tabular-nums ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'bg-blue-50/50 text-slate-600 hover:bg-blue-50 hover:text-blue-700 border border-blue-100'
                      }`}
                    >
                      <span>{labelMap[cat]}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Template search input */}
              <div className="relative w-full lg:w-72 shrink-0">
                <input
                  type="text"
                  placeholder="Cari template (nama, kode, hal)..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl pl-8 pr-3 py-2 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-blue-400" />
                {catalogSearch && (
                  <button 
                    onClick={() => setCatalogSearch('')}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 text-xs"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Template Cards Grid */}
            {(() => {
              const filtered = LETTER_TEMPLATES.filter(tmpl => {
                const matchesCat = catalogCategory === 'SEMUA' || tmpl.category === catalogCategory;
                const q = catalogSearch.toLowerCase().trim();
                const matchesSearch = !q ||
                  tmpl.name.toLowerCase().includes(q) ||
                  tmpl.code.toLowerCase().includes(q) ||
                  tmpl.perihal.toLowerCase().includes(q) ||
                  tmpl.penerima.toLowerCase().includes(q) ||
                  tmpl.ringkasan.toLowerCase().includes(q);
                return matchesCat && matchesSearch;
              });

              if (filtered.length === 0) {
                return (
                  <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                    <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-xs font-semibold text-slate-700">Tidak ada template yang cocok</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Coba sesuaikan kata kunci pencarian atau pilih kategori lain.</p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filtered.map((tmpl) => {
                    const categoryColors: Record<TemplateCategory, string> = {
                      SEMUA: 'bg-slate-100 text-slate-700 border-slate-200',
                      STANDAR: 'bg-blue-50 text-blue-700 border-blue-200',
                      KEPUTUSAN: 'bg-purple-50 text-purple-700 border-purple-200',
                      TUGAS_WEWENANG: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      REKOMENDASI_KETERANGAN: 'bg-cyan-50 text-cyan-700 border-cyan-200',
                      EDARAN_HIMBAUAN: 'bg-amber-50 text-amber-700 border-amber-200',
                      KORESPONDENSI: 'bg-slate-100 text-slate-700 border-slate-200'
                    };

                    const categoryNames: Record<TemplateCategory, string> = {
                      SEMUA: 'Umum',
                      STANDAR: 'Standar Dinas',
                      KEPUTUSAN: 'Surat Keputusan (SK)',
                      TUGAS_WEWENANG: 'Tugas & Wewenang',
                      REKOMENDASI_KETERANGAN: 'Rekomendasi & Keterangan',
                      EDARAN_HIMBAUAN: 'Edaran & Himbauan',
                      KORESPONDENSI: 'Korespondensi'
                    };

                    return (
                      <div 
                        key={tmpl.id} 
                        className={`border rounded-2xl p-4 transition-all flex flex-col justify-between space-y-3.5 bg-white hover:shadow-md hover:border-blue-300 ${
                          tmpl.isStandard 
                            ? 'border-blue-300 ring-2 ring-blue-100/70 bg-gradient-to-br from-blue-50/35 to-white' 
                            : 'border-blue-100'
                        }`}
                      >
                        <div className="space-y-2.5">
                          {/* Card top badges */}
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className={`text-[9px] font-bold border px-2 py-0.5 rounded-md uppercase tracking-wider ${categoryColors[tmpl.category]}`}>
                                {categoryNames[tmpl.category]}
                              </span>
                              {tmpl.isStandard && (
                                <span className="text-[9px] font-black bg-blue-600 text-white px-2 py-0.5 rounded-md uppercase tracking-wider shadow-3xs flex items-center gap-1">
                                  ★ Standar Resmi GMIT
                                </span>
                              )}
                            </div>
                            <span className={`text-[9px] uppercase font-extrabold border px-2 py-0.5 rounded-md ${getSifatColor(tmpl.sifat)}`}>
                              {tmpl.sifat}
                            </span>
                          </div>

                          {/* Template Title & Code */}
                          <div>
                            <h3 className="font-heading font-black text-xs text-slate-900 leading-snug">
                              {tmpl.name}
                            </h3>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[10px] font-mono font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                {tmpl.code.replace('[INDEX]', 'XXXX')}
                              </span>
                            </div>
                          </div>

                          {/* Penerima & Perihal summary */}
                          <div className="bg-blue-50/40 p-2.5 rounded-xl border border-blue-100 text-[11px] space-y-1">
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Tujuan Penerima:</span>
                              <span className="font-semibold text-slate-800 line-clamp-1">{tmpl.penerima}</span>
                            </div>
                            <div>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block">Perihal:</span>
                              <span className="font-semibold text-slate-700 line-clamp-1">{tmpl.perihal}</span>
                            </div>
                          </div>

                          {/* Ringkasan excerpt */}
                          <p className="text-[10px] text-slate-500 line-clamp-2 italic leading-relaxed">
                            "{tmpl.ringkasan.replace(/\n+/g, ' ')}"
                          </p>

                          {/* Tips box */}
                          <div className="text-[10px] text-blue-900 bg-blue-50/70 border border-blue-100 p-2.5 rounded-xl font-medium flex items-start gap-1.5">
                            <span className="shrink-0 text-xs">💡</span>
                            <span className="leading-snug"><strong>Panduan:</strong> {tmpl.placeholderTips}</span>
                          </div>
                        </div>

                        {/* Action buttons: Pratinjau Format & Gunakan Template */}
                        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-blue-50">
                          <button
                            type="button"
                            onClick={() => setPreviewingTemplate(tmpl)}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl transition-all cursor-pointer"
                            title="Lihat Pratinjau Lembaran Resmi GMIT"
                          >
                            <Eye className="h-3.5 w-3.5" /> Pratinjau Format
                          </button>
                          
                          <button
                            type="button"
                            onClick={() => handleApplyTemplate(tmpl)}
                            className="flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
                          >
                            <FileEdit className="h-3.5 w-3.5" /> Gunakan Template
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* Advanced Filtering & Search */}
      <div className="bg-white border border-blue-100 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-4 items-end">
        {/* Search */}
        <div className="flex-1 w-full space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5 text-blue-600" /> Cari Kata Kunci
          </label>
          <div className="relative">
            <input
              type="text"
              placeholder="Cari nomor surat, penerima, perihal..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs border border-blue-100 rounded-xl pl-9 pr-4 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
            />
            <Search className="absolute left-3 top-3 h-3.5 w-3.5 text-blue-400" />
          </div>
        </div>

        {/* Sifat filter */}
        <div className="w-full md:w-48 space-y-1.5">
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

        {/* Status filter */}
        <div className="w-full md:w-56 space-y-1.5">
          <label className="text-xs font-semibold text-blue-900 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Status Alur Surat
          </label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="w-full text-xs border border-blue-100 rounded-xl px-3 py-2.5 bg-blue-50/40 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 font-medium"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="DRAFT">Draft / Pengetikan Admin</option>
            <option value="MENUNGGU_PEMERIKSAAN">Menunggu Pemeriksaan Ka. UPP</option>
            <option value="PERLU_REVISI">Perlu Revisi Admin</option>
            <option value="SELESAI_DIPERIKSA">Selesai Diperiksa Ka. UPP</option>
            <option value="DIKIRIM">Terkirim / Dirilis</option>
            <option value="DIARSIPKAN">Diarsipkan</option>
          </select>
        </div>
      </div>

      {/* Main Outgoing Letters List */}
      {filteredSurat.length === 0 ? (
        <div className="bg-white border border-blue-100 rounded-2xl py-12 text-center text-slate-500">
          <Send className="h-10 w-10 text-blue-200 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-700">Tidak ada Surat Keluar</p>
          <p className="text-xs text-slate-400 mt-1">Coba sesuaikan kata kunci pencarian atau filter Anda.</p>
        </div>
      ) : (
        <div className="bg-white border border-blue-100 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-blue-50/70 border-b border-blue-100 text-[11px] font-bold text-blue-900 uppercase tracking-wider">
                  <th className="py-3 px-4">Tujuan Penerima & No Surat</th>
                  <th className="py-3 px-4">Perihal / Ringkasan</th>
                  <th className="py-3 px-4">Sifat & Tanggal</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-blue-50 text-xs">
                {filteredSurat.map((sk) => {
                  const creator = users ? users.find(u => u.id === sk.pembuatId) : null;
                  const linkedSm = sk.suratMasukId ? suratMasukList.find(sm => sm.id === sk.suratMasukId) : null;
                  const statusMeta = getStatusMeta(sk.status);
                  return (
                    <tr key={sk.id} className="hover:bg-blue-50/40 transition-colors">
                      {/* Column 1: Penerima & No */}
                      <td className="py-3.5 px-4 max-w-[240px]">
                        <div className="flex items-start gap-2.5">
                          <div className="p-2 bg-blue-50 text-blue-600 border border-blue-100 rounded-lg shrink-0 mt-0.5">
                            <UserCheck className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="font-semibold text-slate-800 block line-clamp-2">{sk.penerima}</span>
                            <span className="text-[10px] text-slate-500 font-mono mt-1 block truncate">{sk.noSurat}</span>
                            {sk.noArsip && (
                              <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded mt-1">
                                <Archive className="h-2.5 w-2.5" /> {sk.noArsip}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Column 2: Perihal */}
                      <td className="py-3.5 px-4 max-w-[330px]">
                        <div className="space-y-1.5">
                          <span className="font-bold text-slate-800 block line-clamp-2">{sk.perihal}</span>
                          <span className="text-[10px] text-slate-500 block line-clamp-1 italic">{sk.ringkasan}</span>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {sk.adminPengetikLabel && (
                              <span className="inline-flex items-center gap-1 text-[9px] text-blue-800 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md font-bold">
                                Pengetik: {getAdminPengetikDisplayName(sk.adminPengetikLabel)}
                              </span>
                            )}
                            {creator && !sk.adminPengetikLabel && (
                              <span className="inline-flex items-center gap-1 text-[9px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-semibold">
                                Pelaksana: {creator.name.split(',')[0]}
                              </span>
                            )}
                            {linkedSm && (
                              <span className="inline-flex items-center gap-1 text-[9px] text-sky-800 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-md font-semibold">
                                <Link2 className="h-2.5 w-2.5" /> {linkedSm.noAgenda || linkedSm.noSurat}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Column 3: Sifat & Tanggal */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1.5">
                          <span className={`inline-block text-[9px] font-extrabold border px-2 py-0.5 rounded-md ${getSifatColor(sk.sifat)}`}>
                            {sk.sifat}
                          </span>
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 tabular-nums">
                            <Calendar className="h-3.5 w-3.5 text-blue-400" /> {sk.tanggalSurat}
                          </div>
                        </div>
                      </td>

                      {/* Column 4: Status */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-block text-[10px] font-bold px-2.5 py-1 rounded-md ${statusMeta.badgeClass}`}>
                          {statusMeta.shortLabel}
                        </span>
                      </td>

                      {/* Column 5: Action */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center flex-wrap gap-1.5">
                          {(sk.status === 'DRAFT' || sk.status === 'PERLU_REVISI') && (
                            <button
                              type="button"
                              onClick={() => handleAjukanPemeriksaan(sk)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 rounded-lg smooth-transition cursor-pointer"
                              title="Ajukan pemeriksaan kembali oleh Kepala UPP"
                            >
                              <ClipboardCheck className="h-3.5 w-3.5" /> Ajukan Periksa
                            </button>
                          )}
                          {sk.status === 'MENUNGGU_PEMERIKSAAN' && canInspectAsKepalaUpp && (
                            <button
                              type="button"
                              onClick={() => handleOpenInspection(sk)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg smooth-transition cursor-pointer shadow-3xs"
                              title="Periksa kembali surat keluar (Kepala UPP)"
                            >
                              <ShieldCheck className="h-3.5 w-3.5" /> Periksa
                            </button>
                          )}
                          {(sk.status === 'SELESAI_DIPERIKSA' || sk.status === 'DIKIRIM') && (
                            <button
                              type="button"
                              onClick={() => handleOpenArchiveModal(sk)}
                              className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-bold bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-lg smooth-transition cursor-pointer"
                              title="Arsipkan surat keluar yang telah selesai diperiksa"
                            >
                              <Archive className="h-3.5 w-3.5" /> Arsipkan
                            </button>
                          )}
                          <button
                            onClick={() => {
                              setSelectedLetter(sk);
                              setActiveDetailTab('detail');
                            }}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 rounded-lg smooth-transition cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" /> Detail
                          </button>
                          <button
                            onClick={() => {
                              setSelectedLetter(sk);
                              setActiveDetailTab('preview');
                            }}
                            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-blue-50 hover:bg-blue-100 border border-blue-200 text-blue-700 rounded-lg smooth-transition cursor-pointer"
                            title="Pratinjau Cetak Surat Resmi Kop GMIT"
                          >
                            <FileText className="h-3.5 w-3.5" /> Cetak
                          </button>
                           {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
                            <>
                              <button
                                onClick={() => handleStartEdit(sk)}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-700 rounded-lg smooth-transition cursor-pointer"
                                title="Ubah / Edit surat keluar"
                              >
                                <FileEdit className="h-3.5 w-3.5" /> Ubah
                              </button>
                              <button
                                onClick={() => setLetterToDelete(sk)}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 rounded-lg smooth-transition cursor-pointer"
                                title="Hapus surat keluar"
                              >
                                <Trash2 className="h-3.5 w-3.5" /> Hapus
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

      {/* MODAL 1: CREATE OUTGOING LETTER */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl border border-blue-100 overflow-hidden shadow-2xl my-8">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white border-b border-blue-800/30">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <Send className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <h3 className="font-heading font-bold text-white text-base">
                  {editingLetter ? 'Ubah / Edit Surat Keluar' : 'Buat Surat Keluar Baru'}
                </h3>
              </div>
              <button 
                onClick={handleCancelCreate}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {/* Quick Template Picker inside Modal */}
              <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-blue-900 uppercase font-extrabold tracking-wider flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-blue-600" /> Muat Template Resmi MS GMIT (Klik untuk isi otomatis)
                  </span>
                  <span className="text-[10px] text-blue-700 font-bold bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-md tabular-nums">
                    {LETTER_TEMPLATES.length} Template
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 max-h-40 overflow-y-auto p-1 border border-slate-200/60 rounded-lg bg-white/80 scrollbar-thin">
                  {LETTER_TEMPLATES.map((tmpl) => (
                    <button
                      key={tmpl.id}
                      type="button"
                      onClick={() => {
                        const sequenceNum = String(suratKeluarList.length + 142).padStart(4, '0');
                        let code = tmpl.code;
                        if (code.includes('[INDEX]')) {
                          code = code.replace('[INDEX]', sequenceNum);
                        } else if (code.startsWith('....')) {
                          code = code.replace('....', `${sequenceNum}`);
                        }
                        setNewNoSurat(code);
                        setNewPenerima(tmpl.penerima);
                        setNewPerihal(tmpl.perihal);
                        setNewSifat(tmpl.sifat);
                        setNewRingkasan(tmpl.ringkasan);
                        setNewStatus('DRAFT');
                        setNewTtdType(tmpl.ttdDefault || 'WAKIL');
                        const cleanPrefix = tmpl.name.replace(/^\d+[\.\s\-]+/g, '').split(' ')[0].replace(/[^a-zA-Z0-9]/g, '_');
                        const shortName = `${cleanPrefix}_${sequenceNum}.pdf`;
                        setAttachedFile({ name: shortName, size: '420 KB' });
                      }}
                      className="text-left p-2 rounded-lg border border-blue-100 bg-white hover:bg-blue-50/70 hover:border-blue-300 transition-all cursor-pointer group shadow-3xs flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <p className="text-[10px] font-bold text-slate-800 truncate group-hover:text-blue-700">{tmpl.name}</p>
                          <span className="text-[8px] font-bold px-1 py-0.2 rounded uppercase shrink-0 bg-blue-50 text-blue-700">
                            {tmpl.category.split('_')[0]}
                          </span>
                        </div>
                        <span className="text-[8px] text-slate-400 font-mono block truncate mt-0.5">{tmpl.code.replace('[INDEX]', 'XXXX')}</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Nomor Surat <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: 045/012/UMUM-ASET/2026"
                    value={newNoSurat}
                    onChange={(e) => setNewNoSurat(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tujuan Penerima <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Ke"
                    value={newPenerima}
                    onChange={(e) => setNewPenerima(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Perihal / Judul Surat Keluar <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Permohonan Sertifikasi Hak Pakai Atas Tanah Kantor"
                  value={newPerihal}
                  onChange={(e) => setNewPerihal(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tanggal Pembuatan</label>
                  <input
                    type="date"
                    required
                    value={newTanggalSurat}
                    onChange={(e) => setNewTanggalSurat(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Rencana Pengiriman</label>
                  <input
                    type="date"
                    required
                    value={newTanggalDikirim}
                    onChange={(e) => setNewTanggalDikirim(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Kategori Sifat Surat</label>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Status Alur Surat</label>
                  <select
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value as StatusSuratKeluar)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="DRAFT">Draft / Pengetikan Admin</option>
                    <option value="MENUNGGU_PEMERIKSAAN">Ajukan Pemeriksaan Kepala UPP</option>
                    <option value="PERLU_REVISI">Perlu Revisi Admin</option>
                    <option value="SELESAI_DIPERIKSA">Selesai Diperiksa Kepala UPP</option>
                    <option value="DIKIRIM">Terkirim / Dirilis</option>
                    <option value="DIARSIPKAN">Diarsipkan</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 flex items-center gap-1">
                    <span>Penandatangan Surat (Pimpinan)</span>
                  </label>
                  <select
                    value={newTtdType}
                    onChange={(e) => setNewTtdType(e.target.value as any)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="WAKIL">Wakil Ketua & Wakil Sekretaris (Standard)</option>
                    <option value="UTAMA">Ketua & Sekretaris Majelis Sinode</option>
                    <option value="KETUA_WAKIL_SEKRETARIS">Ketua & Wakil Sekretaris</option>
                    <option value="WAKIL_KETUA_SEKRETARIS">Wakil Ketua & Sekretaris</option>
                    <option value="KETUA_TUNGGAL">Pdt. Semuel B. Pandie, S.Th (Ketua)</option>
                    <option value="SEKRETARIS_TUNGGAL">Pdt. Lay Abdi Karya Wenyi, M.Si (Sekretaris)</option>
                    <option value="BENDAHARA_TUNGGAL">Pnt. Yefta Sanam SE, MM (Bendahara)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Petugas Pengetik (Admin 1 / 2 / 3)</label>
                  <select
                    value={newAdminPengetikLabel}
                    onChange={(e) => setNewAdminPengetikLabel(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">-- Sesuai Akun Pembuat --</option>
                    <option value="Admin 1">Admin 1 — {ADMIN_PENGETIK_NAMES['Admin 1']}</option>
                    <option value="Admin 2">Admin 2 — {ADMIN_PENGETIK_NAMES['Admin 2']}</option>
                    <option value="Admin 3">Admin 3 — {ADMIN_PENGETIK_NAMES['Admin 3']}</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Tautkan Surat Masuk / Disposisi Asal</label>
                  <select
                    value={newSuratMasukId}
                    onChange={(e) => setNewSuratMasukId(e.target.value)}
                    className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-white font-medium focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                  >
                    <option value="">-- Tidak Ditautkan --</option>
                    {suratMasukList.map(sm => (
                      <option key={sm.id} value={sm.id}>
                        {(sm.noAgenda || sm.noSurat)} — {sm.perihal.slice(0, 45)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Isi Ringkas / Deskripsi Dokumen <span className="text-red-500">*</span></label>
                <textarea
                  required
                  rows={3}
                  placeholder="Ketik ringkasan pokok draf surat keluar di sini..."
                  value={newRingkasan}
                  onChange={(e) => setNewRingkasan(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              {/* File Attachment Drag & Drop Simulation */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Unggah Berkas Final Tertandatangani (Scan PDF)</label>
                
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
                    accept=".pdf,.png,.jpg,.jpeg,.docx"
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
                      <p className="text-xs font-semibold text-slate-600">Seret & lepas dokumen di sini, atau <span className="text-blue-600 hover:underline">pilih file</span></p>
                      <p className="text-[10px] text-slate-400">PDF atau Word hingga 10MB (Akan diarsip secara digital)</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-blue-100">
                <button
                  type="button"
                  onClick={handleCancelCreate}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 rounded-xl hover:bg-slate-200 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 rounded-xl hover:bg-blue-700 cursor-pointer shadow-xs"
                >
                  {editingLetter ? 'Simpan Perubahan' : 'Simpan Surat Keluar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DETAIL SURAT KELUAR */}
      {selectedLetter && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className={`bg-white rounded-2xl w-full ${activeDetailTab === 'preview' ? 'max-w-4xl' : 'max-w-lg'} border border-blue-100 overflow-hidden shadow-2xl my-8 transition-all duration-300`}>
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white border-b border-blue-800/30">
              <div>
                <span className={`inline-block text-[9px] font-bold border px-2 py-0.5 rounded-md mb-1 ${getSifatColor(selectedLetter.sifat)}`}>
                  Sifat: {selectedLetter.sifat}
                </span>
                <h3 className="font-heading font-bold text-white text-base">Detail Surat Keluar</h3>
              </div>
              <button 
                onClick={() => setSelectedLetter(null)}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Tab Swapper Header */}
            <div className="flex border-b border-blue-100 bg-blue-50/40">
              <button
                onClick={() => setActiveDetailTab('detail')}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all ${
                  activeDetailTab === 'detail'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-blue-800 hover:bg-blue-50/50'
                }`}
              >
                Informasi & Log Surat
              </button>
              <button
                onClick={() => setActiveDetailTab('preview')}
                className={`flex-1 py-3 text-xs font-bold border-b-2 transition-all flex items-center justify-center gap-1.5 ${
                  activeDetailTab === 'preview'
                    ? 'border-blue-600 text-blue-700 bg-white'
                    : 'border-transparent text-slate-500 hover:text-blue-800 hover:bg-blue-50/50'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                📄 Pratinjau Kertas Kop Surat Resmi
              </button>
            </div>

            {activeDetailTab === 'detail' ? (
              <div className="p-6 space-y-4">
                {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
                  <div className="flex items-center justify-between bg-amber-50/60 border border-amber-200/80 p-3 rounded-xl mb-2">
                    <div>
                      <span className="text-[10px] text-amber-800 font-extrabold uppercase tracking-wide block">Pengelolaan Surat</span>
                      <p className="text-xs text-amber-900 font-medium">Ubah rincian, nomor, penerima, atau berkas surat ini</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const letter = selectedLetter;
                        setSelectedLetter(null);
                        handleStartEdit(letter);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-amber-800 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-all cursor-pointer shrink-0"
                      title="Ubah data surat keluar"
                    >
                      <FileEdit className="h-3.5 w-3.5" /> Ubah Data
                    </button>
                  </div>
                )}
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Penerima Tujuan</span>
                  <div className="text-xs font-bold text-slate-800">{selectedLetter.penerima}</div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Perihal Surat</span>
                  <div className="text-xs font-semibold text-slate-800 leading-relaxed">{selectedLetter.perihal}</div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Nomor Surat</span>
                    <div className="text-xs font-mono font-semibold text-slate-700 bg-slate-50 p-2 rounded-lg truncate">
                      {selectedLetter.noSurat}
                    </div>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Status Alur Surat</span>
                    <div className="mt-1">
                      <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full ${getStatusMeta(selectedLetter.status).badgeClass}`}>
                        {getStatusMeta(selectedLetter.status).label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Linked Surat Masuk Info */}
                {selectedLetter.suratMasukId && (() => {
                  const linkedSm = suratMasukList.find(sm => sm.id === selectedLetter.suratMasukId);
                  if (!linkedSm) return null;
                  return (
                    <div className="p-3 bg-sky-50/70 border border-sky-200 rounded-xl text-xs space-y-1">
                      <span className="text-[10px] text-sky-800 font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                        <Link2 className="h-3.5 w-3.5" /> Tindak Lanjut Dari Surat Masuk & Disposisi
                      </span>
                      <p className="font-bold text-slate-800">{linkedSm.perihal}</p>
                      <p className="text-[11px] text-slate-600">
                        Agenda: <span className="font-mono font-semibold">{linkedSm.noAgenda || linkedSm.noSurat}</span> · Asal: {linkedSm.asalSurat}
                      </p>
                    </div>
                  );
                })()}

                {/* Pengetik, Pemeriksaan Ka. UPP, dan Pengarsipan Info */}
                {(selectedLetter.adminPengetikLabel || selectedLetter.pembuatId) && (
                  <div className="space-y-1 bg-blue-50/40 border border-blue-100 p-3.5 rounded-xl">
                    <span className="text-[10px] text-blue-800 font-bold uppercase tracking-wide block mb-1">Petugas Pengetik (Penunjukan Kepala UPP)</span>
                    <div className="flex items-start gap-2 text-xs">
                      <UserCheck className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold text-slate-800">
                          {getAdminPengetikDisplayName(
                            selectedLetter.adminPengetikLabel,
                            users?.find(u => u.id === selectedLetter.pembuatId)?.name
                          )}
                        </div>
                        {users?.find(u => u.id === selectedLetter.pembuatId) && (
                          <div className="text-[10px] text-slate-500">
                            {users.find(u => u.id === selectedLetter.pembuatId)?.name} ({users.find(u => u.id === selectedLetter.pembuatId)?.title})
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {selectedLetter.diperiksaOleh && (
                  <div className="p-3.5 bg-amber-50/60 border border-amber-200 rounded-xl text-xs space-y-1">
                    <span className="text-[10px] text-amber-800 font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                      <ShieldCheck className="h-3.5 w-3.5" /> Hasil Pemeriksaan Kepala UPP Umum dan Kerumahtanggaan
                    </span>
                    <p className="font-bold text-slate-800">Diperiksa oleh: {selectedLetter.diperiksaOleh} ({selectedLetter.tanggalDiperiksa || '-'})</p>
                    {selectedLetter.catatanPemeriksaanUpp && (
                      <p className="text-[11px] text-slate-700 italic">"{selectedLetter.catatanPemeriksaanUpp}"</p>
                    )}
                  </div>
                )}

                {selectedLetter.noArsip && (
                  <div className="p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-xl text-xs space-y-1">
                    <span className="text-[10px] text-indigo-800 font-extrabold uppercase tracking-wide flex items-center gap-1.5">
                      <Archive className="h-3.5 w-3.5" /> Data Pengarsipan Surat
                    </span>
                    <p className="font-mono font-bold text-indigo-950">No. Arsip: {selectedLetter.noArsip}</p>
                    <p className="text-[11px] text-slate-600">
                      Diarsipkan tanggal {selectedLetter.tanggalDiarsipkan || '-'} oleh {selectedLetter.diarsipkanOleh || 'Arsiparis'}
                    </p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4 text-xs tabular-nums">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Tanggal Surat</span>
                    <span className="text-slate-700 font-medium">{selectedLetter.tanggalSurat}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold uppercase block">Tanggal Kirim / Rilis</span>
                    <span className="text-slate-700 font-medium">
                      {(selectedLetter.status === 'DIKIRIM' || selectedLetter.status === 'DIARSIPKAN') ? selectedLetter.tanggalDikirim : 'Belum dirilis'}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide">Ringkasan Deskripsi</span>
                  <div className="text-xs text-slate-600 bg-slate-50 p-3 rounded-lg leading-relaxed max-h-32 overflow-y-auto">
                    {selectedLetter.ringkasan}
                  </div>
                </div>

                {selectedLetter.fileName && (
                  <div className="p-3 bg-blue-50/60 border border-blue-200 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="h-5 w-5 text-blue-600 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-800 truncate">{selectedLetter.fileName}</p>
                        <p className="text-[10px] text-slate-500">{selectedLetter.fileSize || '850 KB'}</p>
                      </div>
                    </div>
                    {selectedLetter.fileUrl ? (
                      <div className="flex items-center gap-1">
                        <a
                          href={selectedLetter.fileUrl}
                          download={selectedLetter.fileName}
                          className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100/60 rounded-lg shrink-0 cursor-pointer"
                          title="Unduh berkas lampiran"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleDownloadSummaryFile(selectedLetter)}
                        className="p-2 text-blue-600 hover:text-blue-800 hover:bg-blue-100/60 rounded-lg shrink-0 cursor-pointer"
                        title="Unduh ringkasan arsip surat"
                      >
                        <Download className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}

                {/* WORKFLOW ACTION PANEL A: Draft / Perlu Revisi -> Ajukan Pemeriksaan Kepala UPP */}
                {(selectedLetter.status === 'DRAFT' || selectedLetter.status === 'PERLU_REVISI') && (
                  <div className="bg-amber-50/60 p-3.5 rounded-xl border border-amber-200 space-y-2.5">
                    <p className="text-xs text-amber-900 font-medium">
                      {selectedLetter.status === 'PERLU_REVISI'
                        ? 'Surat ini dikembalikan Kepala UPP untuk revisi. Setelah selesai diperbaiki, ajukan kembali untuk diperiksa.'
                        : 'Surat keluar telah diketik sebagai draf. Ajukan kepada Kepala UPP Umum dan Kerumahtanggaan untuk diperiksa kembali.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAjukanPemeriksaan(selectedLetter)}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="h-4 w-4" /> Ajukan Pemeriksaan Kepala UPP
                    </button>
                  </div>
                )}

                {/* WORKFLOW ACTION PANEL B: Menunggu Pemeriksaan -> Kepala UPP Periksa Kembali */}
                {selectedLetter.status === 'MENUNGGU_PEMERIKSAAN' && canInspectAsKepalaUpp && (
                  <div className="bg-blue-50/70 p-3.5 rounded-xl border border-blue-200 space-y-2.5">
                    <p className="text-xs text-blue-900 font-semibold">
                      Pemeriksaan Kembali oleh Kepala UPP Umum dan Kerumahtanggaan
                    </p>
                    <p className="text-[11px] text-slate-600">
                      Tinjau ketikan surat keluar ini. Setelah selesai diperiksa, surat siap diterbitkan dan diarsipkan.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenInspection(selectedLetter)}
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" /> Periksa Kembali (Kepala UPP)
                    </button>
                  </div>
                )}

                {/* WORKFLOW ACTION PANEL C: Selesai Diperiksa / Dikirim -> Kirim & Arsipkan */}
                {(selectedLetter.status === 'SELESAI_DIPERIKSA' || selectedLetter.status === 'DIKIRIM') && (
                  <div className="bg-indigo-50/70 p-3.5 rounded-xl border border-indigo-200 space-y-2.5">
                    <p className="text-xs text-indigo-950 font-semibold">
                      {selectedLetter.status === 'SELESAI_DIPERIKSA'
                        ? 'Surat telah selesai diperiksa oleh Kepala UPP Umum dan Kerumahtanggaan. Langkah akhir: kirim dan/atau arsipkan surat ini.'
                        : 'Surat telah terkirim/dirilis. Silakan arsipkan ke buku arsip resmi Sinode GMIT.'}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      {selectedLetter.status === 'SELESAI_DIPERIKSA' && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsSent(selectedLetter.id)}
                          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                        >
                          <Send className="h-3.5 w-3.5" /> Tandai Terkirim
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleOpenArchiveModal(selectedLetter)}
                        className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                      >
                        <Archive className="h-3.5 w-3.5" /> Arsipkan Surat
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* PREVIEW TAB CONTENT - REAL-TIME PAPERSHEET MOCKUP */
              <div className="p-6 bg-slate-100 overflow-y-auto max-h-[70vh] space-y-4">
                {/* Visual Options Toolbar */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-blue-100 shadow-xs sticky top-0 z-10">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide">Kop Warna:</span>
                      <button
                        type="button"
                        onClick={() => setPrintColored(true)}
                        className={`px-2.5 py-1 text-[10px] font-bold rounded-lg transition-all border cursor-pointer ${
                          printColored 
                            ? 'bg-[#FF00FF] border-pink-600 text-white shadow-2xs font-black' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Warna (#FF00FF)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPrintColored(false)}
                        className={`px-2 py-1 text-[10px] font-bold rounded-lg transition-all border cursor-pointer ${
                          !printColored 
                            ? 'bg-slate-800 border-slate-800 text-white shadow-2xs' 
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        Grayscale
                      </button>
                    </div>

                    <div className="flex items-center gap-2 w-full sm:w-auto">
                      <span className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wide shrink-0">Tanda Tangan:</span>
                      <select
                        value={selectedLetter.ttdType || 'WAKIL'}
                        onChange={(e) => {
                          setSelectedLetter({
                            ...selectedLetter,
                            ttdType: e.target.value as any
                          });
                        }}
                        className="text-[10px] font-bold border border-blue-200 rounded-lg px-2 py-1 bg-white focus:outline-hidden text-slate-700 focus:ring-2 focus:ring-blue-500/20 flex-1 sm:flex-initial"
                      >
                        <option value="WAKIL">Wakil Ketua & Wakil Sekretaris</option>
                        <option value="UTAMA">Ketua & Sekretaris Majelis Sinode</option>
                        <option value="KETUA_TUNGGAL">Pdt. Semuel B. Pandie, S.Th (Ketua)</option>
                        <option value="SEKRETARIS_TUNGGAL">Pdt. Lay Abdi Karya Wenyi, M.Si (Sekretaris)</option>
                        <option value="BENDAHARA_TUNGGAL">Pnt. Yefta Sanam SE, MM (Bendahara)</option>
                      </select>
                    </div>
                  </div>
                  
                  <button
                    type="button"
                    onClick={() => {
                      const printContent = document.getElementById('gmit-print-sheet');
                      if (!printContent) return;
                      
                      const printWindow = window.open('', '_blank');
                      if (printWindow) {
                        const logoSvg = document.getElementById('gmit-logo-svg-wrapper')?.innerHTML || '';
                        printWindow.document.write(`
                          <html>
                            <head>
                              <title>Cetak Surat Keluar GMIT - ${selectedLetter.noSurat}</title>
                              <script src="https://cdn.tailwindcss.com"></script>
                              <style>
                                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
                                body {
                                  font-family: 'Inter', sans-serif;
                                  padding: 40px;
                                  -webkit-print-color-adjust: exact;
                                  print-color-adjust: exact;
                                }
                                @media print {
                                  body { padding: 0; }
                                  .no-print { display: none; }
                                }
                              </style>
                            </head>
                            <body class="bg-white">
                              <div class="max-w-[750px] mx-auto text-xs">
                                ${printContent.outerHTML}
                              </div>
                              <script>
                                window.onload = function() {
                                  setTimeout(function() {
                                    window.print();
                                    window.close();
                                  }, 600);
                                };
                              </script>
                            </body>
                          </html>
                        `);
                        printWindow.document.close();
                      } else {
                        showToast('Gagal membuka jendela cetak. Pastikan pop-up diperbolehkan di browser Anda.');
                      }
                    }}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all active:scale-95 cursor-pointer shrink-0"
                  >
                    <Download className="h-4 w-4" /> Cetak Lembaran Resmi (PDF)
                  </button>
                </div>

                {/* A4 Paper replica container rendered via OfficialLetterSheet */}
                <OfficialLetterSheet
                  letter={{
                    noSurat: selectedLetter.noSurat,
                    penerima: selectedLetter.penerima,
                    perihal: selectedLetter.perihal,
                    tanggalSurat: selectedLetter.tanggalSurat,
                    ringkasan: selectedLetter.ringkasan,
                    sifat: selectedLetter.sifat,
                    ttdType: selectedLetter.ttdType,
                  }}
                  printColored={printColored}
                  containerId="gmit-print-sheet"
                />
              </div>
            )}

             <div className="flex items-center justify-between px-6 py-4 bg-blue-50/40 border-t border-blue-100">
              <div>
                {(currentUser.role === 'ADMIN' || currentUser.role === 'STAF' || currentUser.role === 'PIMPINAN') && (
                  <button
                    onClick={() => {
                      const letter = selectedLetter;
                      setSelectedLetter(null);
                      handleStartEdit(letter);
                    }}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-xl transition-all cursor-pointer"
                    title="Ubah data surat keluar ini"
                  >
                    <FileEdit className="h-4 w-4" /> Ubah Data Surat
                  </button>
                )}
              </div>
              <button
                onClick={() => setSelectedLetter(null)}
                className="px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-xl hover:bg-blue-50 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PRATINJAU FORMAT TEMPLATE RESMI GMIT */}
      {previewingTemplate && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-4xl border border-blue-100 overflow-hidden shadow-2xl my-6 flex flex-col max-h-[90vh] animate-fade-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-3.5 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white border-b border-blue-800/30">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-white/15 text-sky-200 rounded-xl">
                  <Sparkles className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm text-white flex items-center gap-2 flex-wrap">
                    <span>Pratinjau Format Template Surat Keluar Resmi</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 bg-white/15 text-sky-100 border border-white/20 rounded-md font-bold">
                      {previewingTemplate.code.replace('[INDEX]', '0142')}
                    </span>
                  </h3>
                  <p className="text-[11px] text-blue-200 font-medium">
                    {previewingTemplate.name}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setPreviewingTemplate(null)}
                className="p-1.5 text-blue-100 hover:text-white rounded-lg hover:bg-white/15 cursor-pointer transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Toolbar options */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-2.5 bg-blue-50/60 border-b border-blue-100">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Kop Warna:</span>
                <button
                  type="button"
                  onClick={() => setTemplatePreviewColored(true)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                    templatePreviewColored 
                      ? 'bg-[#FF00FF] border-pink-600 text-white font-black' 
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Warna (#FF00FF)
                </button>
                <button
                  type="button"
                  onClick={() => setTemplatePreviewColored(false)}
                  className={`px-2.5 py-1 text-[10px] font-bold rounded-lg border transition-all cursor-pointer ${
                    !templatePreviewColored 
                      ? 'bg-slate-800 border-slate-800 text-white font-bold' 
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Grayscale
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-600 font-semibold bg-white border border-blue-100 px-3 py-1 rounded-lg">
                  Kategori: <strong className="text-blue-900">{previewingTemplate.category}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyTemplate(previewingTemplate)}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs cursor-pointer transition-all active:scale-95"
                >
                  <FileEdit className="h-3.5 w-3.5" /> Gunakan Template Ini Sekarang
                </button>
              </div>
            </div>

            {/* Scrollable A4 Sheet */}
            <div className="p-6 bg-slate-200/50 overflow-y-auto flex-1">
              <OfficialLetterSheet
                letter={{
                  noSurat: previewingTemplate.code.replace('[INDEX]', '0142'),
                  penerima: previewingTemplate.penerima,
                  perihal: previewingTemplate.perihal,
                  tanggalSurat: new Date().toISOString().split('T')[0],
                  ringkasan: previewingTemplate.ringkasan,
                  sifat: previewingTemplate.sifat,
                  ttdType: previewingTemplate.ttdDefault,
                  formatType: previewingTemplate.formatType
                }}
                printColored={templatePreviewColored}
                containerId="gmit-template-preview-sheet"
              />
            </div>

            {/* Footer notes & action */}
            <div className="flex items-center justify-between px-6 py-3 bg-blue-50/40 border-t border-blue-100 text-xs">
              <div className="text-[11px] text-slate-600 max-w-lg">
                💡 <strong>Panduan Pengisian:</strong> {previewingTemplate.placeholderTips}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPreviewingTemplate(null)}
                  className="px-4 py-2 text-xs font-semibold text-blue-700 bg-white border border-blue-200 rounded-xl hover:bg-blue-50 cursor-pointer"
                >
                  Tutup
                </button>
                <button
                  onClick={() => handleApplyTemplate(previewingTemplate)}
                  className="px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <FileEdit className="h-3.5 w-3.5" /> Gunakan Template Ini
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: DELETE CONFIRMATION */}
      {letterToDelete && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-md border border-blue-100 overflow-hidden shadow-2xl my-8 animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 bg-rose-50 border-b border-rose-100">
              <div className="flex items-center gap-2 text-rose-700">
                <Trash2 className="h-5 w-5" />
                <h3 className="font-heading font-bold text-base">Konfirmasi Hapus Surat Keluar</h3>
              </div>
              <button 
                onClick={() => setLetterToDelete(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg animate-fade-in"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Apakah Anda yakin ingin menghapus data surat keluar berikut secara permanen? Perubahan ini akan langsung disimpan dan tidak dapat dibatalkan.
              </p>

              <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-xl text-xs space-y-2">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Nomor Surat</span>
                  <span className="font-semibold text-slate-800 font-mono">{letterToDelete.noSurat}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold block uppercase">Penerima</span>
                  <span className="font-semibold text-slate-800">{letterToDelete.penerima}</span>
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
                  if (onDeleteSuratKeluar) {
                    const deletedNo = letterToDelete.noSurat;
                    onDeleteSuratKeluar(letterToDelete.id);
                    showToast(`Data Surat Keluar No. "${deletedNo}" berhasil dihapus secara permanen!`);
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

      {/* MODAL 4: PEMERIKSAAN KEMBALI KEPALA UPP */}
      {inspectingLetter && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg border border-blue-100 overflow-hidden shadow-2xl my-8 animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <ShieldCheck className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm">Pemeriksaan Kembali Surat Keluar</h3>
                  <p className="text-[11px] text-blue-200">Kepala UPP Umum dan Kerumahtanggaan</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingLetter(null)}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 text-xs space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Nomor Surat</span>
                  <span className="font-mono font-bold text-blue-800">{inspectingLetter.noSurat}</span>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block">Perihal</span>
                  <span className="font-bold text-slate-800">{inspectingLetter.perihal}</span>
                </div>
                {inspectingLetter.adminPengetikLabel && (
                  <div className="text-[11px] text-slate-600">
                    Diketik oleh: <strong>{getAdminPengetikDisplayName(inspectingLetter.adminPengetikLabel)}</strong>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Catatan Pemeriksaan Kepala UPP</label>
                <textarea
                  rows={3}
                  placeholder="Tuliskan catatan pemeriksaan, verifikasi redaksi, atau instruksi perbaikan..."
                  value={inspectionNote}
                  onChange={(e) => setInspectionNote(e.target.value)}
                  className="w-full text-xs border border-blue-100 rounded-xl p-3 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => handleSubmitInspection('PERLU_REVISI')}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl cursor-pointer transition"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Kembalikan Revisi
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitInspection('SELESAI_DIPERIKSA')}
                  className="flex-1 flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs cursor-pointer transition"
                >
                  <CheckCircle className="h-3.5 w-3.5" /> Selesai Diperiksa & Setujui
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: PENGARSIPAN SURAT SELESAI DIPERIKSA */}
      {archivingLetter && (
        <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-md border border-blue-100 overflow-hidden shadow-2xl my-8 animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white">
              <div className="flex items-center gap-2.5">
                <div className="p-1.5 bg-white/15 rounded-lg">
                  <Archive className="h-4.5 w-4.5 text-sky-200" />
                </div>
                <div>
                  <h3 className="font-heading font-bold text-sm">Arsipkan Surat Keluar</h3>
                  <p className="text-[11px] text-blue-200">Tahap akhir surat selesai diperiksa Kepala UPP</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setArchivingLetter(null)}
                className="p-1.5 text-blue-100 hover:text-white hover:bg-white/15 rounded-lg cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form onSubmit={handleConfirmArchive} className="p-6 space-y-4">
              <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 text-xs space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Surat Keluar</span>
                <p className="font-mono font-bold text-blue-800">{archivingLetter.noSurat}</p>
                <p className="font-semibold text-slate-800">{archivingLetter.perihal}</p>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Nomor Arsip Resmi <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  value={archiveNoInput}
                  onChange={(e) => setArchiveNoInput(e.target.value)}
                  placeholder="Contoh: ARSIP/GMIT/2026/001"
                  className="w-full text-xs font-mono border border-blue-100 rounded-xl p-2.5 bg-blue-50/30 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-blue-100">
                <button
                  type="button"
                  onClick={() => setArchivingLetter(null)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs cursor-pointer flex items-center gap-1.5"
                >
                  <Archive className="h-3.5 w-3.5" /> Simpan ke Arsip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING PERMANENT SAVE TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0B2249] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-blue-700/60 flex items-center gap-3 animate-slide-up">
          <CheckCircle className="h-5 w-5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-blue-50">{toastMessage}</span>
          <button onClick={() => setToastMessage(null)} className="p-1 hover:bg-blue-800/60 rounded-lg text-blue-300 hover:text-white cursor-pointer ml-2">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

    </div>
  );
}
