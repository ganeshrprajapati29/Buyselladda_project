import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, Search, TrendingUp, X } from 'lucide-react';
import api from '../lib/api';
import { useApp } from '../context/AppContext';

const KEY = 'bsa_searches';
const readRecent = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const TRENDING = ['iPhone', 'Royal Enfield', 'Swift', 'Sofa', '2 BHK flat', 'MacBook'];

export default function SearchBox({ className = '' }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { location } = useApp();
  const [q, setQ] = useState(params.get('q') || '');
  const [open, setOpen] = useState(false);
  const [sugg, setSugg] = useState({ suggestions: [], categories: [] });
  const [recent, setRecent] = useState(readRecent);
  const [hi, setHi] = useState(-1);
  const box = useRef(null);

  useEffect(() => { setQ(params.get('q') || ''); }, [params]);
  useEffect(() => {
    const close = (e) => box.current && !box.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setSugg({ suggestions: [], categories: [] }); return; }
    const t = setTimeout(() => api.get('/ads/meta/suggest', { params: { q: term } }).then(({ data }) => setSugg(data)).catch(() => {}), 180);
    return () => clearTimeout(t);
  }, [q]);

  const go = (term, categorySlug) => {
    const value = (term ?? q).trim();
    if (value) {
      const next = [value, ...recent.filter((r) => r.toLowerCase() !== value.toLowerCase())].slice(0, 6);
      setRecent(next);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
    }
    const sp = new URLSearchParams();
    if (value && !categorySlug) sp.set('q', value);
    if (location?.city) sp.set('city', location.city);
    setOpen(false);
    navigate(categorySlug ? `/category/${categorySlug}?${sp}` : `/ads?${sp}`);
  };

  const items = q.trim().length >= 2
    ? [...sugg.suggestions.map((s) => ({ type: 'q', label: s })), ...sugg.categories.map((c) => ({ type: 'c', label: c.name, slug: c.slug }))]
    : [...recent.map((r) => ({ type: 'r', label: r })), ...TRENDING.filter((t) => !recent.includes(t)).slice(0, 6 - Math.min(recent.length, 3)).map((t) => ({ type: 't', label: t }))];

  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setHi((h) => Math.min(h + 1, items.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setHi((h) => Math.max(h - 1, -1)); }
    if (e.key === 'Enter' && hi >= 0 && items[hi]) { e.preventDefault(); const it = items[hi]; go(it.type === 'c' ? '' : it.label, it.slug); }
    if (e.key === 'Escape') setOpen(false);
  };

  return (
    <div ref={box} className={`relative ${className}`}>
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="flex h-12 overflow-hidden rounded-xl border-2 border-brand-900 bg-white shadow-sm focus-within:ring-4 focus-within:ring-brand-100">
        <Search className="ml-3 h-5 w-5 self-center text-slate-400" />
        <input
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(-1); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder='Search "iPhone", "Swift", "2 BHK"...'
          className="min-w-0 flex-1 px-2 text-sm outline-none"
          aria-label="Search"
        />
        {q && <button type="button" onClick={() => setQ('')} className="px-2 text-slate-400 hover:text-slate-600" aria-label="Clear"><X className="h-4 w-4" /></button>}
        <button className="flex w-14 items-center justify-center bg-brand-900 text-white hover:bg-brand-700" aria-label="Search"><Search className="h-5 w-5" /></button>
      </form>
      {open && items.length > 0 && (
        <div className="fade-up absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white py-2 shadow-2xl">
          {q.trim().length < 2 && recent.length > 0 && <div className="px-4 pb-1 pt-1 text-[11px] font-bold uppercase tracking-wide text-slate-400">Recent & trending</div>}
          {items.map((it, i) => (
            <button
              key={it.type + it.label}
              onMouseEnter={() => setHi(i)}
              onClick={() => go(it.type === 'c' ? '' : it.label, it.slug)}
              className={`flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm ${hi === i ? 'bg-brand-50' : ''}`}
            >
              {it.type === 'r' ? <Clock className="h-4 w-4 text-slate-400" /> : it.type === 't' ? <TrendingUp className="h-4 w-4 text-accent-500" /> : <Search className="h-4 w-4 text-slate-400" />}
              <span className="flex-1 truncate">{it.type === 'c' ? <>in <b className="text-brand-900">{it.label}</b></> : it.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
