export type UserRole = 'ADMIN' | 'PIMPINAN' | 'STAF';

export type WorkflowActorRole =
  | 'ARSIPARIS'
  | 'KETUA'
  | 'WAKIL_KETUA'
  | 'SEKRETARIS'
  | 'WAKIL_SEKRETARIS'
  | 'BENDAHARA'
  | 'KEPALA_UPP'
  | 'ADMIN_1'
  | 'ADMIN_2'
  | 'ADMIN_3'
  | 'UMUM';

export interface User {
  id: string;
  name: string;
  username?: string;
  role: UserRole;
  workflowRole?: WorkflowActorRole;
  title: string; // e.g., "Wakil Sekretaris Sinode GMIT", "Kepala UPP Umum dan Kerumahtanggaan"
  avatar?: string;
  nip?: string;
  password?: string;
  status?: 'AKTIF' | 'NON_AKTIF';
}

export interface UserNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'DISPOSISI_BARU' | 'DISPOSISI_DEADLINE' | 'SURAT_MASUK_BARU' | 'SURAT_KELUAR_BARU' | 'PENGINGAT_MANUAL';
  timestamp: string;
  isRead: boolean;
  linkToTab?: string;
  relatedId?: string;
}

export interface ManualReminder {
  id: string;
  userId: string;
  suratId?: string;
  suratNo?: string;
  suratPerihal?: string;
  note: string;
  reminderDate: string;
  reminderTime?: string;
  createdAt: string;
  isTriggered: boolean;
}

export interface MenuPermission {
  menuId: string;
  label: string;
  description: string;
  roles: UserRole[];
}

export type SifatSurat = 'SANGAT_RAHASIA' | 'RAHASIA' | 'PENTING' | 'BIASA';

export type StatusSuratKeluar =
  | 'DRAFT'
  | 'MENUNGGU_PEMERIKSAAN'
  | 'PERLU_REVISI'
  | 'SELESAI_DIPERIKSA'
  | 'DIKIRIM'
  | 'DIARSIPKAN';

export type StatusTindakLanjut = 'BELUM_DIPROSES' | 'DIBACA' | 'SEDANG_DIPROSES' | 'SELESAI';

export type IncomingWorkflowStage =
  | 'DITERIMA_ARSIPARIS'
  | 'DIARAHKAN_KE_PIMPINAN'
  | 'DISPOSISI_DIISI_PIMPINAN'
  | 'DIKEMBALIKAN_KE_KEPALA_UPP'
  | 'DITUNJUK_ADMIN_SURAT_KELUAR'
  | 'MENUNGGU_PEMERIKSAAN_UPP'
  | 'SELESAI_DIPERIKSA_UPP'
  | 'DIARSIPKAN';

export const MSH_LEADERSHIP_POSITIONS = [
  'Ketua Sinode GMIT',
  'Wakil Ketua Sinode GMIT',
  'Sekretaris Sinode GMIT',
  'Wakil Sekretaris Sinode GMIT',
  'Bendahara Sinode GMIT',
] as const;

export interface WorkflowLogEntry {
  stage: IncomingWorkflowStage;
  label: string;
  actor: string;
  timestamp: string;
  note?: string;
}

export interface IncomingWorkflowData {
  stage: IncomingWorkflowStage;
  diterimaOlehName?: string;
  tanggalDiterimaArsiparis?: string;
  sepengetahuanWakilSekretaris?: boolean;
  sepengetahuanKepalaUpp?: boolean;
  formDisposisiDisertakan?: boolean;
  pimpinanTujuan?: string[];
  diarahkanOleh?: string;
  diarahkanAt?: string;
  isiDisposisiPimpinan?: string;
  diisiOlehPimpinan?: string;
  tanggalIsiDisposisi?: string;
  dikembalikanKeKepalaUppAt?: string;
  catatanKepalaUpp?: string;
  adminPengetikId?: string;
  adminPengetikLabel?: string; // Admin 1 | Admin 2 | Admin 3
  suratKeluarId?: string;
  noArsip?: string;
  tanggalDiarsipkan?: string;
  diarsipkanOleh?: string;
  history?: WorkflowLogEntry[];
}

