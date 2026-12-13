import toast from 'react-hot-toast';
import { playNotify } from './sound';
import api from './api';

const supported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && window.isSecureContext;

// Registers this browser for Firebase push using the config set in Admin > Integrations
export async function registerPush(cfg, { ask = false } = {}) {
  if (!cfg || !supported()) return false;
  if (Notification.permission === 'denied') return false;
  if (Notification.permission === 'default') {
    if (!ask) return false;
    if ((await Notification.requestPermission()) !== 'granted') return false;
  }
  try {
    const { vapidKey, ...firebaseConfig } = cfg;
    const reg = await navigator.serviceWorker.register(`/firebase-messaging-sw.js?config=${encodeURIComponent(JSON.stringify(firebaseConfig))}`);
    const [{ initializeApp, getApps }, { getMessaging, getToken, onMessage }] = await Promise.all([import('firebase/app'), import('firebase/messaging')]);
    const app = getApps()[0] || initializeApp(firebaseConfig);
    const messaging = getMessaging(app);
    const token = await getToken(messaging, { vapidKey, serviceWorkerRegistration: reg });
    if (!token) return false;
    await api.post('/auth/push-token', { token, platform: 'web' });
    onMessage(messaging, (p) => { playNotify(); toast(p.notification?.title || 'New notification', { icon: '🔔' }); });
    return true;
  } catch (e) {
    console.warn('Push registration failed', e?.message);
    return false;
  }
}

export const pushSupported = supported;
