import { useEffect } from 'react';
import { Loader2, X } from 'lucide-react';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div className={`max-h-[90vh] w-full ${wide ? 'max-w-3xl' : 'max-w-lg'} overflow-y-auto rounded-2xl bg-white shadow-2xl`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-5 py-4">
          <h3 className="text-lg font-bold">{title}</h3>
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
  open: 'bg-red-100 text-red-700', resolved: 'bg-green-100 text-green-700', dismissed: 'bg-slate-100 text-slate-500',
  paid: 'bg-green-100 text-green-700', failed: 'bg-red-100 text-red-700',
};
export const Badge = ({ s, children }) => <span className={`inline-block rounded-md px-2 py-0.5 text-xs font-bold capitalize ${STATUS[s] || 'bg-slate-100 text-slate-600'}`}>{children || s}</span>;

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-end gap-2 border-t px-4 py-3 text-sm">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn-light">Prev</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onPage(page + 1)} className="btn-light">Next</button>
    </div>
  );
}

export function PageHead({ title, children }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-black text-slate-900">{title}</h1>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export const Empty = ({ text = 'Nothing here yet' }) => <div className="py-14 text-center text-sm text-slate-500">{text}</div>;
