import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Clock, Crosshair, Globe2, Loader2, MapPin, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { Modal } from './ui';
import { useApp } from '../context/AppContext';

const label = (l) => (l ? `${l.city}${l.state ? ', ' + l.state : ''}` : 'India');

// List shared by the desktop dropdown and the mobile sheet
function LocationList({ q, onChoose }) {
  const { allCities, popular, recentLocs, detectLocation, detecting } = useApp();
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return null;
    const starts = allCities.filter((c) => c.city.toLowerCase().startsWith(s));
    const rest = allCities.filter((c) => !c.city.toLowerCase().startsWith(s) && (c.city.toLowerCase().includes(s) || c.state.toLowerCase().includes(s)));
    return [...starts, ...rest].slice(0, 40);
  }, [q, allCities]);

  const useCurrent = async () => {
    try {
      const l = await detectLocation();
      toast.success(`Location set to ${l.city}`);
      onChoose(l, true);
    } catch (e) { toast.error(e.message); }
  };

  const Row = ({ c, icon: I = MapPin }) => (
    <button onClick={() => onChoose(c)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-brand-50 hover:text-brand-900">
      <I className="h-4 w-4 shrink-0 text-slate-400" />
      <span className="truncate">{c.city}<span className="text-slate-500">, {c.state}</span></span>
    </button>
  );

  return (
    <div>
      <button onClick={useCurrent} disabled={detecting} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-brand-50">
        {detecting ? <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-500" /> : <Crosshair className="h-5 w-5 shrink-0 text-brand-500" />}
        <span>
          <span className="block text-sm font-bold text-brand-500">{detecting ? 'Detecting your location…' : 'Use current location'}</span>
          <span className="block text-xs text-slate-500">Allow location access to see ads near you</span>
        </span>
      </button>
      <div className="border-t border-slate-100" />
      {results ? (
        <>
          <div className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Results</div>
          {results.map((c) => <Row key={c.city + c.state} c={c} />)}
          {!results.length && <p className="px-4 py-5 text-sm text-slate-500">No matching city. Try another name.</p>}
        </>
      ) : (
        <>
          {recentLocs.length > 0 && (
            <>
              <div className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Recently used</div>
              {recentLocs.map((c) => <Row key={'r' + c.city + c.state} c={c} icon={Clock} />)}
            </>
          )}
          <div className="px-4 pb-1 pt-3 text-[11px] font-bold uppercase tracking-wider text-slate-400">Popular locations</div>
          <button onClick={() => onChoose(null)} className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-brand-50 hover:text-brand-900">
            <Globe2 className="h-4 w-4 text-slate-400" />All India
          </button>
          {popular.map((c) => <Row key={c.city + c.state} c={c} />)}
        </>
      )}
    </div>
  );
}

// Desktop: OLX style location box that turns into a search field with a dropdown
export function LocationBox({ className = '' }) {
  const { location, setLocation } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const ref = useRef(null);
  const input = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const key = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', key); };
  }, [open]);

  const choose = (l, already) => { if (!already) setLocation(l); setOpen(false); setQ(''); };

  return (
    <div ref={ref} className={`relative ${className}`}>
      <div onClick={() => { setOpen(true); setTimeout(() => input.current?.focus(), 0); }}
        className={`flex h-12 cursor-text items-center gap-2 rounded-full border-2 bg-white px-4 transition ${open ? 'border-brand-500 ring-4 ring-brand-500/10' : 'border-slate-200 hover:border-brand-500'}`}>
        <MapPin className="h-5 w-5 shrink-0 text-brand-500" />
        {open ? (
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search city, area or state" className="min-w-0 flex-1 bg-transparent text-sm outline-none" />
        ) : (
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{label(location)}</span>
        )}
        {open && q ? <button onClick={(e) => { e.stopPropagation(); setQ(''); input.current?.focus(); }} aria-label="Clear"><X className="h-4 w-4 text-slate-400" /></button>
          : <ChevronDown className={`h-4 w-4 shrink-0 text-slate-500 transition ${open ? 'rotate-180' : ''}`} />}
      </div>
      {open && (
        <div className="fade-up absolute left-0 top-full z-[60] mt-2 max-h-[70vh] w-[22rem] overflow-y-auto rounded-2xl border border-slate-200 bg-white pb-2 shadow-[0_24px_50px_-12px_rgba(11,27,63,0.35)]">
          <LocationList q={q} onChoose={choose} />
        </div>
      )}
    </div>
  );
}

// Mobile / small screens: full sheet
export default function LocationPicker({ open, onClose }) {
  const { setLocation } = useApp();
  const [q, setQ] = useState('');
  const choose = (l, already) => { if (!already) setLocation(l); setQ(''); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title="Choose location">
      <div className="relative -mx-5 -mt-5 border-b border-slate-100 px-5 py-3">
        <Search className="absolute left-8 top-6 h-4 w-4 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} className="input rounded-full pl-9" placeholder="Search city, area or state" />
      </div>
      <div className="-mx-5 -mb-5"><LocationList q={q} onChoose={choose} /></div>
    </Modal>
  );
}
