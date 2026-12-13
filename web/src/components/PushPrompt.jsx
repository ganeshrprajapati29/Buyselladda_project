import { useEffect, useState } from 'react';
import { BellRing, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { pushSupported, registerPush } from '../lib/push';

// Asks logged-in users to turn on browser notifications (only when push is configured in admin)
export default function PushPrompt() {
  const { settings } = useApp();
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const cfg = settings?.push?.web;

  useEffect(() => {
    if (!user || !cfg || !pushSupported()) return;
    if (Notification.permission === 'granted') { registerPush(cfg); return; }
    let dismissed = false;
    try { dismissed = localStorage.getItem('bsa_push_dismissed') === '1'; } catch { /* ignore */ }
    if (Notification.permission === 'default' && !dismissed) {
      const t = setTimeout(() => setShow(true), 6000);
      return () => clearTimeout(t);
    }
  }, [user, cfg]);

  if (!show) return null;
  const later = () => { try { localStorage.setItem('bsa_push_dismissed', '1'); } catch { /* ignore */ } setShow(false); };
  return (
    <div className="fade-up fixed bottom-4 left-4 z-50 w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl">
      <button onClick={later} className="absolute right-2 top-2 rounded-full p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X className="h-4 w-4" /></button>
      <div className="flex gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-900"><BellRing className="h-6 w-6" /></span>
        <div>
          <div className="font-bold text-ink">Never miss a buyer</div>
          <p className="text-sm text-slate-500">Get instant alerts for new chats, offers and ad updates.</p>
          <div className="mt-3 flex gap-2">
            <button onClick={async () => { setShow(false); await registerPush(cfg, { ask: true }); }} className="btn-primary px-4 py-2">Turn on alerts</button>
            <button onClick={later} className="btn-ghost px-3 py-2">Later</button>
          </div>
        </div>
      </div>
    </div>
  );
}
