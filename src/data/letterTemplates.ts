import { SifatSurat } from '../types';

export type TemplateCategory = 
  | 'SEMUA'
  | 'STANDAR'
  | 'KEPUTUSAN'
  | 'TUGAS_WEWENANG'
  | 'REKOMENDASI_KETERANGAN'
  | 'EDARAN_HIMBAUAN'
  | 'KORESPONDENSI';

export type LetterFormatType =
  | 'STANDAR'
  | 'REKOMENDASI'
  | 'SURAT_TUGAS'
  | 'SURAT_KEPUTUSAN'
  | 'SURAT_KETERANGAN'
  | 'SURAT_KUASA'
  | 'SURAT_PELIMPAHAN'
  | 'SURAT_EDARAN'
  | 'SURAT_PENGANTAR'
  | 'SURAT_KREDENSI'
  | 'BERITA_ACARA';

export interface LetterTemplate {
  id: string;
  name: string;
  code: string;
  category: TemplateCategory;
  formatType: LetterFormatType;
  penerima: string;
  perihal: string;
  sifat: SifatSurat;
  ringkasan: string;
  placeholderTips: string;
  ttdDefault: 'WAKIL' | 'UTAMA' | 'KETUA_TUNGGAL' | 'SEKRETARIS_TUNGGAL' | 'BENDAHARA_TUNGGAL';
  isStandard?: boolean;
  lampiran?: string;
  deskripsiSingkat?: string;
}

export const CATEGORY_LABELS: Record<TemplateCategory, { label: string; icon: string }> = {
  SEMUA: { label: 'Semua Template', icon: 'Sparkles' },
  STANDAR: { label: 'Format Dinas Standar', icon: 'FileText' },
  KEPUTUSAN: { label: 'Surat Keputusan (SK)', icon: 'Award' },
  TUGAS_WEWENANG: { label: 'Tugas & Wewenang', icon: 'Briefcase' },
  REKOMENDASI_KETERANGAN: { label: 'Rekomendasi & Keterangan', icon: 'CheckSquare' },
  EDARAN_HIMBAUAN: { label: 'Edaran & Himbauan', icon: 'Megaphone' },
  KORESPONDENSI: { label: 'Korespondensi & Lainnya', icon: 'Mail' },
};