export interface Disposisi {
  id: string;
  suratMasukId: string;
  tanggalDisposisi: string;
  pengirimId: string; // ID Pimpinan / Wakil Sekretaris yang memberikan/mengarahkan disposisi
  penerimaId: string; // ID Pimpinan tujuan atau Staf pelaksana
  tujuanPimpinan?: string[]; // Jabatan pimpinan MS GMIT yang diarahkan
  instruksi: string; // Isi Form Disposisi
  formDiisiOlehPimpinan?: boolean; // false saat baru diarahkan ke pimpinan dan form belum diisi
  diisiOleh?: string; // Nama/jabatan pejabat yang mengisi Form Disposisi
  tanggalDiisiPimpinan?: string; // Tanggal pengisian Form Disposisi
  batasWaktu: string; // Batas akhir tindak lanjut (YYYY-MM-DD)
  status: StatusTindakLanjut;
  catatanTindakLanjut?: string; // Feedback dari staf / Kepala UPP setelah memproses
  tanggalSelesai?: string;
  dikembalikanKeKepalaUpp?: boolean;
  tanggalDikembalikanUpp?: string;
  adminPengetikId?: string;
  adminPengetikLabel?: string;
}

export interface SuratMasuk {
  id: string;
  noAgenda?: string; // Nomor Agenda di Buku Surat Masuk
  noSurat: string;
  asalSurat: string;
  penerima?: string; // Penerima / Ditujukan Kepada (e.g., Wakil Sekretaris Sinode GMIT)
  perihal: string;
  tanggalSurat: string;
  tanggalDiterima: string;
  sifat: SifatSurat;
  ringkasan: string;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  disposisi?: Disposisi[]; // Riwayat disposisi untuk surat ini
  allowedRecipients?: string[]; // Pilihan penerima rahasia: ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara']
  workflow?: IncomingWorkflowData;
}

export interface SuratKeluar {
  id: string;
  noSurat: string;
  penerima: string;
  perihal: string;
  tanggalSurat: string;
  tanggalDikirim: string;
  sifat: SifatSurat;
  ringkasan: string;
  status: StatusSuratKeluar;
  fileUrl?: string;
  fileName?: string;
  fileSize?: string;
  pembuatId?: string;
  adminPengetikLabel?: string; // Admin 1, Admin 2, Admin 3
  suratMasukId?: string; // Tautan ke Surat Masuk / Disposisi asal
  disposisiId?: string;
  diperiksaOleh?: string; // Kepala UPP Umum dan Kerumahtanggaan
  tanggalDiperiksa?: string;
  catatanPemeriksaanUpp?: string;
  noArsip?: string;
  tanggalDiarsipkan?: string;
  diarsipkanOleh?: string;
  ttdType?: 'WAKIL' | 'UTAMA' | 'KETUA_WAKIL_SEKRETARIS' | 'WAKIL_KETUA_SEKRETARIS' | 'KETUA_TUNGGAL' | 'SEKRETARIS_TUNGGAL' | 'BENDAHARA_TUNGGAL' | 'CUSTOM_DUA';
  customPimpinan1Id?: string;
  customPimpinan2Id?: string;
}

export interface StaffMemo {
  id: string;
  senderId: string;
  senderName: string;
  senderTitle: string;
  recipientId: string;
  recipientName: string;
  title: string;
  message: string;
  priority: 'BIASA' | 'PENTING' | 'URGENT';
  timestamp: string;
  isReadBy?: string[];
}

