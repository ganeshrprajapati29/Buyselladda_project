import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, LifeBuoy, Search } from 'lucide-react';
import api from '../lib/api';
import { PageLoader } from '../components/ui';

export default function Help() {
  const [faqs, setFaqs] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  useEffect(() => { api.get('/faqs').then(({ data }) => setFaqs(data.faqs)).catch(() => setFaqs([])); }, []);
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = (faqs || []).filter((f) => !s || f.question.toLowerCase().includes(s) || f.answer.toLowerCase().includes(s));
    return list.reduce((g, f) => ({ ...g, [f.group]: [...(g[f.group] || []), f] }), {});
  }, [faqs, q]);
  if (!faqs) return <PageLoader />;
  return (
    <div className="container-x max-w-3xl py-8">
      <div className="rounded-3xl bg-gradient-to-br from-brand-700 to-brand-900 p-8 text-center text-white">
        <h1 className="text-3xl font-black">How can we help?</h1>
        <div className="relative mx-auto mt-5 max-w-lg">
          <Search className="absolute left-4 top-3.5 h-5 w-5 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} className="w-full rounded-xl py-3 pl-12 pr-4 text-ink outline-none" placeholder="Search questions" />
        </div>
      </div>
      {Object.entries(groups).map(([g, items]) => (
        <section key={g} className="mt-8">
          <h2 className="mb-3 text-lg font-extrabold text-ink">{g}</h2>
          <div className="card divide-y divide-slate-100">
            {items.map((f) => (
              <div key={f._id}>
                <button onClick={() => setOpen(open === f._id ? null : f._id)} className="flex w-full items-center justify-between gap-3 p-4 text-left font-semibold text-ink">
                  {f.question}<ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === f._id ? 'rotate-180' : ''}`} />
                </button>
                {open === f._id && <p className="fade-up px-4 pb-4 text-sm leading-relaxed text-slate-600">{f.answer}</p>}
              </div>
            ))}
          </div>
        </section>
      ))}
      {!Object.keys(groups).length && <p className="mt-8 text-center text-slate-500">No matching questions.</p>}
      <div className="card mt-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-3"><LifeBuoy className="h-8 w-8 text-brand-900" /><div><div className="font-bold text-ink">Still need help?</div><div className="text-sm text-slate-500">Raise a ticket and our team will get back to you.</div></div></div>
        <Link to="/support/new" className="btn-primary">Contact support</Link>
      </div>
    </div>
  );
}
