import { useEffect } from 'react';
import { Loader2, Search, X } from 'lucide-react';

export const Loader = ({ full }) => (
  <div className={`flex items-center justify-center text-brand-900 ${full ? 'h-screen' : 'py-16'}`}><Loader2 className="h-7 w-7 animate-spin" /></div>
);

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`max-h-[90vh] w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-y-auto rounded-2xl bg-white shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h3 className="text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, children }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm" onMouseDown={onClose}>
      <div className="h-full w-full max-w-2xl overflow-y-auto bg-white shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white px-5 py-4">
          <h3 className="truncate text-lg font-bold text-ink">{title}</h3>
          <button onClick={onClose} className="rounded-full p-1 hover:bg-slate-100" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

const STATUS = {
  active: 'bg-green-100 text-green-700', pending: 'bg-amber-100 text-amber-700', rejected: 'bg-red-100 text-red-700',
  sold: 'bg-slate-200 text-slate-700', inactive: 'bg-slate-100 text-slate-500', expired: 'bg-orange-100 text-orange-700',
  open: 'bg-blue-100 text-blue-700', resolved: 'bg-green-100 text-green-700', dismissed: 'bg-slate-100 text-slate-500', closed: 'bg-slate-100 text-slate-500',
  paid: 'bg-green-100 text-green-700', created: 'bg-amber-100 text-amber-700', failed: 'bg-red-100 text-red-700', refunded: 'bg-purple-100 text-purple-700', cancelled: 'bg-slate-100 text-slate-500',
  featured: 'bg-orange-100 text-orange-700', boost: 'bg-blue-100 text-blue-700', bundle: 'bg-green-100 text-green-700', ad_slots: 'bg-violet-100 text-violet-700',
};
export const Badge = ({ s, children }) => <span className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold capitalize ${STATUS[s] || 'bg-slate-100 text-slate-600'}`}>{children || String(s).replace('_', ' ')}</span>;

export function Pager({ page, pages, total, onPage }) {
  if (!pages || pages <= 1) return total ? <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{total} records</div> : null;
  return (
    <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-4 py-3 text-sm">
      <span className="text-xs text-slate-500">{total} records</span>
      <div className="flex items-center gap-2">
        <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn-light">Prev</button>
        <span>Page {page} / {pages}</span>
        <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="btn-light">Next</button>
      </div>
    </div>
  );
}

export function PageHead({ title, subtitle, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-black tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function SearchInput({ value, onChange, onSubmit, placeholder = 'Search', className = 'w-60' }) {
  return (
    <form onSubmit={(e) => { e.preventDefault(); onSubmit?.(); }} className={`relative ${className}`}>
      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="input pl-9" />
    </form>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="mb-4 flex flex-wrap gap-1.5">
      {tabs.map(([v, l, n]) => (
        <button key={v} onClick={() => onChange(v)} className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${value === v ? 'bg-brand-900 text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-brand-500'}`}>
          {l}{n != null && <span className={`ml-1.5 rounded-full px-1.5 text-xs ${value === v ? 'bg-white/20' : 'bg-slate-100'}`}>{n}</span>}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 text-sm">
      <span onClick={() => onChange(!checked)} className={`relative h-6 w-11 rounded-full transition ${checked ? 'bg-brand-900' : 'bg-slate-300'}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
      {label}
    </label>
  );
}

export const Empty = ({ text = 'Nothing here yet' }) => <div className="py-14 text-center text-sm text-slate-500">{text}</div>;

export function Stat({ icon: I, label, value, sub, tone = 'bg-blue-100 text-blue-700' }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${tone}`}><I className="h-6 w-6" /></div>
      <div className="min-w-0">
        <div className="truncate text-2xl font-black text-ink">{value}</div>
        <div className="text-sm text-slate-500">{label}</div>
        {sub && <div className="text-xs font-semibold text-green-600">{sub}</div>}
      </div>
    </div>
  );
}
