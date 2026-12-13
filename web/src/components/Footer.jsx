import { Link } from 'react-router-dom';
import { Mail, Phone } from 'lucide-react';
import { Logo } from './ui';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { categories, setLocation, popular, pages, settings } = useApp();
  const social = settings?.social || {};
  const socials = [[social.facebook, 'Facebook'], [social.instagram, 'Instagram'], [social.twitter, 'X'], [social.youtube, 'YouTube']].filter(([u]) => u);
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="container-x grid grid-cols-2 gap-8 py-12 md:grid-cols-5">
        <div className="col-span-2">
          <Logo />
          <p className="mt-3 max-w-sm text-sm text-slate-500">Buy • Sell • Connect — {settings?.tagline || 'Har Deal, Ek Nayi Shuruaat'}. India's friendly marketplace for everything you need.</p>
          <div className="mt-4 space-y-1.5 text-sm text-slate-600">
            {settings?.supportEmail && <a href={`mailto:${settings.supportEmail}`} className="flex items-center gap-2 hover:text-brand-900"><Mail className="h-4 w-4" />{settings.supportEmail}</a>}
            {settings?.supportPhone && <a href={`tel:${settings.supportPhone}`} className="flex items-center gap-2 hover:text-brand-900"><Phone className="h-4 w-4" />{settings.supportPhone}</a>}
          </div>
          {socials.length > 0 && <div className="mt-4 flex gap-2">{socials.map(([u, label]) => <a key={u} href={u} target="_blank" rel="noreferrer" className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-brand-900 hover:text-white">{label}</a>)}</div>}
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink">Popular locations</h4>
          <ul className="space-y-2 text-sm text-slate-600">
            {popular.slice(0, 6).map((c) => <li key={c.city}><Link to={`/ads?city=${c.city}`} onClick={() => setLocation(c)} className="hover:text-brand-900">{c.city}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink">Categories</h4>
          <ul className="space-y-2 text-sm text-slate-600">
            {categories.slice(0, 6).map((c) => <li key={c._id}><Link to={`/category/${c.slug}`} className="hover:text-brand-900">{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink">Help & legal</h4>
          <ul className="space-y-2 text-sm text-slate-600">
            <li><Link to="/help" className="hover:text-brand-900">Help center & FAQs</Link></li>
            <li><Link to="/packages" className="hover:text-brand-900">Premium packages</Link></li>
            {pages.filter((p) => p.showInFooter).map((p) => <li key={p.slug}><Link to={`/page/${p.slug}`} className="hover:text-brand-900">{p.title}</Link></li>)}
          </ul>
        </div>
      </div>
      <div className="bg-ink">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-4 text-sm text-slate-300 sm:flex-row">
          <Logo light />
          <span className="text-center">© {new Date().getFullYear()} BuySellAdda. All rights reserved.</span>
        </div>
      </div>
    </footer>
  );
}
