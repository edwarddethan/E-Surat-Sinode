import React from 'react';
import GmitLogo from './GmitLogo';
import { LetterFormatType } from '../data/letterTemplates';

export interface LetterSheetData {
  noSurat: string;
  penerima: string;
  perihal: string;
  tanggalSurat: string;
  ringkasan: string;
  sifat?: string;
  ttdType?: string;
  formatType?: LetterFormatType;
}

interface OfficialLetterSheetProps {
  letter: LetterSheetData;
  printColored?: boolean;
  containerId?: string;
}

export const formatIndonesianDate = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const day = parseInt(parts[2], 10);
  const monthIdx = parseInt(parts[1], 10) - 1;
  const year = parts[0];
  const months = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
  ];
  return `${day} ${months[monthIdx]} ${year}`;
};

export const detectLetterFormat = (noSurat: string = '', perihal: string = '', ringkasan: string = ''): LetterFormatType => {
  const text = `${noSurat} ${perihal} ${ringkasan}`.toLowerCase();
  if (noSurat.includes('/SRK/') || text.includes('rekomendasi studi') || (text.includes('rekomendasi') && text.includes('diberikan kepada'))) {
    return 'REKOMENDASI';
  }
  if (noSurat.includes('/SK/') || text.includes('surat keputusan') || text.includes('memutuskan')) {
    return 'SURAT_KEPUTUSAN';
  }
  if (noSurat.includes('/ST/') || text.includes('surat tugas') || text.includes('perintah tugas') || text.includes('menugaskan kepada')) {
    return 'SURAT_TUGAS';
  }
  if (noSurat.includes('/SPW/') || text.includes('pelimpahan wewenang')) {
    return 'SURAT_PELIMPAHAN';
  }
  if (noSurat.includes('/SKu/') || text.includes('surat kuasa') || text.includes('pemberi kuasa')) {
    return 'SURAT_KUASA';
  }
  if (noSurat.includes('/SKet/') || text.includes('surat keterangan') || text.includes('menerangkan dengan sesungguhnya')) {
    return 'SURAT_KETERANGAN';
  }
  if (noSurat.includes('/SE/') || text.includes('surat edaran')) {
    return 'SURAT_EDARAN';
  }
  if (noSurat.includes('/SPeng/') || text.includes('surat pengantar') || text.includes('jenis berkas')) {
    return 'SURAT_PENGANTAR';
  }
  if (noSurat.includes('/Kred/') || text.includes('surat kredensi') || text.includes('mandat delegasi')) {
    return 'SURAT_KREDENSI';
  }
  if (noSurat.includes('/BAST/') || text.includes('berita acara serah terima')) {
    return 'BERITA_ACARA';
  }
  return 'STANDAR';
};

