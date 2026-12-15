import { SuratMasuk, SuratKeluar, Disposisi, MenuPermission } from './types';

// Let's seed initial dispositions
const initialDisposisi1: Disposisi = {
  id: 'd1',
  suratMasukId: 'sm1',
  tanggalDisposisi: '2026-07-02',
  pengirimId: 'u_wasek', // Wakil Sekretaris Sinode GMIT
  penerimaId: 'u4',
  tujuanPimpinan: ['Wakil Sekretaris Sinode GMIT', 'Sekretaris Sinode GMIT'],
  instruksi: 'Siapkan surat balasan konfirmasi kehadiran tim Sinode GMIT dan koordinasikan perlengkapan sidang.',
  batasWaktu: '2026-07-10',
  status: 'SEDANG_DIPROSES',
  catatanTindakLanjut: 'Disposisi telah dikembalikan ke Kepala UPP Umum & Kerumahtanggaan dan ditugaskan ke Admin 1 untuk pengetikan surat keluar.',
  dikembalikanKeKepalaUpp: true,
  tanggalDikembalikanUpp: '2026-07-02',
  adminPengetikLabel: 'Admin 1',
};

const initialDisposisi2: Disposisi = {
  id: 'd2',
  suratMasukId: 'sm4',
  tanggalDisposisi: '2026-07-05',
  pengirimId: 'u_wasek',
  penerimaId: 'u_bendahara',
  tujuanPimpinan: ['Ketua Sinode GMIT', 'Bendahara Sinode GMIT'],
  instruksi: 'Mohon telaah laporan aset klasis dan lakukan rekonsiliasi data inventaris Sinode GMIT.',
  batasWaktu: '2026-07-15',
  status: 'BELUM_DIPROSES',
};

const initialDisposisi3: Disposisi = {
  id: 'd3',
  suratMasukId: 'sm3',
  tanggalDisposisi: '2026-07-01',
  pengirimId: 'u_ketua',
  penerimaId: 'u4',
  tujuanPimpinan: ['Ketua Sinode GMIT', 'Sekretaris Sinode GMIT'],
  instruksi: 'Terbitkan surat rekomendasi dan edarkan ke jemaat/klasis terkait sebelum batas waktu.',
  batasWaktu: '2026-07-08',
  status: 'SELESAI',
  catatanTindakLanjut: 'Surat keluar diketik oleh Admin 2, diperiksa kembali oleh Kepala UPP Umum dan Kerumahtanggaan, dan telah diarsipkan.',
  tanggalSelesai: '2026-07-06',
  dikembalikanKeKepalaUpp: true,
  tanggalDikembalikanUpp: '2026-07-02',
  adminPengetikLabel: 'Admin 2',
};

