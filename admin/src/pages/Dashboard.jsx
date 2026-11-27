import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, Flag, IndianRupee, MessageCircle, ShoppingBag, Users } from 'lucide-react';
import api, { date, money } from '../api';
import { Badge, Loader, PageHead } from '../components/ui';

function Stat({ icon: I, label, value, color, to }) {
  const body = (
    <div className="card flex items-center gap-4 p-5 transition hover:shadow-md">
      <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${color}`}><I className="h-6 w-6" /></div>
      <div><div className="text-2xl font-black">{value}</div><div className="text-sm text-slate-500">{label}</div></div>
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
}

function Bars({ data, k, color }) {
  const max = Math.max(1, ...data.map((d) => d[k]));
  return (
    <div className="flex h-40 items-end gap-1.5">
      {data.map((d) => (
        <div key={d.date} className="group relative flex flex-1 flex-col items-center justify-end">
          <span className="absolute -top-6 hidden rounded bg-slate-900 px-1.5 py-0.5 text-[10px] text-white group-hover:block">{d[k]}</span>
          <div className={`w-full rounded-t ${color}`} style={{ height: `${(d[k] / max) * 100}%`, minHeight: d[k] ? 4 : 1 }} />
          <span className="mt-1 text-[9px] text-slate-400">{d.date.slice(8)}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/admin/stats').then(({ data }) => setS(data)).catch(() => {}); }, []);
  if (!s) return <Loader />;
  const t = s.totals;
  const maxCat = Math.max(1, ...s.byCategory.map((c) => c.count));
  return (
    <>
      <PageHead title="Dashboard" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Users} label="Total users" value={t.users} color="bg-blue-100 text-blue-700" to="/users" />
        <Stat icon={ShoppingBag} label="Total ads" value={t.ads} color="bg-indigo-100 text-indigo-700" to="/ads" />
        <Stat icon={CheckCircle2} label="Live ads" value={t.active || 0} color="bg-green-100 text-green-700" to="/ads?status=active" />
        <Stat icon={Clock} label="Pending review" value={t.pending || 0} color="bg-amber-100 text-amber-700" to="/ads?status=pending" />
        <Stat icon={Flag} label="Open reports" value={t.openReports} color="bg-red-100 text-red-700" to="/reports" />
        <Stat icon={IndianRupee} label="Revenue" value={money(t.revenue)} color="bg-emerald-100 text-emerald-700" to="/transactions" />
        <Stat icon={MessageCircle} label="Conversations" value={t.conversations} color="bg-sky-100 text-sky-700" />
        <Stat icon={ShoppingBag} label="Sold" value={t.sold || 0} color="bg-slate-200 text-slate-700" />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card p-5"><h3 className="mb-6 font-bold">New ads (last 14 days)</h3><Bars data={s.daily} k="ads" color="bg-brand-500" /></div>
        <div className="card p-5"><h3 className="mb-6 font-bold">New users (last 14 days)</h3><Bars data={s.daily} k="users" color="bg-accent-500" /></div>
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-4 font-bold">Ads by category</h3>
          <div className="space-y-3">
            {s.byCategory.map((c) => (
              <div key={c.name}>
                <div className="mb-1 flex justify-between text-sm"><span>{c.name}</span><span className="font-semibold">{c.count}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-brand-500" style={{ width: `${(c.count / maxCat) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
        <div className="card overflow-hidden">
          <h3 className="p-5 pb-3 font-bold">Latest ads</h3>
          <table className="w-full">
            <tbody className="divide-y">
              {s.latestAds.map((a) => (
                <tr key={a._id}>
                  <td className="td"><div className="max-w-[220px] truncate font-medium">{a.title}</div><div className="text-xs text-slate-500">{a.seller?.name} · {a.category?.name}</div></td>
                  <td className="td"><Badge s={a.status} /></td>
                  <td className="td text-right text-xs text-slate-500">{date(a.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