export default function OfficialLetterSheet({
  letter,
  printColored = true,
  containerId = 'gmit-print-sheet'
}: OfficialLetterSheetProps) {
  const formatType = letter.formatType || detectLetterFormat(letter.noSurat, letter.perihal, letter.ringkasan);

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

  const renderBodyContent = () => {
    switch (formatType) {
      case 'REKOMENDASI':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">REKOMENDASI</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
              <p className="text-[9px] font-bold text-slate-800">Tanggal: {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>

            <div className="mt-5 space-y-3.5 text-[10px] text-slate-900 font-medium">
              <div className="whitespace-pre-line leading-relaxed">{letter.ringkasan}</div>
            </div>

            <p className="mt-6 mb-4 text-[10px] text-justify text-slate-900 leading-relaxed font-semibold">
              Demikian Rekomendasi ini dibuat dan diberikan kepada yang bersangkutan untuk dipergunakan sebagaimana mestinya.
            </p>
          </div>
        );

      case 'SURAT_KEPUTUSAN':
        return (
          <div>
            <div className="text-center mt-5 mb-4 space-y-1">
              <h2 className="text-[12px] font-black tracking-wider text-slate-950 uppercase">SURAT KEPUTUSAN</h2>
              <h3 className="text-[11px] font-black tracking-wider text-slate-900 uppercase">MAJELIS SINODE GEREJA MASEHI INJILI DI TIMOR</h3>
              <p className="text-[9px] font-bold text-slate-800 font-mono">Nomor: {letter.noSurat}</p>
              <div className="pt-2">
                <p className="text-[9px] font-bold text-slate-600 uppercase">TENTANG</p>
                <p className="text-[10px] font-extrabold text-slate-950 uppercase max-w-lg mx-auto leading-tight">{letter.perihal}</p>
              </div>
            </div>

            <div className="my-4 text-center text-[9px] font-bold text-slate-900 tracking-wide">
              DENGAN RAHMAT TUHAN YANG MAHA ESA<br />
              MAJELIS SINODE GEREJA MASEHI INJILI DI TIMOR,
            </div>

            <div className="text-[9.5px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-4 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Ditetapkan di: Kupang</p>
              <p>Pada tanggal: {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_TUGAS':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT TUGAS</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_PELIMPAHAN':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT PELIMPAHAN WEWENANG</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_KUASA':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT KUASA</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_KETERANGAN':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT KETERANGAN</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_EDARAN':
        return (
          <div>
            <div className="text-center mt-5 mb-4 space-y-1">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT EDARAN</h2>
              <p className="text-[9px] font-bold text-slate-800">Nomor: {letter.noSurat}</p>
              <p className="text-[10px] font-extrabold text-slate-950 uppercase pt-1">{letter.perihal}</p>
            </div>

            <div className="my-3 text-center italic text-slate-800 font-semibold tracking-wide text-[9.5px]">
              Lakukan Keadilan, Cintai Kesetiaan dan Hidup Rendah Hati di Hadapan Allah (Mikha 6:8)
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_PENGANTAR':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT PENGANTAR</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'SURAT_KREDENSI':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">SURAT KREDENSI</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'BERITA_ACARA':
        return (
          <div>
            <div className="text-center mt-5 mb-4">
              <h2 className="text-[13px] font-black tracking-widest text-slate-900 underline uppercase">BERITA ACARA SERAH TERIMA</h2>
              <p className="text-[9px] font-bold text-slate-800 mt-0.5">Nomor: {letter.noSurat}</p>
            </div>

            <div className="text-[10px] text-slate-900 space-y-3 leading-relaxed text-justify">
              <div className="whitespace-pre-line">{letter.ringkasan}</div>
            </div>

            <div className="mt-6 text-right text-[9.5px] font-semibold text-slate-800">
              <p>Kupang, {formatIndonesianDate(letter.tanggalSurat)}</p>
            </div>
          </div>
        );

      case 'STANDAR':
      default:
        return (
          <div>
            {/* Metadata line block */}
            <div className="grid grid-cols-12 gap-1 mt-4 text-[10px]">
              <div className="col-span-7 space-y-1">
                <div className="flex">
                  <span className="w-16 font-semibold text-slate-500">Nomor</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-mono font-bold text-slate-950">{letter.noSurat}</span>
                </div>
                <div className="flex">
                  <span className="w-16 font-semibold text-slate-500">Lampiran</span>
                  <span className="mr-1.5">:</span>
                  <span className="text-slate-800">-</span>
                </div>
                <div className="flex">
                  <span className="w-16 font-semibold text-slate-500">Hal</span>
                  <span className="mr-1.5">:</span>
                  <span className="font-bold text-slate-900 underline">{letter.perihal}</span>
                </div>
              </div>

              <div className="col-span-5 text-right font-bold text-slate-900">
                Kupang, {formatIndonesianDate(letter.tanggalSurat)}
              </div>
            </div>

            {/* Recipient area */}
            <div className="mt-5 space-y-0.5 text-[10px]">
              <p className="font-bold text-slate-900">Kepada : Yang Terhormat</p>
              <div className="pl-4 font-bold text-slate-950 whitespace-pre-line">{letter.penerima}</div>
              {!letter.penerima?.toLowerCase().includes('masing') && (
                <p className="pl-4 text-slate-700 font-medium">Masing - masing</p>
              )}
              <p className="pl-4 text-slate-600">di -</p>
              <p className="pl-10 font-bold text-slate-950">Tempat</p>
            </div>

            {/* Verse block (Mikha 6:8) */}
            <div className="my-4 text-center italic text-slate-800 font-semibold tracking-wide text-[10px]">
              Lakukan Keadilan, Cintai Kesetiaan dan Hidup Rendah Hati di Hadapan Allah (Mikha 6:8)
            </div>

            {/* Body content */}
            <div className="space-y-3 text-justify text-[10px] text-slate-900 leading-relaxed font-medium">
              {letter.ringkasan.includes('Salam damai') ? (
                <div className="whitespace-pre-line leading-relaxed">{letter.ringkasan}</div>
              ) : (
                <div className="space-y-2">
                  <p>Salam damai dalam Kasih Yesus Kristus,</p>
                  <p>Semoga kami menjumpai Bapak/Ibu dalam keadaan damai sejahtera.</p>
                  <div className="whitespace-pre-line py-2 leading-relaxed">
                    {letter.ringkasan}
                  </div>
                  <p>Demikian penyampaian kami, atas perhatian dan kerja samanya, kami ucapkan terima kasih. Tuhan Yesus memberkati.</p>
                </div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div 
      id={containerId} 
      className="bg-white shadow-md p-6 sm:p-10 border border-slate-300 rounded-lg mx-auto w-full max-w-[720px] text-slate-800 text-[10px] leading-relaxed relative flex flex-col justify-between min-h-[920px] select-text"
      style={{ fontFamily: "'Inter', sans-serif" }}
    >
      <div>
        {/* Official Kop Surat Box */}
        <div 
          className={`border border-black p-3 flex items-center gap-3 text-center ${
            printColored 
              ? 'border-black' 
              : 'bg-slate-50 border-slate-400'
          }`}
          style={printColored ? { backgroundColor: '#FF00FF' } : undefined}
          id="gmit-kop-header-container"
        >
          <div className="shrink-0 flex items-center justify-center" id="gmit-logo-svg-wrapper" style={{ width: '2.01cm', height: '2.81cm' }}>
            <GmitLogo style={{ width: '2.01cm', height: '2.81cm' }} className="object-contain" />
          </div>
          
          <div className="flex-1">
            <h1 className="text-[12px] font-black tracking-wide text-slate-900 uppercase">GEREJA MASEHI INJILI DI TIMOR</h1>
            <h2 className="text-[8px] font-bold text-slate-800 tracking-wide mt-0.5 uppercase">(GBM GPI dan Anggota PGI)</h2>
            <h3 className="text-sm font-black text-slate-900 tracking-wider mt-0.5 uppercase">MAJELIS SINODE</h3>
            <p className="text-[8px] text-slate-600 font-medium mt-0.5">Jln. S. K. Lerik Kota Baru Telp. (0380) 8438423, Fax. 831182,</p>
            <p className="text-[8px] text-blue-700 font-bold mt-0.5">
              E-mail: <span className="underline">infokom.gmit@yahoo.com</span>, <span className="underline">sinodegmitkupang@gmail.com</span>, Website: <span className="underline">www.sinodegmit.or.id</span>
            </p>
          </div>
        </div>

        {/* Dynamic Body Content according to format */}
        {renderBodyContent()}
      </div>

      {/* Signatures & bottom board member banner */}
      <div className="mt-8 space-y-6">
        {/* Signature block */}
        {renderSignatures(letter.ttdType || 'WAKIL')}

        {/* Dynamic bottom board member banner */}
        <div 
          className={`border p-2.5 rounded-lg text-[8px] text-slate-800 text-center leading-relaxed ${
            printColored 
              ? 'border-black' 
              : 'bg-slate-50 border-slate-300'
          }`}
          style={printColored ? { backgroundColor: '#FF00FF' } : undefined}
          id="gmit-board-footer-box"
        >
          <p className="font-extrabold text-slate-950 uppercase tracking-wider border-b border-black/10 pb-0.5 mb-1">
            Susunan Majelis Sinode GMIT Periode 2024 – 2027 :
          </p>
          <p className="font-bold text-slate-900">
            <strong>Ketua:</strong> Pdt. Semuel B. Pandie, S.Th · <strong>Wakil Ketua:</strong> Pdt. Saneb Y. Ena Blegur, S.Th · <strong>Sekretaris:</strong> Pdt. Lay Abdi Karya Wenyi, M.Si · <strong>Wakil Sekretaris:</strong> Pdt. Zimrat M. S. Karmany, M.Th · <strong>Bendahara:</strong> Pnt. Yefta Sanam SE, MM
          </p>
          <p className="font-semibold text-slate-700 mt-0.5 italic">
            <strong>Anggota-Anggota:</strong> Pnt. Ir. Emelia J. Nomleni · Pnt. Dr. Fredrik A. Kande · Pnt. Dorce W. Bolla, SH · Pnt. Dr. Rolland Fanggidae, S.Si Teol, MM
          </p>
        </div>
      </div>
    </div>
  );
}