export const INITIAL_SURAT_MASUK: SuratMasuk[] = [
  {
    id: 'sm1',
    noAgenda: '001/BSM-GMIT/2026',
    noSurat: '005/321/KLASIS-KPG/VI/2026',
    asalSurat: 'Majelis Klasis Kota Kupang',
    penerima: 'Wakil Sekretaris Sinode GMIT',
    perihal: 'Undangan Rapat Koordinasi Pelayanan & Sinergitas Data Jemaat 2026',
    tanggalSurat: '2026-06-28',
    tanggalDiterima: '2026-07-01',
    sifat: 'PENTING',
    ringkasan: 'Undangan rapat tatap muka koordinasi sinergitas pelayanan klasis dan pelaporan data jemaat tingkat sinode di Kupang.',
    fileName: 'Undangan_Rakor_Klasis_Kupang_2026.pdf',
    fileSize: '1.2 MB',
    disposisi: [initialDisposisi1],
    workflow: {
      stage: 'MENUNGGU_PEMERIKSAAN_UPP',
      diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
      tanggalDiterimaArsiparis: '2026-07-01',
      sepengetahuanWakilSekretaris: true,
      sepengetahuanKepalaUpp: true,
      formDisposisiDisertakan: true,
      pimpinanTujuan: ['Wakil Sekretaris Sinode GMIT', 'Sekretaris Sinode GMIT'],
      diarahkanOleh: 'Pdt. Zimrat M. S. Karmany, M.Th. (Wakil Sekretaris Sinode GMIT)',
      diarahkanAt: '2026-07-01',
      isiDisposisiPimpinan: 'Siapkan surat balasan konfirmasi kehadiran tim Sinode GMIT dan koordinasikan perlengkapan sidang.',
      diisiOlehPimpinan: 'Pdt. Lay Abdi Karya Wenyi, M.Si. (Sekretaris Sinode GMIT)',
      tanggalIsiDisposisi: '2026-07-02',
      dikembalikanKeKepalaUppAt: '2026-07-02',
      adminPengetikLabel: 'Admin 1',
      suratKeluarId: 'sk3',
      history: [
        { stage: 'DITERIMA_ARSIPARIS', label: 'Diterima Arsiparis & Diagendakan di Buku Surat Masuk', actor: 'Arsiparis (Sepengetahuan Wasek & Ka. UPP)', timestamp: '2026-07-01' },
        { stage: 'DIARAHKAN_KE_PIMPINAN', label: 'Diarahkan ke Pimpinan Majelis Sinode GMIT', actor: 'Wakil Sekretaris Sinode GMIT', timestamp: '2026-07-01', note: 'Tujuan: Wakil Sekretaris & Sekretaris Sinode GMIT' },
        { stage: 'DISPOSISI_DIISI_PIMPINAN', label: 'Form Disposisi Diisi oleh Pimpinan', actor: 'Sekretaris Sinode GMIT', timestamp: '2026-07-02', note: 'Siapkan surat balasan konfirmasi kehadiran tim Sinode GMIT.' },
        { stage: 'DIKEMBALIKAN_KE_KEPALA_UPP', label: 'Disposisi Dikembalikan ke Kepala UPP Umum & Kerumahtanggaan', actor: 'Sekretariat Pimpinan', timestamp: '2026-07-02' },
        { stage: 'DITUNJUK_ADMIN_SURAT_KELUAR', label: 'Menunjuk Admin 1 untuk Mengetik Surat Keluar', actor: 'Kepala UPP Umum dan Kerumahtanggaan', timestamp: '2026-07-02' },
        { stage: 'MENUNGGU_PEMERIKSAAN_UPP', label: 'Surat Keluar Diajukan untuk Diperiksa Kembali Kepala UPP', actor: 'Admin 1', timestamp: '2026-07-03' }
      ]
    }
  },
  {
    id: 'sm2',
    noAgenda: '002/BSM-GMIT/2026',
    noSurat: '110/PGI-WIL/VII/2026',
    asalSurat: 'Persekutuan Gereja-Gereja di Indonesia (PGI)',
    penerima: 'Wakil Sekretaris Sinode GMIT',
    perihal: 'Permohonan Delegasi Konsultasi Teologi & Tata Kelola Administrasi Gereja',
    tanggalSurat: '2026-07-03',
    tanggalDiterima: '2026-07-05',
    sifat: 'BIASA',
    ringkasan: 'Surat permohonan pengutusan delegasi Majelis Sinode GMIT pada kegiatan konsultasi nasional tata kelola gereja.',
    fileName: 'Surat_PGI_Konsultasi_Nasional.pdf',
    fileSize: '2.1 MB',
    disposisi: [],
    workflow: {
      stage: 'DITERIMA_ARSIPARIS',
      diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
      tanggalDiterimaArsiparis: '2026-07-05',
      sepengetahuanWakilSekretaris: true,
      sepengetahuanKepalaUpp: true,
      formDisposisiDisertakan: true,
      history: [
        { stage: 'DITERIMA_ARSIPARIS', label: 'Diterima Arsiparis, Diagendakan di Buku Surat Masuk & Disertakan Form Disposisi ke Wakil Sekretaris Sinode GMIT', actor: 'Arsiparis (Sepengetahuan Wasek & Ka. UPP)', timestamp: '2026-07-05' }
      ]
    }
  },
  {
    id: 'sm3',
    noAgenda: '003/BSM-GMIT/2026',
    noSurat: '800/145/MK-ATS/VI/2026',
    asalSurat: 'Majelis Klasis Alor Tengah Selatan',
    penerima: 'Wakil Sekretaris Sinode GMIT',
    perihal: 'Permohonan Surat Rekomendasi Studi Lanjut Pendeta GMIT Tahun 2026',
    tanggalSurat: '2026-06-25',
    tanggalDiterima: '2026-06-29',
    sifat: 'BIASA',
    ringkasan: 'Pengajuan rekomendasi Majelis Sinode GMIT untuk studi lanjut jenjang magister teologi di STFT INTIM Makassar.',
    fileName: 'Permohonan_Rekomendasi_Studi_Klasis_ATS.pdf',
    fileSize: '1.8 MB',
    disposisi: [initialDisposisi3],
    workflow: {
      stage: 'DIARSIPKAN',
      diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
      tanggalDiterimaArsiparis: '2026-06-29',
      sepengetahuanWakilSekretaris: true,
      sepengetahuanKepalaUpp: true,
      formDisposisiDisertakan: true,
      pimpinanTujuan: ['Ketua Sinode GMIT', 'Sekretaris Sinode GMIT'],
      diarahkanOleh: 'Pdt. Zimrat M. S. Karmany, M.Th. (Wakil Sekretaris Sinode GMIT)',
      diarahkanAt: '2026-06-29',
      isiDisposisiPimpinan: 'Terbitkan surat rekomendasi dan edarkan ke jemaat/klasis terkait sebelum batas waktu.',
      diisiOlehPimpinan: 'Pdt. Semuel B. Pandie, S.Th. (Ketua Sinode GMIT)',
      tanggalIsiDisposisi: '2026-07-01',
      dikembalikanKeKepalaUppAt: '2026-07-02',
      adminPengetikLabel: 'Admin 2',
      suratKeluarId: 'sk1',
      noArsip: 'ARSIP/GMIT/2026/001',
      tanggalDiarsipkan: '2026-07-06',
      diarsipkanOleh: 'Arsiparis & Kepala UPP Umum dan Kerumahtanggaan',
      history: [
        { stage: 'DITERIMA_ARSIPARIS', label: 'Diterima Arsiparis & Diagendakan di Buku Surat Masuk', actor: 'Arsiparis', timestamp: '2026-06-29' },
        { stage: 'DIARAHKAN_KE_PIMPINAN', label: 'Diarahkan ke Ketua & Sekretaris Sinode GMIT', actor: 'Wakil Sekretaris Sinode GMIT', timestamp: '2026-06-29' },
        { stage: 'DISPOSISI_DIISI_PIMPINAN', label: 'Form Disposisi Diisi oleh Ketua Sinode GMIT', actor: 'Ketua Sinode GMIT', timestamp: '2026-07-01' },
        { stage: 'DIKEMBALIKAN_KE_KEPALA_UPP', label: 'Dikembalikan ke Kepala UPP Umum dan Kerumahtanggaan', actor: 'Sekretariat', timestamp: '2026-07-02' },
        { stage: 'DITUNJUK_ADMIN_SURAT_KELUAR', label: 'Menunjuk Admin 2 Mengetik Surat Keluar', actor: 'Kepala UPP Umum dan Kerumahtanggaan', timestamp: '2026-07-02' },
        { stage: 'SELESAI_DIPERIKSA_UPP', label: 'Surat Keluar Selesai Diperiksa Kembali Kepala UPP', actor: 'Kepala UPP Umum dan Kerumahtanggaan', timestamp: '2026-07-05' },
        { stage: 'DIARSIPKAN', label: 'Selesai Diperiksa & Diarsipkan (No. Arsip: ARSIP/GMIT/2026/001)', actor: 'Arsiparis', timestamp: '2026-07-06' }
      ]
    }
  },
  {
    id: 'sm4',
    noAgenda: '004/BSM-GMIT/2026',
    noSurat: '090/512/UPP-KEU/VII/2026',
    asalSurat: 'Badan Pertimbangan & Pengawasan Pelayanan Sinode GMIT',
    penerima: 'Wakil Sekretaris Sinode GMIT',
    perihal: 'Laporan Audit & Rekonsiliasi Aset Gedung Kantor Majelis Sinode Semester I',
    tanggalSurat: '2026-07-01',
    tanggalDiterima: '2026-07-04',
    sifat: 'RAHASIA',
    ringkasan: 'Laporan hasil pemeriksaan aset bergerak dan tidak bergerak di lingkungan kantor Majelis Sinode GMIT semester I.',
    fileName: 'Laporan_Rekonsiliasi_Aset_GMIT_S1.pdf',
    fileSize: '850 KB',
    disposisi: [initialDisposisi2],
    allowedRecipients: ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Wakil Sekretaris', 'Bendahara'],
    workflow: {
      stage: 'DISPOSISI_DIISI_PIMPINAN',
      diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
      tanggalDiterimaArsiparis: '2026-07-04',
      sepengetahuanWakilSekretaris: true,
      sepengetahuanKepalaUpp: true,
      formDisposisiDisertakan: true,
      pimpinanTujuan: ['Ketua Sinode GMIT', 'Bendahara Sinode GMIT'],
      diarahkanOleh: 'Pdt. Zimrat M. S. Karmany, M.Th. (Wakil Sekretaris Sinode GMIT)',
      diarahkanAt: '2026-07-04',
      isiDisposisiPimpinan: 'Mohon telaah laporan aset klasis dan lakukan rekonsiliasi data inventaris Sinode GMIT.',
      diisiOlehPimpinan: 'Pnt. Yefta Sanam, S.E., M.M. (Bendahara Sinode GMIT)',
      tanggalIsiDisposisi: '2026-07-05',
      history: [
        { stage: 'DITERIMA_ARSIPARIS', label: 'Diterima Arsiparis & Diagendakan di Buku Surat Masuk', actor: 'Arsiparis', timestamp: '2026-07-04' },
        { stage: 'DIARAHKAN_KE_PIMPINAN', label: 'Diarahkan ke Ketua & Bendahara Sinode GMIT', actor: 'Wakil Sekretaris Sinode GMIT', timestamp: '2026-07-04' },
        { stage: 'DISPOSISI_DIISI_PIMPINAN', label: 'Form Disposisi Diisi', actor: 'Bendahara Sinode GMIT', timestamp: '2026-07-05' }
      ]
    }
  },
  {
    id: 'sm5',
    noAgenda: '005/BSM-GMIT/2026',
    noSurat: '411.2/094/PEMPROV-NTT/VII/2026',
    asalSurat: 'Pemerintah Provinsi Nusa Tenggara Timur',
    penerima: 'Wakil Sekretaris Sinode GMIT',
    perihal: 'Undangan Forum Lintas Agama & Kerja Sama Sosial Kemasyarakatan 2026',
    tanggalSurat: '2026-07-05',
    tanggalDiterima: '2026-07-07',
    sifat: 'PENTING',
    ringkasan: 'Undangan resmi untuk pimpinan Majelis Sinode GMIT menghadiri forum koordinasi lintas agama di Kupang.',
    fileName: 'Undangan_Forum_Lintas_Agama_2026.pdf',
    fileSize: '410 KB',
    disposisi: [],
    workflow: {
      stage: 'DITERIMA_ARSIPARIS',
      diterimaOlehName: 'Arsiparis Kantor Sinode GMIT',
      tanggalDiterimaArsiparis: '2026-07-07',
      sepengetahuanWakilSekretaris: true,
      sepengetahuanKepalaUpp: true,
      formDisposisiDisertakan: true,
      history: [
        { stage: 'DITERIMA_ARSIPARIS', label: 'Diterima Arsiparis, Diagendakan di Buku Surat Masuk & Disertakan Form Disposisi ke Wakil Sekretaris Sinode GMIT', actor: 'Arsiparis', timestamp: '2026-07-07' }
      ]
    }
  },
];

