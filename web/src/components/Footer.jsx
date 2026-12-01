import { Link } from 'react-router-dom';
import { Logo } from './ui';
import { POPULAR } from '../lib/locations';
import { useApp } from '../context/AppContext';

export default function Footer() {
  const { categories, setLocation } = useApp();
  return (
    <footer className="mt-12 bg-white">
      <div className="border-t border-slate-200 bg-slate-100">
        <div className="container-x grid grid-cols-2 gap-8 py-10 md:grid-cols-4">
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase text-slate-900">Popular locations</h4>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {POPULAR.slice(0, 6).map((c) => (
                <li key={c}><Link to={`/ads?city=${c}`} onClick={() => setLocation({ city: c, state: '' })} className="hover:text-brand-500">{c}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase text-slate-900">Categories</h4>
            <ul className="space-y-1.5 text-sm text-slate-600">
              {categories.slice(0, 6).map((c) => <li key={c._id}><Link to={`/category/${c.slug}`} className="hover:text-brand-500">{c.name}</Link></li>)}
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase text-slate-900">BuySellAdda</h4>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li><Link to="/page/about" className="hover:text-brand-500">About us</Link></li>
              <li><Link to="/page/safety" className="hover:text-brand-500">Safety tips</Link></li>
              <li><Link to="/page/contact" className="hover:text-brand-500">Contact us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-sm font-bold uppercase text-slate-900">Help</h4>
            <ul className="space-y-1.5 text-sm text-slate-600">
              <li><Link to="/page/help" className="hover:text-brand-500">Help center</Link></li>
              <li><Link to="/page/terms" className="hover:text-brand-500">Terms of use</Link></li>
              <li><Link to="/page/privacy" className="hover:text-brand-500">Privacy policy</Link></li>
            </ul>
          </div>
        </div>
      </div>
      <div className="bg-ink">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-4 text-sm text-slate-300 sm:flex-row">
          <Logo light />
          <span className="text-center">Buy • Sell • Connect — Har Deal, Ek Nayi Shuruaat · © {new Date().getFullYear()} BuySellAdda</span>
        </div>
      </div>
    </footer>
  );
}
