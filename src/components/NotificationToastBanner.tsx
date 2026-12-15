import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  BellRing, 
  X, 
  ArrowRight, 
  CheckCheck, 
  MessageSquare, 
  Clock, 
  AlertTriangle, 
  FileText, 
  Calendar, 
  Mail, 
  Sparkles,
  Copy,
  Check
} from 'lucide-react';
import { 
  ActiveToastNotification, 
  playNotificationSound, 
  showDesktopNotification 
} from '../utils/notificationService';

interface NotificationToastBannerProps {
  onNavigate?: (tabId: string) => void;
  onOpenLetter?: (letterId: string) => void;
  soundEnabled?: boolean;
}

export default function NotificationToastBanner({
  onNavigate,
  onOpenLetter,
  soundEnabled = true
}: NotificationToastBannerProps) {
  const [toasts, setToasts] = useState<ActiveToastNotification[]>([]);
  const [detailModalItem, setDetailModalItem] = useState<ActiveToastNotification | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  useEffect(() => {
    const handleShowToast = (event: Event) => {
      const customEvent = event as CustomEvent<ActiveToastNotification>;
      if (!customEvent.detail) return;

      const newToast = customEvent.detail;

      // Add to toast queue
      setToasts((prev) => {
        // Prevent exact duplicates within short window
        if (prev.some((t) => t.id === newToast.id || (t.title === newToast.title && t.message === newToast.message))) {
          return prev;
        }
        return [newToast, ...prev].slice(0, 3); // Keep maximum 3 stacked toasts
      });

      // Play audio chime if sound is enabled
      if (soundEnabled) {
        playNotificationSound();
      }

      // Also trigger browser desktop notification
      showDesktopNotification(newToast.title, newToast.message, () => {
        if (newToast.linkToTab && onNavigate) {
          onNavigate(newToast.linkToTab);
        }
      });
    };

    window.addEventListener('esurat_show_toast_notification', handleShowToast);
    return () => {
      window.removeEventListener('esurat_show_toast_notification', handleShowToast);
    };
  }, [soundEnabled, onNavigate]);

  const handleDismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleActionClick = (toast: ActiveToastNotification) => {
    handleDismissToast(toast.id);
    if (toast.linkToTab && onNavigate) {
      onNavigate(toast.linkToTab);
    }
    if (toast.relatedId && onOpenLetter) {
      onOpenLetter(toast.relatedId);
    }
  };

  const handleCopyMessage = (text: string) => {
    navigator.clipboard.writeText(text);
    setHasCopied(true);
    setTimeout(() => setHasCopied(false), 2000);
  };

  if (toasts.length === 0 && !detailModalItem) {
    return null;
  }

  return (
    <>
      {/* FLOATING TOAST STACK AT TOP RIGHT */}
      <aside 
        aria-label="Notifikasi Sistem E-Surat"
        className="fixed top-4 sm:top-5 right-3 sm:right-6 z-50 flex flex-col gap-3 max-w-sm sm:max-w-md w-[calc(100vw-1.5rem)] pointer-events-none"
      >
        {toasts.map((toast) => {
          return (
            <div
              key={toast.id}
              className="pointer-events-auto bg-white/98 backdrop-blur-md rounded-2xl border border-blue-300 shadow-2xl overflow-hidden transition-all duration-300 animate-slide-in-right ring-4 ring-blue-500/10"
              role="alert"
            >
              {/* Top Accent Bar with Category & Close */}
              <div className="bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#1A56B8] text-white px-3.5 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BellRing className="h-3.5 w-3.5 text-sky-300" />
                  <span className="text-[11px] font-black uppercase tracking-wider">
                    Notifikasi Aktif E-Surat
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-blue-200 font-mono tabular-nums">
                    {toast.timestamp}
                  </span>
                  <button
                    onClick={() => handleDismissToast(toast.id)}
                    className="p-1 hover:bg-white/20 rounded-md text-white/80 hover:text-white transition cursor-pointer ml-1"
                    title="Tutup Notifikasi"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Toast Body */}
              <div className="p-3.5 sm:p-4 space-y-2.5">
                {/* Title */}
                <div className="flex items-start gap-2.5">
                  <div className="p-2 bg-blue-50 text-blue-700 border border-blue-100 rounded-xl shrink-0 mt-0.5">
                    {toast.type === 'DISPOSISI_DEADLINE' ? (
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                    ) : toast.type === 'DISPOSISI_BARU' ? (
                      <Clock className="h-4 w-4 text-amber-600" />
                    ) : toast.type === 'SURAT_MASUK_BARU' ? (
                      <FileText className="h-4 w-4 text-blue-600" />
                    ) : toast.type === 'SURAT_KELUAR_BARU' ? (
                      <Mail className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Sparkles className="h-4 w-4 text-sky-600" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-extrabold text-xs sm:text-sm text-slate-900 leading-tight">
                      {toast.title}
                    </h4>
                    <span className="inline-block text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md mt-1 uppercase tracking-wide">
                      {toast.type ? toast.type.replace('_', ' ') : 'PESAN SISTEM'}
                    </span>
                  </div>
                </div>

                {/* PROMINENT DISPLAY OF MESSAGE CONTENT (ISI PESAN DITAMPILKAN) */}
                <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3">
                  <div className="flex items-center justify-between text-[10px] font-extrabold text-slate-500 uppercase tracking-wider mb-1">
                    <span className="flex items-center gap-1.5 text-blue-800">
                      <MessageSquare className="h-3 w-3 text-blue-600" />
                      Isi Pesan Notifikasi:
                    </span>
                    <button
                      onClick={() => setDetailModalItem(toast)}
                      className="text-[9px] text-blue-600 hover:text-blue-800 font-bold underline cursor-pointer"
                    >
                      Buka Pesan Penuh ↗
                    </button>
                  </div>
                  <p className="text-xs font-semibold text-slate-800 leading-relaxed break-words whitespace-pre-line">
                    "{toast.message}"
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    onClick={() => setDetailModalItem(toast)}
                    className="text-[11px] font-bold text-slate-600 hover:text-blue-800 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 transition cursor-pointer"
                  >
                    Detail Lengkap
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDismissToast(toast.id)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-700 px-2 py-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                    >
                      Abaikan
                    </button>
                    {toast.linkToTab && (
                      <button
                        onClick={() => handleActionClick(toast)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                      >
                        <span>Buka {toast.linkToTab.replace('-', ' ')}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </aside>

      {/* DETAIL MODAL: BACA ISI PESAN LENGKAP */}
      {detailModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-fade-in">
          <div 
            className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-blue-100 overflow-hidden transform transition-all animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="bg-gradient-to-r from-[#0A234B] via-[#123A78] to-[#174EA6] text-white p-4 sm:p-5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-blue-500/40 border border-white/20 text-white rounded-xl">
                  <Bell className="h-5 w-5 text-sky-200" />
                </div>
                <div>
                  <span className="text-[10px] font-bold text-sky-300 uppercase tracking-widest block">
                    Pusat Notifikasi & Pesan GMIT
                  </span>
                  <h3 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                    {detailModalItem.title}
                  </h3>
                </div>
              </div>
              <button
                onClick={() => setDetailModalItem(null)}
                className="p-1.5 text-blue-200 hover:text-white rounded-lg hover:bg-white/10 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-5 sm:p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Meta Tags */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-bold uppercase px-2.5 py-1 bg-blue-50 text-blue-700 rounded-md border border-blue-100">
                  {detailModalItem.type ? detailModalItem.type.replace('_', ' ') : 'NOTIFIKASI'}
                </span>
                <span className="text-[10px] font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md tabular-nums">
                  Waktu Diterima: {detailModalItem.timestamp}
                </span>
              </div>

              {/* PROMINENT ISI PESAN BOX */}
              <div className="bg-gradient-to-br from-blue-50/80 to-sky-50/50 border border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-blue-950 uppercase tracking-wider">
                    <MessageSquare className="h-4 w-4 text-blue-600" />
                    <span>Isi Pesan Notifikasi Lengkap:</span>
                  </div>
                  <button
                    onClick={() => handleCopyMessage(detailModalItem.message)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 bg-white hover:bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200 transition cursor-pointer shadow-2xs"
                  >
                    {hasCopied ? (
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
                  {detailModalItem.message}
                </div>
              </div>

              {/* Informational Guidance */}
              <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3 text-xs text-blue-950 space-y-1">
                <span className="font-bold block">Petunjuk Tindak Lanjut:</span>
                <p className="text-[11px] text-slate-600 leading-relaxed font-normal">
                  Pesan dan notifikasi ini dikirimkan otomatis oleh sistem persuratan Sinode GMIT. Anda dapat langsung membuka menu terkait untuk merespons, menindaklanjuti, atau menyelesaikan berkas.
                </p>
              </div>
            </div>

            {/* Footer Buttons */}
            <div className="p-4 bg-blue-50/40 border-t border-blue-100 flex items-center justify-between gap-3">
              <button
                onClick={() => setDetailModalItem(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 bg-white border border-slate-300 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                Tutup Pesan
              </button>

              {detailModalItem.linkToTab && (
                <button
                  onClick={() => {
                    const item = detailModalItem;
                    setDetailModalItem(null);
                    handleActionClick(item);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white rounded-xl text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <span>Buka Menu {detailModalItem.linkToTab.replace('-', ' ')}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