export const INITIAL_SURAT_KELUAR: SuratKeluar[] = [
  {
    id: 'sk1',
    noSurat: '005/0142/GMIT/SRK/VII/2026',
    penerima: 'Majelis Klasis Alor Tengah Selatan',
    perihal: 'Surat Rekomendasi Studi Lanjut Pendeta GMIT Tahun 2026',
    tanggalSurat: '2026-07-03',
    tanggalDikirim: '2026-07-05',
    sifat: 'PENTING',
    ringkasan: 'Menerbitkan rekomendasi resmi Majelis Sinode GMIT bagi pengajuan studi lanjut sesuai hasil disposisi pimpinan.',
    status: 'DIARSIPKAN',
    fileName: 'Surat_Rekomendasi_Studi_Klasis_ATS.pdf',
    fileSize: '420 KB',
    pembuatId: 'u4',
    adminPengetikLabel: 'Admin 2',
    suratMasukId: 'sm3',
    disposisiId: 'd3',
    diperiksaOleh: 'Pdt. Melgiani Mariam Magdalena Suki (Kepala UPP Umum dan Kerumahtanggaan)',
    tanggalDiperiksa: '2026-07-05',
    catatanPemeriksaanUpp: 'Format tata naskah dinas, nomor surat, dan penandatangan Majelis Sinode Harian telah sesuai dan disetujui.',
    noArsip: 'ARSIP/GMIT/2026/001',
    tanggalDiarsipkan: '2026-07-06',
    diarsipkanOleh: 'Arsiparis Kantor Sinode GMIT',
    ttdType: 'UTAMA',
  },
  {
    id: 'sk2',
    noSurat: '005/0150/GMIT/ST/VII/2026',
    penerima: 'Pdt. Zimrat M. S. Karmany, M.Th. (Wakil Sekretaris Sinode GMIT)',
    perihal: 'Surat Tugas Menghadiri Konsultasi Nasional Pelayanan Gereja',
    tanggalSurat: '2026-07-05',
    tanggalDikirim: '2026-07-06',
    sifat: 'BIASA',
    ringkasan: 'Menugaskan utusan Majelis Sinode GMIT mengikuti Konsultasi Nasional Pelayanan Gereja tanggal 15-18 Juli 2026.',
    status: 'SELESAI_DIPERIKSA',
    fileName: 'Surat_Tugas_Konsultasi_Nasional.pdf',
    fileSize: '512 KB',
    pembuatId: 'u4',
    adminPengetikLabel: 'Admin 3',
    diperiksaOleh: 'Indah Lestari, S.E. (Kepala UPP Umum dan Kerumahtanggaan)',
    tanggalDiperiksa: '2026-07-06',
    catatanPemeriksaanUpp: 'Sudah diperiksa ulang dan siap diarsipkan setelah pengiriman.',
    ttdType: 'WAKIL',
  },
  {
    id: 'sk3',
    noSurat: '005/0162/GMIT/UND/VII/2026',
    penerima: 'Majelis Klasis Kota Kupang',
    perihal: 'Konfirmasi Kehadiran Rapat Koordinasi Pelayanan & Data Jemaat 2026',
    tanggalSurat: '2026-07-03',
    tanggalDikirim: '-',
    sifat: 'PENTING',
    ringkasan: 'Menindaklanjuti disposisi Wakil Sekretaris & Sekretaris Sinode GMIT terkait konfirmasi kehadiran tim Sinode GMIT pada Rapat Koordinasi Pelayanan.',
    status: 'MENUNGGU_PEMERIKSAAN',
    pembuatId: 'u4',
    adminPengetikLabel: 'Admin 1',
    suratMasukId: 'sm1',
    disposisiId: 'd1',
    ttdType: 'WAKIL',
  },
];

