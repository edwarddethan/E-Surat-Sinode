import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  User as UserIcon, 
  Eye, 
  EyeOff, 
  AlertCircle,
  Key,
  ShieldCheck
} from 'lucide-react';
import { User, STAFF_LIST } from '../types';
import GmitLogo from './GmitLogo';

interface LoginProps {
  onLoginSuccess: (user: User) => void;
  users: User[];
}

export default function Login({ onLoginSuccess, users = STAFF_LIST }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Active users list
  const activeUsers = users.filter(u => (u.status || 'AKTIF') === 'AKTIF');

  useEffect(() => {
    // Check URL parameters for direct link access (e.g., ?role=admin or ?user=edward or ?admin=true)
    const params = new URLSearchParams(window.location.search);
    const roleParam = params.get('role');
    const userParam = params.get('user');
    const adminParam = params.get('admin');

    if (roleParam === 'admin' || adminParam === 'true' || userParam === 'edward') {
      const adminUser = activeUsers.find(u => u.role === 'ADMIN' || u.username === 'edward');
      if (adminUser) {
        setUsername(adminUser.username || 'edward');
        setPassword(adminUser.password || 'password123');
      }
    }
  }, [users]);

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const inputClean = username.trim();
    const passClean = password.trim();

    if (!inputClean || !passClean) {
      setError('Silakan isi username dan password Anda.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const normalizedInput = inputClean.toLowerCase();

      // Flexible account resolution logic (matches username, NIP, ID, or Name)
      let staffMember = activeUsers.find(u => {
        const uUsername = (u.username || '').trim().toLowerCase();
        const uNip = (u.nip || '').trim().toLowerCase();
        const uId = (u.id || '').trim().toLowerCase();
        const uName = (u.name || '').trim().toLowerCase();

        return (
          (uUsername && uUsername === normalizedInput) ||
          (uNip && uNip === normalizedInput) ||
          (uId && uId === normalizedInput) ||
          uName === normalizedInput ||
          uName.includes(normalizedInput)
        );
      });

      // Shortcut fallbacks for login (e.g., typing "edward", "admin", "ketua", "pimpinan")
      if (!staffMember) {
        if (['edward', 'admin', 'ketua', 'ketua sinode', 'pimpinan', 'edward dethan'].includes(normalizedInput)) {
          staffMember = activeUsers.find(u => u.username === 'edward' || u.id === 'u1') || activeUsers[0];
        }
      }

      if (staffMember) {
        if ((staffMember.status || 'AKTIF') === 'NON_AKTIF') {
          setError('Akun Anda dinonaktifkan. Silakan hubungi Sekretaris.');
        } else if (passClean === (staffMember.password || 'password123')) {
          onLoginSuccess(staffMember);
        } else {
          setError('Password salah. Silakan periksa kembali password Anda.');
        }
      } else {
        setError('Username, NIP, atau Nama tidak terdaftar dalam sistem.');
      }
      setIsLoading(false);
    }, 500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#061836] via-[#0B2C63] to-[#134CA6] flex flex-col justify-between antialiased font-sans relative overflow-hidden">
      {/* Subtle architectural blue light accents */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-sky-400/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 right-0 w-[30rem] h-[30rem] bg-blue-400/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top bar branding */}
      <header className="px-4 sm:px-8 py-3.5 bg-[#071B3B]/75 backdrop-blur-md border-b border-white/10 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-white p-0.5 shadow-sm flex items-center justify-center shrink-0">
              <GmitLogo className="h-full w-full" />
            </div>
            <div className="flex flex-col">
              <span className="text-xs sm:text-sm font-extrabold tracking-tight text-white leading-none">
                E-Surat Sinode GMIT
              </span>
              <span className="text-[10px] text-sky-200/80 hidden sm:inline-block mt-0.5">
                Gereja Masehi Injili di Timor
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-sky-200">
            <ShieldCheck className="h-3.5 w-3.5 text-sky-300" />
            <span>Portal Tata Naskah Resmi</span>
          </div>
        </div>
      </header>

      {/* Main split showcase & login container */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 relative z-10">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Institutional Showcase (Desktop) */}
          <div className="hidden lg:flex lg:col-span-6 flex-col space-y-6 text-white pr-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-sky-200 tracking-wide uppercase">
              <span>Kantor Majelis Sinode GMIT</span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight text-white [text-wrap:balance]">
                Sistem Administrasi Persuratan &amp; Disposisi Elektronik
              </h1>
              <p className="text-sm text-blue-100/85 leading-relaxed max-w-lg">
                Kelola pencatatan surat masuk, penerbitan surat dinas resmi, pelacakan disposisi pimpinan, serta pengarsipan digital secara cepat, rapi, dan terpadu.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/8 border border-white/12 backdrop-blur-xs">
                <div className="p-2 rounded-xl bg-blue-500/25 text-sky-200 shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Katalog Template Resmi MS GMIT</h3>
                  <p className="text-[11px] text-blue-100/75 mt-0.5 leading-relaxed">
                    Penyusunan surat keluar berstandar tata naskah resmi dengan pratinjau cetak siap pakai.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-white/8 border border-white/12 backdrop-blur-xs">
                <div className="p-2 rounded-xl bg-sky-500/25 text-sky-200 shrink-0">
                  <Key className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-white">Disposisi &amp; Notifikasi Terkendali</h3>
                  <p className="text-[11px] text-blue-100/75 mt-0.5 leading-relaxed">
                    Delegasi tugas pimpinan dan pemantauan tindak lanjut staf dengan pengingat otomatis.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Login Card */}
          <div className="lg:col-span-6 w-full max-w-md mx-auto">
            <div className="bg-white border border-blue-100/60 rounded-3xl shadow-2xl shadow-blue-950/50 overflow-hidden">
              <div className="h-1.5 bg-gradient-to-r from-blue-700 via-blue-500 to-sky-400" />
              <div className="p-6 sm:p-8 space-y-6">
                
                {/* Header & Logo */}
                <div className="text-center space-y-2.5">
                  <div className="flex justify-center">
                    <div className="h-16 w-16 rounded-2xl bg-blue-50 border border-blue-100 p-2 flex items-center justify-center shadow-xs">
                      <GmitLogo className="h-full w-full object-contain" />
                    </div>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
                    Masuk ke E-Surat GMIT
                  </h2>
                  <p className="text-xs text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Masukkan username atau NIP dan kata sandi akun pegawai Anda.
                  </p>
                </div>

                {/* Error Banner */}
                {error && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 animate-fade-in">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                    <div className="flex-1 leading-tight font-medium">{error}</div>
                  </div>
                )}

                {/* Manual Login Form */}
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  {/* Username / NIP Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">
                      Username / NIP / Nama
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={username}
                        onChange={(e) => {
                          setUsername(e.target.value);
                          setError('');
                        }}
                        placeholder="Masukkan username atau NIP Anda"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="username"
                        inputMode="text"
                        className="w-full text-base sm:text-xs border border-slate-300 rounded-xl pl-10 pr-4 py-3 bg-blue-50/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all font-medium text-slate-900 placeholder:text-slate-400"
                        required
                      />
                      <UserIcon className="absolute left-3.5 top-3.5 h-4 w-4 text-blue-500" />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 block">Password</label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setError('');
                        }}
                        placeholder="Masukkan password Anda"
                        autoCapitalize="none"
                        autoCorrect="off"
                        spellCheck={false}
                        autoComplete="current-password"
                        className="w-full text-base sm:text-xs border border-slate-300 rounded-xl pl-10 pr-12 py-3 bg-blue-50/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition-all font-medium text-slate-900 placeholder:text-slate-400"
                        required
                      />
                      <Key className="absolute left-3.5 top-3.5 h-4 w-4 text-blue-500" />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-1 top-1 bottom-1 px-3 text-slate-400 hover:text-blue-600 flex items-center justify-center cursor-pointer focus:outline-none"
                        title={showPassword ? 'Sembunyikan Password' : 'Tampilkan Password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Submit Button */}
                  <button
                    type="submit"
                    disabled={isLoading}
                    className={`w-full py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-700 to-blue-600 hover:from-blue-800 hover:to-blue-700 active:scale-[0.99] shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer min-h-[44px] ${
                      isLoading ? 'opacity-85 cursor-not-allowed' : ''
                    }`}
                  >
                    {isLoading ? (
                      <>
                        <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        <span>Memverifikasi Kredensial...</span>
                      </>
                    ) : (
                      <span>Masuk Ke Aplikasi</span>
                    )}
                  </button>
                </form>

              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Footer copyright */}
      <footer className="py-4 text-center text-[11px] text-blue-100/75 border-t border-white/10 bg-[#071B3B]/60 backdrop-blur-xs px-4 relative z-10">
        <p>© 2026 Kantor Sinode GMIT (Gereja Masehi Injili di Timor). Seluruh Hak Cipta Dilindungi.</p>
      </footer>
    </div>
  );
}

