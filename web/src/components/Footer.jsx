import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Logo } from './ui';

const SOCIAL = {
  facebook: 'M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H7v4h2v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z',
  instagram: 'M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm5 5a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm0 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm5.5-3.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
  twitter: 'M4 3h4.5l4 5.6L17.2 3H20l-6.2 7.4L21 21h-4.5l-4.4-6.1L6.8 21H4l6.9-8.2z',
  youtube: 'M22 8.2s-.2-1.6-.9-2.3c-.9-.9-1.8-.9-2.3-1C15.6 4.7 12 4.7 12 4.7s-3.6 0-6.8.2c-.5.1-1.4.1-2.3 1C2.2 6.6 2 8.2 2 8.2S1.8 10 1.8 11.9v1.7c0 1.9.2 3.7.2 3.7s.2 1.6.9 2.3c.9.9 2 .9 2.5 1 1.8.2 7.6.2 7.6.2s3.6 0 6.8-.2c.5-.1 1.4-.1 2.3-1 .7-.7.9-2.3.9-2.3s.2-1.8.2-3.7v-1.7C22.2 10 22 8.2 22 8.2zM9.9 15.3V8.9l5.9 3.2z',
};

export default function Footer() {
  const { categories, setLocation, popular, pages, settings, allCities } = useApp();
  const social = settings?.social || {};
  const trending = allCities.filter((c) => !popular.some((p) => p.city === c.city)).slice(0, 6);
  const col = 'mb-4 text-xs font-extrabold uppercase tracking-[0.15em] text-ink';
  const link = 'text-sm text-slate-600 transition hover:text-brand-900 hover:translate-x-0.5 inline-block';
  return (
    <footer className="mt-16">
      <div className="border-t border-slate-200 bg-[#f2f4f5]">
        <div className="container-x grid grid-cols-2 gap-8 py-12 md:grid-cols-3 lg:grid-cols-5">
          <div>
            <h4 className={col}>Popular locations</h4>
            <ul className="space-y-2.5">{popular.slice(0, 6).map((c) => <li key={c.city}><Link to={`/ads?city=${c.city}`} onClick={() => setLocation(c)} className={link}>{c.city}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className={col}>Trending locations</h4>
            <ul className="space-y-2.5">{trending.map((c) => <li key={c.city}><Link to={`/ads?city=${c.city}`} onClick={() => setLocation(c)} className={link}>{c.city}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className={col}>Popular categories</h4>
            <ul className="space-y-2.5">{categories.slice(0, 6).map((c) => <li key={c._id}><Link to={`/category/${c.slug}`} className={link}>{c.name}</Link></li>)}</ul>
          </div>
          <div>
            <h4 className={col}>BuySellAdda</h4>
            <ul className="space-y-2.5">
              <li><Link to="/help" className={link}>Help center</Link></li>
              <li><Link to="/packages" className={link}>Sell faster – Premium</Link></li>
              {pages.filter((p) => p.showInFooter).map((p) => <li key={p.slug}><Link to={`/page/${p.slug}`} className={link}>{p.title}</Link></li>)}
            </ul>
          </div>
          <div className="col-span-2 md:col-span-1">
            <h4 className={col}>Follow us</h4>
            <div className="flex gap-2">
              {Object.entries(SOCIAL).map(([k, d]) => {
                const href = social[k];
                const icon = <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d={d} /></svg>;
                return href
                  ? <a key={k} href={href} target="_blank" rel="noreferrer" aria-label={k} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-brand-900 hover:text-white">{icon}</a>
                  : <span key={k} className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">{icon}</span>;
              })}
            </div>
            <a href={settings?.appLinks?.android || '#'} target={settings?.appLinks?.android ? '_blank' : undefined} rel="noreferrer" className="mt-5 inline-flex items-center gap-3 rounded-xl bg-ink px-4 py-2.5 text-white transition hover:bg-black">
              <svg viewBox="0 0 24 24" className="h-7 w-7"><path fill="#34A853" d="M3.6 2.2 13.4 12l-9.8 9.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1z" /><path fill="#FBBC04" d="m17 15.6-3.6-3.6L17 8.4l4.1 2.3c1.2.7 1.2 1.9 0 2.6z" /><path fill="#EA4335" d="M17 15.6 13.4 12l-9.8 9.8c.4.2.9.2 1.4-.1z" /><path fill="#4285F4" d="M17 8.4 5 2.3c-.5-.3-1-.3-1.4-.1L13.4 12z" /></svg>
              <span className="leading-tight"><span className="block text-[10px] uppercase text-slate-300">Get it on</span><span className="text-sm font-bold">Google Play</span></span>
            </a>
            <div className="mt-5 space-y-1.5 text-sm text-slate-600">
              {settings?.supportEmail && <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-2 hover:text-brand-900"><Mail className="h-4 w-4" />{settings.supportEmail}</a>}
              {settings?.supportPhone && <a href={`tel:${settings.supportPhone}`} className="flex items-center gap-2 hover:text-brand-900"><Phone className="h-4 w-4" />{settings.supportPhone}</a>}
            </div>
          </div>
        </div>
      </div>
      <div className="bg-ink">
        <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-sm text-slate-300 sm:flex-row">
          <div className="flex items-center gap-4"><Logo light /><span className="hidden text-slate-400 md:inline">Buy • Sell • Connect</span></div>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <Link to="/help" className="hover:text-white">Help</Link>
            <Link to="/page/terms" className="hover:text-white">Terms</Link>
            <Link to="/page/privacy" className="hover:text-white">Privacy</Link>
            <span>© {new Date().getFullYear()} BuySellAdda. All rights reserved.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