export const LETTER_TEMPLATES: LetterTemplate[] = [
  {
    id: 'tmpl-gmit-resmi',
    name: '1. Template Surat Dinas Resmi GMIT (Standar)',
    code: '[INDEX]/GMIT/I/E/Jan/2026',
    category: 'STANDAR',
    formatType: 'STANDAR',
    penerima: 'Pimpinan / Majelis Jemaat GMIT (Masing - masing)',
    perihal: 'Undangan / Pemberitahuan Dinas Resmi Pelayanan Gerejawi',
    sifat: 'BIASA',
    isStandard: true,
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Format korespondensi dinas resmi standar Sinode GMIT dengan salam pembuka, motto Mikha 6:8, dan penutup.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Sehubungan dengan agenda kegiatan pelayanan dinas gerejawi Majelis Sinode GMIT, dengan ini kami mengundang / memberitahukan pelaksanaan kegiatan yang akan dilaksanakan pada:

Hari, Tanggal : Senin, 26 Januari 2026
Waktu         : 09.00 WITA - Selesai
Tempat        : Ruang Rapat Majelis Sinode GMIT

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Template standar resmi GMIT sesuai format fisik. Sesuaikan nomor surat, penerima, perihal, serta jadwal kegiatan.',
  },
  {
    id: 'tmpl-sk-sinode',
    name: '2. Surat Keputusan (SK) Majelis Sinode GMIT',
    code: '[INDEX]/SK/GMIT/VII/2026',
    category: 'KEPUTUSAN',
    formatType: 'SURAT_KEPUTUSAN',
    penerima: 'Yang Bersangkutan & Segenap Majelis Klasis se-Sinode GMIT',
    perihal: 'Surat Keputusan Majelis Sinode GMIT tentang Penetapan Panitia dan Pelayan Pelayanan',
    sifat: 'PENTING',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Naskah dinas penetapan resmi Majelis Sinode GMIT memuat konsiderans Menimbang, Mengingat, Memperhatikan, dan Diktum Memutuskan.',
    ringkasan: `SURAT KEPUTUSAN MAJELIS SINODE GEREJA MASEHI INJILI DI TIMOR
Nomor: [INDEX]/SK/GMIT/VII/2026
TENTANG
PENETAPAN PANITIA PELAKSANA BULAN LITURGI DAN PENGUATAN TEOLOGI SINODE GMIT TAHUN 2026

DENGAN RAHMAT TUHAN YANG MAHA ESA
MAJELIS SINODE GEREJA MASEHI INJILI DI TIMOR,

Menimbang :
a. Bahwa untuk kelancaran penyelenggaraan Bulan Liturgi dan Penguatan Teologi di lingkungan GMIT, dipandang perlu membentuk panitia pelaksana terpadu;
b. Bahwa mereka yang namanya tercantum dalam lampiran keputusan ini dianggap cakap, loyal, dan memenuhi syarat untuk melaksanakan tugas pelayanan dimaksud;

Mengingat :
1. Tata Gereja GMIT Tahun 2015;
2. Peraturan Pokok GMIT tentang Pengorganisasian dan Administrasi Pelayanan;
3. Ketetapan Sidang Sinode GMIT Periode 2024-2027;

Memperhatikan :
Hasil musyawarah dan keputusan Rapat Pleno Majelis Sinode Harian GMIT tanggal 2 Juli 2026;

MEMUTUSKAN
Menetapkan :
KESATU : Mengesahkan dan mengangkat Panitia Pelaksana Bulan Liturgi dan Penguatan Teologi Majelis Sinode GMIT Tahun 2026 dengan susunan sebagaimana terlampir;
KEDUA : Menugaskan kepada panitia untuk menyusun jadwal, mengorganisasi kegiatan jemaat, dan menyampaikan laporan pertanggungjawaban setelah kegiatan selesai;
KETIGA : Segala biaya operasional yang timbul dibebankan pada pos anggaran pelayanan Majelis Sinode GMIT;
KEEMPAT : Keputusan ini berlaku sejak tanggal ditetapkan dengan ketentuan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.`,
    placeholderTips: 'Gunakan untuk SK penetapan panitia, penempatan pendeta/pegawai, atau kebijakan kelembagaan GMIT. Format dicetak dengan TTD Ketua & Sekretaris.',
  },
  {
    id: 'tmpl-pelimpahan-wewenang',
    name: '3. Surat Pelimpahan Wewenang',
    code: '[INDEX]/SPW/GMIT/VII/2026',
    category: 'TUGAS_WEWENANG',
    formatType: 'SURAT_PELIMPAHAN',
    penerima: 'Wakil Ketua / Sekretaris Majelis Sinode GMIT',
    perihal: 'Pelimpahan Wewenang Penandatanganan Surat dan Administrasi Rutin',
    sifat: 'PENTING',
    ttdDefault: 'KETUA_TUNGGAL',
    deskripsiSingkat: 'Surat mandat pelimpahan otoritas penandatanganan berkas dinas dari Ketua Sinode ketika berhalangan atau dinas luar kota.',
    ringkasan: `SURAT PELIMPAHAN WEWENANG
Nomor: [INDEX]/SPW/GMIT/VII/2026

Yang bertanda tangan di bawah ini:
Nama    : Pdt. Semuel B. Pandie, S.Th
Jabatan : Ketua Majelis Sinode GMIT

Sehubungan dengan agenda perjalanan dinas luar daerah Ketua Majelis Sinode GMIT ke Wilayah Klasis Flores Timur sejak tanggal 16 hingga 22 Juli 2026, maka dengan ini melimpahkan wewenang penandatanganan surat-surat administratif yang bersifat rutin dan pelayanan umum kepada:

Nama    : Pdt. Saneb Y. Ena Blegur, S.Th
Jabatan : Wakil Ketua Majelis Sinode GMIT

Ketentuan Pelimpahan Wewenang:
1. Meliputi penandatanganan surat keluar rutin dinas gerejawi dan disposisi tindak lanjut staf;
2. Pelaksana tugas wajib berkoordinasi dan melaporkan setiap berkas yang ditandatangani segera setelah pimpinan kembali dari tugas dinas;
3. Wewenang yang bersifat strategis dan menyangkut aset keuangan tetap harus dikonsultasikan.

Demikian Surat Pelimpahan Wewenang ini dibuat untuk dipergunakan sebagaimana mestinya.`,
    placeholderTips: 'Ubah identitas penerima wewenang, rentang tanggal dinas pimpinan, dan rincian batas kewenangan.',
  },
  {
    id: 'tmpl-kuasa',
    name: '4. Surat Kuasa',
    code: '[INDEX]/SKu/GMIT/VII/2026',
    category: 'TUGAS_WEWENANG',
    formatType: 'SURAT_KUASA',
    penerima: 'Pimpinan Bank Pembangunan Daerah (BPD) NTT Cabang Utama Kupang',
    perihal: 'Pemberian Kuasa Pengurusan Rekening Bank Operasional Sinode GMIT',
    sifat: 'BIASA',
    ttdDefault: 'KETUA_TUNGGAL',
    deskripsiSingkat: 'Surat kuasa legal penunjukan perwakilan staf/pejabat untuk urusan perbankan, aset tanah gereja, atau hukum.',
    ringkasan: `SURAT KUASA
Nomor: [INDEX]/SKu/GMIT/VII/2026

Yang bertanda tangan di bawah ini:
Nama    : Pdt. Semuel B. Pandie, S.Th
Jabatan : Ketua Majelis Sinode Gereja Masehi Injili di Timor (GMIT)
Alamat  : Jln. S. K. Lerik Kota Baru, Kupang
(Selanjutnya disebut sebagai PEMBERI KUASA)

Dengan ini memberikan kuasa penuh kepada:
Nama    : [Nama Penerima Kuasa]
Jabatan : [Jabatan Penerima Kuasa]
NIP     : [NIP Penerima Kuasa]
(Selanjutnya disebut sebagai PENERIMA KUASA)

KHUSUS:
Untuk melakukan pengurusan administrasi pembukaan rekening operasional baru, pembaruan data spesimen tanda tangan pejabat, serta pengambilan buku tabungan dan token internet banking pada Bank Pembangunan Daerah (BPD) NTT Cabang Utama Kupang.

Penerima Kuasa berhak menandatangani formulir perbankan dan menerima tanda terima dokumen resmi atas nama Majelis Sinode GMIT. Segala akibat hukum yang timbul dari tindakan pengurusan ini sepenuhnya menjadi tanggung jawab Pemberi Kuasa.

Demikian Surat Kuasa ini dibuat dengan sadar dan tanpa paksaan dari pihak manapun untuk dipergunakan sebagaimana mestinya.`,
    placeholderTips: 'Ubah identitas penerima kuasa, bank/instansi tujuan, serta ruang lingkup transaksi atau pengurusan.',
  },
  {
    id: 'tmpl-keterangan',
    name: '5. Surat Keterangan Kinerja & Pelayanan Pegawai',
    code: '[INDEX]/SKet/GMIT/VII/2026',
    category: 'REKOMENDASI_KETERANGAN',
    formatType: 'SURAT_KETERANGAN',
    penerima: 'Kepada Pihak yang Berkepentingan',
    perihal: 'Surat Keterangan Kinerja dan Loyalitas Pelayanan Pegawai Sinode',
    sifat: 'BIASA',
    ttdDefault: 'SEKRETARIS_TUNGGAL',
    deskripsiSingkat: 'Surat keterangan resmi keaktifan pegawai, pendeta, atau masa pengabdian pelayanan di lingkungan GMIT.',
    ringkasan: `SURAT KETERANGAN
Nomor: [INDEX]/SKet/GMIT/VII/2026

Yang bertanda tangan di bawah ini:
Nama    : Pdt. Lay Abdi Karya Wenyi, M.Si
Jabatan : Sekretaris Majelis Sinode Gereja Masehi Injili di Timor (GMIT)
Alamat  : Jln. S. K. Lerik Kota Baru, Kupang

Menerangkan dengan sesungguhnya bahwa:
Nama             : Indah Lestari, S.E.
NIP              : 19880724 201402 2 004
Jabatan Terakhir : Kepala Bidang Umum & Aset Sinode GMIT
Masa Pelayanan   : Sejak Februari 2014 s/d Sekarang

Adalah benar pegawai aktif di lingkungan Kantor Majelis Sinode GMIT. Selama melaksanakan tugas dan pengabdiannya, yang bersangkutan senantiasa menunjukkan integritas, loyalitas, etos kerja tinggi, serta dedikasi penuh dalam mendukung kelancaran pelayanan gerejawi.

Surat keterangan ini dikeluarkan dengan sebenarnya atas permintaan yang bersangkutan guna memenuhi kelengkapan administrasi program beasiswa dan pengembangan kompetensi.

Demikian Surat Keterangan ini dibuat untuk dapat dipergunakan sebagaimana mestinya.`,
    placeholderTips: 'Ubah data pegawai, NIP, jabatan, masa pelayanan, serta tujuan penerbitan surat keterangan.',
  },
  {
    id: 'tmpl-tugas',
    name: '6. Surat Tugas (Surat Perintah Tugas / SPT)',
    code: '[INDEX]/ST/GMIT/VII/2026',
    category: 'TUGAS_WEWENANG',
    formatType: 'SURAT_TUGAS',
    penerima: 'Rian Hidayat, S.H. (Kepala Seksi Hukum & Humas)',
    perihal: 'Surat Perintah Tugas Pendampingan Hukum Mediasi Aset Tanah Jemaat',
    sifat: 'PENTING',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat penugasan resmi bagi pejabat/pegawai/pendeta untuk melaksanakan dinas luar atau pendampingan.',
    ringkasan: `SURAT TUGAS
Nomor: [INDEX]/ST/GMIT/VII/2026

Dasar :
1. Ketetapan Sidang Sinode GMIT mengenai Advokasi dan Penertiban Legalitas Aset Pelayanan Gereja;
2. Surat Permohonan Bantuan Hukum dari Majelis Klasis Kota Kupang Barat No. 012/MKK/VI/2026;

MAJELIS SINODE GMIT MENUGASKAN KEPADA:
Nama    : Rian Hidayat, S.H.
NIP     : 19820510 200801 1 005
Jabatan : Kepala Seksi Hukum & Humas Kantor Sinode GMIT

UNTUK:
1. Bertindak sebagai pendamping hukum perwakilan Kantor Sinode GMIT guna menghadiri persidangan mediasi sengketa batas tanah pelayanan jemaat di Pengadilan Negeri Kupang;
2. Berkoordinasi dengan pengurus Majelis Jemaat setempat dan mengamankan warkat kepemilikan gerejawi;
3. Pelaksanaan tugas: Kamis s.d. Jumat, 23 - 24 Juli 2026 bertempat di Pengadilan Negeri Kupang;
4. Menyampaikan laporan tertulis hasil pelaksanaan tugas kepada Majelis Sinode Harian selambat-lambatnya 3 (tiga) hari setelah tugas selesai.

Demikian Surat Tugas ini diberikan untuk dilaksanakan dengan penuh rasa tanggung jawab dan takut akan Tuhan.`,
    placeholderTips: 'Ubah dasar surat tugas, nama penerima tugas, rincian mandat, lokasi, dan batas waktu pelaporan.',
  },
  {
    id: 'tmpl-rekomendasi',
    name: '7. Surat Rekomendasi Studi / Beasiswa Gerejawi',
    code: '[INDEX]/SRK/GMIT/VII/2026',
    category: 'REKOMENDASI_KETERANGAN',
    formatType: 'REKOMENDASI',
    penerima: 'Christian Ndun (Jemaat GMIT Bethania Alakaman)',
    perihal: 'Rekomendasi Melanjutkan Studi di STFT INTIM Makassar',
    sifat: 'BIASA',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Format terstruktur rekomendasi resmi Majelis Sinode GMIT mencakup Dari, Diberikan Kepada, Untuk Keperluan, Keterangan, dan Tembusan.',
    ringkasan: `Dari : Majelis Sinode GMIT, di Kupang.
Diberikan kepada : Christian Ndun (Jemaat GMIT Bethania Alakaman)
Untuk Keperluan : Melanjutkan studi di Fakultas Teologi di STFT INTIM Makassar.

Keterangan :
1. Rekomendasi ini diberikan berdasarkan Surat Rekomendasi dari Majelis Klasis Alor Tengah Selatan Nomor 045/MK-ATS/VI/2026.
2. Yang bersangkutan memiliki rekam jejak kepelayanan pemuda jemaat yang aktif dan berintegritas.
3. Semua biaya studi ditanggung oleh yang bersangkutan dan keluarga/sponsor mandiri.

Tembusan :
1. Majelis Klasis Harian Alor Tengah Selatan;
2. Majelis Jemaat Harian GMIT Bethania Alakaman;
3. Pimpinan Sekolah Tinggi Filsafat Theologia (STFT) INTIM Makassar.`,
    placeholderTips: 'Format khusus rekomendasi. Tuliskan Dari, Diberikan kepada, Untuk Keperluan, Keterangan (1., 2.), dan Tembusan secara runtut.',
  },
  {
    id: 'tmpl-edaran',
    name: '8. Surat Edaran Sinodal',
    code: '[INDEX]/SE/GMIT/VII/2026',
    category: 'EDARAN_HIMBAUAN',
    formatType: 'SURAT_EDARAN',
    penerima: 'Para Pelayan Jemaat dan Presbiter se-Sinode GMIT',
    perihal: 'Surat Edaran Tata Cara Liturgi Khusus Bulan Pelayanan Keluarga 2026',
    sifat: 'BIASA',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Surat edaran resmi kepada seluruh klasis dan jemaat mengenai kebijakan serentak peribadatan dan pastoral.',
    ringkasan: `SURAT EDARAN
Nomor: [INDEX]/SE/GMIT/VII/2026
TENTANG
TATA CARA LITURGI KHUSUS BULAN PELAYANAN KELUARGA GMIT TAHUN 2026

Kepada Yang Terhormat:
Segenap Majelis Klasis dan Majelis Jemaat se-Sinode GMIT
di Tempat

Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Disampaikan kepada seluruh pendeta, penatua, dan diaken se-Sinode GMIT bahwa dalam rangka Bulan Pelayanan Keluarga bulan Oktober 2026, seluruh ibadah minggu wajib menggunakan panduan liturgi terpadu yang telah ditetapkan oleh Komisi Teologi Sinode GMIT.

Adapun butir-butir arahan adalah sebagai berikut:
1. Tema Pelayanan: "Membangun Keluarga Beriman, Berkeadilan, dan Tangguh Menghadapi Era Digital";
2. Setiap jemaat menyelenggarakan ibadah keluarga se-mata jemaat seminggu sekali;
3. Buku liturgi dan bahan kotbah keluarga dapat diunduh melalui portal sinode-gmit.or.id atau diambil di kantor klasis;
4. Kolekte khusus minggu ke-3 dihimpun untuk disetorkan ke Kas Pelayanan Sinode guna pos bantuan diakonia.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Gunakan untuk edaran hari raya gerejawi, bulan bina keluarga, atau penetapan kolekte sinodal.',
  },
  {
    id: 'tmpl-pemberitahuan',
    name: '9. Surat Pemberitahuan Sensus Jemaat & Aset',
    code: '[INDEX]/SPemb/GMIT/VII/2026',
    category: 'EDARAN_HIMBAUAN',
    formatType: 'STANDAR',
    penerima: 'Segenap Ketua Majelis Klasis se-Sinode GMIT',
    perihal: 'Pemberitahuan Pelaksanaan Sensus Data Jemaat dan Inventarisasi Aset Sinode',
    sifat: 'BIASA',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat pemberitahuan resmi pelaksanaan sensus data jemaat terpadu dan pendataan fasilitas fisik gereja.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Diberitahukan dengan hormat bahwa Majelis Sinode GMIT akan menyelenggarakan kegiatan Sensus Data Jemaat Terintegrasi dan Inventarisasi Aset Fisik Klasis mulai tanggal 1 Agustus hingga 30 September 2026.

Sehubungan dengan hal tersebut, dimohon agar seluruh Ketua Majelis Klasis dapat menginstruksikan kepada para Majelis Jemaat untuk:
1. Mengisi formulir pendataan jemaat melalui sistem portal persuratan dan data online sinode;
2. Menyiapkan fotokopi sertifikat/akta hibah tanah gereja dan gedung pastori;
3. Menyambut tim verifikasi data lapangan yang akan berkunjung sesuai jadwal yang dilampirkan.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah rentang waktu sensus, dokumen persyaratan yang perlu disiapkan klasis, serta jadwal verifikasi.',
  },
  {
    id: 'tmpl-permohonan',
    name: '10. Surat Permohonan Izin Penggunaan Fasilitas',
    code: '[INDEX]/SPem/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'STANDAR',
    penerima: 'Kepala Dinas Pendidikan dan Kebudayaan Provinsi NTT',
    perihal: 'Permohonan Izin Penggunaan Gedung Pertemuan untuk Pembukaan Sidang Klasis',
    sifat: 'BIASA',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat permohonan peminjaman sarana/gedung dinas atau bantuan kemitraan kepada instansi pemerintah.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Dalam rangka menyelenggarakan Sidang Klasis Kupang Tengah yang ke-XV, kami memohon kesediaan Bapak/Ibu Kepala Dinas untuk mengizinkan penggunaan Gedung Serbaguna Dinas Pendidikan Provinsi NTT sebagai lokasi ibadah pembukaan dan sidang pleno yang akan dilaksanakan pada:

Hari, Tanggal : Kamis s.d. Sabtu, 20 - 22 Agustus 2026
Waktu         : 08.00 WITA - Selesai
Tempat        : Gedung Serbaguna Dinas Pendidikan Prov. NTT
Jumlah Peserta: ± 350 orang peserta utusan klasis

Seluruh biaya kebersihan, teknisi, dan penggunaan daya listrik selama kegiatan akan sepenuhnya menjadi tanggung jawab panitia pelaksana.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah instansi yang dituju, nama fasilitas yang dipinjam, detail tanggal kegiatan, dan komitmen penanggung jawab.',
  },
  {
    id: 'tmpl-kredensi',
    name: '11. Surat Kredensi (Mandat Delegasi Utusan)',
    code: '[INDEX]/Kred/GMIT/VII/2026',
    category: 'TUGAS_WEWENANG',
    formatType: 'SURAT_KREDENSI',
    penerima: 'Panitia Sidang Dewan Gereja Dunia (WCC) / Majelis Pekerja Harian PGI',
    perihal: 'Surat Kredensi Delegasi Sinode GMIT untuk Pertemuan Ekumenis Internasional',
    sifat: 'PENTING',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Surat mandat resmi penunjukan utusan Sinode GMIT yang memiliki hak bicara dan hak suara pada forum ekumenis.',
    ringkasan: `SURAT KREDENSI
Nomor: [INDEX]/Kred/GMIT/VII/2026

Majelis Sinode Gereja Masehi Injili di Timor (GMIT) dengan ini menerangkan dan memberikan mandat penuh kepada delegasi resmi:

1. Nama    : Pdt. Semuel B. Pandie, S.Th
   Jabatan : Ketua Majelis Sinode GMIT
2. Nama    : Pdt. Lay Abdi Karya Wenyi, M.Si
   Jabatan : Sekretaris Majelis Sinode GMIT

Sebagai Utusan / Delegasi Resmi yang mewakili Gereja Masehi Injili di Timor (GMIT) dalam Pertemuan Persidangan Raya Ekumenis yang diselenggarakan pada:
Tanggal : 15 - 20 September 2026
Tempat  : Gedung Pertemuan PGI, Jakarta

Para utusan memiliki mandat penuh untuk memberikan suara, menandatangani keputusan bersama, menyampaikan pandangan teologis gereja, serta mengambil bagian aktif dalam seluruh rangkaian sidang atas nama Sinode GMIT.

Demikian Surat Kredensi ini dibuat dengan penuh tanggung jawab untuk dipergunakan sebagaimana mestinya.`,
    placeholderTips: 'Ubah nama para utusan, forum ekumenis yang dihadiri, lokasi, serta hak mandat representasi gereja.',
  },
  {
    id: 'tmpl-ijin',
    name: '12. Surat Izin Penyelenggaraan Kegiatan Gerejawi',
    code: '[INDEX]/SI/GMIT/VII/2026',
    category: 'REKOMENDASI_KETERANGAN',
    formatType: 'STANDAR',
    penerima: 'Pengurus Pemuda Klasis Kupang Barat',
    perihal: 'Izin Penyelenggaraan Perkemahan Pemuda Kristen se-Kabupaten Kupang',
    sifat: 'BIASA',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat persetujuan izin prinsip penyelenggaraan kegiatan pemuda, kemah bakti, atau seminar tingkat klasis.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Majelis Sinode GMIT memberikan izin prinsip dan persetujuan pelaksanaan Kegiatan Perkemahan Bakti Pemuda Kristen yang diselenggarakan oleh Pengurus Pemuda Klasis Kupang Barat pada:

Hari, Tanggal : Selasa - Jumat, 25 - 28 Agustus 2026
Tempat        : Bumi Perkemahan Oenesu, Kabupaten Kupang
Perkiraan     : ± 500 orang pemuda perwakilan jemaat

Ketentuan pelaksanaan kegiatan:
1. Panitia wajib berkoordinasi dengan Kepolisian Sektor setempat dan aparat desa mengenai keamanan;
2. Menjaga ketertiban, kebersihan, dan kelestarian lingkungan lokasi bumi perkemahan;
3. Memastikan seluruh rangkaian kegiatan berpedoman pada nilai-nilai Kristiani dan norma etika yang berlaku.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah nama organisasi panitia pemuda, nama kegiatan, lokasi, dan ketentuan keamanan.',
  },
  {
    id: 'tmpl-pengantar',
    name: '13. Surat Pengantar Naskah Dinas & Laporan Audited',
    code: '[INDEX]/SPeng/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'SURAT_PENGANTAR',
    penerima: 'Ketua Badan Pemeriksa Keuangan Perwakilan Provinsi NTT',
    perihal: 'Surat Pengantar Penyampaian Laporan Keuangan Audited Yayasan Pendidikan Kristen',
    sifat: 'BIASA',
    ttdDefault: 'SEKRETARIS_TUNGGAL',
    deskripsiSingkat: 'Format pengiriman naskah dinas resmi memuat daftar berkas yang dikirimkan, volume/jumlah, dan catatan penerimaan.',
    ringkasan: `SURAT PENGANTAR
Nomor: [INDEX]/SPeng/GMIT/VII/2026

Kepada Yang Terhormat:
Ketua Badan Pemeriksa Keuangan (BPK) Perwakilan Provinsi NTT
di Tempat

Bersama ini kami kirimkan naskah dinas / berkas laporan sebagai berikut:

No. 1
Jenis Berkas : Laporan Hasil Audit Akuntan Publik atas Laporan Keuangan Yayasan Pendidikan Kristen Sinode GMIT Tahun Buku 2025
Banyaknya    : 2 (dua) Eksemplar Asli
Keterangan   : Disampaikan dengan hormat untuk memenuhi persyaratan evaluasi pertanggungjawaban hibah pendidikan.

No. 2
Jenis Berkas : Surat Rekomendasi Badan Pengawas Keuangan Gereja (BPKG) Sinode GMIT
Banyaknya    : 1 (satu) Berkas Lengkap
Keterangan   : Sebagai dokumen pendukung terlampir.

Demikian pengantar ini disampaikan, mohon tanda terima pada lembar bukti serah terima terlampir. Terima kasih.`,
    placeholderTips: 'Ubah instansi penerima laporan, jenis dokumen berkas yang dikirimkan, jumlah eksemplar, serta catatan pengantar.',
  },
  {
    id: 'tmpl-panggilan',
    name: '14. Surat Panggilan Klarifikasi / Pembinaan',
    code: '[INDEX]/SPang/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'STANDAR',
    penerima: 'Sdr. Albertus G. Manafe (Staf Administrasi Keuangan Klasis)',
    perihal: 'Surat Panggilan Klarifikasi Administrasi dan Pembinaan Pelayanan',
    sifat: 'PENTING',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat pemanggilan resmi untuk menghadiri forum klarifikasi keuangan atau pembinaan pastoral pegawai/pelayan.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Diminta dengan hormat kehadiran Saudara pada:

Hari, Tanggal : Jumat, 24 Juli 2026
Waktu         : 10.00 WITA - Selesai
Tempat        : Ruang Rapat Wakil Ketua Majelis Sinode GMIT
Menghadap     : Pdt. Saneb Y. Ena Blegur, S.Th (Wakil Ketua Majelis Sinode GMIT)

Guna memberikan keterangan, penjelasan, dan klarifikasi yang objektif terkait pembukuan administrasi penerimaan iuran kas Sinode dari wilayah Klasis. Saudara diwajibkan membawa bukti fisik rekening koran serta buku kas manual terkait.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah identitas pelayan/pegawai yang dipanggil, jadwal tatap muka, dan pokok berkas yang wajib dibawa.',
  },
  {
    id: 'tmpl-undangan',
    name: '15. Surat Undangan Ibadah Syukur & Pembukaan Sidang',
    code: '[INDEX]/SUnd/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'STANDAR',
    penerima: 'Para Pimpinan Denominasi Gereja Anggota PGI Wilayah NTT',
    perihal: 'Undangan Menghadiri Ibadah Syukur HUT Pekabaran Injil ke-180',
    sifat: 'BIASA',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Surat undangan resmi perayaan HUT gereja, ibadah syukur penahbisan gedung, atau sidang sinodal.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Mengharapkan kesediaan kehadiran Bapak/Ibu pimpinan denominasi gereja dan presbiter pada Ibadah Syukur Perayaan HUT Pekabaran Injil di Tanah Timor ke-180 yang akan dilaksanakan pada:

Hari, Tanggal : Senin, 27 Juli 2026
Waktu         : 16.00 WITA s.d Selesai
Tempat        : Gedung Gereja GMIT Jemaat Kota Kupang
Pelayan Firman: Pdt. Semuel B. Pandie, S.Th (Ketua Majelis Sinode GMIT)

Kehadiran dan kebersamaan persekutuan Bapak/Ibu merupakan sukacita dan kehormatan besar bagi segenap warga pelayanan GMIT.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah sasaran undangan, perayaan acara ibadah, jadwal waktu, serta pelayan firman.',
  },
  {
    id: 'tmpl-himbauan',
    name: '16. Surat Himbauan Antisipasi Bencana & Solidaritas Kasih',
    code: '[INDEX]/SH/GMIT/VII/2026',
    category: 'EDARAN_HIMBAUAN',
    formatType: 'STANDAR',
    penerima: 'Seluruh Majelis Jemaat di Lingkungan Pelayanan GMIT',
    perihal: 'Himbauan Antisipasi Cuaca Ekstrem dan Solidaritas Bencana Tanggap Darurat',
    sifat: 'BIASA',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Surat himbauan pastoral mitigasi cuaca buruk, keselamatan jemaat, dan pengumpulan bantuan kemanusiaan.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Mencermati peringatan dini BMKG mengenai potensi cuaca ekstrem angin kencang dan gelombang pasang di wilayah Nusa Tenggara Timur, Majelis Sinode GMIT menghimbau seluruh jemaat agar:
1. Senantiasa waspada, mengamankan sarana atap gereja, dan memangkas dahan pohon di sekitar gedung ibadah;
2. Menghindari aktivitas penyeberangan melaut bagi warga jemaat pesisir hingga kondisi dinyatakan kondusif;
3. Mengaktifkan posko tanggap darurat diakonia jemaat guna mendampingi warga lansia dan anak-anak;
4. Menggalang donasi sukarela berupa bahan pokok guna disalurkan melalui Posko Bencana Alam Tanggap Darurat Majelis Sinode.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah rincian peringatan kebencanaan, langkah pencegahan, dan posko penyaluran donasi sosial.',
  },
  {
    id: 'tmpl-kitas',
    name: '17. Surat Rekomendasi Sponsor KITAS Volunteer WNA',
    code: '[INDEX]/KITAS/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'STANDAR',
    penerima: 'Kepala Kantor Imigrasi Kelas I TPI Kupang',
    perihal: 'Permohonan Sponsor & Perpanjangan Kartu Izin Tinggal Terbatas (KITAS) Volunteer',
    sifat: 'BIASA',
    ttdDefault: 'UTAMA',
    deskripsiSingkat: 'Surat permohonan keimigrasian untuk penjaminan relawan misionaris/tenaga ahli asing mitra pelayanan GMIT.',
    ringkasan: `Salam damai dalam Kasih Yesus Kristus,
Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.

Majelis Sinode GMIT bertindak selaku penjamin/sponsor mengajukan permohonan perpanjangan Kartu Izin Tinggal Terbatas (KITAS) tenaga sukarelawan kemanusiaan sebagai berikut:

Nama Lengkap   : Rev. John Albert Miller
Kewarganegaraan: Amerika Serikat
No. Paspor     : 504938210
Bidang Tugas   : Pengajar Bahasa Inggris & Pendamping Unit Pelayanan Difabel Sinode GMIT
Masa Penugasan : Diperpanjang 1 (satu) tahun ke depan (Agustus 2026 - Agustus 2027)

Selama berada di Indonesia, yang bersangkutan taat pada hukum dan perundang-undangan yang berlaku. Majelis Sinode GMIT menjamin seluruh biaya operasional, tempat tinggal, dan kepulangan yang bersangkutan ke negara asal.

Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.`,
    placeholderTips: 'Ubah identitas relawan WNA, nomor paspor, kebangsaan, serta unit pelayanan penugasan.',
  },
  {
    id: 'tmpl-bast',
    name: '18. Berita Acara Serah Terima (BAST) Inventaris Pelayanan',
    code: '[INDEX]/BAST/GMIT/VII/2026',
    category: 'KORESPONDENSI',
    formatType: 'BERITA_ACARA',
    penerima: 'Majelis Jemaat GMIT Imanuel Oepoi',
    perihal: 'Berita Acara Serah Terima Pengalihan Peralatan Multimedia Pelayanan',
    sifat: 'BIASA',
    ttdDefault: 'WAKIL',
    deskripsiSingkat: 'Naskah dinas pembuktian serah terima fisik aset, kendaraan dinas, atau inventaris gerejawi.',
    ringkasan: `BERITA ACARA SERAH TERIMA
Nomor: [INDEX]/BAST/GMIT/VII/2026

Pada hari ini, Jumat tanggal 10 Juli 2026, bertempat di Kantor Majelis Sinode GMIT Kupang:

1. Nama    : Indah Lestari, S.E.
   Jabatan : Kepala Bidang Umum & Aset Sinode GMIT
   (Selanjutnya disebut PIHAK PERTAMA)

2. Nama    : Pdt. Markus D. Lado, S.Th
   Jabatan : Ketua Majelis Jemaat GMIT Imanuel Oepoi
   (Selanjutnya disebut PIHAK KEDUA)

PIHAK PERTAMA menyerahkan kepada PIHAK KEDUA, dan PIHAK KEDUA menerima dengan baik barang inventaris pelayanan berupa:
- 1 (satu) Set Audio Mixer Digital Yamaha TF-1
- 2 (dua) Unit Active Speaker Yamaha DBR-12
- 2 (dua) Unit Wireless Microphone Shure SLX
Kondisi barang: 100% Baru, berfungsi normal dan lengkap dengan garansi resmi.

Sejak penandatanganan ini, tanggung jawab pemeliharaan sarana tersebut sepenuhnya beralih kepada PIHAK KEDUA.

Demikian Berita Acara Serah Terima ini dibuat dalam rangkap 2 (dua) bermeterai cukup dan memiliki kekuatan hukum yang sama.`,
    placeholderTips: 'Ubah identitas pihak yang menyerahkan dan pihak yang menerima, daftar rincian barang aset, dan kondisi barang.',
  }
];
