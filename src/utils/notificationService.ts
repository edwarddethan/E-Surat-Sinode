// Utility service for audio chimes, browser desktop notifications, and event triggers

export interface ActiveToastNotification {
  id: string;
  title: string;
  message: string;
  type?: 'DISPOSISI_BARU' | 'DISPOSISI_DEADLINE' | 'SURAT_MASUK_BARU' | 'SURAT_KELUAR_BARU' | 'PENGINGAT_MANUAL' | 'MEMO_STAF' | 'SISTEM';
  timestamp: string;
  linkToTab?: string;
  relatedId?: string;
}

/**
 * Play pleasant synthesized audio chime using Web Audio API (zero external assets needed)
 */
export const playNotificationSound = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    // Resume context if suspended (browser autoplay policy)
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    
    // First tone (pleasant harmonic D5 = 587.33 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.12); // ramps to A5

    gain1.gain.setValueAtTime(0.18, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.38);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 0.4);

    // Second gentle sparkle harmonic (1318.51 Hz = E6)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(1174.66, now + 0.08);

    gain2.gain.setValueAtTime(0.12, now + 0.08);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc2.start(now + 0.08);
    osc2.stop(now + 0.5);
  } catch (err) {
    // Graceful fallback if audio context is blocked
    console.debug('Audio chime notification suppressed by browser autoplay', err);
  }
};

/**
 * Check if browser supports Desktop Notifications
 */
export const isDesktopNotificationSupported = (): boolean => {
  return typeof window !== 'undefined' && 'Notification' in window;
};

/**
 * Get current Desktop Notification permission
 */
export const getDesktopNotificationPermission = (): NotificationPermission | 'unsupported' => {
  if (!isDesktopNotificationSupported()) return 'unsupported';
  return Notification.permission;
};

/**
 * Request Desktop Notification permission
 */
export const requestDesktopNotificationPermission = async (): Promise<NotificationPermission | 'unsupported'> => {
  if (!isDesktopNotificationSupported()) return 'unsupported';
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch (error) {
    console.error('Error requesting notification permission:', error);
    return Notification.permission;
  }
};

/**
 * Show a native OS/Browser notification with title and full message content displayed
 */
export const showDesktopNotification = (title: string, message: string, onClick?: () => void) => {
  if (!isDesktopNotificationSupported()) return;
  if (Notification.permission !== 'granted') return;

  try {
    const notif = new Notification(title, {
      body: message, // ISI PESAN DITAMPILKAN
      icon: '/favicon.ico',
      tag: 'esurat-gmit-' + Date.now(),
      silent: true // We handle our own pleasant audio chime
    });

    if (onClick) {
      notif.onclick = () => {
        window.focus();
        onClick();
      };
    }
  } catch (e) {
    console.warn('Could not display desktop notification:', e);
  }
};

/**
 * Global Custom Event dispatcher to trigger in-app notification toasts anywhere in the app
 */
export const triggerAppNotification = (detail: {
  title: string;
  message: string;
  type?: ActiveToastNotification['type'];
  linkToTab?: string;
  relatedId?: string;
}) => {
  const notifItem: ActiveToastNotification = {
    id: `toast-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    title: detail.title,
    message: detail.message,
    type: detail.type || 'SISTEM',
    timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
    linkToTab: detail.linkToTab,
    relatedId: detail.relatedId
  };

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('esurat_show_toast_notification', { detail: notifItem }));
  }
};
