import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function CategoryBar() {
  const { categories } = useApp();
  const [open, setOpen] = useState(false);
  if (!categories.length) return null;
  return (
    <div className="relative hidden border-t border-slate-100 md:block" onMouseLeave={() => setOpen(false)}>
      <div className="container-x flex items-center gap-5 overflow-x-auto py-2 text-sm scrollbar-none">
        <button onMouseEnter={() => setOpen(true)} onClick={() => setOpen((o) => !o)} className="flex shrink-0 items-center gap-1 font-bold uppercase text-slate-900">
          All categories <ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {categories.slice(0, 8).map((c) => (
          <Link key={c._id} to={`/category/${c.slug}`} className="shrink-0 text-slate-700 hover:text-brand-500">{c.name}</Link>
        ))}
      </div>
      {open && (
        <div className="absolute inset-x-0 top-full border-t border-slate-100 bg-white shadow-xl">
          <div className="container-x grid max-h-[70vh] grid-cols-2 gap-6 overflow-y-auto py-6 lg:grid-cols-4">
            {categories.map((c) => (
              <div key={c._id}>
                <Link to={`/category/${c.slug}`} onClick={() => setOpen(false)} className="mb-2 block font-bold text-slate-900 hover:text-brand-500">{c.name}</Link>
                <ul className="space-y-1">
                  {c.children.map((s) => (
                    <li key={s._id}>
                      <Link to={`/category/${s.slug}`} onClick={() => setOpen(false)} className="text-sm text-slate-600 hover:text-brand-500">{s.name}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
