import { useApp } from '../context/AppContext';
import { playStoreUrl } from '../lib/links';

export default function PlayBadge({ className = '' }) {
  const { settings } = useApp();
  return (
    <a href={playStoreUrl(settings)} target="_blank" rel="noreferrer" aria-label="Get it on Google Play"
      className={`inline-flex items-center gap-3 rounded-xl bg-ink px-4 py-2.5 text-white transition hover:-translate-y-0.5 hover:bg-black hover:shadow-lg ${className}`}>
      <svg viewBox="0 0 24 24" className="h-7 w-7"><path fill="#34A853" d="M3.6 2.2 13.4 12l-9.8 9.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1z" /><path fill="#FBBC04" d="m17 15.6-3.6-3.6L17 8.4l4.1 2.3c1.2.7 1.2 1.9 0 2.6z" /><path fill="#EA4335" d="M17 15.6 13.4 12l-9.8 9.8c.4.2.9.2 1.4-.1z" /><path fill="#4285F4" d="M17 8.4 5 2.3c-.5-.3-1-.3-1.4-.1L13.4 12z" /></svg>
      <span className="text-left leading-tight"><span className="block text-[10px] uppercase tracking-wide text-slate-300">Get it on</span><span className="text-sm font-bold">Google Play</span></span>
    </a>
  );
}