export const INITIAL_MENU_PERMISSIONS: MenuPermission[] = [
  { 
    menuId: 'dashboard', 
    label: 'Dashboard Utama', 
    description: 'Akses ke rangkuman statistik surat, jalan pintas disposisi, dan grafik visualisasi volume surat.', 
    roles: ['ADMIN', 'PIMPINAN', 'STAF'] 
  },
  { 
    menuId: 'surat-masuk', 
    label: 'Surat Masuk', 
    description: 'Melihat daftar surat masuk, mengunggah berkas surat, mencetak lembar disposisi, dan memberikan instruksi disposisi.', 
    roles: ['ADMIN', 'PIMPINAN', 'STAF'] 
  },
  { 
    menuId: 'surat-keluar', 
    label: 'Surat Keluar', 
    description: 'Membuat konsep surat keluar (draft), mendaftarkan nomor surat keluar resmi, and melacak status pengiriman surat.', 
    roles: ['ADMIN', 'PIMPINAN', 'STAF'] 
  },
  { 
    menuId: 'disposisi', 
    label: 'Kotak & Oversight Disposisi', 
    description: 'Memantau dan menindaklanjuti instruksi disposisi dari pimpinan (untuk staf) atau mengawasi seluruh progres (untuk pimpinan/admin).', 
    roles: ['ADMIN', 'PIMPINAN', 'STAF'] 
  },
  { 
    menuId: 'users', 
    label: 'Data User / Pegawai', 
    description: 'Mengelola biodata pegawai, NIP, peran (role), kata sandi akun, status aktif, dan konfigurasi hak akses menu ini.', 
    roles: ['ADMIN', 'PIMPINAN'] 
  },
  {
    menuId: 'google-drive',
    label: 'Cadangan Google Drive',
    description: 'Hubungkan akun Google Drive untuk mencadangkan seluruh data arsip Surat Masuk & Surat Keluar ke cloud.',
    roles: ['ADMIN', 'PIMPINAN', 'STAF']
  },
  {
    menuId: 'save-changes',
    label: 'Simpan Perubahan Permanen',
    description: 'Akses ke tombol Simpan Perubahan untuk menyinkronkan seluruh data surat, akun, dan hak akses ke penyimpanan permanen.',
    roles: ['ADMIN', 'PIMPINAN', 'STAF']
  }
];