export const STAFF_LIST: User[] = [
  { id: 'u1', name: 'Pdt. Edward Syistha Dethan, M.Th.', username: 'edward', role: 'ADMIN', workflowRole: 'UMUM', title: 'Administrator Utama E-Surat Sinode GMIT', nip: '197801012002121001', password: 'password123', status: 'AKTIF' },
  { id: 'u_ketua', name: 'Pdt. Semuel B. Pandie, S.Th.', username: 'ketua', role: 'PIMPINAN', workflowRole: 'KETUA', title: 'Ketua Sinode GMIT', nip: '197504122001011001', password: 'password123', status: 'AKTIF' },
  { id: 'u_waket', name: 'Pdt. Saneb Y. Ena Blegur, S.Th.', username: 'wakilketua', role: 'PIMPINAN', workflowRole: 'WAKIL_KETUA', title: 'Wakil Ketua Sinode GMIT', nip: '197708212003021002', password: 'password123', status: 'AKTIF' },
  { id: 'u2', name: 'Pdt. Lay Abdi Karya Wenyi, M.Si.', username: 'yusuf', role: 'PIMPINAN', workflowRole: 'SEKRETARIS', title: 'Sekretaris Sinode GMIT', nip: '198003152005011002', password: 'password123', status: 'AKTIF' },
  { id: 'u_wasek', name: 'Pdt. Zimrat M. S. Karmany, M.Th.', username: 'wakilsekretaris', role: 'PIMPINAN', workflowRole: 'WAKIL_SEKRETARIS', title: 'Wakil Sekretaris Sinode GMIT', nip: '198109102006041003', password: 'password123', status: 'AKTIF' },
  { id: 'u_bendahara', name: 'Pnt. Yefta Sanam, S.E., M.M.', username: 'bendahara', role: 'PIMPINAN', workflowRole: 'BENDAHARA', title: 'Bendahara Sinode GMIT', nip: '197911052004031004', password: 'password123', status: 'AKTIF' },
  { id: 'u4', name: 'Indah Lestari, S.E.', username: 'indah', role: 'ADMIN', workflowRole: 'KEPALA_UPP', title: 'Kepala UPP Umum dan Kerumahtanggaan', nip: '198807242014022004', password: 'password123', status: 'AKTIF' }
];

export function getWorkflowRoleForPosition(pos: string): WorkflowActorRole | undefined {
  const lower = pos.trim().toLowerCase();
  if (lower.includes('wakil ketua')) return 'WAKIL_KETUA';
  if (lower.includes('ketua')) return 'KETUA';
  if (lower.includes('wakil sekretaris')) return 'WAKIL_SEKRETARIS';
  if (lower.includes('sekretaris')) return 'SEKRETARIS';
  if (lower.includes('bendahara')) return 'BENDAHARA';
  return undefined;
}

export function resolveLeaderUserByPosition(pos: string, users: User[] = STAFF_LIST): User | undefined {
  const wfRole = getWorkflowRoleForPosition(pos);
  const lowerPos = pos.trim().toLowerCase();
  return (
    (wfRole ? users.find(u => u.workflowRole === wfRole && (u.status || 'AKTIF') === 'AKTIF') : undefined) ||
    users.find(u => u.title.trim().toLowerCase() === lowerPos && (u.status || 'AKTIF') === 'AKTIF') ||
    (wfRole ? users.find(u => u.workflowRole === wfRole) : undefined) ||
    users.find(u => u.title.trim().toLowerCase() === lowerPos)
  );
}

export function isDisposisiTargetedToUser(disp: Disposisi, user: User): boolean {
  if (disp.penerimaId === user.id) return true;
  if (disp.tujuanPimpinan && disp.tujuanPimpinan.length > 0) {
    return disp.tujuanPimpinan.some(pos => {
      const wfRole = getWorkflowRoleForPosition(pos);
      if (wfRole && user.workflowRole === wfRole) return true;
      return user.title.trim().toLowerCase() === pos.trim().toLowerCase();
    });
  }
  return false;
}

export function isDisposisiFormFilled(disp: Disposisi): boolean {
  if (disp.formDiisiOlehPimpinan === false) return false;
  return Boolean(disp.instruksi && disp.instruksi.trim().length > 0);
}

export type AdminPengetikSlot = 'Admin 1' | 'Admin 2' | 'Admin 3';

export const ADMIN_PENGETIK_NAMES: Record<AdminPengetikSlot, string> = {
  'Admin 1': 'Ibu.Maria Marliana PniEl Warruw',
  'Admin 2': 'Sdri. Astin N. Saekoko',
  'Admin 3': 'Ibu. Yesiana Buifena',
};

export function getAdminPengetikDisplayName(label?: string, fallbackName?: string): string {
  if (label && label in ADMIN_PENGETIK_NAMES) {
    return `${label} (${ADMIN_PENGETIK_NAMES[label as AdminPengetikSlot]})`;
  }
  return fallbackName || label || 'Admin Pengetik';
}

