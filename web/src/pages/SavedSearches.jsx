import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate } from '../lib/format';
import { Empty, PageLoader } from '../components/ui';

export default function SavedSearches() {
  const [items, setItems] = useState(null);
  useEffect(() => { api.get('/saved-searches').then(({ data }) => setItems(data.searches)).catch(() => setItems([])); }, []);
  if (!items) return <PageLoader />;
  const link = (p) => {
    const { category, ...rest } = p.params || {};
    const qs = new URLSearchParams(rest).toString();
    return `${category ? `/category/${category}` : '/ads'}${qs ? `?${qs}` : ''}`;
  };
  const remove = async (id) => {
    try { await api.delete(`/saved-searches/${id}`); setItems(items.filter((x) => x._id !== id)); toast.success('Removed'); } catch (e) { toast.error(e.message); }
  };
  return (
    <div className="container-x max-w-3xl py-6">
      <h1 className="text-2xl font-black text-ink">Saved searches</h1>
      {!items.length ? <Empty icon={BookmarkCheck} title="No saved searches" text='Use "Save search" on any results page to come back quickly.' /> : (
        <div className="card mt-5 divide-y divide-slate-100">
          {items.map((s) => (
            <div key={s._id} className="flex items-center gap-3 p-4">
              <Link to={link(s)} className="min-w-0 flex-1">
                <div className="truncate font-bold text-ink">{s.label}</div>
                <div className="truncate text-xs text-slate-500">{Object.entries(s.params || {}).map(([k, v]) => `${k.replace('attr_', '')}: ${v}`).join(' · ')} · saved {formatDate(s.createdAt)}</div>
              </Link>
              <button onClick={() => remove(s._id)} className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
